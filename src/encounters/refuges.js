// Two small expeditions. The party may solve a room together and fight its keeper once the north dais wakes.
import { pocketAt } from '../core/constants.js';
import { clamp, count } from '../core/math.js';
import { slots, player } from '../core/state.js';
import { forEachHittable, forEachInside, roomOf } from '../core/party.js';
import { announce, burst, fightSfx, gameSfx, toast, uiChanged } from '../core/events.js';
import { canReach } from '../combat/altitude.js';
import { advanceMark, spawnHazard } from '../combat/hazards.js';
import { addWall, collides } from '../world/collision.js';
import { wayhouses, wayhouseList } from '../world/wayhouses.js';
import { camps } from '../world/homelands.js';
import { enemies } from '../world/map.js';
import { airborne } from '../player/flight.js';
import { hurtPlayer } from '../player/damage.js';
import { killXp } from '../player/progress.js';
import { awardTreasure, bossFell, dropPattern } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { teleportTo } from '../player/teleport.js';
import { ahead, watchPlayers } from './predict.js';
import { encounterActive, fightBusyToast } from './rules.js';

const gap = (a, b = player) => Math.hypot(a.x - b.x, a.y - b.y);
const realm = (a = player) => pocketAt(a.x, a.y);
const owns = (e) => e.kind === 'waykeeper';
const active = () => enemies.find((e) => owns(e) && e.hp > 0);
const empty = () => ({ id: '', stage: 'idle', lit: 0, order: '', power: 1 });
export const excursion = empty(),
  runMarks = [];
const visitors = () => slots.filter((s) => !s.sim.dead && excursion.id && realm(s.avatar) === excursion.id);
const fighters = (site) => visitors().filter((s) => gap(site.arena, s.avatar) <= site.arena.r + 8);
export const AFTERGLOW = 0.32; // seconds that a mark still glows after it struck
const ready = () => (excursion.id === 'beacon' ? excursion.lit === 3 : !!(excursion.lit & 1));

// Resolve after trees, roads, caves and homesteads have been placed for this seed.
// Prefer a short unbroken walk from the north lane of the Thorn Circle.
export function setupWayhouses() {
  const camp = camps.find((c) => c.home === 'glade'),
    gate = wayhouses.briar.gate;
  if (!camp) return;
  for (let i = 0; i < 500; i++) {
    const d = 565 + Math.floor(i / 25) * 31,
      angle = (i % 2 ? 1 : -1) * Math.ceil((i % 25) / 2) * 0.098;
    const x = Math.round(camp.fire.x + Math.sin(angle) * d),
      y = Math.round(camp.fire.y - Math.cos(angle) * d);
    if (collides(x, y, 84) || collides(x, y - 72, 80) || collides(x, y + 96, 47)) continue;
    if (
      i < 100 &&
      [0.59, 0.71, 0.83].some((t) => collides(camp.fire.x + (x - camp.fire.x) * t, camp.fire.y + (y - camp.fire.y) * t, 31))
    )
      continue;
    Object.assign(gate, { x, y });
    addWall({ x: x - 53, x2: x + 53, y: y - 70, y2: y - 70, r: 26 });
    return;
  }
}
function reset() {
  Object.assign(excursion, empty());
  runMarks.length = 0;
  for (let i = enemies.length - 1; i >= 0; i--) if (owns(enemies[i])) enemies.splice(i, 1);
}
function near() {
  if (airborne()) return;
  const id = realm(),
    site = wayhouses[id];
  if (!id) {
    const p = wayhouseList.find((s) => gap(s.gate) < 84);
    if (p) return { site: p, op: 'enter', label: 'Enter ' + p.name };
  }
  if (!site || id !== excursion.id) return;
  if (gap(site.exit) < 82 || (excursion.stage === 'clear' && gap(site.arena) < 112))
    return { site, op: 'exit', label: 'Return outside' };
  if (excursion.stage !== 'search') return;
  const i = site.devices.findIndex((o, i) => !(excursion.lit & (1 << i)) && gap(o) < 90);
  if (i >= 0)
    return {
      site,
      op: 'activate',
      i,
      label: site.tower
        ? 'Align ' + site.devices[i].name.toLowerCase()
        : i
          ? 'Drink from the spring · Weaken the Hart'
          : 'Take the moonseed',
    };
  if (ready() && gap(site.arena) < 194)
    return { site, op: 'begin', label: site.tower ? 'Call the keeper' : 'Plant the moonseed' };
}
function status() {
  const site = wayhouses[realm()];
  if (!site || site.id !== excursion.id) return '';
  if (excursion.stage === 'battle') return excursion.order;
  if (excursion.stage === 'clear') return 'Keeper slain · Return through the north gate or the entrance';
  if (ready()) {
    if (site.tower) return 'Both lenses lit · Signal the keeper on the northern dais';
    return excursion.lit === 3
      ? 'Hart weakened · Plant the seed at the northern root'
      : 'Plant the seed in the north or visit the western spring first';
  }
  if (site.tower)
    return !excursion.lit
      ? 'Light the twin lenses in the west and east galleries'
      : excursion.lit === 1
        ? 'Light the east lens'
        : 'Light the west lens';
  return 'Follow the golden fireflies east to the moonseed';
}
function goOut(site) {
  teleportTo(site.gate.x, site.gate.y);
  if (!visitors().length) reset();
}
// The entrance from inside, for player/doorways.js.
function exit() {
  const site = wayhouses[realm()];
  return site && site.id === excursion.id && { ...site.exit, leave: () => goOut(site) };
}
function start() {
  const option = near();
  if (!option) return;
  const { site, op, i } = option;
  if (op === 'enter') {
    if (encounterActive('refuges') || (excursion.id && excursion.id !== site.id)) return fightBusyToast();
    if (excursion.stage === 'clear') return toast('WAIT FOR THE PARTY TO LEAVE');
    if (!excursion.id) Object.assign(excursion, { id: site.id, stage: 'search' });
    teleportTo(site.exit.x, site.exit.y - 62);
    gameSfx(site.tower ? 'palaceDoor' : 'courtHarp');
    return toast(site.name.toUpperCase() + ' · ' + status());
  }
  if (op === 'exit') return goOut(site);
  if (op === 'activate') {
    excursion.lit |= 1 << i;
    const p = site.devices[i];
    burst(p.x, p.y, site.colour, 32);
    gameSfx(site.tower ? 'courtGlass' : 'courtHarp');
    return announce(status());
  }
  const members = visitors();
  const level = Math.min(75, Math.max(1, ...members.map((s) => s.avatar.level)));
  const hp = Math.round((site.tower ? 930 : 1190) * (1 + 0.113 * (level - 1)) * (1 + 0.62 * (members.length - 1)));
  Object.assign(excursion, {
    stage: 'battle',
    order: site.tower ? 'The drowned captain rises' : 'Wake the old wood',
    power: (1 + 0.058 * (level - 1)) * (site.tower || excursion.lit !== 3 ? 1 : 0.76),
  });
  enemies.push({
    kind: 'waykeeper',
    name: site.boss,
    site: site.id,
    x: site.arena.x,
    y: site.arena.y - 100,
    z: 0,
    r: site.tower ? 41 : 46,
    hp,
    max: hp,
    dungeonBoss: true,
    ai: { state: 'combat' },
    face: Math.PI / 2,
    slow: 0,
    hit: 0,
    anim: 0,
    clock: 1.25,
    cast: 0,
    wind: 0,
  });
  fightSfx('horn');
  announce(site.boss.toUpperCase());
}
function mark(at, r, wait, dmg, kind, angle = 0, span = 0) {
  runMarks.push(
    spawnHazard({
      site: excursion.id,
      x: at.x,
      y: at.y,
      r,
      wait,
      damage: dmg * excursion.power,
      kind,
      angle,
      span,
      age: 0,
      hit: false,
    }),
  );
}
// The Hart's vault: it crouches for the first quarter of the windup, then crosses to the landing place. 0..1.
export const vaulted = (e) => (e.leap ? clamp((1 - e.wind / e.windMax - 0.23) / 0.77, 0, 1) : 0);
function act(e, dt) {
  const site = wayhouses[e.site],
    f = site.arena,
    group = fighters(site);
  if (!group.length) return;
  const target = group.reduce((a, b) => (gap(a.avatar, e) < gap(b.avatar, e) ? a : b)).avatar;
  const hard = (e.raging = e.hp < e.max * 0.46);
  e.anim += dt;
  e.clock -= dt;
  const winding = e.wind > 0;
  e.wind = Math.max(0, e.wind - dt);
  if (winding) {
    if (e.leap) {
      const way = vaulted(e),
        { x, y, fromX, fromY } = e.leap;
      e.x = fromX + (x - fromX) * way;
      e.y = fromY + (y - fromY) * way;
      if (!e.wind) {
        e.leap = null;
        burst(e.x, e.y, site.colour, 24);
        gameSfx('slam');
      }
    }
    return;
  }
  const a = Math.atan2(target.y - e.y, target.x - e.x);
  e.face = a;
  const d = gap(e, target),
    speed = (hard ? 94 : 68) * (e.slow > 0 ? 0.5 : 1);
  if (d > 87 && e.clock > 0) {
    e.x += Math.cos(a) * speed * dt;
    e.y += Math.sin(a) * speed * dt;
  }
  if (e.clock > 0) return;
  const cast = e.cast++ % 3;
  const p = ahead(target, 0.57, f),
    aim = Math.atan2(p.y - e.y, p.x - e.x);
  e.face = aim;
  e.wind = e.windMax = hard ? 0.86 : 1.12;
  e.clock = e.wind + (hard ? 0.99 : 1.42);
  if (site.tower) {
    if (!cast) {
      excursion.order = 'Signal glass · Step across the rotating beams';
      for (let i = 0; i < (hard ? 4 : 3); i++) mark(e, 31, e.wind + i * 0.34, 21, 'beam', aim + (i * Math.PI) / 4, 979);
    } else if (cast === 1) {
      excursion.order = 'Riptide · Move off the anchor marks';
      for (const s of group) {
        mark(ahead(s.avatar, 0.44, f), 105, e.wind, 20, 'anchor');
        if (hard) mark(ahead(s.avatar, 1.21, f), 112, e.wind + 0.58, 23, 'anchor');
      }
      mark(e, 111, e.wind + 0.29, 19, 'anchor');
    } else {
      excursion.order = 'Crossing seas · Weave between the breakers';
      for (let j = -3; j <= 3; j++) {
        const y = f.y + j * 155;
        mark({ x: f.x, y }, 41, e.wind, 24, 'beam', 0, 634);
        if (j < 3) mark({ x: f.x, y: y + 77 }, 41, e.wind + 0.8, 24, 'beam', 0, 634);
      }
    }
  } else if (!cast) {
    excursion.order = 'Antler vault · Clear the landing';
    e.leap = { ...p, fromX: e.x, fromY: e.y };
    mark(p, 135, e.wind, 27, 'root');
  } else if (cast === 1) {
    excursion.order = 'Rootfall · The grove remembers your trail';
    for (const s of group)
      for (let j = 0; j < (hard ? 5 : 4); j++) mark(ahead(s.avatar, j * 0.32, f), 85 + j * 6, e.wind + j * 0.23, 20, 'root');
    mark(e, 107, e.wind, 19, 'root');
  } else {
    excursion.order = 'Briar wheel · Find the clear wedge';
    for (let j = 0; j < (hard ? 5 : 4); j++) mark(e, 29, e.wind, 24, 'thorn', aim + (j * Math.PI) / (hard ? 5 : 4), 950);
    mark(e, 87, e.wind + 0.48, 20, 'root');
  }
  gameSfx(site.tower ? 'courtGlass' : 'horn');
}
function tick(dt) {
  for (let i = runMarks.length - 1; i >= 0; i--) {
    const h = runMarks[i];
    advanceMark(h, dt);
    if (h.age >= h.wait && !h.hit) {
      h.hit = true;
      forEachHittable(() => {
        if (realm() !== h.site || player.inv > 0 || !canReach(h, player, 'area')) return;
        const x = player.x - h.x,
          y = player.y - h.y,
          reach = h.r + player.r * 0.6;
        const hit = h.span
          ? Math.abs(x * Math.sin(h.angle) - y * Math.cos(h.angle)) < reach &&
            Math.abs(x * Math.cos(h.angle) + y * Math.sin(h.angle)) < h.span
          : Math.hypot(x, y) < reach;
        if (hit) hurtPlayer(h.damage, 0.57, 5, wayhouses[h.site].boss);
      });
    }
    if (h.age > h.wait + AFTERGLOW) runMarks.splice(i, 1);
  }
}
function update(dt) {
  if (!excursion.id) return;
  const site = wayhouses[excursion.id];
  if (!visitors().length) return reset();
  if (excursion.stage === 'battle' && !fighters(site).length) {
    // Survivors at the entrance can retry. Never award a remote victory.
    for (let j = enemies.length - 1; j >= 0; j--) if (owns(enemies[j])) enemies.splice(j, 1);
    runMarks.length = 0;
    excursion.stage = 'search';
  }
  if (excursion.stage === 'battle') watchPlayers(dt);
  tick(dt);
}
export const relics = {
  beacon: {
    equipSlot: 'trinket',
    name: 'Nerez’s Last Watch',
    icon: '◈',
    stats: { crit: 6, haste: 6, vitality: 8 },
    lore: 'A watch with a single hand. It always points to the nearest shore.',
  },
  briar: {
    equipSlot: 'ring',
    name: 'Ring of the First Fawn',
    icon: '◈',
    stats: { leech: 3, defense: 5, vitality: 13 },
    lore: 'The antler remembers each spring it lived through.',
  },
};
function kill(e) {
  if (excursion.stage !== 'battle') return;
  const site = wayhouses[e.site];
  excursion.stage = 'clear';
  runMarks.length = 0;
  fightSfx('victory');
  burst(e.x, e.y, site.colour, 42);
  forEachInside(site.id, () => {
    killXp(e, site.tower ? 22 : 28);
    const gold = grantCurrency('coin', site.tower ? 11 : 14);
    if (bossFell(site.id)) toast('RARE · ' + dropPattern(e, relics[site.id], 'Rare').name.toUpperCase());
    else {
      toast(`KEEPER DEFEATED · ${gold} GOLD`);
      awardTreasure(site.id, e);
    }
    uiChanged('frontRefresh');
  });
}
export const refugeFight = {
  id: 'refuges',
  state: excursion,
  owns,
  reset,
  update,
  updateMob: act,
  kill,
  status,
  start,
  exit,
  busy: () => !!excursion.id,
  joins: (s) => !!excursion.id && roomOf(s) === excursion.id,
  loud: () => excursion.stage === 'battle',
  hazards: () => [['Way', runMarks]],
  guestTick: tick,
  hint: () => {
    const action = near();
    return action ? 'E · ' + action.label : '';
  },
  cage: () => (excursion.stage === 'battle' ? wayhouses[excursion.id]?.arena : null),
  bar() {
    if (realm() !== excursion.id || excursion.stage !== 'battle') return null;
    const e = active();
    return e
      ? {
          title: e.name.toUpperCase(),
          status: excursion.order + ' · ' + count(e.hp) + ' HP',
          share: e.hp / e.max,
          angry: e.raging,
        }
      : null;
  },
  marks: () => wayhouseList.map((p) => [p.gate.x, p.gate.y, p.colour, 6]),
  names: () => wayhouseList.map((p) => [p.gate.x, p.gate.y, p.name.toUpperCase(), p.colour]),
  journal: () => ({
    title: 'Gullwatch Lantern and Dewthorn Grotto',
    text: 'Go east from Saltwind Quay to the lighthouse, or north from the Thorn Circle to the grotto. Restore both lenses to call Captain Nerez. Carry the moonseed to the root to challenge the Hart. Each keeper grants a rare keepsake on first victory.',
  }),
};
