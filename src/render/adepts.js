// Field poses for the Astronomer, the Red Canticle and the Night Knives. Local +x is forward.
import { reliquary } from './reliquary.js';
import { tools, ease, add, sub, unit, mix, cross } from './graveCraft.js';
import { appearance } from '../player/appearance.js';
import { attire, legwear, robe } from './adeptCraft.js';
import { likeness, tail } from './adeptVisage.js';
import { weapon, sleeve } from './adeptArms.js';

const { max, sin, cos, sqrt } = Math;
const sides = [-1, 1];
const size = {
  human: [1, 1],
  sylvan: [0.92, 1.06],
  tidekin: [0.96, 1.02],
  dreadborn: [1.08, 1.03],
  stonekin: [1.18, 0.85],
  vulpin: [0.92, 0.92],
};
const outfits = {
  mage: ['c213961', 'c305e90', 'c182c49', 'c97c9cc', 'mbc9358', 'pf1d8a0', 'g199ecd', '!93eeff'],
  hemomancer: ['c4e1528', 'c9c2639', 'c2c1827', 'ce7ceb3', 'mbb804e', 'peecc94', 'g9b1733', '!ff674d'],
  shadowstalker: ['c292039', 'c5c3c7b', 'c1d192a', 'c86779f', 'm8b8ba8', 'pdee4ef', 'g934fbe', '!da9cff'],
};
const tracks = {
  mage: ['bolt', 'wave', 'crush', 'brace', 'rush', 'wave', 'invoke', 'invoke'],
  hemomancer: ['bolt', 'stream', 'brace', 'wave', 'rally', 'invoke', 'wave', 'invoke'],
  shadowstalker: ['throw', 'veil', 'scatter', 'recall', 'cross', 'scatter', 'recall', 'cross'],
};
// Two-link chain constrained to the plane of the chosen pole, shared by feet and hands.
function hinge(a, b, pole, length) {
  const d = sub(b, a),
    f = unit(d),
    j = unit(cross(cross(f, pole), f));
  return add(mix(a, b, 0.5), j, sqrt(max(0.1, length * length - (d[0] ** 2 + d[1] ** 2 + d[2] ** 2) * 0.25)));
}
function joint(origin, yaw, pitch) {
  const c = cos(yaw),
    s = sin(yaw),
    r = cos(pitch),
    v = sin(pitch);
  return (x, y, z) => {
    const u = x * r + z * v;
    return add(origin, [u * c - y * s, u * s + y * c, z * r - x * v]);
  };
}
function action(id, p) {
  const a = p.attack,
    move = p.cast || tracks[id][p.slot] || 'bolt',
    ult = p.slot === 7,
    held = move === 'stream',
    fast = p.slot === 0 && !p.heavy,
    // Loading and impact are independent of framerate. A locked channel keeps the palm extended.
    peak = fast ? 0.085 : ult ? 0.28 : move === 'crush' ? 0.208 : 0.15,
    release = held ? 2.79 : ult ? 0.57 : fast ? 0.147 : peak + 0.071,
    end = held ? 3 : ult ? 0.937 : fast ? 0.377 : move === 'cross' ? 0.51 : 0.59,
    decay = (1 - ease((a - release) / (end - release))) * (1 - p.down),
    focus = ease(a / (peak * 0.59)) * decay,
    thrust = ease((a - 0.29 * peak) / (0.71 * peak)) * decay,
    wind = focus - thrust,
    whirl = id === 'shadowstalker' && ult ? sin(Math.PI * ease((a - 0.045) / 0.54)) : 0,
    kind = (name) => (move === name ? thrust : 0);
  return {
    move,
    whirl,
    wind,
    focus,
    thrust,
    ult,
    raise: kind('invoke') + kind('rally'),
    block: max(kind('brace'), p.guard * (1 - p.down)),
    reach: kind('bolt') + kind('throw') + kind('rush') + kind('stream') + kind('cross'),
    fold: kind('veil'),
    slam: kind('crush'),
    reap: kind('recall'),
    fan: kind('scatter'),
    cross: kind('cross'),
    wave: kind('wave'),
    slash: ease((a - 0.017) / 0.115) * decay,
    second: ease((a - 0.103) / 0.126) * decay,
    pulse: held ? thrust * (0.73 + 0.27 * cos(a * 19)) : thrust * (1 - ease((a - peak) / 0.26)),
  };
}
function motion(id, p) {
  const { time: t, phase, hit, down, hero } = p;
  const c = action(id, p),
    rogue = id === 'shadowstalker',
    red = id === 'hemomancer',
    a = appearance(hero),
    female = hero.bodyId === 'female',
    race = hero.raceId || 'human',
    [breadth, height] = size[race] || size.human,
    wide = (1 + 0.38 * (breadth - 1)) * (female ? 0.9 : 1),
    high = (1 + 0.25 * (height - 1)) * (female ? 0.975 : 1),
    [coat, cloth, dark, silk, metal, rim, gem, flare] = outfits[id],
    equip = hero.look || {},
    gear = equip.shoulders,
    trim = 'c' + a.dye.slice(1),
    jewel = { Legendary: 'gfb9224', Epic: 'gb86cff', Rare: 'g44bdf8' }[equip.mainhand?.rarity] || gem,
    breath = sin(t * (rogue ? 2.77 : red ? 1.97 : 2.28)) * (1 - down),
    flight = (p.flight || 0) * (1 - down),
    tumble = (p.fall || 0) * (1 - down),
    riding = p.riding ? 1 - down : 0,
    lag = p.trailing || 0,
    forward = p.travelX ?? 1,
    lateral = p.travelY || 0,
    run = p.run * (1 - down),
    step = sin(phase) * run,
    beat = cos(phase),
    shift = rogue ? 3.8 : red ? 1.7 : 2.9,
    feet = high * (rogue ? 30.4 : 34.8) - 4 * riding,
    sway = breath * 0.46 + run * (-2.56 + shift * 0.65 * cos(phase * 2)),
    sink =
      c.block * 3 +
      c.slam * 6 +
      c.fold * 8 +
      c.reach * (rogue ? 4 : 1) -
      c.raise * (c.ult ? 5 : 2) +
      c.wind * 1.8 -
      c.whirl * 8.4,
    thrust = c.reach * 3 - c.wind * 2 - c.raise * 1.6 + c.slam * 4 + c.reap * 1.4,
    H = feet * (1 - down) + 9 * down + sway - sink,
    hip = [thrust - 3 * hit, 1.5 * step + 0.86 * breath + lateral * run * 1.91, H],
    turn =
      (rogue ? 0.19 : 0.117) * step * forward +
      0.23 * lateral * run +
      0.035 * breath -
      0.29 * c.wind +
      0.27 * c.reach -
      0.19 * c.raise -
      0.26 * c.fan +
      0.27 * c.wave +
      (rogue ? 0.61 * (c.slash - c.second * 1.66) * (c.move === 'cross' ? 1 : 0) : 0),
    lean =
      (rogue ? 0.234 : 0.035) +
      (rogue ? 0.37 : red ? 0.17 : 0.226) * run * forward +
      0.14 * flight -
      0.12 * tumble -
      0.09 * lag +
      0.021 * breath +
      0.215 * c.reach -
      0.21 * c.whirl +
      0.4 * c.slam +
      0.33 * c.fold -
      0.16 * c.raise -
      0.125 * c.wind -
      0.21 * hit,
    L = joint(hip, -step * 0.145 * forward + lateral * run * 0.39, 0),
    T = joint(hip, turn, lean * (1 - down) + 1.32 * down),
    head = T(1.4, 0, high * 30.6 + breath * 0.34),
    F = joint(
      head,
      0.12 * turn + (0.064 * sin(t * 0.97) + (p.look || 0) * 0.18) * (1 - c.focus),
      0.024 * breath + 0.025 + 0.136 * c.fold + 0.183 * c.slam - 0.26 * c.raise - 0.12 * hit + 1.13 * down,
    );
  return {
    ...a,
    ...c,
    t,
    phase,
    riding,
    flight,
    tumble,
    lag,
    forward,
    lateral,
    run,
    beat,
    step,
    hit,
    down,
    red,
    rogue,
    width: wide,
    height: high,
    breath,
    L,
    T,
    F,
    race,
    female,
    gear,
    equip,
    coat,
    cloth,
    dark,
    silk,
    metal,
    rim,
    gem,
    jewel,
    flare,
    trim,
  };
}
// While the camera tracks the target the feet still move with ground velocity. A short, softened
// support phase keeps the boot stationary at the centre of the stroke, then lifts through the return.
function stride(u, v) {
  const {
    rogue,
    red,
    beat,
    step,
    down,
    run,
    L,
    width: w,
    height: h,
    reach,
    fold,
    raise,
    slam,
    phase,
    forward,
    lateral,
    flight,
    riding,
    tumble,
    t,
  } = v;
  const legs = [];
  for (const s of sides) {
    const lift = max(0, s * beat) * run,
      kneeLift = lift * (1.4 - 0.4 * s * sin(phase)),
      trail = rogue ? 15.55 : red ? 12.82 : 13.64,
      stride = s * (trail * step + max(0, -s * beat) * 0.44 * sin(3 * phase) * run),
      tuck = flight * (6 + 2 * s + 1.45 * sin(t * 3.17)) + tumble * (7 + 3 * sin(t * 16 + s)),
      x =
        h * (stride * forward + s * (-(rogue ? 6 : 3.1) * (1 - run) - 4 * reach - 3 * slam) - 4.2 * lift) -
        16 * down -
        1.53 * tuck +
        4 * riding +
        s * 5 * tumble,
      ankle = [
        x,
        s * w * ((rogue ? 7 : 5.5) + fold * 3 + 2.1 * raise + 1.5 * reach + 8.32 * riding + 3.72 * tumble) +
          0.71 * lateral * stride,
        3.46 +
          v.whirl * (7 - 4 * s) +
          v.raise * (v.ult ? 6 - s * 3 : 1) +
          kneeLift * (rogue ? 10.31 : red ? 7.54 : 9) +
          tuck +
          7 * riding,
      ],
      hip = L(0, s * 4.32 * w, 1),
      knee = hinge(hip, ankle, [1, s * (0.23 + fold * 0.4 + 0.46 * riding), 0], h * 16.95);
    knee[2] = max(3.8, knee[2]);
    legs.push({ ankle, knee, hip });
    legwear(
      u,
      v,
      s,
      ankle,
      knee,
      hip,
      joint(ankle, 0.19 * s + 0.41 * lateral * run, 0.48 * lift + 0.13 * down + 0.41 * flight + 0.44 * tumble),
    );
  }
  robe(u, v, legs);
}
function grip(v, s) {
  const {
    run,
    t,
    step,
    rogue,
    red,
    breath,
    focus,
    wind,
    reach,
    wave,
    raise,
    slam,
    block,
    fold,
    fan,
    cross,
    reap,
    move,
    slash,
    second,
    ult,
    thrust,
  } = v;
  const right = s === 1,
    cast = right ? slash : second,
    drive = move === 'cross' ? cast : 0,
    cut = drive * (ult ? 1.23 : 1),
    pulse = move === 'stream' ? sin(t * 19) * thrust : 0;
  let hand;
  if (rogue) {
    // Off hand follows the main-hand slash. During a fan both blades cut away from the chest.
    const punch = move === 'throw' ? (right ? reach : -reach * 0.54) : 0;
    hand = [
      (right ? 8 : 16) -
        s * 14 * step * v.forward * (1 - focus) +
        5 * run +
        13 * cut +
        9 * sin(cut * Math.PI * 0.89) +
        punch * 18 -
        6 * wind +
        9 * fold +
        5 * fan -
        5 * reap,
      s * ((right ? 15 : 12) + 4 * run - 9 * punch + 8 * wind - 4 * fold + 14 * fan + 10 * cross - 27 * cut - 8 * reap),
      (right ? -1 : 8) +
        6 * run +
        breath +
        7 * wind +
        14 * punch +
        13 * fold +
        6 * fan +
        14 * cross +
        (right ? -4 : 7) * cut +
        6 * reap,
    ];
  } else if (right) {
    hand = [
      (red ? 7 : 1) -
        step * 7 * v.forward * (1 - focus) +
        run * 3 +
        6 * raise +
        16 * slam +
        4 * block +
        2 * reach -
        4 * wind -
        5 * wave,
      (red ? 19 : 20) + 1.7 * run - 3 * block + 6 * wave + 2 * raise,
      (red ? 10 : 7) + breath + 3 * run + 3 * reach + 19 * raise + 7 * block + 6 * wave + 19 * wind - 8 * slam + pulse,
    ];
  } else {
    hand = [
      (red ? 15 : 13) +
        10 * step * v.forward * (1 - focus) +
        3 * run +
        17 * reach +
        6 * wave -
        6 * wind -
        7 * raise +
        4 * slam +
        1.4 * pulse,
      (red ? -19 : -14) + 9 * reach + 10 * block - 4 * wind - 9 * wave - 7 * raise - 2 * slam,
      (red ? 2.85 + 7.15 * focus : 10) +
        0.9 * breath +
        6 * run +
        10 * reach +
        10 * block +
        10 * wave +
        8 * wind +
        raise * (ult ? 26 : 20) -
        5 * slam +
        1.7 * pulse,
    ];
  }
  const free = (1 - focus) * v.flight;
  hand[0] -= free * 5 + v.tumble * 15 + v.lag * 2;
  hand[1] += s * (free * 6 + v.tumble * 9);
  hand[2] += v.tumble * (21 + 6 * sin(17 * t + s)) + free * 3.66;
  if (v.whirl) hand = mix(hand, [2 + s * 4, s * 34, 14 + 9 * s], v.whirl);
  return v.L(...hand);
}
function arms(u, v, p) {
  const { T, width: w, height: h, down, red, rogue, move } = v;
  let palm, tip;
  for (const s of sides) {
    const shoulder = T(0, 10.04 * s * w, 19.8 * h);
    let hand = mix(grip(v, s), [24, 18 * s, 3.5], down);
    const delta = sub(hand, shoulder),
      reach = Math.hypot(...delta);
    if (reach > 29.6 * h) hand = add(shoulder, delta, (29.6 * h) / reach);
    const elbow = hinge(shoulder, hand, [-0.72, 0.66 * s, -1], 15 * h);
    elbow[2] = max(4, elbow[2]);
    sleeve(u, v, s, shoulder, elbow, hand);
    const end = weapon(u, v, s, elbow, hand, p);
    if (s === 1) tip = end;
    else palm = end;
  }
  const center = u.m.project(rogue || move === 'crush' || move === 'invoke' ? tip : palm);
  p.light = [
    ...center,
    0.13 + 0.63 * v.pulse,
    ...(red ? [1, 0.145, 0.08] : rogue ? [0.61, 0.27, 1] : move === 'crush' ? [1, 0.41, 0.08] : [0.08, 0.57, 1]),
  ];
  return { palm: u.m.project(palm), tip: u.m.project(tip) };
}
export function drawAdept(ctx, classId, pose = {}) {
  const p = { time: 0, face: 1, elev: 0.34, phase: 0, run: 0, attack: -1, slot: 0, guard: 0, hit: 0, down: 0, ...pose };
  p.hero ??= {};
  // Midnight Requiem gathers the blades across the chest, spins once and returns
  // to the confirmed strike direction. The heading lives on the render copy only.
  if (classId === 'shadowstalker' && p.slot === 7 && p.attack > 0) {
    p.face += Math.PI * 2 * ease((p.attack - 0.045) / 0.54);
  }
  const m = reliquary(ctx, p),
    u = tools(m),
    v = motion(classId, p);
  stride(u, v);
  tail(u, v);
  attire(u, v);
  likeness(u, v);
  const points = arms(u, v, p);
  m.finish();
  return { ...points, head: m.project(v.F(0, 0, 0)) };
}
