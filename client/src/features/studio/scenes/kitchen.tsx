import type { ReactNode } from 'react';

import type { StudioConfig } from '../data/types';
import { boxGeometry } from '../engine/geometry';
import { Pendant, Plant, Room, Vase, warmLight, Window } from '../engine/furniture';
import { Box, Cylinder, FEET, Glow, Surface, Wash, type Gloss, type Vec3 } from '../engine/parts';
import { floorChoice } from '../engine/floor-choice';
import Stage, { type Mood } from '../engine/stage';
import { tileTexture } from '../engine/textures';
import type { TilePattern } from '../materials/draw';

const depth = 0.6;
const counterTop = 0.9;
const upperBottom = 1.5;
const upperHeight = 0.75;

interface RunProps {
  config: StudioConfig;
  length: number;
  position: Vec3;
  rotation?: number;
  uppers?: boolean;
  splash?: boolean;
  hob?: boolean;
  sink?: boolean;
  /** Space at the start of a run that sits behind a neighbouring run's corner. */
  blind?: number;
}

function Door({ config, finish, height, index, width, x, y, z }: { config: StudioConfig; finish: string; width: number; height: number; x: number; y: number; z: number; index: number }) {
  const gloss: Gloss = config.shutter === 'acrylic' ? 'gloss' : config.shutter === 'laminate' ? 'matte' : 'satin';
  const w = width - 0.005;
  const h = height - 0.005;
  const rail = 0.065;
  const offset: [number, number] = [index * 0.37, index * 0.21];

  return (
    <group position={[x, y, z]}>
      <Box size={[w, h, 0.02]} finish={finish} gloss={gloss} offset={offset} />
      {config.shutter === 'shaker' && h > 0.2 ? (
        <group position={[0, 0, 0.014]}>
          {[-1, 1].map((side) => (
            <group key={side}>
              <Box size={[w, rail, 0.012]} position={[0, (side * (h - rail)) / 2, 0]} finish={finish} gloss={gloss} />
              <Box size={[rail, h, 0.012]} position={[(side * (w - rail)) / 2, 0, 0]} finish={finish} gloss={gloss} />
            </group>
          ))}
        </group>
      ) : null}
    </group>
  );
}

function Handle({ finish, position, vertical }: { finish: string; position: Vec3; vertical?: boolean }) {
  return finish === 'none' ? null : (
    <group position={position} rotation={[0, 0, vertical ? 0 : Math.PI / 2]}>
      <Cylinder radius={0.006} height={0.2} finish={finish} segments={12} />
      {[-0.075, 0.075].map((y) => <Cylinder key={y} radius={0.005} height={0.03} position={[0, y, -0.015]} rotation={[Math.PI / 2, 0, 0]} finish={finish} segments={8} />)}
    </group>
  );
}

function Hob({ x }: { x: number }) {
  return (
    <group position={[x, counterTop + 0.005, 0.3]}>
      <Box size={[0.72, 0.012, 0.46]} finish="black" gloss="gloss" />
      {[[-0.22, 0.08], [0.22, 0.08], [0, -0.1]].map(([cx, cz]) => (
        <group key={cx} position={[cx, 0.014, cz]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.075, 0.007, 8, 32]} /><Surface finish="steel" /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.04, 0.008, 8, 24]} /><Surface finish="steel" /></mesh>
        </group>
      ))}
    </group>
  );
}

function Sink({ x }: { x: number }) {
  return (
    <group position={[x, counterTop, 0.3]}>
      <Box size={[0.62, 0.008, 0.42]} position={[0, 0.002, 0.02]} finish="steel" />
      <Box size={[0.54, 0.01, 0.34]} position={[0, 0.003, 0.02]}><meshStandardMaterial color="#5c5f60" metalness={0.8} roughness={0.35} /></Box>
      <Cylinder radius={0.014} height={0.32} position={[0, 0.16, -0.21]} finish="brass" />
      <mesh castShadow position={[0, 0.32, -0.12]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.09, 0.012, 12, 32, Math.PI]} /><Surface finish="brass" /></mesh>
      <Cylinder radius={0.012} height={0.05} position={[0, 0.3, -0.03]} finish="brass" />
    </group>
  );
}

function Splash({ config, height, width, x }: { config: StudioConfig; width: number; height: number; x: number }) {
  const position: Vec3 = [x, counterTop + height / 2, 0.008];
  if (config.splash === 'slab') {
    return <Box size={[width, height, 0.014]} position={position} finish={config.counter} radius={0} />;
  }
  return (
    <mesh receiveShadow position={position} geometry={boxGeometry([width, height, 0.014], 0, 'vertical', [0, 0])}>
      <meshPhysicalMaterial map={tileTexture(config.tile, config.splash as TilePattern)} roughness={0.22} clearcoat={0.4} />
    </mesh>
  );
}

function Run({ blind = 0, config, hob, length, position, rotation = 0, sink, splash = true, uppers = true }: RunProps) {
  const usable = length - blind;
  const count = Math.max(2, Math.round(usable / 0.6));
  const module = usable / count;
  const start = -length / 2 + blind;
  const centre = (index: number) => start + module * (index + 0.5);
  const hobAt = centre(Math.floor(count / 2));
  const recessed = config.handle === 'none';
  const front = depth - 0.01;
  const doorTop = recessed ? 0.83 : 0.86;

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <Box size={[length, 0.1, depth - 0.08]} position={[0, 0.05, depth / 2 - 0.04]} finish="black" gloss="matte" />
      <Box size={[length, 0.76, depth - 0.025]} position={[0, 0.48, (depth - 0.025) / 2]} finish="charcoal" gloss="matte" />
      {blind ? <Box size={[blind, 0.76, 0.02]} position={[start - blind / 2, 0.48, front]} finish={config.base} /> : null}
      {Array.from({ length: count }, (_, index) => {
        const drawers = index % 3 === 1;
        const heights = drawers ? [0.2, 0.24, doorTop - 0.1 - 0.44] : [doorTop - 0.1];
        return heights.map((height, row) => {
          const top = doorTop - heights.slice(0, row).reduce((sum, value) => sum + value, 0);
          return (
            <group key={`${index}-${row}`}>
              <Door config={config} finish={config.base} width={module} height={height} x={centre(index)} y={top - height / 2} z={front} index={index + row} />
              <Handle
                finish={config.handle}
                vertical={!drawers}
                position={drawers ? [centre(index), top - 0.06, front + 0.045] : [centre(index) + (index % 2 ? -1 : 1) * (module / 2 - 0.05), top - 0.16, front + 0.045]}
              />
            </group>
          );
        });
      })}
      <Box size={[length, 0.04, depth + 0.02]} position={[0, counterTop - 0.02, (depth + 0.02) / 2]} finish={config.counter} gloss="satin" grain="horizontal" radius={0.004} />
      {splash ? <Splash config={config} width={length} height={uppers ? upperBottom - counterTop : 0.6} x={0} /> : null}

      {uppers ? (
        <group>
          {Array.from({ length: count }, (_, index) => {
            if (hob && centre(index) === hobAt) {
              return (
                <group key={index} position={[hobAt, 0, 0]}>
                  <Box size={[module - 0.01, 0.07, 0.46]} position={[0, upperBottom + 0.12, 0.23]} finish="black" gloss="satin" />
                  <Box size={[0.26, upperHeight - 0.15, 0.26]} position={[0, upperBottom + 0.15 + (upperHeight - 0.15) / 2, 0.13]} finish="black" gloss="satin" />
                </group>
              );
            }
            return (
              <group key={index}>
                <Box size={[module - 0.002, upperHeight, 0.33]} position={[centre(index), upperBottom + upperHeight / 2, 0.165]} finish={config.upper} gloss="matte" />
                <Door config={config} finish={config.upper} width={module} height={upperHeight} x={centre(index)} y={upperBottom + upperHeight / 2} z={0.34} index={index + 9} />
                <Handle finish={config.handle} vertical position={[centre(index) + (index % 2 ? -1 : 1) * (module / 2 - 0.05), upperBottom + 0.16, 0.385]} />
              </group>
            );
          })}
          {/* LED strip under the upper cabinets: the worktop light every kitchen needs. */}
          <mesh position={[blind / 2, upperBottom - 0.006, 0.3]}><boxGeometry args={[usable - 0.05, 0.006, 0.014]} /><Glow color={warmLight} strength={2.8} /></mesh>
          <Wash color={warmLight} intensity={5} size={[usable, 0.08]} position={[blind / 2, upperBottom - 0.015, 0.26]} rotation={[-Math.PI / 2 + 0.35, 0, 0]} />
        </group>
      ) : null}
      {hob ? <Hob x={hobAt} /> : null}
      {sink ? <Sink x={centre(0) + module / 2} /> : null}
    </group>
  );
}

function TallUnit({ children, config, x }: { config: StudioConfig; x: number; children?: ReactNode }) {
  const height = upperBottom + upperHeight;
  return (
    <group position={[x, 0, 0]}>
      <Box size={[0.62, height, 0.61]} position={[0, height / 2, 0.305]} finish={config.base} gloss="matte" />
      <Door config={config} finish={config.base} width={0.62} height={0.62} x={0} y={0.41} z={0.62} index={4} />
      <Box size={[0.6, 0.56, 0.02]} position={[0, 1.04, 0.62]} finish="black" gloss="gloss" />
      <Cylinder radius={0.008} height={0.46} rotation={[0, 0, Math.PI / 2]} position={[0, 1.24, 0.66]} finish="steel" />
      <Box size={[0.6, 0.36, 0.02]} position={[0, 1.52, 0.62]} finish="black" gloss="gloss" />
      <Door config={config} finish={config.base} width={0.62} height={0.52} x={0} y={1.98} z={0.62} index={7} />
      {children}
    </group>
  );
}

function Stool({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <Cylinder radius={0.18} height={0.05} position={[0, 0.66, 0]} finish="oak" />
      <Cylinder radius={0.018} height={0.64} position={[0, 0.32, 0]} finish="brass" />
      <Cylinder radius={0.17} height={0.015} position={[0, 0.008, 0]} finish="brass" />
    </group>
  );
}

export default function KitchenScene({ config }: { config: StudioConfig }) {
  const { layout } = config;
  const mood = config.mood as Mood;
  const width = (layout === 'parallel' ? Math.min(Number(config.width), 11) : Number(config.width)) * FEET;
  const height = 2.75;
  const side = 2.15 + depth;
  const hasLeft = layout === 'l' || layout === 'u';
  const hasRight = layout === 'u';
  const tall = layout === 'straight' || layout === 'island' || layout === 'l';
  const left = -width / 2;
  const right = width / 2 - (tall ? 0.62 : 0);
  const decorX = tall ? width / 2 - 1.05 : width / 2 - 1.1;

  return (
    <Stage
      label="3D preview of your kitchen"
      mood={mood}
      span={width}
      view={{
        target: layout === 'parallel' ? [0, 1.15, 1] : [0, layout === 'island' ? 1.05 : 1.2, layout === 'island' ? 0.6 : 0.3],
        direction: layout === 'parallel' ? [0, 0.12, 1] : hasLeft && !hasRight ? [0.42, 0.16, 1] : [layout === 'u' ? 0 : -0.3, 0.16, 1],
        frame: [width * (layout === 'parallel' ? 1.15 : hasLeft ? 1.2 : 1.12), layout === 'island' ? 3.6 : layout === 'parallel' ? 3.1 : 2.9],
        azimuth: layout === 'parallel' || layout === 'u' ? 0.32 : 0.55,
        polar: [1.1, 1.6],
      }}
    >
      <Room width={width} height={height} depth={6} floor={floorChoice(config.floor)} wall="ivory" />

      {layout === 'parallel' ? (
        <group>
          <Run config={config} length={3} position={[left, 0, 1.55]} rotation={Math.PI / 2} hob />
          <Run config={config} length={3} position={[-left, 0, 1.55]} rotation={-Math.PI / 2} sink />
          <Window width={1.1} height={1.25} position={[0, 1.6, 0.01]} mood={mood} />
          <Plant position={[0, 0, 0.35]} scale={0.8} pot="clay" />
        </group>
      ) : (
        <Run config={config} length={right - left} position={[(left + right) / 2, 0, 0]} hob sink={!hasLeft && layout !== 'island'} />
      )}
      {hasLeft ? <Run config={config} length={side} position={[left, 0, side / 2]} rotation={Math.PI / 2} uppers={false} splash={false} sink /> : null}
      {hasLeft ? <Window width={1.3} height={1.15} position={[left + 0.005, 1.72, 1.5]} rotation={[0, Math.PI / 2, 0]} mood={mood} /> : null}
      {hasRight ? <Run config={config} length={side} position={[-left, 0, side / 2]} rotation={-Math.PI / 2} uppers={false} splash={false} /> : null}
      {tall ? <TallUnit config={config} x={width / 2 - 0.31} /> : null}

      {layout !== 'parallel' ? (
        <group position={[decorX, counterTop, 0.24]}>
          <Vase color="clay" stems scale={0.7} />
          <Box size={[0.24, 0.34, 0.02]} position={[-0.34, 0.17, -0.14]} rotation={[-0.14, 0, 0]} finish="oak" radius={0.008} />
        </group>
      ) : null}

      {layout === 'island' ? (
        <group position={[-0.2, 0, 1.75]}>
          <group rotation={[0, Math.PI, 0]}><Run config={{ ...config }} length={2.3} position={[0, 0, -0.3]} uppers={false} splash={false} /></group>
          <Box size={[2.3, 0.86, 0.03]} position={[0, 0.45, 0.33]} finish={config.base} gloss="satin" />
          <Box size={[2.5, 0.045, 1.02]} position={[0, counterTop + 0.004, 0.16]} finish={config.counter} gloss="satin" grain="horizontal" radius={0.005} />
          {[-1, 1].map((end) => <Box key={end} size={[0.05, counterTop, 1]} position={[end * 1.225, counterTop / 2, 0.16]} finish={config.counter} gloss="satin" radius={0.005} />)}
          {[-0.7, 0, 0.7].map((x) => <Stool key={x} position={[x, 0, 0.78]} />)}
          {[-0.65, 0, 0.65].map((x) => <Pendant key={x} position={[x, height, 0.15]} drop={0.85} mood={mood} metal={config.handle === 'black' ? 'black' : 'brass'} shape="cone" />)}
          <Vase color="ivory" stems scale={0.8} position={[0.55, counterTop + 0.026, 0.1]} />
        </group>
      ) : null}
    </Stage>
  );
}
