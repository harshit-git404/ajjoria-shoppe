import type { FloorPattern } from '../materials/draw';

export type FloorChoice = { finish: string; pattern: FloorPattern };

export function floorChoice(id: string): FloorChoice {
  const [finish, pattern] = id.split('-');
  return { finish, pattern: (pattern as FloorPattern | undefined) ?? 'plank' };
}
