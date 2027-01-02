// Class weapons and their item finishes, painted in the animated grip's local frame.
import { plume, pendant } from './goldwork.js';
import { machineBlade, machineFocus, machineCup, railScope } from './helixRelics.js';
import { weaponGlow, weaponLight } from './weaponEffects.js';
import { paintRelic } from './relicArt.js';
import { bladeTrail, fang, fingers, focusStaff, weaponFinish } from './classKit.js';
import { heldBow, staffSpark } from './castArt.js';

const ink = '#100e1b';
const silver = '#e4f5ff';

function sword(g, b, v, w) {
  const { p, ramp, oval, jewel } = b;
  const { rank, variant, rim, base, light, shade, gem } = w;
  if (v.rig.twoHanded) {
    p('#713a2d', [-9, 1, 10, -3, 11, 3, -9, 7]);
    jewel(-8, 4, 3.4, gem);
  }
  const grip = ramp(11, -5, 2, 8, '#bb7650', '#673323', '#351f2a');
  p(grip, [4, 0, 23, -7, 24, -1, 6, 5]);
  p(rim, [4, -1, 8, -1, 10, 4, 6, 6, 3, 4], ink, 1);
  // The old billhook is chipped and stained, but its hook ends on the same strike arc.
  if (!rank) {
    p(
      ramp(36, -14, 2, 12, '#6b3c31', '#964e33', '#ad9080', '#716162'),
      [20, -8, 42, -14, 51, -14, 54, -10, 51, -4, 48, -7, 41, -6, 39, -8, 38, -5, 21, 1],
    );
    p('#e3d6be', [22, -2, 38, -6, 38, -5, 22, 0], null);
    p('#eddcbd', [42, -7, 49, -9, 52, -11, 51, -5, 48, -7, 42, -6], null);
    p('#753d2d', [27, -8, 34, -9, 31, -7, 35, -7, 26, -4], null);
    p('#836553', [17, -10, 21, -11, 25, 3, 21, 4]);
    oval(21, -4, 1.3, 1.3, '#edd4a6');
    return;
  }
  // A raised central ridge and polished bevel distinguish the metal from its coloured fuller.
  const steel = ramp(31, -10, 10, 8, light, silver, base, shade);
  const hilt = ramp(19, -14, 4, 18, silver, rim, shade, rim);
  const upper = variant === 1 ? [34, -15, 34, -12] : variant === 2 ? [44, -14, 47, -17] : [38, -13];
  p(steel, [20, -9, ...upper, 54, -14, 45, -4, 23, 2]);
  p(shade, [22, -4, 53, -14, 44, -5, 24, 1], null);
  p(silver, [22, -8, ...upper, 53, -14, 37, -11, 24, -6], null);
  p(light, [25, -1, 44, -7, 53, -13, 45, -5, 24, 1], null);
  p(base, [25, -4, 46, -11, 33, -5, 31, -6, 28, -3], null);
  if (rank >= 3) {
    p(gem, [24, -5, 37, -9, 36, -7, 49, -12, 34, -5, 34, -7, 26, -3], null);
    if (rank >= 4) {
      p(steel, [25, -9, 35, -19, 34, -14, 49, -20, 42, -12, 30, -10], ink, 1.15);
      p(light, [27, -10, 34, -17, 32, -13, 47, -19, 39, -14], null);
      if (rank === 5) {
        p(hilt, [27, 0, 37, -4, 34, 1, 45, -4, 34, 6], ink, 1.2);
        p(gem, [29, 0, 35, -2, 33, 1, 39, 0, 34, 4], null);
      }
    }
    p(hilt, [19, -8, 16, -16, 23, -12, 29, -13, 26, -8, 21, -6], ink, 1);
    p(hilt, [21, -1, 29, 0, 33, 4, 27, 3, 24, 8], ink, 1);
  }
  p(hilt, [16, -11, 23, -13, 22, -9, 27, -5, 25, 1, 29, 6, 22, 4, 18, -4], ink, 1);
  if (rank >= 2) jewel(22, -4, rank === 5 ? 4 : 3, gem);
  else oval(21, -4, 1.8, 1.8, shade);
  if (rank >= 4) {
    for (let i = 0; i < 3; i++) {
      const f = (v.t * 1.5 + i / 3) % 1;
      oval(27 + i * 8 + f * 2, -8 - i * 2 - f * 10, 1.5 * (1 - f), 1.5 * (1 - f), gem);
    }
    if (rank === 5) {
      p(rim, [27, -10, 31, -17, 32, -12, 42, -16, 37, -11], ink, 0.84);
      jewel(32, -13, 2, gem);
    }
  }
}

function polearm(g, b, w, hammer) {
  const { p, ramp, jewel, oval } = b;
  const { variant, rank, base, rim, shade, light, gem } = w;
  p(ramp(-8, -3, 0, 6, '#ffbf79', '#904729', '#412236'), [-9, -3, 44, -5, 46, 1, -9, 3]);
  p(rim, [-9, -5, -5, -4, -4, 4, -9, 5, -13, 0], ink, 1);
  for (let x = -4; x <= 20; x += 4) p('#512538', [x, -2, x + 2, -2, x + 4, 2, x + 2, 2], null);
  p(rim, [20, -5, 25, -5, 27, 3, 22, 4], ink, 1);
  const forged = ramp(27, 0, 19, 8, shade, base, light, shade);
  const edge = ramp(26, 9, 23, 8, light, silver, '#7b86a1', silver);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(1, d);
    if (hammer) {
      // Bell of the Drowned. A flared skirt over a recessed belfry.
      p(forged, [27, -1, 47, -1, 46, 7, 50, 13, 49, 17, 25, 17, 24, 13, 28, 6]);
      p(shade, [30, 2, 44, 2, 46, 12, 28, 12], ink, 0.75);
      p(rim, [28, 4, 31, 6, 31, 10, 44, 10, 43, 5, 46, 3, 48, 12, 26, 12], null);
      p(edge, [24, 12, 50, 12, 51, 15, 48, 18, 26, 18, 23, 15], ink, 1.1);
      p(silver, [25, 13, 49, 13, 44, 15, 26, 14], null);
      if (rank >= 3) p(gem, [32, 2, 42, 2, 37, 10], ink, 0.7);
      if (rank >= 4) p(rim, [25, 10, 20, 5, 25, 6, 24, 1, 29, 4, 29, 9], ink, 1);
    } else {
      const heel = variant === 1 ? 20 : 23;
      p(forged, [27, -1, 42, -2, 53, 12, 42, 18, heel, 21, 30, 12, 29, 7]);
      p(shade, [29, 2, 39, 3, 49, 11, 29, 18, 34, 11], null);
      p(edge, [heel, 21, 35, 14, 44, 10, 46, 11, 48, 8, 53, 12, 45, 18, 35, 21], ink, 0.9);
      p('#ffffec', [24, 20, 39, 13, 35, 17], null);
      if (rank >= 2) p(rim, [29, 2, 38, 3, 45, 8, 35, 11, 38, 8, 31, 7], ink, 0.7);
      if (rank >= 3) p(gem, [32, 3, 42, 8, 38, 8, 36, 11], null);
      if (rank >= 4) p(rim, [31, 4, 23, 7, 27, 9, 25, 15, 32, 10, 36, 7], ink, 1);
    }
    g.restore();
  }
  if (rank === 5) p(rim, [43, -5, 51, -5, 48, -2, 56, 0, 48, 2, 51, 5, 43, 5]);
  p(rim, [28, 0, 32, -4, 37, -7, 43, -4, 47, 0, 38, 6, 33, 4], ink, 1);
  if (rank >= 2) jewel(37, 0, 4.2, gem);
  else oval(37, 0, 3, 3, shade);
}

function chalice(g, b, v, w) {
  const { p, ramp, oval, jewel } = b;
  const { rank, rim, shade, base, variant, gem, light } = w;
  // The stem stays fixed in the hand while the suspended drop moves with the cast.
  g.translate(15, 0);
  g.rotate(-v.rig.angle * 0.7 + 0.12 + v.rig.focus * 0.42 + Math.sin(v.t * 2) * 0.055);
  g.translate(0, 2.6);
  const metal = rank
    ? ramp(-11, -11, 20, 0, shade, base, light, base, shade)
    : ramp(-11, -11, 20, 0, '#565263', '#e2ded5', '#867774', '#494552');
  const lip = rank ? rim : '#c4bab0';
  if (rank >= 2) {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      p(lip, [8, -16, 15, -19, 13, -10, 6, -6, 9, -10, 12, -15, 8, -13], ink, 1);
      if (rank >= 4) p(lip, [11, -15, 16, -26, 10, -21, 9, -24, 6, -14], ink, 1);
      g.restore();
    }
  }
  p(metal, [-7, 5, -2, 1, -2, -6, -8, -9, -11, -18, 11, -18, 8, -9, 2, -6, 2, 1, 7, 5]);
  p(lip, [-11, -17, 11, -17, 9, -14, -9, -14], ink, 0.7);
  oval(0, -18, 11.7, 3.1, ink);
  oval(0, -18, 10.5, 2.4, lip);
  oval(0, -17.6, 9.3, 1.6, '#c41544');
  if (rank) {
    p(rim, [-8, -14, 0, -10, 8, -14, 5, -9, 0, -7, -5, -9], ink, 0.65);
    jewel(0, -11, 2.4 + 0.28 * variant, gem);
  } else p('#413a4b', [-7, -13, -4, -12, -5, -10], null);
  if (w.label === 'God Machine') machineCup(g, v.t, w.socket && w.gem);
  staffSpark(g, v, 0, -27);
  const y = -27 + Math.sin(v.t * 3) * 2;
  if (rank === 5) {
    for (const s of [-1, 1]) {
      const phase = v.t * 3 + s * 1.57;
      jewel(10 * Math.sin(phase), y + Math.cos(phase) * 3, 1.8, gem);
    }
  }
  g.translate(0, y);
  const r = rank ? 5.2 : 3.6;
  p(
    ramp(-r, -r, r, r * 2, '#ffb095', '#ff1049', '#7d063c'),
    [0, -r * 1.6, r, 0, r * 0.75, r, 0, r * 1.45, -r * 0.75, r, -r, 0],
    ink,
    1,
  );
  oval(-1, 0, 1, 2, '#fff5df');
}

export function weapon(g, b, v) {
  const { a, mage, necro, stalker, ranger } = v;
  const w = weaponFinish(v);
  const magic = a.bloodWeapon ? '#ff3652' : weaponLight(w.signature) || w.design?.light || v.blade || v.c;
  if (!ranger && !mage && !necro) bladeTrail(g, v, magic);
  const equipped = v.rig.form;
  const form =
    equipped === 'gun' || equipped === 'crossbow'
      ? equipped
      : v.rig.drawing || v.rig.cast === 'nock' || v.rig.cast === 'salvo'
        ? 'bow'
        : equipped;
  if (stalker) g.globalAlpha *= 1 - v.rig.hide;
  // A cross-class item still meets the rig's original palm. An idle ranger
  // carries the grip farther forward than a warrior holding the same sword.
  if (form !== 'bow' && v.bow) g.translate(v.bow.grip - 15, 0);
  g.save();
  const machine = w.label === 'God Machine';
  const socket = w.socket && w.gem;
  if (w.family === 'kestrel' && w.design) {
    if (form === 'knives') g.translate(15, 0);
    else if (form === 'chalice') {
      g.translate(15, 0);
      g.rotate(-v.rig.angle * 0.7 + 0.12 + v.rig.focus * 0.42 + Math.sin(v.t * 2) * 0.055);
      g.translate(0, 2.6);
      staffSpark(g, v, 0, -25);
    } else if (form === 'staff' || form === 'skull') staffSpark(g, v, 39, -8);
    paintRelic(g, w.design, v.t, v.rig.flash);
    if (socket) b.jewel(...w.design.socket, 2.7, socket);
  } else if (machine && (form === 'sword' || form === 'knives')) {
    g.translate(15, 0);
    machineBlade(g, v.t, form === 'knives', socket);
  } else if (w.design && (form === 'sword' || form === 'axe')) {
    // Let the rear blade clear the face while keeping the haft under the fingers.
    if (form === 'axe') {
      g.translate(6, 0);
      g.scale(0.96, 0.84);
    }
    paintRelic(g, w.design, v.t, v.rig.flash);
    if (w.socket) b.jewel(w.design.gemX, 0, 3.3, w.gem);
  } else if (form === 'chalice') chalice(g, b, v, w);
  else if (form === 'axe' || form === 'hammer') polearm(g, b, w, form === 'hammer');
  else if (form === 'gun' || form === 'crossbow') {
    longarm(g, b, v, w, form === 'gun');
    if (machine) railScope(g, v, socket);
  } else if (form === 'bow') heldBow(g, b, v, w);
  else if (form === 'knives') {
    g.translate(15, 0);
    fang(g, b, v, magic, w);
  } else if (form === 'staff' || form === 'skull') {
    staffSpark(g, v, 39, -8);
    if (machine) machineFocus(g, v, form === 'skull', socket);
    else focusStaff(g, b, v, magic, w, form === 'skull');
  } else {
    if (v.rig.twoHanded && !a.portraitStill) {
      g.translate(15, 0);
      g.scale(1.23, 1.35);
      g.translate(-15, 0);
    }
    sword(g, b, v, w);
  }
  g.restore();
  if (w.signature) weaponGlow(g, v, form);
}

// What the other hand holds, inside the leaning torso. guard: where that hand is; gripping: it helps to hold the weapon.
export function offhand(g, b, v, guard, lean, gripping, dead) {
  const { a, rig } = v,
    off = v.kit.offhand,
    second = (v.warrior || (v.stalker && a.look?.offhand?.weapon === 'sword')) && a.look?.offhand?.weapon;
  g.save();
  if (rig.stored) {
    // Only a shield can be seen, on the back.
    if (v.warrior && v.wrap > 0 && off && !second && !gripping) {
      g.translate(-14 * v.side, -9);
      g.scale(v.wrap, 0.68 + 0.32 * v.wrap);
      shield(b, v, off);
    }
  } else if ((v.mage || v.necro) && off) {
    g.translate(guard.x - 4, guard.y - 5 + Math.sin(v.t * 3) * 1.6);
    g.rotate(0.16 * Math.sin(v.t * 1.9) - 0.25 * rig.focus);
    tome(b, v, off);
    g.scale(0.4, 0.45);
    pendant(g, off, v.t);
  } else if (second && off && !gripping && !a.fallT && !dead) {
    g.translate(guard.x, guard.y);
    g.rotate(0.46 - 1.56 * rig.second + rig.step * 0.09 - lean);
    g.scale(-0.84, 0.84);
    g.translate(-15, 0);
    weapon(g, b, { ...v, kit: { ...v.kit, weapon: off }, rig: { ...rig, form: second, flash: rig.offFlash }, blade: off.gem });
    fingers(g, b, v, v.kit.hands?.base || v.skin);
    if (v.kit.ring) b.jewel(15, 0, 1.6, v.kit.ring.gem);
  } else if (v.warrior && off && !second && !gripping) {
    const angle = v.depth;
    const inner = angle < -0.22;
    const width = inner ? (-0.22 - angle) * 0.43 : (angle + 0.22) * 0.75;
    g.translate(guard.x - 3 - v.wrap * 3, guard.y);
    g.rotate(-0.17 * angle + rig.step * 0.15);
    g.scale(0.08 + width, 1);
    if (inner) shieldInside(b, off);
    else {
      shield(b, v, off);
      g.scale(0.58, 0.58);
      if (off.family !== 'hollow') pendant(g, off, v.t);
    }
  } else if (v.ranger && off) {
    g.translate(guard.x, guard.y - 3);
    if (rig.drawing) g.scale(0.77, 0.77);
    g.scale(0.52, 0.52);
    pendant(g, off, v.t);
  } else if (v.stalker && off && !a.fallT && !dead) {
    g.translate(guard.x, guard.y);
    g.rotate(3.32 - 4.85 * rig.second + rig.step * 0.1 - lean);
    g.scale(0.81, -0.81);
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
    if (off.label === 'God Machine') machineBlade(g, v.t, true, off.socket && off.gem);
    else if (off.family === 'kestrel' && off.design) {
      paintRelic(g, off.design, v.t, rig.offFlash);
      if (off.socket) b.jewel(...off.design.socket, 2.7, off.gem);
    } else fang(g, b, v, off.gem, off);
    weaponGlow(g, v, 'knives', true);
    if (!a.portraitStill) fingers(g, b, v, v.skin, 0);
    if (v.kit.ring) b.jewel(0, 0, 1.6, v.kit.ring.gem);
  }
  g.restore();
}
function tome({ p, jewel }, v, off) {
  p(v.trim, [-7, -6, 3, -8, 7, -5, 7, 6, -5, 8, -7, 5]);
  p(off.base, [-7, -6, 3, -8, 4, 4, -6, 6], ink, 0.92);
  p(silver, [-5, 6, 4, 4, 7, 4, 5, 6, -4, 7], null);
  jewel(-1, -1, 3.1, off.gem);
}
function shieldInside({ p }, off) {
  p(off.rim, [-10, -9, 0, -12, 10, -9, 9, 6, 0, 14, -9, 6]);
  p(off.shade || ink, [-8, -7, 0, -9, 8, -7, 7, 5, 0, 11, -7, 5]);
  p('#a47754', [-9, -2, 9, -2, 9, 2, -9, 2]);
}
function shield({ p, ramp, jewel }, v, off) {
  const rim = ramp(-8, -11, 12, 21, '#fff9b7', off.rim, '#9d5323');
  const edge = ramp(-6, -8, 10, 18, off.light, off.base, ink);
  if (off.family === 'hollow') {
    p(off.rim, [-12, -13, -5, -8, 0, -14, 5, -8, 12, -13, 9, -1, 12, 1, 0, 16, -12, 1, -9, -1]);
    p(edge, [-9, -8, 0, -6, 9, -8, 6, 4, 0, 12, -6, 4]);
    p(off.rim, [-8, -4, 0, -6, 8, -4, 0, 5], ink, 1);
    jewel(0, -2, 3.5, off.gem);
    p(ink, [0, -5, 1, -2, 0, 1, -1, -2], null);
  } else if (off.family === 'death') {
    p(rim, [-11, -12, -4, -8, 0, -13, 4, -8, 11, -12, 8, 3, 11, 5, 0, 15, -11, 5, -8, 3]);
    p(edge, [-8, -8, 0, -5, 8, -8, 6, 4, 0, 12, -7, 4]);
    p(off.rim, [-8, -6, 0, -1, 8, -6, 5, 1, 0, 7, -5, 1], null);
    jewel(0, 0, 3.7, off.gem);
  } else if (v.fem) {
    p(rim, [-11, -10, -4, -8, 0, -13, 5, -8, 11, -10, 8, 4, 0, 14, -8, 4]);
    p(edge, [-8, -7, -3, -5, 0, -9, 4, -5, 8, -7, 5, 3, 0, 10, -5, 3]);
    p(v.trim, [-6, -4, 0, -1, 6, -4, 0, 5], null);
    jewel(0, -1, 3.2, off.gem);
  } else {
    p(rim, [-10, -7, 0, -11, 10, -7, 8, 5, 0, 14, -8, 6]);
    p(edge, [-8, -5, 0, -8, 7, -5, 6, 4, 0, 10, -6, 5]);
    jewel(0, 0, 4, off.gem);
  }
}

// Both stocks are braced at the forward grip. The free hand cycles a lever after firing.
function longarm(g, b, v, w, rifle) {
  const { p, ramp, oval } = b,
    { rim, shade, light, gem, base } = w;
  if (w.rank >= 3) {
    g.save();
    g.translate(15, -5);
    g.scale(-0.78, 0.69);
    if (w.family === 'unburnt') plume(g, w);
    else if (w.variant === 0) p(rim, [0, 0, 8, -13, 8, -7, 16, -10, 12, -3, 20, -3, 12, 3]);
    else if (w.variant === 1) p(base, [0, 1, 3, -9, 9, -4, 17, -12, 13, -1, 17, 2, 8, 4]);
    else p(rim, [0, 1, 3, -6, 15, -7, 11, -1, 19, 1, 6, 4]);
    g.restore();
  }
  const { fired = 2, kick = 0, reload = 0 } = v.bow || {};
  const steel = ramp(0, -9, 0, 12, light, base, shade, ink),
    wood = ramp(0, -5, 2, 13, '#e49a52', '#853826', '#431e25');
  p(wood, [-13, -4, 11, -5, 31, -4, 31, 2, 10, 1, 5, 6, 1, 6, 0, 3, -14, 9]);
  p(rim, [-15, -5, -10, -4, -9, 7, -14, 10], ink, 1.4);
  p(steel, [3, -7, 24, -8, 25, 1, 10, 3, 3, 0]);
  p(rim, [4, 0, 12, 1, 11 + reload * 6, 7 + reload * 3, 5, 8], ink, 1);
  oval(9, -3, 3, 3, ink);
  oval(9, -3, 2, 2, gem);
  if (rifle) {
    p(steel, [14, -8, 43, -8, 46, -1, 14, -1]);
    p(light, [15, -7, 43, -7, 41, -5.6, 15, -5], null);
    p(rim, [17, -7, 19, -13, 23, -13, 25, -6], ink, 1);
    p(steel, [11, -10, 11, -14, 29, -14, 31, -9, 15, -9], ink, 1);
    oval(29, -11.5, 2.3, 3.3, gem);
    for (const x of [31, 42]) p(rim, [x - 2, -9, x + 2, -10, x + 3, 1, x, 2], ink, 1);
    p(steel, [43, -10, 51, -12, 51, 2, 44, 1]);
    if (w.rank >= 4) {
      // Vent fins hang below the barrel and follow the same recoil as the sight.
      p(steel, [25, -2, 43, -4, 48, 5, 42, 3, 40, 8, 34, 3, 31, 6], ink, 1.1);
      p(rim, [28, -1, 44, -2, 46, 1, 38, 0, 39, 5, 35, 1, 32, 3], ink, 0.76);
      for (let x = 27; x < 41; x += 5) p(gem, [x, -8, x + 2, -11, x + 4, -11, x + 2, -8], ink, 0.7);
      if (w.rank === 5) p(rim, [44, -9, 41, -16, 49, -12, 52, -14, 51, -9], ink, 1.1);
    }
    oval(51, -5, 2.4, 6, ink);
    if (fired >= 0 && fired < 0.2) {
      g.save();
      g.translate(52, -5);
      if (kick > 0.08) {
        g.save();
        g.scale(kick, kick);
        p('#ff8524', [0, 4, 16, 12, 10, 4, 34, -1, 12, -5, 17, -14, 0, -4], null);
        p('#fffbc0', [0, 3, 10, 1, 21, -1, 5, -4, 0, -2], null);
        g.restore();
      }
      g.globalAlpha *= 0.58 * (1 - fired / 0.2);
      for (let i = 0; i < 5; i++)
        oval(4 + i * 2 + fired * 60, -fired * (34 + i * 11) + i, 2 + fired * 18, 3 + fired * 12, '#f4dcc5');
      g.restore();
    }
  } else {
    const bend = fired > 0 && fired < 0.18 ? 1 - easeReload(fired) : 0,
      latch = 8 + 24 * bend;
    p(steel, [9, -7, 40, -7, 38, -1, 17, 1]);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(0, -4);
      g.scale(1, side);
      const tip = 21 + 8 * bend;
      g.strokeStyle = '#fcf8df';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(latch, 0);
      g.lineTo(tip, 25);
      g.stroke();
      p(steel, [27, 0, 38, 0, 35, 13, tip, 27, tip - 5, 25, 27, 11]);
      p(rim, [29, 3, 34, 5, tip, 24, 31, 11], null);
      if (w.rank >= 4) {
        // The forward hooks travel with the limb tips, clear of the string.
        p(steel, [34, 3, 43, 8, 38, 10, 41, 15, tip + 1, 25, 34, 11], ink, 1.25);
        p(rim, [35, 5, 40, 8, 36, 9, 39, 14, tip + 3, 22, 35, 13], null);
        p(gem, [34, 7, 37, 13, tip + 6, 19, 34, 13], null);
        if (w.rank === 5) b.jewel(36, 10, 2.6, gem);
      }
      oval(tip, 24, 3, 3, ink);
      oval(tip, 24, 1.8, 1.8, gem);
      g.restore();
    }
    if (fired < 0 || fired > 0.18) {
      p('#dcfaff', [9, -5, 39, -6, 40, -3, 9, -3], ink, 1);
      p(light, [37, -10, 50, -5, 37, 0, 39, -5], ink, 1.2);
      p(gem, [6, -9, 15, -7, 20, -4, 11, -4], ink, 1);
    }
  }
}
const easeReload = (t) => Math.min(1, Math.max(0, (t - 0.025) / 0.155));
