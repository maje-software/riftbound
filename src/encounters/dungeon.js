// The Verdant Covenant dungeon: portal, wings, bosses, rewards, warning circles.
import { beginBlow, cancelBlow, swinging } from '../enemies/attacks.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { advanceMark, enemyShot, spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, BOSS_SHOT_SPEED, DUNGEON_BOUNDS, DUNGEON_GATE, pocketAt } from '../core/constants.js';
import { announce, fightSfx, natureSay, reporting, toast, uiChanged } from '../core/events.js';
import { forEachHittable, forEachInside, inRoom } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, enemyShots, pickups, player, projectiles, slots, state, stormZones } from '../core/state.js';
import { ahead, watchPlayers } from './predict.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { awardTreasure, bossFell, dropRelic } from '../items/gear.js';
import { grantCurrency, spawnLoot } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { receiveHealing } from '../player/healing.js';
import { killXp, progress } from '../player/progress.js';
import { teleportTo } from '../player/teleport.js';
import { moveEntity } from '../world/collision.js';
import { enemies } from '../world/map.js';
import { waypoints } from '../world/waypoints.js';
import { classOf } from '../player/origins.js';

export function dungeonInside(x, y) {
  return pocketAt(x, y) === 'verdant';
}
export const dungeonEntrance = { x: DUNGEON_GATE.x, y: DUNGEON_GATE.y },
  dungeonStart = { x: DUNGEON_BOUNDS.left + 1530, y: DUNGEON_BOUNDS.bottom - 390 },
  dungeonRooms = [
    {
      x: DUNGEON_BOUNDS.left + 810,
      y: 4170,
      name: 'The Rootbound Gate',
      boss: 'Thornmaw',
      title: 'Thornmaw · The Living Bulwark',
      color: '#8cc875',
      hp: 2350,
      damage: 34,
    },
    {
      x: DUNGEON_BOUNDS.left + 2180,
      y: 2680,
      name: 'The Elemental Confluence',
      boss: 'Veyra',
      title: 'Veyra · Heart of the Tempest',
      color: '#7adfff',
      hp: 3350,
      damage: 42,
    },
    {
      x: DUNGEON_BOUNDS.right - 820,
      y: 4170,
      name: 'The Elderheart',
      boss: 'Auralon',
      title: 'Auralon · The Antlered Warden',
      color: '#e4c66b',
      hp: 5400,
      damage: 48,
    },
  ];
export const dungeonShrines = [
  { x: DUNGEON_BOUNDS.left + 640, y: 2630, name: 'The Old Root', gift: '−30% ground damage', color: '#a3ee98' },
  { x: DUNGEON_BOUNDS.right - 640, y: 2630, name: 'The Still Eye', gift: '−22% bolt speed', color: '#84edff' },
  {
    x: DUNGEON_BOUNDS.right - 1450,
    y: DUNGEON_BOUNDS.bottom - 640,
    name: 'The Honeycomb',
    gift: '25% healing after each wing',
    color: '#ffce66',
  },
];
// Both the painted glades and their charts follow these same winding routes.
function trail(u, v, detour, i) {
  const n = Math.ceil(Math.hypot(v.x - u.x, v.y - u.y) / 32),
    a = Math.atan2(v.y - u.y, v.x - u.x),
    pts = [];
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      m = Math.sin(t * Math.PI) * Math.sin(t * 5 + i) * 158;
    pts.push([u.x * (1 - t) + v.x * t - m * Math.sin(a), u.y * (1 - t) + v.y * t + m * Math.cos(a)]);
  }
  return { pts, detour };
}
export const dungeonTrails = dungeonRooms.flatMap((room, i) => [
  trail(i ? dungeonRooms[i - 1] : dungeonStart, room, false, i),
  trail(room, dungeonShrines[i], true, i + 1.2),
]);
const shrineAt = () =>
  dungeon.mode === 'ready'
    ? dungeonShrines.findIndex((q, i) => !(dungeon.seeds & (1 << i)) && Math.hypot(player.x - q.x, player.y - q.y) < 136)
    : -1;
const fresh = () => ({
  active: false,
  mode: 'idle', // ready: E opens the next wing · trash · boss · complete
  stage: 0, // the wing
  scale: 1, // health for a party
  seeds: 0, // the shrines that blessed this run, one bit each
  hazards: [],
  empty: 0, // seconds since the last player left
  tiled: null, // Auralon turns the stones of his glade: { at, speed, phase }
  subtitle: '',
  subtitleUntil: 0,
});
export const dungeon = fresh();
// Auralon's reinforcements use the same creature recipe. Track only this run's opening packs on the host.
const guardians = new Set();
const inside = inRoom('verdant');
const standing = (s) => !s.sim.dead && inside(s);
function dungeonPortalNear() {
  return Math.hypot(player.x - dungeonEntrance.x, player.y - dungeonEntrance.y) < 100;
}
export function dungeonReset() {
  guardians.clear();
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].dungeonMob) enemies.splice(i, 1);
  for (const arr of [projectiles, enemyShots, stormZones, pickups])
    for (let i = arr.length - 1; i >= 0; i--) if (dungeonInside(arr[i].x, arr[i].y)) arr.splice(i, 1);
  Object.assign(dungeon, fresh());
}
// Four Covenant Wardens stand outside the gate: two with spears in front, two archers behind them.
export function placeGateGuards() {
  for (const [dx, dy, ranged] of [
    [-105, 75, false],
    [105, 75, false],
    [-195, 5, true],
    [195, 5, true],
  ]) {
    const x = DUNGEON_GATE.x + dx,
      y = DUNGEON_GATE.y + dy,
      hp = ranged ? 340 : 460;
    enemies.push({
      kind: 'covenantGuard',
      x,
      y,
      homeX: x,
      homeY: y,
      hp,
      max: hp,
      r: 19,
      speed: ranged ? 62 : 84,
      damage: ranged ? 18 : 26,
      range: ranged ? 300 : undefined,
      shotCd: 1.6,
      hit: 0,
      slow: 0,
      respawn: 0,
      respawnDelay: 150,
      homePatrolIndex: 0,
      ai: {
        state: 'idle',
        returnX: null,
        returnY: null,
        aggroRadius: 250,
        leashDistance: 430,
        combatSpeed: 1.25,
        returnSpeed: 1.55,
      },
    });
  }
}
function goOut() {
  const wp = waypoints.find((w) => w.id === 'verdant');
  teleportTo(wp.x, wp.y);
  toast('RETURNED TO THE HOLLOW');
  if (!slots.some(inside)) dungeonReset();
}
// E at the portal, a shrine or a closed glade. True if there was something to do.
export const dungeonInteract = () => reporting(dungeonFight, null, useDungeon);
function useDungeon() {
  if (!dungeonInside(player.x, player.y) && !dungeonPortalNear()) return false;
  if (!dungeonInside(player.x, player.y)) {
    if (encounterActive('dungeon')) {
      fightBusyToast();
      return true;
    }
    if (!dungeon.active) {
      dungeonReset();
      dungeon.active = true;
      dungeon.mode = 'ready';
    }
    if (dungeon.mode === 'complete') {
      toast('THIS RUN IS COMPLETE · WAIT UNTIL EVERYONE EXITS');
      return true;
    }
    teleportTo(dungeonStart.x, dungeonStart.y);
    progress().waypoints.includes('verdant') || progress().waypoints.push('verdant');
    toast('FOLLOW THE IVY NORTH · FIND THREE OPTIONAL GROVE BLESSINGS');
    return true;
  }
  if (
    Math.hypot(player.x - dungeonStart.x, player.y - dungeonStart.y) < 100 ||
    (dungeon.mode === 'complete' && Math.hypot(player.x - dungeonRooms[2].x, player.y - dungeonRooms[2].y) < 180)
  ) {
    goOut();
    return true;
  }
  const index = shrineAt();
  if (index >= 0) {
    const q = dungeonShrines[index];
    dungeon.seeds |= 1 << index;
    dungeonBroadcast(q.name.toUpperCase() + ' · PARTY ' + q.gift.toUpperCase());
    fightSfx('heal');
    return true;
  }
  const r = dungeonRooms[dungeon.stage];
  if (dungeon.mode === 'ready' && r && Math.hypot(player.x - r.x, player.y - r.y) < 180) {
    startDungeonWing();
    return true;
  }
  return false;
}
export function dungeonHint() {
  if (dungeonPortalNear() && !dungeonInside(player.x, player.y)) return 'E · VERDANT COVENANT · SCALES WITH YOU';
  if (!dungeonInside(player.x, player.y)) return '';
  if (Math.hypot(player.x - dungeonStart.x, player.y - dungeonStart.y) < 100) return 'E · LEAVE DUNGEON';
  if (dungeon.mode === 'complete') return 'E · RETURN VIA ELDERHEART OR ENTRANCE';
  const shrine = dungeonShrines[shrineAt()];
  if (shrine) return 'E · ' + shrine.name.toUpperCase() + ' · ' + shrine.gift.toUpperCase();
  const r = dungeonRooms[dungeon.stage];
  return dungeon.mode === 'ready' && r && Math.hypot(player.x - r.x, player.y - r.y) < 180
    ? 'E · AWAKEN ' + r.name.toUpperCase()
    : '';
}
function dungeonMob(x, y, type, room, boss = false) {
  const scale = dungeon.scale,
    hp = Math.round((boss ? room.hp : type === 1 ? 260 : 330) * scale);
  return {
    kind: boss ? 'covenantBoss' : 'covenantTrash',
    name: boss ? room.boss : 'Grove Guardian',
    dungeonMob: true,
    dungeonBoss: boss,
    wing: dungeon.stage,
    variant: type,
    x,
    y,
    homeX: x,
    homeY: y,
    hp,
    max: hp,
    r: boss ? 65 : type === 1 ? 19 : 24,
    speed: boss ? 75 : 105,
    hit: 0,
    slow: 0,
    arrival: 1.2,
    attackIn: 2 + simRng(),
    phase: 1,
    seed: simRng() * 6.28,
    ai: { state: 'combat' },
  };
}
function startDungeonWing() {
  const r = dungeonRooms[dungeon.stage];
  dungeon.scale = 1 + 0.64 * Math.max(0, slots.filter(standing).length - 1);
  dungeon.mode = 'trash';
  dungeon.hazards = [];
  for (let i = 0; i < 6 + dungeon.stage * 2; i++) {
    const a = i * 2.39996;
    const guard = dungeonMob(r.x + Math.cos(a) * (180 + i * 9), r.y + Math.sin(a) * (180 + i * 9), i % 3, r);
    guardians.add(guard);
    enemies.push(guard);
  }
  dungeonBroadcast('THE ' + r.name.toUpperCase() + ' · CLEAR THE GUARDIANS');
}
const natureLines = [
  'You tread upon the bones of the first forest. Kneel before the Elderheart.',
  'The roots remember. Rise, children of earth and storm.',
  'I am the storm in the branches, the fire within the seed. Nature will not yield!',
  'The forest... shall dream again.',
];
function dungeonBroadcast(text, voice = -1) {
  dungeon.subtitle = voice >= 0 ? 'Auralon: ' + natureLines[voice] : text;
  dungeon.subtitleUntil = state.time + (voice >= 0 ? 9 : 5);
  announce(text);
  if (voice >= 0) natureSay(voice);
}
export function dungeonMark(x, y, r, damage, kind) {
  if (dungeon.hazards.length >= 30) return;
  if (dungeon.seeds & 1) damage *= 0.7;
  dungeon.hazards.push(spawnHazard({ x, y, r, damage, kind, wait: 1.15, life: 0.6, age: 0, hit: false }));
}
function dungeonShot(e, a, v, damage) {
  if (dungeon.seeds & 2) v *= 0.78;
  if (enemyShots.length < 180)
    enemyShots.push(
      enemyShot(
        {
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 2.4,
          r: 9,
          damage,
          natureShot: true,
          wing: e.wing,
        },
        e,
        player,
      ),
    );
}
// How far a creature's bolt (variant 1) and its roots (variant 2) reach.
export const REACHES = { bolt: 550, roots: 260 };
// The player a creature goes for, or null: the nearest, but whoever fights in front draws attention and stealth avoids it.
// Its drawing leans and winds up towards the same one.
export function preyOf(e) {
  let prey = null,
    least = Infinity;
  for (const s of slots) {
    if (!standing(s)) continue;
    if (s.id === e.ai?.swingPid) return s;
    const a = s.avatar,
      far = spaceDistance(e, a) * (classOf(a).duty === 'front' ? 0.78 : 1) * (a.stealthUntil > state.time ? 2.5 : 1);
    if (far <= least) [prey, least] = [s, far];
  }
  return prey;
}
function updateDungeonMob(e, dt) {
  const s = e.hp > 0 && preyOf(e);
  if (!s) return cancelBlow(e);
  asPlayer(s, () => {
    const r = dungeonRooms[e.wing],
      damage = r.damage * BOSS_DAMAGE,
      dx = player.x - e.x,
      dy = player.y - e.y,
      dd = spaceDistance(e, player) || 1,
      a = Math.atan2(dy, dx),
      ranged = !e.dungeonBoss && e.variant === 1;
    e.arrival = Math.max(0, e.arrival - dt);
    if (e.arrival > 0) return;
    const speed = e.speed * (e.slow > 0 ? 0.55 : 1),
      target = ranged ? 240 : e.dungeonBoss ? 100 : 38;
    // Keep the next cast on its own clock. A melee-only guardian always has a basic attack.
    const busy = e.blow && swinging(e, dd, e.dungeonBoss ? damage : 18 + e.wing * 4, hurtPlayer);
    const casting = (e.dungeonBoss || e.variant !== 0) && e.attackIn < 0.87;
    if (!busy && (casting || !beginBlow(e, dd)) && dd > target)
      moveEntity(e, (dx / dd) * speed * dt, (dy / dd) * speed * dt);
    e.attackIn -= dt;
    if (e.attackIn > 0) return;
    if (!e.dungeonBoss) {
      e.attackIn = 2.8 + simRng();
      if (ranged && dd < REACHES.bolt) dungeonShot(e, a, 250, 18 + e.wing * 5);
      else if (e.variant === 2 && dd < REACHES.roots) dungeonMark(player.x, player.y, 53, 24 + e.wing * 4, 'root');
      return;
    }
    const phase = e.hp / e.max < 0.35 ? 3 : e.hp / e.max < 0.7 ? 2 : 1;
    if (phase !== e.phase) {
      e.phase = phase;
      if (e.wing === 2) dungeon.tiled = { at: state.time, speed: 186, phase: (dungeon.tiled?.phase || 0) + 1 };
      dungeonBroadcast(r.boss.toUpperCase() + ' · NATURE AWAKENS', e.wing === 2 ? phase - 1 : -1);
      if (e.wing === 2) {
        for (let k = 0; k < phase; k++) {
          const a = k * 2.4;
          enemies.push(dungeonMob(e.x + Math.cos(a) * 115, e.y + Math.sin(a) * 115, k % 3, r));
        }
      }
    }
    e.attackIn = 3.7 - phase * 0.45;
    const { x: px, y: py } = ahead(player, 0.4);
    e.pattern = (e.pattern || 0) + 1;
    if (e.wing === 0 && e.pattern % 2 === 0) {
      // Root fork. Step across one of the gaps opening between the prongs.
      for (const angle of [a - 0.49, a, a + 0.49])
        for (let k = 1; k <= 4 + phase; k++) {
          dungeonMark(e.x + Math.cos(angle) * 104 * k, e.y + Math.sin(angle) * 104 * k, 51, damage, 'root');
        }
    } else if (e.wing === 1 && e.pattern % 2 === 0) {
      // The eye of Veyra's cyclone stays safe. The eye follows the last predicted position.
      for (let k = 0; k < 10; k++) {
        const q = (k * Math.PI) / 5;
        dungeonMark(px + Math.cos(q) * 156, py + Math.sin(q) * 156, 56, damage, 'storm');
      }
    } else if (e.wing === 2 && e.pattern % 3 === 0) {
      // Auralon binds a cross of flowers to the predicted position, rotated with every cast.
      for (let k = -5; k <= 5; k++)
        for (const q of [e.pattern, e.pattern + Math.PI * 0.5])
          if (k || q === e.pattern)
            dungeonMark(px + Math.cos(q) * k * 96, py + Math.sin(q) * k * 96, 52 + phase, damage, 'bloom');
    } else if (e.wing === 0) {
      for (let k = 0; k < 3 + phase; k++)
        dungeonMark(px + Math.cos(k * 2.4) * k * 34, py + Math.sin(k * 2.4) * k * 34, 52 + phase * 8, damage, 'root');
    } else if (e.wing === 1) {
      for (let k = 0; k < 8 + phase * 3; k++)
        dungeonShot(e, a + (k * 6.283) / (8 + phase * 3), (240 + phase * 35) * BOSS_SHOT_SPEED, damage * 0.72);
      for (let k = 0; k < phase; k++) dungeonMark(px + k * 72 - 50, py, 68, damage, 'storm');
    } else {
      for (let k = 0; k < 4 + phase; k++) {
        const a2 = k * 2.39996 + e.pattern;
        dungeonMark(px + Math.cos(a2) * k * 43, py + Math.sin(a2) * k * 43, 66, damage, 'bloom');
      }
      if (e.pattern % 2 === 0)
        for (let k = 0; k < 10 + phase * 2; k++)
          dungeonShot(e, a + (k * 6.283) / (10 + phase * 2), 270 * BOSS_SHOT_SPEED, damage * 0.64);
    }
  });
}
// What the boss of each wing leaves behind.
export const relics = [
  { equipSlot: 'chest', name: 'Thornmaw Carapace', icon: '⬟', stats: { vitality: 35, defense: 10 } },
  { equipSlot: 'offhand', name: 'Veyra’s Elemental Heart', icon: '◆', stats: { attack: 15, haste: 8 } },
  { equipSlot: 'mainhand', name: 'Auralon’s Elderbranch', icon: '⚔', stats: { attack: 28, crit: 8 } },
];
function dungeonKill(e) {
  e.respawn = 0;
  if (!e.dungeonBoss) {
    killXp(e, 5 + e.wing * 3);
    spawnLoot(e);
    if (guardians.delete(e)) awardTreasure('groveGuardians', e);
    return;
  }
  forEachInside('verdant', () => {
    if (dungeon.seeds & 4) receiveHealing(player.max * 0.25);
    killXp(e, 30 + e.wing * 15);
    grantCurrency('coin', 12 + e.wing * 6);
    grantCurrency('hide', 4 + e.wing);
    dropRelic(e, relics[e.wing], e.wing === 2 && simRng() < 0.095 ? 'Epic' : 'Rare');
    if (e.wing !== 2) awardTreasure(e.wing === 0 ? 'thornmaw' : 'veyra', e);
    else if (!bossFell('verdant')) awardTreasure('verdant', e);
    uiChanged('bag');
  });
  dungeon.hazards = [];
  for (const m of enemies)
    if (m.dungeonMob && !m.dungeonBoss && m.hp > 0) {
      m.hp = 0;
      m.rewarded = true;
    }
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].natureShot) enemyShots.splice(i, 1);
  if (e.wing === 2) {
    dungeon.mode = 'complete';
    dungeonBroadcast('AURALON FALLS · THE COVENANT IS RESTORED', 3);
  } else {
    dungeon.stage++;
    dungeon.mode = 'ready';
    dungeonBroadcast('THE PATH OPENS · PROCEED TO ' + dungeonRooms[dungeon.stage].name.toUpperCase());
  }
}
function updateDungeon(dt) {
  if (!dungeon.active) return;
  if (!slots.some(inside)) {
    dungeon.empty += dt;
    if (dungeon.empty > 2) dungeonReset();
    return;
  }
  dungeon.empty = 0;
  if (!slots.some(standing)) return;
  watchPlayers(dt);
  if (dungeon.mode === 'trash' && !enemies.some((e) => e.dungeonMob && e.hp > 0)) {
    const r = dungeonRooms[dungeon.stage];
    dungeon.mode = 'boss';
    enemies.push(dungeonMob(r.x, r.y, 0, r, true));
    dungeonBroadcast(r.title.toUpperCase(), dungeon.stage === 2 ? 0 : -1);
  }
  tickDungeonHazards(dt);
}
// Warning circles: sent to guests once (spawnHazard); each player's own client decides whether it was hit.
const BURST = { storm: 'stormBurst', bloom: 'flowerBurst', root: 'thornBurst' };
function tickDungeonHazards(dt) {
  const heard = new Set(); // a dozen of them burst at once: one sound for each kind
  for (let i = dungeon.hazards.length - 1; i >= 0; i--) {
    const h = dungeon.hazards[i];
    advanceMark(h, dt);
    if (h.age >= h.wait && !h.hit) {
      h.hit = true;
      heard.add(BURST[h.kind]);
      forEachHittable(() => {
        if (player.inv <= 0 && Math.hypot(player.x - h.x, player.y - h.y) < h.r + player.r * 0.6 && canReach(h, player, 'area'))
          hurtPlayer(h.damage, 0.7, 12, 'NATURE · ' + h.kind.toUpperCase());
      });
    }
    if (h.age > h.wait + h.life) dungeon.hazards.splice(i, 1);
  }
  for (const name of heard) fightSfx(name);
}

export const dungeonFight = {
  id: 'dungeon',
  busy: () => dungeon.active,
  joins: inside,
  loud: () => dungeon.mode === 'trash' || dungeon.mode === 'boss',
  reset: dungeonReset,
  update: updateDungeon,
  owns: (e) => !!e.dungeonMob,
  updateMob: updateDungeonMob,
  kill: dungeonKill,
  state: dungeon,
  syncSkip: ['hazards'],
  hazards: () => [['D', dungeon.hazards]],
  guestTick: tickDungeonHazards,
  exit: () => dungeonInside(player.x, player.y) && { ...dungeonStart, leave: goOut },
  marks: () => [[dungeonEntrance.x, dungeonEntrance.y, '#9cf4a9', 4]],
};
