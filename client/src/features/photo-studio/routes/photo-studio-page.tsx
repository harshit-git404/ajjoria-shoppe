import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { SceneBoundary } from '@/features/studio/components/scene-boundary';
import { StudioControls } from '@/features/studio/components/studio-controls';
import { ViewerToggle } from '@/features/studio/components/viewer-toggle';
import { supportsWebGl } from '@/features/studio/components/web-gl';
import { lookImage, normalizeConfig } from '@/features/studio/data/services';
import type { StudioConfig } from '@/features/studio/data/types';
import { edgeDrop } from '@/features/studio/engine/edge-drop';

import { CornerEditor } from '../components/corner-editor';
import { PhotoActions } from '../components/photo-actions';
import { PhotoPicker } from '../components/photo-picker';
import { TouchUp } from '../components/touch-up';
import { outlineAt, readCeiling } from '../lib/ceiling-view';
import { drawCutout, drawEvening, drawKeptTint, drawShading } from '../lib/layers';
import { loadPhoto } from '../lib/load-photo';
import { wallProportion, type Quad } from '../lib/perspective';
import { readLens } from '../lib/photo-lens';
import { analyseWall, applyTouches, readPixels, type PhotoAnalysis, type Touch } from '../lib/wall-mask';
import { ceilingSurface, wallSurface, type Surface } from '../surfaces';

const PanelLayer = lazy(() => import('../components/panel-layer'));
const CeilingLayer = lazy(() => import('../components/ceiling-layer'));

const FEET = 0.3048;
const steps = [
  { id: 'mark', label: 'Mark it' },
  { id: 'look', label: 'Choose look' },
  { id: 'fix', label: 'Touch up' },
] as const;
type Step = (typeof steps)[number]['id'];

interface OpenPhoto {
  canvas: HTMLCanvasElement;
  /** The lens as its 35mm film equivalent, when the photo says. */
  lens: number | null;
  quad: Quad;
  touches: Touch[];
  step: Step;
  id: number;
}

const pill = (selected: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${selected ? 'bg-primary text-primary-foreground' : 'text-primary hover:bg-white'}`;
const secondary = 'flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-3 text-center text-sm font-semibold text-primary hover:border-secondary';
const halfFeet = (value: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, value)) * 2) / 2;

// The keys make React start afresh when someone switches between the two.
export const YourWallPage = () => <PhotoStudio key="wall" surface={wallSurface} />;
export const YourCeilingPage = () => <PhotoStudio key="ceiling" surface={ceilingSurface} />;

function PhotoStudio({ surface }: { surface: Surface }) {
  const [photo, setPhoto] = useState<OpenPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previous = document.title;
    document.title = `${surface.copy.page} | Ajjoria`;
    return () => {
      document.title = previous;
    };
  }, [surface]);

  async function open(file: File | null) {
    setBusy(true);
    setError(null);
    try {
      if (file) {
        const [canvas, lens] = await Promise.all([loadPhoto(file), readLens(file)]);
        setPhoto({ canvas, lens, quad: surface.firstQuad, touches: [], step: 'mark', id: Date.now() });
      } else {
        const { image, quad, touches } = surface.sample;
        setPhoto({ canvas: await loadPhoto((await image()).default), lens: null, quad, touches, step: 'look', id: Date.now() });
      }
      window.scrollTo(0, 0);
    } catch {
      setError('This photo could not be opened. Try a JPG or PNG, or take a screenshot of the photo and use that.');
    } finally {
      setBusy(false);
    }
  }

  return photo ? (
    <Editor key={photo.id} surface={surface} photo={photo} onReset={() => setPhoto(null)} />
  ) : (
    <PhotoPicker surface={surface} busy={busy} error={error} onPhoto={(file) => void open(file)} onSample={() => void open(null)} />
  );
}

/** Works out the real sizes from the marked corners. One is set by the visitor, the rest are estimated until corrected. */
function useSizes(surface: Surface, quad: Quad, aspect: number, lens: number | null) {
  const [typed, setTyped] = useState<Record<string, number>>({});
  const set = (id: string) => (value: number) => setTyped((current) => ({ ...current, [id]: value }));
  const roomWidth = typed.width ?? 12;
  const view = useMemo(() => (surface.id === 'ceiling' ? readCeiling(quad, aspect, roomWidth * FEET, lens) : null), [aspect, lens, quad, roomWidth, surface.id]);
  let sizes: Record<string, number>;

  if (surface.id === 'wall') {
    const height = typed.height ?? 9;
    sizes = { width: typed.width ?? halfFeet(height * (wallProportion(quad, aspect, lens) ?? 1.4), 3, 30), height };
  } else {
    sizes = {
      width: roomWidth,
      length: typed.length ?? halfFeet((view?.length ?? 4) / FEET, 6, 30),
      height: typed.height ?? halfFeet((view?.height ?? 3) / FEET, 7, 14),
    };
  }
  return { sizes, view, set };
}

function Editor({ onReset, photo: { canvas: photo, lens, ...start }, surface }: { surface: Surface; photo: OpenPhoto; onReset: () => void }) {
  const { copy, id: kind, service } = surface;
  const [params] = useSearchParams();
  const [config, setConfig] = useState(() => normalizeConfig(service, { ...surface.start, ...Object.fromEntries(params) }));
  const [quad, setQuad] = useState(start.quad);
  const [touches, setTouches] = useState(start.touches);
  const [step, setStep] = useState<Step>(start.step);
  const [analysis, setAnalysis] = useState<PhotoAnalysis | null>(null);
  const [cover, setCover] = useState(true);
  const [split, setSplit] = useState(0);
  const [canRender] = useState(supportsWebGl);
  const [attempt, setAttempt] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const [before, base, shading, cutout, tint] = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)];

  const aspect = photo.width / photo.height;
  const pixels = useMemo(() => readPixels(photo), [photo]);
  const { set, sizes, view } = useSizes(surface, quad, aspect, lens);
  const width = sizes.width * FEET;
  const length = (sizes.length ?? 0) * FEET;
  const evening = kind === 'ceiling' && config.mood === 'evening';
  const drop = kind === 'ceiling' ? edgeDrop(config.design) : 0;

  // The part of the photo that changes: the four corners of a wall, or everything of the ceiling the camera can see.
  const outline = useMemo(() => (kind === 'wall' ? quad : view ? outlineAt(view, width, length, 0) : null), [kind, length, quad, view, width]);
  // A dropped ceiling also covers a strip at the top of the walls.
  const strip = useMemo(() => (view && drop > 0 ? outlineAt(view, width, length, -drop) : null), [drop, length, view, width]);
  const wall = useMemo(() => (analysis ? applyTouches(analysis, touches) : null), [analysis, touches]);

  useEffect(() => {
    const canvas = before.current!;
    canvas.width = photo.width;
    canvas.height = photo.height;
    canvas.getContext('2d')!.drawImage(photo, 0, 0);
  }, [before, photo]);

  useEffect(() => {
    const canvas = base.current!;
    if (evening && outline) {
      drawEvening(canvas, photo, Math.max(outline[2].y, outline[3].y), config.glow !== 'off');
    } else {
      canvas.width = photo.width;
      canvas.height = photo.height;
      canvas.getContext('2d')!.drawImage(photo, 0, 0);
    }
  }, [base, config.glow, evening, outline, photo]);

  // Reading the photo takes a moment on a phone, so wait until the corners are in place.
  useEffect(() => {
    if (step === 'mark' || !outline) return;
    const timer = window.setTimeout(() => setAnalysis(analyseWall(pixels, outline, kind === 'ceiling')), 30);
    return () => window.clearTimeout(timer);
  }, [kind, outline, pixels, step]);

  useEffect(() => {
    if (!wall || !analysis || !outline) return;
    drawShading(shading.current!, wall, analysis.inside, strip ? [outline, strip] : [outline], pixels);
    drawKeptTint(tint.current!, wall, kind === 'wall' ? analysis.inside : null, pixels);
  }, [analysis, kind, outline, pixels, shading, strip, tint, wall]);

  useEffect(() => {
    // Runs after the base is drawn, so furniture is cut from the evening picture when it is evening.
    if (wall) drawCutout(cutout.current!, base.current!, wall, pixels);
  }, [base, config.glow, cutout, evening, outline, pixels, wall]);

  const mood = service.groups.find((group) => group.id === 'mood');
  const choose = (id: string, value: string) => setConfig(normalizeConfig(service, { ...config, [id]: value }));
  const fits = kind === 'wall' || view !== null;
  // While marking, leave a margin for corners that fall outside the photo.
  const room = step === 'mark' ? 78 : 100;
  const ready = step !== 'mark' && wall !== null && fits;
  const layer = 'pointer-events-none absolute inset-0 h-full w-full';

  return (
    <div className="mx-auto max-w-[1600px] lg:px-8 lg:pt-8">
      <h1 className="sr-only">{copy.title}</h1>
      <div className="lg:grid lg:h-[calc(100dvh-7.5rem)] lg:min-h-[620px] lg:grid-cols-[minmax(0,1fr)_380px] lg:overflow-hidden lg:rounded-[1.25rem] lg:border lg:border-border lg:shadow-[0_30px_90px_rgba(19,33,29,0.1)]">
        <div className="sticky top-[68px] z-20 flex h-[52dvh] items-center justify-center bg-primary [container-type:size] lg:static lg:h-auto">
          <div ref={frame} className={`relative isolate ${step === 'mark' ? '' : 'overflow-hidden'}`} style={{ aspectRatio: aspect, width: `min(${room}cqw, ${aspect * room}cqh)` }}>
            <canvas ref={before} role="img" aria-label="Your photo" className="absolute inset-0 h-full w-full" />
            {/* The new picture is a stack: photo, 3D design, the room's own light and shadow, then whatever stands in front. */}
            <div className="absolute inset-0 isolate" style={{ visibility: ready ? 'visible' : 'hidden', clipPath: step === 'look' ? `inset(0 0 0 ${split}%)` : undefined }}>
              <canvas ref={base} data-layer="base" aria-hidden className={layer} />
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
                      {view ? (
                        <CeilingLayer view={view} width={width} length={length} config={config} lightSide={analysis?.lightSide ?? 1} />
                      ) : (
                        <PanelLayer quad={quad} aspect={aspect} lens={lens} width={width} height={sizes.height * FEET} config={config} lightSide={analysis?.lightSide ?? 1} />
                      )}
                    </Suspense>
                  </SceneBoundary>
                ) : null}
              </div>
              <canvas ref={shading} data-layer="shading" aria-hidden className={`${layer} mix-blend-multiply`} />
              <canvas ref={cutout} data-layer="cutout" aria-hidden className={layer} />
            </div>
            <canvas ref={tint} data-layer="tint" aria-hidden className={`${layer} ${step === 'fix' && wall ? '' : 'invisible'}`} />
            {step === 'mark' ? <CornerEditor kind={kind} photo={photo} quad={quad} onChange={setQuad} /> : null}
            {step === 'fix' ? <TouchUp cover={cover} onTouch={(touch) => setTouches([...touches, touch])} /> : null}
            {step === 'look' && ready && canRender ? <BeforeAfter split={split} onChange={setSplit} /> : null}
            {step === 'look' && ready && mood ? (
              <div className="absolute bottom-3 right-3 z-10">
                <ViewerToggle group={mood} config={config} onChange={choose} />
              </div>
            ) : null}
            {step !== 'mark' && fits && (!wall || !canRender) ? (
              <p role="status" className="absolute inset-x-4 bottom-4 rounded-[0.6rem] bg-primary/90 px-4 py-3 text-center text-sm text-white">
                {canRender ? 'Reading your photo' : 'This device can’t show live 3D. Send us the photo on WhatsApp and we’ll do it for you.'}
              </p>
            ) : null}
          </div>
        </div>

        <aside className="flex min-h-0 flex-col bg-background lg:border-l lg:border-border">
          <div role="tablist" aria-label="Steps" className="grid grid-cols-3 gap-1 border-b border-border bg-[#f5f3f2] p-2">
            {steps.map((entry) => (
              <button key={entry.id} type="button" role="tab" aria-selected={step === entry.id} disabled={!fits && entry.id !== 'mark'} onClick={() => setStep(entry.id)} className={`${pill(step === entry.id)} disabled:opacity-40`}>
                {entry.label}
              </button>
            ))}
          </div>
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {step === 'mark' ? (
              <div className="space-y-6 p-5">
                <p className="text-sm leading-6 text-primary">{copy.mark}</p>
                {fits ? null : <p role="alert" className="text-sm font-semibold leading-6 text-[#a3341c]">These lines can’t be a ceiling yet. The upper dots should be further apart than the lower ones.</p>}
                {kind === 'wall' ? (
                  <>
                    <Size label="Wall height" value={sizes.height} min={6} max={14} onChange={set('height')} />
                    <Size label="Wall width" value={sizes.width} min={3} max={30} onChange={set('width')} />
                  </>
                ) : (
                  <>
                    <Size label="Room width" value={sizes.width} min={6} max={24} onChange={set('width')} />
                    <Size label="Room length" value={sizes.length} min={6} max={30} onChange={set('length')} />
                    <Size label="Floor to ceiling" value={sizes.height} min={7} max={14} onChange={set('height')} />
                  </>
                )}
                <p className="text-sm leading-6 text-muted-foreground">{copy.sizes}</p>
                <button type="button" disabled={!fits} onClick={() => setStep('look')} className="w-full rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-[#24332f] disabled:opacity-40">
                  {copy.show}
                </button>
              </div>
            ) : null}
            {step === 'look' ? (
              <>
                {analysis?.unsure ? (
                  <p className="border-b border-border px-5 py-4 text-sm leading-6 text-primary">
                    {copy.unsure} Open <button type="button" className="font-semibold underline" onClick={() => { setCover(false); setStep('fix'); }}>Touch up</button> and paint over anything that should stay in front.
                  </p>
                ) : null}
                <Looks surface={surface} config={config} onPick={(next) => setConfig(normalizeConfig(service, { ...config, ...next }))} />
                <StudioControls service={service} config={config} onChange={choose} />
              </>
            ) : null}
            {step === 'fix' ? (
              <div className="space-y-5 p-5">
                <p className="text-sm leading-6 text-primary">{copy.fix}</p>
                <div role="radiogroup" aria-label="Brush" className="grid grid-cols-2 gap-1 rounded-full bg-[#ece9e6] p-1">
                  <button type="button" role="radio" aria-checked={cover} onClick={() => setCover(true)} className={pill(cover)}>Cover it</button>
                  <button type="button" role="radio" aria-checked={!cover} onClick={() => setCover(false)} className={pill(!cover)}>Keep in front</button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={touches.length === 0} onClick={() => setTouches(touches.slice(0, -1))} className={`${secondary} disabled:opacity-40`}>Undo</button>
                  <button type="button" disabled={touches.length === 0} onClick={() => setTouches([])} className={`${secondary} disabled:opacity-40`}>Start over</button>
                </div>
              </div>
            ) : null}
          </div>
          <PhotoActions surface={surface} config={config} frame={frame} ready={ready && canRender} sizes={sizes} onReset={onReset} />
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
      <input type="range" min={0} max={100} value={split} aria-label="Drag to see it before" onChange={(event) => onChange(Number(event.target.value))} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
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

function Looks({ config, onPick, surface }: { surface: Surface; config: StudioConfig; onPick: (config: StudioConfig) => void }) {
  return (
    <div className="no-scrollbar flex gap-3 overflow-x-auto border-b border-border bg-[#f5f3f2] p-4">
      {surface.full.looks.map((look) => {
        const chosen = Object.fromEntries(surface.lookKeys.map((id) => [id, look.config[id]]));
        // Light lines are cut into a panel at fixed places, which a photo can't show. A glowing edge is the closest.
        if (chosen.light === 'lines') chosen.light = 'halo';
        const active = surface.lookKeys.slice(0, 3).every((id) => chosen[id] === config[id]);
        return (
          <button key={look.id} type="button" aria-pressed={active} onClick={() => onPick(chosen)} className="w-28 shrink-0 space-y-1.5 text-left">
            <img src={lookImage(surface.full, look.id)} alt="" className={`aspect-[3/2] w-full rounded-[0.5rem] object-cover outline-2 outline-offset-1 ${active ? 'outline-primary' : 'outline-transparent'}`} />
            <span className="block truncate text-xs font-semibold text-primary">{look.name.replace(', evening', '')}</span>
          </button>
        );
      })}
    </div>
  );
}
