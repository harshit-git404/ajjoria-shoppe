import * as THREE from 'three';

import { cachedGeometry, applyMetricUv, ribbonGeometry } from './geometry';
import { Box, Glow, Surface, Wash, type Gloss, type Vec3 } from './parts';
import { warmLight } from './furniture';

export type PanelProfile = 'fluted' | 'slats' | 'moulding' | 'faceted' | 'grooved' | 'slab';

interface PanelProps {
  profile: PanelProfile;
  finish: string;
  gloss?: Gloss;
  width: number;
  height: number;
  position?: Vec3;
}

const panelDepth = 0.04;

function outline(profile: 'fluted' | 'slats' | 'grooved', width: number): [number, number][] {
  const points: [number, number][] = [[-width / 2, 0]];

  if (profile === 'fluted') {
    const ribs = Math.round(width / 0.055);
    const pitch = width / ribs;
    for (let rib = 0; rib < ribs; rib += 1) {
      for (let step = 0; step <= 8; step += 1) {
        const angle = (step / 8) * Math.PI;
        points.push([-width / 2 + pitch * (rib + 0.5) - (Math.cos(angle) * pitch) / 2, panelDepth - 0.022 + Math.sin(angle) * 0.022]);
      }
    }
  } else {
    const pitch = profile === 'slats' ? 0.062 : 0.6;
    const gap = profile === 'slats' ? 0.022 : 0.01;
    const back = profile === 'slats' ? 0.008 : panelDepth - 0.012;
    const count = Math.max(1, Math.round(width / pitch));
    const step = width / count;
    for (let index = 0; index < count; index += 1) {
      const x = -width / 2 + index * step;
      points.push([x + gap / 2, back], [x + gap / 2, panelDepth], [x + step - gap / 2, panelDepth], [x + step - gap / 2, back]);
    }
  }

  points.push([width / 2, 0]);
  return points;
}

function facetGeometry(width: number, height: number) {
  const columns = Math.max(2, Math.round(width / 0.32));
  const rows = Math.max(2, Math.round(height / 0.32));
  const w = width / columns;
  const h = height / rows;
  const positions: number[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = -width / 2 + column * w;
      const y = row * h;
      // Alternating the peak from corner to corner makes neighbouring tiles catch light differently.
      const flip = (row + column) % 2 === 0;
      const peak = [x + w * (flip ? 0.3 : 0.7), y + h * (row % 2 ? 0.32 : 0.68), 0.1];
      const base = panelDepth * 0.5;
      const corners = [[x, y, base], [x + w, y, base], [x + w, y + h, base], [x, y + h, base]];
      for (let side = 0; side < 4; side += 1) {
        positions.push(...corners[side], ...corners[(side + 1) % 4], ...peak);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return applyMetricUv(geometry);
}

function Frame({ finish, height, width, x, y }: { width: number; height: number; x: number; y: number; finish: string }) {
  const bar = 0.032;
  return (
    <group position={[x, y, 0.028]}>
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box size={[width, bar, 0.03]} position={[0, (side * (height - bar)) / 2, 0]} finish={finish} gloss="satin" radius={0.011} />
          <Box size={[bar, height, 0.03]} position={[(side * (width - bar)) / 2, 0, 0]} finish={finish} gloss="satin" radius={0.011} />
        </group>
      ))}
    </group>
  );
}

function Moulding({ finish, height, width }: { width: number; height: number; finish: string }) {
  const columns = Math.max(3, Math.round(width / 0.95));
  const gap = 0.11;
  const frame = (width - gap * (columns + 1)) / columns;
  const lower = 0.58;
  const upper = height - 1.24;
  return (
    <group>
      <Box size={[width, height, 0.02]} position={[0, height / 2, 0.01]} finish={finish} gloss="satin" radius={0} />
      <Box size={[width, 0.14, 0.035]} position={[0, 0.07, 0.018]} finish={finish} gloss="satin" radius={0.01} />
      <Box size={[width, 0.05, 0.05]} position={[0, 0.94, 0.025]} finish={finish} gloss="satin" radius={0.016} />
      <Box size={[width, 0.09, 0.07]} position={[0, height - 0.045, 0.035]} finish={finish} gloss="satin" radius={0.022} />
      {Array.from({ length: columns }, (_, index) => {
        const x = -width / 2 + gap * (index + 1) + frame * (index + 0.5);
        return (
          <group key={index}>
            <Frame width={frame} height={lower} x={x} y={0.54} finish={finish} />
            <Frame width={frame} height={upper} x={x} y={1.03 + upper / 2} finish={finish} />
          </group>
        );
      })}
    </group>
  );
}

function Slabs({ finish, gloss, height, width }: { width: number; height: number; finish: string; gloss?: Gloss }) {
  const count = Math.max(1, Math.round(width / 1.25));
  const slab = width / count;
  return (
    <group>
      {Array.from({ length: count }, (_, index) => (
        // Every second slab is mirrored. Fabricators call this book-matching: veins meet at the joint.
        <group key={index} position={[-width / 2 + slab * (index + 0.5), height / 2, panelDepth / 2]} scale={[index % 2 ? -1 : 1, 1, 1]}>
          <Box size={[slab - 0.004, height, panelDepth]} finish={finish} gloss={gloss} radius={0.002} />
        </group>
      ))}
    </group>
  );
}

export function WallPanel({ finish, gloss, height, position, profile, width }: PanelProps) {
  if (profile === 'moulding') {
    return <group position={position}><Moulding width={width} height={height} finish={finish} /></group>;
  }

  if (profile === 'slab') {
    return <group position={position}><Slabs width={width} height={height} finish={finish} gloss={gloss} /></group>;
  }

  const key = `panel:${profile}:${width.toFixed(3)}:${height.toFixed(3)}`;
  const geometry = cachedGeometry(key, () =>
    profile === 'faceted' ? facetGeometry(width, height) : ribbonGeometry(outline(profile, width), height, profile === 'fluted'),
  );

  return (
    <group position={position}>
      <mesh castShadow receiveShadow geometry={geometry}>
        <Surface finish={finish} gloss={gloss} />
      </mesh>
      {profile === 'slats' ? <Box size={[width, height, 0.006]} position={[0, height / 2, 0.006]} finish="black" gloss="matte" radius={0} /> : null}
    </group>
  );
}

export function HaloLight({ height, width }: { width: number; height: number }) {
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[(side * (width + 0.02)) / 2, height / 2, 0.012]}>
            <boxGeometry args={[0.012, height, 0.012]} />
            <Glow color={warmLight} strength={3.4} />
          </mesh>
          <Wash color={warmLight} intensity={5} size={[0.05, height]} position={[(side * width) / 2 + side * 0.03, height / 2, 0.05]} rotation={[0, side * -1.25, 0]} />
        </group>
      ))}
    </group>
  );
}

export function LightLines({ height, width }: { width: number; height: number }) {
  return (
    <group>
      {[-0.3, 0.3].map((share) => (
        <group key={share} position={[width * share, height / 2, 0.045]}>
          <mesh>
            <boxGeometry args={[0.014, height, 0.012]} />
            <Glow color={warmLight} strength={3.4} />
          </mesh>
          <pointLight color={warmLight} intensity={0.9} distance={2.6} position={[0, 0.5, 0.16]} />
          <pointLight color={warmLight} intensity={0.9} distance={2.6} position={[0, -0.6, 0.16]} />
        </group>
      ))}
    </group>
  );
}
