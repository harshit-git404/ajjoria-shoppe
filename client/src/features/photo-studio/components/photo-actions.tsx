import { useState } from 'react';
import type { RefObject } from 'react';
import { Link } from 'react-router-dom';

import { contactChannel, createContactUrl } from '@/features/contact/contact-channel';
import { useInquiryBasket } from '@/features/inquiry-basket/context/inquiry-basket-context';
import { createBasketInquiryMessage } from '@/features/inquiry-basket/lib/basket-inquiry';
import { describeConfig, normalizeConfig } from '@/features/studio/data/services';
import { toQuery } from '@/features/studio/data/saved-design';
import type { StudioConfig } from '@/features/studio/data/types';
import { isPreview } from '@/shared/config/env';

import { composePicture } from '../lib/layers';
import type { Surface } from '../surfaces';

const secondary = 'flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-3 text-center text-sm font-semibold text-primary hover:border-secondary';

interface PhotoActionsProps {
  surface: Surface;
  config: StudioConfig;
  frame: RefObject<HTMLDivElement | null>;
  ready: boolean;
  /** Feet, by the id of the studio's size choices. The first two make the area. */
  sizes: Record<string, number>;
  onReset: () => void;
}

export function PhotoActions({ config, frame, onReset, ready, sizes, surface }: PhotoActionsProps) {
  const { designs, openDrawer, saveDesign } = useInquiryBasket();
  const [failed, setFailed] = useState(false);
  const { full: service } = surface;

  // The 3D room only offers whole feet within a range, so save the nearest size it knows. Halves round up: too much material beats too little.
  const nearest = Object.fromEntries(
    service.groups
      .filter((group) => group.kind === 'size' && sizes[group.id])
      .map((group) => [group.id, group.options(config).reduce((best, { id }) => (Math.abs(Number(id) - sizes[group.id]) <= Math.abs(Number(best) - sizes[group.id]) ? id : best), '99')]),
  );
  // Only what the visitor could choose here. The rest comes from the photo tool's own defaults.
  const chosen = Object.fromEntries(surface.service.groups.map((group) => [group.id, config[group.id]]));
  const full = normalizeConfig(service, { ...surface.start, ...chosen, ...nearest });
  const design = { service: service.slug, query: toQuery(full) };
  const saved = designs.some((entry) => entry.service === design.service && entry.query === design.query);
  const caption = describeConfig(surface.service, config).slice(0, 3).map((choice) => choice.value).join(', ');
  const [first, second] = Object.values(sizes);
  const advice = service.advice?.(full);
  const message = `${createBasketInquiryMessage([], [design])}\n\nI tried this on a photo of my own ${surface.id} (about ${first} x ${second} ft). I will send the picture here.`;

  async function share() {
    setFailed(false);
    const layer = (name: string) => frame.current?.querySelector<HTMLCanvasElement>(`canvas[data-layer=${name}], [data-layer=${name}] canvas`);
    const [base, panel, shading, cutout] = [layer('base'), layer('panel'), layer('shading'), layer('cutout')];
    if (!base || !panel || !shading || !cutout) return;
    const blob = await composePicture(base, panel, shading, cutout, caption);
    if (!blob) {
      setFailed(true);
      return;
    }
    const file = new File([blob], surface.copy.file, { type: 'image/jpeg' });
    if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      // Closing the share sheet also lands in catch, and needs no message.
      await navigator.share({ files: [file], text: `My ${surface.id}, designed with Ajjoria` }).catch(() => undefined);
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
      {advice ? <p className="text-sm leading-5 text-primary">{advice}</p> : null}
      <p className="text-sm text-primary">
        About <strong className="tabular-nums">{first} × {second} ft</strong>, {Math.round(first * second)} sq ft of {surface.id === 'wall' ? 'panelling' : 'ceiling'}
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
        <a href={createContactUrl(message, `${service.name} quote`)} target={contactChannel === 'whatsapp' ? '_blank' : undefined} rel="noreferrer" className={secondary}>
          Get a quote
        </a>
      </div>
      {failed ? <p role="alert" className="text-sm text-[#a3341c]">The picture could not be saved. Take a screenshot instead.</p> : null}
      <div className="flex justify-between text-sm font-semibold text-primary">
        <button type="button" onClick={onReset} className="min-h-11 underline underline-offset-4">Use another photo</button>
        <Link to={`/services/${service.slug}?${design.query}`} className="flex min-h-11 items-center underline underline-offset-4">Open in 3D room</Link>
      </div>
    </div>
  );
}
