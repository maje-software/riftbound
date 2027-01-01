// Pose tracks for the six hero rigs. Local +x faces the target. All clocks are in simulation seconds.
import { nearHole } from '../world/caves.js';
import { shaftDepth, JUMP_TIME } from '../world/air.js';
import { GAIT } from '../core/constants.js';
import { heldForm, loadShot, twoHanded } from '../items/loadout.js';
import { LOOSE, bowFrame } from './castArt.js';
import { balance, breathing, movement } from './kinematics.js';

const tracks = {
  warrior: ['cleave', 'crush', 'rally', 'brace', 'rush', 'cleave', 'rally', 'crush'],
  ranger: ['nock', 'salvo', 'whistle', 'brace', 'nock', 'salvo', 'salvo', 'salvo'],
  shadowstalker: ['throw', 'veil', 'scatter', 'recall', 'cross', 'scatter', 'recall', 'cross'],
  mage: ['bolt', 'wave', 'crush', 'brace', 'rush', 'wave', 'invoke', 'invoke'],
  necromancer: ['bolt', 'wave', 'invoke', 'recall', 'rally', 'invoke', 'recall', 'invoke'],
  hemomancer: ['bolt', 'stream', 'brace', 'wave', 'rally', 'invoke', 'wave', 'invoke'],
};
const legend = {
  sword: 'cleave',
  hammer: 'crush',
  axe: 'cleave',
  staff: 'wave',
  skull: 'invoke',
  bow: 'nock',
  crossbow: 'nock',
  gun: 'nock',
  knives: 'scatter',
  chalice: 'wave',
};
const mix = (a, b, k) => a + (b - a) * k;
function ease(t, from, to) {
  const f = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return f * f * (3 - 2 * f);
}
function angleBetween(a, b, k) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
}
function track(id, cue) {
  if (id === 'warrior' && cue?.impact) return 'shoulder';
  if (cue?.slot === 5 && legend[cue.weapon]) return legend[cue.weapon];
  if (id === 'shadowstalker' && cue?.slot === 0 && cue.close) return 'cross';
  return tracks[id]?.[cue?.slot];
}
const sharedMotion = ['x', 'y', 'lean', 'lift', 'reach', 'spread', 'freeX', 'freeY', 'second', 'guard', 'wind'];

export function gesture(a, t, pose, dead, cue, ride) {
  const id = a.classId || 'warrior',
    form = heldForm(a.look?.mainhand, id),
    ranger = id === 'ranger',
    rogue = id === 'shadowstalker',
    warrior = id === 'warrior',
    portrait = a.posedForPortrait || a.portraitStill,
    swordAge = Math.max(0, 0.24 - (a.swordSwing || 0)),
    shotAge = t - (a.bowAt ?? -10);
  if (!cue && !portrait) {
    if (ranger && shotAge >= 0 && shotAge < 0.35) cue = { age: shotAge, slot: 0, aim: a.bowAim };
    else if (!ranger && swordAge < 0.24) cue = { age: swordAge, slot: 0, aim: a.swordAim, close: true };
  }
  if (dead) cue = null;
  const age = cue?.age ?? 2,
    slot = cue?.slot,
    ult = slot === 7,
    move = track(id, cue),
    duration = ult ? 0.91 : cue?.finisher ? 0.47 : slot === 0 ? 0.34 : move === 'stream' ? 0.92 : 0.56,
    focus = 1 - ease(age, duration * 0.63, duration),
    resting =
      Number.isFinite(ride?.face) &&
      !cue &&
      t - Math.max(a.foughtAt ?? -Infinity, a.bowAt ?? -Infinity, a.castAt ?? -Infinity) > 4.3,
    targetFace = resting ? ride.face : angleBetween(a.face || 0, cue?.aim ?? a.face ?? 0, focus),
    drift = movement(a, t, targetFace, focus > 0.02, portrait),
    { face, dir } = drift,
    local = Math.atan2(Math.sin(face), Math.abs(Math.cos(face))),
    speed = dead ? 0 : Math.min(1, a.walkBlend || 0),
    run = a.mount || a.fallT ? 0 : speed * (1 - ease(a.alt || 0, 0, 0.3)) * (1 - drift.dash),
    // The seat (drawMount) already follows the actual spine. Only the upper body counters the canter.
    saddle = ride ? -Math.sin(ride.phase - 0.56) * 1.32 * ride.gait : 0,
    phase = (a.walkCycle || 0) * GAIT,
    step = run * Math.cos(phase),
    dx = dir * drift.dx,
    dy = drift.dy,
    breath = breathing(a, t);
  // At each contact the mass settles over the support foot, then rises into passing.
  const settle = Math.cos(2 * phase - 0.74) * run,
    bob = run * 0.94 - settle * 1.66,
    rest = (1 - run) * (1 - focus);
  const rig = {
    face,
    dir,
    run,
    phase,
    step,
    dx,
    dy,
    rest,
    breath,
    wind: speed + focus * 0.24 + (a.alt > 0 ? 0.32 : 0),
    saddle,
    ride,
    focus,
    swing: Math.max(0, 1 - age / (slot === 0 ? 0.24 : duration)),
    lean: run * dx * (rogue ? 0.24 : warrior ? 0.14 : 0.17) + step * 0.052,
    x: run * dx * 1.8,
    y: -bob - saddle + breath * 0.85,
    reach: 0,
    lift: 0,
    spread: 0,
    freeX: step * 7,
    freeY: -3 * run,
    second: 0,
    angle: dir === 1 ? pose : Math.PI - pose,
    flash: 0,
    form,
    twoHanded: !ranger && twoHanded(a.look?.mainhand),
    guard: 0,
    cast: move,
    offFlash: 0,
    chop: cue?.finisher || move === 'crush',
    drawing: false,
    hide: 0,
  };
  // In the local frame the lead hand is always on the right. A ready blade
  // clears the boots even when the pointer crosses the hero or points south.
  if (!portrait && form !== 'bow') {
    const { angle, tilt } = guardPosition(rig);
    rig.angle = angle + Math.sin(face) * tilt + step * 0.064 + breath * 0.026;
    rig.guard = 1;
  } else if (ranger && !portrait) {
    rig.angle = local + 0.025 * breath + step * 0.11;
  }
  if (rogue && !portrait) {
    rig.y += 2.7;
    rig.lean += 0.11;
    rig.spread = 1.9;
  }
  if (ranger) rig.bow = bowFrame(10);
  if (focus && move) {
    // The skill leads with the shoulders, then yields to the swing already in
    // progress. Keep the actual attack's facing, contact flashes and bow release.
    const skill = cue.skill;
    const blend = skill ? 1 - ease(skill.age, 0.08, 0.17) : 0;
    const lead = blend && { ...rig, cast: track(id, skill) };
    stroke(a, rig, cue, local);
    if (lead) {
      stroke(a, lead, skill, local);
      for (const key of sharedMotion) rig[key] = mix(rig[key], lead[key], blend);
      // Both angles already start at the same local grip. Picking a new shortest
      // arc each frame can flip a southward cleave as it crosses the raised blade.
      if (!ranger) rig.angle = mix(rig.angle, lead.angle, blend);
      if (blend > 0.5) rig.cast = lead.cast;
    }
  }
  return finish(a, t, rig, drift, dead, portrait, cue);
}

function stroke(a, rig, cue, local) {
  const { form, dir, cast: move, step, run, focus } = rig;
  const { age, slot } = cue;
  const id = a.classId || 'warrior',
    warrior = id === 'warrior',
    ranger = id === 'ranger',
    rogue = id === 'shadowstalker',
    ult = slot === 7,
    cast = age / (ult ? 1.63 : 1),
    gather = ease(cast, 0, 0.09) * (1 - ease(cast, 0.09, 0.17)),
    drive = ease(cast, 0.083, 0.16) * (1 - ease(cast, 0.2, 0.45)),
    thrust = ease(cast, 0, 0.053) * (1 - ease(cast, 0.074, 0.26)),
    rebound = ease(cast, 0.08, 0.15) * (1 - ease(cast, 0.15, 0.31));
  // Anticipation, impulse and overshoot are separate channels. The wrists follow
  // the weapon track; the pelvis and the second hand can lead or lag that motion.
  let target = rig.angle,
    weight = 0,
    sink = 0;
  switch (move) {
    case 'cleave': {
      if (rig.twoHanded && form !== 'sword' && !cue.finisher) {
        // Both hands load the haft over the shoulder, followed by a short stop at impact.
        const cut = ease(cast, 0.042, 0.156);
        const checked = 1 - ease(cast, 0.18, 0.32);
        target = local - 0.96 - 0.31 * gather + 1.51 * cut;
        weight = 1.5 * cut * checked - 0.73 * gather;
        sink = 5 * cut * checked - 2.7 * gather;
        rig.reach = 6 * cut * checked;
        rig.spread = 3.9 * gather + 2 * cut;
        rig.lift = -6 * gather;
        rig.flash = Math.sin(Math.PI * ease(cast, 0.047, 0.198));
        break;
      }
      if (cue.finisher) {
        // Third swing: load the back foot, hammer downward and hold the landing.
        const chop = ease(cast, 0.058, 0.172),
          hold = 1 - ease(cast, 0.23, 0.47);
        target = local - 1.14 - 0.29 * gather + chop * 2.16;
        weight = 1.71 * chop * hold - gather * 0.94;
        sink = 5 * chop * hold - 3.3 * gather;
        rig.spread = 3.7 * hold;
        rig.freeX = -11 * chop * hold;
        rig.freeY = -17 * gather;
        rig.lift = -6 * gather;
        rig.reach = 7 * chop * hold;
        rig.flash = Math.sin(Math.PI * ease(cast, 0.04, 0.222));
        break;
      }
      const side = (a.swingSide || 1) * dir;
      const arc = 2 * ease(cast, 0.026, 0.214) - 1;
      target = local + side * arc * 1.08;
      weight = drive * 1.22 - 0.63 * gather;
      sink = drive * 3;
      rig.spread = 3 * drive;
      rig.freeX = -10 * weight;
      rig.freeY = -11 * gather;
      rig.flash = Math.sin(Math.PI * ease(cast, 0.025, 0.23));
      break;
    }
    case 'cross':
    case 'scatter':
    case 'throw': {
      const cross = move === 'cross',
        cut = ease(cast, 0.018, 0.143),
        second = ease(cast, 0.081, 0.222),
        release = cross ? cut : thrust;
      weight = 1.35 * release - 0.36 * (1 - cut);
      sink = 3 * release + 2 * second;
      target = cross ? local + mix(-1.18, 0.87, cut) : local - 0.68 + thrust * 0.96;
      rig.reach = release * 8;
      rig.spread += release * 4;
      rig.freeX = cross ? 33 * second : move === 'scatter' ? -14 * release : -9 * release;
      rig.freeY = cross ? 3 - 21 * second : -9 * release;
      rig.second = cross ? second : 0;
      if (move === 'scatter') {
        const vault = Math.sin(Math.PI * ease(cast, 0.04, 0.29));
        sink -= 11 * vault;
        rig.reach += 7 * vault;
        rig.freeX -= 7 * vault;
        rig.spread += 4 * vault;
        rig.lean -= 0.39 * vault;
      }
      rig.offFlash = cross ? Math.sin(Math.PI * second) : 0;
      rig.flash = cross ? Math.sin(Math.PI * cut) : 0;
      if (move === 'throw') rig.hide = ease(cast, 0.02, 0.056) * (1 - ease(cast, 0.135, 0.244));
      break;
    }
    case 'nock':
    case 'salvo': {
      const high = move === 'salvo',
        draw = slot === 0 ? age : cast - (high ? 0.09 : 0.016);
      const kind = a.look?.mainhand?.weapon;
      if (kind === 'crossbow' || kind === 'gun') {
        const gun = kind === 'gun',
          { wind, floor } = loadShot(kind),
          fired = draw - wind;
        const kick = ease(fired, 0, 0.025) * (1 - ease(fired, 0.025, 0.16));
        // Finish the reload before even the fastest hasted follow-up.
        const reload = Math.sin(Math.PI * ease(fired, 0.045, floor - wind));
        const grip = 18 - kick * (gun ? 7 : 4);
        rig.bow = { grip, hand: grip - 15 + 6 * reload, hold: 1 - ease(draw, 0.25, 0.33), fired, kick, reload };
        rig.drawing = draw >= 0 && draw < 0.33;
        target = (high ? mix(local, -1.1, ease(cast, 0, 0.1)) : local) - kick * (gun ? 0.25 : 0.11) + reload * 0.12;
        rig.lift = -3 - (high ? 10 : 0) + reload * 3;
        rig.lean += 0.088 * kick;
        weight = 0.65 * kick - 0.18;
        sink = reload * 2;
        break;
      }
      rig.bow = bowFrame(draw);
      rig.drawing = draw >= 0 && draw < 0.3;
      const { pull, kick } = rig.bow;
      target = high ? mix(local, -1.13, ease(cast, 0, 0.123)) : local;
      target -= kick * 0.31;
      rig.lift = -2.4 * pull - (high ? 11 * ease(cast, 0, 0.123) : 0);
      rig.spread = 3.3 * pull;
      weight = -0.78 * pull + 0.72 * kick;
      const release = Math.sin(Math.PI * ease(draw, LOOSE, 2 * LOOSE));
      sink = pull * 2.1 - release * 1.42;
      rig.lean -= 0.063 * pull;
      rig.reach += 3.2 * release;
      rig.wind += release * 0.6;
      break;
    }
    case 'crush': {
      target = -0.5 - 0.91 * gather + 1.05 * drive;
      weight = 1.42 * drive - 0.82 * gather;
      sink = 6.2 * drive - 2.8 * gather;
      rig.spread = 4 * drive;
      rig.reach = 7 * drive;
      rig.lift = -10 * gather;
      rig.freeX = -9 * drive;
      rig.freeY = -19 * gather;
      rig.flash = warrior ? Math.sin(Math.PI * ease(cast, 0.085, 0.207)) : 0;
      break;
    }
    case 'whistle':
    case 'brace':
    case 'veil': {
      const fold = ease(cast, 0, 0.074) * (1 - ease(cast, 0.22, 0.42));
      weight = -0.38 * fold;
      sink = (move === 'veil' ? 6.8 : 3.8) * fold;
      target = mix(target, ranger ? 0.36 : -0.9, fold);
      rig.freeX = 14 * fold;
      rig.freeY = -(move === 'whistle' ? 23 : 13) * fold;
      rig.spread = 2.8 * fold;
      break;
    }
    case 'shoulder': {
      const strike = ease(age, 0, 0.097),
        recoil = ease(age, 0.096, 0.19),
        retire = ease(age, 0.17, 0.39);
      weight = (1.47 + 0.42 * strike - 2 * recoil) * (1 - retire);
      sink = 6 * (1 - retire) - 5 * Math.sin(strike * Math.PI);
      rig.freeX = 18 * (1 - recoil);
      rig.freeY = -6 * (1 - retire);
      rig.reach = 6 + 8 * strike - 11 * recoil;
      rig.lift = -20 * strike * (1 - retire);
      rig.spread = 6.3 * (1 - retire);
      rig.flash = Math.sin(Math.PI * ease(age, 0.01, 0.21));
      target = local + 0.67 - 2.03 * strike + recoil * 0.53;
      break;
    }
    case 'rush':
      if (warrior) {
        const brace = ease(age, 0, 0.05) * (1 - ease(age, 0.35, 0.49));
        weight = 1.43 * brace;
        sink = 6.5 * brace;
        rig.freeX = 21 * brace;
        rig.freeY = -5 * brace;
        rig.spread = 3.8 * brace;
        rig.reach = -7 * brace;
        rig.wind += 0.83 * brace;
        target = local + 0.67 * brace;
        break;
      }
      weight = 1.5 * thrust;
      sink = thrust * 4.1;
      rig.freeX = -10 * thrust;
      rig.reach = 9 * thrust;
      target = local + 0.15;
      break;
    case 'rally':
    case 'invoke':
    case 'recall': {
      const pull = move === 'recall',
        spread = move === 'invoke';
      const raise = pull ? thrust : ease(cast, 0.033, 0.133) * (1 - ease(cast, 0.3, 0.56));
      weight = (pull ? 0.7 : -0.61) * raise + 0.26 * gather;
      sink = 3.8 * gather - (ult ? 7 : 3) * raise;
      target = mix(target, pull ? local : spread ? -0.81 : -1.27, raise);
      rig.reach = (pull ? 12 : 7) * raise;
      rig.lift = -(ult ? 16 : 9) * raise;
      rig.freeX = (pull ? 11 : -11) * raise;
      rig.freeY = -(spread ? 32 : 20) * raise;
      rig.spread = 3 * raise;
      if (spread) {
        const lift = Math.sin(Math.PI * ease(cast, 0.031, 0.443));
        sink -= (ult ? 12 : 5) * lift;
        rig.wind += 0.75 * lift;
        rig.lean -= 0.08 * lift;
      }
      break;
    }
    case 'stream':
    case 'bolt':
    case 'wave': {
      const channel = move === 'stream',
        force = channel ? 0.8 + 0.17 * Math.sin(age * 21) : thrust;
      weight = force - rebound * 0.65;
      sink = 1.2 * force + 2 * rebound;
      target = local + (id === 'hemomancer' ? 0 : 0.23) - 0.37 * rebound;
      rig.reach = force * 10 - 2 * rebound;
      rig.freeX = move === 'wave' ? 19 * force : -9 * force;
      rig.freeY = -(channel ? 18 : 11) * force;
      rig.spread = force * 2.8;
      // Siphon with the chalice raised, rake downward with necromancy, fan out a mage's free hand.
      if (id === 'hemomancer') {
        rig.lift = -7 * force - (channel ? 3 * Math.sin(15 * age) : 0);
        if (channel) rig.lean += 0.08 * Math.sin(9 * age);
        rig.freeX += 18 * force;
        rig.freeY -= 5 * force;
        target -= 0.22 * force;
      } else if (id === 'necromancer') {
        target += 0.6 * rebound - 0.66 * force;
        rig.freeX -= 3 * force;
        rig.freeY -= 12 * force;
      } else if (id === 'mage') {
        rig.lift = -4 * force;
        rig.freeY -= 9 * force;
        rig.freeX -= 6 * rebound;
      }
      break;
    }
  }
  // The second blade follows through after the leading edge passes the target.
  if (warrior && move === 'cleave' && a.look?.offhand?.weapon) {
    const cut = ease(age, 0.075, 0.235);
    rig.second = Math.sin(Math.PI * cut);
    rig.offFlash = rig.second;
    rig.freeX += rig.second * 16;
    rig.freeY -= rig.second * 10;
  }
  rig.x += 3.5 * weight * focus;
  rig.y += sink * focus;
  rig.lean += 0.21 * weight * focus;
  const pullIn = move === 'shoulder' ? 1 : ease(age, 0, rogue || warrior ? 0.043 : 0.033);
  // Bring the first frame in from the resting grip, then keep the live aim
  // through the contact beat and blend the recovery back onto locomotion.
  rig.guard *= 1 - focus * pullIn;
  rig.angle = angleBetween(rig.angle, target, focus * pullIn);
  rig.spread = mix(rogue ? 1.9 : 0, rig.spread, focus);
  rig.freeX = mix(step * 7, rig.freeX, focus);
  rig.freeY = mix(-3 * run, rig.freeY, focus);
  rig.second *= focus;
  rig.reach *= focus;
  rig.lift *= focus;
}
// Lead hand offsets measured from the belt. Mirroring happens once at the root.
const guards = {
  sword: { angle: -0.66, tilt: 0.15, x: 18, y: -7 },
  haft: { angle: -0.48, tilt: 0.15, x: 13, y: -8 },
  axe: { angle: -0.48, tilt: 0.15, x: 18, y: -8 },
  staff: { angle: -0.93, tilt: 0.08, x: 24, y: -7 },
  chalice: { angle: 0, tilt: 0.15, x: 23, y: -7 },
  knives: { angle: 0.02, tilt: 0.15, x: 21, y: -5 },
  stock: { angle: -0.17, tilt: 0.15, x: 18, y: -7 },
};
function guardPosition({ form, twoHanded }) {
  if (twoHanded) return form === 'axe' ? guards.axe : guards.haft;
  if (form === 'staff' || form === 'skull') return guards.staff;
  if (form === 'gun' || form === 'crossbow') return guards.stock;
  if (form === 'knives' || form === 'chalice') return guards[form];
  if (form === 'axe') return guards.axe;
  return guards.sword;
}
// What every pose gets at the end, whichever track it came from: balance, the grip of weapons at rest, room for the build.
function finish(a, t, rig, drift, dead, portrait, cue) {
  balance(a, t, rig, drift, dead, portrait);
  if (rig.ride) {
    const { dir, phase, gait, land, spring } = rig.ride;
    // The hips stay in the saddle while the chest rolls through the stride and can twist to shoot behind.
    rig.x *= 0.48;
    rig.y *= 0.62;
    rig.lean =
      0.7 * rig.lean +
      (rig.ride.vertical ? Math.sin(phase) * gait * 0.17 : dir) *
        rig.dir *
        (0.04 + gait * (0.14 + 0.055 * Math.cos(phase - 0.83)) + land * 0.11 + spring * 0.14) *
        (1 - rig.focus * 0.8);
  }
  const lastFight = Math.max(a.foughtAt ?? -Infinity, a.bowAt ?? -Infinity, a.castAt ?? -Infinity);
  // Put away: carried on the back or at the belt.
  rig.stored = !portrait && !dead && !a.fallT && !cue && !rig.focus && !(a.swordSwing > 0) && t - lastFight > 4.3;
  if (rig.bow && !rig.stored) {
    const { bow } = rig,
      stock = ['gun', 'crossbow'].includes(a.look?.mainhand?.weapon);
    // Keep both palms on the weapon between casts. Release the string only for the recoil.
    if (stock && !rig.drawing) Object.assign(bow, { grip: 18, hand: 3, reload: 0 });
    else if (!stock && !rig.drawing) bow.hand = bow.grip + bow.string;
    if (!rig.drawing || stock || bow.burst === undefined || bow.hold < 0.01) bow.hold = 1;
    rig.drawing = true;
    rig.reach = 0;
    if (rig.ride && !stock) rig.gripX = 5; // Keep the bow clear of the rider’s face.
  }
  // Preserve the foot contact and hitbox. Raise the belt to make space for the cuirass.
  const lift = a.raceId === 'stonekin' ? 1.3 : a.bodyId === 'female' ? 3 : 2.3;
  rig.y -= lift;
  rig.lift -= lift;
  const across = a.raceId === 'stonekin' ? 1.4 : a.raceId === 'dreadborn' ? 1.15 : a.raceId === 'sylvan' ? -0.8 : 0;
  if (!rig.twoHanded && !rig.drawing) rig.freeX -= 1.8 + across;
  if (rig.guard && !rig.bow) {
    // Pivot at the hand in a guard, then blend onto the actual reach of the attack.
    const { x, y } = guardPosition(rig);
    rig.gripX = (rig.x + x - 15 * Math.cos(rig.angle)) * rig.guard;
    rig.gripY = (y + 4 - 15 * Math.sin(rig.angle) + 0.7 * rig.step) * rig.guard;
    if (a.classId === 'shadowstalker') {
      rig.freeX -= 3 * rig.guard;
      rig.freeY -= 7 * rig.guard;
    }
  }
  // Roll the shoulders over the knees. Release both shins just before landing.
  const overHole = a.jumpT && !a.flipAt && !rig.ride && nearHole(a);
  if (!dead && !portrait && a.dive?.stand) {
    const { wait, vx, stride } = a.dive;
    const facing = vx ? Math.sign(vx) : a.x > a.dive.x ? -1 : 1;
    const pace = Math.min(1, Math.abs(vx) / 217);
    Object.assign(rig, {
      stored: true,
      drawing: false,
      fall: 0,
      guard: 0,
      dir: facing,
      face: facing > 0 ? 0.65 : Math.PI - 0.65,
      step: Math.sin(stride * 0.085) * pace,
      run: pace,
      phase: stride * 0.085,
      dx: 1,
      dy: 0,
      x: 0,
      y: wait * 46 + 1.35 * Math.sin(t * 3),
      lean: wait * 2 + 0.13 * pace,
      yaw: 0.72,
    });
  } else if (!dead && !portrait && (a.dive || overHole)) {
    const jump = a.dive?.to >= 0 ? Math.sin((Math.PI * a.dive.time) / a.dive.duration) : 1;
    const curl = a.dive ? jump * ease(a.diveT, 0, 0.56) * ease(shaftDepth(a), 0.97, 0.63) : ease(a.jumpT / JUMP_TIME, 0.04, 0.47);
    Object.assign(rig, {
      curl,
      dir: 1,
      face: 1.3,
      stored: true,
      drawing: false,
      guard: 0,
      step: 0,
      rest: 0,
      run: 0,
      lean: 0.12 * curl,
      yaw: 0.26,
      look: 0.4 * curl,
      x: -1.3 * curl,
      y: 3 * curl,
    });
  }
  if (a.voyage?.swim && !dead && !portrait) {
    const { heading, stroke } = a.voyage;
    const dir = Math.cos(heading) < 0 ? -1 : 1;
    Object.assign(rig, {
      dir,
      face: dir < 0 ? 2.75 : 0.39,
      swim: stroke,
      stored: true,
      guard: 0,
      drawing: false,
      run: 0,
      fall: 0,
      lean: 0.1,
      yaw: 0.83,
      breath: 0,
      rest: 0,
      x: 0,
      y: 1.4 * Math.sin(stroke),
      look: 0.48,
      step: 0,
    });
  }
  if (a.ropeRide && !dead) {
    // Face the strand, tuck the weapon away and let the weight hang below the hands.
    Object.assign(rig, {
      dir: 1,
      face: 0.35,
      stored: true,
      drawing: false,
      guard: 0,
      lean: -0.11,
      yaw: 0.85,
      haul: Math.sin(t * 8.2),
      x: -2,
      y: -3 + Math.sin(t * 16.4) * 1.25,
    });
  }
  return rig;
}
