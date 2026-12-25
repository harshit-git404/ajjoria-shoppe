import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';

import { isUsable, type Point, type Quad } from '../lib/perspective';

const names = {
  wall: ['Top left corner of the wall', 'Top right corner of the wall', 'Bottom right corner of the wall', 'Bottom left corner of the wall'],
  ceiling: ['Left edge of the ceiling', 'Right edge of the ceiling', 'Far right corner of the ceiling', 'Far left corner of the ceiling'],
};
/** Small rooms rarely fit in one photo, so a corner may sit a little outside it. */
const clamp = (value: number) => Math.min(1.15, Math.max(-0.15, value));

/** Fingers hide the very corner they are placing, so show it enlarged somewhere else. */
function Loupe({ photo, point }: { photo: HTMLCanvasElement; point: Point }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    const view = Math.max(photo.width, photo.height) * 0.09;
    context.fillStyle = '#13211d';
    context.fillRect(0, 0, 240, 240);
    context.drawImage(photo, point.x * photo.width - view / 2, point.y * photo.height - view / 2, view, view, 0, 0, 240, 240);
    context.strokeStyle = '#e7c185';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(120, 84);
    context.lineTo(120, 156);
    context.moveTo(84, 120);
    context.lineTo(156, 120);
    context.stroke();
  }, [photo, point]);

  return (
    <canvas
      ref={ref}
      width={240}
      height={240}
      aria-hidden
      className={`pointer-events-none absolute top-2 z-10 h-20 w-20 md:h-28 md:w-28 rounded-full border-2 border-white shadow-lg ${point.x < 0.5 ? 'right-3' : 'left-3'}`}
    />
  );
}

export function CornerEditor({ kind, onChange, photo, quad }: { kind: 'wall' | 'ceiling'; photo: HTMLCanvasElement; quad: Quad; onChange: (quad: Quad) => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const grab = useRef<Point>({ x: 0, y: 0 });
  const [active, setActive] = useState<number | null>(null);

  function move(index: number, point: Point) {
    const next = quad.map((corner, position) => (position === index ? { x: clamp(point.x), y: clamp(point.y) } : corner)) as Quad;
    if (isUsable(next)) onChange(next);
  }

  function locate(event: PointerEvent): Point {
    const box = frame.current!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  }

  function handleKey(event: KeyboardEvent, index: number) {
    const step = event.shiftKey ? 0.02 : 0.004;
    const shift: Record<string, Point> = { ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 }, ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step } };
    if (shift[event.key]) {
      event.preventDefault();
      move(index, { x: quad[index].x + shift[event.key].x, y: quad[index].y + shift[event.key].y });
    }
  }

  const outline = quad.map((corner) => `${corner.x * 100},${corner.y * 100}`).join(' ');

  return (
    <div ref={frame} className="absolute inset-0">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <path d={`M0 0H100V100H0Z M${outline.replaceAll(' ', ' L')}Z`} fillRule="evenodd" fill="rgba(19,33,29,0.5)" />
        <polygon points={outline} fill="none" stroke="#e7c185" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
      {quad.map((corner, index) => (
        <button
          key={names[kind][index]}
          type="button"
          aria-label={`${names[kind][index]}. Drag it, or use the arrow keys.`}
          onKeyDown={(event) => handleKey(event, index)}
          onPointerDown={(event) => {
            const at = locate(event);
            grab.current = { x: corner.x - at.x, y: corner.y - at.y };
            event.currentTarget.setPointerCapture(event.pointerId);
            setActive(index);
          }}
          onPointerMove={(event) => {
            if (active !== index) return;
            const at = locate(event);
            move(index, { x: at.x + grab.current.x, y: at.y + grab.current.y });
          }}
          onPointerUp={() => setActive(null)}
          onPointerCancel={() => setActive(null)}
          className="absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full"
          style={{ left: `${corner.x * 100}%`, top: `${corner.y * 100}%` }}
        >
          <span className="h-6 w-6 rounded-full border-[3px] border-[#e7c185] bg-primary/50 shadow-md" />
        </button>
      ))}
      {active === null ? null : <Loupe photo={photo} point={quad[active]} />}
    </div>
  );
}
