import { useState } from 'react';
import { Link } from 'react-router-dom';

import { toQuery } from '@/features/studio/data/saved-design';
import { getService, lookImage } from '@/features/studio/data/services';
import { getFinish } from '@/features/studio/materials/finishes';

const service = getService('interior-design')!;
const rooms = service.looks;

export function RoomHero() {
  const [active, setActive] = useState(0);
  // Images after the first load only once someone picks them, so the first paint stays fast.
  const [seen, setSeen] = useState([0]);
  const room = rooms[active];

  function show(index: number) {
    setSeen((current) => (current.includes(index) ? current : [...current, index]));
    setActive(index);
  }

  return (
    <section className="relative flex min-h-[calc(100dvh-68px)] flex-col justify-end overflow-hidden bg-primary md:justify-center">
      {rooms.map((entry, index) =>
        seen.includes(index) ? (
          <img
            key={entry.id}
            src={lookImage(service, entry.id)}
            alt={index === active ? `Living room preview: ${entry.name}` : ''}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            className={`absolute inset-0 h-[62%] w-full object-cover transition-opacity duration-700 md:h-full ${index === active ? 'opacity-100' : 'opacity-0'}`}
          />
        ) : null,
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-primary from-40% via-primary/80 via-50% to-transparent to-75% md:bg-gradient-to-r md:from-primary/95 md:from-10% md:via-primary/65 md:via-45% md:to-transparent md:to-75%" />

      <div className="relative mx-auto w-full max-w-[1600px] px-5 pb-10 pt-[44dvh] text-white md:px-16 md:py-20">
        <h1 className="max-w-[11ch] text-balance font-display text-5xl leading-[1.05] md:text-7xl">Your home, finished beautifully.</h1>
        <p className="mt-6 max-w-md text-lg leading-8 text-white/84">
          Kitchens, walls, ceilings, wardrobes and décor in Dehradun, with one person to call. Design each one here and see it before you spend.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link to={`/services/interior-design?${toQuery(room.config)}`} className="rounded-full bg-[#e7c185] px-7 py-4 text-sm font-semibold text-[#281900] hover:bg-[#edd09d]">
            Design this room
          </Link>
          <a href="#services" className="rounded-full border border-white/35 px-7 py-4 text-sm font-semibold text-white hover:bg-white/10">
            See all services
          </a>
        </div>
        <div className="mt-10 flex items-center gap-4 md:mt-14">
          <div role="radiogroup" aria-label="Change the room" className="flex gap-3">
            {rooms.map((entry, index) => (
              <button
                key={entry.id}
                type="button"
                role="radio"
                aria-checked={index === active}
                aria-label={entry.name}
                onClick={() => show(index)}
                className={`h-11 w-11 rounded-full outline-2 outline-offset-3 ${index === active ? 'outline-[#e7c185]' : 'outline-transparent hover:outline-white/50'}`}
                style={{ background: `linear-gradient(135deg, ${getFinish(entry.config.wall).color} 50%, ${getFinish(entry.config.sofa).color} 50%)` }}
              />
            ))}
          </div>
          <span aria-live="polite" className="text-sm text-white/84">{room.name}</span>
        </div>
      </div>
    </section>
  );
}
