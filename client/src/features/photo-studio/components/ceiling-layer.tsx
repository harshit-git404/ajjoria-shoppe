import { Environment, Lightformer } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

import type { StudioConfig } from '@/features/studio/data/types';
import { CeilingDesign, Plaster } from '@/features/studio/engine/ceilings';
import { ContextGuard } from '@/features/studio/engine/context-guard';

import { matchCeilingCamera, type CeilingView } from '../lib/ceiling-view';

RectAreaLightUniformsLib.init();

interface CeilingLayerProps {
  view: CeilingView;
  /** Metres. */
  width: number;
  length: number;
  config: StudioConfig;
  lightSide: number;
}

function PhotoCamera({ view }: { view: CeilingView }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    matchCeilingCamera(camera, view);
    invalidate();
  }, [camera, invalidate, size, view]);

  return null;
}

export default function CeilingLayer({ config, length, lightSide, view, width }: CeilingLayerProps) {
  const day = config.mood === 'day';

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ manual: true }}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.NeutralToneMapping }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden
    >
      <ContextGuard />
      <PhotoCamera view={view} />
      {/* A ceiling is lit from below, by daylight bouncing off the floor, so the ground colour does most of the work. */}
      <hemisphereLight args={day ? ['#fffdf9', '#f4ece0', 2] : ['#fff0dc', '#d3b596', 1.1]} />
      <directionalLight color={day ? '#fff8ee' : '#ffd9ae'} intensity={day ? 0.9 : 0.25} position={[lightSide * 6, -2.5, 5]} />
      <Environment key={config.mood} frames={1} resolution={128} environmentIntensity={day ? 0.4 : 0.25}>
        <color attach="background" args={[day ? '#d9d2c6' : '#5a4c40']} />
        <Lightformer intensity={day ? 3 : 1} color="#ffffff" position={[lightSide * 6, 0, 3]} scale={[5, 4, 1]} target={[0, 0, 0]} />
      </Environment>
      <group position={[width / 2, 0, 0]}>
        <mesh position={[0, 0, length / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width, length]} />
          <Plaster />
        </mesh>
        <CeilingDesign config={config} width={width} length={length} slab={0} />
      </group>
    </Canvas>
  );
}
