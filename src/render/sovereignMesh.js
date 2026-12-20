// Shared orthographic mesh library for campaign, dungeon, raid, arena and saddle animations.
import { nullSovereign } from './nullSovereign.js';
import { reliquary } from './reliquary.js';
import { crownRigs } from './crownRigs.js';
import { mawRigs } from './mawRigs.js';
import { winterRigs } from './winterRigs.js';
import { vaultRigs } from './vaultRigs.js';
import { courtRigs } from './courtRigs.js';

export const sovereignRigs = { ...crownRigs, ...mawRigs, ...winterRigs, ...vaultRigs, ...courtRigs, nullRegent: nullSovereign };
const context = { getTransform: () => ({ a: 2, b: 0 }) };
export function sculpt(p, capture) {
  const m = reliquary(context, { ...p, capture, ground: 0 });
  sovereignRigs[p.id](m, p);
  return m.finish();
}
