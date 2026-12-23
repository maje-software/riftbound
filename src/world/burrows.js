// Plains burrows. Only rabbits currently above ground enter the replicated neutral-creature list.
import { alivePlayers } from '../core/party.js';
import { state } from '../core/state.js';
import { worldSeed } from '../core/seed.js';
import { createRng, deriveSeed } from '../rng.js';
import { collides, tryMove } from './collision.js';
import { hour, isNight } from './day.js';
import { setSupport } from './elevation.js';
import { cows } from './map.js';
import { refugeAt } from './refuges.js';
import { regionAt } from './regions.js';
import { nearPath } from './scarps.js';
import { nearChasm } from './chasms.js';
import { spanAt } from './spans.js';

export const burrows = [];
const resting = new Map();
let nextCheck = 0,
  sheltered = false;
const range = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tau = 2 * Math.PI;

export function setupBurrows() {
  burrows.length = 0;
  resting.clear();
  nextCheck = 0;
  sheltered = false;
  const roll = createRng(deriveSeed(worldSeed, 'sunlit-warrens'));
  // A family needs an uninterrupted feeding patch with room to bolt straight home.
  for (let y = 4580; y < 22400; y += 980) {
    for (let x = 200; x < 7200; x += 980) {
      for (let i = 0; i < 8; i++) {
        const h = { x: x + Math.floor(roll() * 850), y: y + Math.floor(roll() * 850) };
        if (
          regionAt(h.x, h.y).id !== 'plains' ||
          refugeAt(h.x, h.y, 100) ||
          nearPath(h.x, h.y, 40) ||
          nearChasm(h.x, h.y, 125) ||
          spanAt(h.x, h.y, 120) ||
          collides(h.x, h.y, 114) ||
          burrows.some((b) => range(b, h) < 600)
        )
          continue;
        setSupport(h);
        burrows.push({ ...h, id: burrows.length, size: 2 + Math.floor(roll() * 3), seed: roll() * tau });
        break;
      }
    }
  }
}

function feed(c, home) {
  const angle = home.seed + (c.kit * tau) / home.size + 0.57 * Math.sin(c.route * 2.39 + c.kit);
  const r = 64 + 25 * Math.sin(c.phase + c.route * 5.2);
  c.goalX = home.x + r * Math.cos(angle);
  c.goalY = home.y + r * Math.sin(angle);
  c.route++;
}

function emerge(h, i, visible) {
  const c = {
    kind: 'rabbit',
    name: 'Plains rabbit',
    burrow: h.id,
    kit: i,
    coat: (h.id + i) % 5,
    r: 9,
    hp: 22,
    max: 22,
    phase: h.seed + i * 2.19,
    route: 0,
    goalX: h.x,
    goalY: h.y,
    hit: 0,
    interactPulse: 0,
    facing: 0,
    hop: 0,
    stride: 0,
    rest: 0,
    homeX: h.x,
    homeY: h.y,
    ai: { state: 'neutral' },
  };
  feed(c, h);
  c.x = visible ? h.x : c.goalX;
  c.y = visible ? h.y : c.goalY;
  c.facing = Math.atan2(c.goalY - h.y, c.goalX - h.x);
  setSupport(c);
  cows.push(c);
}

// Keep only a respawn deadline after a casualty or a frightened rabbit diving for cover.
// No hitbox, hover label, poison tick, nameplate or network entity survives underground.
function hide(i, delay = 0) {
  const c = cows[i];
  if (delay) resting.set(c.burrow * 4 + c.kit, state.time + delay);
  c.hp = 0;
  c.rewarded = true;
  cows.splice(i, 1);
}

function graze(c, h, dt, dark) {
  c.hit = Math.max(0, c.hit - dt);
  c.interactPulse = Math.max(0, c.interactPulse - dt);
  c.slow = Math.max(0, (c.slow || 0) - dt);
  const run = dark || c.ai.state === 'combat';
  // Like every other creature: a stunned rabbit stays where it is and a slowed one runs at half speed.
  if (c.stun > 0 || (!run && (c.interactPulse || (c.rest -= dt) > 0))) {
    c.hop = 0;
    return false;
  }
  const dx = (run ? h.x : c.goalX) - c.x,
    dy = (run ? h.y : c.goalY) - c.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    if (run) return true;
    c.rest = 2.5 + 1.3 * Math.sin(c.phase + c.route);
    c.hop = 0;
    feed(c, h);
    return false;
  }
  c.facing = Math.atan2(dy, dx);
  c.stride = (c.stride + dt * (run ? 4.6 : 3.15 + 0.23 * c.kit)) % 1;
  c.hop = Math.sin(Math.PI * c.stride);
  const speed = (run ? 187 : 88) * (c.slow ? 0.51 : 1) * (0.32 + c.hop);
  const ratio = Math.min(1, (speed * dt) / dist);
  if (tryMove(c, c.x + dx * ratio, c.y + dy * ratio)) {
    // Ability displacement can leave a rabbit outside its original open pasture.
    if (run) return true;
    feed(c, h);
    c.rest = 0.4;
  }
  return false;
}

export function tickBurrows(dt) {
  const dark = isNight() || hour() >= 19.44;
  const scan = dark !== sheltered || state.time >= nextCheck;
  const players = scan ? alivePlayers() : null;
  const near = (h) => players.some((s) => Math.abs(s.avatar.x - h.x) < 1650 && Math.abs(s.avatar.y - h.y) < 1400);
  const seen = scan ? new Set() : null;
  for (let i = cows.length - 1; i >= 0; i--) {
    const c = cows[i];
    if (c.kind !== 'rabbit') continue;
    const h = burrows[c.burrow];
    if (c.hp <= 0) hide(i, 66);
    else if (scan && !near(h)) hide(i);
    else if (graze(c, h, dt, dark)) hide(i, dark ? 0 : 15);
    else seen?.add(c.burrow * 4 + c.kit);
  }
  if (!scan) return;
  nextCheck = state.time + 0.45;
  const dawn = sheltered && !dark;
  sheltered = dark;
  if (dark) return;
  for (const h of burrows) {
    if (!near(h)) continue;
    for (let i = 0; i < h.size; i++) {
      const key = h.id * 4 + i;
      if (seen.has(key)) continue;
      if (dawn && i > 0) resting.set(key, Math.max(resting.get(key) || 0, state.time + i * 0.48));
      if ((resting.get(key) || 0) > state.time) continue;
      resting.delete(key);
      emerge(
        h,
        i,
        players.some((s) => range(h, s.avatar) < 1100),
      );
    }
  }
}
