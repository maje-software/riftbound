// Construction palette, costs and resource yields. The same descriptions drive tooltips and host checks.
import { worldSeed } from '../core/seed.js';
import { stores, MAT } from './earthworks.js';

export const plans = {
  axe: ['Gather', 'Hold on a tree or supply crate for timber. Break urns for stone.'],
  pick: ['Mine', 'Hold to quarry rocks, dig down or tunnel through underground walls.'],
  fill: ['Raise', 'Add one layer of earth. Build steps or fill a pit.', { soil: 1 }],
  rake: ['Level', 'Restore the original grade, one layer at a time.'],
  remove: ['Salvage', 'Recover the roof, then furniture or walls, then the floor. Full refund.'],
  ladder: ['Shaft', 'At four layers down, open a two-way ladder into the Underroads.', { wood: 6, iron: 2 }, 'prop'],
  deck: ['Planks', 'Lay a timber floor or extend a bridge across water and chasms.', { wood: 1 }, 'base'],
  pave: ['Paving', 'Cut stone for paths and courtyards.', { stone: 1 }, 'base'],
  stair: ['Stairs', 'Walk between high and low ground. Place on either side of the step.', { wood: 2 }, 'base'],
  wall: ['Timber', 'A solid log wall. Neighbours join automatically.', { wood: 2 }, 'prop'],
  stonewall: ['Masonry', 'A solid wall of fitted stone.', { stone: 3 }, 'prop'],
  window: ['Window', 'A glazed wall with golden lamplight.', { stone: 1, wood: 1 }, 'prop'],
  gate: ['Door', 'A sturdy door. Stand nearby and interact to open or close it.', { wood: 3 }, 'prop'],
  roof: ['Shingles', 'Cover a built square. The roof fades when you approach.', { wood: 2 }, 'roof'],
  slate: ['Slate', 'Blue slate tiles with a copper edge.', { stone: 2 }, 'roof'],
  post: ['Column', 'Carved timber pillar for porches and piers.', { wood: 1 }, 'prop'],
  torch: ['Lantern', 'A warm pool of light. Especially useful underground.', { wood: 1, stone: 1 }, 'prop'],
  fire: ['Hearth', 'Rest by the fire to heal between encounters.', { wood: 4, stone: 3 }, 'prop'],
  flag: ['Banner', 'Add a hearth and workbench within three squares to unlock a home on the surface.', { wood: 2, iron: 1 }, 'prop'],
  bench: ['Workbench', 'Stand close to craft better tools for everyone in this world.', { wood: 5, stone: 2 }, 'prop'],
  anvil: ['Forge', 'Use the equipment forge here when safe on the mainland.', { stone: 8, iron: 4 }, 'prop'],
  upgrade: ['Tools', 'Craft at a workbench. Iron speeds up work. Crystal tools also increase ore yields.'],
};
export const pages = [
  ['Terrain', ['axe', 'pick', 'fill', 'rake', 'remove', 'ladder']],
  ['Building', ['deck', 'pave', 'stair', 'wall', 'stonewall', 'window', 'gate']],
  ['Shelter', ['roof', 'slate', 'post', 'torch', 'fire', 'flag']],
  ['Workshop', ['bench', 'anvil', 'upgrade']],
];
export const kit = ['Field', 'Iron', 'Crystal'];
export const price = (op, c) => {
  if (op === 'upgrade')
    return (
      [
        { wood: 4, iron: 3 },
        { iron: 5, crystal: 4 },
      ][stores.rank] || {}
    );
  if (op === 'rake' && c?.level < 0) return { soil: 1 };
  return plans[op]?.[2] || {};
};
export const listSupplies = (cost) =>
  Object.entries(cost)
    .map(([k, v]) => v + ' ' + MAT[k])
    .join(' · ');
export const reach = 288;
export const pace = (op) => (op === 'pick' || op === 'axe' ? [0.36, 0.245, 0.155][stores.rank] : 0.115);
// Positions and strata determine the seam. Never advance the stream used by encounters.
export function seam(k, depth) {
  let n = Math.imul(k ^ worldSeed, 0x21f0aaad) + Math.imul(depth, 0x735a2d97);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  const v = ((n ^ (n >>> 16)) >>> 0) % 100;
  if (depth >= 4 && v < (depth === 5 ? 24 : 13)) return 'crystal';
  return v < (depth === 5 ? 61 : 43) ? 'iron' : 'stone';
}
export function yieldAt(k, depth) {
  if (depth === 1) return { soil: 2 };
  const ore = seam(k, depth),
    cost = { soil: 1, stone: depth === 2 ? 2 : 1 };
  if (depth === 5) delete cost.soil;
  if (depth >= 3) cost[ore] = (cost[ore] || 0) + (stores.rank === 2 ? 2 : 1);
  return cost;
}
