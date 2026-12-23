// The Drowned Belfry. A shared courtyard, twin wardens, then the keeper's alternating peals.
import { sideHint, sideAction, strength } from './annexes.js';
import { canReach } from '../combat/altitude.js';
import { simRng } from '../core/seed.js';
import { spawnHazard } from '../combat/hazards.js';
import { pocketAt } from '../core/constants.js';
import { gameSfx, toast, uiChanged, burst } from '../core/events.js';
import { asPlayer, player, slots, state } from '../core/state.js';
import { forEachHittable, nearestAlive } from '../core/party.js';
import { enemies } from '../world/map.js';
import { belfryGate } from '../world/relief.js';
import { bellDoor, bells, stairs, belfry } from '../world/belfry.js';
import { moveEntity } from '../world/collision.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { dungeonTeleport } from './dungeon.js';
import { dropRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { weapons, weaponBase } from '../player/armory.js';
import { hurtPlayer } from '../player/damage.js';
import { gainXp, progress } from '../player/progress.js';
import { dismount } from '../player/mounts.js';
import { didDeed } from '../quests/journey.js';

export { belfry };
const inside = (p) => pocketAt(p.x, p.y) === 'belfry';
const party = () => slots.filter((s) => inside(s.avatar) && !s.sim.dead);
const near = (o, d, p = player) => Math.hypot(p.x - o.x, p.y - o.y) < d;
const unit = (e) => e.kind === 'bellguard';
const alive = () => enemies.filter((e) => unit(e) && e.hp > 0);
const each = (fn) => {
  for (const s of party()) asPlayer(s, fn);
};
const say = (msg) => each(() => toast(msg));
const reset = () => {
  Object.assign(belfry, { recovered: 0, tiled: null, mode: 'idle', stage: 0 });
  bellDoor.open = 0;
  belfry.hazards.length = 0;
  for (let j = enemies.length - 1; j >= 0; j--) if (unit(enemies[j])) enemies.splice(j, 1);
};
function interact() {
  if (!inside(player)) {
    if (!near(belfryGate, 100)) return;
    if (encounterActive('belfry')) return fightBusyToast();
    if (belfry.mode === 'cleared') return toast('WAIT FOR THE PARTY TO LEAVE');
    if (belfry.mode === 'idle') {
      reset();
      belfry.run++;
      belfry.mode = 'ready';
    }
    if (player.mount || player.mounting > 0) dismount();
    player.alt = 0;
    dungeonTeleport(stairs.x, stairs.y);
    toast('EAST TO THE NAVE · RING SIDE CHOIRS TO WEAKEN PEALS');
  } else if (sideAction('belfry', belfry, each)) return;
  else if (near(stairs, 92) || (belfry.mode === 'cleared' && near(bells[2], 225))) {
    dungeonTeleport(belfryGate.x, belfryGate.y + 42);
    if (!party().length) reset();
  }
}
function awaken(group) {
  const i = belfry.stage,
    b = bells[i],
    n = [4, 2, 1][i];
  const lv = Math.min(50, Math.round(group.reduce((a, s) => a + s.avatar.level, 0) / group.length));
  belfry.level = lv;
  belfry.scale = 1 + 0.64 * (group.length - 1);
  const hp = Math.round([76, 242, 875][i] * (1 + (lv - 1) * 0.108) * belfry.scale);
  belfry.mode = 'battle';
  for (let k = 0; k < n; k++) {
    const x = b.x + 98 + Math.cos(k * 1.57) * (i === 0 ? 128 : 0),
      y = b.y + (i === 0 ? Math.sin(k * 1.57) * 145 : i === 1 ? (k ? 165 : -165) : 0);
    enemies.push({
      kind: 'bellguard',
      x,
      y,
      role: i,
      boss: i > 0,
      seed: k,
      r: [23, 34, 54][i],
      max: hp,
      hp,
      ai: { state: 'combat' },
      hit: 0,
      slow: 0,
      attackIn: 1.4 + k * 0.45,
      casts: 0,
      face: 3.14,
    });
  }
  each(() => {
    toast(i === 2 ? 'ORREN · THE KEEPER BELOW' : b.name.toUpperCase());
    gameSfx('horn');
  });
}
function warn(x, y, r, inner, wait, base) {
  belfry.hazards.push(
    spawnHazard({
      x,
      y,
      r,
      inner,
      wait,
      age: 0,
      damage: base * (1 - 0.08 * strength('belfry', belfry)) * (1 + 0.057 * (belfry.level - 1)),
    }),
  );
}
function act(e, dt) {
  if (!party().length) return;
  const p = nearestAlive(e).avatar,
    dx = p.x - e.x,
    dy = p.y - e.y,
    d = Math.hypot(dx, dy) || 1;
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.face = Math.atan2(dy, dx);
  e.wind = Math.max(0, (e.wind || 0) - dt);
  if (!e.wind && d > [38, 168, 119][e.role]) {
    const speed = [105, 84, 82][e.role] * dt * (e.slow > 0 ? 0.55 : 1);
    moveEntity(e, (dx * speed) / d, (dy * speed) / d);
  }
  if ((e.attackIn -= dt) > 0) return;
  e.casts++;
  e.wind = 0.82;
  if (e.role === 0) {
    warn(p.x, p.y, 64, 0, 0.94, 14);
    e.attackIn = 2.6;
  } else if (e.role === 1) {
    for (let i = -1; i <= 1; i++)
      warn(p.x + (e.seed ? 110 * i : 0), p.y + (e.seed ? 0 : 110 * i), 62, 0, 0.92 + Math.abs(i) * 0.2, 23);
    e.attackIn = 2.85;
  } else {
    const hard = e.hp < e.max * 0.48;
    if (e.casts % 3 === 1) {
      belfry.tiled = { at: state.time + 1.25, x: e.x, y: e.y, speed: 460, phase: (belfry.tiled?.phase || 0) + 1 };
      warn(e.x, e.y, 185, 0, 1.25, 34);
      warn(e.x, e.y, 760, 160, 2.52, 37);
      e.wind = 2.65;
      e.attackIn = hard ? 3.06 : 3.7;
      say('DOUBLE PEAL · OUT, THEN IN');
    } else if (e.casts % 3 === 2) {
      for (const s of party()) warn(s.avatar.x, s.avatar.y, 112, 0, 1.14, 32);
      e.attackIn = hard ? 1.55 : 2.12;
    } else {
      for (let j = 0; j < 8; j++) {
        const a = j * 0.7854 + e.face;
        warn(e.x + Math.cos(a) * 224, e.y + Math.sin(a) * 224, 74, 0, 1 + j * 0.06, 28);
      }
      if (hard) warn(e.x, e.y, 125, 0, 1.65, 31);
      e.attackIn = 2.26;
    }
  }
}
function tick(dt) {
  bellDoor.open = belfry.stage;
  for (let j = belfry.hazards.length - 1; j >= 0; j--) {
    const h = belfry.hazards[j];
    h.age += dt;
    if (!h.hit && h.age >= h.wait) {
      h.hit = true;
      gameSfx('lastBell');
      forEachHittable(() => {
        const d = Math.hypot(player.x - h.x, player.y - h.y);
        if (
          inside(player) &&
          player.inv <= 0 &&
          d < h.r + player.r * 0.5 &&
          (!h.inner || d > h.inner - player.r * 0.5) &&
          canReach(h, player, 'area')
        )
          hurtPlayer(h.damage, 0.65, 8, 'THE BELL TOLLS');
      });
    }
    if (h.age > h.wait + 0.34) belfry.hazards.splice(j, 1);
  }
}
function update(dt) {
  if (belfry.mode === 'idle') return;
  if (!slots.some((s) => inside(s.avatar))) return reset();
  const group = party();
  if (belfry.mode === 'ready' && group.some((s) => near(bells[belfry.stage], 290, s.avatar))) awaken(group);
  tick(dt);
}
function kill(e) {
  burst(e.x, e.y, '#a2fffb', 16);
  if (alive().length) return;
  belfry.hazards.length = 0;
  const last = belfry.stage === 2;
  belfry.stage++;
  bellDoor.open = belfry.stage;
  belfry.mode = last ? 'cleared' : 'ready';
  const gold = last ? 14 : 4;
  each(() => {
    gainXp(last ? 24 : 6);
    grantCurrency('coin', gold);
    if (!last) {
      toast('THE BRIDGE RISES · CONTINUE EAST');
      gameSfx('heal');
      return;
    }
    const p = progress();
    didDeed('belfry');
    if (!p.bosses.includes('belfry')) p.bosses.push('belfry');
    p.bellRuns = (p.bellRuns || 0) + 1;
    if (!p.bellWon && (p.bellRuns >= 20 || simRng() < 0.03)) {
      p.bellWon = true;
      const w = weapons.find((w) => w.id === 'hammer'),
        item = dropRelic(e, weaponBase(w), w.rarity);
      item.name = w.name;
      item.lore = 'For nine years it rang under the tide.';
      toast('LEGENDARY · BELL OF THE DROWNED · ' + gold + ' GOLD');
    } else {
      grantCurrency('frostCrystal', 3); // worth 4 gold each (items/loot.js)
      toast(gold + 12 + ' GOLD' + (p.bellWon ? '' : ' · BELL ' + p.bellRuns + '/20'));
    }
    gameSfx('victory');
    uiChanged('bag');
    uiChanged('frontRefresh');
  });
}
export const belfryFight = {
  id: 'belfry',
  busy: () => belfry.mode !== 'idle',
  state: belfry,
  reset,
  update,
  owns: unit,
  updateMob: act,
  kill,
  syncSkip: ['hazards'],
  hazards: () => [['Be', belfry.hazards]],
  guestTick: tick,
  hint() {
    if (!inside(player)) return near(belfryGate, 100) ? 'E · ENTER THE DROWNED BELFRY · SCALES WITH PARTY' : '';
    const side = sideHint('belfry', belfry);
    if (side) return side;
    return near(stairs, 92) || (belfry.mode === 'cleared' && near(bells[2], 225)) ? 'E · RETURN TO SALTWIND STRAND' : '';
  },
  start: interact,
  bar() {
    if (!inside(player) || belfry.mode !== 'battle') return null;
    const list = alive();
    if (!list.length) return null;
    const hp = list.reduce((sum, o) => sum + o.hp, 0);
    return {
      title: belfry.stage === 2 ? 'ORREN, THE KEEPER BELOW' : bells[belfry.stage].name.toUpperCase(),
      status: 'ROOM ' + (belfry.stage + 1) + ' / 3 · ' + Math.ceil(hp) + ' HP',
      share: hp / (list[0].max * [4, 2, 1][belfry.stage]),
      spirit: true,
    };
  },
  marks: () =>
    inside(player)
      ? [[stairs.x, stairs.y, '#ffd966', 5], ...bells.map((o) => [o.x, o.y, '#9af2ed', 4])]
      : [[belfryGate.x, belfryGate.y, '#85fff1', 5]],
  names: () => [[belfryGate.x, belfryGate.y, 'DROWNED BELFRY', '#88f6f1']],
  journal: () => ({
    title: 'The Drowned Belfry',
    text: 'Take the arch on Saltwind Strand, west of the clearing. The keeper can drop a Legendary hammer (3%, guaranteed by clear 20). The keeper’s second peal hits the outer ring.',
  }),
};
