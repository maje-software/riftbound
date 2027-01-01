// One articulated hero, from the ground contacts and hips up to the spine, hands, head and wing roots.
import { standard } from './roadKit.js';
import { reins } from './riding.js';
import { elbow, legChain } from './kinematics.js';
import { cloak, drape } from './cloaks.js';
import { pinions } from './pinions.js';
import { helmShadow } from './greatHelms.js';
import { gesture } from './gesture.js';
import { streamers, fingers, bloodMantle } from './classKit.js';
import { offhand, weapon } from './heldWeapons.js';
import { attire } from './livery.js';
import { outfit, pauldron } from './wardrobe.js';
import { sleeve, boots } from './limbs.js';
import { appearance } from '../player/appearance.js';
import { faceArt, bodies } from './ancestry.js';
import { CLASS_DEFS } from '../player/classes.js';
import { linear } from './gradients.js';

const ink = '#100e1b',
  gold = '#ffd47a';
const styles = {
  warrior: ['#9a1930', '#ff5842', '#425679', '#dceaf2', gold],
  mage: ['#213fa3', '#3d9df2', '#24429e', '#77befc', gold],
  necromancer: ['#093b39', '#238e6e', '#302c41', '#847c96', '#efe0b9'],
  shadowstalker: ['#3d1e63', '#9451d8', '#292341', '#7e73a9', '#d8d2f7'],
  hemomancer: ['#390d29', '#e5254b', '#331932', '#eb8c85', '#ffbb87'],
  ranger: ['#2f4a24', '#7fbf4f', '#5a4630', '#c4b48a', '#e7c98b'],
};
export function brushes(g) {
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
  // Kept between frames: only for ends that stand still in the space being drawn in.
  const ramp = (x, y, w, h, ...colors) => linear(x, y, x + w, y + h, ...colors);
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
    { race, t, rig, fem } = v;
  if (race !== 'dreadborn' && race !== 'tidekin') return;
  const fin = race === 'tidekin';
  const cycle = t * (fin ? 2.35 : 3.1) + rig.step * 0.46;
  const length = fin ? 24 : 31;
  const fan = Math.sin(cycle) * 4 + rig.wind * 3;
  const vertical = rig.northbound ? 1 : rig.dy * rig.dy;
  const x = -length + vertical * (3 + fan) - (1 - vertical) * 2 * Math.sin(cycle * 0.72);
  const y = vertical * 7 + (1 - vertical) * (fin ? 5 : fem ? -5 : 0) + fan;
  const root = -5 - (v.a.look?.cloak ? 6 * v.wrap : 0);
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
  g.rotate(0.19 * Math.sin(cycle + 0.45) - 0.86 * vertical);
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
export function paintHero(g, a, time, pose, dead = false, cue = null, award = 0, low = false, ride) {
  const id = a.classId || 'warrior',
    [base, light, steel, glint, trim] = styles[id] || styles.warrior;
  const rig = gesture(a, time, pose, dead, cue, ride);
  const kit = attire(id, a.look);
  const fem = a.bodyId === 'female';
  const { face, dir, run, step, swing, angle, drawing, breath, rest, stored } = rig,
    turn = Math.abs(Math.cos(face)),
    // Look around the head before turning the shoulders. Portraits keep their selected pose.
    depth = a.portraitStill || a.posedForPortrait ? (Math.sin(face) < -0.55 ? -1 : 1) : Math.sin(face),
    side = 1 - depth * depth,
    back = depth < -0.55,
    t = time,
    strike = rig.focus,
    c = CLASS_DEFS[id]?.color || gold;
  const v = {
    a,
    turn,
    depth,
    side,
    wrap: Math.max(0, Math.min(1, (-depth + 0.08) / 0.86)),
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
    { p, oval, jewel } = b;

  g.save();
  g.lineJoin = 'round';
  const [width, height] = bodies[v.race] || bodies.human;
  if (!ride) g.translate(0, 18 * (1 - height));
  g.scale(dir, height);
  v.height = height;
  v.breadth = width * (v.stalker ? 0.93 : v.warrior ? 1.055 : 1) * (fem ? 0.88 : 1.035);
  if (kit.head?.design?.shadow && !dead && !a.portraitStill) helmShadow(g, v, low);
  if (award & 1 && !dead && a.mount !== 'eclipse') pinions(g, v, award, low);
  // A high strike passes over the leading shoulder, clear of the head.
  const high = Math.max(0, (-depth - 0.36) / 0.64) * strike;
  const shell = !!kit.head?.design?.rear;
  const wristX = (rig.gripX || 0) + high * (shell ? 15 : 12) + side * rig.guard * (shell ? 5 : 2),
    wristHeight =
      (rig.gripY || 0) -
      4 -
      high * (shell ? 12 : 5) -
      rig.saddle -
      1.4 * run * Math.abs(Math.sin(a.walkCycle || 0)) +
      rig.lift +
      breath * 0.55 * (1 - strike),
    glide = rig.reach;
  function carried() {
    if (!stored) return;
    g.save();
    if (rig.form === 'knives') {
      // Crossed scabbards. The hilts sit clear of the saddle on either side.
      g.translate(rig.x, rig.y - 10);
      g.rotate(rig.lean);
      for (const side of [-1, 1]) {
        const blade = side > 0 ? kit.weapon : kit.offhand;
        if (!blade) continue;
        g.save();
        g.scale(side, 1);
        g.rotate(-0.66);
        p('#332439', [-22, -3, 17, -4, 17, 4, -17, 3, -24, 0]);
        p(blade.rim || gold, [13, -6, 17, -8, 16, 0, 17, 8, 13, 6]);
        p('#4f3243', [16, -2.5, 30, -3, 30, 3, 16, 2.5]);
        for (let i = 18; i < 29; i += 4) p(blade.rim || gold, [i, -2, i + 2, -2, i + 1, 2, i - 1, 2], null);
        jewel(30, 0, 3.5, blade.gem || c);
        g.restore();
      }
      g.restore();
      return;
    }
    g.translate(rig.x, rig.y - 9);
    g.rotate(rig.lean + (v.ranger && !['gun', 'crossbow'].includes(a.look?.mainhand?.weapon) ? 0.72 : -0.86));
    g.scale(0.87, 0.87);
    g.translate(-(v.bow?.grip ?? 15), 0);
    weapon(g, b, { ...v, bow: v.bow && { ...v.bow, reload: 0 } });
    g.restore();
  }
  function sword() {
    if (stored) return;
    if (dead || a.portraitStill || a.fallT) return;
    g.save();
    g.translate(wristX, wristHeight);
    g.rotate(angle);
    if (glide) g.translate(glide, 0);
    g.save();
    weapon(g, b, v);
    g.restore();
    fingers(g, b, v, kit.hands?.base || v.skin);
    if (rig.twoHanded || v.bow?.hold > 0.95) {
      const grip = v.bow?.hand ?? -1;
      fingers(g, b, v, v.skin, grip);
      if (kit.ring) jewel(grip, 0, 1.55, kit.ring.gem);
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
        streamers(g, v);
        g.restore();
      }
    }
  }
  if (v.hemo && !(award & 1)) bloodMantle(g, b, v);
  const behind = back || (!rig.guard && Math.sin(angle) < -0.73);
  const beneathFace = !behind && !stored && (v.ranger || v.hemo);
  if (behind) sword();
  // Keep the back equipment in one rotating plane. The near edge swings past the
  // outside arm as we turn away. Partition it at the torso instead of fading gear.
  const { wrap } = v;
  const fabric = drape(v);
  const pennant = kit.cloak?.label === 'Mended Roadcloak';
  const hasTail = v.race === 'tidekin' || v.race === 'dreadborn';
  const hasPack = pennant || v.ranger || stored;
  const layered = fabric || hasTail || hasPack;
  function backLayer(near) {
    if (!layered || (near ? wrap === 0 : wrap === 1)) return;
    g.save();
    if (wrap > 0 && wrap < 1) {
      const rim = -30 + 68 * wrap;
      g.beginPath();
      g.rect(near ? -160 : rim, -160, near ? rim + 160 : 160 - rim, 320);
      g.clip();
    }
    if (fabric) {
      g.save();
      const billow = rig.northbound ? 0 : side;
      g.translate(-11.7 * billow, 0);
      g.scale(1 - 0.47 * billow, 1);
      cloak(g, b, v, fabric);
      g.restore();
    }
    if (hasPack) {
      g.save();
      g.translate(-18 * side, 0);
      g.scale(1 - 0.31 * side, 1);
      if (pennant || v.ranger) {
        g.save();
        g.translate(rig.x * 0.64, rig.y * 0.75);
        g.rotate(rig.lean * 0.74);
        if (pennant) standard(g, b, v);
        if (v.ranger) quiver(g, b, v);
        g.restore();
      }
      carried();
      g.restore();
    }
    if (hasTail) {
      g.translate(rig.x * 0.64, rig.y * 0.75);
      g.rotate(rig.lean * 0.74);
      tail(g, b, v);
    }
    g.restore();
  }
  backLayer(false);
  if (rig.curl === undefined) boots(g, b, v);
  if (ride) reins(g, v);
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
  g.save();
  g.scale(1 - 0.18 * side, 1);
  outfit(g, b, v);
  g.restore();
  if (rig.curl !== undefined) {
    // The raised legs overlap the coat and sit behind the forearms.
    g.save();
    g.scale(1 / breadth, 1);
    g.rotate(-lean);
    g.translate(-bodyX, -bodyY);
    boots(g, b, v);
    g.restore();
  }
  // Cast the lower rim onto the collar, leaving the chest insignia readable.
  if (!back) oval(1.6 * turn, -16.8, kit.head?.design?.rear ? 14 : 11, 3.7, '#0a061c63');

  const gripping = !stored && rig.twoHanded && !dead && !a.fallT;
  // Undo the torso roll for parts attached to the hands or back.
  function atRoot() {
    g.save();
    g.scale(1 / breadth, 1);
    g.rotate(-lean);
    g.translate(-bodyX, -bodyY);
  }
  for (const s of [1, -1]) {
    if (s < 0 && wrap > 0 && layered) {
      atRoot();
      backLayer(true);
      g.restore();
    }
    g.save();
    const shoulder =
      s * ((fem ? 14.4 : 16) - rig.yaw * (drawing || gripping ? 5 : 2.6) - (s > 0 ? 3.1 : 6.4) * side) + rig.hip * 0.27;
    const top = -13 - s * 2.1 * side;
    // The back edge crosses the inner arm first. Leave the elbow and shield in view.
    if (s < 0 && wrap > 0.48 && a.look?.cloak) {
      const cut = Math.max(-16, 16 - 64 * (wrap - 0.48));
      g.beginPath();
      g.moveTo(-100, -80);
      g.lineTo(cut - 2, -80);
      g.lineTo(cut - 1, -11);
      g.lineTo(cut - 4 + rig.step, 13);
      g.lineTo(cut - 7, 19);
      g.lineTo(-100, 50);
      g.clip();
    }
    g.translate(shoulder, top);
    // Inverse torso transform keeps both hands on the moving weapon even
    // for a short, broad hero strafing through a full draw.
    let hand;
    const reining = ride && stored;
    if (reining || (!stored && (s > 0 || drawing || gripping))) {
      const reach = v.bow ? (s > 0 ? v.bow.grip : v.bow.hand) : glide + (s > 0 ? 15 : -1),
        saddleSide = reining ? ride.dir * dir : 0,
        x =
          (reining ? (ride.vertical ? s * 10 : saddleSide * (s === saddleSide ? 16 : 3)) : wristX + reach * Math.cos(angle)) -
          bodyX,
        y =
          (reining
            ? ride.vertical
              ? -4 - rig.saddle
              : s === saddleSide
                ? -5 - rig.saddle
                : 2
            : wristHeight + reach * Math.sin(angle)) - bodyY;
      hand = {
        x: (x * Math.cos(lean) + y * Math.sin(lean)) / breadth - shoulder,
        y: y * Math.cos(lean) - x * Math.sin(lean) - top,
      };
    }
    if (!reining && (stored || (s < 0 && !gripping))) {
      const hip = v.fem && !v.stalker && !a.look?.offhand ? rest : 0;
      const idleX = rig.freeX - 1 + hip * 7,
        idleY = 15 + breath * 1.3 + rig.freeY - hip * 3.7;
      if (stored) {
        const beat = Math.sin(rig.phase - 0.72) * run;
        const lifted = v.mage ? 3 - s * 2 : v.necro ? 2.5 + s * 4.5 : v.stalker ? 4 : v.ranger ? 1.8 - 1.5 * s : 0;
        const open = v.stalker ? 4 : v.mage || v.necro ? 3 + 1.2 * breath : 0;
        hand = {
          x: s * (v.warrior ? 5.1 : 3 + open) + side * (s * 1.8 + 4 - s * beat * 9) + rig.look * 0.6,
          y: (v.warrior ? 18.6 - s : 16 - lifted) + s * step * 3 + breath - side * (s > 0 ? 4 : 2) - 3 * Math.abs(beat),
        };
      } else if (drawing) {
        // Reach for the nock, then lower the free arm in an arc after release.
        const hold = v.bow.hold;
        hand.x = idleX + (hand.x - idleX) * hold;
        hand.y = idleY + (hand.y - idleY) * hold - Math.sin(hold * Math.PI) * 4;
      } else hand = { x: idleX, y: idleY };
    }
    if (rig.curl !== undefined) {
      const k = rig.curl;
      const { kneeX, kneeY } = legChain(v, s);
      const x = kneeX - 2.8 * s - bodyX,
        y = kneeY + 8 - bodyY;
      hand.x += ((x * Math.cos(lean) + y * Math.sin(lean)) / breadth - shoulder - hand.x) * k;
      hand.y += (y * Math.cos(lean) - x * Math.sin(lean) - top - hand.y) * k;
    }
    if (rig.swim !== undefined) {
      const pull = rig.swim + (s * Math.PI) / 2;
      hand = { x: s * (7 + 10 * Math.sin(pull)), y: -19 * Math.cos(pull) };
    }
    if (rig.haul !== undefined) {
      const x = 18 - bodyX,
        y = (-17 - s * 8 + s * rig.haul * 6 - 18 * (1 - height)) / height - bodyY;
      hand = {
        x: (x * Math.cos(lean) + y * Math.sin(lean)) / breadth - shoulder,
        y: y * Math.cos(lean) - x * Math.sin(lean) - top,
      };
    }
    if (s < 0) guard = { x: hand.x + shoulder, y: hand.y + top };
    let { elbowX, elbowY } = elbow(hand, s, drawing, gripping);
    if (rig.curl) {
      elbowX += (s * 3 - elbowX) * rig.curl;
      elbowY += (13 - elbowY) * rig.curl;
    }
    sleeve(g, b, v, s, hand, elbowX, elbowY);
    g.restore();
    if (s > 0) pauldron(g, b, v, s, shoulder);
    else leftCap = shoulder;
  }
  // The upper limb and string pass behind the cheek as the bow comes to full draw.
  // Keep both palms, the arrow nock and the lower limb in their original grip frame.
  if (beneathFace) {
    atRoot();
    sword();
    g.restore();
  }
  g.save();
  g.translate(2 * turn + 1.75 * side + 0.94 * rig.look, -0.38 * breath + 1.45 * rig.hit);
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
  if (!a.portraitStill && !a.ropeRide && !a.dive && rig.curl === undefined) offhand(g, b, v, guard, lean, gripping, dead);
  g.restore();
  if (!behind && !beneathFace) sword();
  g.restore();
}
