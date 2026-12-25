import { Environment, Lightformer } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';

import type { StudioConfig } from '@/features/studio/data/types';
import { ContextGuard } from '@/features/studio/engine/context-guard';
import { warmLight } from '@/features/studio/engine/furniture';
import { WallPanel, type PanelProfile } from '@/features/studio/engine/panels';
import { Glow } from '@/features/studio/engine/parts';

import { matchCamera, type Quad } from '../lib/perspective';

interface PanelLayerProps {
  quad: Quad;
  aspect: number;
  /** Metres. */
  width: number;
  height: number;
  lens: number | null;
  config: StudioConfig;
  lightSide: number;
}

function PhotoCamera({ aspect, height, lens, quad, width }: Omit<PanelLayerProps, 'config' | 'lightSide'>) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    matchCamera(camera, quad, aspect, width, height, lens);
    invalidate();
  }, [aspect, camera, height, invalidate, lens, quad, size, width]);

  return null;
}

/** LED strips behind the panel edge: a bright line, and the glow it throws on the photographed wall. */
function PhotoHalo({ height, width }: { width: number; height: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 1;
    const context = canvas.getContext('2d')!;
    const fade = context.createLinearGradient(0, 0, 128, 0);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    fade.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = fade;
    context.fillRect(0, 0, 128, 1);
    return new THREE.CanvasTexture(canvas);
  }, []);

  return [-1, 1].map((side) => (
    <group key={side}>
      <mesh position={[(side * width) / 2 + side * 0.3, height / 2, 0.001]} scale={[side, 1, 1]}>
        <planeGeometry args={[0.6, height]} />
        <meshBasicMaterial color="#ffe3bd" map={map} transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[(side * (width + 0.012)) / 2, height / 2, 0.012]}>
        <boxGeometry args={[0.012, height, 0.012]} />
        <Glow color={warmLight} strength={2} />
      </mesh>
    </group>
  ));
}

export default function PanelLayer({ aspect, config, height, lens, lightSide, quad, width }: PanelLayerProps) {
  const glossy = config.material === 'pvc' || config.material === 'stone';

  return (
    <Canvas
      frameloop="demand"
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ manual: true }}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.NeutralToneMapping }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden
    >
      <ContextGuard />
      <PhotoCamera quad={quad} aspect={aspect} width={width} height={height} lens={lens} />
      <hemisphereLight args={['#fffdf9', '#c9beb0', 1]} />
      <directionalLight castShadow color="#fff8ee" intensity={1.9} position={[lightSide * width, height * 1.5, 3]} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.01}>
        <orthographicCamera attach="shadow-camera" args={[-width, width, height, -height, 0.1, 20]} />
      </directionalLight>
      <Environment frames={1} resolution={128} environmentIntensity={0.55}>
        <color attach="background" args={['#d9d2c6']} />
        <Lightformer intensity={4} color="#ffffff" position={[lightSide * 6, 3, 4]} scale={[5, 5, 1]} target={[0, 1, 0]} />
        <Lightformer intensity={1.5} color="#fff6ea" position={[0, 6, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]} />
      </Environment>
      <WallPanel profile={config.profile as PanelProfile} finish={config.finish} gloss={glossy ? 'gloss' : undefined} width={width} height={height} />
      {config.light === 'halo' ? <PhotoHalo width={width} height={height} /> : null}
    </Canvas>
  );
}
