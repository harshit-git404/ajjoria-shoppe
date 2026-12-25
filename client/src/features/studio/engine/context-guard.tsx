import { useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';

/** Phones take the graphics chip back from a page when memory runs low, which leaves a blank box. Report it so the viewer can offer a reload. */
export function ContextGuard() {
  const canvas = useThree((state) => state.gl.domElement);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    const onLost = () => setLost(true);
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [canvas]);

  if (lost) {
    throw new Error('The browser took back the graphics context.');
  }
  return null;
}
