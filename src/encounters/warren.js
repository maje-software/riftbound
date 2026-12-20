// The Lantern Warren under Briarfall: three small bosses with big tricks. Tallow the candle imp hops and sets fires, the twin
import { sideHint, sideAction, strength } from './annexes.js';
// moths Lumen and Dusksilk pair a cone with a ring (kill one and the other hurries), and the Brass Kestrel dives, sends out a
// ring of gears with one gap, and at half health sweeps a turning beam.
import { shape, clearShapes } from '../combat/shapes.js';
import { BOSS_DAMAGE, pocketAt } from '../core/constants.js';
import { gameSfx, toast, uiChanged, burst } from '../core/events.js';
import { asPlayer, player, slots, state } from '../core/state.js';
import { nearestAlive } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { enemies } from '../world/map.js';
import { warrenGate, halls, burrowStairs, warren } from '../world/warren.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { dungeonTeleport } from './dungeon.js';
import { ahead, watchPlayers } from './predict.js';
import { addRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { gainXp, progress } from '../player/progress.js';
import { dismount } from '../player/mounts.js';
import { didDeed } from '../quests/journey.js';

export { warren };
const inside = (p) => pocketAt(p.x, p.y) === 'warren';
const party = () => slots.filter((s) => inside(s.avatar) && !s.sim.dead);
const near = (o, d, p = player) => Math.hypot(p.x - o.x, p.y - o.y) < d;
const unit = (e) => e.kind === 'lanternling';
const alive = () => enemies.filter((e) => unit(e) && e.hp > 0);
const each = (fn) => {
  for (const s of party()) asPlayer(s, fn);
};
// Who fights in each hall: [name, size, base health, speed].
const ROSTER = [
  [['Tallow Wickthief', 25, 520, 150]],
  [
    ['Lumen', 24, 300, 120],
    ['Dusksilk', 24, 300, 120],
  ],
  [['The Brass Kestrel', 33, 1500, 135]],
];
const reset = () => {
  Object.assign(warren, { recovered: 0, tiled: null, mode: 'idle', stage: 0 });
  clearShapes((s) => s.warren);
  for (let j = enemies.length - 1; j >= 0; j--) if (unit(enemies[j])) enemies.splice(j, 1);
};
function interact() {
  if (!inside(player)) {
    if (!near(warrenGate, 100)) return;
    if (encounterActive('warren')) return fightBusyToast();
    if (warren.mode === 'cleared') return toast('WAIT FOR THE PARTY TO LEAVE');
    if (warren.mode === 'idle') {
      reset();
      warren.run++;
      warren.mode = 'ready';
    }
    if (player.mount || player.mounting > 0) dismount();
    player.alt = 0;
    dungeonTeleport(burrowStairs.x, burrowStairs.y);
    toast('HEAD EAST · RESCUE MOTHS IN THE SIDE TUNNELS');
  } else if (sideAction('warren', warren, each)) return;
  else if (near(burrowStairs, 92) || (warren.mode === 'cleared' && near(halls[2], 225))) {
    dungeonTeleport(warrenGate.x, warrenGate.y + 50);
    if (!party().length) reset();
  }
}
function awaken(group) {
  const i = warren.stage,
    h = halls[i];
  const lv = Math.min(50, Math.round(group.reduce((a, s) => a + s.avatar.level, 0) / group.length));
  warren.level = lv;
  warren.scale = 1 + 0.64 * (group.length - 1);
  warren.mode = 'battle';
  ROSTER[i].forEach(([name, r, base, speed], k) => {
    const hp = Math.round(base * (1 + (lv - 1) * 0.108) * warren.scale);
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
  each(() => {
    toast(ROSTER[i].map((o) => o[0].toUpperCase()).join(' · '));
    gameSfx('horn');
  });
}
// How hard a blow hits at this level.
const hurt = (base) => base * (1 + 0.057 * (warren.level - 1)) * BOSS_DAMAGE;
const mark = (o) => shape({ warren: true, ...o });
function act(e, dt) {
  if (!party().length) return;
  const p = nearestAlive(e).avatar,
    hall = halls[e.role],
    dx = p.x - e.x,
    dy = p.y - e.y,
    d = Math.hypot(dx, dy) || 1;
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.wind = Math.max(0, (e.wind || 0) - dt);
  if (e.stun > 0) {
    e.stun -= dt;
    return;
  }
  // A hop or a dive in flight: glide to where the warning was.
  if (e.hop) {
    e.hop.t -= dt;
    const k = Math.min(1, dt / Math.max(dt, e.hop.t + 0.12));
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
  // Stay inside the hall.
  const hd = Math.hypot(e.x - hall.x, e.y - hall.y);
  if (hd > hall.r - e.r - 10) {
    e.x = hall.x + ((e.x - hall.x) * (hall.r - e.r - 10)) / hd;
    e.y = hall.y + ((e.y - hall.y) * (hall.r - e.r - 10)) / hd;
  }
  const lonely = alive().length === 1 && ROSTER[e.role].length > 1; // a twin whose partner fell
  if ((e.attackIn -= dt * (lonely ? 1.6 : 1)) > 0) return;
  e.casts++;
  const half = e.hp < e.max * 0.5,
    at = ahead(p, 0.9, hall);
  if (e.role === 0) {
    if (e.casts % 3) {
      // Hop: a ring where it will land, then a fire on the spot.
      mark({ kind: 'circle', x: at.x, y: at.y, r: 78, delay: 0.95, damage: hurt(16), color: '#ffb347', label: 'TALLOW LANDS' });
      e.hop = { x: at.x, y: at.y, t: 0.95, fire: true };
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
    // Remember which cast was made even if the other moth dies while the warnings are up.
    e.doubleCast = lonely;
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
      e.hop = { x: e.x + Math.cos(a) * (len - 30), y: e.y + Math.sin(a) * (len - 30), t: 1.05 };
      e.attackIn = half ? 1.7 : 2.3;
    } else if (turn === 2) {
      // A ring of gears runs outwards; one gap to stand in.
      const gap = simRng() * 6.283;
      const wave = {
        x: e.x, y: e.y, speed: 300, width: 34, until: hall.r * 1.9,
        gaps: strength('warren', warren) === 3 ? [gap, gap + Math.PI] : [gap],
        gap: 0.32 + strength('warren', warren) * 0.065, delay: 0.9,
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
}
function update(dt) {
  if (warren.mode === 'idle') return;
  if (!slots.some((s) => inside(s.avatar))) return reset();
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
  each(() => {
    gainXp(last ? 28 : 8);
    grantCurrency('coin', last ? 16 : 5);
    if (!last) {
      toast('THE TUNNEL OPENS · CONTINUE EAST');
      gameSfx('heal');
      return;
    }
    const p = progress();
    didDeed('warren');
    if (!p.bosses.includes('warren')) {
      p.bosses.push('warren');
      const it = addRelic(
        { equipSlot: 'offhand', name: 'Kestrel’s Orrery', icon: '◆', stats: { vitality: 14, attack: 9, haste: 4 } },
        'Rare',
      );
      it.name = 'Kestrel’s Orrery';
      it.lore = 'A brass bird’s clockwork heart. It still ticks when danger is near.';
      toast('RARE · KESTREL’S ORRERY');
    } else {
      grantCurrency('frostCrystal', 3);
      toast('WARREN CLEARED · 12 GOLD');
    }
    gameSfx('victory');
    uiChanged('bag');
    uiChanged('frontRefresh');
  });
}
export const warrenFight = {
  id: 'warren',
  busy: () => warren.mode !== 'idle',
  state: warren,
  reset,
  update,
  owns: unit,
  updateMob: act,
  kill,
  hint() {
    if (!inside(player)) return near(warrenGate, 100) ? 'E · ENTER THE LANTERN WARREN · SCALES WITH PARTY' : '';
    if (sideHint('warren', warren)) return sideHint('warren', warren);
    return near(burrowStairs, 92) || (warren.mode === 'cleared' && near(halls[2], 225)) ? 'E · CLIMB BACK TO BRIARFALL' : '';
  },
  start: interact,
  bar() {
    if (!inside(player) || warren.mode !== 'battle') return null;
    const list = alive();
    if (!list.length) return null;
    const hp = list.reduce((sum, o) => sum + o.hp, 0),
      max = list[0].max * ROSTER[warren.stage].length;
    return {
      title: ROSTER[warren.stage].map((o) => o[0].toUpperCase()).join(' & '),
      status: 'HALL ' + (warren.stage + 1) + ' / 3 · ' + Math.ceil(hp) + ' HP',
      share: hp / max,
      angry: '#ffb347',
    };
  },
  marks: () =>
    inside(player)
      ? [[burrowStairs.x, burrowStairs.y, '#ffd966', 5], ...halls.map((o) => [o.x, o.y, '#ffbf5e', 4])]
      : [[warrenGate.x, warrenGate.y, '#ffbf5e', 5]],
  names: () => [[warrenGate.x, warrenGate.y - 260, 'LANTERN WARREN', '#ffcf7a']],
  journal: () => ({
    title: 'The Lantern Warren',
    text: 'A burrow in Briarfall. Three halls, three small bosses: Tallow lands where the ring is, the moths pair a cone with a ring (stand close to Dusksilk), and the Brass Kestrel’s gear ring has one gap.',
  }),
};
