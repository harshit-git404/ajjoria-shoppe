/** How far each design hangs below the slab where it meets the walls. 0 means it doesn't touch them. */
export function edgeDrop(design: string) {
  return { cove: 0.24, coffered: 0.2, plain: 0.1, rafters: 0.12 }[design] ?? 0;
}
