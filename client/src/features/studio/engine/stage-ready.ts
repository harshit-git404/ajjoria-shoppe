import { createContext } from 'react';

/** Called once the 3D scene has drawn its first frame, so the viewer can take away the still picture. */
export const StageReady = createContext<() => void>(() => {});
