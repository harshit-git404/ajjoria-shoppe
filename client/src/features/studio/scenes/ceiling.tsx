import type { StudioConfig } from '../data/types';
import { CeilingDesign } from '../engine/ceilings';
import { Armchair, Artwork, CoffeeTable, Curtain, FloorLamp, Plant, Room, Rug, Sofa, Window } from '../engine/furniture';
import { FEET } from '../engine/parts';
import { floorChoice } from '../engine/floor-choice';
import Stage, { type Mood } from '../engine/stage';

export default function CeilingScene({ config }: { config: StudioConfig }) {
  const width = Number(config.width) * FEET;
  const length = Number(config.length) * FEET;
  const slab = Number(config.height) * FEET;
  const mood = config.mood as Mood;
  const curtainTop = slab - (config.design === 'plain' ? 0.1 : config.design === 'coffered' ? 0.2 : 0.24);

  return (
    <Stage
      label="3D preview of your false ceiling"
      mood={mood}
      span={width}
      view={{ target: [0, slab * 0.6, length * 0.42], direction: [0.12, -0.13, 1], frame: [width * 0.9, slab * 1.1], azimuth: 0.7, polar: [1.45, 1.86] }}
    >
      <Room width={width} height={slab} depth={length} floor={floorChoice('oak-herringbone')} wall={config.wall} />

      <CeilingDesign config={config} width={width} length={length} slab={slab} />

      <Rug size={[Math.min(3.2, width * 0.75), 2.2]} color="ivory" position={[0, 0, 1.75]} />
      <Sofa color="greige" accent="forest" position={[0, 0, 0.62]} />
      <CoffeeTable top="walnut" position={[-0.1, 0, 1.85]} />
      <Artwork variant={0} color="clay" size={[0.62, 0.84]} position={[-0.4, 1.62, 0.02]} />
      <Artwork variant={1} color="sage" size={[0.62, 0.84]} position={[0.4, 1.62, 0.02]} />
      <FloorLamp mood={mood} position={[Math.min(1.55, width / 2 - 0.3), 0, 0.45]} />
      <Plant position={[-Math.min(1.6, width / 2 - 0.35), 0, 0.5]} scale={1.2} />
      <Armchair color="ivory" position={[width / 2 - 0.65, 0, 2.2]} rotation={[0, -1.9, 0]} />
      <Window width={1.7} height={1.6} position={[-width / 2 + 0.005, 1.45, length * 0.42]} rotation={[0, Math.PI / 2, 0]} mood={mood} />
      {[-1.15, 1.15].map((z) => <Curtain key={z} width={0.6} height={curtainTop - 0.05} color="ivory" position={[-width / 2 + 0.1, 0, length * 0.42 + z]} rotation={[0, Math.PI / 2, 0]} />)}
    </Stage>
  );
}
