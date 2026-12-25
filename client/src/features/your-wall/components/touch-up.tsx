import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';

import type { Point } from '../lib/perspective';
import type { Touch } from '../lib/wall-mask';

const radius = 0.018;

/** Tap an object to flip it, or paint over the edge that needs fixing. */
export function TouchUp({ cover, onTouch }: { cover: boolean; onTouch: (touch: Touch) => void }) {
  const points = useRef<Point[]>([]);
  const [trail, setTrail] = useState<Point[]>([]);

  function locate(event: PointerEvent): Point {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)), y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)) };
  }

  function finish() {
    const stroke = points.current;
    points.current = [];
    setTrail([]);
    if (stroke.length === 0) return;
    const travel = Math.max(...stroke.map((point) => Math.hypot(point.x - stroke[0].x, point.y - stroke[0].y)));
    onTouch(travel < 0.012 ? { kind: 'tap', at: stroke[0], cover } : { kind: 'stroke', points: stroke, radius, cover });
  }

  return (
    <div
      className="absolute inset-0 cursor-crosshair touch-none"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        points.current = [locate(event)];
        setTrail(points.current);
      }}
      onPointerMove={(event) => {
        if (points.current.length === 0) return;
        points.current = [...points.current, locate(event)];
        setTrail(points.current);
      }}
      onPointerUp={finish}
      onPointerCancel={() => {
        points.current = [];
        setTrail([]);
      }}
    >
      {trail.length > 1 ? (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
          <polyline points={trail.map((point) => `${point.x * 100},${point.y * 100}`).join(' ')} fill="none" stroke={cover ? '#13211d' : '#e7c185'} strokeOpacity={0.6} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : null}
    </div>
  );
}
