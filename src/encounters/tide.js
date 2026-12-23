// Vesperra and the Sunken Crown. Only the host spawns packs and advances shared causeways.
import { clearOath, tickOath } from './oaths.js';
import { arch, throne, ruins, watch } from '../world/umbrage.js';
import { tryMove } from '../world/collision.js';
import { chasmRoute } from '../world/chasms.js';
import { passRoute } from '../world/scarps.js';
import { didDeed } from '../quests/journey.js';
import { player, slots, asPlayer, state } from '../core/state.js';
import { forEachParticipant, nearestAlive } from '../core/party.js';
import { pocketAt } from '../core/constants.js';
import { emit, toast, burst, gameSfx, uiChanged } from '../core/events.js';
import { enemies } from '../world/map.js';
import {
  port,
  dock,
  gate,
  land,
  shrines,
  rooms,
  vaults,
  stairs,
  sea as s,
  crownSealed,
  gyreGates,
  gyrePair,
} from '../world/tide.js';
import { dungeonTeleport } from './dungeon.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { dismount } from '../player/mounts.js';
import { gainXp, killXp, progress } from '../player/progress.js';
import { addRelic, dropRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { shape, clearShapes } from '../combat/shapes.js';
import { watchPlayers, ahead } from './predict.js';
export const titles = ['Varric the Breakwater', 'Sister of the Gyre', 'The Coral Regent', 'Nhal, the Sea Below'];
const zone = (p = player) => pocketAt(p.x, p.y);
const distance = (a, b = player) => Math.hypot(a.x - b.x, a.y - b.y);
const team = (z) => slots.filter((o) => zone(o.avatar) === z && !o.sim.dead);
const each = (z, fn) => {
  for (const a of team(z)) asPlayer(a, fn);
};
const owns = (e) => e.kind === 'brine';
const living = () => enemies.filter((e) => owns(e) && e.hp > 0);
const last = rooms[2];
function clean(z) {
  clearShapes((h) => h.tide === z);
  for (let i = enemies.length - 1; i >= 0; i--) if (owns(enemies[i]) && zone(enemies[i]) === z) enemies.splice(i, 1);
  if (z === 'rift') {
    clearOath();
    clearGyre();
    Object.assign(s, { stage: 0, mode: 'idle', text: '', breakTime: 0, crownWaveAt: null });
  }
}
function travel(h, msg) {
  dismount();
  player.alt = 0;
  dungeonTeleport(h.x, h.y);
  if (h === port || h === dock) emit({ type: 'passage', westbound: h === dock });
  toast(msg);
}
const beacon = () => shrines.findIndex((h) => distance(h) < 108);
const reliquary = () =>
  vaults.find((v) => v.stage <= s.stage && distance(v) < 110 && !progress().bosses.includes('votive' + v.stage));
function hint() {
  if (zone() === 'rift' && reliquary()) return 'E · RECOVER A DIVER’S VOW';
  if (distance(throne) < 135) return 'E · RAID · THE SUNKEN CROWN';
  if (ruins.some((h) => distance(h) < 95)) return 'E · LISTEN TO THE STONE';
  if (distance(port) < 119) return 'E · FERRY TO VESPERRA';
  if (zone() === 'tide') {
    if (distance(dock) < 120) return 'E · FERRY TO SALTWIND';
    if (distance(gate) < 140) return 'E · OPEN THE PEARL VAULT';
    if (beacon() >= 0) return 'E · LIGHT THE BEACON';
  }
  if (zone() === 'rift' && (distance(stairs) < 105 || (s.mode === 'clear' && distance(last) < 160)))
    return crownSealed() ? 'STAIRS SEALED · BOSS ACTIVE' : 'E · RETURN TO THE WASTES';
  return '';
}
function start() {
  if (!hint()) return;
  if (zone() === 'rift') {
    const v = reliquary();
    if (!v) {
      if (crownSealed()) return toast('THE SEA HOLDS THE STAIRS SHUT');
      return travel(throne, 'SHADOW WASTES');
    }
    const log = progress().bosses;
    log.push('votive' + v.stage);
    burst(v.x, v.y, '#ffd892', 28);
    gameSfx('loot');
    const n = vaults.filter((site) => log.includes('votive' + site.stage)).length;
    if (n === 3) {
      addRelic(
        {
          name: 'Oath of the Last Diver',
          equipSlot: 'ring',
          icon: '◌',
          stats: { haste: 6, leech: 4, damage: 5 },
          lore: 'The last name on the bell was yours.',
        },
        'Epic',
      );
      uiChanged('bag');
      return toast('THREE VOWS · OATH OF THE LAST DIVER');
    }
    grantCurrency('coin', 24);
    return toast(
      'DIVER’S VOW ' + n + '/3 · ' + ['THE BELL STILL TOLLS', 'IT CALLS FROM BELOW', 'THE FOURTH ONE ANSWERS'][v.stage],
    );
  }
  const idx = ruins.findIndex((h) => distance(h) < 95);
  const b = progress().bosses;
  if (idx >= 0) {
    if (!b.includes('echo' + idx)) b.push('echo' + idx);
    const count = ruins.filter((_, i) => b.includes('echo' + i)).length;
    if (count === 3 && !b.includes('echoReward')) {
      b.push('echoReward');
      addRelic({ equipSlot: 'ring', icon: '◌', name: 'Loop of the Nameless', stats: { leech: 3, damage: 4 } }, 'Rare');
      gameSfx('victory');
      return toast('A RING FALLS FROM THE STONE');
    }
    return toast(
      ['WEST · SOMEONE IS KNOCKING FROM BELOW', 'EAST · THE CROWN WAS A LID', 'SOUTH · THERE WERE FOUR OF US'][idx] +
        ' · ' +
        count +
        '/3',
    );
  }
  if (zone() === 'tide' && distance(gate) < 140) {
    if (!b.includes('signal')) return toast('LIGHT ALL THREE BEACONS FIRST');
    if (b.includes('pearlVault')) return toast('THE VAULT IS EMPTY');
    b.push('pearlVault');
    didDeed('pearlVault');
    addRelic(
      { equipSlot: 'trinket', name: 'Beacon of the Exiles', icon: '✦', stats: { damage: 5, healing: 8, haste: 3 } },
      'Rare',
    );
    return toast('BEACON OF THE EXILES · RARE TRINKET');
  }
  if (distance(throne) < 135) {
    if (encounterActive('tide')) return fightBusyToast();
    if (s.mode === 'clear') return toast('WAIT FOR THE RAID TO LEAVE');
    travel(stairs, 'THE SUNKEN CROWN · CROSS THE THREE SEALS');
    if (s.mode === 'idle') {
      s.stage = 0;
      s.mode = 'approach';
      s.text = 'East · Break the shield line';
    }
    return;
  }
  if (zone() !== 'tide') return travel(dock, 'VESPERRA · THREE BEACONS GUARD THE CROWN');
  if (distance(dock) < 120) return travel(port, 'SALTWIND STRAND');
  const n = beacon();
  if (n >= 0) {
    if (living().some((e) => distance(e, shrines[n]) < 720)) return toast('DEFEAT THE BEACON GUARD');
    const log = progress().bosses,
      id = 'beacon' + n;
    if (!log.includes(id)) {
      log.push(id);
      grantCurrency('frostCrystal', 2);
      gainXp(16);
      gameSfx('victory');
    }
    const count = shrines.filter((_, j) => log.includes('beacon' + j)).length;
    if (count === 3 && !log.includes('signal')) log.push('signal');
    return toast(count === 3 ? 'THE PEARL VAULT OPENS · NORTHEAST' : count + ' / 3 BEACONS LIT');
  }
}
function spawn(h, index, dx, dy, role, region) {
  const party = team(region),
    level = Math.max(region === 'tide' ? 1 : 60, ...party.map((a) => a.avatar.level)),
    boss = index >= 0;
  const hp = Math.round(
    (boss ? [1050, 1350, 1680, 2150][index] : role ? 102 : 152) * (1 + 0.112 * (level - 1)) * (1 + 0.62 * (party.length - 1)),
  );
  enemies.push({
    x: h.x + dx,
    y: h.y + dy,
    hx: h.x + dx,
    hy: h.y + dy,
    r: boss ? 39 : 19,
    index,
    role,
    level,
    kind: 'brine',
    ai: { state: 'combat' },
    hp,
    max: hp,
    dungeonBoss: boss,
    face: Math.PI,
    hit: 0,
    slow: 0,
    clock: 1 + Math.abs(dy) / 260,
    turn: 0,
    wind: 0,
    anim: 0,
  });
  return enemies.at(-1);
}

// One drowned herald per gate. Do not leave farmable enemies or pending attacks after the Sister dies.
function clearGyre() {
  s.gyreAt = s.gyreWave = s.gyreMask = 0;
  for (const e of enemies)
    if (e.gyreGate !== undefined) {
      e.rewarded = true;
      e.hp = 0;
    }
}

function gates() {
  if (s.oath) {
    // The three-bell puzzle has priority. After it ends there is always a fresh warning.
    s.gyreAt = Math.max(s.gyreAt, state.time + 1.5);
    return;
  }
  if (state.time < s.gyreAt) return;
  const opening = gyrePair() & ~s.gyreMask;
  s.gyreWave++;
  s.gyreAt = state.time + 3.25;
  if (!opening) return;
  for (const gate of gyreGates) {
    if (!(opening & (1 << gate.i))) continue;
    s.gyreMask |= 1 << gate.i;
    const e = spawn(gate, -1, 0, 0, 0, 'rift');
    e.gyreGate = gate.i;
    e.born = state.time;
    e.name = 'Drowned Herald';
    e.hp = e.max = Math.round(e.max * 0.19);
    e.r = 16;
    burst(e.x, e.y, '#64dfee', 14);
  }
  each('rift', () => gameSfx('wave'));
}

// A timed hop clears the low crests. Flank one player's predicted position, taking turns around the party.
function undertow(b) {
  const room = rooms[1];
  const alive = team('rift').filter(({ avatar: a }) => !a.fallT && distance(room, a) < room.r + 60);
  if (!alive.length || state.time < b.pulseAt) return;
  const low = b.hp < b.max * 0.4;
  b.pulseAt = state.time + (low ? 2.15 : 2.64);
  const points = alive.map(({ avatar }) => ahead(avatar, 0.46, room));
  const focus = points[b.pulseTurn++ % points.length];
  const axis = Math.atan2(focus.y - room.y, focus.x - room.x) + Math.PI / 2 + (b.pulseTurn % 2 ? 0.32 : -0.32);
  const pulse = (p, delay, r) => {
    shape({
      kind: 'circle',
      x: p.x,
      y: p.y,
      tide: 'rift',
      lowPulse: true,
      label: 'UNDERTOW · JUMP',
      color: '#ff867c',
      damage: 12 * (1 + 0.052 * (b.level - 1)),
      share: 0.068,
      r,
      delay,
      shake: 5,
    });
  };
  const placed = [];
  for (const t of points) {
    if (placed.some((q) => distance(q, t) < 100)) continue;
    pulse(t, 1.14, 102);
    placed.push(t);
  }
  for (const side of [-1, 1]) {
    const x = focus.x + side * Math.cos(axis) * 193;
    const y = focus.y + side * Math.sin(axis) * 193;
    const pull = Math.min(1, (room.r - 54) / Math.max(1, distance(room, { x, y })));
    const t = { x: room.x + (x - room.x) * pull, y: room.y + (y - room.y) * pull };
    if (!placed.some((q) => distance(q, t) < 100)) pulse(t, 1.36, 85);
  }
}
function summon(i) {
  s.mode = 'battle';
  s.text = titles[i];
  s.crownWaveAt = state.time;
  const boss = spawn(rooms[Math.min(2, i)], i, 110, 0, 0, 'rift');
  if (i === 1) {
    s.gyreAt = state.time + 1.9;
    s.gyreWave = s.gyreMask = 0;
    boss.pulseAt = state.time + 1.7;
    boss.pulseTurn = 0;
    s.text = 'Jump the undertow · Watch the twelve gates';
  }
  each('rift', () => {
    toast(titles[i].toUpperCase());
    gameSfx('horn');
  });
}
let populated = false;
function update(dt) {
  if (!watch.open && slots[0]?.progress?.bosses?.includes('gateWatch')) s.unsealed = true;
  const atGate = watch.open ? Infinity : Math.min(...team('').map((u) => distance(u.avatar, arch)));
  if (atGate < 1200 && !living().some((e) => zone(e) === '')) {
    for (const [dx, dy, r] of [
      [-130, -215, 0],
      [130, -215, 0],
      [0, -335, 1],
      [-290, -370, 2],
      [290, -370, 2],
    ])
      spawn(arch, -1, dx, dy, r, '');
  }
  const crew = team('tide'),
    party = team('rift');
  if (crew.length && !populated) {
    populated = true;
    for (const h of [...shrines, land[4]])
      for (let j = -1; j <= 1; j++) spawn(h, -1, j * 130, j === 0 ? -90 : 60, j === 0 ? 1 : 0, 'tide');
  }
  if (!crew.length && !party.length && populated) {
    clean('tide');
    populated = false;
  }
  // The packs of the isle and the guards of the Nightgate aim ahead too, not only the captains.
  if (crew.length || party.length || atGate < 1500) watchPlayers(dt);
  if (!party.length) {
    if (s.mode !== 'idle') clean('rift');
    return;
  }
  const h = rooms[s.stage];
  if (s.mode === 'approach' && party.some((a) => distance(h, a.avatar) < h.r - 106)) {
    s.mode = 'guard';
    s.text = 'Kill the harpooners and reef guards';
    for (let i = 0; i < 4 + s.stage; i++) spawn(h, -1, i % 2 ? 211 : -195, (Math.floor(i / 2) - 1) * 273 + 44, i % 2, 'rift');
  }
  if (s.mode === 'battle' && s.stage === 1) gates();
  if (s.mode === 'break' && (s.breakTime -= dt) <= 0) summon(3);
}
function act(e, dt) {
  const z = zone(e),
    p = nearestAlive(e).avatar,
    d = distance(p, e),
    boss = e.index >= 0;
  if (zone(p) !== z) return;
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.wind = Math.max(0, e.wind - dt);
  if (boss && z === 'rift' && tickOath(e, team('rift'), dt)) {
    if (e.index === 1) e.pulseAt = state.time + 1.4;
    return;
  }
  const herald = e.gyreGate !== undefined;
  if (herald && (state.time - e.born < 0.52 || s.oath === 'bells')) return;
  if (e.stun > 0) {
    e.stun -= dt;
    return;
  }
  if (e.index === 1) undertow(e);
  const h = z === 'rift' ? rooms[s.stage] : { x: e.hx, y: e.hy, r: 475 };
  const home = distance(p, h) > h.r + 180;
  const target = home ? h : p,
    next = z === 'tide' ? passRoute(e, chasmRoute(e, target)) : target,
    angle = Math.atan2(next.y - e.y, next.x - e.x);
  e.face = angle;
  if (!e.wind && (next !== target || distance(target, e) > (home ? 20 : e.role ? 246 : 78))) {
    const step = dt * (boss ? 119 : herald ? 171 : 139) * (e.slow ? 0.55 : 1),
      x = e.x + step * Math.cos(angle),
      y = e.y + step * Math.sin(angle);
    if (distance({ x, y }, h) < h.r - 40) tryMove(e, x, y);
  }
  if (home || d > 950 || (e.clock -= dt) > 0 || next !== target || (herald && d >= 153)) return;
  const q = ahead(p, 0.37, h),
    a = Math.atan2(q.y - e.y, q.x - e.x),
    k = e.turn++ % 2;
  const cast = (kind, data) =>
    shape({
      kind,
      x: e.x,
      y: e.y,
      delay: 1.13,
      damage: (boss ? 17 : 6) * (1 + 0.052 * (e.level - 1)),
      share: boss ? 0.09 : 0.024,
      tide: z,
      label: (boss ? titles[e.index] || 'Reef lord' : 'Saltwind raider') + ' · ' + kind,
      color: boss ? '#ff9664' : '#ffdc90',
      ...data,
    });
  e.wind = 0.84;
  e.clock = boss ? (e.hp < e.max * 0.4 ? 2.05 : 2.6) : 2.9;
  if (!boss) {
    if (herald) {
      cast('cone', {
        a,
        r: 171,
        w: 0.8,
        delay: 0.84,
        gyreGate: e.gyreGate,
        label: 'Herald’s hook',
        color: '#cc91ff',
        damage: 0.26 * e.level + 5,
        share: 0.019,
      });
      return;
    }
    if (e.role) cast('line', { a, len: 700, half: 29 });
    else if (d < 196) cast('cone', { a, r: 204, w: 0.89 });
    else e.clock = e.wind = 0;
    return;
  }
  each(z, () => gameSfx('undertow'));
  if (k && e.index !== 1) {
    for (const u of team(z)) {
      const t = ahead(u.avatar, 0.46, h);
      cast('circle', { ...t, r: 109, label: 'UNDERTOW' });
    }
  }
  const low = e.hp < e.max * 0.35;
  if (low && k && e.index !== 3) {
    const crests = e.index === 1 ? 2 : 1;
    for (let n = 0; n < crests; n++)
      cast('wave', {
        speed: 190,
        width: 27,
        until: 1050,
        delay: 1.68 + n * 1.27,
        gaps: [a - 0.42, a + Math.PI * 0.6, a - Math.PI * 0.6],
        gap: 0.58,
      });
  }
  if (e.index === 0) {
    s.text = 'Broadside · sidestep the spears';
    for (const j of [-1, 0, 1]) cast('line', { a: a + j * 0.54, len: 2070, half: 44, delay: 1.18 + Math.abs(j) * 0.35 });
  } else if (e.index === 1) {
    s.text = 'Follow the lanterns · Jump the red pools';
    for (const j of [0, Math.PI]) cast('beam', { a: a + j, spin: k ? 1.27 : -1.27, half: 29, len: 2050, lasts: 1.7 });
    e.wind = 2.8;
    e.clock = 3.45;
  } else if (e.index === 2) {
    s.text = k ? 'Leave the throne' : 'Shelter inside the crown';
    if (k) cast('circle', { r: 252, delay: 1.63 });
    else cast('donut', { r0: 304, r: 2160, delay: 3.35 });
    e.wind = k ? 2.5 : 3.4;
    e.clock = k ? 3.4 : 4.2;
  } else {
    s.text = 'Slip through the breaks in the tide';
    for (let j = 0; j < (low ? 3 : 2); j++)
      cast('wave', {
        speed: 244,
        width: 36,
        until: 1960,
        delay: 1 + j * 1.18,
        gaps: [a + 0.34 - (j % 2) * 0.65, a + 3.14 - (j % 2) * 0.65],
        gap: 0.42,
      });
    e.clock = 3.65;
  }
}
function kill(e) {
  const z = zone(e);
  burst(e.x, e.y, '#58f5d5', 22);
  if (e.gyreGate !== undefined) {
    s.gyreMask &= ~(1 << e.gyreGate);
    clearShapes((h) => h.gyreGate === e.gyreGate);
    return;
  }
  if (e.index === 1) clearGyre();
  const pay = () => {
    killXp(e, e.index < 0 ? 3 : 28);
    grantCurrency('coin', e.index < 0 ? 1 : 14);
  };
  // Out in the open only whoever is near took part. A raid pays everybody inside.
  if (z === 'rift') each(z, pay);
  else forEachParticipant(e, pay);
  if (!z) {
    if (!living().some((u) => !zone(u))) {
      s.unsealed = true;
      const log = slots[0]?.progress?.bosses;
      if (log && !log.includes('gateWatch')) log.push('gateWatch');
      each('', () => toast('THE NIGHTGATE OPENS'));
    }
    return;
  }
  if (z === 'tide' || living().some((u) => zone(u) === 'rift')) return;
  clearShapes((q) => q.tide === 'rift');
  if (e.index < 0) return summon(s.stage);
  clearOath();
  if (e.index < 3)
    each('rift', () => {
      const id = 'crown' + e.index,
        b = progress().bosses;
      if (b.includes(id)) return;
      b.push(id);
      dropRelic(e,
        [
          {
            equipSlot: 'shoulders',
            name: 'Keelguard',
            effect: 'hull',
            lore: 'After a hit below half health gain a shield worth 14% maximum health for 6 seconds. Once every 35 seconds.',
            icon: '▲',
            stats: { reduction: 4, vitality: 12 },
          },
          {
            equipSlot: 'ring',
            name: 'Gyre Signet',
            effect: 'gyre',
            lore: 'Every fifth hit removes one second from secondary skill cooldowns.',
            icon: '◌',
            stats: { haste: 6, crit: 4 },
          },
          {
            equipSlot: 'trinket',
            name: 'Coral Oath',
            effect: 'coral',
            lore: 'Every ten hits heal nearby allies for 5% of maximum health.',
            icon: '◆',
            stats: { damage: 6, healing: 8 },
          },
        ][e.index],
        'Rare',
      );
    });
  if (e.index < 2) {
    s.stage++;
    s.crownWaveAt = null;
    s.mode = 'approach';
    s.text = 'Bridge open · head east';
  } else if (e.index === 2) {
    s.mode = 'break';
    s.breakTime = 3.8;
    s.text = 'The seabed is splitting';
    burst(last.x, last.y, '#ffad72', 84);
  } else {
    s.mode = 'clear';
    s.text = 'E · Return at the shattered throne';
  }
  each('rift', () => {
    gameSfx('victory');
    toast(s.text.toUpperCase());
    if (e.index === 3) {
      didDeed('nhal');
      const log = progress().bosses;
      if (!log.includes('nhal')) {
        log.push('nhal');
        const it = dropRelic(e,
          {
            equipSlot: 'trinket',
            icon: '◈',
            effect: 'eclipse',
            name: 'The Hollow Pearl',
            lore: 'Every eighth strike adds 60% damage and restores 6% maximum health.',
            stats: { leech: 3, damage: 5, healing: 8 },
          },
          'Epic',
        );
        it.name = 'The Hollow Pearl';
        toast('EPIC · THE HOLLOW PEARL');
      } else grantCurrency('frostCrystal', 5);
      uiChanged('bag');
    }
  });
}
export const tideFight = {
  id: 'tide',
  state: s,
  owns,
  reset() {
    clean('');
    s.unsealed = false;
    clean('tide');
    clean('rift');
    populated = false;
  },
  busy: () => s.mode !== 'idle',
  update,
  updateMob: act,
  kill,
  hint,
  start,
  bar() {
    if (zone() !== 'rift') return null;
    const b = living().find((e) => e.index >= 0);
    return b ? { title: titles[b.index], share: b.hp / b.max, status: s.text, angry: b.hp < b.max * 0.4 } : null;
  },
  marks: () => [
    [arch.x, arch.y, '#c298ff', 6, '♜'],
    [throne.x, throne.y, '#fa8aba', 5],
    [port.x, port.y, '#6afae7', 6, '⚓'],
  ],
  names: () => [
    [arch.x, arch.y, 'NIGHTGATE', '#e8c7ff'],
    [throne.x, throne.y, 'THE SUNKEN CROWN', '#ffafcb'],
    [port.x + 1300, port.y + 670, 'VESPERRA FERRY', '#90ffe5'],
  ],
  journal: () => ({
    title: 'Across the Saltwind',
    text: 'Take the ferry south of Drowned Belfry. Clear the three beacon guards in Vesperra and light each fire for the northern Pearl Vault. Follow the watch road south into the Shadow Wastes to reach the Sunken Crown. The Underroads also have a new path east from Hollowroot Descent through Inkheart Reservoir.',
  }),
};
