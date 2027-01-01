// The three bell caves. Host owns the schedule and quest rewards, peers resolve the animated marks against their own feet.
import { simRng } from '../core/seed.js';
import { clearance, triskel } from './triskel.js';
import { slots, asPlayer, player } from '../core/state.js';
import { forEachHittable } from '../core/party.js';
import { announce, bossSay, burst, fightSfx, quake, toast, uiChanged } from '../core/events.js';
import { count } from '../core/math.js';
import { advanceMark, hitOnce, spawnHazard } from '../combat/hazards.js';
import { hurtPlayer } from '../player/damage.js';
import { awardTreasure, bossFell, dropPattern } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { killXp, progress } from '../player/progress.js';
import { enemies } from '../world/map.js';
import {
  COLLAPSE,
  HEART_EXPOSED,
  CRACKS,
  LANDING,
  QUENCH,
  SEAL_FALL,
  TIDE,
  aerie as w,
  warming,
  dens,
  denAt,
  onBellFloor,
  shelter,
  rune,
  gap,
} from '../world/bellCaves.js';
import { leaps } from '../world/air.js';
import { collides } from '../world/collision.js';
import { nearChasm } from '../world/chasms.js';
import { waypoints } from '../world/waypoints.js';
import { people } from '../quests/people.js';
import { ahead, watchPlayers } from './predict.js';
import { teleportTo } from '../player/teleport.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { classOf } from '../player/origins.js';

const { abs, cos, sin, atan2, hypot, min, max, PI } = Math;
const den = dens[2];
const FURY = { vaelrath: 176, vorrakai: 112 }; // seconds until the heat is lethal
const name = 'Vaelrath, the Last Furnace';
const hydraName = 'Vorrakai, the Three Throats';
const engaged = () => ['hunt', 'dead', 'fall', 'hydra', 'quench'].includes(w.mode);
const furyTime = () => (w.below ? FURY.vorrakai : FURY.vaelrath);
const current = (a = player) => denAt(a.x, a.y);
const distance = (p, q = player) => hypot(p.x - q.x, p.y - q.y);
const owns = (e) => e.kind === 'hearthwyrm';
const active = () => enemies.find((e) => owns(e) && e.hp > 0);
const inside = (s) => w.den >= 0 && current(s.avatar)?.index === w.den; // alive or not
const party = () => slots.filter((s) => inside(s) && !s.sim.dead);
const nearDoor = () => dens.find((d) => distance(d.gate) < 104);
// What the first victory over each leaves behind.
const TRIALS = ['greenbell', 'bluebell'];
export const PRIZES = {
  greenbell: {
    equipSlot: 'ring',
    name: 'Malachite Coil',
    icon: '◌',
    stats: { haste: 4, leech: 3 },
    lore: 'The spring of a bronze bell, still in tension.',
  },
  bluebell: {
    equipSlot: 'trinket',
    name: 'Frozen Clapper',
    icon: '◆',
    stats: { vitality: 20, reduction: 3 },
    lore: 'Only the sound of cracking ice can move it.',
  },
  vaelrath: {
    equipSlot: 'cloak',
    name: 'Wyrmheart Mantle',
    icon: '▲',
    stats: { damage: 9, haste: 8, crit: 7, reduction: 5, vitality: 34 },
    lore: 'One last beat of the furnace, woven into every scale.',
  },
  vorrakai: {
    equipSlot: 'trinket',
    name: 'Heart of Three Throats',
    icon: '◆',
    stats: { crit: 8, haste: 9, leech: 6, vitality: 46, damage: 11 },
    lore: 'Three chambers beat out of time. One for each mouth that tried to swallow you.',
  },
};
// Vaelrath's recorded lines (assets/voice/vaelrath-*.mp3), for everybody in the Kiln, alive or not.
let spokeAt = 0, // w.total at his last line
  beaten = false; // he has already killed this party once
let turn = 0; // which of a moment's lines comes next
// One line, or several [clip, text] pairs that take turns.
function say(clip, text) {
  if (Array.isArray(clip)) [clip, text] = clip[turn++ % clip.length];
  spokeAt = w.total;
  bossSay('VAELRATH', text, 'vaelrath-' + clip);
}
// Somebody in the Kiln has just died: one of several, or the last one.
function fallen() {
  if (w.mode !== 'hunt') return;
  beaten = !party().length;
  if (beaten)
    say([
      ['doubt', 'Was there ever any doubt?'],
      ['after', 'It is done. Sweep out the ashes, and bring me the next one.'],
    ]);
  else say('less', 'One less thief in my halls.');
}
const places = ['forest', 'pale', 'abyss'];

// Select level approaches close to existing arrival points without consuming the world random stream.
export function setupDens() {
  for (const d of dens) {
    const origin = waypoints.find((p) => p.id === places[d.index]) || d.gate;
    for (let i = 0; i < 112; i++) {
      const a = -0.64 + i * 2.39996,
        r = 480 + (i % 7) * 44;
      const q = { x: Math.round(origin.x + cos(a) * r), y: Math.round(origin.y + sin(a) * r) };
      if (collides(q.x, q.y, i < 65 ? 89 : 46) || collides(q.x, q.y + 68, 40) || nearChasm(q.x, q.y, 148)) continue;
      if (people.some((p) => distance(p, q) < 265)) continue;
      Object.assign(d.gate, q);
      break;
    }
  }
}
function reset() {
  Object.assign(w, { mode: 'idle', below: false, den: -1, text: '', total: 0, clock: 0, count: 0, step: 0, phase: 0 });
  w.marks.length = 0;
  for (let i = enemies.length - 1; i >= 0; i--) if (owns(enemies[i])) enemies.splice(i, 1);
}
function hint() {
  const d = current();
  if (!d) {
    const site = nearDoor();
    if (!site) return '';
    return 'E · ' + site.name.toUpperCase() + (site.index === 2 ? ' · MYTHIC DRAGON' : ' · BELL TRIAL');
  }
  if (engaged() && onBellFloor(d, player)) return '';
  if (distance(d.start) < 89 || (w.mode === 'clear' && distance(d) < 114)) return 'E · RETURN TO SURFACE';
  return '';
}
function surface(d) {
  teleportTo(d.gate.x, d.gate.y + 62);
  if (!slots.some((s) => current(s.avatar))) reset();
}
// The entrance from inside, for player/doorways.js.
function exit() {
  const d = current();
  return d && { ...d.start, leave: () => surface(d) };
}
function start() {
  const d = current();
  if (!d) {
    const site = nearDoor();
    if (!site) return;
    if (encounterActive('wyrm') || (w.mode !== 'idle' && w.den !== site.index)) return fightBusyToast();
    if (w.mode === 'clear' || ['dead', 'fall', 'quench'].includes(w.mode)) return toast('THE CAVE REOPENS WHEN THE PARTY LEAVES');
    if (w.mode === 'idle') {
      const below = site === den && progress().bosses.includes('vaelrath') && !progress().bosses.includes('vorrakai');
      Object.assign(w, {
        below,
        den: site.index,
        mode: 'ready',
        text: below
          ? 'The breach · Approach the Three Throats'
          : site.index === 2
            ? 'Approach the coiled dragon · ' + FURY.vaelrath + 's to fury'
            : 'Touch the bright bell, then follow the light',
      });
    }
    teleportTo(site.start.x, site.start.y);
    toast(site.name.toUpperCase() + (site.index === 2 ? ' · NO MERCY' : ' · THREE BELLS'));
    return;
  }
  if (hint()) surface(d);
}
// The spoils of a cave, for everybody who stood on its floor, the fallen too.
function reward(d, id, source = d) {
  const final = id === 'vorrakai',
    major = final || id === 'vaelrath';
  w.marks.length = 0;
  if (!major) fightSfx('victory');
  burst(d.x, d.y, d.colour, 46);
  for (const s of slots) if (inside(s) && onBellFloor(d, s.avatar)) asPlayer(s, spoils);
  function spoils() {
    const first = !progress().bosses.includes(id),
      gold = final ? 188 : major ? 96 : first ? 14 : 2;
    if (first || major) bossFell(id);
    grantCurrency('coin', gold);
    if (first) {
      killXp(source, final ? 225 : major ? 140 : 18);
      const prize = PRIZES[id],
        rarity = major ? 'Legendary' : 'Rare';
      dropPattern(source, prize, rarity);
      toast(rarity.toUpperCase() + ' · ' + prize.name.toUpperCase());
    } else {
      toast('CAVE CLEARED · ' + gold + ' GOLD');
      awardTreasure(id, source);
    }
    uiChanged('bag');
    uiChanged('frontRefresh');
  }
}
function kill(e) {
  fightSfx(w.mode === 'hydra' ? 'kiln:quench' : 'kiln:ember');
  if (w.mode === 'hydra') {
    reward(den, 'vorrakai', e);
    Object.assign(w, { mode: 'quench', clock: QUENCH, text: 'The lake falls silent', deathX: e.x, deathY: e.y });
    quake(8);
    return;
  }
  Object.assign(w, {
    mode: 'dead',
    clock: COLLAPSE,
    text: 'The last furnace falls',
    deathX: e.x,
    deathY: e.y,
    deathFace: e.face,
  });
  say([
    ['falling', 'No... not like this.'],
    ['death', 'Impossible. I am fire. I am the end of all things. And yet...'],
  ]);
  beaten = false;
  // Hand out the spoils before anyone can port, disconnect or exit during the last wingbeat.
  reward(den, 'vaelrath', e);
}
function mark(type, p, wait, r, dmg, a = 0, wide = 0, life = 0.32) {
  w.marks.push(spawnHazard({ type, x: p.x, y: p.y, r, dmg, a, wide, wait, age: 0, life, hit: false }));
}
function angle(from, to) {
  return atan2(to.y - from.y, to.x - from.x);
}
export function scorched(h, p) {
  if (h.head != null) return clearance(h, p.x, p.y) < 0;
  const d = distance(h, p);
  if (h.type === 'sanctum') {
    for (let i = 0; i < 3; i++) if (distance(p, shelter(h, h.a, i)) < h.r) return false;
    return true;
  }
  if (h.type === 'meteor' || h.type === 'plunge') return d < h.r;
  if (h.type === 'tail') return d > h.wide && d < h.r;
  const theta = angle(h, p) - h.a;
  if (h.type === 'wave') return d > h.r && !gap(theta, h.wide);
  if (h.type === 'fan') return d < h.r && cos(theta) > cos(h.wide);
  if (h.type === 'cross') return abs(sin(theta) * d) < h.r || abs(cos(theta) * d) < h.r;
  if (h.type === 'wheel') {
    for (let i = 0; i < 3; i++) if (abs(sin(theta - (PI * i) / 3) * d) < h.r) return true;
  }
  return false;
}
const LABELS = {
  eruption: 'VOLCANIC AFTERSHOCK',
  maul: 'ANVIL · SKULL CRUSH',
  moat: 'ANVIL · LAVA RING',
  fissure: 'CROWN · SPLIT EARTH',
  cleaver: 'LASH · SCYTHE',
  fang: 'LASH · SNAP',
  spit: 'CROWN · LIQUID FIRE',
  fan: 'CINDER BREATH',
  wave: 'ASH TIDE',
  cross: 'FAULT LINES',
  wheel: 'SUNDER',
  meteor: 'FALLING COAL',
  sanctum: 'WHITE HEAT',
  tail: 'TAIL SCYTHE',
  plunge: 'CRATER',
};
// The first two caves still use the shared instruments. In the Kiln, the main hits are in the cast recordings.
const trialSounds = { cross: 'kilnCut', wave: 'ashTide', meteor: 'starImpact' };
function tick(dt) {
  const d = dens[w.den];
  if (!d) return;
  for (let i = w.marks.length - 1; i >= 0; i--) {
    const h = w.marks[i],
      prev = h.age - h.wait;
    advanceMark(h, dt);
    const age = h.age - h.wait,
      wave = h.type === 'wave';
    if (d !== den && h.type === 'meteor' && prev < -0.43 && age >= -0.43) fightSfx('starDive');
    if (age >= 0 && !h.hit) {
      if (prev < 0) {
        if (d !== den) fightSfx(trialSounds[h.type]);
        else if (h.head != null || wave || h.type === 'meteor' || (h.type === 'fan' && h.wait > FIRST_BREATH))
          fightSfx('kiln:' + h.type);
        if (h.type === 'maul' || h.type === 'sanctum' || h.type === 'plunge') quake(6);
        if (h.type === 'fan') {
          const e = active();
          if (e) e.recoil = 0.56;
        }
      }
      forEachHittable(() => {
        if (player.inv > 0 || !onBellFloor(d, player) || !scorched(h, player)) return;
        // An expanding wave only hurts on contact with its rim. Once it passes, closing in is safe. The first touch decides:
        // a jump clears all of it. It passes slowly under somebody who runs from it, and would still catch them landing.
        if (wave && (abs(distance(h) - h.r - age * TIDE.speed) > TIDE.half || !hitOnce(h) || leaps(player))) return;
        const percent = (h.dmg / 100) * (w.total > furyTime() && d === den ? 2.8 : 1);
        hurtPlayer(Math.ceil(player.max * percent), h.head == null ? 0.43 : 0.16, 5, LABELS[h.type]);
      });
      if (!wave) h.hit = true;
    }
    if (age > h.life) w.marks.splice(i, 1);
  }
}
function bells(d, dt) {
  const ring = rune(d, w.step);
  w.clock -= dt;
  if (party().some((s) => distance(ring, s.avatar) < 44)) {
    fightSfx('loot');
    burst(ring.x, ring.y, d.colour, 12);
    if (++w.step === 3) {
      w.mode = 'clear';
      w.text = 'Cave cleared · Return at the centre or south stair';
      return reward(d, TRIALS[d.index]);
    }
    w.text = 'Bell ' + (w.step + 1) + ' / 3 · Touch the bright rune';
    w.clock = 0;
  }
  if (w.clock > 0) return;
  const target = party().find((s) => onBellFloor(d, s.avatar));
  if (!target) return;
  const a = angle(d, target.avatar);
  if (!d.index) mark('cross', d, 1.25, 36, 34, a);
  else mark('wave', d, 0.7, 35, 35, a + 0.52, 0.43, 1.18);
  mark('meteor', ahead(target.avatar, 0.2, d), 1.36, 62, 25);
  w.clock = 2.28;
}
function fighters() {
  return party().filter((s) => onBellFloor(den, s.avatar));
}
// Late-game damage grows faster than base HP. Armour limits burst and the associated
// lifesteal. A healer-only party has lower sustained damage and faces thinner scales.
function strength(team) {
  const level = Math.max(1, ...team.map((s) => s.avatar.level));
  const hp = Math.round((3900 + min(78, level - 1) * 752) * (1 + 0.74 * max(0, team.length - 1)));
  const support = team.every((s) => classOf(s.avatar).duty === 'heal');
  const armour = Math.sqrt(min(69, max(0, level - 10))) * (support ? 0.35 : 0.96);
  return { hp: w.below ? Math.round(hp * 1.12) : hp, takes: 1 / (1 + armour) };
}
function awaken() {
  const { hp, takes } = strength(fighters());
  w.mode = w.below ? 'hydra' : 'hunt';
  w.total = 0;
  w.shower = 3.15;
  w.count = 0;
  w.step = 2;
  w.phase = 1;
  w.text = w.below ? 'Strike the exposed heart · Dodge the heads' : 'Move off the breath line';
  enemies.push({
    kind: 'hearthwyrm',
    takes,
    x: den.x,
    y: den.y - 28,
    r: 65,
    hp,
    max: hp,
    boss: true,
    dungeonBoss: true,
    ai: { state: 'combat' },
    anim: 0,
    face: PI / 2,
    hit: 0,
    slow: 0,
    clock: 1.81,
    wind: 1.8,
    cast: w.below ? 'hydra' : 'wake',
    pace: 1.8,
    recoil: 0,
    targetX: den.x,
    targetY: den.y - 28,
  });
  if (w.below) {
    w.clock = 0.88;
    fightSfx('kiln:rise');
    announce('VORRAKAI · STRIKE THE HEART');
    return;
  }
  fightSfx('kiln:awaken');
  announce('VAELRATH · RED IS DEATH · MINT IS SHELTER');
  if (beaten)
    say([
      ['again', 'Again! Come at me again!'],
      ['back', 'You came back. Brave... or very, very foolish. I have not yet decided which.'],
    ]);
  else
    say([
      ['intruder', 'Another thief in my halls. How many of you must I burn before you learn?'],
      ['face', 'Stand and face me!'],
      ['challenge', 'Come then! Show me what your kind calls courage!'],
    ]);
}
function tell(e, cast, text, duration, recover) {
  w.text = text;
  Object.assign(e, { cast, wind: duration, pace: duration, clock: duration + recover, recoil: 0 });
  if (cast !== 'ashfall' && cast !== 'wave') fightSfx('kiln:' + cast);
  if (w.total - spokeAt < 30) return;
  if (cast === 'breath')
    say([
      ['burn', 'Burn, little thief!'],
      ['fire', 'Burn! All of you! Burn!'],
    ]);
  else if (cast === 'plunge') say('flight', 'The sky is mine! Run, little ants! Run!');
  else if (cast === 'sanctum') say('storm', 'Flee! Flee to your walls of stone! They will melt like wax!');
}
// A tide that runs out from `e`, with two gaps `half` wide to each side. 0: closed all round.
function wave(e, a, wait, half) {
  mark('wave', e, wait, 35, 84, a, half, 2.93);
}
function ashfall(team, hard) {
  for (const s of team) {
    const p = s.avatar;
    for (let i = 0; i < (hard ? 3 : 2); i++) mark('meteor', ahead(p, 0.08 + i * 0.29, den), 0.95 + i * 0.52, hard ? 99 : 80, 77);
  }
}
const FIRST_BREATH = 1.31;
const cycle = [
  ['breath', 'tail', 'ashfall', 'wave', 'plunge'],
  ['plunge', 'scissor', 'breath', 'sanctum', 'wave', 'ashfall'],
  ['wave', 'breath', 'plunge', 'wheel', 'sanctum', 'tail', 'ashfall', 'scissor'],
];
const crown = (e) => (e.hp / e.max < 0.34 ? 3 : e.hp / e.max < 0.72 ? 2 : 1);
// Independent ash showers sample area uniformly. Reserve the full warning and
// impact window before a planned White Heat, including the phase change cast.
function shower(e, dt) {
  w.shower -= dt;
  if (w.shower > 0 || w.marks.some((h) => h.type === 'sanctum')) return;
  const pattern = cycle[w.phase - 1];
  if (crown(e) > w.phase || (e.clock < 2.05 && pattern[w.count % pattern.length] === 'sanctum')) return;
  w.shower = 2.95 - 0.36 * w.phase + simRng() * 0.66;
  let count = 2 + w.phase;
  for (let i = 0; i < 22 && count > 0; i++) {
    const dir = simRng() * 2 * PI,
      radius = Math.sqrt(simRng()) * (den.r - 48);
    const p = { x: den.x + radius * cos(dir), y: den.y + radius * sin(dir) };
    if (w.marks.some((h) => h.type === 'meteor' && distance(p, h) < h.r + 93)) continue;
    mark('meteor', p, 1.09 + (count - 1) * 0.135, 62 + simRng() * 17, 77);
    count--;
  }
}
function plan(e, target, team, shift) {
  const hard = w.phase >= 2,
    last = w.phase === 3;
  const lead = ahead(target, 0.33, den);
  const a = angle(e, lead),
    sign = w.count % 2 === 0 ? 1 : -1;
  e.face = a;
  const pattern = cycle[w.phase - 1],
    move = shift ? 'sanctum' : pattern[w.count++ % pattern.length];
  const recovery = last ? 0.59 : hard ? 0.86 : 1.03;
  if (move === 'sanctum') {
    // A critical hit can force an unscheduled transition during a shower.
    // Retire the live hazards too, so peers lose the warnings and hit tests together.
    for (let i = w.marks.length - 1; i >= 0; i--) if (w.marks[i].type === 'meteor') w.marks.splice(i, 1);
    // All three shelters lie on the same orbit. One is always reachable from the fighter we targeted.
    const axis = angle(den, target) + 0.36 * sign;
    tell(e, move, 'White heat · Enter a mint ward', 2.43, 1.24);
    mark('sanctum', den, 2.43, last ? 56 : 73, 206, axis);
  } else if (move === 'breath') {
    tell(
      e,
      move,
      last ? 'Three breaths · Circle the jaws' : hard ? 'Twin breaths · Keep circling' : 'Breath · Step past the jaws',
      FIRST_BREATH,
      recovery + (hard ? 0.66 : 0) + (last ? 0.62 : 0),
    );
    for (let j = 0; j < w.phase; j++) mark('fan', e, FIRST_BREATH + j * 0.64, 1060, 117, a + j * sign * 0.91, 0.56, 0.46);
  } else if (move === 'tail') {
    tell(e, move, 'Tail · Stand under the chest or run out', 1.25, recovery);
    mark('tail', e, 1.25, 348, 95, 0, 99);
    if (last) mark('meteor', lead, 1.86, 88, 81);
  } else if (move === 'ashfall') {
    tell(e, move, 'Ashfall · Keep moving', 1.25, 1.12);
    ashfall(team, hard);
    if (last) mark('cross', den, 2.14, 29, 81, angle(den, lead) + 0.5);
  } else if (move === 'wave') {
    const dir = a + 0.44 * sign;
    tell(
      e,
      move,
      hard ? 'Two tides · Jump them or take the mint gaps' : 'Ash tide · Jump it or take a mint gap',
      1.03,
      hard ? 2.56 : 1.85,
    );
    wave(e, dir, 1.03, hard ? 0.38 : 0.51);
    if (hard) wave(e, dir - 0.88 * sign, 2.46, last ? 0.32 : 0.38);
  } else if (move === 'plunge') {
    const aim = ahead(target, 0.58, den),
      u = angle(den, aim),
      r = min(318, distance(aim, den));
    e.targetX = den.x + cos(u) * r;
    e.targetY = den.y + sin(u) * r;
    e.originX = e.x;
    e.originY = e.y;
    tell(e, move, 'Skyfall · Clear the crater, then jump the ring', 1.57, 1.11);
    const site = { x: e.targetX, y: e.targetY };
    // His landing sends out a ring without gaps. Before the crater in the list: the last mark hits first, and once in the
    // crater is enough.
    wave(site, u, 1.57, 0);
    mark('plunge', site, 1.57, 171, 141);
    if (hard) mark('cross', site, 2.41, 37, 104, a + 0.71);
  } else if (move === 'scissor') {
    tell(e, move, 'Rift · Dodge both crosses', 1.37, 1.54);
    mark('cross', den, 1.37, 42, 102, angle(den, lead));
    mark('cross', den, 2.45, 37, 102, angle(den, lead) + PI / 4);
    if (last) mark('meteor', e, 1.25, 110, 77);
  } else {
    tell(e, move, 'Sunder · Find a lane, watch the ground', 1.6, 1.16);
    mark('wheel', den, 1.6, 33, 120, angle(den, lead));
    ashfall(team, false);
  }
}
function act(e, dt) {
  const team = fighters();
  if (!team.length) return;
  // A fighter leaving the circle cannot weaken the boss for everyone else.
  const { hp, takes } = strength(team);
  e.takes = min(e.takes, takes);
  if (hp > e.max) {
    e.hp = (e.hp / e.max) * hp;
    e.max = hp;
  }
  w.total += dt;
  if (w.total >= furyTime() && w.total - dt < furyTime()) {
    announce('FURNACE UNBOUND · LETHAL HEAT');
    if (w.mode === 'hunt')
      say([
        ['roar', 'I am the flame that ends the world! Kneel!'],
        ['weak', 'Is that your best?'],
        ['taunt', 'Is that all? Strike me again! Strike as if you mean it!'],
      ]);
  }
  e.anim += dt;
  if (w.mode === 'hydra') {
    if (e.anim >= HEART_EXPOSED && e.anim - dt < HEART_EXPOSED) fightSfx('kiln:heart');
    const phase = e.hp / e.max < 0.36 ? 3 : e.hp / e.max < 0.73 ? 2 : 1;
    if (phase > w.phase) {
      w.phase = phase;
      w.step = 0;
      announce(phase === 2 ? 'TWIN STRIKES · WATCH BOTH TELLS' : 'THREE THROATS · NO REST');
    }
    triskel(dt, team);
    return;
  }
  const target = team.reduce((p, s) => (distance(e, p) < distance(e, s.avatar) ? p : s.avatar), team[0].avatar);
  e.wind = max(0, e.wind - dt);
  e.clock -= dt;
  shower(e, dt);
  e.recoil = max(0, e.recoil - dt);
  if (e.cast === 'plunge' && e.wind > 0) {
    const t = min(1, max(0, (1 - e.wind / e.pace - 0.18) / 0.75));
    e.buried = t > 0 && t < 1;
    e.x = e.originX + (e.targetX - e.originX) * t * t * (3 - 2 * t);
    e.y = e.originY + (e.targetY - e.originY) * t * t * (3 - 2 * t);
  }
  if (e.wind > 0) return;
  e.buried = false;
  if (e.wind === 0 && !e.released) {
    e.released = true;
    e.recoil = 0.56;
    if (e.cast === 'plunge') {
      e.x = e.targetX;
      e.y = e.targetY;
    }
  }
  if (e.clock > 0) {
    if (e.cast === 'breath') {
      const fan = w.marks.find((h) => h.type === 'fan' && !h.hit);
      if (fan) {
        e.face += atan2(sin(fan.a - e.face), cos(fan.a - e.face)) * min(1, dt * 6);
        return;
      }
    }
    if (e.recoil > 0) return;
    const along = angle(e, target);
    e.face += atan2(sin(along - e.face), cos(along - e.face)) * min(1, dt * 6);
    if (distance(e, target) > 135) {
      const pace = dt * (e.slow > 0 ? 84 : w.phase === 3 ? 177 : 137);
      const x = e.x + cos(e.face) * pace,
        y = e.y + sin(e.face) * pace;
      if (distance(den, { x, y }) < 340) {
        e.x = x;
        e.y = y;
      }
    }
    return;
  }
  const next = crown(e);
  const shift = next > w.phase;
  if (shift) {
    w.phase++;
    w.count = 0;
    announce('CROWN ' + w.phase + ' · TAKE SHELTER');
    if (w.phase === 2)
      say([
        ['scratch', 'A scratch. Nothing more.'],
        ['wounded', 'You... cut me? No blade has touched me since before your fathers were born.'],
      ]);
    else
      say([
        ['pay', 'You will pay for that.'],
        ['inferno', 'Enough! I will turn this mountain into your grave!'],
      ]);
  }
  e.released = false;
  plan(e, target, team, shift);
}
function update(dt) {
  if (w.den < 0) return;
  const d = dens[w.den],
    team = party();
  if (!team.length) return reset();
  watchPlayers(dt);
  if (w.mode === 'ready' && team.some((s) => distance(d, s.avatar) < d.r - 85)) {
    if (d === den) awaken();
    else {
      w.mode = 'trial';
      w.text = 'Bell 1 / 3 · Touch the bright rune';
    }
  }
  // Nobody is left on the floor, nor in the air above its rim, nor falling from it.
  const holds = ({ avatar: p }) => onBellFloor(d, p) || p.fallT || distance(d, p) < d.r + (p.jumpT ? 174 : 1);
  if (['hunt', 'hydra', 'dead', 'fall'].includes(w.mode) && !team.some(holds)) {
    const below = w.mode !== 'hunt';
    reset();
    Object.assign(w, {
      mode: 'ready',
      below,
      den: d.index,
      text: below ? 'Enter the breach to wake Vorrakai' : 'Return to the circle to wake Vaelrath',
    });
    return;
  }
  if (w.mode === 'trial') bells(d, dt);
  if (w.mode === 'dead' && w.clock > CRACKS && w.clock - dt <= CRACKS) {
    w.text = 'The floor is breaking!';
    fightSfx('kiln:seal'); // The break and landing are already in this recording.
  }
  if (w.mode === 'dead' && (w.clock -= dt) <= 0) {
    Object.assign(w, { mode: 'fall', clock: SEAL_FALL, text: 'Hold on · The seal gives way' });
    quake(10);
  } else if (w.mode === 'fall') {
    const prev = w.clock;
    w.clock -= dt;
    if (prev > LANDING && w.clock <= LANDING) {
      quake(14);
      for (const slot of fighters())
        asPlayer(slot, () => {
          burst(player.x, player.y, '#ffc658', 24);
          player.hp = player.max;
        });
    }
    if (w.clock <= 0) {
      w.below = true;
      awaken();
    }
  } else if (w.mode === 'quench' && (w.clock -= dt) <= 0) {
    w.mode = 'clear';
    w.text = 'Use the central seal or southern stair to leave';
  }
  tick(dt);
}
// A guest ages the marks itself, and lets the great scenes run on between two snapshots.
function guestTick(dt) {
  if (['dead', 'fall', 'quench'].includes(w.mode)) w.clock = max(0, w.clock - dt);
  tick(dt);
}
export const wyrmFight = {
  id: 'wyrm',
  state: w,
  busy: () => w.mode !== 'idle',
  loud: () => engaged() || w.mode === 'trial',
  joins: inside,
  fallen,
  owns,
  reset,
  update,
  updateMob: act,
  kill,
  hint,
  start,
  exit,
  syncSkip: ['marks'],
  hazards: () => [['Wyr', w.marks]],
  guestTick,
  suspended: () => w.mode === 'fall' && current() === den && onBellFloor(den, player),
  cage: () => (engaged() && current() === den ? den : null),
  bar() {
    if (current() !== den || !['hunt', 'hydra'].includes(w.mode)) return null;
    const e = active();
    if (!e || warming(e)) return null;
    return {
      title:
        (w.below ? hydraName : name).toUpperCase() +
        ' · ' +
        ['', 'I', 'II', 'III'][w.phase] +
        (e.takes < 1 ? ' · ARMOUR ' + Math.round(100 * (1 - e.takes)) + '%' : ''),
      status:
        (onBellFloor(den, player) ? w.text : 'Cross the red ring to join') +
        '   ·   ' +
        count(e.hp) +
        ' HP   ·   ' +
        (w.total < furyTime() ? Math.ceil(furyTime() - w.total) + 's' : 'FURY'),
      share: e.hp / e.max,
      angry: w.phase >= 2,
    };
  },
  names: () => dens.map((d) => [d.gate.x, d.gate.y, d.name.toUpperCase(), d.colour]),
  marks() {
    const d = current();
    if (d)
      return [
        [d.start.x, d.start.y, '#fbf1bf', 4],
        [d.x, d.y, d.colour, 6],
      ];
    return dens.map((d) => [d.gate.x, d.gate.y, d.colour, 5, '▲']);
  },
  journal: () => ({
    title: 'The three bell caves',
    text:
      'Look for the blue gates and violet crown near the Drowned Hollow, Pale Exile and Crimson-Frost Abyss waystones. Two optional bell trials teach you to evade rifts and tides. In the Kiln of Kings, kill Vaelrath within ' +
      FURY.vaelrath +
      ' seconds or face lethal heat. Jump the ash tides or follow their mint gaps. When he lands, jump the ring that rolls out of the crater. Stand in a mint ward for White Heat. Vaelrath drops the Wyrmheart Mantle. The floor breaks into the lake below. Hit Vorrakai’s heart, leave the bites, step off the stripes and find the open centre of the ring. A broken gold ring erupts after every strike. A wipe here lets you resume at the wyrm until your first clear.',
  }),
};
