import type { ThreeElements } from '@react-three/fiber';
import type { ReactNode } from 'react';
import * as THREE from 'three';

import { getFinish } from '../materials/finishes';
import type { FloorChoice } from './floor-choice';
import { boxGeometry, type Grain } from './geometry';
import { finishTexture, floorTexture, weaveTexture } from './textures';
import { useBaked } from './use-baked';

export type Vec3 = [number, number, number];
export type Gloss = 'matte' | 'satin' | 'gloss';

export const FEET = 0.3048;

/** One place that turns a finish id into a physically based material. */
export function Surface({ finish: id, gloss }: { finish: string; gloss?: Gloss }) {
  const finish = getFinish(id);
  const image = useBaked(id);
  const map = image && finishTexture(id, image);
  const roughness = gloss === 'gloss' ? 0.08 : gloss === 'satin' ? 0.35 : gloss === 'matte' ? 0.72 : finish.roughness;

  return (
    <meshPhysicalMaterial
      // A material compiled without a texture can't gain one later, so remount when that changes.
      key={map ? 'textured' : 'plain'}
      map={map}
      bumpMap={finish.family === 'wood' ? map : null}
      bumpScale={0.6}
      color={map ? '#ffffff' : finish.color}
      roughness={roughness}
      metalness={finish.metalness ?? 0}
      clearcoat={gloss === 'gloss' ? 0.9 : 0}
      clearcoatRoughness={0.04}
      side={THREE.DoubleSide}
    />
  );
}

export function Fabric({ color, sheen = 0.5 }: { color: string; sheen?: number }) {
  const weave = weaveTexture();
  const tone = getFinish(color).color;
  return (
    <meshPhysicalMaterial
      map={weave}
      bumpMap={weave}
      bumpScale={1.2}
      color={tone}
      roughness={0.95}
      sheen={sheen}
      sheenColor={tone}
      sheenRoughness={0.5}
      side={THREE.DoubleSide}
    />
  );
}

export function Glow({ color, strength = 3 }: { color: string; strength?: number }) {
  return <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(strength)} toneMapped={false} />;
}

type BoxProps = Omit<ThreeElements['mesh'], 'args' | 'children'> & {
  size: Vec3;
  finish?: string;
  gloss?: Gloss;
  radius?: number;
  grain?: Grain;
  offset?: [number, number];
  children?: ReactNode;
};

export function Box({ children, finish = 'ivory', gloss, grain = 'vertical', offset = [0, 0], radius = 0.003, size, ...rest }: BoxProps) {
  return (
    <mesh castShadow receiveShadow geometry={boxGeometry(size, radius, grain, offset)} {...rest}>
      {children ?? <Surface finish={finish} gloss={gloss} />}
    </mesh>
  );
}

export function Cylinder({
  bottom,
  children,
  finish = 'brass',
  height,
  radius,
  segments = 32,
  ...rest
}: Omit<ThreeElements['mesh'], 'args' | 'children'> & {
  radius: number;
  bottom?: number;
  height: number;
  finish?: string;
  segments?: number;
  children?: ReactNode;
}) {
  return (
    <mesh castShadow receiveShadow {...rest}>
      <cylinderGeometry args={[radius, bottom ?? radius, height, segments]} />
      {children ?? <Surface finish={finish} />}
    </mesh>
  );
}

/** Spins an outline around the vertical axis, like clay on a wheel: vases, lamp bases, bowls. */
export function Turned({ children, points, ...rest }: Omit<ThreeElements['mesh'], 'args' | 'children'> & { points: [number, number][]; children: ReactNode }) {
  const curve = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return (
    <mesh castShadow receiveShadow {...rest}>
      <latheGeometry args={[curve.getPoints(28), 40]} />
      {children}
    </mesh>
  );
}

export function Floor({ choice, depth, width, z }: { choice: FloorChoice; width: number; depth: number; z: number }) {
  const image = useBaked(choice.finish);
  const map = image && floorTexture(choice.finish, choice.pattern, image);
  const geometry = boxGeometry([width, 0.02, depth], 0, 'vertical', [0, 0]);
  return (
    <mesh receiveShadow geometry={geometry} position={[0, -0.01, z]}>
      <meshStandardMaterial key={map ? 'textured' : 'plain'} map={map} color={map ? '#ffffff' : getFinish(choice.finish).color} roughness={choice.pattern === 'slab' ? 0.18 : 0.48} />
    </mesh>
  );
}

/** Rectangular light panel: soft light with no shadow, cheap enough to use for LED strips. */
export function Wash({ color, intensity, position, rotation, size }: { color: string; intensity: number; position: Vec3; rotation: Vec3; size: [number, number] }) {
  return <rectAreaLight color={color} intensity={intensity * 6} position={position} rotation={rotation} width={size[0]} height={size[1]} />;
}
