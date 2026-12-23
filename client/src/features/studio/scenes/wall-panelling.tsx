import type { StudioConfig } from '../data/types';
import { Bed, Bedside, Books, Console, Mirror, Plant, Room, Rug, TableLamp, Television, Vase, warmLight } from '../engine/furniture';
import { HaloLight, LightLines, WallPanel, type PanelProfile } from '../engine/panels';
import { FEET, Glow, Wash } from '../engine/parts';
import { floorChoice } from '../engine/floor-choice';
import Stage, { type Mood } from '../engine/stage';

export default function WallPanellingScene({ config }: { config: StudioConfig }) {
  const width = Number(config.width) * FEET;
  const height = Number(config.height) * FEET;
  const panel = config.coverage === 'feature' ? width * 0.56 : width;
  const mood = config.mood as Mood;
  const glossy = config.material === 'pvc' || config.material === 'stone';

  return (
    <Stage label="3D preview of your wall panelling" mood={mood} span={width} view={{ target: [0, height * 0.46, 0], direction: [0.22, 0.06, 1], frame: [width * 1.08, height * 1.12] }}>
      <Room width={width} height={height} floor={floorChoice('oak-herringbone')} wall={config.wall} />
      <WallPanel profile={config.profile as PanelProfile} finish={config.finish} gloss={glossy ? 'gloss' : undefined} width={panel} height={height} position={[0, 0, 0.002]} />
      {config.light === 'halo' && config.coverage === 'feature' ? <HaloLight width={panel} height={height} /> : null}
      {config.light === 'halo' && config.coverage === 'full' ? <CeilingWash width={width} height={height} /> : null}
      {config.light === 'lines' ? <LightLines width={panel} height={height} /> : null}

      {config.room === 'living' ? (
        <group>
          <Console width={Math.min(2.4, width * 0.62)} finish={config.wall === 'ivory' ? 'smoked' : 'walnut'} position={[0, 0, 0.32]} />
          <Television width={1.45} position={[0, 1.36, 0.12]} />
          <Vase stems color="ivory" position={[Math.min(1.05, width * 0.27), 0.6, 0.32]} />
          <Books position={[-Math.min(0.95, width * 0.25), 0.6, 0.34]} />
          <Plant position={[width / 2 - 0.45, 0, 0.55]} scale={1.15} />
          <Rug size={[Math.min(3, width * 0.8), 1.8]} color="ivory" position={[0, 0, 2.1]} />
        </group>
      ) : null}
      {config.room === 'bedroom' ? (
        <group>
          <Rug size={[Math.min(3.4, width * 0.88), 2]} color="sand" position={[0, 0, 1.9]} />
          <Bed color="greige" position={[0, 0, 0.1]} />
          <Bedside position={[-1.28, 0, 0.1]} mood={mood} wood="walnut" />
          <Bedside position={[1.28, 0, 0.1]} mood={mood} wood="walnut" />
        </group>
      ) : null}
      {config.room === 'entry' ? (
        <group>
          <Console width={1.5} finish="ivory" position={[0, 0, 0.3]} />
          <Mirror radius={0.44} position={[0, 1.6, 0.13]} />
          <TableLamp position={[-0.52, 0.6, 0.3]} mood={mood} />
          <Vase stems color="clay" position={[0.5, 0.6, 0.3]} />
          <Plant position={[width / 2 - 0.42, 0, 0.5]} />
        </group>
      ) : null}
    </Stage>
  );
}

function CeilingWash({ height, width }: { width: number; height: number }) {
  return (
    <group>
      <mesh position={[0, height - 0.012, 0.13]}>
        <boxGeometry args={[width, 0.014, 0.02]} />
        <Glow color={warmLight} strength={3.2} />
      </mesh>
      <Wash color={warmLight} intensity={6} size={[width, 0.12]} position={[0, height - 0.03, 0.34]} rotation={[-1.25, 0, 0]} />
    </group>
  );
}
