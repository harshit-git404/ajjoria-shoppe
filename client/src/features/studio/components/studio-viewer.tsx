import { Component, Suspense, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { isPreview } from '@/shared/config/env';

import { viewerGroups } from '../data/options';
import { lookImage } from '../data/services';
import type { StudioConfig, StudioService } from '../data/types';
import { scenes } from '../scenes';

function supportsWebGl() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function StillImage({ message, onRetry, service }: { service: StudioService; message: string; onRetry?: () => void }) {
  return (
    <div className="absolute inset-0">
      <img src={lookImage(service, service.looks[0].id)} alt="" className="h-full w-full object-cover" />
      <div className="absolute inset-x-4 bottom-5 flex flex-wrap items-center gap-2 md:inset-x-5">
        <p role="status" className="rounded-full bg-primary/85 px-4 py-2 text-sm text-white">{message}</p>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="h-11 rounded-full bg-white px-5 text-sm font-semibold text-primary">
            Reload preview
          </button>
        ) : null}
      </div>
    </div>
  );
}

interface ViewerProps {
  service: StudioService;
  config: StudioConfig;
  onChange: (groupId: string, value: string) => void;
}

export function StudioViewer({ config, onChange, service }: ViewerProps) {
  const [canRender] = useState(supportsWebGl);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const Scene = scenes[service.slug];
  const unavailable = <StillImage service={service} message="Live 3D isn’t available on this device. Your choices still save." />;

  const stopped = (
    <StillImage
      service={service}
      message="The 3D preview stopped. Your choices are safe."
      onRetry={() => {
        setFailed(false);
        setAttempt(attempt + 1);
      }}
    />
  );

  function downloadImage() {
    const canvas = frame.current?.querySelector('canvas');
    canvas?.toBlob((blob) => {
      if (!blob) {
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `ajjoria-${service.slug}.png`;
      link.click();
      URL.revokeObjectURL(link.href);
    });
  }

  return (
    <div ref={frame} data-studio-frame className="relative h-full w-full overflow-hidden bg-muted">
      {canRender ? (
        <SceneBoundary key={attempt} fallback={stopped} onFail={() => setFailed(true)}>
          <Suspense fallback={<StillImage service={service} message="Loading live preview" />}>
            <Scene config={config} />
          </Suspense>
        </SceneBoundary>
      ) : (
        unavailable
      )}

      {canRender && !failed ? (
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2 md:inset-x-5 md:top-5">
          <div className="flex flex-wrap gap-2">
            {service.groups
              .filter((group) => viewerGroups.includes(group.id))
              .map((group) => (
                <div key={group.id} role="radiogroup" aria-label={group.label} className="pointer-events-auto flex rounded-full bg-background/92 p-1 shadow-[0_8px_24px_rgba(19,33,29,0.14)]">
                  {group.options(config).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={config[group.id] === option.id}
                      onClick={() => onChange(group.id, option.id)}
                      className={`h-9 rounded-full px-4 text-sm font-semibold ${config[group.id] === option.id ? 'bg-primary text-primary-foreground' : 'text-primary'}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              ))}
          </div>
          {isPreview ? null : (
            <button
              type="button"
              onClick={downloadImage}
              aria-label="Download this view as an image"
              className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background/92 text-primary shadow-[0_8px_24px_rgba(19,33,29,0.14)] hover:bg-white"
            >
              <span aria-hidden className="material-symbols-outlined text-[20px]">download</span>
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
