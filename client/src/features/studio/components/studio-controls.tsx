import { useState } from 'react';

import { viewerGroups } from '../data/options';
import type { OptionGroup, StudioConfig, StudioOption, StudioService } from '../data/types';
import { swatchBackground } from './swatch-image';

interface ControlsProps {
  service: StudioService;
  config: StudioConfig;
  onChange: (groupId: string, value: string) => void;
}

function Options({ group, onChange, options, value }: { group: OptionGroup; options: StudioOption[]; value: string; onChange: (value: string) => void }) {
  if (group.kind === 'size') {
    const values = options.map((option) => Number(option.id));
    return (
      <div className="flex items-center gap-4">
        <input
          type="range"
          aria-label={group.label}
          min={Math.min(...values)}
          max={Math.max(...values)}
          value={value}
          aria-valuetext={`${value} feet`}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-full accent-[#13211d]"
        />
        <output className="w-14 shrink-0 text-right text-sm font-semibold tabular-nums text-primary">{value} ft</output>
      </div>
    );
  }

  if (group.kind === 'swatch') {
    return (
      <div role="radiogroup" aria-label={group.label} className="grid grid-cols-4 gap-x-3 gap-y-4">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button key={option.id} type="button" role="radio" aria-checked={selected} onClick={() => onChange(option.id)} className="group space-y-1.5 text-center">
              <span
                className={`block aspect-square w-full rounded-[0.6rem] shadow-[inset_0_0_0_1px_rgba(19,33,29,0.12)] outline-offset-2 transition-[outline-color] ${selected ? 'outline-2 outline-primary' : 'outline-2 outline-transparent group-hover:outline-secondary/60'}`}
                style={{ background: swatchBackground(option.swatch ?? option.id) }}
              />
              <span className={`block text-xs leading-4 ${selected ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>{option.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div role="radiogroup" aria-label={group.label} className={group.kind === 'card' ? 'grid grid-cols-2 gap-2.5' : 'flex flex-wrap gap-2'}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={`border text-left ${group.kind === 'card' ? 'rounded-[0.6rem] px-3.5 py-3' : 'min-h-11 rounded-full px-4 text-sm'} ${
              selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-white text-primary hover:border-secondary'
            }`}
          >
            <span className="block text-sm font-semibold">{option.label}</span>
            {option.note ? <span className={`mt-0.5 block text-xs leading-4 ${selected ? 'text-white/75' : 'text-muted-foreground'}`}>{option.note}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export function StudioControls({ config, onChange, service }: ControlsProps) {
  const groups = service.groups.filter((group) => !viewerGroups.includes(group.id) && !group.hidden?.(config));
  const [openId, setOpenId] = useState<string | null>(groups[0].id);

  return (
    <div className="divide-y divide-border">
      {groups.map((group) => {
        const options = group.options(config);
        const current = options.find((option) => option.id === config[group.id]);
        const open = openId === group.id;
        return (
          <section key={group.id}>
            <h3>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : group.id)}
                className="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left [font-family:Manrope,sans-serif] hover:bg-white/60"
              >
                <span className="flex-1 text-sm font-semibold text-primary">{group.label}</span>
                {current?.swatch ? <span className="h-5 w-5 rounded-full shadow-[inset_0_0_0_1px_rgba(19,33,29,0.15)]" style={{ background: swatchBackground(current.swatch) }} /> : null}
                <span className="text-sm text-muted-foreground">{current?.label}</span>
                <span aria-hidden className={`material-symbols-outlined text-[20px] text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}>
                  expand_more
                </span>
              </button>
            </h3>
            {open ? (
              <div className="px-5 pb-6 pt-1">
                <Options group={group} options={options} value={config[group.id]} onChange={(value) => onChange(group.id, value)} />
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
