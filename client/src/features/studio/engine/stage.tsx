import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

import type { Vec3 } from './parts';

RectAreaLightUniformsLib.init();

export type Mood = 'day' | 'evening';

export interface View {
  target: Vec3;
  /** Direction from the target to the camera. */
  direction: Vec3;
  /** Width and height, in metres, that must stay visible at the target. */
  frame: [number, number];
  azimuth?: number;
  polar?: [number, number];
}

const fov = 38;

function CameraRig({ view }: { view: View }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const { direction, frame, target } = view;
  const key = [...target, ...direction, ...frame].join();

  useEffect(() => {
    const aspect = size.width / size.height;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    // Phones are tall and narrow. Fitting the full width would make the room tiny, so allow the sides to crop.
    const widthShare = aspect < 1 ? 0.68 : 1;
    const distance = Math.max(frame[1] / 2 / halfTan, (frame[0] * widthShare) / 2 / (halfTan * aspect));
    camera.position
      .set(...direction)
      .normalize()
      .multiplyScalar(distance)
      .add(new THREE.Vector3(...target));
    camera.lookAt(...target);
    invalidate();
    // Only reframe when the room or the window changes, never when a colour does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, size.width, size.height, camera, invalidate]);

  const angle = Math.atan2(direction[0], direction[2]);
  const spread = view.azimuth ?? 0.6;

  return (
    <OrbitControls
      makeDefault
      target={target}
      enablePan={false}
      enableZoom={false}
      minAzimuthAngle={angle - spread}
      maxAzimuthAngle={angle + spread}
      minPolarAngle={view.polar?.[0] ?? 1.2}
      maxPolarAngle={view.polar?.[1] ?? 1.62}
      rotateSpeed={0.45}
      dampingFactor={0.08}
    />
  );
}

function Lights({ mood, span }: { mood: Mood; span: number }) {
  const day = mood === 'day';
  return (
    <>
      <hemisphereLight args={day ? ['#fffdf9', '#c9beb0', 0.72] : ['#fff0dc', '#a58c74', 0.85]} />
      <directionalLight
        castShadow
        color={day ? '#fff8ee' : '#ffe6c9'}
        intensity={day ? 1.7 : 0.7}
        position={[span * 0.9, 4.6, 6.5]}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={6}
      >
        <orthographicCamera attach="shadow-camera" args={[-6, 6, 6, -6, 0.5, 20]} />
      </directionalLight>
      {/* A small softbox studio rendered once into a reflection map. It replaces a downloaded HDR photo. */}
      <Environment key={mood} frames={1} resolution={256} environmentIntensity={day ? 0.45 : 0.55}>
        <color attach="background" args={[day ? '#d9d2c6' : '#5a4c40']} />
        <Lightformer intensity={day ? 5 : 2} color="#ffffff" position={[6, 3, 4]} scale={[5, 5, 1]} target={[0, 1, 0]} />
        <Lightformer intensity={day ? 2 : 1.4} color="#ffe2b8" position={[-6, 2, 3]} scale={[3, 5, 1]} target={[0, 1, 0]} />
        <Lightformer intensity={day ? 2 : 1} color="#fff6ea" position={[0, 6, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]} />
      </Environment>
    </>
  );
}

/** Phones take the graphics chip back from a page when memory runs low, which leaves a blank box. Report it so the viewer can offer a reload. */
function ContextGuard() {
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

function Effects({ rich }: { rich: boolean }) {
  // AO darkens corners and joints where light struggles to reach. It is the biggest single step from "3D model" to "photo".
  return rich ? (
    <EffectComposer multisampling={0}>
      <N8AO aoRadius={0.7} distanceFalloff={0.6} intensity={2.6} color="#2a1c10" quality="medium" halfRes />
      {/* Neutral tone mapping keeps colours true to the swatch, which matters more here than a filmic look. */}
      <Bloom mipmapBlur intensity={0.35} luminanceThreshold={1.5} luminanceSmoothing={0.2} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
    </EffectComposer>
  ) : (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={0.3} luminanceThreshold={1.5} luminanceSmoothing={0.2} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}

export default function Stage({ children, label, mood, span, view }: { children: ReactNode; label: string; mood: Mood; span: number; view: View }) {
  // Touch devices get the lighter pipeline: phones overheat long before they run out of pixels.
  const rich = !window.matchMedia('(pointer: coarse)').matches;

  return (
    <Canvas
      // Draw only when something changes, instead of 60 times a second. Saves battery and keeps laptops quiet.
      frameloop="demand"
      shadows="percentage"
      dpr={[1, rich ? 1.75 : 1.5]}
      camera={{ fov, near: 0.1, far: 60, position: [0, 1.4, 6] }}
      gl={{ antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.NoToneMapping }}
      aria-label={label}
      role="img"
      style={{ touchAction: 'pan-y' }}
    >
      <color attach="background" args={[mood === 'day' ? '#e9e2d7' : '#1d1a17']} />
      <Lights mood={mood} span={span} />
      {children}
      <ContextGuard />
      <CameraRig view={view} />
      <Effects rich={rich} />
    </Canvas>
  );
}
