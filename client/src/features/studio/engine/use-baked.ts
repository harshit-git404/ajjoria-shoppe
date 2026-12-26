import { useEffect, useReducer } from 'react';

import { bakedImage, loadBaked } from '../materials/baked';
import { getFinish } from '../materials/finishes';

/** Loads a finish's picture and redraws the surface when it arrives. Plain colours have no picture, so they are ready at once. */
export function useBaked(id: string) {
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  const plain = getFinish(id).pattern.type === 'plain';
  const image = plain ? null : bakedImage(id);
  const waiting = !plain && !image;

  useEffect(() => {
    if (!waiting) {
      return;
    }
    let mounted = true;
    void loadBaked(id).then(() => {
      if (mounted) {
        redraw();
      }
    });
    return () => {
      mounted = false;
    };
  }, [id, waiting]);

  return image;
}
