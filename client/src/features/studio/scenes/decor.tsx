import type { StudioConfig } from '../data/types';
import { Armchair, Artwork, Books, Console, Curtain, FloorLamp, Mirror, Pendant, Plant, Room, Rug, TableLamp, Vase, Window } from '../engine/furniture';
import { Box, Surface, Turned } from '../engine/parts';
import { floorChoice } from '../engine/floor-choice';
import Stage, { type Mood } from '../engine/stage';
import type { RugPattern } from '../materials/draw';

const width = 4.3;
const height = 2.85;

export default function DecorScene({ config }: { config: StudioConfig }) {
  const mood = config.mood as Mood;
  const { metal } = config;

  return (
    <Stage label="3D preview of your styled corner" mood={mood} span={width} view={{ target: [0.2, 1.14, 0.3], direction: [0.2, 0.09, 1], frame: [4.3, 2.95], azimuth: 0.45, polar: [1.2, 1.6] }}>
      <Room width={width} height={height} floor={floorChoice(config.floor)} wall={config.wall} />

      <Console width={1.75} finish={config.console} metal={metal} position={[0.1, 0, 0.28]} />
      {config.hero === 'pair' ? (
        <group position={[0.1, 1.58, 0.02]}>
          <Artwork variant={0} color={config.rug} frame={metal} size={[0.6, 0.82]} position={[-0.37, 0, 0]} />
          <Artwork variant={1} color={config.chair} frame={metal} size={[0.6, 0.82]} position={[0.37, 0, 0]} />
        </group>
      ) : (
        <Mirror shape={config.hero === 'arch' ? 'arch' : 'round'} radius={config.hero === 'arch' ? 0.42 : 0.5} frame={metal} position={[0.1, config.hero === 'arch' ? 1.42 : 1.56, 0.03]} />
      )}

      <Vase stems color={config.vase} scale={1.05} position={[0.72, 0.6, 0.28]} />
      <Books position={[0.2, 0.6, 0.34]} />
      <Turned position={[0.2, 0.657, 0.34]} points={[[0.001, 0.004], [0.03, 0.002], [0.085, 0.05], [0.1, 0.075], [0.094, 0.075], [0.03, 0.014], [0.001, 0.012]]}><Surface finish={metal} /></Turned>
      {config.lamp === 'table' ? <TableLamp base={config.vase} mood={mood} position={[-0.55, 0.6, 0.28]} /> : <Vase color={config.vase} scale={0.62} position={[-0.5, 0.6, 0.28]} />}
      {config.lamp === 'pendant' ? <Pendant drop={1.1} mood={mood} metal={metal} position={[-0.95, height, 0.55]} /> : null}
      {config.lamp === 'floor' ? <FloorLamp mood={mood} metal={metal} position={[-1.02, 0, 0.4]} /> : null}

      <Rug size={[2.7, 1.85]} color={config.rug} pattern={config.pattern as RugPattern} position={[0.05, 0, 1.55]} />
      <Armchair color={config.chair} position={[1.42, 0, 1.15]} rotation={[0, -0.6, 0]} />
      <Plant position={[1.75, 0, 0.4]} scale={1.1} pot={config.vase} />

      <Window width={1.3} height={2} position={[-width / 2 + 0.005, 1.3, 1.25]} rotation={[0, Math.PI / 2, 0]} mood={mood} />
      {[0.4, 2.12].map((z) => <Curtain key={z} width={0.62} height={height - 0.14} color={config.curtain} position={[-width / 2 + 0.11, 0.01, z]} rotation={[0, Math.PI / 2, 0]} />)}
      <Box size={[0.028, 0.028, 2.6]} position={[-width / 2 + 0.11, height - 0.12, 1.26]} finish={metal} />
      <Box size={[0.4, 0.36, 0.4]} radius={0.09} position={[-1.05, 0.19, 1.35]} finish={config.chair} gloss="matte" />
    </Stage>
  );
}
