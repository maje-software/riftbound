// Blackwake's three lives. Only the host calls the court, schedules casts, and bestows the throne.
import { sentinel, beginRoom, partyIn, command, guardDeath, runRoom, guardBar, nextLanding } from './ascent.js';
import {
  crown as c,
  ascent,
  ascentRoom,
  hallAt,
  onDais,
  court,
  atCourt,
  audience,
  ruby,
  throne,
  mirror,
  servants,
  bridgeEnd,
} from '../world/bloodCourt.js';
import { citadel } from '../world/citadel.js';
import { enemies, respawnPoint } from '../world/map.js';
import { player, slots, state, asPlayer, curSlot } from '../core/state.js';
import { forEachHittable } from '../core/party.js';
import { gameSfx, burst, toast, shakeAtLeast, uiChanged } from '../core/events.js';
import { progress, gainXp } from '../player/progress.js';
import { grantCurrency } from '../items/loot.js';
import { dropPattern } from '../items/gear.js';
import { dismount } from '../player/mounts.js';
import { jumpHeight } from '../world/air.js';
import { airborne } from '../player/flight.js';
import { moveEntity } from '../world/collision.js';
import { safeTravel } from '../world/waypoints.js';
import { hurtPlayer } from '../player/damage.js';
import { dungeonTeleport } from './dungeon.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { watchPlayers, ahead } from './predict.js';
import { advanceMark, spawnHazard, hitOnce } from '../combat/hazards.js';
import { simRng } from '../core/seed.js';

const { hypot, sin, cos, atan2, max, min, PI, abs } = Math;
const d = (p, q = player) => hypot(p.x - q.x, p.y - q.y);
const hasCrown = () => progress().bosses.includes('hemon');
const here = () => slots.filter((s) => onDais(s.avatar));
const living = () => here().filter((s) => !s.sim.dead && !s.avatar.fallT);
const each = (fn) => {
  for (const s of here()) asPlayer(s, fn);
};
const king = (e) => e.kind === 'hemon';
const owns = (e) => sentinel(e) || king(e) || e.kind === 'redMarshal' || e.kind === 'heartAbbess';
const livingFoe = (e) => owns(e) && e.hp > 0;
const getKing = () => enemies.find((e) => king(e) && e.hp > 0);
const bloodbound = () => enemies.filter((e) => livingFoe(e) && !king(e));
const door = { x: citadel.x, y: citadel.y + 74 };
const names = ['', 'The first vein', 'The royal debt', 'The empty crown'];
const channels = ['Drink deep · Run out of the vortex', 'Severance · Jump the outward blast', 'Coronation · Move to a dark ring'];
export const tempo = 1.5;
export const reformation = 2.72;

const refuge = () => servants.find((n) => d(n) < 90);
const history = new Map();
function reset() {
  for (let i = enemies.length - 1; i >= 0; i--) if (owns(enemies[i])) enemies.splice(i, 1);
  history.clear();
  Object.assign(c, { mode: 'empty', text: '', phase: 0, clock: 0, elapsed: 0, marks: [], ringAt: null });
}
function go(p) {
  dismount();
  Object.assign(player, { flying: false, alt: 0, jumpT: 0, holdFly: 0, flipAt: 0, landT: 0, bloodDaze: 0 });
  dungeonTeleport(p.x, p.y);
  gameSfx('archiveDoor');
}
function enter(home = false) {
  if (audience() || c.mode === 'coronation' || encounterActive('hemon')) return fightBusyToast();
  // A crowned player can choose a new ascent at the gate. Home stays a
  // direct, peaceful return. Never start a new instance over a waiting group.
  const step = home ? 3 : hasCrown() ? (here().length ? 3 : 0) : progress().courtSteps || 0;
  if (!ascentRoom() && ascent[step]) beginRoom(step, spawn);
  const room = ascentRoom();
  if (room) {
    const offset = [0, -84, 84, -168, 168][partyIn(room).length] || 0;
    go({ x: room.x + offset, y: room.y + 392 });
    return;
  }
  c.mode = 'ready';
  go(ruby(0, 843));
}
export function recallCourt() {
  if (!hasCrown()) return toast('BLACKWAKE · DEFEAT HEMON TO CLAIM THE COURT');
  if (!safeTravel() || airborne() || player.jumpT || state.talentsPaused || state.shopOpen)
    return toast('RETURN HOME FROM SAFE GROUND');
  enter(true);
}
function hint() {
  if (airborne() || player.jumpT) return '';
  if (d(citadel) < 108 && progress().blackwake)
    return ascentRoom()
      ? 'E · ENTER THE BLOOD COURT · JOIN PARTY'
      : hasCrown()
        ? here().length
          ? 'E · RETURN TO YOUR BLOOD COURT'
          : 'E · REPLAY THE PALACE ASCENT'
        : 'E · ENTER THE BLOOD COURT';
  if (!atCourt(player) || audience() || c.mode === 'coronation') return '';
  const room = hallAt(player);
  if (room) {
    if (d(room.exit) < 114) return 'E · RETURN TO BLACKWAKE HOLD';
    if (room === ascentRoom() && c.cleared && d(room.stairs) < 89 && player.y < room.y - 529)
      return 'E · ASCEND TO ' + nextLanding(room).toUpperCase();
    return '';
  }
  if (d(bridgeEnd) < 138) return 'E · RETURN TO BLACKWAKE HOLD';
  if (hasCrown()) {
    if (!ascentRoom() && d(mirror) < 83) return 'E · CHALLENGE HEMON’S ECHO · NO REPEAT LOOT';
    const n = refuge();
    if (n) return 'E · ' + n.name.toUpperCase() + ' · ' + n.service;
    if (d(throne) < 105) return 'E · ' + (progress().bloodHome ? 'RELEASE YOUR HEARTH' : 'BIND YOUR HEARTH TO THE THRONE');
  } else if (!ascentRoom() && progress().courtSteps === 3 && d(court) < 113) return 'E · DRINK FROM THE CHALICE · SUMMON HEMON';
  return '';
}
function start() {
  if (!hint()) return;
  if (!atCourt(player)) return enter();
  const room = hallAt(player);
  if (room) {
    if (d(room.exit) < 114) return go(door);
    if (room !== ascentRoom() || !c.cleared) return;
    const team = partyIn(room);
    const next = ascent[room.index + 1];
    if (next) beginRoom(next.index, spawn);
    else {
      reset();
      c.mode = 'ready';
    }
    for (const [j, s] of team.entries())
      asPlayer(s, () => {
        const dx = (j - (team.length - 1) * 0.5) * 72;
        progress().courtSteps = max(progress().courtSteps || 0, room.index + 1);
        go(next ? { x: next.x + dx, y: next.y + 392 } : ruby(dx, 843));
      });
    return;
  }
  if (d(bridgeEnd) < 138) return go(door);
  if (hasCrown() && d(mirror) >= 83) {
    const n = refuge();
    if (n === servants[0]) {
      player.hp = player.max;
      player.energy = 100;
      toast('VEYRA · THE CUP IS FULL');
    } else if (n === servants[1]) {
      player.artReady = player.sigReady = player.ultReady = player.dashCd = 0;
      state.skillCooldowns.fill(0);
      toast('CORVIN · YOUR ARMS ARE READY');
    } else if (n === servants[2]) return go(respawnPoint);
    else if (d(throne) < 105) {
      const p = progress();
      p.bloodHome = !p.bloodHome;
      toast(p.bloodHome ? 'YOU WILL AWAKEN HERE AFTER A SURFACE DEATH' : 'YOU WILL AWAKEN AT THE NEAREST WAYSTONE');
    }
    gameSfx('heal');
    burst(player.x, player.y, '#ffc091', 18);
    return;
  }
  if (encounterActive('hemon') || audience() || ascentRoom()) return fightBusyToast();
  const team = living();
  if (!team.length) return;
  const level = max(55, ...team.map((s) => s.avatar.level));
  const defence = team.reduce((t, s) => t + ({ warrior: 0.64, hemomancer: 0.29 }[s.avatar.classId] ?? 0.85), 0) / team.length;
  Object.assign(c, {
    mode: 'fight',
    phase: 1,
    elapsed: 0,
    ringAt: state.time,
    clock: 0,
    cycle: 0,
    deadline: 192,
    level,
    vitae: Math.round((28700 + min(30, level - 55) * 490) * (1 + 0.8 * (team.length - 1))),
    armour: 1 / (1 + Math.sqrt(min(69, level - 10)) * defence),
    marks: [],
  });
  for (const [j, s] of team.entries()) asPlayer(s, () => go(ruby((j - (team.length - 1) * 0.5) * 96, 248)));
  raise();
}
function spawn(kind, name, p, hp, r) {
  const e = {
    kind,
    name,
    x: p.x,
    y: p.y,
    z: 0,
    boss: true,
    dungeonBoss: true,
    hp,
    max: hp,
    r,
    takes: c.armour,
    hit: 0,
    slow: 0,
    anim: 0,
    face: PI / 2,
    phase: c.phase,
    ai: { state: 'combat' },
    cast: 'rise',
    wind: 1.32,
    pace: 1.32,
    clock: 1.52,
    turn: 0,
  };
  enemies.push(e);
  return e;
}
function raise() {
  const e = spawn('hemon', 'Blood King Hemon', ruby(0, -106), c.vitae, 58);
  c.text = 'The king rises · Keep clear of the edge';
  c.cycle = 0;
  if (c.phase > 1) {
    if (c.phase === 2) {
      e.cast = 'guard';
      e.wind = 0;
    }
    const side = c.phase === 2 ? -1 : 1;
    spawn('redMarshal', 'Garran, the Red Marshal', ruby(315 * side, -53), Math.round(c.vitae * 0.23), 51);
    if (c.phase === 3) spawn('heartAbbess', 'The Heart Abbess', ruby(-315, 5), Math.round(c.vitae * 0.18), 44);
    e.takes = c.armour * 0.08;
    c.text = 'Blood pact · Kill the royal guard to break his armour';
  }
  each(() => {
    gameSfx('archiveEye');
    shakeAtLeast(4);
  });
}
function kill(e) {
  if (sentinel(e)) return guardDeath(e);
  if (!audience()) return;
  burst(e.x, e.y, '#ff4f65', 28);
  if (!king(e)) {
    if (!bloodbound().length) {
      const b = getKing();
      if (b) b.takes = c.armour;
      each(() => {
        toast('THE PACT BREAKS · STRIKE THE KING');
        gameSfx('archiveBreak');
      });
    }
    return;
  }
  for (const f of bloodbound()) f.hp = 0;
  c.marks.length = 0;
  c.clock = c.phase === 1 ? reformation : 1.64;
  c.ringAt = state.time;
  c.fallen = { x: e.x, y: e.y };
  each(() => {
    gameSfx('kilnBreak');
    shakeAtLeast(7);
    player.bloodDaze = 0;
  });
  if (c.phase < 3) {
    c.text = c.phase === 1 ? 'The blood coils · Hemon reforms' : 'Another heart beats · The guard answers';
    return;
  }
  c.mode = 'coronation';
  c.clock = 3.25;
  c.text = 'The court kneels';
  for (const s of here())
    asPlayer(s, () => {
      const p = progress();
      if (hasCrown()) return;
      p.bosses.push('hemon');
      (p.titles ??= []).push('Sovereign of Blackwake');
      grantCurrency('coin', 300);
      gainXp(1250);
      dropPattern(
        court,
        {
          equipSlot: 'ring',
          name: 'The Vein of Office',
          icon: '♛',
          stats: { damage: 12, vitality: 46, haste: 10, leech: 4 },
          lore: 'Three hearts went still. The fourth is yours.',
        },
        'Legendary',
      );
      uiChanged('bag');
      uiChanged('frontRefresh');
      toast('BLACKWAKE IS YOURS · HOME TO RETURN FROM SAFE GROUND');
    });
}
function warn(type, p, wait, life, damage, props = {}) {
  c.marks.push(spawnHazard({ type, x: p.x, y: p.y, age: 0, wait: wait / tempo, life: life / tempo, damage, r: 0, ...props }));
}
function wind(e, cast, time, rest) {
  Object.assign(e, { cast, pace: time / tempo, wind: time / tempo, clock: (time + rest) / tempo });
}
const orders = [
  ['draw', 'shove', 'writ', 'rings', 'echo', 'blade'],
  ['writ', 'echo', 'draw', 'blade', 'shove', 'rings'],
  ['rings', 'blade', 'writ', 'draw', 'echo', 'shove'],
];
function plan(e, party) {
  const turn = c.cycle++,
    target = party[turn % party.length],
    p = target.avatar;
  const angle = atan2(p.y - e.y, p.x - e.x),
    phase = c.phase;
  const fast = phase === 3,
    windup = fast ? 0.91 : 1.12;
  const index = turn % 6,
    cast = orders[phase - 1][index];
  const sign = simRng() < 0.5 ? -1 : 1;
  if (cast === 'draw') {
    c.text = channels[0];
    wind(e, cast, windup, 2.18);
    warn('draw', e, windup, 1.55, 0, { r: 146 });
    warn('bite', e, windup + 1.56, 0.26, 113, { r: 146, stun: 0.52 });
    if (phase > 1) warn('blade', e, windup + 1.03, 0.22, 66, { angle: angle + sign * 0.43 });
  } else if (cast === 'shove') {
    c.text = channels[1];
    wind(e, cast, windup + 0.22, 1.17);
    warn(cast, e, windup + 0.22, 0.32, 47);
    if (fast) warn('seal', ahead(p, 0.3, court), windup + 0.84, 0.22, 84, { r: 97, stun: 0.58 });
  } else if (cast === 'rings') {
    c.text = channels[2];
    wind(e, cast, 1.25, 1.98);
    c.ringAt = state.time;
    const parity = simRng() < 0.5 ? 0 : 1;
    for (let j = 0; j < (fast ? 3 : 2); j++) warn('rings', court, 1.25 + 0.83 * j, 0.21, 88, { parity: (j + parity) % 2 });
  } else if (cast === 'writ') {
    c.text = 'Writ of return · Leave the seal, then step back inside';
    wind(e, cast, windup, 2.04);
    const dest = ahead(p, 0.14, { ...court, r: 419 });
    warn('seal', dest, windup, 0.25, 83, { r: 96, stun: 0.49 });
    warn('writ', dest, windup + 1.56, 0.25, 133, { r: 118 });
  } else if (cast === 'echo') {
    c.text = 'Vein reversal · Your last steps bleed backwards';
    wind(e, cast, 1.06, 1.78);
    const trail = history.get(target) || [];
    const list = [{ x: p.x, y: p.y }];
    for (const q of trail) if (list.length < 3 + phase && list.every((n) => d(q, n) > 107)) list.push(q);
    list.forEach((q, j) => warn('echo', q, 1.06 + j * 0.32, 0.3, 74, { r: 86, index: j + 1 }));
    if (phase > 1) warn('wave', e, 1.3, 1.72, 72, { speed: 504 });
  } else {
    c.text = 'Hemorrhage · Pass between the blades';
    wind(e, cast, windup, 1.84);
    for (let j = 0; j < phase + 1; j++) warn(cast, e, windup + j * 0.51, 0.22, 76, { angle: angle + (j * sign * PI) / 4 });
  }
  each(() => gameSfx(cast === 'draw' ? 'nullCharge' : cast === 'rings' ? 'bell1' : 'warning'));
}
function guard(e, p, dt) {
  const melee = e.kind === 'redMarshal';
  const u = d(p, e);
  if (e.clock <= 0) {
    const t = melee ? 1.06 : 1.34;
    if (melee && u > 154) {
      e.x += ((p.x - e.x) / u) * 144 * tempo * dt;
      e.y += ((p.y - e.y) / u) * 144 * tempo * dt;
      const k = 478 / max(478, d(e, court));
      e.x = court.x + (e.x - court.x) * k;
      e.y = court.y + (e.y - court.y) * k;
      return;
    }
    wind(e, melee ? 'crush' : 'seal', t, melee ? 2.32 : 3.18);
    warn(melee ? 'crush' : 'seal', melee ? e : ahead(p, 0.28, court), t, 0.24, melee ? 72 : 60, {
      r: melee ? 162 : 104,
      stun: melee ? 0.64 : 0.41,
    });
  }
}
function act(e, dt) {
  e.anim += dt;
  e.wind = max(0, e.wind - dt);
  if (!sentinel(e) || c.alert) e.clock -= dt;
  e.hit = max(0, e.hit - dt);
  if (sentinel(e)) return command(e, dt, warn, wind, tempo);
  const party = living();
  if (!party.length || !audience()) return;
  const nearest = party.reduce((p, s) => (d(s.avatar, e) < d(p, e) ? s.avatar : p), party[0].avatar);
  e.face = atan2(nearest.y - e.y, nearest.x - e.x);
  if (!king(e)) return guard(e, nearest, dt);
  if (c.elapsed >= c.deadline && e.cast !== 'end') {
    c.marks.length = 0;
    c.text = 'Extinction · Finish him now';
    wind(e, 'end', 1.5, 1);
    warn('end', court, 1.5, 1, 2000);
  } else if (e.clock <= 0 && e.cast !== 'end') plan(e, party);
}
export const ringWidth = court.r / 5;
// before: the age one step earlier. A guest's slow frame can carry a wave right over somebody: they stood in between.
export function touches(h, p, age, before = age) {
  const r = d(p, h),
    x = p.x - h.x,
    y = p.y - h.y;
  if (h.type === 'lane') {
    const u = x * cos(h.angle) + y * sin(h.angle);
    return u >= 0 && u <= h.length && abs(x * sin(h.angle) - y * cos(h.angle)) <= h.r;
  }
  if (h.type === 'rings') return Math.floor(r / ringWidth) % 2 === h.parity;
  if (h.type === 'blade') return min(abs(x * cos(h.angle) + y * sin(h.angle)), abs(x * sin(h.angle) - y * cos(h.angle))) < 37;
  if (h.type === 'wave') {
    const front = age * tempo * h.speed,
      back = before * tempo * h.speed;
    return (abs(r - front) < 24 || (r > back && r < front)) && jumpHeight(p) < 18;
  }
  if (h.type === 'writ') return r > h.r;
  if (h.type === 'end' || h.type === 'shove') return true;
  return r < h.r;
}
function force(p, h, strength) {
  const u = d(p, h) || 1;
  moveEntity(p, ((p.x - h.x) / u) * strength, ((p.y - h.y) / u) * strength);
}
function hazards(step, guest = false) {
  const affected = () => (ascentRoom() ? hallAt(player) === ascentRoom() : audience() && onDais(player));
  for (let i = c.marks.length - 1; i >= 0; i--) {
    const h = c.marks[i];
    const dt = advanceMark(h, step, guest);
    const t = h.age - h.wait;
    if (t < 0) continue;
    // Only integrate the part of this frame inside a pull or push. A slow frame must not launch a hero further.
    const impulse = min(t, h.life) - max(0, t - dt);
    const lands = t < dt;
    if (t >= h.life) {
      c.marks.splice(i, 1);
      // Unless its whole life went by in this one step (a guest's slow frame): then it strikes now.
      if (impulse <= 0 || (!lands && h.type !== 'draw' && h.type !== 'shove')) continue;
    }
    if (lands && affected()) {
      gameSfx(h.type === 'draw' ? 'nullCharge' : h.type === 'wave' ? 'ashTide' : 'slam');
      if (h.type === 'shove') shakeAtLeast(5);
    }
    forEachHittable(() => {
      if (player.fallT || !affected()) return;
      if (h.type === 'draw') {
        if (d(player, h) > 12 && player.inv <= 0) force(player, h, -impulse * tempo * (166 + 18 * c.phase));
        return;
      }
      if (h.type === 'shove') {
        const id = 'brace' + curSlot.id;
        if (h[id] == null) h[id] = jumpHeight(player) >= 16 || player.inv > 0;
        if (h[id]) return;
        force(player, h, ((185 + 30 * c.phase) * impulse) / h.life);
      }
      if (!touches(h, player, min(t, h.life), max(0, t - dt))) return;
      if ((h.type !== 'writ' && h.type !== 'end' && player.inv > 0) || !hitOnce(h)) return;
      if (h.stun) {
        player.bloodDaze = state.time + h.stun;
        player.dash = 0;
      }
      hurtPlayer(
        Math.ceil((player.max * h.damage) / 100),
        0.32,
        4,
        h.stun ? 'BLOODBOUND · STUNNED' : (ascentRoom() ? 'BLACKWAKE · ' : 'HEMON · ') + h.type.toUpperCase(),
      );
    });
  }
}
function update(dt) {
  if (ascentRoom()) return runRoom(dt, reset, hazards);
  if (c.mode === 'empty') {
    if (here().length) c.mode = 'ready';
    return;
  }
  const team = living();
  if (!here().length) return reset();
  if (c.mode === 'coronation') {
    if ((c.clock -= dt) <= 0) {
      c.mode = 'ready';
      each(() => gameSfx('victory'));
    }
    return;
  }
  if (!audience()) return;
  if (!team.length) {
    if (here().every((s) => s.sim.dead)) {
      reset();
      c.mode = 'ready';
    }
    return;
  }
  c.elapsed += dt;
  watchPlayers(dt);
  for (const s of team) {
    const points = history.get(s) || [];
    if (!points.length || points[0].at < c.elapsed - 0.23) points.unshift({ x: s.avatar.x, y: s.avatar.y, at: c.elapsed });
    points.length = min(points.length, 16);
    history.set(s, points);
  }
  if (c.clock > 0 && (c.clock -= dt) <= 0) {
    c.phase++;
    raise();
  }
  hazards(dt);
}
export const hemonFight = {
  id: 'hemon',
  state: c,
  owns,
  reset,
  update,
  updateMob: act,
  kill,
  hint,
  start,
  everywhere: true,
  busy: () => audience() || c.mode === 'coronation' || !!ascentRoom(),
  hazards: () => [['Royal', c.marks]],
  syncSkip: ['marks'],
  guestTick: (dt) => hazards(dt, true),
  bar() {
    const room = hallAt(player);
    if (room && room === ascentRoom() && !c.cleared && c.alert) return guardBar(room);
    if (!onDais(player) || !audience()) return null;
    const e = getKing(),
      adds = bloodbound();
    return {
      title: 'BLOOD KING HEMON · ' + names[c.phase].toUpperCase(),
      status: (adds.length ? 'PACT · ' : '') + c.text + ' · ' + max(0, Math.ceil(c.deadline - c.elapsed)) + 's',
      angry: c.phase === 3,
      share: (3 - c.phase + (e ? e.hp / e.max : 0)) / 3,
      parts: adds.length ? adds.map((n) => ({ name: n.name, share: n.hp / n.max, color: '#ff976d' })) : undefined,
    };
  },
  status: () =>
    !atCourt(player)
      ? ''
      : hallAt(player)
        ? c.cleared
          ? c.text
          : c.alert
            ? 'Defeat the guard to open the north stair'
            : 'Cross the gold line to engage · ' + c.text
        : audience() || c.mode === 'coronation'
          ? c.text
          : hasCrown()
            ? 'Your household awaits · Bind your hearth at the throne'
            : 'Approach the chalice at the centre',
  journal: () => ({
    title: 'The Blood Court',
    text: 'Recover three brands in Blackwake Hold, then take the shroud and enter. Clear three floors and climb each north stair. Press E at the top to ascend with your party. Cleared floors stay unlocked. Drink at the chalice. Run from the pull and jump the push. A red writ demands that you leave, then return when it turns mint. Kill the royal guard to break the pact. After victory, press Home on safe ground to return.',
  }),
};
