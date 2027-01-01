// Host-owned twilight wildlife. Burrows use the neutral list. Night hunters use regular creatures and shared ground warnings.
import { awardTreasure } from '../items/gear.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { clearShapes, shape } from '../combat/shapes.js';
import { pocketAt } from '../core/constants.js';
import { burst, gameSfx } from '../core/events.js';
import { alivePlayers } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { state } from '../core/state.js';
import { steerMob } from '../enemies/mobs.js';
import { grantCurrency } from '../items/loot.js';
import { killXp } from '../player/progress.js';
import { tickBurrows } from '../world/burrows.js';
import { collides } from '../world/collision.js';
import { isNight } from '../world/day.js';
import { setSupport } from '../world/elevation.js';
import { onGround } from '../world/layers.js';
import { enemies } from '../world/map.js';
import { keepPeace, refugeAt } from '../world/refuges.js';
import { beyondCamp, inStartingZone } from '../world/dawnGate.js';
import { regionAt } from '../world/regions.js';
import { encounterActive } from './rules.js';

const traits = {
  widow: { name: 'Lantern Widow', colour: '#72ead8', speed: 80, reach: 276, wind: 1.18, hit: 10 },
  hart: { name: 'Hart of the Wild Hunt', colour: '#98c8ff', speed: 109, reach: 186, wind: 0.92, hit: 13 },
  strix: { name: 'Ash Strix', colour: '#ff8c7e', speed: 101, reach: 216, wind: 1.03, hit: 11 },
};
const lands = {
  plains: 'widow',
  forest: 'hart',
  abyss: 'strix',
  shadow: 'widow',
  pale: 'hart',
  spore: 'hart',
  glass: 'strix',
  march: 'widow',
  cinder: 'strix',
  isle: 'widow',
  ashfall: 'strix',
  cairn: 'widow',
  glade: 'hart',
  claw: 'strix',
};
const hunt = new Set();
const next = new WeakMap();
let scanAt = 0,
  serial = 0;
const outside = (p) => onGround(p) && !pocketAt(p.x, p.y);
const eligible = (p) =>
  outside(p) &&
  !p.fallT &&
  !(p.alt > 0.3) &&
  !(p.stealthUntil > state.time) &&
  !refugeAt(p.x, p.y, 55) &&
  !inStartingZone(p.x, p.y, 55);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function summon(slot, visitors) {
  const a = slot.avatar;
  // Search a short distance away without dropping an attacker on another player or a town.
  const seed = simRng() * Math.PI * 2;
  for (let n = 0; n < 25; n++) {
    const dir = seed + 2.4 * n,
      length = 370 + (n % 5) * 43;
    const spot = { x: Math.round(a.x + Math.cos(dir) * length), y: Math.round(a.y + Math.sin(dir) * length) };
    if (
      !outside(spot) ||
      visitors.some((s) => distance(spot, s.avatar) < 325) ||
      refugeAt(spot.x, spot.y, 130) ||
      inStartingZone(spot.x, spot.y, 700) ||
      collides(spot.x, spot.y, 57) ||
      !canReach(a, spot, 'shot')
    )
      continue;
    const zone = regionAt(spot.x, spot.y).id,
      kind = lands[zone];
    if (!kind) continue;
    const f = traits[kind];
    const power = Math.min(64, Math.max(1, a.level || 1, zone === 'march' || zone === 'shadow' ? 44 : 1));
    const max = Math.round((kind === 'hart' ? 112 : 94) + power * (7 + power * 0.17));
    const e = setSupport({
      ...spot,
      kind: 'nightHunter',
      species: kind,
      nightId: ++serial,
      name: f.name,
      seed,
      level: power,
      r: kind === 'hart' ? 21 : 17,
      homeX: spot.x,
      homeY: spot.y,
      ai: { state: 'idle' },
      hp: max,
      max,
      damage: Math.round(f.hit + power * 1.5),
      born: state.time,
      face: dir + Math.PI,
      cool: 2.25,
      wind: 0,
      recover: 0,
      beat: 0,
      hit: 0,
      slow: 0,
    });
    hunt.add(e);
    enemies.push(e);
    return;
  }
}

function retire(e) {
  const i = enemies.indexOf(e);
  if (i >= 0) enemies.splice(i, 1);
  hunt.delete(e);
  e.hp = 0;
  e.rewarded = true;
  clearShapes((s) => s.nightId === e.nightId);
}

function update(dt) {
  tickBurrows(dt);
  if (!isNight()) {
    if (hunt.size) {
      for (const e of hunt) {
        if (e.hp > 0) burst(e.x, e.y, traits[e.species].colour, 10);
        retire(e);
      }
    }
    return;
  }
  if (state.time < scanAt) return;
  scanAt = state.time + 0.6;
  const visitors = alivePlayers().filter((s) => beyondCamp(s) && outside(s.avatar));
  for (const e of hunt) if (e.hp <= 0 || !visitors.some((s) => distance(s.avatar, e) < 1700)) retire(e);
  if (encounterActive()) return;
  for (const s of visitors) {
    if (!eligible(s.avatar) || state.time < (next.get(s) || 0) || hunt.size >= visitors.length * 3) continue;
    let crowded = false;
    for (const e of hunt) if (distance(s.avatar, e) < 890) crowded = true;
    if (crowded) continue;
    summon(s, visitors);
    next.set(s, state.time + 24);
  }
}

function warn(e, target, f) {
  // All three attacks use the normal shape scheduler so altitude, dodges and guest hit checks match the telegraph.
  const emit = (props) =>
    shape({ nightId: e.nightId, x: e.x, y: e.y, color: f.colour, delay: f.wind, damage: e.damage, label: e.name, ...props });
  e.wind = f.wind;
  e.cool = f.wind + 2.15;
  e.attack = (e.attack || 0) + 1;
  if (e.species === 'widow') {
    emit({ kind: 'circle', x: target.x, y: target.y, r: 66, label: 'Drowned lantern' });
    if (e.attack % 2 === 0)
      emit({ kind: 'donut', x: target.x, y: target.y, r0: 116, r: 185, delay: f.wind + 0.9, label: 'Undertow' });
  } else if (e.species === 'hart') {
    emit({ kind: 'line', a: e.face, len: 244, half: 31, label: 'Briar stampede' });
  } else {
    for (const offset of [-0.68, 0, 0.68]) emit({ kind: 'cone', a: e.face + offset, w: 0.235, r: 242, label: 'Quill fan' });
  }
}

function move(e, dir, pace) {
  const { x, y } = e;
  steerMob(e, Math.cos(dir) * pace, Math.sin(dir) * pace);
  keepPeace(e, x, y);
  e.beat = (e.beat + distance({ x, y }, e) / 13) % (Math.PI * 2);
}

function updateMob(e, dt) {
  e.cool = Math.max(0, e.cool - dt);
  e.recover = Math.max(0, e.recover - dt);
  if (e.wind > 0) {
    e.wind = Math.max(0, e.wind - dt);
    if (!e.wind) {
      e.recover = 0.52;
      if (e.species === 'hart') e.rush = 0.41;
    }
    return;
  }
  if (e.rush > 0) {
    e.rush = Math.max(0, e.rush - dt);
    move(e, e.face, 500 * dt);
    return;
  }
  const f = traits[e.species],
    home = { x: e.homeX, y: e.homeY };
  let nearest = null,
    reach = e.ai.state === 'combat' ? 520 : 277;
  for (const { avatar: a } of alivePlayers()) {
    const d = spaceDistance(a, e);
    if (d >= reach || !eligible(a) || distance(a, home) > 565) continue;
    reach = d;
    nearest = a;
  }
  const stride = dt * f.speed * (e.slow ? 0.5 : 1);
  if (!nearest) {
    e.ai.state = 'idle';
    const phase = state.time * 0.44 + e.seed;
    const dx = home.x + Math.cos(phase) * 60 - e.x,
      dy = home.y + Math.sin(phase) * 48 - e.y;
    if (Math.hypot(dx, dy) > 5) {
      e.face = Math.atan2(dy, dx);
      move(e, e.face, stride * (distance(home, e) > 97 ? 1.2 : 0.4));
    }
    return;
  }
  e.ai.state = 'combat';
  e.face = Math.atan2(nearest.y - e.y, nearest.x - e.x);
  if (e.recover > 0) return;
  if (reach > f.reach || !canReach(e, nearest, 'area')) move(e, e.face, stride);
  else if (e.cool <= 0) warn(e, nearest, f);
  else if (e.species !== 'hart' && reach < 128) move(e, e.face + Math.PI, stride * 0.46);
}

function kill(e) {
  clearShapes((s) => s.nightId === e.nightId);
  killXp(e, 5);
  awardTreasure(e.species, e);
  grantCurrency('coin', 4);
  burst(e.x, e.y, traits[e.species].colour, 15);
  gameSfx('kill');
}

export const nocturneFight = {
  id: 'nocturne',
  busy: () => false,
  owns: (e) => e.kind === 'nightHunter',
  update,
  updateMob,
  kill,
  reset() {
    for (const e of hunt) retire(e);
    scanAt = 0;
  },
};
