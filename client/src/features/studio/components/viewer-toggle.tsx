import type { OptionGroup, StudioConfig } from '../data/types';

/** A small switch that floats over the picture, such as Day or Evening. */
export function ViewerToggle({ config, group, onChange }: { group: OptionGroup; config: StudioConfig; onChange: (id: string, value: string) => void }) {
  return (
    <div role="radiogroup" aria-label={group.label} className="pointer-events-auto flex rounded-full bg-background/92 p-1 shadow-[0_8px_24px_rgba(19,33,29,0.14)]">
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
  );
}
