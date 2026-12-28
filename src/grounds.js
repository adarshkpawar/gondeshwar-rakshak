// Quest coordinates are shared by the meshes, objective logic and map.
// +x east, +z south. Branch ends are at arm height and clear of the trunks.
export const BEL_TREES = [[-29, 12], [-31, -4], [-23, -25]];
export const BEL_BRANCHES = BEL_TREES.flatMap(([x, z]) =>
  [-1, 1].map(side => ({ treeX: x, treeZ: z, x: x + 1.22 * side, z: z + .45, y: side > 0 ? 1.34 : 1.13 })));
export const COLOURS = [1.5, 35];
