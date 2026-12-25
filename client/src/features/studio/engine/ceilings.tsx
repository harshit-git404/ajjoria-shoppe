import { useMemo } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';

import type { StudioConfig } from '../data/types';
import { Box, Cylinder, Glow, Surface, type Vec3 } from './parts';

type Mood = 'day' | 'evening';

const glowColour: Record<string, string> = { warm: '#ffc07a', neutral: '#ffeeda' };

/** Four bars making a rectangle: used for tray borders, light strips and floating edges. */
function RectRing({ depth, finish, glow, height, thickness, width, y }: { width: number; depth: number; thickness: number; height: number; y: number; finish?: string; glow?: string }) {
  const bars: { size: Vec3; position: Vec3 }[] = [
    { size: [width, height, thickness], position: [0, y, (depth - thickness) / 2] },
    { size: [width, height, thickness], position: [0, y, -(depth - thickness) / 2] },
    { size: [thickness, height, depth - thickness * 2], position: [(width - thickness) / 2, y, 0] },
    { size: [thickness, height, depth - thickness * 2], position: [-(width - thickness) / 2, y, 0] },
  ];
  return bars.map((bar, index) => (
    <Box key={index} {...bar} castShadow={false} radius={0.002} finish={finish}>
      {glow ? <Glow color={glow} strength={2.6} /> : finish && finish !== 'ivory' ? undefined : <Plaster />}
    </Box>
  ));
}

export function Plaster() {
  return <meshStandardMaterial color="#f5f1e9" roughness={0.95} />;
}

/** Real LED strips light the slab above them. These lamps, aimed up from the ledge, do the same. */
function CoveLight({ color, depth, outward = false, power = 1, width, y }: { width: number; depth: number; y: number; color: string; power?: number; outward?: boolean }) {
  const tilt = outward ? -0.6 : 0.5;
  const strips: { position: Vec3; rotation: Vec3; size: [number, number] }[] = [
    { position: [0, y, depth / 2], rotation: [Math.PI / 2 - tilt, 0, 0], size: [width, 0.08] },
    { position: [0, y, -depth / 2], rotation: [Math.PI / 2 + tilt, 0, 0], size: [width, 0.08] },
    { position: [width / 2, y, 0], rotation: [Math.PI / 2, tilt, Math.PI / 2], size: [depth, 0.08] },
    { position: [-width / 2, y, 0], rotation: [Math.PI / 2, -tilt, Math.PI / 2], size: [depth, 0.08] },
  ];
  return strips.map((strip, index) => (
    <rectAreaLight key={index} color={color} intensity={60 * power} position={strip.position} rotation={strip.rotation} width={strip.size[0]} height={strip.size[1]} />
  ));
}

function Spot({ mood, position }: { position: Vec3; mood: Mood }) {
  return (
    <group position={position}>
      <Cylinder castShadow={false} radius={0.05} height={0.008} finish="ivory" />
      <Cylinder castShadow={false} radius={0.034} height={0.012}><Glow color="#ffe1b4" strength={mood === 'evening' ? 3 : 1.8} /></Cylinder>
    </group>
  );
}

function Chandelier({ mood, position }: { position: Vec3; mood: Mood }) {
  return (
    <group position={position}>
      <Cylinder radius={0.07} height={0.02} finish="brass" />
      <Cylinder radius={0.007} height={0.55} position={[0, -0.27, 0]} finish="brass" />
      {[[0.42, -0.55], [0.26, -0.4]].map(([radius, y]) => (
        <group key={radius} position={[0, y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[radius, 0.014, 14, 72]} /><Surface finish="brass" /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.013, 0]}><torusGeometry args={[radius, 0.008, 10, 72]} /><Glow color="#ffd9a0" strength={mood === 'evening' ? 3 : 1.6} /></mesh>
          {[0, 1, 2].map((arm) => (
            <group key={arm} rotation={[0, (arm * Math.PI) / 3, 0]}><Cylinder radius={0.004} height={radius * 2} rotation={[0, 0, Math.PI / 2]} finish="brass" segments={8} /></group>
          ))}
        </group>
      ))}
      <pointLight color="#ffd09a" intensity={mood === 'evening' ? 7 : 1.2} distance={7} position={[0, -0.75, 0]} />
    </group>
  );
}

function Fan({ position, wood }: { position: Vec3; wood: string }) {
  return (
    <group position={position}>
      <Cylinder radius={0.012} height={0.3} position={[0, -0.15, 0]} finish="brass" />
      <Cylinder radius={0.09} height={0.09} position={[0, -0.33, 0]} finish="brass" />
      {[0, 1, 2].map((blade) => (
        <group key={blade} rotation={[0, (blade * Math.PI * 2) / 3 + 0.4, 0]} position={[0, -0.34, 0]}>
          <Box size={[0.6, 0.012, 0.13]} position={[0.37, 0, 0]} rotation={[0.16, 0, 0]} finish={wood} grain="horizontal" radius={0.005} />
        </group>
      ))}
    </group>
  );
}

function Disc({ children, height, radius, y }: { radius: number; y: number; height: number; children?: ReactNode }) {
  return <Cylinder castShadow={false} radius={radius} height={height} position={[0, y, 0]} segments={96}>{children ?? <Plaster />}</Cylinder>;
}

/** Each ring's radius as a share of the room, and how far its top sits below the slab in metres. */
const rings = [[0.44, 0.05], [0.33, 0.13], [0.21, 0.21]];

/** Light spilling out from behind a ring. Painted on, because a circle of real lamps leaves blotches and slows phones down. */
function RingWash({ color, radius, spread, y }: { color: string; radius: number; spread: number; y: number }) {
  const geometry = useMemo(() => {
    const ring = new THREE.RingGeometry(radius - 0.05, radius + spread, 96, 12);
    const tint = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.2);
    const { count } = ring.attributes.position;
    const colours = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const away = Math.max(0, Math.hypot(ring.attributes.position.getX(index), ring.attributes.position.getY(index)) - radius) / spread;
      // Rounding can push `away` just past 1, and a negative number to the power 2.2 is not a number.
      const strength = 0.24 * Math.max(0, 1 - away) ** 2.2;
      colours.set([tint.r * strength, tint.g * strength, tint.b * strength], index * 3);
    }
    ring.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    return ring;
  }, [color, radius, spread]);

  return (
    <mesh geometry={geometry} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <meshBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** One false ceiling, hung from a slab at height `slab`. It runs from the far wall (z = 0) towards the viewer. */
export function CeilingDesign({ config, length, slab, width }: { config: StudioConfig; width: number; length: number; slab: number }) {
  const mood = config.mood as Mood;
  const glow = config.glow === 'off' ? null : glowColour[config.glow];
  const { accent, design } = config;
  const drop = design === 'plain' ? 0.1 : design === 'coffered' ? 0.2 : 0.24;
  const underside = slab - drop;
  const border = 0.62;
  const innerWidth = width - border * 2;
  const innerLength = length - border * 2;
  const minSide = Math.min(width, length);
  const spotRows = Math.max(3, Math.round(length / 1.2));
  const fixtureY = { cove: slab - 0.02, island: slab - 0.28, coffered: slab - 0.02, rafters: slab - 0.02, rings: slab - 0.3, plain: underside }[design] ?? slab;

  return (
      <group position={[0, 0, length / 2]}>
        {design === 'plain' ? <Box castShadow={false} size={[width, drop, length]} position={[0, slab - drop / 2, 0]} radius={0}><Plaster /></Box> : null}

        {design === 'cove' ? (
          <group>
            <RectRing width={width} depth={length} thickness={border} height={0.1} y={underside + 0.05} />
            <Box castShadow={false} size={[innerWidth + 0.3, 0.01, innerLength + 0.3]} position={[0, slab - 0.006, 0]} finish={accent} gloss="matte" radius={0}>{accent === 'ivory' ? <Plaster /> : undefined}</Box>
            <RectRing width={innerWidth + 0.05} depth={innerLength + 0.05} thickness={0.03} height={0.05} y={underside + 0.075} finish={accent === 'ivory' ? 'brass' : accent} />
            {glow ? <RectRing width={innerWidth + 0.14} depth={innerLength + 0.14} thickness={0.02} height={0.012} y={underside + 0.108} glow={glow} /> : null}
            {glow ? <CoveLight width={innerWidth + 0.12} depth={innerLength + 0.12} y={underside + 0.11} color={glow} /> : null}
          </group>
        ) : null}

        {design === 'island' ? (
          <group>
            <Box castShadow={false} size={[innerWidth, 0.1, innerLength]} position={[0, underside + 0.03, 0]} finish={accent} gloss="satin" radius={0.004}>{accent === 'ivory' ? <Plaster /> : undefined}</Box>
            {glow ? <RectRing width={innerWidth - 0.002} depth={innerLength - 0.002} thickness={0.03} height={0.02} y={underside + 0.1} glow={glow} /> : null}
            {glow ? <CoveLight outward width={innerWidth + 0.02} depth={innerLength + 0.02} y={underside + 0.09} color={glow} /> : null}
          </group>
        ) : null}

        {design === 'coffered' ? <Coffers width={width} length={length} slab={slab} accent={accent} glow={glow} /> : null}

        {design === 'rafters' ? (
          <group>
            <RectRing width={width} depth={length} thickness={0.3} height={0.12} y={slab - 0.06} />
            {Array.from({ length: Math.round(length / 0.42) }, (_, index, all = Math.round(length / 0.42)) => {
              const z = -length / 2 + (length / all) * (index + 0.5);
              return <Box key={index} castShadow={false} size={[width, 0.15, 0.075]} position={[0, slab - 0.16, z]} finish={accent} grain="horizontal" offset={[0, index * 0.43]} radius={0.004} />;
            })}
            {glow ? <RectRing width={width - 0.56} depth={length - 0.56} thickness={0.02} height={0.015} y={slab - 0.03} glow={glow} /> : null}
            {glow ? <CoveLight width={width - 0.62} depth={length - 0.62} y={slab - 0.2} color={glow} power={0.7} /> : null}
          </group>
        ) : null}

        {design === 'rings' ? (
          <group>
            {rings.map(([share, below], index) => {
              const radius = minSide * share;
              return (
                <group key={share}>
                  <Disc radius={radius} height={0.05} y={slab - below - 0.025} />
                  <mesh position={[0, slab - below - 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[radius, 0.02, 10, 96]} /><Surface finish={accent} /></mesh>
                  {glow ? <mesh position={[0, slab - below + 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[radius - 0.015, 0.012, 8, 96]} /><Glow color={glow} strength={2.6} /></mesh> : null}
                  {glow ? <RingWash color={glow} radius={radius} spread={minSide * (index === 0 ? 0.058 : 0.1)} y={index === 0 ? slab - 0.002 : slab - rings[index - 1][1] - 0.052} /> : null}
                </group>
              );
            })}
          </group>
        ) : null}

        {config.spots === 'yes' && design !== 'coffered'
          ? Array.from({ length: spotRows }, (_, index) => {
              const z = -length / 2 + (length / spotRows) * (index + 0.5);
              const y = design === 'plain' || design === 'cove' ? underside - 0.003 : design === 'rafters' ? slab - 0.123 : slab - 0.003;
              const x = design === 'rafters' ? width / 2 - 0.15 : width / 2 - 0.31;
              return [-1, 1].map((side) => <Spot key={`${index}${side}`} position={[side * x, y, z]} mood={mood} />);
            })
          : null}

        {config.fixture === 'chandelier' ? <Chandelier position={[0, fixtureY, -length * 0.04]} mood={mood} /> : null}
        {config.fixture === 'fan' ? <Fan position={[0, fixtureY - (design === 'rafters' ? 0.2 : 0), 0]} wood={accent === 'ivory' ? 'walnut' : accent} /> : null}
      </group>
  );
}

/** The first and last beams sit against a wall, so only the half inside the room exists. */
function edgeBeam(index: number, last: number) {
  return index === 0 ? { size: 0.5, shift: 0.25 } : index === last ? { size: 0.5, shift: -0.25 } : { size: 1, shift: 0 };
}

function Coffers({ accent, glow, length, slab, width }: { width: number; length: number; slab: number; accent: string; glow: string | null }) {
  const columns = Math.round(width / 1.25);
  const rows = Math.round(length / 1.25);
  const w = width / columns;
  const l = length / rows;
  const beam = 0.17;
  return (
    <group>
      {Array.from({ length: columns + 1 }, (_, index) => {
        const edge = edgeBeam(index, columns);
        return <Box key={`x${index}`} castShadow={false} size={[beam * edge.size, 0.2, length]} position={[-width / 2 + index * w + edge.shift * beam, slab - 0.1, 0]} radius={0.006}><Plaster /></Box>;
      })}
      {Array.from({ length: rows + 1 }, (_, index) => {
        const edge = edgeBeam(index, rows);
        return <Box key={`z${index}`} castShadow={false} size={[width, 0.198, beam * edge.size]} position={[0, slab - 0.1, -length / 2 + index * l + edge.shift * beam]} radius={0.006}><Plaster /></Box>;
      })}
      {Array.from({ length: columns * rows }, (_, index) => {
        const x = -width / 2 + ((index % columns) + 0.5) * w;
        const z = -length / 2 + (Math.floor(index / columns) + 0.5) * l;
        return (
          <group key={index} position={[x, 0, z]}>
            <Box castShadow={false} size={[w - beam, 0.01, l - beam]} position={[0, slab - 0.008, 0]} finish={accent} gloss="matte" radius={0} />
            <RectRing width={w - beam} depth={l - beam} thickness={0.045} height={0.045} y={slab - 0.035} />
            {glow ? <RectRing width={w - beam - 0.09} depth={l - beam - 0.09} thickness={0.012} height={0.01} y={slab - 0.02} glow={glow} /> : null}
          </group>
        );
      })}
    </group>
  );
}
