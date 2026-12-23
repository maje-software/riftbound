// The Cinderclock Works. The shearer marks lanes. The owl winds a cross and casts four barrages.
import { sideHint, sideAction, strength } from './annexes.js';
import { canReach } from '../combat/altitude.js';
import { asPlayer, slots, player, state } from '../core/state.js';
import { forEachHittable, asNearest } from '../core/party.js';
import { ahead, watchPlayers } from './predict.js';
import { works as w, hatch, lift, floors, switches } from '../world/works.js';
import { pocketAt } from '../core/constants.js';
import { gameSfx, burst, toast, uiChanged } from '../core/events.js';
import { enemies } from '../world/map.js';
import { dungeonTeleport } from './dungeon.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { dismount } from '../player/mounts.js';
import { gainXp, progress } from '../player/progress.js';
import { dropRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { didDeed } from '../quests/journey.js';
import { spawnHazard } from '../combat/hazards.js';
const inside = (p = player) => pocketAt(p.x, p.y) === 'mine';
const party = () => slots.filter((s) => inside(s.avatar) && !s.sim.dead);
const each = (fn) => {
  for (const s of party()) asPlayer(s, fn);
};
const dist = (o) => Math.hypot(o.x - player.x, o.y - player.y);
const names = ['Flint, the Brass Fox', 'Orla, Keeper of Hours'];
const HEART = { equipSlot: 'offhand', icon: '◈', name: 'Heart of the Works', stats: { crit: 6, haste: 9, defense: 4 } };
const owns = (e) => e.kind === 'clockmaker';
const active = () => enemies.find((e) => owns(e) && e.hp > 0);
function reset() {
  Object.assign(w, { recovered: 0, tiled: null, mode: 'idle', power: 0, text: '' });
  w.hazards.length = 0;
  for (let j = enemies.length - 1; j >= 0; j--) if (owns(enemies[j])) enemies.splice(j, 1);
}
function lever() {
  return switches.findIndex((s, i) => dist(s) < 82 && !(w.power & (1 << i)));
}
function hint() {
  if (!inside()) return dist(hatch) < 105 ? 'E · CINDERCLOCK WORKS · OPEN AT ANY LEVEL' : '';
  if (dist(lift) < 78 || (w.mode === 'cleared' && dist(floors[1]) < 124)) return 'E · LEAVE THE WORKS';
  const side = sideHint('mine', w);
  if (side) return side;
  return w.mode === 'levers' && lever() >= 0 ? 'E · POWER THE BRIDGE' : '';
}
function start() {
  if (!inside()) {
    if (dist(hatch) >= 105) return;
    if (w.mode === 'cleared') return toast('WAIT FOR THE PARTY TO LEAVE');
    if (encounterActive('mine')) return fightBusyToast();
    if (w.mode === 'idle') {
      reset();
      w.mode = 'first';
    }
    dismount();
    player.alt = 0;
    dungeonTeleport(lift.x, lift.y);
    toast('CINDERCLOCK WORKS · APPROACH THE BRASS DIAL');
    return;
  }
  if (dist(lift) < 78 || (w.mode === 'cleared' && dist(floors[1]) < 124)) {
    dungeonTeleport(hatch.x, hatch.y);
    if (!slots.some((s) => inside(s.avatar))) reset();
    return;
  }
  if (sideAction('mine', w, each)) return;
  const i = lever();
  if (w.mode === 'levers' && i >= 0) {
    w.power |= 1 << i;
    gameSfx('impact');
    burst(switches[i].x, switches[i].y, '#f5b957', 20);
    if (w.power === 3) {
      w.mode = 'second';
      toast('BRIDGE POWERED · CROSS EAST');
    } else toast('1 / 2 · PULL THE OTHER LEVER');
  }
}
function begin(n) {
  const group = party();
  w.level = group.reduce((sum, s) => sum + s.avatar.level, 0) / group.length;
  const f = floors[n],
    hp = Math.round((n ? 1220 : 730) * (1 + Math.min(74, w.level - 1) * 0.122) * (1 + 0.65 * (group.length - 1)));
  w.mode = 'battle';
  if (n) w.tiled = { at: state.time, speed: 230, phase: 1 };
  w.text = n ? 'Watch the hands' : 'Watch the claws';
  enemies.push({
    x: f.x + 85,
    y: f.y,
    hp,
    max: hp,
    r: n ? 38 : 32,
    kind: 'clockmaker',
    index: n,
    face: Math.PI,
    ai: { state: 'combat' },
    dungeonBoss: true,
    clock: 1.3,
    cast: 0,
    wind: 0,
    slow: 0,
    hit: 0,
    anim: 0,
  });
  gameSfx('horn');
}
function mark(x, y, delay, size, power, angle = null) {
  w.hazards.push(
    spawnHazard({
      x,
      y,
      angle,
      r: size,
      age: 0,
      wait: delay,
      damage: power * (1 + 0.069 * Math.min(74, w.level - 1)),
      hit: false,
    }),
  );
}
function act(e, dt) {
  if (!inside()) return;
  e.clock -= dt;
  e.wind = Math.max(0, e.wind - dt);
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  const center = floors[e.index],
    d = dist(e),
    hard = e.hp < e.max * 0.45;
  if (e.wind > 0) return;
  e.face = Math.atan2(player.y - e.y, player.x - e.x);
  if (e.clock > 0) {
    const a = e.face + Math.sin(state.time * 2) * 0.62,
      speed = dt * (e.slow ? 61 : e.index ? 130 : 163),
      dir = d > (e.index ? 218 : 95) ? 1 : -0.66;
    const x = e.x + Math.cos(a) * speed * dir,
      y = e.y + Math.sin(a) * speed * dir;
    if (Math.hypot(x - center.x, y - center.y) < center.r - 52) {
      e.x = x;
      e.y = y;
      e.anim += speed * 0.08;
    }
    return;
  }
  const n = e.cast++ % 3,
    { x, y } = ahead(player, 0.39, center),
    a = Math.atan2(y - e.y, x - e.x);
  e.face = a;
  e.clock = hard ? 2.3 : 2.85;
  e.wind = 1.07;
  gameSfx('warning');
  if (!e.index) {
    if (n === 0) {
      w.text = 'Shears · sidestep the line';
      mark(e.x, e.y, 0.89, 47, 22, a);
      if (hard) mark(e.x, e.y, 1.55, 40, 22, a + 1.57);
    }
    if (n === 1) {
      w.text = 'Embers · leave the circles';
      for (let k = -2; k <= 2; k++) mark(x + k * 123, y + Math.sin(k) * 65, 1 + Math.abs(k) * 0.14, 76, 19);
    }
    if (n === 2) {
      w.text = 'Overheat · back away';
      mark(e.x, e.y, 1.25, 192, 28);
      e.wind = 1.32;
    }
  } else {
    if (n === 0) {
      w.text = 'Clock hands · move between the lines';
      for (let j = 0; j < 4; j++)
        mark(e.x, e.y, 1.15 + Math.floor(j / 2) * 1.07, 34, 25, a + (j * Math.PI) / 2 + (j >= 2 ? 0.785 : 0));
      e.clock = 2.93;
      e.wind = 2.25;
    }
    if (n === 1) {
      w.text = 'Four chimes · follow the gaps';
      for (let k = 0; k < 4; k++)
        mark(x + Math.cos(a + k * 1.57) * 74, y + Math.sin(a + k * 1.57) * 74, 0.91 + k * 0.29, 101, 20);
    }
    if (n === 2) {
      w.text = 'Molten floor · stand in the blue circle';
      const f = floors[1],
        ang = Math.atan2(y - f.y, x - f.x) + 0.48;
      const h = { x: f.x + Math.cos(ang) * 200, y: f.y + Math.sin(ang) * 200 };
      mark(h.x, h.y, 2.2, (hard ? 85 : 105) + 22 * strength('mine', w), 35);
      w.hazards.at(-1).safe = true;
      e.wind = 2.24;
      e.clock = 3.3;
    }
  }
}
function tick(dt) {
  for (let j = w.hazards.length - 1; j >= 0; j--) {
    const h = w.hazards[j];
    h.age += dt;
    if (h.age >= h.wait && !h.hit) {
      h.hit = true;
      gameSfx(h.safe ? 'deepFreeze' : 'gearPress');
      forEachHittable(() => {
        const d =
          h.angle === null ? dist(h) : Math.abs((player.x - h.x) * Math.sin(h.angle) - (player.y - h.y) * Math.cos(h.angle));
        if (
          inside() &&
          player.inv <= 0 &&
          (h.angle === null || Math.abs((player.x - h.x) * Math.cos(h.angle) + (player.y - h.y) * Math.sin(h.angle)) < 960) &&
          // The molten floor is the second one: whoever is still at the lift or in a side tunnel does not stand on it.
          (h.safe ? d > h.r && dist(floors[1]) < floors[1].r : d < h.r + 6 && canReach(h, player, 'area'))
        )
          hurtPlayer(h.damage, 0.5, 6, 'CLOCKWORK');
      });
    }
    if (h.age > h.wait + 0.31) w.hazards.splice(j, 1);
  }
}
function update(dt) {
  if (!slots.some((s) => inside(s.avatar))) {
    if (w.mode !== 'idle') reset();
    return;
  }
  watchPlayers(dt);
  each(() => {
    if (w.mode === 'first' && dist(floors[0]) < 256) begin(0);
    if (w.mode === 'second' && dist(floors[1]) < 303) begin(1);
  });
  tick(dt);
}
function kill(e) {
  w.hazards.length = 0;
  gameSfx('victory');
  burst(e.x, e.y, '#f2b05b', 39);
  each(() => {
    gainXp(e.index ? 26 : 14);
    grantCurrency('coin', e.index ? 12 : 6);
  });
  if (!e.index) {
    w.mode = 'levers';
    each(() => toast('POWER THE NORTH AND SOUTH DYNAMOS · E'));
    return;
  }
  w.mode = 'cleared';
  each(() => {
    didDeed('mine');
    if (!progress().bosses.includes('mine')) {
      progress().bosses.push('mine');
      const item = dropRelic(e, HEART, 'Rare');
      item.name = HEART.name; // without the word for its rarity
      item.lore = 'Its second hand still points to the fire.';
      toast('RARE · HEART OF THE WORKS');
    } else {
      grantCurrency('frostCrystal', 3);
      toast('CLEARED · 12 GOLD');
    }
    uiChanged('bag');
    uiChanged('frontRefresh');
  });
}
export const worksFight = {
  id: 'mine',
  state: w,
  busy: () => w.mode !== 'idle',
  owns,
  reset,
  update,
  updateMob: asNearest(act),
  kill,
  hint,
  start,
  syncSkip: ['hazards'],
  hazards: () => [['Ck', w.hazards]],
  guestTick: tick,
  bar() {
    const e = active();
    return inside() && e
      ? {
          title: names[e.index].toUpperCase(),
          status: w.text + ' · ' + Math.ceil(e.hp) + ' HP',
          share: e.hp / e.max,
          angry: e.hp / e.max < 0.45,
        }
      : null;
  },
  marks: () =>
    inside()
      ? [[lift.x, lift.y, '#ffeabb', 5], ...floors.map((f) => [f.x, f.y, '#5dd3ed', 5])]
      : [[hatch.x, hatch.y, '#ffbb6d', 6]],
  names: () => [[hatch.x,hatch.y, 'CINDERCLOCK WORKS', '#ffce7b']],
  journal: () => ({
    title: 'Cinderclock Works',
    text: 'Find the brass gate on the north side of Briarfall. Drive off Flint, power the north and south dynamos and face Orla across the bridge. The first clear awards Heart of the Works.',
  }),
};
