// One articulated hero, from the ground contacts and hips up to the spine, hands, head and wing roots.
import { elbow } from './kinematics.js';
import { cloak } from './cloaks.js';
import { pinions } from './pinions.js';
import { gesture } from './gesture.js';
import { fang, streamers, fingers, bloodMantle } from './classKit.js';
import { weapon } from './heldWeapons.js';
import { attire } from './livery.js';
import { outfit, pauldron } from './wardrobe.js';
import { sleeve, boots } from './limbs.js';
import { appearance } from '../player/appearance.js';
import { faceArt, bodies } from './ancestry.js';
import { CLASS_DEFS } from '../player/origins.js';

const ink = '#100e1b',
  gold = '#ffd47a',
  silver = '#e4f5ff';
const styles = {
  warrior: ['#9a1930', '#ff5842', '#425679', '#dceaf2', gold],
  mage: ['#213fa3', '#3d9df2', '#24429e', '#77befc', gold],
  necromancer: ['#093b39', '#238e6e', '#302c41', '#847c96', '#efe0b9'],
  shadowstalker: ['#3d1e63', '#9451d8', '#292341', '#7e73a9', '#d8d2f7'],
  hemomancer: ['#390d29', '#e5254b', '#331932', '#eb8c85', '#ffbb87'],
  ranger: ['#2f4a24', '#7fbf4f', '#5a4630', '#c4b48a', '#e7c98b'],
};
function brushes(g) {
  function p(fill, pts, edge = ink, width = 1.35) {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = width;
      g.stroke();
    }
  }
  function oval(x, y, w, h, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    g.fill();
  }
  function ramp(x, y, w, h, ...colors) {
    const f = g.createLinearGradient(x, y, x + w, y + h);
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
    return f;
  }
  function jewel(x, y, r, c) {
    p(c, [x, y - r * 1.32, x + r, y, x, y + r * 1.32, x - r, y], ink, 1);
    p('#fffc', [x - r * 0.7, y, x, y - r, x + 0.2 * r, y], null);
    p('#0b09285c', [x - r * 0.7, y, x, y + r, x + r * 0.75, y], null);
  }
  return { p, oval, ramp, jewel };
}
// A heavy spade and a webbed, double-lobed fluke follow different arcs.
function tail(g, b, v) {
  const { p, ramp } = b,
    { race, t, run, rig, fem, back } = v;
  if (race !== 'dreadborn' && race !== 'tidekin') return;
  const fin = race === 'tidekin';
  const cycle = t * (fin ? 2.35 : 3.1) + rig.step * 0.46;
  const length = fin ? 24 : 31;
  const fan = Math.sin(cycle) * 4 + rig.wind * 3;
  const vertical = rig.northbound || Math.abs(rig.dy) > 0.8;
  const x = vertical ? -length + 3 + fan : -length - 2 * Math.sin(cycle * 0.72);
  const y = vertical ? 7 + fan : (fin ? 5 : fem ? -5 : 0) + fan;
  const root = back && v.a.look?.cloak ? -11 : -5;
  g.save();
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(root, 5);
  g.bezierCurveTo(root - 4, 16, x + 5, 17 + fan * 0.6, x, y);
  g.strokeStyle = ink;
  g.lineWidth = fin ? 7 : 5.5;
  g.stroke();
  g.strokeStyle = v.skin;
  g.lineWidth = fin ? 4.6 : 3.1;
  g.stroke();
  g.translate(x, y);
  g.rotate(0.19 * Math.sin(cycle + 0.45) - (vertical ? 0.86 : 0));
  if (fin) {
    const membrane = ramp(-9, -11, 12, 18, '#abfff4', v.skin, v.hair);
    p(
      membrane,
      fem
        ? [1, 3, -5, 1, -13, -9, -5, -7, -2, -4, 2, -11, 7, -14, 6, -6]
        : [1, 3, -8, 1, -11, -7, -4, -4, -4, -9, 1, -6, 6, -10, 6, -3],
    );
    p('#d9ffebad', [0, 1, -7, -5, -3, -2, 0, -2, 5, -8], null);
  } else {
    p(
      ramp(-1, -9, 4, 15, '#fee2b6', v.skin, '#58223a'),
      fem ? [0, -11, 4, -1, 2, 3, 0, 1, -4, 3, -5, -1] : [-3, -10, 6, -2, 6, 4, 0, 1, -5, 5, -6, -1],
    );
    p('#fff1c4ae', [-2, -6, 1, -2, 0, -1], null);
  }
  g.restore();
}
// A quiver of fletched arrows across the ranger's back.
function quiver(g, b, v) {
  const { p, ramp } = b;
  g.save();
  g.translate(-6, -14);
  g.rotate(-0.42);
  const type = v.a.look?.mainhand?.weapon;
  if (type === 'gun') {
    p('#5f3428', [-8, -20, 7, -20, 8, -6, -6, -4]);
    for (let k = -5; k <= 4; k += 4) {
      p('#efae43', [k, -15, k, -22, k + 1.4, -25, k + 3, -22, k + 3, -15], ink, 0.85);
      g.fillStyle = '#f7e1a9';
      g.fillRect(k + 0.5, -22, 1, 6);
    }
    p('#926045', [-7, -15, 8, -16, 8, -11, -6, -10], ink, 1);
    g.restore();
    return;
  }
  if (type === 'crossbow') g.scale(1.2, 0.74);
  for (let i = 0; i < 4; i++)
    p(i % 2 ? '#e9e0c2' : '#b0402c', [-4 + i * 2.6, -18, -2 + i * 2.6, -26, 0 + i * 2.6, -18], ink, 0.6);
  p(ramp(-5, -18, 10, 26, '#a07a4c', '#6a4628', ink), [-6, -18, 6, -18, 5, 9, -5, 9]);
  p(v.trim, [-6, -15, 6, -15, 6, -12, -6, -12], null);
  g.restore();
}
// The preview and the game use exactly the same model, including equipped colours and race features.
export function paintHero(g, a, time, pose, dead = false, cue = null, award = 0, low = false) {
  const id = a.classId || 'warrior',
    [base, light, steel, glint, trim] = styles[id] || styles.warrior;
  const rig = gesture(a, time, pose, dead, cue);
  const kit = attire(id, a.look);
  const lastFight = Math.max(a.foughtAt ?? -Infinity, a.bowAt ?? -Infinity);
  const stored = !a.posedForPortrait && !a.portraitStill && !dead && !a.fallT &&
    !cue && !rig.focus && !(a.swordSwing > 0) && (a.mount || time - lastFight > 4.3);
  if (id === 'ranger' && !stored) {
    const stock = ['gun', 'crossbow'].includes(a.look?.mainhand?.weapon);
    const bow = rig.bow;
    // Keep both palms on the weapon between casts. Release the string only for the recoil.
    if (stock && !rig.drawing) Object.assign(bow, { grip: 18, hand: 3, reload: 0 });
    else if (!stock && !rig.drawing) bow.hand = bow.grip + bow.string;
    if (!rig.drawing || stock || bow.burst === undefined || bow.hold < 0.01) bow.hold = 1;
    rig.drawing = true;
    rig.reach = 0;
  }
  // Preserve the foot contact and hitbox. Raise the belt to make space for the cuirass.
  const fem = a.bodyId === 'female';
  const lift = a.raceId === 'stonekin' ? 1.3 : fem ? 3 : 2.3;
  rig.y -= lift;
  rig.lift -= lift;
  const across = a.raceId === 'stonekin' ? 1.4 : a.raceId === 'dreadborn' ? 1.15 : a.raceId === 'sylvan' ? -0.8 : 0;
  if (!rig.twoHanded && !rig.drawing) rig.freeX -= 1.8 + across;
  const { face, dir, run, step, swing, angle, drawing, breath, rest } = rig,
    turn = Math.abs(Math.cos(face)),
    back = Math.sin(face) < -0.55,
    t = time,
    strike = rig.focus,
    c = CLASS_DEFS[id]?.color || gold;
  const v = {
    a,
    turn,
    back,
    run,
    t,
    steel,
    glint,
    trim,
    c,
    swing,
    light,
    kit,
    cloth: kit.chest?.base || '#877461',
    blade: a.bloodWeapon ? '#ff355e' : kit.weapon?.rank ? kit.weapon.gem : c,
    uniform: base,
    warrior: id === 'warrior', // plate, helm and a shield
    necro: id === 'necromancer' || id === 'hemomancer',
    mage: id === 'mage',
    stalker: id === 'shadowstalker',
    hemo: id === 'hemomancer',
    ranger: id === 'ranger',
    rig,
    bow: rig.bow,
    fem,
    race: a.raceId || 'human',
    ...appearance(a),
  };
  const b = brushes(g),
    { p, ramp, oval, jewel } = b;

  g.save();
  g.lineJoin = 'round';
  const [width, height] = bodies[v.race] || bodies.human;
  g.translate(0, 18 * (1 - height));
  g.scale(dir, height);
  v.height = height;
  v.breadth = width * (v.stalker ? 0.93 : v.warrior ? 1.055 : 1) * (fem ? 0.88 : 1.035);
  if (award & 1 && !dead) pinions(g, v, award, low);
  const wristHeight =
      -4 - rig.saddle - 1.4 * run * Math.abs(Math.sin(a.walkCycle || 0)) + rig.lift + breath * 0.55 * (1 - strike),
    glide = rig.reach;
  function carried() {
    if (!stored) return;
    g.save();
    g.translate(rig.x, rig.y - 9);
    g.rotate(rig.lean + (v.ranger && !['gun', 'crossbow'].includes(a.look?.mainhand?.weapon) ? 0.72 : -0.86));
    g.scale(0.87, 0.87);
    g.translate(-(v.bow?.grip ?? 15), 0);
    weapon(g, b, { ...v, bow: v.bow && { ...v.bow, reload: 0 } });
    g.restore();
    if (v.stalker) {
      g.save();
      g.translate(-13, -2);
      g.rotate(-2.18);
      fang(g, b, v, kit.offhand?.gem || c, kit.offhand || undefined);
      g.restore();
    }
  }
  function sword() {
    if (stored) return;
    if (dead || a.portraitStill || a.fallT) return;
    g.save();
    g.translate(0, wristHeight);
    g.rotate(angle);
    if (glide) g.translate(glide, 0);
    if (dir < 0 && v.warrior) g.scale(1, -1);
    g.save();
    weapon(g, b, v);
    g.restore();
    fingers(g, b, v, kit.hands?.base || v.skin);
    if (v.bow && v.bow.hold > 0.95) {
      g.save();
      g.translate(v.bow.hand - v.bow.grip, 0);
      fingers(g, b, v, kit.hands?.base || v.skin);
      g.restore();
    }
    // Socketed stones and Moonwright sparks orbit the moving grip, even on a bow.
    const blade = kit.weapon;
    if (blade?.socket || blade?.enchant || a.look?.mainhand?.awakened) {
      const grip = v.bow?.grip ?? 15;
      const count = a.look.mainhand.awakened ? 5 : blade?.enchant || 0;
      if (blade?.socket) jewel(grip - 4, 2, 2.1, blade.gem);
      for (let i = 0; i < count; i++) {
        const phase = t * 2.35 + i * ((Math.PI * 2) / count),
          d = 8 + 2 * Math.sin(3 * phase);
        const u = grip + Math.cos(phase) * d,
          w = Math.sin(phase) * d * 0.78;
        oval(u, w, count === 5 ? 1.7 : 1.32, 1.38, blade.gem);
        oval(u, w, 0.7, 0.7, '#ffffe5');
      }
    }
    g.restore();
  }
  if (!dead) {
    if ((v.mage || v.necro) && id !== 'hemomancer')
      for (let i = 0; i < 3; i++) {
        const u = t * 1.7 + 2.094 * i,
          x = rig.x + (33 + 8 * strike) * Math.cos(u),
          y = -36 + rig.y + 8 * Math.sin(u) - strike * 6;
        if (v.mage) jewel(x, y, 3.1, '#9df8ff');
        else {
          oval(x, y, 5, 5, ink);
          oval(x, y - 1, 4, 4, '#b7ffb4');
          oval(x - 1.4, y, 1.2, 1.5, ink);
          oval(x + 1.4, y, 1.2, 1.5, ink);
        }
      }
    if ((v.stalker || v.ranger) && a.look?.cloak) {
      // Short ribbons belong to the cloak. Fade them behind the hood in rear view.
      const profile = rig.northbound ? 0 : Math.min(1, Math.abs(rig.dx) * 2);
      if (profile > 0.04) {
        g.save();
        g.globalAlpha *= profile;
        streamers(g, b, v);
        g.restore();
      }
    }
  }
  if (v.hemo && !(award & 1)) bloodMantle(g, b, v);
  const behind = back || Math.sin(angle) < -0.73;
  if (behind) sword();
  if (!back) {
    cloak(g, b, v);
    carried();
    g.save();
    g.translate(rig.x * 0.64, rig.y * 0.75);
    g.rotate(rig.lean * 0.74);
    tail(g, b, v);
    if (v.ranger) quiver(g, b, v);
    g.restore();
  }
  boots(g, b, v);
  const breadth = v.breadth;
  g.save();
  const bodyX = rig.x + (v.fem ? -1.15 * rest : 0),
    bodyY = rig.y,
    lean = rig.lean + (v.fem ? -0.05 : 0.023) * rest;
  let guard, leftCap;
  g.translate(bodyX, bodyY);
  g.rotate(lean);
  g.scale(breadth, 1);
  // Connect the neck and shoulder line before overlapping collars, pauldrons and the head.
  p(v.skin, [-6, -23, 7, -23, 9, -12, -8, -12]);
  outfit(g, b, v);

  const gripping = !stored && rig.twoHanded && !dead && !a.fallT;
  for (const s of [1, -1]) {
    g.save();
    const shoulder = s * ((fem ? 14.4 : 16) - rig.yaw * (drawing || gripping ? 5 : 2.6)) + rig.hip * 0.27;
    g.translate(shoulder, -13);
    // Inverse torso transform keeps both hands on the moving weapon even
    // for a short, broad hero strafing through a full draw.
    let hand;
    if (!stored && (s > 0 || drawing || gripping)) {
      const reach = v.bow ? (s > 0 ? v.bow.grip : v.bow.hand) : glide + (s > 0 ? 15 : -1),
        x = reach * Math.cos(angle) - bodyX,
        y = wristHeight + reach * Math.sin(angle) - bodyY;
      hand = {
        x: (x * Math.cos(lean) + y * Math.sin(lean)) / breadth - shoulder,
        y: y * Math.cos(lean) - x * Math.sin(lean) + 13,
      };
    }
    if (stored || (s < 0 && !gripping)) {
      const hip = v.fem && !v.stalker && !a.look?.offhand ? rest : 0;
      const idleX = rig.freeX - 1 + hip * 7,
        idleY = 15 + breath * 1.3 + rig.freeY - hip * 3.7;
      if (stored) hand = { x: s * 3, y: 16 + s * step * 3 + breath };
      else if (drawing) {
        // Reach for the nock, then lower the free arm in an arc after release.
        const hold = v.bow.hold;
        hand.x = idleX + (hand.x - idleX) * hold;
        hand.y = idleY + (hand.y - idleY) * hold - Math.sin(hold * Math.PI) * 4;
      } else hand = { x: idleX, y: idleY };
    }
    if (s < 0) guard = { x: hand.x + shoulder, y: hand.y - 13 };
    const { elbowX, elbowY } = elbow(hand, s, drawing, gripping);
    sleeve(g, b, v, s, hand, elbowX, elbowY);
    g.restore();
    if (s > 0) pauldron(g, b, v, s, shoulder);
    else leftCap = shoulder;
  }
  // Remove the torso's stride roll before placing the back piece at its own anchor.
  if (back) {
    if (a.look?.cloak) {
      g.save();
      g.scale(1 / breadth, 1);
      g.rotate(-lean);
      g.translate(-bodyX, -bodyY);
      cloak(g, b, v);
      g.restore();
    }
    tail(g, b, v);
    if (v.ranger) quiver(g, b, v);
  }
  g.save();
  g.translate(2 * turn + 0.94 * rig.look, -0.38 * breath + 1.45 * rig.hit);
  g.rotate(
    -step * 0.044 -
      0.47 * lean +
      0.09 * strike * Math.sin(face) +
      (v.fem ? 0.062 : -0.029) * rest +
      0.015 * breath +
      0.092 * rig.look -
      0.13 * rig.hit +
      0.08 * rig.trailing,
  );
  const skull = (1 + (width - 1) * 0.28) * (fem ? 0.885 : 0.935);
  // Scale about the cheek, not about the feet, to keep the collar uncovered.
  g.translate(0, -30.8);
  g.scale(skull / breadth, 0.93 + (1 - height) * 0.29);
  g.translate(0, 26.7);

  faceArt(g, b, v, kit.head?.base || null);
  g.restore();
  pauldron(g, b, v, -1, leftCap);
  const off = kit.offhand;
  if (!stored && (v.mage || v.necro) && off && !a.portraitStill) {
    g.save();
    g.translate(guard.x - 4, guard.y - 5 + Math.sin(t * 3) * 1.6);
    g.rotate(0.16 * Math.sin(t * 1.9) - 0.25 * strike);
    p(trim, [-7, -6, 3, -8, 7, -5, 7, 6, -5, 8, -7, 5]);
    p(off.base, [-7, -6, 3, -8, 4, 4, -6, 6], ink, 0.92);
    p(silver, [-5, 6, 4, 4, 7, 4, 5, 6, -4, 7], null);
    jewel(-1, -1, 3.1, off.gem);
    g.restore();
  } else if (v.warrior && (!stored || back) && !gripping && off && !a.portraitStill) {
    const face = off.base;
    g.save();
    g.translate(stored ? 0 : guard.x - (back ? 6 : 3), stored ? -9 : guard.y);
    g.rotate(stored ? 0 : (back ? 0.2 : -0.17) + step * 0.15);
    if (!stored) g.scale(back ? 0.38 : 1 - 0.44 * turn, 1);
    if (back && !stored) {
      p(off.rim, [-10,-9,0,-12,10,-9,9,6,0,14,-9,6]);
      p(off.shade || ink, [-8,-7,0,-9,8,-7,7,5,0,11,-7,5]);
      p('#a47754', [-9,-2,9,-2,9,2,-9,2]);
      g.restore();
    } else {
    const rim = ramp(-8, -11, 12, 21, '#fff9b7', off.rim, '#9d5323');
    const edge = ramp(-6, -8, 10, 18, off.light, face, ink);
    if (off.family === 'death') {
      p(rim, [-11, -12, -4, -8, 0, -13, 4, -8, 11, -12, 8, 3, 11, 5, 0, 15, -11, 5, -8, 3]);
      p(edge, [-8, -8, 0, -5, 8, -8, 6, 4, 0, 12, -7, 4]);
      p(off.rim, [-8, -6, 0, -1, 8, -6, 5, 1, 0, 7, -5, 1], null);
      jewel(0, 0, 3.7, off.gem);
    } else if (v.fem) {
      p(rim, [-11, -10, -4, -8, 0, -13, 5, -8, 11, -10, 8, 4, 0, 14, -8, 4]);
      p(edge, [-8, -7, -3, -5, 0, -9, 4, -5, 8, -7, 5, 3, 0, 10, -5, 3]);
      p(trim, [-6, -4, 0, -1, 6, -4, 0, 5], null);
      jewel(0, -1, 3.2, off.gem);
    } else {
      p(rim, [-10, -7, 0, -11, 10, -7, 8, 5, 0, 14, -8, 6]);
      p(edge, [-8, -5, 0, -8, 7, -5, 6, 4, 0, 10, -6, 5]);
      jewel(0, 0, 4, off.gem);
    }
    g.restore();
    }
  } else if (!stored && v.ranger && !drawing && off && !a.portraitStill) {
    g.save();
    g.translate(guard.x, guard.y - 3);
    p(off.rim, [-6, -6, 0, -3, 6, -6, 5, 1, 0, 4, -5, 1]);
    jewel(0, -1, 3, off.gem);
    g.restore();
  } else if (!stored && v.stalker && !a.fallT && !dead && !a.portraitStill) {
    g.save();
    g.translate(guard.x, guard.y);
    g.rotate(2.98 - 4.51 * rig.second + step * 0.18 - lean);
    g.scale(0.81, -0.8);
    if (rig.offFlash > 0.02) {
      g.save();
      g.globalAlpha *= rig.offFlash;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(0, 0, 33, -1.86, -0.27);
      g.strokeStyle = '#cf90ff';
      g.stroke();
      g.lineWidth = 1.8;
      g.strokeStyle = '#fff1ff';
      g.stroke();
      g.restore();
    }
    fang(g, b, v, off?.gem || c, off || undefined);
    g.restore();
  }
  g.restore();
  if (back) carried();
  if (!behind) sword();
  g.restore();
}
