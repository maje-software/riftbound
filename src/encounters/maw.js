// The Cleansing Maw: the raid. Two cantors in the choir, then Seraphel, the Mercy That Devours. Everything grows with the
// level of the strongest in the party, up to level 75. The rooms: world/sanctuary.js. The look: encounters/maw.draw.js.
import { canReach, spaceDistance } from '../combat/altitude.js';
import { enemyShot } from '../combat/hazards.js';
import { shape, clearShapes } from '../combat/shapes.js';
import { clearControls } from '../core/actions.js';
import { followPlayer } from '../core/camera.js';
import { MAW_GATE, pocketAt } from '../core/constants.js';
import { burst, emit, gameSfx, setShake, shakeAtLeast, toast, uiChanged } from '../core/events.js';
import { clamp } from '../core/math.js';
import { forEachHittable } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, curSlot, enemyShots, localSlot, player, projectiles, slots, state, stormZones } from '../core/state.js';
import { encounterActive } from './rules.js';
import { LEVEL_CAP, healthFor } from '../enemies/elites.js';
import { dropRelic, bossRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { pleases } from '../player/faith.js';
import { killXp, progress } from '../player/progress.js';
import { didDeed } from '../quests/journey.js';
import { moveEntity } from '../world/collision.js';
import { enemies } from '../world/map.js';
import { setSupport } from '../world/elevation.js';
import { MAW_ARENA, MAW_CHOIR, MAW_START, MAW_CHAPELS, mawDoor, mawState } from '../world/sanctuary.js';

// No level is required to enter (only recommended): the raid scales to the party's level.
const RECOMMENDED_LEVEL = 60;
const GOLD = '#ffd76a',
  WHITE = '#fff6d0',
  ROSE = '#ff9aa8',
  PILLAR_R = 46,
  ENRAGE = 840, // seconds until the light loses its patience
  SENTENCE = 75; // seconds of the last phase: then it finishes the sentence
export const maw = Object.assign(mawState,{
  mode: 'idle', // idle, ready, choir, hall, waking, fight, dead
  vigil: -1,
  seals: 0,
  level: 1,
  scale: 1,
  phase: 0,
  age: 0, // seconds of the fight
  wake: 0,
  pillars: [], // { x, y, whole }
  swallow: 0, // seconds until the great swallow, while it is drawing breath (0: not now)
  breath: 0, // how long that breath is in all
  edge: MAW_ARENA.r, // the floor that the light has not yet taken
  sentence: 0,
  brand: null, // { id, left }: somebody it has chosen
  boss: null,
});
const SENTENCE_WORDS = ['YOU', 'ARE', 'FORGIVEN', 'FOR', 'EVERYTHING', 'THAT', 'YOU', 'EVER'];
const inMaw = (s) => pocketAt(s.avatar.x, s.avatar.y) === 'maw';
const mawParty = () => slots.filter(inMaw);
const living = () => mawParty().filter((s) => !s.sim.dead);
const hit = (k) => k * (110 + 9.5 * maw.level); // before defense

const LINES = {
  enter: 'Ask your question, child. But ask it carefully... the wind is listening.',
  choir: 'Sing with us. You’ll like it here.',
  hall: 'Two doors stand before you. Behind one is everything you want. Behind the other... everything you need.',
  wake: ['I see a thread of gold... running through a very dark cloth. That thread is you.'],
  phase2: 'She is at peace. She asked me to tell you... the garden is in bloom.',
  phase3: 'Do not test me, little king. I was old... when your crown was still in the ground.',
  phase4: 'You already know the answer. You came here... hoping I would say something else.',
  swallow: [
    'Do not weep, little one. What is lost... is only waiting.',
    'Every road you did not take... still remembers your name.',
    'You have come far, seeker. Farther than you know.',
  ],
  brand: 'A storm is coming from the east. It has a name... and it knows yours.',
  wipe: 'Go now. The dawn is near... and it does not wait for anyone.',
  dead: 'We will not meet again. Not in this life.',
};
// Spoken to everybody inside: subtitle and voice.
// The recorded line for each of these (assets/voice/seraphel-*.mp3); the choir's is only read.
const CLIPS = {
  enter: 'seek',
  hall: 'choice',
  wake: ['thread'],
  phase2: 'grief',
  phase3: 'anger',
  phase4: 'truth',
  swallow: ['comfort', 'fate', 'greet'],
  brand: 'storm',
  wipe: 'dawn',
  dead: 'farewell',
};
function speak(text, who = 'SERAPHEL') {
  const key = Object.keys(CLIPS).find((k) => [LINES[k]].flat().includes(text)),
    name = key && [CLIPS[key]].flat()[[LINES[key]].flat().indexOf(text)],
    clip = name && 'seraphel-' + name;
  for (const s of mawParty()) asPlayer(s, () => emit({ type: 'speech', text, who, voice: 'seraph', clip }));
}
const tell = (text, sfx) => {
  for (const s of mawParty())
    asPlayer(s, () => {
      toast(text);
      if (sfx) gameSfx(sfx);
    });
};

// ---- In and out ---------------------------------------------------------------------------------------------------------
const atGate = () => Math.hypot(player.x - MAW_GATE.x, player.y - MAW_GATE.y) < 120;
const atStart = () => Math.hypot(player.x - MAW_START.x, player.y - MAW_START.y) < 110;
const atEnd = () => maw.mode === 'dead' && Math.hypot(player.x - MAW_ARENA.x, player.y - MAW_ARENA.y) < 170;
function travel(x, y) {
  clearControls();
  for (const arr of [projectiles, stormZones])
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i].pid === curSlot.id) arr.splice(i, 1);
  player.x = x;
  player.y = y;
  player.tp = (player.tp || 0) + 1;
  player.dash = 0;
  player.alt = 0;
  player.mount = null;
  setSupport(player);
  player.inv = Math.max(player.inv, 2);
  if (curSlot === localSlot) followPlayer();
}
function enter() {
  if (maw.mode === 'idle' && encounterActive()) return toast('FINISH THE OTHER FIGHT FIRST');
  if (maw.vigil >= 0 || ['choir', 'waking', 'fight'].includes(maw.mode))
    return toast('THE DOOR IS SHUT · THERE IS SINGING BEHIND IT');
  if (maw.mode === 'idle') {
    clearMaw();
    maw.mode = 'ready';
  }
  travel(MAW_START.x + (curSlot.id % 3) * 40 - 40, MAW_START.y);
  const p = progress();
  if (!p.mawSeen) p.mawSeen = true;
  gameSfx('spiritRise');
  speak(LINES.enter);
}
function leave() {
  travel(MAW_GATE.x + 30, MAW_GATE.y + 130);
  toast('THE AIR OUTSIDE IS COLD, AND WONDERFUL');
  if (!mawParty().length) clearMaw();
}
function clearMaw() {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].maw) enemies.splice(i, 1);
  clearShapes((s) => s.maw);
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].maw) enemyShots.splice(i, 1);
  mawDoor.open = true;
  Object.assign(maw, {
    mode: 'idle',
    tiled: null,
    vigil: -1,
    seals: 0,
    phase: 0,
    age: 0,
    wake: 0,
    pillars: [],
    swallow: 0,
    breath: 0,
    edge: MAW_ARENA.r,
    sentence: 0,
    brand: null,
    boss: null,
    level: 1,
  });
}
const partyLevel = () => clamp(Math.max(1, ...living().map((s) => s.avatar.level)), 1, LEVEL_CAP);
function measure() {
  maw.level = partyLevel();
  maw.scale = 1 + 0.72 * Math.max(0, living().length - 1);
}
const foe = (kind, x, y, r, hp, extra) => {
  const e = {
    ...{ kind, maw: true, boss: true, x, y, homeX: x, homeY: y, r, hp, max: hp, speed: 60, hit: 0, slow: 0, face: 1.57, act: '' },
    ...{ seed: simRng() * 6.28, cool: 2.5, turn: 0, ai: { state: 'combat' } },
    ...extra,
  };
  enemies.push(e);
  return e;
};

// ---- What it throws -------------------------------------------------------------------------------------------------------
const put = (kind, o) => shape({
  kind, maw: true, color: GOLD, damage: hit(0.8),
  label: maw.boss?.act ? 'Seraphel · ' + maw.boss.act : 'Cleansing Maw · ' + kind, ...o,
});
const bolt = (x, y, a, v, o = {}) =>
  enemyShots.length < 260 &&
  enemyShots.push(
    enemyShot(
      {
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 5,
        r: 10,
        damage: hit(0.5),
        glow: WHITE,
        maw: true,
        ...o,
      },
      { x, y },
    ),
  );
const random = (list) => list[Math.floor(simRng() * list.length)];
const ahead = (p, k = 70) => ({
  x: p.x + Math.cos(p.face) * k * (p.walkBlend || 0),
  y: p.y + Math.sin(p.face) * k * (p.walkBlend || 0),
});

// ---- The two cantors --------------------------------------------------------------------------------------------------------
// They carry each other: one alone rises again after a while, unless the other has fallen too.
const RISES = 14;
function startChoir() {
  measure();
  maw.mode = 'choir';
  speak(LINES.choir, 'THE CHOIR');
  const hp = Math.round(healthFor(maw.level, 70) * maw.scale);
  foe('mawCantor', MAW_CHOIR.x - 250, MAW_CHOIR.y - 190, 34, hp, { name: 'Aurel, Who Sang First', low: false, cool: 2 });
  foe('mawCantor', MAW_CHOIR.x + 250, MAW_CHOIR.y - 190, 34, hp, { name: 'Vesper, Who Sang Last', low: true, cool: 3.4 });
}
function updateCantor(e, dt) {
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  const party = living();
  if (!party.length) return;
  const other = enemies.find((o) => o.kind === 'mawCantor' && o !== e);
  if (e.asleep > 0) {
    e.asleep -= dt;
    if (!other || other.asleep > 0) return;
    if (e.asleep <= 0) {
      e.hp = Math.round(e.max * 0.45);
      e.asleep = 0;
      e.friend = false;
      tell(`${e.name.toUpperCase()} JOINS THE SONG AGAIN`, 'heal');
    }
    return;
  }
  const p = party.reduce((a, b) => (spaceDistance(a.avatar, e) < spaceDistance(b.avatar, e) ? a : b)).avatar,
    a = Math.atan2(p.y - e.y, p.x - e.x),
    // They circle the hall, opposite each other.
    round = state.time * 0.16 + (e.low ? 3.14 : 0),
    gx = MAW_CHOIR.x + Math.cos(round) * 330,
    gy = MAW_CHOIR.y + Math.sin(round) * 260,
    d = Math.hypot(gx - e.x, gy - e.y) || 1;
  if (!(e.still > 0)) moveEntity(e, ((gx - e.x) / d) * Math.min(d, 110 * dt), ((gy - e.y) / d) * Math.min(d, 110 * dt));
  else e.still -= dt;
  e.face = a;
  if ((e.cool -= dt) > 0) return;
  const alone = !other || other.asleep > 0,
    at = ahead(p);
  e.turn++;
  e.cool = alone ? 1.7 : 2.7;
  e.still = 0.9;
  switch ((e.turn + (e.low ? 2 : 0)) % 4) {
    case 0:
      for (const q of [-0.35, 0, 0.35]) put('line', { x: e.x, y: e.y, a: a + q, len: 900, half: 24, delay: 0.95 });
      break;
    case 1:
      for (const k of [0, 1])
        put('wave', {
          x: e.x,
          y: e.y,
          speed: 250,
          width: 36,
          until: 760,
          gaps: [a + 0.5 + k, a + 2.6 + k, a + 4.7 + k],
          gap: 0.42,
          delay: 0.8 + k * 0.8,
        });
      break;
    case 2:
      for (let i = 0; i < 16; i++) bolt(e.x, e.y, (i / 16) * 6.283 + e.turn * 0.2, 210);
      for (let i = 0; i < 3; i++)
        put('circle', { x: at.x + Math.cos(i * 2.1) * i * 70, y: at.y + Math.sin(i * 2.1) * i * 70, r: 88, delay: 1 + i * 0.35 });
      break;
    default:
      // The duet: a burning line between the two.
      if (!alone)
        put('beam', {
          x: e.x,
          y: e.y,
          a: Math.atan2(other.y - e.y, other.x - e.x) - 0.7,
          spin: 0.75,
          len: 700,
          half: 18,
          delay: 1.1,
          lasts: 2,
          color: ROSE,
        });
      else put('donut', { x: p.x, y: p.y, r0: 78, r: 300, delay: 1.15, color: ROSE });
  }
  gameSfx(e.low ? 'void' : 'frost');
}
function cantorFell(e) {
  const other = enemies.find((o) => o.kind === 'mawCantor' && o !== e && !(o.asleep > 0) && o.hp > 0);
  if (other) {
    // Not dead: silent for a while.
    e.hp = 1;
    e.rewarded = false;
    e.asleep = RISES;
    e.friend = true; // cannot be hit while it lies there
    tell(`${e.name.toUpperCase()} FALLS SILENT · BRING DOWN THE OTHER WITHIN ${RISES} SECONDS`, 'shatter');
    return;
  }
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].kind === 'mawCantor') enemies[i].hp = 0;
  clearShapes((s) => s.maw);
  maw.mode = 'hall';
  for (const s of mawParty())
    asPlayer(s, () => {
      killXp(e, 180);
      grantCurrency('lightMote', 2);
      player.hp = Math.min(player.max, player.hp + player.max * 0.5);
      gameSfx('victory');
    });
  speak(LINES.hall);
}

// ---- Seraphel ---------------------------------------------------------------------------------------------------------------
const A = MAW_ARENA;
function raisePillars(n) {
  n += Math.floor(MAW_CHAPELS.filter((q, i) => maw.seals & (1 << i)).length / 2);
  maw.pillars = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 6.283 + 0.785 + maw.phase * 0.4;
    return { x: A.x + Math.cos(a) * 430, y: A.y + Math.sin(a) * 430, whole: true };
  });
}
function wake() {
  measure();
  maw.mode = 'waking';
  maw.wake = 8.5;
  mawDoor.open = false;
  raisePillars(5);
  const hp = Math.round(healthFor(maw.level, 400) * maw.scale);
  maw.boss = foe('maw', A.x, A.y - 60, 78, hp, { name: 'Seraphel', everywhere: true, cool: 1.5, friend: true });
  maw.phase = 1;
  LINES.wake.forEach((text, i) => (maw['say' + i] = false));
  named = false;
  tell('THE DOOR CLOSES BEHIND YOU', 'void');
}
function changePhase(n) {
  maw.phase = n;
  clearShapes((s) => s.maw);
  raisePillars(n >= 3 ? 4 : 5);
  maw.swallow = 0;
  swallowIn = 16;
  maw.boss.cool = 3;
  for (const s of living())
    asPlayer(s, () => {
      shakeAtLeast(22);
      gameSfx('impact');
    });
  speak(LINES['phase' + n]);
  const wave = { x: A.x, y: A.y, speed: 380, width: 50, until: A.r, gaps: [0.4, 2.5, 4.6], gap: 0.5, delay: 1.6 };
  maw.tiled = { ...wave, at: state.time + wave.delay, phase: n - 1 };
  put('wave', wave);
  if (n === 2) echoesIn = 5;
  if (n === 4) {
    maw.sentence = SENTENCE;
    crossIn = 0;
    finished = false;
  }
}
let named = false, // it has spoken to somebody it chose, once a fight
  swallowIn = 24,
  echoesIn = 0,
  brandIn = 14,
  crossIn = 0,
  finished = false; // it has spoken the end of its sentence
// The great swallow: it draws everybody in, and then everything that is not behind a pillar burns.
export function hiddenBehind(x, y, b = maw.boss) {
  return maw.pillars.find((p) => {
    if (!p.whole) return false;
    const dx = x - b.x,
      dy = y - b.y,
      d = Math.hypot(dx, dy) || 1,
      along = ((p.x - b.x) * dx + (p.y - b.y) * dy) / d;
    return along > 0 && along < d && Math.abs((p.x - b.x) * dy - (p.y - b.y) * dx) / d < PILLAR_R - 4;
  });
}
function swallowNow() {
  const used = new Set();
  for (const s of living())
    asPlayer(s, () => {
      const p = hiddenBehind(player.x, player.y);
      if (p) return used.add(p);
      setShake(26);
      player.inv = 0;
      hurtPlayer(hit(4.5), 0.8, 26, 'SWALLOWED BY THE LIGHT');
    });
  // A pillar that has sheltered somebody breaks.
  for (const p of used) p.whole = false;
  if (!used.size) for (const p of maw.pillars.filter((q) => q.whole).slice(0, 1)) p.whole = false;
  burst(maw.boss.x, maw.boss.y, WHITE, 60);
  for (const s of mawParty()) asPlayer(s, () => gameSfx('meteor'));
  if (!maw.pillars.some((p) => p.whole)) raisePillars(maw.phase >= 3 ? 4 : 5);
}
const PATTERNS = {
  // Turning beams out of its eyes.
  gaze(b, n) {
    const spin = (simRng() < 0.5 ? 1 : -1) * (0.36 + n * 0.07),
      arms = 2 + n,
      a = simRng() * 6.283;
    for (let i = 0; i < arms; i++)
      put('beam', {
        x: b.x,
        y: b.y,
        a: a + (i / arms) * 6.283,
        spin,
        len: A.r + 270,
        half: 20,
        delay: 1.25,
        lasts: 4.6,
        damage: hit(0.75),
      });
    b.rooted = 5.4;
    return 4.4;
  },
  // Lances from above at everybody, one after another.
  lances(b, n) {
    for (const s of living())
      for (let i = 0; i < 3 + n; i++) {
        const p = ahead(s.avatar, 30 + i * 26),
          a = simRng() * 3.14;
        put('line', { x: p.x - Math.cos(a) * 460, y: p.y - Math.sin(a) * 460, a, len: 920, half: 22, delay: 0.95 + i * 0.42 });
      }
    return 2.6;
  },
  // Near it, then far from it (or the other way round).
  halo(b, n) {
    const first = simRng() < 0.5,
      near = { x: b.x, y: b.y, r: 300 },
      wide = { x: b.x, y: b.y, r0: 290, r: A.r + 270 };
    for (let i = 0; i < 2 + (n > 2 ? 1 : 0); i++) {
      const inner = (i % 2 === 0) === first;
      put(inner ? 'circle' : 'donut', { ...(inner ? near : wide), delay: 1.35 + i * 1.15, damage: hit(1) });
    }
    b.rooted = 3.4;
    return 3.2;
  },
  // Rings with gaps, each gap a little further on.
  embrace(b, n) {
    const a = simRng() * 6.283,
      step = (simRng() < 0.5 ? 1 : -1) * 0.55;
    for (let i = 0; i < 3 + n; i++)
      put('wave', {
        x: b.x,
        y: b.y,
        speed: 270 + n * 18,
        width: 42,
        until: A.r + 270,
        gaps: [0, 2.094, 4.189].map((g) => a + g + i * step),
        gap: 0.36,
        delay: 0.9 + i * 0.78,
        pierce: i % 2 === 1,
      });
    return 3.6;
  },
  // A grid of light over the whole floor.
  cross(b, n) {
    const a = simRng() * 1.57,
      gap = 190 - n * 10;
    for (const turn of n > 1 ? [0, 1.5708] : [0])
      for (let k = -7; k <= 7; k++) {
        const x = A.x + Math.cos(a + turn + 1.5708) * k * gap - Math.cos(a + turn) * 1120,
          y = A.y + Math.sin(a + turn + 1.5708) * k * gap - Math.sin(a + turn) * 1120;
        put('line', { x, y, a: a + turn, len: 2240, half: 34, delay: 1.35 + (turn ? 0.95 : 0), damage: hit(0.7) });
      }
    return 2.8;
  },
  // Feathers: a spiral of shots.
  feathers(b, n) {
    const base = simRng() * 6.283;
    for (let i = 0; i < 26 + n * 8; i++) bolt(b.x, b.y, base + i * 0.49, 150 + (i % 4) * 34, { r: 11 });
    return 1.9;
  },
  // Pools that stay.
  tears(b, n) {
    for (const s of living())
      for (let i = 0; i < 2 + n; i++) {
        const p = ahead(s.avatar, 40);
        put('pool', {
          x: p.x + Math.cos(i * 2.4) * i * 78,
          y: p.y + Math.sin(i * 2.4) * i * 78,
          r: 84,
          delay: 1.1 + i * 0.2,
          lasts: 9,
          damage: hit(0.28),
          color: WHITE,
        });
      }
    return 1.6;
  },
};
const ORDER = [
  [],
  ['lances', 'halo', 'embrace', 'feathers', 'gaze', 'tears'],
  ['cross', 'embrace', 'gaze', 'lances', 'tears', 'halo', 'feathers'],
  ['halo', 'cross', 'gaze', 'feathers', 'lances', 'embrace', 'tears', 'cross'],
  ['embrace', 'cross', 'halo', 'lances', 'feathers', 'gaze'],
];
function updateSeraphel(b, dt) {
  b.hit = Math.max(0, b.hit - dt);
  b.slow = 0;
  if (maw.mode === 'waking') {
    maw.wake -= dt;
    LINES.wake.forEach((text, i) => {
      if (!maw['say' + i] && maw.wake < 7.6 - i * 2.5) {
        maw['say' + i] = true;
        speak(text);
      }
    });
    if (maw.wake > 0) return;
    maw.mode = 'fight';
    b.friend = false;
    swallowIn = 24;
    brandIn = 14;
    tell('SERAPHEL · THE MERCY THAT DEVOURS', 'horn');
    return;
  }
  const party = living();
  if (!party.length) return;
  maw.age += dt;
  const share = b.hp / b.max,
    want = share < 0.12 ? 4 : share < 0.4 ? 3 : share < 0.7 ? 2 : 1;
  if (want > maw.phase) return changePhase(maw.phase + 1);
  const n = maw.phase;
  // The floor shrinks from the third phase on.
  if (n >= 3) maw.edge = Math.max(n === 4 ? 560 : 660, maw.edge - 14 * dt);
  // It drifts towards the nearest of you, slowly, with open arms.
  if (b.rooted > 0) b.rooted -= dt;
  else if (!maw.swallow) {
    const p = party.reduce((q, s) => (spaceDistance(q.avatar, b) < spaceDistance(s.avatar, b) ? q : s)).avatar,
      d = Math.hypot(p.x - b.x, p.y - b.y) || 1,
      v = 46 + n * 12;
    if (d > 120) {
      b.x += ((p.x - b.x) / d) * v * dt;
      b.y += ((p.y - b.y) / d) * v * dt;
    }
    const out = Math.hypot(b.x - A.x, b.y - A.y);
    if (out > 260) {
      b.x = A.x + ((b.x - A.x) / out) * 260;
      b.y = A.y + ((b.y - A.y) / out) * 260;
    }
  }
  if (maw.swallow > 0) {
    maw.swallow -= dt;
    if (maw.swallow > 0) return;
    maw.swallow = 0;
    swallowNow();
    b.cool = 2.2;
    return;
  }
  if (n < 4 && (swallowIn -= dt) <= 0) {
    swallowIn = n === 3 ? 34 : 42;
    maw.swallow = maw.breath = n === 3 ? 4.6 : 5.4;
    clearShapes((s) => s.maw && s.kind !== 'pool');
    speak(random(LINES.swallow));
    tell('IT DRAWS BREATH · HIDE BEHIND A PILLAR', 'wind');
    return;
  }
  // The brand: leave it far from your friends, and from the pillars.
  if ((brandIn -= dt) <= 0 && !maw.brand) {
    const s = random(party);
    maw.brand = { id: s.id, left: 4 };
    asPlayer(s, () => toast('YOU ARE CHOSEN · GET AWAY FROM FRIENDS AND PILLARS'));
    if (!named) speak(LINES.brand);
    named = true;
    brandIn = 19 - n * 2;
  }
  if (maw.brand && (maw.brand.left -= dt) <= 0) {
    const s = party.find((q) => q.id === maw.brand.id);
    maw.brand = null;
    if (s) {
      const { x, y } = s.avatar;
      put('donut', { x, y, r0: 96, r: 230, delay: 0.75, color: ROSE, damage: hit(1.1) });
      for (const p of maw.pillars) if (p.whole && Math.hypot(p.x - x, p.y - y) < 190) p.whole = false;
    }
  }
  // Echoes of the lost walk into its mouth, and it heals.
  if (n >= 2 && n < 4 && (echoesIn -= dt) <= 0) {
    echoesIn = 38;
    const count = 3 + Math.min(3, party.length);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 6.283 + simRng();
      foe(
        'mawEcho',
        A.x + Math.cos(a) * (maw.edge - 60),
        A.y + Math.sin(a) * (maw.edge - 60),
        20,
        Math.round(healthFor(maw.level, 5) * maw.scale),
        { speed: 46 + n * 8 },
      );
    }
    tell('THE LOST WALK TOWARDS THE LIGHT · RELEASE THEM BEFORE IT EATS THEM', 'spiritRise');
  }
  if (n === 4) {
    maw.sentence = Math.max(0, maw.sentence - dt);
    if ((crossIn -= dt) <= 0) {
      crossIn = 6.5;
      PATTERNS.tears(b, 1);
    }
    if (!maw.sentence) {
      if (!finished) speak(SENTENCE_WORDS.join(' ').toLowerCase() + ' were.');
      finished = true;
      for (const s of party)
        asPlayer(s, () => {
          player.inv = 0;
          hurtPlayer(hit(40), 1, 30, 'IT FINISHED THE SENTENCE');
        });
      return;
    }
  }
  if ((b.cool -= dt) > 0) return;
  const order = ORDER[n],
    name = order[b.turn++ % order.length];
  b.act = name;
  const busy = PATTERNS[name](b, n);
  b.cool = busy * (maw.age > ENRAGE ? 0.45 : n === 4 ? 0.62 : n === 3 ? 0.78 : 1) + 0.5;
  for (const s of party) asPlayer(s, () => gameSfx(name === 'gaze' ? 'sanctify' : name === 'feathers' ? 'frost' : 'ember'));
}
function updateEcho(e, dt) {
  const b = maw.boss;
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  if (!b || b.hp <= 0) return;
  const d = Math.hypot(b.x - e.x, b.y - e.y) || 1,
    v = e.speed * (e.slow > 0 ? 0.5 : 1);
  e.face = Math.atan2(b.y - e.y, b.x - e.x);
  e.x += ((b.x - e.x) / d) * v * dt;
  e.y += ((b.y - e.y) / d) * v * dt;
  if (d > b.r) return;
  e.hp = 0;
  e.rewarded = true;
  b.hp = Math.min(b.max * (maw.phase === 2 ? 0.7 : 0.4), b.hp + b.max * 0.025);
  tell('SERAPHEL HAS EATEN A SOUL', 'heal');
}
function seraphelFell(b) {
  clearShapes((s) => s.maw);
  for (const e of enemies) if (e.kind === 'mawEcho') e.hp = 0;
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].maw) enemyShots.splice(i, 1);
  maw.mode = 'dead';
  Object.assign(maw, { swallow: 0, sentence: 0, brand: null, edge: A.r });
  mawDoor.open = true;
  speak(LINES.dead);
  for (const s of mawParty())
    asPlayer(s, () => {
      const p = progress(),
        first = !p.bosses.includes('maw');
      bossRelic('maw', b);
      p.mawWins = (p.mawWins || 0) + 1;
      p.mawBest = Math.max(p.mawBest || 0, maw.level);
      grantCurrency('lightMote', first ? 14 : 9);
      grantCurrency('coin', 200);
      dropRelic(b, random(LIGHT_LOOT), simRng() < 0.04 ? 'Legendary' : simRng() < 0.2 ? 'Epic' : 'Rare');
      killXp(b, first ? 900 : 500);
      didDeed('maw');
      pleases('boss');
      setShake(30);
      gameSfx('victory');
      toast('THE LIGHT GOES OUT · SERAPHEL IS DEAD');
      uiChanged('bag');
    });
}
const LIGHT_LOOT = [
  { equipSlot: 'head', name: 'Halo, Broken', icon: '♜', stats: { vitality: 16, attack: 7, crit: 3 } },
  { equipSlot: 'hands', name: 'Open Arms', icon: '✊', stats: { vitality: 8, attack: 12, haste: 3 } },
  { equipSlot: 'mainhand', name: 'Feather of the First Wing', icon: '⚔', stats: { vitality: 8, attack: 22, crit: 4 } },
];

// ---- Every tick ---------------------------------------------------------------------------------------------------------------
// Four optional side chapels. A vigil can only start between the main encounters.
function chapelAt() {
  return maw.vigil < 0 && ['ready', 'hall'].includes(maw.mode)
    ? MAW_CHAPELS.findIndex(
        (q, i) => (i < 2 || maw.mode === 'hall') && !(maw.seals & (1 << i)) && Math.hypot(q.x - player.x, q.y - player.y) < 148,
      )
    : -1;
}
function challenge(i) {
  measure();
  maw.vigil = i;
  const q = MAW_CHAPELS[i];
  foe('mawKnight', q.x, q.y - 160, 42, Math.round(healthFor(maw.level, 30) * maw.scale), {
    name: q.guard,
    variant: i,
    cool: 1.4,
  });
  tell(q.guard.toUpperCase() + ' · BREAK THE SEAL', 'horn');
}
function updateKnight(e, dt) {
  const party = living(),
    q = MAW_CHAPELS[e.variant];
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  if (!party.length) return;
  const p = party.reduce((a, b) => (spaceDistance(a.avatar, e) < spaceDistance(b.avatar, e) ? a : b)).avatar;
  const d = spaceDistance(e, p),
    a = (e.face = Math.atan2(p.y - e.y, p.x - e.x));
  if (d > 95 && e.cool > 0.6) moveEntity(e, Math.cos(a) * 90 * dt, Math.sin(a) * 90 * dt);
  if ((e.cool -= dt) > 0) return;
  const at = ahead(p, 95),
    color = q.color;
  const mark = (kind, o) => put(kind, { x: e.x, y: e.y, delay: 1.12, damage: hit(0.46), color, ...o });
  if (e.turn++ % 2) mark('circle', { ...at, r: 128 });
  else if (e.variant === 0) for (let k = -1; k <= 1; k++) mark('line', { a: a + k * 0.47, len: 900, half: 45 });
  else if (e.variant === 1)
    for (let k = 0; k < 3; k++)
      mark('wave', { speed: 205, width: 24, until: 960, delay: 0.95 + k * 0.72, gap: 0.55, gaps: [a + 0.37 * k, a + Math.PI] });
  else if (e.variant === 2)
    for (let k = 0; k < 5; k++)
      mark('pool', { x: at.x + Math.sin(k * 2.4) * k * 75, y: at.y + Math.cos(k * 2.4) * k * 75, r: 89, lasts: 4 });
  else for (let k = 0; k < 3; k++) mark('beam', { a: a + k * 2.094, spin: 0.69, len: 1080, half: 23, lasts: 2.4 });
  e.cool = e.hp < e.max * 0.5 ? 2.2 : 3.1;
}
function sealBroken(e) {
  maw.seals |= 1 << e.variant;
  maw.vigil = -1;
  clearShapes((s) => s.maw);
  for (const s of living())
    asPlayer(s, () => {
      grantCurrency('coin', 28);
      player.hp = Math.min(player.max, player.hp + player.max * 0.25);
    });
  const count = MAW_CHAPELS.filter((q, i) => maw.seals & (1 << i)).length;
  tell(count + '/4 SEALS · ' + (count % 2 ? 'BREAK ONE MORE FOR AN EXTRA PILLAR' : 'AN EXTRA PILLAR WILL RISE'), 'victory');
}
function updateMaw() {
  if (maw.mode === 'idle') return;
  if (!mawParty().length) return clearMaw();
  const party = living();
  if (!party.length) return;
  if (
    maw.vigil < 0 &&
    maw.mode === 'ready' &&
    party.some((s) => Math.hypot(s.avatar.x - MAW_CHOIR.x, s.avatar.y - MAW_CHOIR.y) < MAW_CHOIR.r - 150)
  )
    startChoir();
  if (maw.vigil < 0 && maw.mode === 'hall' && party.every((s) => Math.hypot(s.avatar.x - A.x, s.avatar.y - A.y) < A.r - 130))
    wake();
}
// Hosts and guests alike: what the floor and the breath do to your own player.
function mawGround(dt) {
  if (maw.mode !== 'fight' || !maw.boss) return;
  const b = maw.boss;
  forEachHittable(() => {
    if (pocketAt(player.x, player.y) !== 'maw') return;
    const out = Math.hypot(player.x - A.x, player.y - A.y);
    if (out > maw.edge + 6 && player.inv <= 0) hurtPlayer(hit(0.42), 0.5, 8, 'THE LIGHT HAS TAKEN THIS FLOOR');
    if (maw.swallow > 0) {
      const d = Math.hypot(b.x - player.x, b.y - player.y) || 1,
        pull = (70 + 75 * (1 - maw.swallow / maw.breath)) * dt;
      if (d > b.r + 20) moveEntity(player, ((b.x - player.x) / d) * pull, ((b.y - player.y) / d) * pull);
    }
    const near = spaceDistance(player, b);
    if (near < b.r + player.r && player.inv <= 0 && canReach(b, player, 'melee'))
      hurtPlayer(hit(0.9), 0.6, 12, 'TOO CLOSE TO THE LIGHT');
  });
}
export const mawFight = {
  id: 'maw',
  busy: () => maw.vigil >= 0 || ['choir', 'waking', 'fight'].includes(maw.mode),
  reset() {
    if (maw.mode !== 'idle' && maw.mode !== 'dead') speak(LINES.wipe);
    clearMaw();
  },
  update(dt) {
    updateMaw();
    mawGround(dt);
  },
  owns: (e) => !!e.maw,
  updateMob(e, dt) {
    if (e.kind === 'maw') updateSeraphel(e, dt);
    else if (e.kind === 'mawCantor') updateCantor(e, dt);
    else if (e.kind === 'mawKnight') updateKnight(e, dt);
    else updateEcho(e, dt);
  },
  kill(e) {
    if (e.kind === 'maw') seraphelFell(e);
    else if (e.kind === 'mawCantor') cantorFell(e);
    else if (e.kind === 'mawKnight') sealBroken(e);
    else burst(e.x, e.y, WHITE, 18);
  },
  // The doors shut behind whoever walks in.
  cage: () =>
    maw.vigil >= 0
      ? MAW_CHAPELS[maw.vigil]
      : maw.mode === 'choir'
        ? MAW_CHOIR
        : ['waking', 'fight'].includes(maw.mode)
          ? MAW_ARENA
          : null,
  state: maw,
  everywhere: true,
  guestTick: mawGround, // the shapes themselves are ticked by enemies/elites.js
  hint() {
    if (pocketAt(player.x, player.y) !== 'maw')
      return atGate() ? `E · ENTER THE CLEANSING MAW · RAID · RECOMMENDED LEVEL ${RECOMMENDED_LEVEL}–${LEVEL_CAP}` : '';
    const altar = MAW_CHAPELS[chapelAt()];
    if (altar) return 'E · CHALLENGE ' + altar.guard.toUpperCase();
    if (atStart() && !mawFight.busy()) return 'E · LEAVE THE MAW';
    return atEnd() ? 'E · WALK OUT INTO THE DARK' : '';
  },
  start() {
    if (pocketAt(player.x, player.y) !== 'maw') enter();
    else if (chapelAt() >= 0) challenge(chapelAt());
    else if ((atStart() && !mawFight.busy()) || atEnd()) leave();
  },
  bar() {
    if (maw.vigil >= 0) {
      const v = enemies.find((e) => e.kind === 'mawKnight' && e.hp > 0),
        q = MAW_CHAPELS[maw.vigil];
      if (v) return { title: q.guard.toUpperCase(), status: q.name.toUpperCase() + ' · OPTIONAL VIGIL', share: v.hp / v.max };
    }
    if (maw.mode === 'choir') {
      const two = enemies.filter((e) => e.kind === 'mawCantor');
      if (!two.length) return null;
      return {
        title: 'THE CHOIR OF THE UNFINISHED',
        status: `LEVEL ${maw.level} · BRING BOTH DOWN TOGETHER`,
        share: two.reduce((n, e) => n + (e.asleep > 0 ? 0 : e.hp / e.max), 0) / 2,
        parts: two.map((e) => ({
          name: e.asleep > 0 ? `SILENT ${Math.ceil(e.asleep)}` : e.name.split(',')[0].toUpperCase(),
          share: e.asleep > 0 ? 0 : e.hp / e.max,
          color: e.low ? ROSE : GOLD,
        })),
      };
    }
    const b = maw.boss;
    if (!b || !['waking', 'fight'].includes(maw.mode)) return null;
    return {
      title: 'SERAPHEL · THE MERCY THAT DEVOURS',
      status:
        maw.mode === 'waking'
          ? '…'
          : maw.swallow > 0
            ? `IT DRAWS BREATH · ${maw.swallow.toFixed(1)}`
            : maw.phase === 4
              ? '“' + SENTENCE_WORDS.slice(0, Math.ceil((1 - maw.sentence / SENTENCE) * SENTENCE_WORDS.length)).join(' ') + '…”'
              : `${['', 'I · THE WELCOME', 'II · THE KEPT ONES', 'III · THE MOUTH OPENS'][maw.phase]} · ${Math.ceil(b.hp).toLocaleString('en')} / ${b.max.toLocaleString('en')} · LEVEL ${maw.level}`,
      share: b.hp / b.max,
      angry: maw.phase >= 3,
      spirit: maw.phase < 3,
    };
  },
  status: () => (pocketAt(player.x, player.y) === 'maw' && maw.mode === 'ready' ? 'Walk into the choir to begin' : ''),
  marks: () => [[MAW_GATE.x, MAW_GATE.y, '#fff0a8', 4]],
  names: () => [[MAW_GATE.x, MAW_GATE.y, 'THE CLEANSING MAW', '#fff0a8']],
  journal: () => ({
    title: 'The Cleansing Maw',
    text: progress().bosses.includes('maw')
      ? `Seraphel is dead. And yet the door is still there, and still warm. Victories: ${progress().mawWins || 1}, highest level ${progress().mawBest || '?'}.`
      : 'North of the Mirror of Noon, in the Shattered Meridian, there is a door that breathes. Enter at any level. The eighth chapter leads here around level 45. The raid scales with you up to level 75.',
  }),
};
