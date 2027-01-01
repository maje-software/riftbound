// The Helix Engine. The host owns one expedition, its district relays, checkpoints and mech timelines.
import {
  helix as h,
  aboard,
  gap,
  orbit,
  uplink,
  pylons,
  checkpoint,
  roomAt,
  frames,
  elevator,
  zone,
  districtStart,
  helixWall,
  flightWindow,
  objective,
  node,
  taskText,
  quotas,
  priority,
  manual,
  commands,
  needsSweep,
  knocking,
  addressEnd,
  annihilationLead,
  inAudience,
} from '../world/helix.js';
import { hallFloor, rail } from '../world/helixPlans.js';
import { anchors, nearAnchor, voidMarks, voidHint, exposed } from '../world/voidMarch.js';
import { awardTreasure } from '../items/gear.js';
import { districtFind, trialFind } from '../items/raidTreasures.js';
import { bindShard, helixLoot, salvage } from '../items/helixLoot.js';
import { vortex, inVortex } from '../world/vortex.js';
import { breakSeals, breaking, fallLength, ripTime, unmakingTime, endgameTime } from '../world/breach.js';
import { helixLine, lastWords } from './helixVoice.js';
import { driveOrison } from './orison.js';
import { weaponReadout, systems } from '../world/orison.js';
import { pressure } from './helixDefence.js';
import { salvo } from './helixArsenal.js';
import { slots, asPlayer, player, curSlot, state } from '../core/state.js';
import { freeFlight, previewOrison, NET } from '../core/session.js';
import { eidOf } from '../core/ids.js';
import { simRng } from '../core/seed.js';
import { emit, burst, toast, announce, quake, uiChanged } from '../core/events.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { progress } from '../core/record.js';
import { teleportTo } from '../player/teleport.js';
import { hurtPlayer } from '../player/damage.js';
import { enemies } from '../world/map.js';
import { clearShapes, shape } from '../combat/shapes.js';

const unit = (e) => e.kind === 'helixMech';
const joins = (s) => aboard(s.avatar);
const crew = () => slots.filter(joins);
const living = () => crew().filter((s) => !s.sim.dead);
const exterior = () => slots.filter((s) => gap(s.avatar, uplink) < 1350 && !s.sim.dead);
const recipients = () => (h.mode === 'idle' ? exterior() : crew()).map((s) => s.id);
const say = (key) => helixLine(key, recipients());
const sound = (name) => emit({ type: 'sfx', name, to: recipients() });
const active = () => enemies.filter((e) => unit(e) && e.hp > 0 && e.model !== 10);
const machines = [
  'Kestrel',
  'Molt',
  'The Twins',
  'Cantor',
  'The Gardener',
  'Janus',
  'ORISON',
  'Riveter',
  'Needle',
  'Loom',
  'Shield generator',
];
const scale = () => 1 + 0.68 * Math.max(0, living().length - 1);
function spawn(model, pos, twin = 0) {
  const boss = model < 7;
  const base = Math.round(
    (boss ? 1.2 : model === 10 ? 1 : 1.5) *
      [38900, 52400, 35100, 64800, 72300, 83900, 167000, 1170, 825, 990, 2600][model] *
      (model === 10 ? 1 : scale()),
  );
  const hp = model === 6 ? 3 * base : base;
  const e = {
    kind: 'helixMech',
    model,
    twin,
    x: pos.x,
    y: pos.y,
    r: [57, 78, 55, 74, 70, 67, 99, 23, 22, 24, 38][model],
    hp,
    max: hp,
    boss,
    fixed: model === 10,
    name: model === 2 ? (twin ? 'Umbra' : 'Lux') : machines[model],
    hit: 0,
    slow: 0,
    stun: 0,
    flash: 0,
    anim: 0,
    face: Math.PI,
    ai: { state: model === 10 ? 'idle' : 'combat' },
    seed: simRng() * 6.28,
    phase: 0,
    morph: 0,
    casts: 0,
    cool: boss ? 2 + twin * 0.68 : 1,
    purgeIn: 5,
    healed: 0,
  };
  if (boss) e.motorAt = state.time;
  enemies.push(e);
  return e;
}
const resetClock = () =>
  Object.assign(h, {
    timer: 0,
    scoreAt: 0,
    radio: '',
    radioAt: 0,
    knocks: 0,
    wave: 0,
    strength: 0,
    reserves: 0,
    remaining: 0,
    hits: 0,
    held: 0,
    pulse: 0,
    phase: 0,
    morph: 0,
    purge: 0,
    lift: 0,
    alert: 0,
    target: 0,
    next: 0,
  });
function clearMachines() {
  clearShapes((s) => s.helix);
  for (const e of active()) {
    e.hp = 0;
    e.rewarded = true;
  }
}
function erase() {
  clearMachines();
  resetClock();
}
function saveAt(step) {
  for (const s of crew()) s.progress.helixStep = step;
}
function reset() {
  h.route = 0;
  const occupied = crew().length;
  const resume = ['district', 'lift', 'cleared'].includes(h.mode) ? h.mode : 'ready';
  if (occupied && h.mode !== 'cleared' && h.mode !== 'fall') say('wipe');
  erase();
  if (!occupied) {
    Object.assign(h, { mode: 'idle', shields: 7, step: 0, locks: 0, caches: 0 });
    for (const e of enemies)
      if (unit(e) && e.model === 10) {
        e.hp = 0;
        e.rewarded = true;
      }
  } else h.mode = h.mode === 'fall' ? 'cleared' : resume;
}
function shield() {
  const group = exterior();
  if (!group.length || !h.shields) return;
  const up = enemies.some((e) => unit(e) && e.model === 10 && e.hp > 0);
  if (up) return;
  pylons.forEach((at, i) => {
    if (h.shields & (1 << i)) spawn(10, at, i);
  });
  say('breach');
}
function ready(step) {
  erase();
  Object.assign(h, { step, mode: 'ready', locks: 0, caches: 0 });
  saveAt(step);
}
function move(pos) {
  teleportTo(pos.x, pos.y);
}
function board() {
  if (encounterActive('helix')) return fightBusyToast();
  if (!progress().skyborne && !freeFlight) return toast('WINGS REQUIRED · DEFEAT THE ANCIENT ONE');
  if (h.shields) return toast('DESTROY THE THREE SHIELD GENERATORS');
  if (h.mode === 'throne') return toast('THE ENGINE IS SPEAKING · AIRLOCK SEALED');
  if (h.mode === 'cleared' || h.mode === 'fall' || flightWindow()) return toast('AIRLOCK SEALED · WAIT FOR THE DECK TO CLEAR');
  if (h.mode === 'idle') {
    const saved = progress().helixStep || 0;
    const step = Number.isInteger(saved) && saved >= 0 && saved <= 20 ? saved : 0;
    ready(step);
    if ([5, 11, 17].includes(step) && progress().helixDistrict) h.mode = 'district';
  }
  move(h.mode === 'district' ? districtStart() : checkpoint());
  helixLine('enter', [curSlot.id]);
  toast('THE HELIX ENGINE · ' + roomAt().title.toUpperCase());
}
function leave() {
  move(orbit(uplink, Math.PI * 0.5, 180));
  if (!crew().length) reset();
}
function ascend() {
  ready(h.step + 1);
  for (const s of crew()) {
    s.progress.helixDistrict = false;
    asPlayer(s, () => move(checkpoint()));
  }
  sound('helix-lift');
  h.alert = 1.7;
}
function site() {
  return zone().sites.findIndex(
    (p, i) => gap(p, player) < 130 && (i < 2 ? !(h.locks & (1 << i)) : i === 2 ? h.locks === 3 : !(h.caches & (1 << (i - 3)))),
  );
}
function hint() {
  const anchor = nearAnchor();
  if (anchor >= 0) return voidHint(anchor);
  if (!aboard(player))
    return gap(player, uplink) < 145 ? (h.shields ? 'E · INSPECT THE SHIELD' : 'E · BOARD THE HELIX ENGINE') : '';
  if (h.mode === 'throne' && !curSlot.remote && h.timer >= 1) return 'E · SKIP ADDRESS';
  if (inAudience(player)) return '';
  if (gap(player, checkpoint()) < 88) return 'E · EVACUATE TO SKYREACH';
  if (h.mode === 'district') {
    const i = site();
    if (i >= 0) return i < 2 ? 'E · DISCONNECT RELAY' : i === 2 ? 'E · TAKE PARTY TO NEXT DECK' : 'E · OPEN SEALED CACHE';
  }
  if (h.mode === 'lift' && gap(player, elevator()) < 125) return 'E · ASCEND WITH PARTY';
  if (h.mode === 'cleared' && gap(player, elevator()) < 135) return 'E · RETURN TO SKYREACH';
  const { task } = roomAt();
  if (h.mode === 'trial' && manual(task) && h.hits < quotas[task] && gap(player, objective()) < 120)
    return 'E · ' + commands[task].toUpperCase();
  return '';
}
function interact() {
  if (!hint()) return;
  const anchor = nearAnchor();
  if (anchor >= 0) {
    const p = h.voidSites[anchor];
    if (!exposed(p)) return toast(voidHint(anchor));
    burst(p.x, p.y, '#d78fff', 48);
    return bindShard(anchor, anchors.length);
  }
  if (!aboard(player)) return board();
  if (h.mode === 'throne') return finishAddress(roomAt(), living(), true);
  if (gap(player, checkpoint()) < 88 || h.mode === 'cleared') return leave();
  if (h.mode === 'lift') return ascend();
  if (h.mode === 'trial') {
    const task = roomAt().task;
    if (task === 'vent') {
      const p = objective();
      burst(p.x, p.y, '#ffac48', 65);
      sound('helix-collapse');
      for (const e of active())
        if (gap(e, p) < 305) {
          e.hp = 0;
          e.rewarded = true;
          burst(e.x, e.y, '#ffbe63', 19);
        }
    }
    if (task === 'silence' || task === 'root') h.locks |= 1 << h.target;
    hitPad();
    return;
  }
  const i = site();
  if (i === 2) return ascend();
  if (i < 2) {
    h.locks |= 1 << i;
    sound('helix-shatter');
    announce(h.locks === 3 ? 'FAST LIFT ONLINE' : 'RELAY DISCONNECTED · ONE REMAINS');
    if (h.locks === 3) for (const s of crew()) asPlayer(s, () => awardTreasure(districtFind[zone().i]));
  } else {
    h.caches |= 1 << (i - 3);
    for (const s of crew()) asPlayer(s, () => salvage(zone().i * 2 + i - 3));
    sound('helix-puzzle');
  }
}
function guardDistrict() {
  const d = zone();
  // Guards patrol the switches, side roads and optional vaults, away from the west landing.
  for (const p of [
    ...d.sites,
    ...[
      [-1920, -450],
      [1830, 405],
      [0, -1740],
      [-1830, 1290],
      [110, 240],
      [1800, 1680],
    ].map(([x, y]) => ({ x: d.x + x, y: d.y + y })),
  ]) {
    if (helixWall(p.x, p.y, 30)) continue;
    for (let i = 0; i < 2; i++) {
      const e = spawn(7 + i, orbit(p, i * Math.PI, 45));
      e.cool += i * 0.55;
      e.patrol = { x: p.x, y: p.y };
      e.ai.state = 'idle';
    }
  }
}
function hitPad() {
  sound('helix-puzzle');
  h.hits++;
  h.held = 0;
  h.target = h.next;
  if (['root', 'silence'].includes(roomAt().task))
    for (let i = 0; i < 4 && h.locks & (1 << h.target); i++) h.target = (h.target + 1) % 4;
  h.next = (h.target + 1 + Math.floor(simRng() * 3)) % 4;
}
function trialWave(c) {
  // An objective ends its own encounter. Most rooms can be won by outmanoeuvring the defenders.
  const ranks = [
    [40, 14],
    [22, 18],
    [10, 24],
    [16, 14],
    [28, 8],
    [24, 17],
    [18, 28],
  ];
  h.strength = ranks[c.deck][c.index % 3] + 6 * (living().length - 1);
  h.locks = 0;
  h.remaining = h.reserves = h.strength;
  h.hits = 0;
  h.held = 0;
  h.target = (c.index + h.wave) % 4;
  h.next = (h.target + 1 + Math.floor(simRng() * 3)) % 4;
  h.pulse = 3.1;
  if (priority(c.task))
    for (let i = 0; i < 4; i++) {
      const model = c.task === 'firewall' ? 8 : c.task === 'thaw' ? 9 : 7 + (i % 2);
      const e = spawn(model, node(c, i));
      e.relay = i + 1;
      e.fixed = true;
      e.name = ['Mirror', 'Stasis core', 'Firewall'][[2, 4, 6].indexOf(c.deck)];
      e.hp = e.max = e.max * (c.task === 'thaw' ? 2 : 3);
      e.cool += i * 0.37;
      h.reserves--;
    }
}
// Replace fallen ranks immediately. The active limit keeps hitboxes and warning lanes legible.
function reinforce(c, guards, group) {
  const cap = [12, 11, 8, 9, 10, 8, 13][c.deck] + Math.min(3, living().length - 1);
  const guardTypes = ['778', '7789', '887', '7889', '9797', '788', '8978'][c.deck];
  if (!h.reserves || guards.length > cap * 0.6) return;
  const n = Math.min(h.reserves, cap - guards.length);
  const phase = simRng() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const slot = h.strength - h.reserves;
    h.reserves--;
    const angle = phase + (i * Math.PI * 2) / n;
    let pos = orbit(c, angle, rail(c, angle) - 95);
    // Step around the outer rail if somebody is camping this hatch.
    for (let j = 1; j <= 12; j++) {
      if (group.every((s) => gap(s.avatar, pos) > 185) && guards.every((e) => gap(e, pos) > 79)) break;
      const dir = angle + j * 0.21;
      pos = orbit(c, dir, rail(c, dir) - (j % 2 ? 170 : 71));
    }
    const e = spawn(Number(guardTypes[slot % guardTypes.length]), pos);
    e.face = Math.atan2(c.y - pos.y, c.x - pos.x);
    e.cool = 0.83 + ((i * 0.47) % 2.12);
    e.flank = angle;
    guards.push(e);
  }
  sound('helix-drone');
}
// The first audience is a projection. Spawn the combat entity only after the address.
function audience(c, group) {
  resetClock();
  h.mode = 'throne';
  h.scoreAt = state.time;
  takePlaces(c, group);
}
function takePlaces(c, group) {
  for (const [i, s] of group.entries())
    asPlayer(s, () => {
      teleportTo(c.x + 96 * (i - (group.length - 1) / 2), c.y + 168);
      faceThrone();
    });
}
// Guests predict their own facing and stride. Hold the same pose on both sides.
function faceThrone() {
  player.face = -Math.PI / 2;
  player.walkBlend = 0;
  state.moveTarget = null;
}
function speak(c, dt, party) {
  for (const s of party) asPlayer(s, faceThrone);
  h.timer += dt;
  // Each client schedules the original knocks and dialogue once on its audio clock.
  if (h.timer >= knocking[h.knocks]) quake(4 + h.knocks++ * 1.5);
  if (h.timer + 1e-8 >= addressEnd) finishAddress(c, party, false);
}
function finishAddress(c, party, skipped) {
  if (skipped) h.scoreAt = state.time - addressEnd;
  for (const s of party) s.progress.orisonHeard = true;
  h.timer = 0;
  awaken(c);
}
function awaken(c) {
  if (c.deck === 6 && c.task === 'boss' && living().some((s) => !s.progress.orisonHeard)) return audience(c, living());
  if (c.task === 'boss') {
    if (c.deck === 6 && h.mode !== 'throne') h.scoreAt = state.time - addressEnd;
    h.mode = 'battle';
    spawn(c.deck, c.deck === 6 ? c : orbit(c, c.deck === 2 ? -0.92 : 0, 196));
    if (c.deck === 2) spawn(2, orbit(c, 0.92, 196), 1);
    if (c.deck === 6) {
      quake(10);
      orisonCall('boss6');
    } else say('boss' + c.deck);
  } else {
    h.mode = 'trial';
    trialWave(c);
    if (c.index === 4) say('puzzle');
  }
  h.alert = 0;
  if (c.index !== 20) sound('helix-shift');
}
function trial(c, group, dt) {
  h.timer += dt;
  const task = c.task,
    at = objective(),
    radius = task === 'escort' ? 158 : 113;
  const touching = group.some((s) => gap(at, s.avatar) < radius);
  const guards = active();
  reinforce(c, guards, group);
  h.remaining = h.reserves + guards.length;
  if ((task === 'key' || task === 'plant') && h.hits < quotas[task]) {
    const carrier = group.find((s) => s.id === h.held);
    if (carrier && gap(at, carrier.avatar) < radius) hitPad();
    else if (h.held && !carrier) h.held = 0;
    else if (!carrier && touching) {
      h.held = group.find((s) => gap(at, s.avatar) < radius).id;
      sound('helix-puzzle');
    }
  } else if (!priority(task) && !manual(task) && h.hits < quotas[task] && touching) {
    if (task === 'echo' || task === 'rewind')
      shape({
        helix: true,
        warns: true,
        kind: 'circle',
        x: at.x,
        y: at.y,
        r: 150,
        delay: 1.85,
        share: 0.23,
        label: c.name,
        color: c.color,
      });
    hitPad();
  }
  if ((h.pulse -= dt) <= 0) {
    pressure(c, group);
    h.pulse = 6.5 - c.deck * 0.34;
  }
  if (h.hits < quotas[task] || (needsSweep(task) && h.remaining)) return;
  // Paid once for the objective itself. Debug skips and individual reinforcements carry no loot.
  for (const s of crew()) asPlayer(s, () => awardTreasure(trialFind[c.deck]));
  finishCycle(c);
}
function finishCycle(c) {
  sound('helix-shatter');
  burst(c.x, c.y, c.color, 34);
  ready(h.step + 1);
  announce('CHECKPOINT · ' + roomAt().name.toUpperCase() + ' OPEN');
}
function update(dt) {
  if (h.mode === 'idle') return shield();
  if (!crew().length) return reset();
  const party = living();
  if (!party.length) {
    // Heroes outside the expedition keep the world ticking through a raid wipe.
    if (h.mode === 'battle' || h.mode === 'trial') reset();
    return;
  }
  const c = roomAt();
  h.alert = Math.max(0, h.alert - dt);
  if (h.mode === 'district' && !h.route) {
    guardDistrict();
    h.route = 1;
  }
  if (h.mode === 'throne') return speak(c, dt, party);
  if (h.mode === 'fall') return finalTurn(c, dt, party);
  const group = party.filter((s) => gap(c, s.avatar) < c.r + 48);
  if (h.mode === 'ready' && group.some((s) => gap(c, s.avatar) < c.r * (c.task === 'boss' ? 0.66 : 0.55))) awaken(c);
  if (h.mode === 'trial' && group.length) trial(c, group, dt);
  if (h.mode === 'battle') {
    if (!group.length) {
      if ((h.timer += dt) > 5) {
        erase();
        h.mode = 'ready';
        say('wipe');
      }
      return;
    }
    h.timer = 0;
    h.lift = Math.max(0, h.lift - dt);
    if (h.purge > 0 && (h.purge = Math.max(0, h.purge - dt)) === 0) {
      sound('helix-collapse');
      quake(14);
      h.lift = 1.35;
      for (const s of party)
        if (!s.avatar.flying || s.avatar.alt < 0.12)
          asPlayer(s, () => hurtPlayer(player.max, 1, 18, 'Deck purge', true, 'set', true));
      for (const e of active()) e.purged = true;
    }
  }
}
function walk(e, p, dt, speed) {
  if (e.relay) return;
  const factor = Math.min(1, (dt * speed * (e.slow > 0 ? 0.56 : 1)) / (gap(e, p) || 1));
  const x = e.x + (p.x - e.x) * factor,
    y = e.y + (p.y - e.y) * factor;
  if (!helixWall(x, e.y, e.r)) e.x = x;
  if (!helixWall(e.x, y, e.r)) e.y = y;
}
// The host sends captions as usual. A shared timestamp lets listeners resume the recording mid-line.
function orisonCall(key) {
  h.radio = key;
  h.radioAt = state.time;
  helixLine(key, recipients(), false, true);
}
function transform(e) {
  const phase = e.phase + 1;
  if (phase > 3 || e.hp > Math.round((e.max * (4 - phase)) / 4) + 0.001) return;
  h.phase = e.phase = phase;
  h.morph = e.morph = e.morphDuration = phase === 3 ? annihilationLead : 3;
  for (const rack of systems) e[rack.key] = null;
  e.purgeIn = 4;
  e.casts = 0;
  quake(11);
  if (phase === 3) h.scoreAt = state.time;
  else sound('helix-thunder');
  orisonCall('phase' + phase);
  return phase;
}
function fireMech(e, o) {
  shape({ helix: true, owner: eidOf(e), warns: true, damage: 8, ...o });
}
function act(e, dt) {
  e.anim += dt;
  if (e.model === 10) return;
  e.flash = Math.max(0, e.flash - dt);
  const c = roomAt();
  const targets = living()
    .map((s) => s.avatar)
    .filter((p) => (e.patrol ? gap(p, e.patrol) < 845 : gap(p, c) < c.r + 48))
    .sort((a, b) => gap(a, e) - gap(b, e));
  const p = targets[0];
  if (!p) {
    if (e.patrol) {
      e.ai.state = 'idle';
      walk(e, orbit(e.patrol, e.anim * 0.65 + e.seed, 170), dt, 94);
    }
    return;
  }
  e.ai.state = 'combat';
  if (e.model === 6) {
    if (transform(e) === 3) return; // The trigger itself is frame zero of the 261-tick warning.
    if (e.morph > 0) {
      const left = e.morph - dt;
      h.morph = e.morph = e.phase === 3 && left < 1e-8 ? 0 : Math.max(0, left);
      if (!e.morph && e.phase === 3) quake(15);
      return;
    }
    if (!e.critical && e.hp <= e.max * 0.1) {
      orisonCall('critical');
      e.critical = true;
      quake(13);
    }
  }
  if ((e.model === 3 || (e.model === 6 && e.phase >= 2)) && (e.purgeIn -= dt) <= 0) {
    h.purge = 5.4;
    e.purgeIn = e.phase === 3 ? 14 : 21;
    sound('helix-alarm');
    if (e.model === 3) announce('DECK PURGE · HOLD SPACE TO FLY');
  }
  if (e.model === 6) return driveOrison(e, targets, dt, sound, walk, fireMech);
  if (e.rush > 0) {
    e.rush -= dt;
    if (e.rush <= 0) {
      const dest = orbit(e, e.heading, 785);
      e.dashTo = hallFloor(c, dest, 85) ? dest : c;
      e.jet = 0.48;
    }
  }
  if (e.jet > 0) {
    walk(e, e.dashTo, dt, 1780);
    e.jet -= dt;
    return;
  }
  if (e.enraged && (e.reboot -= dt) <= 0) {
    const twin = spawn(2, orbit(c, e.seed, 220), 1 - e.twin);
    twin.hp = twin.max * 0.32;
    e.enraged = false;
    sound('helix-shift');
  }
  if (e.model === 9 && e.healed <= e.anim) {
    const ally = active().find((q) => q !== e && q.hp < q.max && gap(q, e) < 515);
    if (ally) {
      ally.hp = Math.min(ally.max, ally.hp + Math.min(800, ally.max * 0.09));
      e.repair = { x: ally.x, y: ally.y, at: e.anim };
      burst(ally.x, ally.y, '#77ffcf', 10);
    }
    e.healed = e.anim + 4;
  }
  const d = gap(e, p);
  e.face = Math.atan2(p.y - e.y, p.x - e.x);
  if (e.model === 2 || e.model === 0 || e.model === 5) walk(e, orbit(c, e.anim * 0.53 + e.twin * Math.PI, 380), dt, 190);
  else if (e.flank !== undefined) {
    // Riveters surround the target while snipers and repair units keep separate firing lanes.
    const range = [102, 320, 408][e.model - 7];
    const post = orbit(p, e.flank + 0.25 * Math.sin(e.anim + e.seed), range);
    const destination = hallFloor(c, post, 44) ? post : orbit(p, Math.atan2(c.y - p.y, c.x - p.x), range * 0.76);
    if (gap(destination, e) > 8 && !(e.impact > e.anim)) walk(e, destination, dt, e.model === 7 ? 209 : 177);
  } else if (d > (e.model === 7 ? 98 : e.boss ? 230 : 351)) walk(e, p, dt, e.boss ? 91 : 155);
  if ((e.cool -= dt) > 0) return;
  // Record the first strike's real warning interval and world coordinates for both renderers.
  let first = Infinity;
  const cast = (o) => {
    if (o.delay < first) {
      first = o.delay;
      e.impact = e.anim + first;
      e.strike = { x: o.x, y: o.y, a: o.a, kind: o.kind, delay: first, at: state.time };
    }
    fireMech(e, o);
  };
  salvo(e, targets, cast, sound, (model) => {
    if (active().length < 6) spawn(model, orbit(c, simRng() * 6.28, 430));
  });
  e.cool = e.boss ? (e.enraged ? 2.3 : 3.45 + simRng() * 1.29) / 1.2 : (3.2 + simRng() * 1.2) / 1.3;
}
// Only the host advances the shared clock. Camera shots, the score and captions read the same time on every client.
function finalTurn(c, dt, party) {
  const from = h.timer;
  // End jumps, wing flight and projectiles on the next encounter tick, outside damage resolution.
  if (!from) takePlaces(c, party);
  for (const s of party) asPlayer(s, faceThrone);
  h.timer += dt;
  const crossed = (at) => from < at && h.timer >= at;
  for (const [at, key] of lastWords) if (crossed(at)) helixLine(key, recipients(), true, true);
  for (const at of breaking) if (crossed(at)) sound('helix-fracture');
  if (crossed(ripTime)) sound('helix-thunder');
  if (crossed(unmakingTime)) sound('helix-abyss');
  if (crossed(endgameTime)) sound('helix-knock');
  if (h.timer < fallLength) return;
  h.mode = 'cleared';
  h.timer = 0;
  announce('THE SECOND BREACH · THE UNMAKING IS MARKED ON YOUR MAP');
}
function kill(e) {
  burst(e.x, e.y, '#a5efff', 18);
  if (e.model === 10) {
    h.shields &= ~(1 << e.twin);
    sound('helix-shatter');
    if (!h.shields) say('shield');
    return;
  }
  if (e.relay && h.mode === 'trial' && !(h.locks & (1 << (e.relay - 1)))) {
    h.locks |= 1 << (e.relay - 1);
    hitPad();
    if (roomAt().task === 'thaw') {
      const drone = spawn(7, e);
      drone.flank = (e.relay * Math.PI) / 2;
    }
  }
  if (!e.boss) return;
  const twin = active().find((q) => q.boss);
  if (twin) {
    twin.enraged = true;
    twin.reboot = 18;
    announce('TWIN REBOOT · 18 SECONDS');
    return;
  }
  if (e.model === 6 && h.mode !== 'battle') return;
  const deck = e.model,
    district = deck % 2 === 1;
  finishGuardian(deck, district, e);
  for (const s of crew())
    asPlayer(s, () => {
      progress().helixDistrict = district;
      progress().helixStep = deck === 6 ? 0 : district ? h.step : h.step + 1;
      helixLoot(deck);
      uiChanged('frontRefresh');
    });
}
// The cinematic changes the world. Only a real kill above grants loot and records a clear.
function finishGuardian(deck, district, pos) {
  erase();
  h.mode = deck === 6 ? 'fall' : district ? 'district' : 'lift';
  h.route = 0;
  h.alert = 4;
  h.fallX = pos.x;
  h.fallY = pos.y;
  sound('helix-collapse');
  if (deck !== 6) say('kill' + deck);
  else if (!h.unsealed) {
    // Commit the change on the lethal blow. Saving or disconnecting during the film cannot undo the kill.
    breakSeals();
    for (const s of slots) {
      if (joins(s)) continue;
      asPlayer(s, () => {
        // A player exploring the other side of the world did not choose to jump into a new pit.
        if (!state.dead && !player.alt && inVortex(player.x, player.y, player.r)) {
          teleportTo(vortex.x, vortex.y + vortex.ry + 76);
        }
        toast('ORISON HAS FALLEN · THE RIFT IS OPEN');
      });
    }
  }
}

// Solo development session with its own campaign key. Seek the real encounter, including its normal phase gate.
function audition(at, final) {
  erase();
  Object.assign(h, { step: 20, mode: 'ready', shields: 0, locks: 0, caches: 0, route: 0 });
  player.godMode = true;
  const c = roomAt();
  if (!final && at < addressEnd) {
    audience(c, [curSlot]);
    h.timer = at;
    h.knocks = knocking.filter((t) => t < at).length;
  } else {
    takePlaces(c, [curSlot]);
    h.mode = 'battle';
    const e = spawn(6, c);
    if (final) {
      e.phase = 2;
      e.hp = e.max / 4;
      transform(e);
      h.morph = e.morph = Math.max(0, annihilationLead - at);
      h.radioAt -= at;
    } else if (at === addressEnd) orisonCall('boss6');
  }
  h.scoreAt = state.time - at;
}

export function debugHelix({ id, at, final }) {
  if (!state.started || state.dead || state.downed) return;
  const report = (message) => emit({ type: 'ui', what: 'debugResult', message });
  if (player.fallT || player.voyage || player.shaftUntil) return report('Finish travelling first.');
  if (previewOrison && NET.role === 'solo' && id === 'audition') {
    if (Number.isFinite(at) && at >= 0 && at <= 425) audition(at, final);
    return;
  }
  if (id === 'cycle') {
    if (curSlot.remote) return report('Only the host can advance the raid.');
    if (!aboard(player) || h.mode !== 'trial') return report('Enter an active Helix trial first.');
    clearMachines();
    finishCycle(roomAt());
  } else if (id === 'ending' || id === 'throne' || id === 'replay') {
    if (curSlot.remote) return report('Only the host can move the raid.');
    if (h.mode === 'fall' || h.mode === 'throne') return report('Wait for the cinematic to finish.');
    if (encounterActive('helix')) return report('Finish the other encounter first.');
    if (!aboard(player) && crew().length) return report('Join the active expedition first.');
    if (h.mode === 'idle') reset();
    Object.assign(h, { step: 20, shields: 0, locks: 0, caches: 0, route: 0 });
    if (id === 'replay') {
      // Force this audience only. Keep the saved checkpoint and normal retry behaviour.
      erase();
      const group = living();
      if (!aboard(player)) group.push(curSlot);
      audience(roomAt(), group);
    } else if (id === 'throne') {
      // Leave everyone's saved checkpoint and first audience intact.
      erase();
      h.mode = 'ready';
      const group = crew();
      if (!aboard(player)) group.push(curSlot);
      for (const s of group) asPlayer(s, () => move(checkpoint()));
      toast('GOD MACHINE · APPROACH THE THRONE');
    } else {
      if (!aboard(player)) move(checkpoint());
      finishGuardian(6, false, roomAt());
    }
  } else if (id === 'rim') {
    if (!h.unsealed || !vortex.ready) return report('Unlock the endgame first.');
    if (inAudience(player) || (aboard(player) && h.mode === 'battle')) return report('Finish the encounter first.');
    if (!aboard(player) && encounterActive('helix')) return report('Finish the other encounter first.');
    const leaving = aboard(player);
    teleportTo(vortex.x, vortex.y + vortex.ry + 76);
    if (leaving && !crew().length) reset();
    toast('THE UNMAKING · SOUTH RIM');
  } else return;
  state.talentsPaused = false;
  uiChanged('frontClose');
}
export const helixFight = {
  id: 'helix',
  state: h,
  joins,
  suspended: () => inAudience(player),
  guestTick() {
    if (inAudience(player)) faceThrone();
  },
  cage: () => (h.mode === 'battle' && aboard(player) ? roomAt() : null),
  owns: unit,
  // The final chamber is wider than the guest's normal actor replication range.
  everywhere: (e) => e.boss,
  busy: () => h.mode !== 'idle',
  loud: () => h.mode === 'battle' || h.mode === 'trial',
  reset,
  update,
  updateMob: act,
  kill,
  hint,
  start: interact,
  bar() {
    if (!aboard(player) || h.mode !== 'battle') return;
    const list = active().filter((e) => e.boss);
    if (!list.length) return;
    const e = list[0],
      title = roomAt().name.toUpperCase();
    return {
      title,
      helix: true,
      status:
        h.purge > 0
          ? 'WINGS · HOLD SPACE'
          : e.model === 6
            ? e.critical
              ? 'ANNIHILATION · OVERLOAD'
              : frames[e.phase]
            : e.enraged
              ? 'REBOOT ' + Math.ceil(e.reboot)
              : roomAt().title.toUpperCase(),
      share: list.reduce((v, q) => v + q.hp, 0) / (e.max * (e.model === 2 ? 2 : 1)),
      angry: roomAt().color,
      parts:
        e.model === 6
          ? weaponReadout(e, state.time)
          : e.model !== 2
            ? []
            : list.map((q) => ({ name: q.name, share: q.hp / q.max, color: q.twin ? '#f0a8fa' : roomAt().color })),
    };
  },
  marks() {
    if (!aboard(player))
      return [
        ...voidMarks(),
        [uplink.x, uplink.y, '#88ffff', 6, '!', 'The Helix Engine'],
        ...pylons.filter((_, i) => h.shields & (1 << i)).map((p) => [p.x, p.y, '#ff5577', 4]),
      ];
    const exit = checkpoint();
    const marks = [[exit.x, exit.y, '#7df7ff', 4]];
    if (h.mode !== 'trial' || h.hits < quotas[roomAt().task]) {
      const goal = objective();
      marks.unshift([goal.x, goal.y, '#ffda65', 5]);
    }
    return marks;
  },
  names: () => [[uplink.x, uplink.y, 'THE HELIX ENGINE', '#75ffff']],
  status: () =>
    aboard(player)
      ? taskText()
      : gap(player, uplink) < 1200
        ? h.shields
          ? 'Break the shield generators'
          : 'Board at the central iris'
        : '',
  journal: () => ({
    title: 'The Helix Engine',
    text: h.unsealed
      ? 'ORISON has fallen. The Unmaking has opened in the Shadow zone. Look for a violet spiral on the surface map. Hunt the horrors along the old roads.'
      : 'Fly east and slightly south from Skyreach Sanctum. Break three generators to board. Raid seven decks and three open districts. The machine remembers every room you clear.',
  }),
};
