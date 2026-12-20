// The world seed and every random stream derived from it.
import { JOIN_ROOM } from './session.js';
import { fetchHostSeed } from '../net/joinSeed.js';
import { createRng, deriveSeed, seedFromUrl } from '../rng.js';
import { resumeSeed } from '../save/campaign.js';

let HOST_SEED = null;
export async function askHostForSeed() {
  if (JOIN_ROOM) HOST_SEED = await fetchHostSeed(JOIN_ROOM, new URLSearchParams(location.search));
}
export let worldSeed;
export let rockRng, treeRng, chestRng;
export let simRng;
export let terrainSeed;
export let frontWorldRng, frontArtRng;
export let loreRng;

// Runs once at startup, called by main.js.
export function setupSeed() {
  // Deterministic world: the same seed builds the same map on every machine (see src/rng.js).
  worldSeed = (globalThis.__eastTest ? 12345 : null) ?? HOST_SEED ?? resumeSeed() ?? seedFromUrl();
  rockRng = createRng(deriveSeed(worldSeed, 'rocks'));
  treeRng = createRng(deriveSeed(worldSeed, 'trees'));
  chestRng = createRng(deriveSeed(worldSeed, 'chests'));
  simRng = createRng(deriveSeed(worldSeed, 'sim'));
  // Continuous, world-anchored terrain. Generate once, not while walking.
  terrainSeed = deriveSeed(worldSeed, 'terrain') & 0x7fffffff;
  frontWorldRng = createRng(deriveSeed(worldSeed, 'frontier-world'));
  frontArtRng = createRng(deriveSeed(worldSeed, 'frontier-art'));
  // Regional discovery and wilderness generation uses a separate seed; gameplay RNG remains untouched.
  loreRng = createRng(deriveSeed(worldSeed, 'deep-wilderness-v2'));
}
