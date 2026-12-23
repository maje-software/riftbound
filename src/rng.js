// Seeded random numbers. Same seed => same sequence on every machine.
//
// worldSeed  -> everything that shapes the map (rocks, trees, terrain, chests). Identical for all players.
// simRng     -> gameplay randomness (loot, AI, boss patterns). In multiplayer only the host runs it.
// Math.random stays in use for visual-only effects (particles, lightning, shake, rain).

// mulberry32: tiny, fast, good enough for games. Returns floats in [0, 1).
export function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// FNV-1a 32-bit hash of a string, its offset basis mixed with a seed. The default seed cancels the basis, so an unseeded hash
// starts from 0 and is not the textbook value. Keep it so: every world and livery follows from these numbers.
export function hashString(str, seed = 0x811c9dc5) {
  let h = (seed ^ 0x811c9dc5) >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// Independent sub-seed per purpose, so adding e.g. one more rock never changes where trees go.
export function deriveSeed(seed, label) {
  return hashString(label, seed);
}

export function randomSeed() {
  return (Math.random() * 4294967296) >>> 0;
}

// World seed from the URL (?seed=12345), else random. In multiplayer the host's seed is sent to guests.
export function seedFromUrl(search = location.search) {
  const v = new URLSearchParams(search).get('seed');
  return v !== null && /^\d+$/.test(v) ? Number(v) >>> 0 : randomSeed();
}
