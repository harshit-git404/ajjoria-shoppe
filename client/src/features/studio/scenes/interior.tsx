import type { StudioConfig } from '../data/types';
import { Armchair, Artwork, CoffeeTable, Curtain, FloorLamp, Mirror, Plant, Room, Rug, Sofa, warmLight, Window } from '../engine/furniture';
import { WallPanel } from '../engine/panels';
import { Box, Glow, Wash } from '../engine/parts';
import { floorChoice } from '../engine/floor-choice';
import Stage, { type Mood } from '../engine/stage';

const width = 5.2;
const depth = 5.6;
const height = 2.95;

export default function InteriorScene({ config }: { config: StudioConfig }) {
  const mood = config.mood as Mood;
  const panel = 3.1;

  return (
    <Stage label="3D preview of your living room" mood={mood} span={width} view={{ target: [-0.1, 1.2, 0.7], direction: [0.3, 0.1, 1], frame: [5.7, 3.5], azimuth: 0.45, polar: [1.2, 1.6] }}>
      <Room width={width} height={height} depth={depth} floor={floorChoice(config.floor)} wall={config.wall} />

      {config.feature === 'moulding' ? <WallPanel profile="moulding" finish={config.wall} width={width} height={height} position={[0, 0, 0.002]} /> : null}
      {config.feature === 'fluted' ? <WallPanel profile="fluted" finish={config.wood} width={panel} height={height} position={[0.2, 0, 0.002]} /> : null}
      {config.feature === 'stone' ? <WallPanel profile="slab" finish={config.stone} gloss="gloss" width={panel} height={height} position={[0.2, 0, 0.002]} /> : null}
      {config.feature === 'plain' || config.feature === 'moulding' ? (
        <group position={[0.2, 0, 0]}>
          <Artwork variant={0} color={config.accent} frame={config.metal} size={[0.66, 0.9]} position={[-0.42, 1.68, 0.045]} />
          <Artwork variant={1} color={config.accent} frame={config.metal} size={[0.66, 0.9]} position={[0.42, 1.68, 0.045]} />
        </group>
      ) : (
        <Mirror radius={0.46} frame={config.metal} position={[0.2, 1.72, 0.06]} />
      )}

      {config.ceiling === 'cove' ? (
        <group>
          <Box castShadow={false} size={[width, 0.12, 0.5]} position={[0, height - 0.16, 0.25]} radius={0.003}><meshStandardMaterial color="#f5f1e9" roughness={0.95} /></Box>
          <Box castShadow={false} size={[0.5, 0.12, depth]} position={[width / 2 - 0.25, height - 0.161, depth / 2]} radius={0.003}><meshStandardMaterial color="#f5f1e9" roughness={0.95} /></Box>
          <mesh position={[0, height - 0.09, 0.47]}><boxGeometry args={[width - 0.9, 0.014, 0.02]} /><Glow color={warmLight} strength={2.8} /></mesh>
          <mesh position={[width / 2 - 0.47, height - 0.09, depth / 2]}><boxGeometry args={[0.02, 0.014, depth - 0.9]} /><Glow color={warmLight} strength={2.8} /></mesh>
          <Wash color={warmLight} intensity={14} size={[width - 0.9, 0.08]} position={[0, height - 0.1, 0.5]} rotation={[Math.PI / 2 + 0.5, 0, 0]} />
        </group>
      ) : null}
      {config.ceiling === 'rafters'
        ? Array.from({ length: 10 }, (_, index) => <Box key={index} castShadow={false} size={[width, 0.13, 0.07]} position={[0, height - 0.065, 0.35 + index * 0.55]} finish={config.wood} grain="horizontal" offset={[0, index * 0.4]} />)
        : null}

      <Window width={2.1} height={2.1} position={[-width / 2 + 0.005, 1.3, 1.75]} rotation={[0, Math.PI / 2, 0]} mood={mood} />
      {[0.42, 3.1].map((z) => <Curtain key={z} width={0.72} height={height - 0.12} color={config.curtain} position={[-width / 2 + 0.11, 0.01, z]} rotation={[0, Math.PI / 2, 0]} />)}
      <Box size={[0.03, 0.03, 3.6]} position={[-width / 2 + 0.11, height - 0.1, 1.76]} finish={config.metal} />

      <Rug size={[3.3, 2.3]} color={config.accent === 'ivory' ? 'sand' : 'ivory'} position={[0.15, 0, 1.85]} />
      <Sofa color={config.sofa} accent={config.accent} width={2.45} position={[0.2, 0, 0.68]} />
      <CoffeeTable top={config.stone} metal={config.metal} position={[0.05, 0, 1.92]} />
      <Armchair color={config.accent} position={[1.78, 0, 2.15]} rotation={[0, -1.25, 0]} />
      <FloorLamp mood={mood} metal={config.metal} position={[1.82, 0, 0.45]} />
      <Plant position={[-1.72, 0, 0.5]} scale={1.4} pot={config.accent} />
      <Box size={[0.42, 0.42, 0.42]} position={[-1.35, 0.21, 2.5]} radius={0.03} finish={config.wood} />
    </Stage>
  );
}
