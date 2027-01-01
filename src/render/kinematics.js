// Display-only inertia, anatomical posture and leg chains, sampled independently for each on-screen actor.
import { descending, settling } from '../world/descent.js';
import { supportHeight } from '../core/projection.js';
import { LANDING, SEAL_FALL, aerie, dens, onBellFloor } from '../world/bellCaves.js';
import { JUMP_TIME, LAND_TIME, flipTime } from '../world/air.js';
import { GAIT, STRIDE } from '../core/constants.js';
const memory = new WeakMap();
const sat = (x) => Math.max(0, Math.min(1, x));
const clip = (x, r) => Math.max(-r, Math.min(r, x));
const smooth = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const mix = (x, y, f) => x + (y - x) * f;
const arc = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Stride buoyancy, pitch, stance width, breathing rate, side-to-side weight transfer.
const profiles = {
  human: [1, 0, 0, 2.59, 1.25],
  sylvan: [0.87, -0.041, -0.53, 2.17, 0.89],
  dreadborn: [1.04, 0.075, 1.08, 2.44, 1.42],
  tidekin: [0.74, -0.025, -0.2, 2.11, 1.65],
  stonekin: [0.72, 0.056, 1.48, 2.29, 1.93],
};
export function movement(a, t, face, aiming, portrait) {
  const last = memory.get(a);
  if (last?.time === t && last.tp === a.tp && !portrait) return last;
  const dt = last ? t - last.time : 0;
  const x = a.x - last?.x,
    y = a.y - last?.y,
    d = Math.hypot(x, y);
  const linked = !portrait && dt > 0 && dt < 0.24 && a.tp === last.tp && d < 135;
  const smoothTime = (rate) => 1 - Math.exp(-dt * rate);
  const velocity = linked && d > 0.015;
  const targetX = velocity ? x / d : Math.cos(face),
    targetY = velocity ? y / d : Math.sin(face);
  const dx = linked ? mix(last.dx, targetX, velocity ? smoothTime(23) : 0) : targetX,
    dy = linked ? mix(last.dy, targetY, velocity ? smoothTime(23) : 0) : targetY;
  // A planted foot keeps its world-space direction while the head tracks the cursor.
  const turn = linked ? clip(arc(face - last.face), 1) : 0;
  const head = linked && !aiming ? last.face + arc(face - last.face) * smoothTime(23) : face;
  const nose = Math.cos(head);
  const dir = linked && Math.abs(nose) < 0.09 && !aiming ? last.dir : nose < 0 ? -1 : 1;
  const loss = linked ? Math.max(0, last.hp - a.hp) : 0;
  const hitAt = loss ? t : linked ? last.hitAt : -10;
  const hitAge = t - hitAt;
  const hit = hitAge >= 0.192 ? 0 : Math.sin(Math.PI * smooth((hitAge + 0.028) / 0.22)) * (1 - 0.7 * sat(hitAge / 0.19));
  const speed = a.walkBlend || 0;
  const bank = linked ? mix(last.bank, clip(0.3 * (dx * 0.5 + turn * speed), 0.34), smoothTime(7)) : dx * 0.09;
  const glide = linked ? mix(last.glide, !a.flying || (speed > 0.55 && Math.abs(turn) < 0.12) ? 1 : 0, smoothTime(4)) : 0;
  const dash = linked ? mix(last.dash, a.dash > 0 ? 1 : 0, smoothTime(a.dash > 0 ? 55 : 24)) : a.dash > 0 ? 1 : 0;
  const shove = linked && hitAge < 0.17 && !a.dash ? sat((d / dt - 330) / 260) : 0;
  const stagger = linked ? Math.max(shove, last.stagger * Math.exp(-dt * 14)) : 0;
  const push = linked ? clip(((speed - last.speed) * 0.075) / dt, 0.82) : 0;
  const inertia = linked ? mix(last.inertia, push, smoothTime(13)) : 0;
  const trailing = linked ? mix(last.trailing, clip(-inertia + turn + last.hit * 0.67, 0.94), smoothTime(10)) : 0;
  // Cloth follows the actual travel direction immediately, even when the body is still
  // turning, aiming sideways or resuming after a missed frame. Keep the last heading
  // between network samples, but never infer it across a teleport or in a portrait.
  const tracked = !portrait && dt > 0 && a.tp === last.tp && Number.isFinite(d);
  const northbound = tracked && (d > 0.015 ? y < 0 && Math.abs(x) < d * 0.04 : last.northbound && speed > 0.12);
  const m = {
    northbound,
    x: a.x,
    y: a.y,
    time: t,
    tp: a.tp,
    face: head,
    dir,
    dx,
    dy,
    hp: a.hp,
    hitAt,
    hit,
    glide,
    bank,
    speed,
    inertia,
    trailing,
    dash,
    stagger,
  };
  if (!portrait) memory.set(a, m);
  return m;
}

// From -1 to 1. Every race breathes at its own pace, and hands, head and chest together.
export function breathing(a, t) {
  const tempo = (profiles[a.raceId] || profiles.human)[3];
  return Math.sin(t * tempo * (a.bodyId === 'female' ? 1.07 : 1));
}
export function balance(a, t, r, m, dead, portrait) {
  const [bounce, pitch, stance, , weight] = profiles[a.raceId] || profiles.human;
  const fem = a.bodyId === 'female';
  const light = fem ? 0.93 : 1;
  const flight = smooth((a.alt || 0) / 0.62);
  const descent =
    aerie.mode === 'fall' && !portrait && onBellFloor(dens[2], a)
      ? smooth((SEAL_FALL - aerie.clock) / 0.31) * smooth((aerie.clock - LANDING) / 0.41)
      : 0;
  const falling = Math.max(descent, smooth((a.fallT || 0) / 0.17));
  const speed = r.run;
  const cycle = r.phase;
  const shift = Math.sin(cycle - 0.35) * speed;
  const look = portrait || dead ? 0 : Math.sin(t * 1.32 + 0.9) * Math.sin(t * 0.74) ** 6 * r.rest;
  // Movement of the hips leads the turn, shoulder and cloak by several frames.
  r.flight = flight;
  r.glide = m.glide;
  r.northbound = m.northbound;
  r.fall = falling;
  r.bank = m.bank * flight * r.dir;
  r.hit = dead ? 0 : m.hit;
  r.trailing = m.trailing * r.dir;
  r.look = look;
  r.yaw = portrait ? 0 : Math.abs(Math.cos(r.face));
  r.wind += flight * 0.54 + r.trailing * 0.32 + falling * 0.35;
  // A planted, square guard or a turned, offset stance. The lead foot switches
  // naturally with facing and both feet return to the stride when running.
  r.stance = stance + (fem ? -0.4 : 0.35) * r.rest + (a.classId === 'warrior' ? 1.7 : a.classId === 'mage' ? -0.47 : 0);
  r.hip = shift * weight * (fem ? 1.09 : 0.87);
  const recoil = r.hit * light;
  const ready = a.classId === 'necromancer' ? 0.076 : a.classId === 'mage' ? -0.04 : a.classId === 'hemomancer' ? -0.02 : 0;
  r.x += r.hip * 0.72 + m.inertia * r.dx * 2.15 - recoil * 6 + look * 1.5;
  r.y +=
    (1 - bounce) * speed * (0.9 - 1.62 * Math.cos(2 * cycle - 0.74)) +
    recoil * 4.5 -
    flight * Math.sin(t * 7.4) * 1.8 +
    falling * 2;
  r.lean +=
    pitch * light +
    ready +
    shift * 0.049 +
    m.inertia * 0.127 * r.dx -
    recoil * 0.26 +
    0.17 * flight * r.dx +
    r.bank * 0.56 -
    0.16 * falling;
  // A dash plants a lead foot and sweeps the trailing leg back, instead of
  // cycling three full running strides during the 170 ms impulse.
  r.dash = dead || portrait || falling ? 0 : m.dash;
  r.stagger = dead || portrait || falling ? 0 : m.stagger;
  r.lean += r.dash * (0.36 * r.dx + 0.051) - r.stagger * 0.27;
  r.wind += r.dash * 0.87;
  r.x += r.dash * 4 * r.dx - r.stagger * 4;
  r.y += r.dash * 4 - r.stagger * 3.6;
  r.freeX -= r.dash * 7 * r.dx;
  r.freeY -= flight * 3 + recoil * 4 + r.stagger * 6;
  // Load the legs asymmetrically, pull both knees in for a tuck, then reach for the next foothold.
  const q = portrait || dead ? 0 : descending(a) ? 1 - 0.35 * sat(descending(a) / 55) : sat((a.jumpT || 0) / JUMP_TIME);
  r.spring = q ? Math.sin(Math.PI * q) : 0;
  r.tuck = a.flipAt && q ? Math.sin(Math.PI * sat((a.jumpT - a.flipAt) / (flipTime(a) - a.flipAt))) : 0;
  const impact = dead || portrait ? 0 : Math.sin(Math.PI * sat(Math.max(a.landT || 0, settling(a)) / LAND_TIME));
  if (r.spring || impact) {
    const open = r.spring * (1 - r.tuck);
    r.run *= 1 - smooth(q / 0.18);
    r.y += impact * 6.2 - r.spring * 2.7;
    r.wind += r.spring * 0.33;
    r.lean += impact * 0.27 + r.tuck * 0.47 + r.spring * (q - 0.54) * 0.52;
    r.freeX -= open * 12 - r.tuck * 11;
    r.freeY -= open * (10 + q * 7) - r.tuck * 9;
    r.lift -= 8 * open - 4 * r.tuck;
    r.look += (0.49 - q) * r.spring;
    r.angle -= open * 0.48;
  }
  if (falling) {
    r.freeX = mix(r.freeX, -17 + Math.sin(t * 16) * 3, falling);
    r.freeY = mix(r.freeY, -22 + Math.cos(t * 17) * 6, falling);
    r.lift = mix(r.lift, -17 + Math.sin(t * 19) * 4, falling);
    r.lean += falling * (0.11 + Math.sin(t * 10) * 0.15);
    r.reach = mix(r.reach, 14, falling);
    r.angle = mix(r.angle, -0.31 + 0.25 * Math.sin(t * 9), falling);
  }
  if (dead) {
    r.x = 0;
    r.y = 4;
    r.lean = 0.24;
    r.freeX = 6;
    r.freeY = -3;
    r.angle = 0.8;
    r.look = 0;
  }
  return r;
}
// Contact distance is tied to the simulation's walk cycle, also used for the footfall audio.
const contact = Math.PI / (2 * STRIDE * GAIT);
export function legChain(v, s) {
  const { a, rig: r, fem, turn } = v;
  if (r.swim !== undefined) {
    const beat = s * Math.sin(r.swim * 2);
    return {
      hip: 5 * s,
      kneeX: s * 6 + beat * 4,
      kneeY: 8 + beat * 2,
      dx: 8 * s + 6 * beat,
      dy: 19 - 4 * beat,
      roll: 0.28 * s + 0.23 * beat,
    };
  }
  if (r.curl !== undefined) {
    const k = r.curl;
    return {
      hip: 5 * s,
      kneeX: s * (7 + 2 * k) + k,
      kneeY: 7 - 15 * k,
      dx: s * (10 - 2 * k),
      dy: 18 - 7 * k,
      roll: s * 0.2 * k,
    };
  }
  if (r.haul !== undefined) {
    const brace = s * r.haul;
    return {
      hip: s * 5,
      kneeX: 12 + 5 * s + brace * 3,
      kneeY: 3 + brace * 3,
      dx: -2 + 9 * s + brace * 5,
      dy: 16 + brace * 5,
      roll: 0.25 + brace * 0.35,
    };
  }
  if (r.ride) {
    // Both heels hold the saddle when viewed head on. The near leg crosses the cloth in profile.
    // The toes stay in the irons, even when aiming back over the tail or landing a jump.
    const { dir, gait, phase, spring, vertical } = r.ride;
    if (vertical) {
      const sway = Math.sin(phase - 0.45) * gait;
      return {
        hip: r.x + s * 6,
        kneeX: s * (18 + spring * 2) + sway,
        kneeY: 8 + r.y * 0.35 - spring,
        dx: s * (21 + spring * 2) + sway,
        dy: 23 + 1.5 * sway * s - 2 * spring,
        roll: s * (0.11 + spring * 0.1),
      };
    }
    const side = dir * r.dir;
    const swing = Math.sin(phase - 0.3) * gait;
    return {
      hip: r.x - 3 * side,
      kneeX: (10.8 + 1.2 * swing + 2 * spring) * side,
      kneeY: r.y * 0.4 + 8.8 - spring * 2,
      dx: (3.2 + 1.6 * swing - spring * 4) * side,
      dy: 24 - 1.3 * spring,
      roll: (-0.095 + 0.065 * swing) * side,
    };
  }
  const run = r.run,
    phase = r.phase;
  let stride = 0,
    depth = 0,
    swing = 0,
    pitch = 0;
  const grounded = run && !r.flight && !r.fall && !r.spring && !a.mount && !a.jumpT && !a.dash && !a.dive && !a.flying;
  if (grounded) {
    // Start contact on the footstep beat. At a steady run the planted sole
    // travels back one world unit per unit walked, even in a strafe. Shorten
    // the contact in depth so the knee can bend before the return stroke.
    const age = (phase / Math.PI + (s < 0 ? 1 : 0)) % 2;
    const support = 0.56 - (0.2 * Math.abs(r.dy)) / v.height;
    const q = Math.max(0, (age - support) / (2 - support));
    // Return over the remaining arc. The cubic has zero slope at both ends,
    // matching the ground speed on lift and landing without a change of cadence.
    stride = contact * (support - 2 * age + 4 * smooth(q)) * smooth(run / 0.8);
    depth = (stride * r.dy) / v.height;
    // Only the airborne part of the stroke reaches this limit. Ease out
    // before the knee straightens and keep the trailing boot below the cape.
    const excess = Math.max(0, Math.abs(depth) - 8.5);
    depth -= (Math.sign(depth) * excess * excess) / (excess + 1.5);
    const lift = 4 * q * (1 - q);
    swing = lift * lift * run * (1 - 0.54 * Math.abs(r.dy));
    pitch = swing * (1.05 - 1.65 * q) * r.dx;
  } else if (run) {
    // Keep the previous leg swing through dashes, takeoff and airborne poses.
    const u = (phase % Math.PI) / Math.PI;
    const planted = s === (Math.floor(phase / Math.PI) % 2 ? -1 : 1);
    const sweep = contact * (1 - 2 * u);
    const heel = Math.sign(sweep) * Math.min(Math.abs(sweep), 11 + 4 * Math.tanh((Math.abs(sweep) - 11) / 4));
    stride = run * (planted ? heel : -15 * Math.cos(Math.PI * u));
    depth = stride * r.dy * 0.57;
    swing = Math.max(0, -s * Math.sin(phase)) * run;
    pitch = swing * (0.51 - 0.3 * s * r.step) * r.dx;
  }
  const stance = (fem ? 6.55 : 9.1) + r.stance - turn * 1.4 + r.spread - run * 4 * Math.abs(r.dx);
  const tuck =
    r.spring * (6.2 + 3.4 * s) +
    7.4 * r.tuck +
    r.flight * (4 + Math.sin(v.t * 2.9) * 1.2 + s * 2) +
    r.fall * (5 + s * Math.cos(v.t * 12) * 5);
  const dx =
    s * stance +
    (stride + 10 * r.dash * s) * r.dx +
    (fem ? 1 - run : 0) -
    tuck * 0.78 * r.flight +
    r.spring * (6 * s - 5) +
    r.tuck * 8 +
    s * r.fall * (7 + 2 * Math.sin(11 * v.t)) +
    r.stagger * 3;
  const forward = depth + s * 2.3 * run * Math.abs(r.dx) + (fem && !a.mount ? s * 1.4 * r.rest : 0);
  let grade = 0;
  if (!a.alt && !a.mount && !r.fall && !r.spring && Number.isFinite(a.x + a.y + a.z)) {
    const z = supportHeight({ x: a.x + dx * r.dir, y: a.y + forward * (grounded ? v.height : 1), surfaceId: a.surfaceId });
    // Boots must never snap down onto the floor below a bridge or into a chasm at a ledge.
    if (Math.abs(a.z - z) < 11) grade = clip((a.z - z) / v.height, 5.5);
  }
  const ground = 18 + forward + grade;
  const dy =
    ground - tuck - swing * (fem ? 7.3 : 8.2) - (fem && s < 0 ? 0.85 : 0) - r.dash * (4 - 3 * s) - r.stagger * (4 + 2 * s);
  const hip = s * 6 * v.breadth + r.x + 0.33 * r.hip;
  const thigh = dy - r.y - 4;
  const bend = Math.sqrt(Math.max(0, 11.2 ** 2 - (thigh * thigh + (dx - hip) ** 2) * 0.25));
  const kneeX = (hip + dx) * 0.5 + bend * (0.18 + 0.31 * turn + 0.47 * swing) + 1.8 * swing * r.dx;
  const kneeY = r.y + 0.49 * thigh - 1.9 * swing + bend * (hip - dx) * 0.025;
  const roll = pitch + 0.35 * r.flight + 0.48 * r.fall * s + clip(grade * 0.032 * s, 0.15);
  return { hip, kneeX, kneeY, dx, dy, ground, swing, roll };
}
// Project a two-segment chain into screen space. Flexion is foreshortened toward the camera.
export function elbow(hand, side, drawing, grip) {
  const { x, y } = hand;
  const span = Math.hypot(x, y);
  const flex = Math.sqrt(Math.max(0, 13.5 ** 2 - span ** 2 * 0.25));
  const palm = side < 0 && (drawing || grip);
  const away = Math.max(span, 5);
  const k = palm ? 0.38 : 0.8;
  return {
    elbowX: x * 0.5 + side * k * flex * (0.56 + (0.44 * y) / away),
    elbowY: y * 0.5 + k * flex * (0.53 - (0.46 * side * x) / away),
  };
}
