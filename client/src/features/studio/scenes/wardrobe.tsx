import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';

import type { StudioConfig } from '../data/types';
import { MirrorGlass, Plant, Room, Rug, warmLight } from '../engine/furniture';
import { WallPanel } from '../engine/panels';
import { Box, Cylinder, Fabric, FEET, Glow, Wash, type Vec3 } from '../engine/parts';
import { floorChoice } from '../engine/floor-choice';
import Stage, { type Mood } from '../engine/stage';

const bodyHeight = 2.15;
const loftHeight = 0.5;
const depth = 0.6;

/** Eases towards the target angle or position, asking for new frames only while it is still moving. */
function Moving({ children, position, slide = 0, turn = 0 }: { position: Vec3; turn?: number; slide?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const [x, y, z] = position;

  // Start already in place, so a shared link to an open wardrobe opens open.
  const start = useRef({ x: x + slide, turn });
  useLayoutEffect(() => {
    ref.current?.position.setX(start.current.x);
    ref.current?.rotation.set(0, start.current.turn, 0);
  }, []);

  useEffect(() => invalidate(), [invalidate, slide, turn, x]);

  useFrame((_, delta) => {
    const door = ref.current;
    if (!door) {
      return;
    }
    const step = Math.min(delta, 0.05);
    door.rotation.y = THREE.MathUtils.damp(door.rotation.y, turn, 4.5, step);
    door.position.x = THREE.MathUtils.damp(door.position.x, x + slide, 4.5, step);
    if (Math.abs(door.rotation.y - turn) > 0.001 || Math.abs(door.position.x - x - slide) > 0.001) {
      invalidate();
    }
  });

  return <group ref={ref} position-y={y} position-z={z}>{children}</group>;
}

function DoorFace({ config, height, index, mirror, width }: { config: StudioConfig; width: number; height: number; index: number; mirror: boolean }) {
  if (config.type === 'glass') {
    const bar = 0.03;
    return (
      <group>
        {[-1, 1].map((side) => (
          <group key={side}>
            <Box size={[bar, height, 0.024]} position={[(side * (width - bar)) / 2, 0, 0]} finish={config.metal} />
            <Box size={[width, bar, 0.024]} position={[0, (side * (height - bar)) / 2, 0]} finish={config.metal} />
          </group>
        ))}
        <Box castShadow={false} size={[width - bar, height - bar, 0.006]} radius={0}>
          <meshPhysicalMaterial color="#d9cdb8" transparent opacity={0.3} roughness={0.12} clearcoat={1} depthWrite={false} />
        </Box>
        {Array.from({ length: Math.round(width / 0.024) }, (_, rib, all = Math.round(width / 0.024)) => (
          <Box key={rib} castShadow={false} size={[0.004, height - bar * 2, 0.006]} position={[-width / 2 + bar + ((width - bar * 2) / all) * (rib + 0.5), 0, 0.005]} radius={0}>
            <meshBasicMaterial color="#fff4e0" transparent opacity={0.17} depthWrite={false} />
          </Box>
        ))}
      </group>
    );
  }

  return (
    <group>
      <Box size={[width, height, 0.022]} finish={config.front} offset={[index * 0.41, 0]} />
      {config.style === 'fluted' ? <WallPanel profile="fluted" finish={config.front} width={width} height={height} position={[0, -height / 2, 0]} /> : null}
      {mirror ? <Box size={[width - 0.02, height - 0.02, 0.006]} position={[0, 0, 0.014]} finish="steel"><MirrorGlass /></Box> : null}
    </group>
  );
}

function Handle({ finish, x }: { finish: string; x: number }) {
  return (
    <group position={[x, 0, 0.055]}>
      <Cylinder radius={0.008} height={0.62} finish={finish} segments={16} />
      {[-0.24, 0.24].map((y) => <Cylinder key={y} radius={0.006} height={0.035} position={[0, y, -0.017]} rotation={[Math.PI / 2, 0, 0]} finish={finish} segments={10} />)}
    </group>
  );
}

const clothes = ['ivory', 'sand', 'forest', 'greige', 'ink', 'clay', 'ivory', 'sage', 'charcoal', 'mustard'];

function Clothes({ long, seed, width, y }: { width: number; y: number; long: boolean; seed: number }) {
  const count = Math.floor((width - 0.12) / 0.055);
  return (
    <group position={[0, y, 0.3]}>
      <Cylinder radius={0.012} height={width - 0.03} rotation={[0, 0, Math.PI / 2]} finish="brass" segments={16} />
      {Array.from({ length: count }, (_, index) => {
        const drop = (long ? 1.05 : 0.68) + ((index * 13 + seed * 5) % 7) * 0.025;
        const x = -((count - 1) * 0.055) / 2 + index * 0.055;
        const color = clothes[(index + seed * 3) % clothes.length];
        return (
          <group key={index} position={[x, 0, 0]} rotation={[0, Math.PI / 2 + (((index * 7) % 5) - 2) * 0.035, 0]}>
            <Cylinder radius={0.002} height={0.07} position={[0, -0.03, 0]} finish="steel" segments={6} />
            <mesh castShadow receiveShadow position={[0, -0.07 - drop / 2, 0]} scale={[1, 1, 0.12]}>
              <cylinderGeometry args={[0.13, 0.2, drop, 14, 1]} />
              <Fabric color={color} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Folded({ position, seed }: { position: Vec3; seed: number }) {
  return (
    <group position={position}>
      {[0, 1, 2, 3].map((layer) => (
        <Box key={layer} size={[0.28, 0.045, 0.32]} position={[0, 0.024 + layer * 0.047, 0]} radius={0.018}><Fabric color={clothes[(layer + seed) % clothes.length]} /></Box>
      ))}
    </group>
  );
}

function Bay({ config, index, width, x }: { config: StudioConfig; index: number; width: number; x: number }) {
  const inside = config.inside;
  const kind = index % 3;
  const shelf = (y: number) => <Box key={y} size={[width - 0.02, 0.02, 0.5]} position={[0, y, 0.27]} finish={inside} grain="horizontal" />;
  return (
    <group position={[x, 0, 0]}>
      <Box size={[0.02, bodyHeight, depth - 0.04]} position={[-width / 2, bodyHeight / 2, 0.29]} finish={inside} />
      <Box size={[0.02, bodyHeight, depth - 0.04]} position={[width / 2, bodyHeight / 2, 0.29]} finish={inside} />
      {kind === 0 ? <Clothes width={width} y={1.95} long seed={index} /> : null}
      {kind === 0 ? shelf(0.5) : null}
      {kind === 0 ? <Folded position={[0, 0.51, 0.3]} seed={index} /> : null}
      {kind === 1 ? (
        <group>
          {[0.86, 1.2, 1.54, 1.86].map(shelf)}
          <Folded position={[-width * 0.2, 0.87, 0.3]} seed={2} />
          <Folded position={[width * 0.2, 1.21, 0.3]} seed={5} />
          <Folded position={[-width * 0.16, 1.55, 0.3]} seed={7} />
          <Box size={[0.26, 0.17, 0.16]} position={[width * 0.18, 0.955, 0.32]} radius={0.03} finish="clay" gloss="satin" />
          {[0.2, 0.44, 0.68].map((y) => (
            <group key={y}>
              <Box size={[width - 0.03, 0.225, 0.02]} position={[0, y, 0.5]} finish={inside} grain="horizontal" offset={[0, y]} />
              <Cylinder radius={0.01} height={0.02} rotation={[Math.PI / 2, 0, 0]} position={[0, y, 0.52]} finish={config.metal} />
            </group>
          ))}
        </group>
      ) : null}
      {kind === 2 ? (
        <group>
          {shelf(1.05)}
          <Clothes width={width} y={1.98} long={false} seed={index + 2} />
          <Clothes width={width} y={0.96} long={false} seed={index + 4} />
        </group>
      ) : null}
      <mesh position={[0, bodyHeight - 0.03, 0.5]}><boxGeometry args={[width - 0.05, 0.008, 0.012]} /><Glow color={warmLight} strength={3} /></mesh>
      <Wash color={warmLight} intensity={8} size={[width - 0.05, 0.07]} position={[0, bodyHeight - 0.04, 0.53]} rotation={[-Math.PI / 2 + 0.4, 0, 0]} />
    </group>
  );
}

export default function WardrobeScene({ config }: { config: StudioConfig }) {
  const width = Number(config.width) * FEET;
  const mood = config.mood as Mood;
  const open = config.doors === 'open';
  const sliding = config.type === 'sliding';
  const hasLoft = config.loft === 'yes';
  const total = bodyHeight + (hasLoft ? loftHeight : 0);
  const room = Math.max(width + 1.7, 3.4);
  const height = 2.85;

  const bays = Math.max(2, Math.round(width / 0.9));
  const bay = width / bays;
  const panels = sliding ? (width > 2.6 ? 3 : 2) : bays * 2;
  const panel = width / panels;

  return (
    <Stage label="3D preview of your wardrobe" mood={mood} span={room} view={{ target: [0, 1.25, 0.3], direction: [-0.34, 0.06, 1], frame: [width + (open && !sliding ? 2 : 1.5), 3.3], azimuth: 0.5 }}>
      <Room width={room} height={height} floor={floorChoice('oak-herringbone')} wall={config.wall} />

      <group>
        <Box size={[width, 0.08, depth - 0.06]} position={[0, 0.04, 0.27]} finish="black" />
        <Box size={[width, bodyHeight, 0.012]} position={[0, bodyHeight / 2, 0.012]} finish={config.inside} radius={0} />
        <Box size={[width + 0.04, 0.025, depth]} position={[0, 0.09, depth / 2]} finish={config.inside} grain="horizontal" />
        <Box size={[width + 0.04, 0.025, depth]} position={[0, bodyHeight, depth / 2]} finish={config.type === 'glass' ? config.inside : config.front} grain="horizontal" />
        {[-1, 1].map((side) => <Box key={side} size={[0.022, total, depth + 0.02]} position={[side * (width / 2 + 0.011), total / 2, (depth + 0.02) / 2]} finish={config.type === 'glass' ? config.inside : config.front} />)}
        {Array.from({ length: bays }, (_, index) => <Bay key={`${bays}-${index}`} index={index} config={config} width={bay} x={-width / 2 + bay * (index + 0.5)} />)}

        {Array.from({ length: panels }, (_, index) => {
          const doorHeight = bodyHeight - 0.1;
          const y = 0.1 + doorHeight / 2;
          const centre = -width / 2 + panel * (index + 0.5);
          const mirror = config.type !== 'glass' && config.style === 'mirror' && (panels % 2 ? index === (panels - 1) / 2 : index === panels / 2 || (!sliding && index === panels / 2 - 1));

          if (sliding) {
            const target = open && index < panels - 1 ? (panels - 1 - index) * panel : 0;
            return (
              <Moving key={`s${panels}${index}`} position={[centre, y, depth + 0.02 + (index % 2) * 0.03 + (panels === 3 && index === 2 ? 0.06 : 0)]} slide={target}>
                <DoorFace config={config} width={panel + 0.02} height={doorHeight} index={index} mirror={mirror} />
                {[-1, 1].map((side) => <Box key={side} size={[0.014, doorHeight, 0.03]} position={[(side * panel) / 2, 0, 0.012]} finish={config.metal} />)}
              </Moving>
            );
          }

          const hingeLeft = index % 2 === 0;
          const side = hingeLeft ? 1 : -1;
          return (
            <Moving key={`h${panels}${index}`} position={[centre - (side * panel) / 2, y, depth + 0.012]} turn={open ? -side * 1.72 : 0}>
              <group position={[(side * panel) / 2, 0, 0]}>
                <DoorFace config={config} width={panel - 0.005} height={doorHeight} index={index} mirror={mirror} />
                <Handle finish={config.metal} x={side * (panel / 2 - 0.045)} />
              </group>
            </Moving>
          );
        })}

        {hasLoft
          ? Array.from({ length: bays }, (_, index) => (
              <Box key={index} size={[bay - 0.005, loftHeight - 0.02, depth]} position={[-width / 2 + bay * (index + 0.5), bodyHeight + 0.01 + loftHeight / 2, depth / 2 + 0.01]} finish={config.type === 'glass' ? config.inside : config.front} offset={[index * 0.3, 0.5]} />
            ))
          : null}
      </group>

      <Rug size={[Math.min(2.6, room * 0.7), 1.6]} color="ivory" pattern="lines" position={[0, 0, 2.1]} />
      <Plant position={[width / 2 + 0.45, 0, 0.45]} scale={1.15} />
      <Box size={[0.46, 0.4, 0.46]} radius={0.1} position={[width / 2 - 0.35, 0.21, 1.75]}><Fabric color="clay" /></Box>
    </Stage>
  );
}
