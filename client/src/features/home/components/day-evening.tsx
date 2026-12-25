import { useState } from 'react';

/** Two renders of the same room. The slider clips the top one, so dragging looks like dusk moving across the room. */
export function DayEvening() {
  const [split, setSplit] = useState(50);

  return (
    <figure>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] shadow-[0_30px_90px_rgba(19,33,29,0.14)] md:aspect-[16/9]">
        <img src={`${import.meta.env.BASE_URL}looks/room-evening.webp`} alt="The same living room in the evening with lamps on" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <img src={`${import.meta.env.BASE_URL}looks/room-day.webp`} alt="Living room in daylight" loading="lazy" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white" style={{ left: `${split}%` }}>
          <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-primary shadow-lg">
            <span aria-hidden className="material-symbols-outlined">arrow_range</span>
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(event) => setSplit(Number(event.target.value))}
          aria-label="Slide between day and evening"
          className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
    </figure>
  );
}
