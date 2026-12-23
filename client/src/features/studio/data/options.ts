import { finishesIn, getFinish, type FinishFamily } from '../materials/finishes';
import type { OptionGroup, StudioOption } from './types';

export const swatches = (...ids: string[]): StudioOption[] => ids.map((id) => ({ id, label: getFinish(id).label, swatch: id }));

export const family = (...families: FinishFamily[]): StudioOption[] =>
  finishesIn(...families).map((finish) => ({ id: finish.id, label: finish.label, swatch: finish.id }));

export const feet = (from: number, to: number): StudioOption[] =>
  Array.from({ length: to - from + 1 }, (_, index) => ({ id: String(from + index), label: `${from + index} ft` }));

export function group(id: string, label: string, kind: OptionGroup['kind'], options: StudioOption[] | OptionGroup['options'], hidden?: OptionGroup['hidden']): OptionGroup {
  return { id, label, kind, options: typeof options === 'function' ? options : () => options, hidden };
}

export const moodGroup = group('mood', 'Time of day', 'pill', [
  { id: 'day', label: 'Day' },
  { id: 'evening', label: 'Evening' },
]);

export const floorOptions: StudioOption[] = [
  { id: 'oak-plank', label: 'Oak planks', swatch: 'oak' },
  { id: 'oak-herringbone', label: 'Oak herringbone', swatch: 'oak' },
  { id: 'walnut-herringbone', label: 'Walnut herringbone', swatch: 'walnut' },
  { id: 'smoked-plank', label: 'Smoked planks', swatch: 'smoked' },
  { id: 'statuario-slab', label: 'White marble', swatch: 'statuario' },
  { id: 'travertine-slab', label: 'Travertine', swatch: 'travertine' },
  { id: 'terrazzo-slab', label: 'Terrazzo', swatch: 'terrazzo' },
];

export const metalOptions = swatches('brass', 'black', 'steel');
export const number = (value: number) => Math.round(value).toLocaleString('en-IN');

/** Shown as buttons on top of the 3D view instead of in the options list. */
export const viewerGroups = ['mood', 'doors', 'lid'];
