// Vorrakai. Each neck follows its own tell through recoil, lunge, impact and recovery.
import { hash2 } from '../core/math.js';
import { player, state } from '../core/state.js';
import { ctx, stillCanvas } from './canvas.js';
import { glow, shade } from './landscape.js';
import { acrossFloor, beam } from './spellfront.js';
import { aerie, HEART_EXPOSED } from '../world/bellCaves.js';

const { cos, sin, PI, min, max, hypot, atan2, floor } = Math;
const tau = PI * 2;
const sides = [-1, 1];
const obsidian = '#150c1a',
  gold = '#ffb447',
  hot = '#fff19b',
  deep = '#b52510';
const ANVIL = 0,
  CROWN = 1,
  LASH = 2;
// width: half that of the skull; neck: half the thickness of the neck; tell: the colour of its warnings.
const HEADS = [
  { width: 49, neck: 39, hide: '#544051', trim: '#b08779', tell: '#ff8b28' },
  { width: 39, neck: 43, hide: '#883423', trim: '#ffad41', tell: '#ff5359' },
  { width: 30, neck: 30, hide: '#6e1c29', trim: '#fd7035', tell: '#ef59ef' },
];
const unit = (k) => min(1, max(0, k));
function ease(k) {
  k = unit(k);
  return k * k * (3 - 2 * k);
}
// Skulls and the heart are stretched point by point: a stroke under an uneven scale is painted by the processor in Firefox
// (render/canvas.js).
let wide = 1,
  tall = 1;
function stretched(x, y, draw) {
  wide = x;
  tall = y;
  draw();
  wide = tall = 1;
}
function path(colour, edge, ...points) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i] * wide, points[i + 1] * tall);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  if (!edge) return;
  ctx.lineWidth = 1.75;
  ctx.strokeStyle = edge;
  ctx.stroke();
}
function oval(x, y, rx, ry, colour, tilt = 0) {
  ctx.beginPath();
  ctx.ellipse(x * wide, y * tall, rx * wide, ry * tall, tilt, 0, tau);
  ctx.fillStyle = colour;
  ctx.fill();
}
// The same drawing for the left and the right side.
function mirrored(draw) {
  for (const side of sides) {
    ctx.save();
    ctx.scale(side, 1);
    draw(side);
    ctx.restore();
  }
}
// Eight tongues that lick upwards.
function flames(x, y, size, time) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 8; i++) {
    const rise = (i * 0.314 + time * 1.37) % 1,
      at = size * sin(i * 12.123 + rise * 2) * 0.6,
      foot = size * (1 - rise);
    ctx.beginPath();
    ctx.moveTo(at - foot, 0);
    ctx.quadraticCurveTo(at + foot, -size * 0.94, at + sin(7 * rise) * size * 0.52, -size * (0.8 + 2.12 * rise));
    ctx.quadraticCurveTo(at + foot * 0.5, -foot * 1.4, at + foot * 0.84, 0);
    ctx.fillStyle = i < 5 ? '#ff4805cb' : '#ffb815ce';
    ctx.fill();
  }
  glow(0, -size, size * 2.3, '#ff6a03', 0.68);
  ctx.restore();
}
// A horn from its root over the bend to the tip, of iron or (bright) of bone.
function horn(rootX, rootY, bendX, bendY, tipX, tipY, bright = false) {
  ctx.beginPath();
  ctx.moveTo(rootX, rootY);
  ctx.quadraticCurveTo(bendX, bendY, tipX, tipY);
  ctx.quadraticCurveTo(bendX + 6, bendY + 24, rootX + 24, rootY + 7);
  ctx.closePath();
  ctx.fillStyle = bright ? '#ab692d' : '#2b1824';
  ctx.strokeStyle = obsidian;
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(rootX + 4, rootY);
  ctx.quadraticCurveTo(bendX, bendY, tipX, tipY);
  ctx.quadraticCurveTo(bendX + 5, bendY + 9, rootX + 13, rootY + 2);
  ctx.fillStyle = bright ? '#ffde85' : '#a2543d';
  ctx.fill();
}

// ---- The heads ---------------------------------------------------------------------------------------------------------
// One side of what grows round the skull: the Anvil's ram horns, the Lash's frill, the Crown's spikes.
function crest(index) {
  const { trim } = HEADS[index];
  if (index === ANVIL) {
    ctx.beginPath();
    ctx.moveTo(25, -18);
    ctx.bezierCurveTo(133, -126, 105, 102, 46, 17);
    ctx.quadraticCurveTo(91, 28, 66, -24);
    ctx.quadraticCurveTo(57, -44, 46, 1);
    ctx.closePath();
    ctx.fillStyle = '#362432';
    ctx.strokeStyle = obsidian;
    ctx.lineWidth = 4;
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const a = i * 0.375 - 1.46,
        x = 66 + 19 * cos(a),
        y = -9 + 44 * sin(a);
      path(i % 3 === 1 ? gold : '#a56845', null, x, y, x - 12 * cos(a), y - 15 * sin(a), x - 4 * sin(a), y + 4 * cos(a));
    }
    horn(32, -25, 46, -38, 48, -75);
  } else if (index === LASH) {
    path('#391320', obsidian, 8, -38, 43, -69, 76, -54, 63, 2, 28, 61, 18, 40);
    for (let i = 0; i < 5; i++) {
      const y = -52 + 19 * i;
      path(i % 2 ? '#892029' : '#ba3623', obsidian, 22, y, 68 - i * 7, y - 8, 25, y + 17);
      path(trim, null, 26, y + 4, 64 - i * 7, y - 6, 32, y + 8);
    }
    horn(9, -39, 23, -56, 47, -83, true);
  } else {
    for (let i = 0; i < 3; i++) horn(6 + 14 * i, -35 + 12 * i, 14 + 39 * i, -62 + 7 * i, 16 + 39 * i, -113 + 35 * i, i === 1);
    path('#fca62a', obsidian, 3, -28, 14, -84, 20, -49, 32, -71, 34, -24);
  }
}
// The throat, and the lower jaw with its tusks. drop: how far it hangs open.
function jaws({ width, hide }, drop) {
  oval(0, 17 + drop * 0.36, width * 0.86, 25 + drop * 0.73, obsidian);
  oval(0, 28 + drop * 0.38, width * 0.68, 13 + drop * 0.72, deep);
  oval(0, 31 + drop * 0.47, width * 0.44, 9 + drop * 0.52, '#ff971e');
  mirrored(() => {
    path(hide, obsidian, -2, 42 + drop, width * 0.81, 26 + drop * 0.75, width * 0.5, 51 + drop, 0, 59 + drop);
    path('#ffd69a', obsidian, width * 0.49, 42 + drop, width * 0.78, 12 + drop, width * 0.71, 41 + drop);
  });
}
function skull(index, strike) {
  const { hide, trim } = HEADS[index];
  mirrored(() => {
    path(hide, obsidian, -2, -47, 29, -44, 50, -17, 45, 9, 29, 28, -2, 24);
    path('#251323', obsidian, 25, -16, 65, -33, 48, -4, 66, -8, 39, 26, 23, 17);
    path(trim, null, 29, -15, 61, -29, 38, -9);
    path('#fa541c', null, 14, -17, 30, -30, 24, -14, 47, -5, 30, -9, 22, 11);
    // The eye under its brow.
    path('#150d18', null, 5, -10, 41, -21, 25, 1, 9, 5);
    oval(20, -7, 13, 5 + strike * 2, hot, -0.45);
    oval(21, -8, 1.6, 5, obsidian);
    glow(20 * wide, -8 * tall, 17 + strike * 10, '#ff8400', 0.74);
    path(hide, obsidian, 1, -29, 21, -41, 44, -23, 32, -21, 10, -10);
    path(trim, null, 10, -15, 21, -38, 36, -25, 23, -27);
    // Teeth; the Lash has fangs.
    for (let i = 0; i < 3; i++) {
      const x = 8 + i * 9,
        fang = i === 2 && index === LASH ? 28 : 0;
      path(i === 2 ? hot : '#d09156', obsidian, x - 5, 19, x + 5, 13, x - 2, 36 + i * 3 + fang);
    }
  });
  path('#3b2029', obsidian, -24, 14, -10, -8, 0, -30, 10, -8, 24, 14, 18, 28, 0, 35, -18, 28);
  path(trim, null, 0, -26, 10, -4, 0, 11, -7, -4);
  path('#190e1b', obsidian, -22, 18, 0, 8, 22, 18, 16, 27, 0, 33, -16, 27);
  for (const side of sides) oval(11 * side, 20, 6, 2.5, strike > 0.5 ? hot : '#ef521c', -0.5 * side);
  if (index === CROWN) {
    path(obsidian, gold, 0, -63, 10, -44, 0, -28, -10, -44);
    oval(0, -44, 5, 10, hot);
    glow(0, -44 * tall, 24, '#ffa114', 0.65);
  } else if (index === ANVIL) {
    path('#593445', obsidian, -26, -46, 0, -70, 26, -46, 0, -24);
    path('#d48e64', null, -23, -46, 0, -66, 3, -56, 0, -28);
  }
}
function head(index, time, open, strike) {
  flames(0, -32, 20 + strike * 12, time);
  mirrored(() => crest(index));
  jaws(HEADS[index], open * (index === LASH ? 39 : 28));
  stretched(HEADS[index].width / 41, index === ANVIL ? 0.88 : 1, () => skull(index, strike));
}

// ---- Necks and heart ------------------------------------------------------------------------------------------------------
// The flowing lava inside them: 80 x 384 pixels, twice below each other so that it can scroll.
const LOOP = 384;
let lava;
function lavaTexture() {
  if (lava) return lava;
  lava = stillCanvas(80, LOOP * 2);
  const g = lava.getContext('2d'),
    image = g.createImageData(80, LOOP * 2);
  const heat = [
    [55, 13, 26],
    [130, 22, 18],
    [198, 41, 6],
    [255, 89, 6],
    [255, 157, 12],
    [255, 215, 59],
    [255, 245, 164],
  ];
  for (let y = 0; y < LOOP; y++) {
    const a = (tau * y) / LOOP;
    for (let x = 0; x < 80; x++) {
      const across = (x - 40) / 40,
        fold = across + 0.16 * sin(a * 6 + across * 5) + 0.17 * sin(2 * a - across * 3),
        veins =
          0.16 * cos(fold * 14 + sin(a * 6) * 3) + 0.07 * cos(fold * 25 - a * 13) + 0.08 * sin(42 * across + sin(a * 24) * 1.6);
      const k = unit(0.86 - 0.63 * Math.abs(across) + 0.135 * sin(a * 5 + across * 11) + veins + 0.07 * hash2(x, y)) * 5.999,
        step = floor(k),
        at = (y * 80 + x) * 4;
      for (let c = 0; c < 3; c++) image.data[at + c] = heat[step][c] + (heat[step + 1][c] - heat[step][c]) * (k - step);
      image.data[at + 3] = 255;
    }
  }
  image.data.copyWithin(80 * LOOP * 4, 0, 80 * LOOP * 4);
  g.putImageData(image, 0, 0);
  return lava;
}
// From the body to the head at (x, y). pulse: its strike gathers.
function neck(index, x, y, time, pulse) {
  const side = index - 1,
    thick = HEADS[index].neck,
    count = min(31, 13 + floor(hypot(x, y) / 38)),
    near = side * 142 + sin(time * 2 + index) * 23, // how far it swings out near the body, and near the head
    far = side * 108 + cos(time * 1.9 + index) * 24;
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const k = i / count,
      bow = sin(k * PI);
    return {
      x: side * 18 * (1 - k) + x * k + bow * (near * (1 - k) + far * k),
      y: -35 * (1 - k) + y * k - 78 * bow,
    };
  });
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p.x, p.y);
  for (const [colour, width] of [
    [obsidian, thick * 2.16],
    ['#a02215', thick * 2],
    ['#fe590f', thick * 1.57],
    [gold, thick * 0.88],
  ]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  // Each piece of it: where it ends, its direction and its length.
  const pieces = points.slice(1).map((p, i) => {
    const q = points[i];
    return { x: p.x, y: p.y, angle: atan2(p.y - q.y, p.x - q.x) + PI / 2, length: hypot(p.x - q.x, p.y - q.y) };
  });
  const texture = lavaTexture();
  let flow = (time * 126 + pulse * 52) % LOOP;
  pieces.forEach(({ x: px, y: py, angle, length }, i) => {
    const half = thick * (0.78 + 0.065 * sin(time * 8 - (i + 1) * 0.83) + pulse * 0.06);
    flow = (flow + LOOP - length) % LOOP;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.drawImage(texture, 0, flow, 80, length + 2, -half, -1, 2 * half, length + 2);
    ctx.restore();
  });
  // Sparks that run up through it.
  for (let i = 0; i < 14; i++) {
    const at = ((i / 14 + time * 0.62) % 1) * count,
      k = at - floor(at),
      p = points[floor(at)],
      q = points[floor(at) + 1];
    oval(p.x + (q.x - p.x) * k + thick * 0.18 * cos(i * 21 + time * 4), p.y + (q.y - p.y) * k, 1 + 2 * hash2(index, i), 4, hot);
  }
  // The plates on both flanks, which open and close in a wave.
  pieces.forEach(({ x: px, y: py, angle, length }, j) => {
    const i = j + 1,
      breath = sin(i * 0.89 - time * 7 + index * 4),
      out = thick * (1 + 0.1 * breath + 0.16 * pulse),
      up = max(12, length);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    mirrored((flank) => {
      const root = out * (0.39 + 0.115 * sin(i + time * 4 + flank));
      path(
        i % 3 ? '#3d1926' : '#512634',
        obsidian,
        ...[root, 0, out * 0.82, -up * 0.78, out * 1.09, -up * 0.25, out * 0.9, up * 0.55, out * 0.41, up * 0.73],
      );
      path('#91412a', null, root + 2, 0, out * 0.78, -up * 0.6, out * 0.88, -up * 0.3, out * 0.52, 2);
      path(breath > 0.5 ? hot : '#ed4411', null, root, up * 0.1, out * 0.65, up * 0.44, out * 0.49, up * 0.45);
      if ((i + flank) % 3 === 0) horn(out * 0.6, -1, out * 1.1, 1, out * 1.46, -up - 7);
    });
    ctx.restore();
  });
}
// The body: a cage of plates round the molten heart. struck: it was just hit.
function heart(time, struck) {
  oval(0, -12, 104, 82, obsidian);
  for (let i = 0; i < 28; i++) {
    const a = i * 2.399 + time * 0.38,
      r = 42 + 16 * sin(time * 3 + i);
    oval(cos(a) * r, sin(a) * r - 13, 39, 28, i % 3 ? '#f14207' : '#fda129', a);
  }
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -17 * tall, 69, 84 * tall, 0, 0, tau);
  ctx.clip();
  ctx.drawImage(lavaTexture(), 0, (time * 124) % LOOP, 80, 158, -75, -108 * tall, 150, 183 * tall);
  ctx.restore();
  mirrored(() => {
    for (let i = 0; i < 6; i++) {
      const x = 52 + sin(i * 0.71) * 51,
        y = -80 + i * 27;
      path('#43232f', obsidian, 23, y + 18, x, y - 28, x + 20, y, 27, y + 40);
      path('#1c1322', obsidian, 28, y + 26, x + 16, y - 10, x - 11, y + 21);
      path('#b9572b', null, 29, y + 15, x, y - 22, x - 15, y);
    }
  });
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + sin(time * 1.7 + i) * 0.21;
    oval(cos(a) * 47, sin(a) * 58 - 6, 2.3, 3.6, i % 3 === 1 ? hot : '#ff8c11', a);
  }
  glow(0, 0, 111, '#ff4f04', 0.59);
  path('#94182a', gold, 0, -62, 40, -11, 0, 43, -40, -11);
  path(struck > 0 ? '#fff9ed' : gold, obsidian, 0, -51, 29, -11, 0, 34, -29, -11);
  path('#fffed4', null, 0, -41, 16, -10, 0, 16, -9, -9);
}
// death: 0 to 1 as it sinks; idle: it sleeps before the rematch.
export function vorrakai(boss, death = 0, idle = false) {
  const t = state.time,
    risen = (idle ? 0.79 : ease(boss.anim / HEART_EXPOSED)) * (1 - ease(death));
  ctx.save();
  ctx.translate(boss.x, boss.y);
  shade(0, 2, 142, 62);
  glow(0, -18, 188, '#ff470f', 0.58);
  if (risen < 1) flames(0, -2, 58 * (1 - risen), t);
  ctx.scale(0.48 + 0.52 * risen, 0.12 + 0.88 * risen);
  if (hypot(player.x - boss.x, player.y - boss.y) < 122) ctx.globalAlpha *= 0.76;
  const heads = [CROWN, ANVIL, LASH].map((index) => {
    const mark = aerie.marks.find((h) => !h.echo && h.head === index),
      after = mark ? mark.age - mark.wait : -2, // seconds since the blow landed
      load = mark ? ease(mark.age / mark.wait) * (1 - ease(after / 0.28)) : 0,
      lunge = ease((after + 0.131) / 0.131) * (1 - ease((after - 0.02) / 0.26)),
      open = idle ? 0 : 0.08 + ease((after + 0.54) / 0.32) * (1 - ease((after + 0.06) / 0.065)),
      side = index - 1;
    let x = side * 182 + sin(1.87 * t + index * 4) * 23 + side * 18 * load,
      y = -176 + cos(t * 2.1 + index * 2) * 13 - (side ? 0 : 119) - 35 * load;
    if (mark) {
      // The head goes to the point it strikes; the Lash also runs along its cut.
      const along = mark.type === 'cleaver' ? min(1, after * 6) * 135 : 0;
      x += (mark.x + along * cos(mark.a) - boss.x - x) * lunge;
      y += (mark.y + along * sin(mark.a) - boss.y - y - 28) * lunge;
    }
    ctx.save();
    if (lunge > 0.1) ctx.globalAlpha *= 0.81;
    neck(index, x, y, t + index * 0.62, load);
    ctx.restore();
    return { index, x, y, load, lunge, open, angle: side * 0.18 + sin(t * 2 + index) * 0.08 };
  });
  stretched(1, 0.9 + 0.06 * sin(t * 6) + 0.055 * sin(t * 12), () => heart(t, boss.hit));
  for (const { index, x, y, load, lunge, open, angle } of heads) {
    ctx.save();
    ctx.translate(x, y);
    if (hypot(boss.x + x - player.x, boss.y + y - player.y) < 100) ctx.globalAlpha *= 0.6;
    ctx.rotate(angle);
    ctx.scale(1 + lunge * 0.16, 1 + lunge * 0.16);
    head(index, t + index * 0.56, open, load);
    if (load > 0.5) glow(0, 27, 51, '#fff49e', 0.8 * load);
    ctx.restore();
  }
  ctx.restore();
}

// ---- The marks on the floor --------------------------------------------------------------------------------------------------
let broken; // the dashed ring of an aftershock, at radius 1
// The aftershock of a strike: cracks that spread to its rim, then the eruption.
function aftershock(mark, edge) {
  const { r } = mark,
    k = unit(mark.age / mark.wait),
    burst = mark.age >= mark.wait,
    gone = unit((mark.age - mark.wait) / mark.life);
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.globalAlpha = burst ? 1 - gone : 1;
  if (!edge && burst) {
    glow(0, 0, r * 1.45, '#ff581a', 0.86);
    flames(0, 3, r * (0.69 - 0.37 * gone), mark.age);
    for (let i = 0; i < 23; i++) {
      const a = i * 2.4,
        out = r * (0.43 + hash2(i, 17) * 0.62) * gone;
      oval(cos(a) * out, sin(a) * out - 67 * sin(gone * PI), 2, 8, i % 3 ? hot : '#ee5612', a);
    }
  } else if (!edge) {
    const reach = r * (0.22 + 0.78 * k);
    glow(0, 0, reach * 1.13, '#ff611a', 0.28 + 0.46 * k);
    ctx.strokeStyle = '#ffab39';
    ctx.lineWidth = 1.2 + 1.7 * k;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7 + mark.a;
      ctx.moveTo(0, 0);
      ctx.lineTo(cos(a) * reach * 0.5, sin(a) * reach * 0.5);
      ctx.lineTo(cos(a + 0.29) * reach * 0.64, sin(a + 0.29) * reach * 0.64);
      ctx.lineTo(cos(a) * reach, sin(a) * reach);
    }
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.3;
      oval(cos(a) * reach * 0.22, sin(a) * reach * 0.22, 5, 4, '#ffc647', a);
    }
  }
  if (!burst) {
    // Eighteen dashes round the mark (no setLineDash: render/dashes.js), then how much of the warning has passed.
    if (!broken) {
      broken = new Path2D();
      for (let i = 0; i < 18; i++) {
        const from = (i * tau) / 18;
        broken.moveTo(cos(from), sin(from));
        broken.arc(0, 0, 1, from, from + (tau / 18) * 0.71);
      }
    }
    ctx.lineCap = 'butt';
    ctx.save();
    ctx.scale(r, r);
    ctx.strokeStyle = '#240f17';
    ctx.lineWidth = 5 / r;
    ctx.stroke(broken);
    ctx.lineWidth = 2.5 / r;
    ctx.strokeStyle = k > 0.81 ? '#fff5af' : '#ffb54e';
    ctx.stroke(broken);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, r - 6, -PI / 2, -PI / 2 + k * tau);
    ctx.strokeStyle = '#fff1a8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}
// A strike of one head, with the axes and radii of clearance() in encounters/triskel.js. edge: only the lines that stay above
// whoever stands there. den: the round floor.
export function throatMark(mark, den, edge) {
  if (mark.echo) return aftershock(mark, edge);
  const { r } = mark,
    k = unit(mark.age / mark.wait),
    burst = mark.age >= mark.wait,
    gone = unit((mark.age - mark.wait) / mark.life),
    colour = burst ? '#fff2af' : HEADS[mark.head].tell;
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.rotate(mark.a);
  ctx.globalAlpha = burst ? 1 - gone : 1;
  if (mark.type === 'fissure' || mark.type === 'cleaver') {
    // One strip, or two that cross.
    for (let i = 0; i < (mark.type === 'fissure' ? 2 : 1); i++) {
      const [start, length] = acrossFloor(mark.x, mark.y, mark.a + (i * PI) / 2, r, den);
      if (!edge) beam(mark.type === 'cleaver' ? 'magma' : 'kiln', start, length, r, k, burst);
      ctx.fillStyle = colour;
      for (const side of sides) ctx.fillRect(start, side * r - 1.6, length, 3.2);
      ctx.rotate(PI / 2);
    }
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    if (mark.wide) {
      ctx.moveTo(mark.wide, 0);
      ctx.arc(0, 0, mark.wide, 0, tau);
    }
    if (!edge) {
      ctx.fillStyle = burst ? '#ff9911cf' : colour + '4e';
      ctx.fill('evenodd');
    }
    ctx.strokeStyle = colour;
    ctx.lineWidth = 4;
    ctx.stroke();
    if (!burst) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, -PI / 2, -PI / 2 + tau * k);
      ctx.strokeStyle = hot;
      ctx.stroke();
    }
  }
  if (burst)
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        out = (32 + hash2(i, 5) * 94) * gone;
      oval(cos(a) * out, sin(a) * out - 49 * sin(PI * gone), 2, 5, i % 2 ? hot : '#fd6011', a);
    }
  ctx.restore();
}
