// The Hollow Chime — bait its answering strike back into the clapper on the north bank.
import { canReach } from '../combat/altitude.js';
import { advanceMark, groundWave, spawnHazard } from '../combat/hazards.js';
import { pocketAt } from '../core/constants.js';
import { announce, burst, fightSfx, quake } from '../core/events.js';
import { segmentHitsCircle } from '../core/math.js';
import { alivePlayers, forEachHittable, scaleFor } from '../core/party.js';
import { NET } from '../core/session.js';
import { asPlayer, player, state } from '../core/state.js';
import { healthFor } from '../enemies/elites.js';
import { hurtPlayer } from '../player/damage.js';
import { rewardChime } from '../player/kestrel.js';
import { leaps } from '../world/air.js';
import { chests } from '../world/chests.js';
import { collides, moveEntity } from '../world/collision.js';
import { setSupport } from '../world/elevation.js';
import { tower } from '../world/kestrel.js';
import { enemies } from '../world/map.js';
import { encounterActive, fightBusyToast } from './rules.js';

const title = 'The Hollow Chime';
const owns = (e) => e.kind === 'hollowChime';
const marks = [];
export const chime = { active: false, marks };
export const chimeActive = () => chime.active;
let bird = null;
// The arena is open. The far bank and the people using its landing are outside the fight.
const near = (a) =>
  a.y < tower.y + 116 && Math.hypot(a.x - tower.x, a.y - tower.y + 212) < 605 && !pocketAt(a.x, a.y) && !a.fallT && !a.cable;
const joins = (s) => near(s.avatar);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const low = (e) => e.hp < e.max * 0.5;
const ownsLive = (e) => owns(e) && e.hp > 0;

function perch() {
  // Arrive to one side of the tower, below the boss bar. Work inland if trees or an old build occupy that perch.
  const side = player.x > tower.x ? -1 : 1;
  for (let i = 0; i < 112; ++i) {
    const drift = i < 24 ? 0 : 130,
      a = i * 2.4,
      d = 16 * Math.sqrt(i);
    const x = tower.x + Math.cos(a) * d + (drift ? 0 : (i % 2 ? side : -side) * 146);
    const y = tower.y - 102 - drift + Math.sin(a) * d;
    if (y > tower.y - 64 || collides(x, y, 35)) continue;
    const p = { x, y };
    if (distance(p, player) < 108 || !canReach(p, tower) || chests.some((c) => distance(c, p) < 70)) continue;
    return p;
  }
  return null;
}
// Called by a validated repair-site action only. Never started by a proximity check.
export function startChime() {
  if (NET.role === 'guest' || state.dead || !near(player)) return false;
  if (encounterActive()) {
    fightBusyToast();
    return false;
  }
  const at = perch();
  if (!at) {
    announce('Clear a space north of the bell for the kestrel.');
    return false;
  }
  const hp = Math.round(healthFor(5, 15.5) * scaleFor(alivePlayers().filter(joins).length));
  chime.active = true;
  bird = setSupport({
    ...at,
    kind: 'hollowChime',
    name: title,
    level: 5,
    boss: true,
    ai: { state: 'combat' },
    hp,
    max: hp,
    r: 34,
    hit: 0,
    slow: 0,
    face: Math.PI / 2,
    turn: 0,
    move: 'wake',
    until: state.time + 1.2,
    nextCast: state.time + 1.2,
    takes: 1,
  });
  enemies.push(bird);
  burst(bird.x, bird.y, '#82ffe7', 30);
  return true;
}
function release() {
  chime.active = false;
  marks.length = 0;
  bird = null;
}
function reset() {
  if (bird) {
    const i = enemies.indexOf(bird);
    bird.hp = 0;
    if (i >= 0) enemies.splice(i, 1);
  }
  release();
}
function kill(e) {
  if (e !== bird || !chime.active) return;
  // Remove every outstanding mark before paying anyone. A later kill callback cannot pay a second time.
  release();
  quake(5);
  fightSfx('victory');
  burst(e.x, e.y, '#ffd979', 44);
  burst(e.x, e.y - 34, '#a4fff4', 20);
  for (const s of alivePlayers()) if (joins(s)) asPlayer(s, () => rewardChime());
}

export const echoRadius = 91;
const fanTurns = [-0.58, 0, 0.58];
export const wave = { inner: 58, outer: 478, width: 13, travel: 1.43, gap: 0.53 };
// Draw and simulate the same moving front. The return wave has a separate cast and fresh hit memory.
export function waveRadius(h) {
  const u = Math.min(1, Math.max(0, (h.age - h.wait) / wave.travel));
  return wave.inner + (wave.outer - wave.inner) * (h.reverse ? 1 - u : u);
}
function mark(p, kind, wait, damage, fields) {
  marks.push(spawnHazard({ x: p.x, y: p.y, kind, age: 0, wait, damage, hit: false, ...fields }));
}
function begin(e, move, windup, recovery) {
  e.move = move;
  e.until = state.time + windup;
  e.nextCast = e.until + recovery;
}
function sing(e, slot) {
  const hard = low(e);
  const turn = e.turn++ % 3;
  const wait = hard ? 0.9 : 1.08;
  fightSfx('chimeWindup');
  if (!turn) {
    begin(e, 'fan', wait, hard ? 0.65 : 0.95);
    for (const a of fanTurns) {
      const angle = e.face + a;
      const len = Math.min(545, (tower.y + 92 - e.y) / Math.max(0.01, Math.sin(angle)));
      mark(e, 'quill', wait, 19, { x2: e.x + Math.cos(angle) * len, y2: e.y + Math.sin(angle) * len, r: 23 });
    }
  } else if (turn === 1) {
    e.echoPid = slot.id;
    begin(e, 'listen', 1.55, 0);
  } else {
    const gap = e.face + (e.turn % 2 ? 1 : -1) * 1.03;
    begin(e, 'peal', wait, wave.travel + (hard ? 0.73 + wave.travel : 0) + 0.67);
    mark(e, 'peal', wait, 20, { gap, reverse: false });
    if (hard) mark(e, 'peal', wait + wave.travel + 0.73, 20, { gap: gap + Math.PI, reverse: true });
  }
}
function act(e, dt) {
  if (e !== bird) return;
  if (state.time < e.until) return;
  e.takes = 1;
  const party = alivePlayers().filter(joins);
  if (!party.length) return;
  // The moving gold circle hardens into a stationary strike. Don't switch a departed hero's mark onto a teammate.
  if (e.move === 'listen') {
    const marked = party.find((s) => s.id === e.echoPid);
    begin(e, 'echo', 1.14, 0.76);
    if (marked) mark(marked.avatar, 'echo', 1.14, 24, { r: echoRadius });
    return;
  }
  // Rotate the marked hero every verse even in a party of three.
  const slot = party[((e.turn % 3) + Math.floor(e.turn / 3)) % party.length];
  const target = slot.avatar;
  e.face = Math.atan2(target.y - e.y, target.x - e.x);
  if (state.time >= e.nextCast) return sing(e, slot);
  e.move = 'drift';
  if (marks.length || distance(e, target) < 74) return;
  const step = dt * 112 * (e.slow > 0 ? 0.52 : 1);
  const dx = Math.cos(e.face) * step,
    dy = Math.sin(e.face) * step;
  if (e.y + dy < tower.y - 92 && Math.hypot(e.x + dx - tower.x, e.y + dy - tower.y + 236) < 248) moveEntity(e, dx, dy);
}
function stagger(h) {
  if (!bird || distance(h, bird) > h.r || !canReach(h, bird, 'area')) return;
  begin(bird, 'stagger', 2.1, 0.22);
  bird.takes = 1.45;
  burst(bird.x, bird.y - 30, '#ffee9b', 23);
  quake(3);
  fightSfx('iceSpike');
}
function strike(h) {
  if (!near(player) || player.inv > 0) return;
  const inside =
    h.kind === 'echo' ? distance(player, h) <= h.r : segmentHitsCircle(h.x, h.y, h.x2, h.y2, player.x, player.y, h.r);
  if (inside && canReach(h, player, 'area'))
    hurtPlayer(h.damage, 0.63, 5, h.kind === 'echo' ? 'ANSWERING ECHO' : 'SPLIT PINIONS');
}
// Hit memory lives on the machine resolving this hero's dodges, never in the host's spawn record.
const crossed = new WeakMap();
function peal(h, before) {
  const r = waveRadius(h);
  const min = Math.min(r, before) - wave.width,
    max = Math.max(r, before) + wave.width;
  forEachHittable(() => {
    if (!near(player) || player.inv > 0 || leaps(player) || crossed.get(player) === h) return;
    const d = distance(h, player);
    if (d < min || d > max) return;
    if (Math.cos(Math.atan2(player.y - h.y, player.x - h.x) - h.gap) > Math.cos(wave.gap)) return;
    if (!groundWave(h, player)) return;
    crossed.set(player, h);
    hurtPlayer(h.damage, 0.58, 4, h.reverse ? 'RETURNING PEAL' : 'KESTREL PEAL');
  });
}
function tick(dt) {
  for (let i = marks.length - 1; i >= 0 && chime.active; i--) {
    const h = marks[i];
    const before = h.kind === 'peal' && waveRadius(h);
    advanceMark(h, dt);
    if (h.age < h.wait) continue;
    if (!h.hit) {
      h.hit = true;
      if (h.kind === 'echo') stagger(h);
      if (h.kind !== 'quill' || h === marks[0]) fightSfx(h.kind === 'peal' ? 'lastBell' : 'impact');
      if (h.kind !== 'peal') forEachHittable(() => strike(h));
    }
    if (h.kind === 'peal') {
      peal(h, before);
      if (h.age >= h.wait + wave.travel) marks.splice(i, 1);
    } else if (h.age >= h.wait + 0.24) marks.splice(i, 1);
  }
}

const directions = {
  wake: 'The tower answers',
  fan: 'Split pinions · step between the rays',
  listen: 'Lead the echo onto its breastplate',
  echo: 'Echo locked · step clear',
  peal: 'Jump the wave or find the gap',
  stagger: 'Cracked bell · +45% damage',
};
export const chimeFight = {
  id: 'chime',
  state: chime,
  owns,
  joins,
  busy: chimeActive,
  kill,
  reset,
  syncSkip: ['marks'],
  hazards: () => [['Kh', marks]],
  guestTick: tick,
  update(dt) {
    if (!chime.active) return;
    if (!alivePlayers().some(joins)) return reset();
    tick(dt);
  },
  updateMob: act,
  bar() {
    if (!chime.active || !near(player)) return null;
    const e = bird || enemies.find(ownsLive);
    if (!e || e.hp <= 0) return null;
    const returning = marks.some((h) => h.reverse && h.age >= h.wait - 0.73);
    const status = returning
      ? 'Return peal · the gap flips'
      : marks.some((h) => h.kind === 'peal')
        ? directions.peal
        : directions[e.move];
    return { title: title.toUpperCase(), share: e.hp / e.max, angry: low(e), status: status || Math.ceil(e.hp) + ' / ' + e.max };
  },
};
