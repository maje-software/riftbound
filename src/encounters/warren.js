// The Lantern Warren under Briarfall: three small bosses with big tricks. Tallow the candle imp hops and sets fires, the twin
// moths Lumen and Dusksilk pair a cone with a ring (kill one and the other hurries), and the Brass Kestrel dives, sends out a
// ring of gears with one gap, and at half health sweeps a turning beam.
import { firstClear } from './firstJourney.js';
import { sideHint, sideAction, strength } from './annexes.js';
import { clearShapes, shape, shapes } from '../combat/shapes.js';
import { BOSS_DAMAGE } from '../core/constants.js';
import { announce, burst, fightSfx, toast, uiChanged } from '../core/events.js';
import { state } from '../core/state.js';
import { forEachInside, inRoom, nearestAlive } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { enemies } from '../world/map.js';
import { warrenGate, halls, burrowStairs, warren } from '../world/warren.js';
import { ahead, watchPlayers } from './predict.js';
import { dungeonOf, near, setBeats } from './rooms.js';
import { awardTreasure, bossFell, dropRelic, fitKeepsake } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { killXp } from '../player/progress.js';

export { warren };
const ORRERY = {
  equipSlot: 'offhand',
  name: 'Kestrel’s Orrery',
  icon: '◆',
  stats: { vitality: 14, attack: 9, haste: 4 },
  lore: 'A brass bird’s clockwork heart. It still ticks when danger is near.',
};
const band = {
  equipSlot: 'ring',
  icon: '◌',
  stats: { vitality: 5, crit: 3, haste: 3 },
  lore: 'The smallest gear fits your finger. It turns a single tooth when danger is near.',
};
export const warrenRelic = () => fitKeepsake(ORRERY, band);
const unit = (e) => e.kind === 'lanternling';
const alive = () => enemies.filter((e) => unit(e) && e.hp > 0);
// Who fights in each hall: [name, size, base health, speed].
const ROSTER = [
  [['Tallow Wickthief', 25, 520, 150]],
  [
    ['Lumen', 24, 300, 120],
    ['Dusksilk', 24, 300, 120],
  ],
  [['The Brass Kestrel', 33, 1500, 135]],
];
function reset() {
  Object.assign(warren, { recovered: 0, tiled: null, mode: 'idle', stage: 0 });
  clearShapes((s) => s.warren);
  for (let j = enemies.length - 1; j >= 0; j--) if (unit(enemies[j])) enemies.splice(j, 1);
}
const { inside, party, each, empty, enter, leave, measure, bar } = dungeonOf('warren', warren, reset);
const goOut = () => leave(warrenGate.x, warrenGate.y + 50);
const atExit = () => near(burrowStairs, 92) || (warren.mode === 'cleared' && near(halls[2], 225));
function interact() {
  if (!inside()) {
    if (near(warrenGate, 100)) enter(burrowStairs, 'ready', 'HEAD EAST · RESCUE MOTHS IN THE SIDE TUNNELS');
  } else if (!sideAction('warren', warren, each) && atExit()) goOut();
}
function awaken(group) {
  const i = warren.stage,
    h = halls[i];
  measure(group, 50);
  warren.mode = 'battle';
  ROSTER[i].forEach(([name, r, base, speed], k) => {
    const hp = Math.round(base * (1 + (warren.level - 1) * 0.108) * warren.scale);
    enemies.push({
      kind: 'lanternling',
      name,
      role: i,
      twin: k,
      boss: true,
      x: h.x + 120,
      y: h.y + (ROSTER[i].length > 1 ? (k ? 140 : -140) : 0),
      r,
      speed,
      max: hp,
      hp,
      ai: { state: 'combat' },
      hit: 0,
      slow: 0,
      stun: 0,
      attackIn: 1.6 + k * 0.8,
      casts: 0,
      face: Math.PI,
      seed: simRng() * 6.28,
      hop: null,
    });
  });
  announce(ROSTER[i].map((o) => o[0].toUpperCase()).join(' · '));
  fightSfx('horn');
}
// How hard a blow hits at this level.
const hurt = (base) => base * (1 + 0.057 * (warren.level - 1)) * BOSS_DAMAGE;
const mark = (o) => shape({ warren: true, warns: true, school: 'lantern', ...o });
// The place itself, or the nearest one that leaves the whole creature inside its hall.
function within(hall, e, x, y) {
  const most = hall.r - e.r - 10,
    d = Math.hypot(x - hall.x, y - hall.y);
  return d > most ? { x: hall.x + ((x - hall.x) * most) / d, y: hall.y + ((y - hall.y) * most) / d } : { x, y };
}
function act(e, dt) {
  if (!party().length) return;
  const p = nearestAlive(e).avatar,
    hall = halls[e.role],
    dx = p.x - e.x,
    dy = p.y - e.y,
    d = Math.hypot(dx, dy) || 1;
  e.wind = Math.max(0, (e.wind || 0) - dt);
  // A hop or a dive in flight: glide to where the warning was, there when the time is up.
  if (e.hop) {
    const k = Math.min(1, dt / e.hop.t);
    e.hop.t -= dt;
    e.x += (e.hop.x - e.x) * k;
    e.y += (e.hop.y - e.y) * k;
    if (e.hop.t <= 0) {
      if (e.hop.fire)
        mark({
          kind: 'pool',
          x: e.x,
          y: e.y,
          r: 58,
          lasts: 4.5,
          delay: 0.05,
          damage: hurt(3),
          color: '#ff9a3a',
          label: 'WICKFIRE',
        });
      e.hop = null;
    }
    return;
  }
  e.face = Math.atan2(dy, dx);
  const keep = [90, 210, 150][e.role];
  if (!e.wind && d > keep) {
    const step = e.speed * dt * (e.slow > 0 ? 0.55 : 1);
    e.x += (dx / d) * step;
    e.y += (dy / d) * step;
  }
  Object.assign(e, within(hall, e, e.x, e.y));
  const lonely = alive().length === 1 && ROSTER[e.role].length > 1; // a twin whose partner fell
  if ((e.attackIn -= dt * (lonely ? 1.6 : 1)) > 0) return;
  e.casts++;
  const before = shapes.length,
    half = e.hp < e.max * 0.5,
    at = ahead(p, 0.9, hall);
  if (e.role === 0) {
    if (e.casts % 3) {
      // Hop: a ring where it will land, then a fire on the spot.
      const spot = within(hall, e, at.x, at.y);
      mark({ kind: 'circle', ...spot, r: 78, delay: 0.95, damage: hurt(16), color: '#ffb347', label: 'TALLOW LANDS' });
      e.hop = { ...spot, t: 0.95, fire: true };
      e.attackIn = half ? 1.5 : 2.1;
    } else {
      // A fan of sparks.
      for (let k = -2; k <= 2; k++)
        mark({
          kind: 'line',
          x: e.x,
          y: e.y,
          a: e.face + k * 0.32,
          len: 460,
          half: 15,
          delay: 0.85,
          damage: hurt(13),
          color: '#ffd36a',
        });
      e.wind = 0.9;
      e.attackIn = 2.2;
    }
  } else if (e.role === 1) {
    if (e.twin === 0) {
      // Lumen: a cone of light at you, and when alone, a second one behind.
      mark({
        kind: 'cone',
        x: e.x,
        y: e.y,
        a: e.face,
        w: 0.42,
        r: 340,
        delay: 1.0,
        damage: hurt(18),
        color: '#fff2a8',
        label: 'LUMEN’S GLARE',
      });
      if (lonely)
        mark({
          kind: 'cone',
          x: e.x,
          y: e.y,
          a: e.face + Math.PI,
          w: 0.42,
          r: 340,
          delay: 1.3,
          damage: hurt(18),
          color: '#fff2a8',
        });
    } else {
      // Dusksilk: a ring of dark around itself; only right next to it is safe.
      mark({
        kind: 'donut',
        x: e.x,
        y: e.y,
        r0: 95,
        r: 300,
        delay: 1.25,
        damage: hurt(18),
        color: '#a77bff',
        label: 'DUSKSILK’S HUSH',
      });
      if (lonely) mark({ kind: 'circle', x: at.x, y: at.y, r: 80, delay: 1.0, damage: hurt(14), color: '#a77bff' });
    }
    e.wind = 1;
    e.attackIn = 2.6;
  } else {
    const turn = e.casts % 3;
    if (turn === 1) {
      // Dive: a lane to where you will be, then it flies down it.
      const a = Math.atan2(at.y - e.y, at.x - e.x),
        len = Math.min(hall.r * 1.6, Math.hypot(at.x - e.x, at.y - e.y) + 140);
      mark({
        kind: 'line',
        x: e.x,
        y: e.y,
        a,
        len,
        half: 34,
        delay: 0.85,
        damage: hurt(24),
        color: '#ffcf6b',
        label: 'THE KESTREL DIVES',
      });
      e.hop = { ...within(hall, e, e.x + Math.cos(a) * (len - 30), e.y + Math.sin(a) * (len - 30)), t: 1.05 };
      e.attackIn = half ? 1.7 : 2.3;
    } else if (turn === 2) {
      // A ring of gears runs outwards; one gap to stand in.
      const gap = simRng() * 6.283;
      const wave = {
        x: e.x,
        y: e.y,
        speed: 300,
        width: 34,
        until: hall.r * 1.9,
        gaps: strength('warren', warren) === 3 ? [gap, gap + Math.PI] : [gap],
        gap: 0.32 + strength('warren', warren) * 0.065,
        delay: 0.9,
      };
      warren.tiled = { ...wave, at: state.time + wave.delay, phase: (warren.tiled?.phase || 0) + 1 };
      mark({
        kind: 'wave',
        ...wave,
        damage: hurt(22),
        color: '#e0b25a',
        label: 'GEARSTORM',
      });
      e.wind = 1.2;
      e.attackIn = 3.2;
    } else if (half) {
      // Clockwork beam: two blades turning round it.
      const spin = simRng() < 0.5 ? -0.9 : 0.9;
      for (const off of [0, Math.PI])
        mark({
          kind: 'beam',
          x: e.x,
          y: e.y,
          a: e.face + off,
          spin,
          len: hall.r * 1.5,
          half: 20,
          lasts: 3.2,
          delay: 1.1,
          damage: hurt(9),
          color: '#ffe08a',
          label: 'CLOCKWORK',
        });
      e.wind = 4.3;
      e.attackIn = 4.6;
    } else {
      for (const s of party())
        mark({
          kind: 'circle',
          x: s.avatar.x,
          y: s.avatar.y,
          r: 70,
          delay: 1.0,
          damage: hurt(18),
          color: '#ffcf6b',
          label: 'FALLING COGS',
        });
      e.attackIn = 2.2;
    }
  }
  const fresh = shapes.slice(before);
  if (e.hop) setBeats(e, fresh, { flight: e.hop.t, dive: e.role === 2 });
  else if (e.wind) setBeats(e, fresh, { lock: e.wind, beam: fresh.some((s) => s.kind === 'beam') });
  else setBeats(e, fresh, { delay: e.attackIn });
}
function update(dt) {
  if (warren.mode === 'idle') return;
  if (empty()) return reset();
  watchPlayers(dt);
  const group = party();
  if (warren.mode === 'ready' && group.some((s) => near(halls[warren.stage], 300, s.avatar))) awaken(group);
}
function kill(e) {
  burst(e.x, e.y, '#ffd37a', 18);
  if (alive().length) return;
  clearShapes((s) => s.warren);
  const last = warren.stage === 2;
  warren.stage++;
  warren.mode = last ? 'cleared' : 'ready';
  fightSfx(last ? 'victory' : 'heal');
  if (!last) announce('THE TUNNEL OPENS · CONTINUE EAST');
  forEachInside('warren', () => {
    killXp(e, last ? 28 : 8);
    const gold = grantCurrency('coin', last ? 16 : 5);
    if (!last) return awardTreasure(e.role === 0 ? 'tallow' : 'twinMoths', e);
    if (bossFell('warren')) {
      firstClear('warren');
      dropRelic(e, warrenRelic(), 'Rare');
      toast('RARE · KESTREL’S ORRERY');
    } else {
      toast(`WARREN CLEARED · ${gold + grantCurrency('frostCrystal', 3)} GOLD`);
      awardTreasure('warren', e);
    }
    uiChanged('bag');
    uiChanged('frontRefresh');
  });
}
export const warrenFight = {
  id: 'warren',
  busy: () => warren.mode !== 'idle',
  joins: inRoom('warren'),
  loud: () => warren.mode === 'battle',
  state: warren,
  reset,
  update,
  owns: unit,
  updateMob: act,
  kill,
  hint() {
    if (!inside()) return near(warrenGate, 100) ? 'E · ENTER THE LANTERN WARREN · SCALES WITH PARTY' : '';
    return sideHint('warren', warren) || (atExit() ? 'E · CLIMB BACK TO BRIARFALL' : '');
  },
  start: interact,
  exit: () => inside() && { ...burrowStairs, leave: goOut },
  bar() {
    const list = inside() && warren.mode === 'battle' ? alive() : [],
      crew = ROSTER[warren.stage];
    if (!list.length) return null;
    const title = crew.map((o) => o[0].toUpperCase()).join(' & ');
    return { ...bar(title, `HALL ${warren.stage + 1} / 3`, list, crew.length), angry: '#ffb347' };
  },
  marks: () =>
    inside()
      ? [[burrowStairs.x, burrowStairs.y, '#ffd966', 5], ...halls.map((o) => [o.x, o.y, '#ffbf5e', 4])]
      : [[warrenGate.x, warrenGate.y, '#ffbf5e', 5]],
  names: () => [[warrenGate.x, warrenGate.y, 'LANTERN WARREN', '#ffcf7a']],
  journal: () => ({
    title: 'The Lantern Warren',
    text: 'A burrow in Briarfall. Three halls, three small bosses: Tallow lands where the ring is, the moths pair a cone with a ring (stand close to Dusksilk), and the Brass Kestrel’s gear ring has one gap.',
  }),
};
