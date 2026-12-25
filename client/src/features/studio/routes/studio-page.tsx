import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';

import { CollectionCard } from '@/components/catalogue/collection-card';
import { collections } from '@/data/collections';
import { contactChannel, createContactUrl } from '@/features/contact/contact-channel';
import { useInquiryBasket } from '@/features/inquiry-basket/context/inquiry-basket-context';
import { createBasketInquiryMessage } from '@/features/inquiry-basket/lib/basket-inquiry';
import { ContractorWork } from '@/features/work/contractor-work';
import { isPreview } from '@/shared/config/env';
import { copyText } from '@/shared/lib/copy-text';

import { StudioControls } from '../components/studio-controls';
import { StudioViewer } from '../components/studio-viewer';
import { designPath, toQuery } from '../data/saved-design';
import { getService, lookImage, normalizeConfig, services } from '../data/services';
import type { StudioConfig, StudioService } from '../data/types';

const secondaryButton =
  'flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-3 text-sm font-semibold text-primary hover:border-secondary';

export function StudioPage() {
  const { slug } = useParams();
  const service = slug ? getService(slug) : undefined;

  // The key gives each service its own fresh state when moving between them.
  return service ? <Studio key={service.slug} service={service} /> : <Navigate to="/" replace />;
}

function Studio({ service }: { service: StudioService }) {
  const [params, setParams] = useSearchParams();

  // The address bar is the single source of truth: refresh, the back button and shared links all just work.
  const config = useMemo(() => normalizeConfig(service, Object.fromEntries(params)), [params, service]);
  const query = toQuery(config);

  useEffect(() => {
    const previous = document.title;
    document.title = `${service.name} | Ajjoria`;
    return () => {
      document.title = previous;
    };
  }, [service.name]);

  const apply = (next: StudioConfig) => setParams(normalizeConfig(service, next), { replace: true, preventScrollReset: true });
  const change = (groupId: string, value: string) => apply({ ...config, [groupId]: value });

  return (
    <div className="bg-background">
      <section className="mx-auto grid max-w-[1600px] gap-4 px-4 pb-6 pt-8 md:grid-cols-[1.2fr_1fr] md:items-end md:gap-12 md:px-8 md:pt-10">
        <h1 className="max-w-3xl text-balance font-display text-4xl leading-[1.12] text-primary md:text-5xl">{service.headline}</h1>
        <p className="max-w-xl text-base leading-7 text-muted-foreground md:justify-self-end">{service.intro}</p>
      </section>

      <section aria-label={`${service.name} designer`} className="mx-auto max-w-[1600px] lg:px-8">
        <div className="lg:grid lg:h-[calc(100dvh-6.5rem)] lg:max-h-[900px] lg:min-h-[620px] lg:grid-cols-[minmax(0,1fr)_380px] lg:overflow-hidden lg:rounded-[1.25rem] lg:border lg:border-border lg:shadow-[0_30px_90px_rgba(19,33,29,0.1)]">
          <div className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
            {/* On phones the preview sticks under the header, so it stays visible while choosing options below it. */}
            <div className="sticky top-[68px] z-20 h-[44dvh] lg:static lg:h-auto lg:min-h-0 lg:flex-1">
              <StudioViewer service={service} config={config} onChange={change} />
            </div>
            <LookStrip service={service} query={query} onPick={apply} />
          </div>
          <aside className="flex min-h-0 flex-col border-t border-border bg-background lg:border-l lg:border-t-0">
            <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              <StudioControls service={service} config={config} onChange={change} />
            </div>
            <Summary key={query} service={service} config={config} query={query} />
          </aside>
        </div>
        <p className="px-4 pt-3 text-sm text-muted-foreground lg:px-0">
          Previews are computer-made to help you choose. Real materials vary, so check samples before you decide.
        </p>
      </section>

      {service.slug === 'gifting' ? (
        <section className="container-luxury pt-24">
          <h2 className="section-heading mb-10 text-primary">Or start from a ready collection</h2>
          <div className="grid gap-8 lg:grid-cols-2">
            {collections.map((collection, index) => (
              <CollectionCard key={collection.id} collection={collection} index={index} />
            ))}
          </div>
        </section>
      ) : null}

      <MaterialTable service={service} />
      <ContractorWork service={service.slug} />
      <Closing service={service} />
    </div>
  );
}

function LookStrip({ onPick, query, service }: { service: StudioService; query: string; onPick: (config: StudioConfig) => void }) {
  return (
    <div className="border-t border-border bg-[#f5f3f2] px-4 py-4 md:px-5">
      <h2 className="mb-3 text-sm font-semibold text-primary [font-family:Manrope,sans-serif]">Start from a look</h2>
      <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto p-1">
        {service.looks.map((look) => {
          const active = toQuery(normalizeConfig(service, look.config)) === query;
          return (
            <button key={look.id} type="button" aria-pressed={active} onClick={() => onPick(look.config)} className="group w-36 shrink-0 space-y-1.5 text-left">
              <img
                src={lookImage(service, look.id)}
                alt=""
                width={1200}
                height={800}
                loading="lazy"
                className={`aspect-[3/2] w-full rounded-[0.5rem] object-cover outline-2 outline-offset-1 ${active ? 'outline-primary' : 'outline-transparent group-hover:outline-secondary/60'}`}
              />
              <span className="block truncate text-xs font-semibold text-primary">{look.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Services that can also be tried on the visitor's own photo. */
const photoTools: Partial<Record<StudioService['slug'], string>> = { 'wall-panelling': '/your-wall', 'false-ceiling': '/your-ceiling' };

function Summary({ config, query, service }: { service: StudioService; config: StudioConfig; query: string }) {
  const { designs, openDrawer, saveDesign } = useInquiryBasket();
  const [copied, setCopied] = useState(false);
  const design = { service: service.slug, query };
  const saved = designs.some((entry) => entry.service === service.slug && entry.query === query);
  const measures = service.measure?.(config) ?? [];
  const advice = service.advice?.(config);

  return (
    <div className="space-y-4 border-t border-border bg-white/70 p-5">
      {advice ? (
        <p className="flex gap-2.5 text-sm leading-5 text-primary">
          <span aria-hidden className="material-symbols-outlined mt-px text-[18px] text-[#8e6a2f]">
            lightbulb
          </span>
          {advice}
        </p>
      ) : null}
      {measures.length > 0 ? (
        <dl className="flex gap-8">
          {measures.map((measure) => (
            <div key={measure.label}>
              <dt className="text-xs text-muted-foreground">{measure.label}</dt>
              <dd className="text-sm font-semibold tabular-nums text-primary">{measure.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <button
        type="button"
        onClick={() => (saved ? openDrawer() : saveDesign(design))}
        className="w-full rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-[#24332f]"
      >
        {saved ? 'View my project' : 'Add to my project'}
      </button>
      <div className={isPreview ? 'grid' : 'grid grid-cols-2 gap-2'}>
        {isPreview ? null : (
          <button
            type="button"
            onClick={() => void copyText(`${window.location.origin}${designPath(design)}`).then(() => setCopied(true))}
            className={secondaryButton}
          >
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        )}
        <a
          href={createContactUrl(createBasketInquiryMessage([], [design]), `${service.name} quote`)}
          target={contactChannel === 'whatsapp' ? '_blank' : undefined}
          rel="noreferrer"
          className={secondaryButton}
        >
          Get a quote
        </a>
      </div>
      {photoTools[service.slug] ? (
        <Link to={`${photoTools[service.slug]}?${query}`} className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-primary underline underline-offset-4">
          See this on a photo of your room
        </Link>
      ) : null}
    </div>
  );
}

function MaterialTable({ service }: { service: StudioService }) {
  return (
    <section className="container-luxury py-24">
      <h2 className="section-heading mb-8 text-primary">{service.materials.title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-primary/25 text-muted-foreground">
              <th scope="col" className="py-3 pr-6">
                <span className="sr-only">Option</span>
              </th>
              {['Best for', 'Care', 'Watch out for'].map((heading) => (
                <th key={heading} scope="col" className="py-3 pr-6 font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {service.materials.rows.map((row) => (
              <tr key={row.name} className="border-b border-border align-top leading-6">
                <th scope="row" className="py-5 pr-6 font-display text-xl font-normal text-primary">
                  {row.name}
                </th>
                <td className="py-5 pr-6 text-primary">{row.bestFor}</td>
                <td className="py-5 pr-6 text-muted-foreground">{row.care}</td>
                <td className="py-5 text-muted-foreground">{row.watchOut}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Closing({ service }: { service: StudioService }) {
  const others = services.filter((other) => other.slug !== service.slug).slice(0, 3);

  return (
    <section className="hero-gradient text-white">
      <div className="container-luxury grid gap-14 py-20 md:grid-cols-2 md:gap-16">
        <div>
          <h2 className="section-heading">What we take care of</h2>
          <ul className="mt-8 divide-y divide-white/15">
            {service.includes.map((item) => (
              <li key={item} className="py-4 text-base text-white/88">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="section-heading">Goes well with</h2>
          <div className="mt-8 grid gap-4">
            {others.map((other) => (
              <Link key={other.slug} to={`/services/${other.slug}`} className="group flex items-center gap-4">
                <img src={lookImage(other, other.looks[0].id)} alt="" loading="lazy" className="h-20 w-28 rounded-[0.5rem] object-cover" />
                <span>
                  <span className="block font-display text-xl group-hover:text-[#e7c185]">{other.name}</span>
                  <span className="block text-sm text-white/72">{other.short}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
