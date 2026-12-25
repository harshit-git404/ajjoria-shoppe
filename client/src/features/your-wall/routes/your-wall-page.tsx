import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { contactChannel, createContactUrl } from '@/features/contact/contact-channel';
import { useInquiryBasket } from '@/features/inquiry-basket/context/inquiry-basket-context';
import { createBasketInquiryMessage } from '@/features/inquiry-basket/lib/basket-inquiry';
import { SceneBoundary } from '@/features/studio/components/scene-boundary';
import { StudioControls } from '@/features/studio/components/studio-controls';
import { supportsWebGl } from '@/features/studio/components/web-gl';
import { describeConfig, getService, lookImage, normalizeConfig } from '@/features/studio/data/services';
import { toQuery } from '@/features/studio/data/saved-design';
import type { StudioConfig } from '@/features/studio/data/types';
import { isPreview } from '@/shared/config/env';

import { CornerEditor } from '../components/corner-editor';
import { PhotoPicker } from '../components/photo-picker';
import { TouchUp } from '../components/touch-up';
import { composePicture, drawCutout, drawKeptTint, drawShading } from '../lib/layers';
import { loadPhoto } from '../lib/load-photo';
import { wallProportion, type Quad } from '../lib/perspective';
import { analyseWall, applyTouches, readPixels, type PhotoAnalysis, type Touch } from '../lib/wall-mask';

const PanelLayer = lazy(() => import('../components/panel-layer'));

const FEET = 0.3048;
const panelling = getService('wall-panelling')!;
// The room, its size and the time of day come from the photo, so only the panel itself is left to choose.
const service = {
  ...panelling,
  groups: panelling.groups
    .filter((group) => ['profile', 'material', 'finish', 'light'].includes(group.id))
    .map((group) => (group.id === 'light' ? { ...group, options: (config: StudioConfig) => group.options(config).filter((option) => option.id !== 'lines') } : group)),
};
const firstQuad: Quad = [{ x: 0.12, y: 0.12 }, { x: 0.88, y: 0.12 }, { x: 0.88, y: 0.72 }, { x: 0.12, y: 0.72 }];
const sample: { quad: Quad; touches: Touch[] } = {
  quad: [{ x: 0.173, y: 0.132 }, { x: 0.924, y: 0.044 }, { x: 0.912, y: 0.895 }, { x: 0.181, y: 0.791 }],
  // The top book is cream on a cream wall, so it needs one brush stroke to stay.
  touches: [{ kind: 'stroke', points: [{ x: 0.3, y: 0.666 }, { x: 0.339, y: 0.667 }], radius: 0.0055, cover: false }],
};
const steps = [
  { id: 'mark', label: 'Mark wall' },
  { id: 'look', label: 'Choose look' },
  { id: 'fix', label: 'Touch up' },
] as const;
type Step = (typeof steps)[number]['id'];

const pill = (selected: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${selected ? 'bg-primary text-primary-foreground' : 'text-primary hover:bg-white'}`;
const secondary = 'flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-3 text-center text-sm font-semibold text-primary hover:border-secondary';

export function YourWallPage() {
  const [photo, setPhoto] = useState<{ canvas: HTMLCanvasElement; quad: Quad; touches: Touch[]; step: Step; id: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previous = document.title;
    document.title = 'See it on your wall | Ajjoria';
    return () => {
      document.title = previous;
    };
  }, []);

  async function open(source: File | string) {
    setBusy(true);
    setError(null);
    try {
      const canvas = await loadPhoto(source);
      const own = typeof source !== 'string';
      setPhoto({ canvas, quad: own ? firstQuad : sample.quad, touches: own ? [] : sample.touches, step: own ? 'mark' : 'look', id: Date.now() });
      window.scrollTo(0, 0);
    } catch {
      setError('This photo could not be opened. Try a JPG or PNG, or take a screenshot of the photo and use that.');
    } finally {
      setBusy(false);
    }
  }

  return photo ? (
    <Editor key={photo.id} photo={photo.canvas} start={photo} onReset={() => setPhoto(null)} />
  ) : (
    <PhotoPicker busy={busy} error={error} onPhoto={(file) => void open(file)} onSample={() => void import('../assets/sample-room.webp?inline').then((sampleRoom) => open(sampleRoom.default))} />
  );
}

function Editor({ onReset, photo, start }: { photo: HTMLCanvasElement; start: { quad: Quad; touches: Touch[]; step: Step }; onReset: () => void }) {
  const [params] = useSearchParams();
  const [config, setConfig] = useState(() => normalizeConfig(service, { ...panelling.looks[0].config, light: 'none', ...Object.fromEntries(params) }));
  const [quad, setQuad] = useState(start.quad);
  const [touches, setTouches] = useState(start.touches);
  const [step, setStep] = useState<Step>(start.step);
  const [heightFeet, setHeightFeet] = useState(9);
  const [widthOverride, setWidthOverride] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<PhotoAnalysis | null>(null);
  const [cover, setCover] = useState(true);
  const [split, setSplit] = useState(0);
  const [canRender] = useState(supportsWebGl);
  const [attempt, setAttempt] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const [before, shading, cutout, tint] = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)];

  const aspect = photo.width / photo.height;
  const pixels = useMemo(() => readPixels(photo), [photo]);
  const measured = Math.round(Math.min(30, Math.max(3, heightFeet * (wallProportion(quad, aspect) ?? 1.4))) * 2) / 2;
  const widthFeet = widthOverride ?? measured;
  const wall = useMemo(() => (analysis ? applyTouches(analysis, touches) : null), [analysis, touches]);

  useEffect(() => {
    const canvas = before.current!;
    canvas.width = photo.width;
    canvas.height = photo.height;
    canvas.getContext('2d')!.drawImage(photo, 0, 0);
  }, [before, photo]);

  // Reading the wall takes a moment on a phone, so wait until the corners are in place.
  useEffect(() => {
    if (step === 'mark') return;
    const timer = window.setTimeout(() => setAnalysis(analyseWall(pixels, quad)), 30);
    return () => window.clearTimeout(timer);
  }, [pixels, quad, step]);

  useEffect(() => {
    if (!wall) return;
    drawShading(shading.current!, wall, quad, pixels);
    drawCutout(cutout.current!, photo, wall, pixels);
    drawKeptTint(tint.current!, wall, quad, pixels);
  }, [cutout, photo, pixels, quad, shading, tint, wall]);

  // While marking, leave a margin for corners that fall outside the photo.
  const room = step === 'mark' ? 78 : 100;
  const ready = step !== 'mark' && wall !== null;
  const panelSize = { width: widthFeet * FEET, height: heightFeet * FEET };

  return (
    <div className="mx-auto max-w-[1600px] lg:px-8 lg:pt-8">
      <h1 className="sr-only">See it on your own wall</h1>
      <div className="lg:grid lg:h-[calc(100dvh-7.5rem)] lg:min-h-[620px] lg:grid-cols-[minmax(0,1fr)_380px] lg:overflow-hidden lg:rounded-[1.25rem] lg:border lg:border-border lg:shadow-[0_30px_90px_rgba(19,33,29,0.1)]">
        <div className="sticky top-[68px] z-20 flex h-[52dvh] items-center justify-center bg-primary [container-type:size] lg:static lg:h-auto">
          <div ref={frame} className={`relative isolate ${step === 'mark' ? '' : 'overflow-hidden'}`} style={{ aspectRatio: aspect, width: `min(${room}cqw, ${aspect * room}cqh)` }}>
            <canvas ref={before} role="img" aria-label="Your photo" className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 isolate" style={{ visibility: ready ? 'visible' : 'hidden', clipPath: step === 'look' ? `inset(0 0 0 ${split}%)` : undefined }}>
              {/* The same photo again at the bottom of the stack, so the shading multiplies onto it and not onto nothing. */}
              <div data-layer="panel" className="absolute inset-0">
                {ready && canRender ? (
                  <SceneBoundary
                    key={attempt}
                    onFail={() => undefined}
                    fallback={
                      <button type="button" onClick={() => setAttempt(attempt + 1)} className="absolute left-1/2 top-1/2 z-10 min-h-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-5 text-sm font-semibold text-primary">
                        Reload preview
                      </button>
                    }
                  >
                    <Suspense fallback={null}>
                      <PanelLayer quad={quad} aspect={aspect} width={panelSize.width} height={panelSize.height} config={config} lightSide={analysis?.lightSide ?? 1} />
                    </Suspense>
                  </SceneBoundary>
                ) : null}
              </div>
              <canvas ref={shading} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full mix-blend-multiply" />
              <canvas ref={cutout} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
            </div>
            <canvas ref={tint} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${step === 'fix' && wall ? '' : 'invisible'}`} />
            {step === 'mark' ? <CornerEditor photo={photo} quad={quad} onChange={(next) => { setQuad(next); setWidthOverride(null); }} /> : null}
            {step === 'fix' ? <TouchUp cover={cover} onTouch={(touch) => setTouches([...touches, touch])} /> : null}
            {step === 'look' && ready && canRender ? <BeforeAfter split={split} onChange={setSplit} /> : null}
            {step !== 'mark' && (!wall || !canRender) ? (
              <p role="status" className="absolute inset-x-4 bottom-4 rounded-[0.6rem] bg-primary/90 px-4 py-3 text-center text-sm text-white">
                {canRender ? 'Reading your wall' : 'This device can’t show live 3D. Send us the photo on WhatsApp and we’ll do it for you.'}
              </p>
            ) : null}
          </div>
        </div>

        <aside className="flex min-h-0 flex-col bg-background lg:border-l lg:border-border">
          <div role="tablist" aria-label="Steps" className="grid grid-cols-3 gap-1 border-b border-border bg-[#f5f3f2] p-2">
            {steps.map((entry) => (
              <button key={entry.id} type="button" role="tab" aria-selected={step === entry.id} onClick={() => setStep(entry.id)} className={pill(step === entry.id)}>
                {entry.label}
              </button>
            ))}
          </div>
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {step === 'mark' ? (
              <div className="space-y-6 p-5">
                <p className="text-sm leading-6 text-primary">Drag the four gold dots to the corners of the area you want covered. If a corner is hidden or outside the photo, put the dot where it would be.</p>
                <Size label="Wall height" value={heightFeet} min={6} max={14} onChange={setHeightFeet} />
                <Size label="Wall width" value={widthFeet} min={3} max={30} onChange={setWidthOverride} />
                <p className="text-sm leading-6 text-muted-foreground">Set the height and we estimate the width from your photo. Correct it if you have measured.</p>
                <button type="button" onClick={() => setStep('look')} className="w-full rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-[#24332f]">
                  Show my new wall
                </button>
              </div>
            ) : null}
            {step === 'look' ? (
              <>
                {analysis?.unsure ? (
                  <p className="border-b border-border px-5 py-4 text-sm leading-6 text-primary">
                    We couldn’t tell this wall from the furniture. Open <button type="button" className="font-semibold underline" onClick={() => { setCover(false); setStep('fix'); }}>Touch up</button> and paint over anything that should stay in front.
                  </p>
                ) : null}
                <Looks config={config} onPick={(next) => setConfig(normalizeConfig(service, { ...config, ...next, light: next.light === 'lines' ? 'halo' : next.light }))} />
                <StudioControls service={service} config={config} onChange={(id, value) => setConfig(normalizeConfig(service, { ...config, [id]: value }))} />
              </>
            ) : null}
            {step === 'fix' ? (
              <div className="space-y-5 p-5">
                <p className="text-sm leading-6 text-primary">Gold areas stay in front of the panels. Tap one to cover it, or paint over an edge to correct it.</p>
                <div role="radiogroup" aria-label="Brush" className="grid grid-cols-2 gap-1 rounded-full bg-[#ece9e6] p-1">
                  <button type="button" role="radio" aria-checked={cover} onClick={() => setCover(true)} className={pill(cover)}>Cover with panel</button>
                  <button type="button" role="radio" aria-checked={!cover} onClick={() => setCover(false)} className={pill(!cover)}>Keep in front</button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={touches.length === 0} onClick={() => setTouches(touches.slice(0, -1))} className={`${secondary} disabled:opacity-40`}>Undo</button>
                  <button type="button" disabled={touches.length === 0} onClick={() => setTouches([])} className={`${secondary} disabled:opacity-40`}>Start over</button>
                </div>
              </div>
            ) : null}
          </div>
          <Actions config={config} frame={frame} photo={photo} ready={ready && canRender} width={widthFeet} height={heightFeet} onReset={onReset} />
        </aside>
      </div>
      <p className="px-4 pb-16 pt-3 text-sm leading-6 text-muted-foreground lg:px-0">
        This is a preview on your photo, not a final drawing. Colours change with light and screens, so we bring real samples to your home, free.
      </p>
    </div>
  );
}

function BeforeAfter({ onChange, split }: { split: number; onChange: (value: number) => void }) {
  return (
    <>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white" style={{ left: `clamp(1.4rem, ${split}%, calc(100% - 1.4rem))` }}>
        <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-primary shadow-lg">
          <span aria-hidden className="material-symbols-outlined">arrow_range</span>
        </span>
      </div>
      <input type="range" min={0} max={100} value={split} aria-label="Drag to see your wall before" onChange={(event) => onChange(Number(event.target.value))} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
    </>
  );
}

function Size({ label, max, min, onChange, value }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="block text-sm font-semibold text-primary">
      <span className="flex justify-between">
        {label} <span className="tabular-nums">{value} ft</span>
      </span>
      <input type="range" min={min} max={max} step={0.5} value={value} onChange={(event) => onChange(Number(event.target.value))} className="mt-2 h-8 w-full accent-[#13211d]" />
    </label>
  );
}

function Looks({ config, onPick }: { config: StudioConfig; onPick: (config: StudioConfig) => void }) {
  return (
    <div className="no-scrollbar flex gap-3 overflow-x-auto border-b border-border bg-[#f5f3f2] p-4">
      {panelling.looks.map((look) => {
        const active = ['profile', 'material', 'finish'].every((id) => look.config[id] === config[id]);
        const { finish, light, material, profile } = look.config;
        return (
          <button key={look.id} type="button" aria-pressed={active} onClick={() => onPick({ finish, light, material, profile })} className="w-28 shrink-0 space-y-1.5 text-left">
            <img src={lookImage(panelling, look.id)} alt="" className={`aspect-[3/2] w-full rounded-[0.5rem] object-cover outline-2 outline-offset-1 ${active ? 'outline-primary' : 'outline-transparent'}`} />
            <span className="block truncate text-xs font-semibold text-primary">{look.name.replace(', evening', '')}</span>
          </button>
        );
      })}
    </div>
  );
}

interface ActionsProps {
  config: StudioConfig;
  frame: React.RefObject<HTMLDivElement | null>;
  photo: HTMLCanvasElement;
  ready: boolean;
  width: number;
  height: number;
  onReset: () => void;
}

function Actions({ config, frame, height, onReset, photo, ready, width }: ActionsProps) {
  const { designs, openDrawer, saveDesign } = useInquiryBasket();
  const [failed, setFailed] = useState(false);
  const fit = (value: number, min: number, max: number) => String(Math.min(max, Math.max(min, Math.round(value))));
  const full = normalizeConfig(panelling, { ...panelling.looks[0].config, ...config, coverage: 'full', mood: 'day', width: fit(width, 8, 18), height: fit(height, 8, 12) });
  const design = { service: panelling.slug, query: toQuery(full) };
  const saved = designs.some((entry) => entry.service === design.service && entry.query === design.query);
  const caption = describeConfig(service, config).filter((choice) => choice.label !== 'Built-in light').map((choice) => choice.value).join(', ');
  const message = `${createBasketInquiryMessage([], [design])}\n\nI tried this on a photo of my own wall (about ${width} x ${height} ft). I will send the picture here.`;

  async function share() {
    setFailed(false);
    const find = (selector: string) => frame.current?.querySelector<HTMLCanvasElement>(selector);
    const panel = find('[data-layer=panel] canvas');
    const [shading, cutout] = [find('canvas.mix-blend-multiply'), find('canvas.mix-blend-multiply + canvas')];
    if (!panel || !shading || !cutout) return;
    const blob = await composePicture(photo, panel, shading, cutout, caption);
    if (!blob) {
      setFailed(true);
      return;
    }
    const file = new File([blob], 'my-wall-ajjoria.jpg', { type: 'image/jpeg' });
    if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      // Closing the share sheet also lands in catch, and needs no message.
      await navigator.share({ files: [file], text: 'My wall, designed with Ajjoria' }).catch(() => undefined);
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  return (
    <div className="space-y-3 border-t border-border bg-white/70 p-5">
      <p className="text-sm text-primary">
        About <strong className="tabular-nums">{width} × {height} ft</strong>, {Math.round(width * height)} sq ft of panelling
      </p>
      <button type="button" onClick={() => (saved ? openDrawer() : saveDesign(design))} className="w-full rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-[#24332f]">
        {saved ? 'View my project' : 'Add to my project'}
      </button>
      <div className={isPreview ? 'grid' : 'grid grid-cols-2 gap-2'}>
        {isPreview ? null : (
          <button type="button" disabled={!ready} onClick={() => void share()} className={`${secondary} disabled:opacity-40`}>
            Save picture
          </button>
        )}
        <a href={createContactUrl(message, 'Wall panelling quote')} target={contactChannel === 'whatsapp' ? '_blank' : undefined} rel="noreferrer" className={secondary}>
          Get a quote
        </a>
      </div>
      {failed ? <p role="alert" className="text-sm text-[#a3341c]">The picture could not be saved. Take a screenshot instead.</p> : null}
      <div className="flex justify-between text-sm font-semibold text-primary">
        <button type="button" onClick={onReset} className="min-h-11 underline underline-offset-4">Use another photo</button>
        <Link to={`/services/wall-panelling?${design.query}`} className="flex min-h-11 items-center underline underline-offset-4">Open in 3D room</Link>
      </div>
    </div>
  );
}
