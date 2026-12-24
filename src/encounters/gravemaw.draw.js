// The old belfry is in the shaft wall. Its bells and the claw warnings are in the plane of the ledges.
import { clamp, hash2, terrainSmooth as smooth } from '../core/math.js';
import { player } from '../core/state.js';
import { bellLevel, bellX, cellar, maw, warningTime } from './gravemaw.js';
import { shelves } from '../world/shafts.js';
import { plane, spot, stroke, gem, tint } from '../render/travertine.js';
import { light } from '../render/gradients.js';

const black = '#0a0517',
  bone = '#ffe4ab',
  rose = '#ff6147',
  brass = '#bf7253',
  gold = '#ffbe68';
const { sin, cos } = Math;
function both(g, paint) {
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    paint(side);
    g.restore();
  }
}
function fang(g, x, y, w, h) {
  plane(g, black, x - w - 2, y - 1, x + w + 3, y - 4, x + w, y + h * 0.59, x + w * 0.3, y + h + 6, x - w * 0.85, y + h * 0.43);
  plane(g, '#ad605b', x - w, y, x + w, y, x + w * 0.68, y + h * 0.6, x + w * 0.3, y + h, x - w * 0.71, y + h * 0.48);
  plane(g, bone, x - w, y, x + w * 0.34, y, x - 1, y + h * 0.37, x + w * 0.3, y + h, x - w * 0.75, y + h * 0.4);
}
function crown(g) {
  // Curving horn, gold collar, broken diadem and the plates protecting the cheeks.
  plane(g, black, 64, -90, 144, -127, 184, -139, 224, -207, 220, -112, 182, -53, 122, -14);
  plane(g, '#673853', 93, -65, 182, -128, 222, -198, 207, -105, 171, -62, 122, -35);
  plane(g, '#ae6161', 113, -67, 185, -116, 222, -198, 196, -105, 152, -53);
  stroke(g, 3, gold, 105, -97, 180, -134, 222, -198);
  plane(g, '#28182e', 102, -81, 154, -96, 192, -32, 134, 74, 93, 96, 57, 25);
  plane(g, '#54314a', 132, -50, 232, -82, 180, 14, 147, 39);
  plane(g, '#78465d', 132, -50, 232, -82, 179, -39, 151, -20);
  stroke(g, 2, brass, 160, -57, 232, -82, 203, -33);
  for (let i = 0; i < 3; i++) {
    const x = 153 + i * 18,
      y = -88 - i * 15;
    stroke(g, 8, black, x - 12, y - 7, x, y, x + 14, y + 21);
    stroke(g, 4, i ? brass : gold, x - 12, y - 7, x, y, x + 14, y + 21);
  }
  plane(g, black, -2, -144, 44, -113, 110, -164, 112, -102, 170, -113, 139, -22, 89, 43, 0, 26);
  plane(g, '#57344e', 0, -111, 51, -95, 108, -157, 101, -70, 159, -104, 120, -34, 26, -6, 0, -27);
  plane(g, '#7e4251', 0, -111, 50, -95, 108, -157, 65, -66, 0, -37);
  plane(g, '#371934', 0, -101, 35, -70, 82, -120, 54, -65, 0, -32);
  stroke(g, 6, brass, 0, -60, 65, -82, 107, -157, 104, -95);
  stroke(g, 2, bone, 5, -64, 63, -85, 107, -157);
  plane(g, black, 24, -29, 98, -60, 152, -93, 120, -16, 81, 11, 45, 3);
  plane(g, '#5c3046', 33, -19, 101, -48, 139, -78, 108, -9, 68, 3);
  plane(g, '#a35352', 36, -18, 101, -48, 139, -78, 107, -30);
  plane(g, rose, 43, -16, 107, -39, 87, -17, 60, -11);
  plane(g, bone, 47, -16, 99, -33, 87, -21, 62, -14);
  gem(g, 74, -22, 3, 8, black);
  plane(g, '#401d35', 60, -5, 149, -35, 137, 35, 95, 82, 100, 18);
  stroke(g, 4, brass, 76, -4, 146, -35, 115, 23);
  stroke(g, 2, gold, 82, -9, 146, -35);
}
function mawFace(g, t, jaw, warn, look) {
  spot(g, 0, 33, 127, 115, black);
  spot(g, 0, 69, 93, 46 + jaw, '#56112c');
  light(g, 0, 74, 123, '#ff4615cc');
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 12,
      y = 90 + 14 * sin(t * 6 + i);
    plane(g, i % 2 ? rose : '#ffac47', x - 15, 128, x - 6, y, x + 8, y - 27 * sin(i * 4 + t * 6) - 25, x + 17, 128);
  }
  g.save();
  g.translate(0, jaw);
  both(g, () => {
    plane(g, black, -2, 89, 62, 78, 127, 40, 100, 124, 41, 143, -2, 179);
    plane(g, '#392139', 0, 108, 64, 89, 110, 63, 91, 117, 0, 165);
    plane(g, '#67415d', 0, 122, 68, 95, 32, 128, 0, 165);
    stroke(g, 4, brass, 0, 137, 77, 99, 108, 69);
    g.save();
    g.scale(1, -1);
    for (let i = 0; i < 4; i++) fang(g, 11 + 20 * i, -101 + 3 * i, 8, 17 + i * 3);
    fang(g, 94, -93, 12, 63);
    g.restore();
  });
  gem(g, 0, 134, 16, 29, brass);
  gem(g, 0, 131, 9, 20, rose);
  gem(g, 0, 127, 4, 12, bone);
  g.restore();
  both(g, () => {
    for (let i = 0; i < 4; i++) fang(g, 11 + i * 21, 10 - i * 3, 10, 27 + (i % 2) * 12);
    fang(g, 96, -2, 15, 70);
    crown(g);
  });
  gem(g, 0, -51, 50, 104, black);
  gem(g, 0, -52, 45, 96, brass);
  gem(g, 0, -52, 40, 83, '#371331');
  gem(g, 0, -54, 35, 70, black);
  const open = 0.8 + sin(t * 3.3) * 0.064 + warn * 0.22;
  light(g, 0, -54, 102 + 38 * warn, '#ff361bcb');
  spot(g, 0, -54, 30, 42 * open, rose);
  spot(g, look, -54, 22, 34 * open, gold);
  spot(g, look, -54, 16, 30 * open, '#fff6ce');
  gem(g, look, -54, 7, 31 * open, black);
  spot(g, look - 6, -63, 4, 6, '#fff');
  gem(g, 0, -129, 6, 11, bone);
}
// Each hand rises behind the platforms before it strikes.
function talons(g, wind) {
  plane(g, black, 186, 6, 225, -32, 310, -32, 386, 92, 272, 92);
  for (let i = 3; i >= 0; i--) {
    g.save();
    g.translate(168 + 41 * i, 23 + (i - 1) ** 2 * 8 - wind * 63);
    g.rotate(0.3 - i * 0.18 + wind * 0.42);
    plane(g, black, -25, 11, -23, -44, 2, -68, 23, -44, 30, 27, 0, 50);
    plane(g, '#563049', -18, 5, -19, -30, 3, -58, 18, -38, 27, 21, 0, 35);
    plane(g, '#864256', -18, 5, -19, -30, 3, -58, 0, 5);
    stroke(g, 3, brass, -20, -24, 3, -38, 18, -28);
    gem(g, 1, -21, 7, 13, wind ? rose : gold);
    fang(g, 0, 4, 16, 52);
    g.restore();
  }
}
export function drawGravemaw(g, d, cy, t) {
  if (d.name !== cellar || maw.mode === 'sleep') return;
  const rise = smooth(0, 1.18, t - maw.woke),
    broken = maw.mode === 'broken',
    fall = broken ? smooth(0.26, 1.7, t - maw.rung) : 0;
  if (fall >= 1) return;
  const warn = maw.target ? clamp(1 - (maw.strike - t) / warningTime, 0, 1) : 0;
  const punch = maw.crash ? 1 - smooth(0, 0.4, t - maw.crash) : 0;
  const recoil = 1 - smooth(0, 0.48, t - maw.rung);
  const side = shelves(d)[maw.target]?.side;
  g.save();
  g.translate(0, cy - 23 + 315 * (1 - rise) + 400 * fall);
  g.globalAlpha *= rise * (1 - fall);
  light(g, 0, -22, 480, '#f3383c99');
  for (let i = 0; i < 64; i++) {
    const x = (hash2(i, 88) - 0.5) * 760;
    const y = 255 - ((t * 142 + i * 173) % 570);
    gem(g, x + 7 * sin(i + t * 4), y, 1.8, 4, gold);
  }
  const scale = 0.78 + rise * 0.2 - recoil * 0.14 + punch * 0.12;
  g.scale(scale, scale);
  g.save();
  g.translate(sin(t * 1.8) * 10, 10 * sin(t * 3) - 29 * warn + 37 * punch);
  g.rotate(0.045 * sin(t * 2) + fall);
  mawFace(g, t, 9 + 6 * cos(t * 4) + 25 * warn + recoil * 27, warn, clamp((player.x - d.x) * 0.045, -9, 9));
  g.restore();
  both(g, (s) => talons(g, s === side ? warn : 0));
  if (broken) {
    for (let i = 0; i < 21; i++) {
      g.rotate(2.4);
      plane(g, '#ffefb9a8', -6, 0, 2, 0, 14, -(t - maw.rung) * hash2(i, 8) * 550);
    }
  }
  g.restore();
}
function bell(g, t) {
  g.save();
  g.translate(0, -36 + sin(t * 3) * 4);
  g.rotate(0.14 * sin(t * 3));
  light(g, 0, -2, 71, '#ffb136e0');
  gem(g, 0, 18, 8, 13, black);
  gem(g, 0, 17, 5, 10, gold);
  gem(g, 0, -23, 7, 11, gold);
  plane(g, black, -27, 17, -19, 4, -16, -14, 0, -26, 16, -14, 19, 4, 27, 17);
  plane(g, '#c97335', -21, 12, -15, 2, -13, -13, 0, -22, 13, -13, 15, 2, 21, 12);
  plane(g, gold, -20, 12, -15, 2, -13, -13, 0, -22, 4, -16, 5, 4, 11, 12);
  stroke(g, 3, bone, -22, 11, 22, 11);
  stroke(g, 2, bone, -13, -8, -11, -13, 0, -21);
  gem(g, 0, -3, 6, 10, '#7c3c32');
  gem(g, 0, -3, 3, 7, bone);
  g.restore();
  stroke(g, 5, black, -10, -91, 0, -80, 10, -91);
  stroke(g, 3, gold, -10, -92, 0, -81, 10, -92);
}
export function drawBells(g, d, cy, t) {
  if (d.name !== cellar) return;
  const path = shelves(d),
    p = path[bellLevel()];
  if (p) {
    g.save();
    g.translate(bellX(p), p.z);
    bell(g, t);
    g.restore();
  }
  if (maw.target) {
    const q = path[maw.target],
      w = q.end - q.edge;
    const f = clamp(1 - (maw.strike - t) / warningTime, 0, 1);
    g.save();
    g.translate(q.side * q.edge, q.z);
    g.scale(q.side, 1);
    g.fillStyle = tint(g, 0, 0, 0, -91, '#ff3025ca', '#ff302500');
    g.fillRect(0, -91, w, 91);
    stroke(g, 5, rose, 0, 0, w, 0);
    stroke(g, 3, bone, 0, -3, w * f, -3);
    for (let i = 0; i < 6; i++) {
      const x = ((i + 0.5) * w) / 6;
      gem(g, x, -18 - f * 40, 3, 10, bone);
    }
    g.restore();
  }
  if (maw.hitShelf && t >= maw.crash && t - maw.crash < 0.45) {
    const q = path[maw.hitShelf],
      f = (t - maw.crash) / 0.45;
    g.save();
    g.globalAlpha *= 1 - f;
    g.translate(q.side * q.edge, q.z);
    g.scale(q.side, 1);
    for (let i = 0; i < 4; i++) {
      const x = 30 + ((q.end - q.edge - 60) * i) / 3;
      light(g, x, 0, 88, '#f83145cd');
      plane(g, rose, x - 30, -158, x + 14, -8, x + 4, 70, x - 8, -2);
      stroke(g, 4, bone, x - 30, -158, x + 4, 0, x + 4, 64);
      for (let k = 0; k < 5; k++) {
        const z = i * 5 + k;
        gem(g, x + (hash2(z, 6) - 0.5) * 115 * f, -380 * f * hash2(z, 2) + 260 * f * f, 5, 9, gold);
      }
    }
    g.restore();
  }
  const elapsed = t - maw.rung;
  if (maw.bell && elapsed >= 0 && elapsed < 0.84) {
    const q = path[maw.bell],
      x = bellX(q);
    g.save();
    g.globalAlpha *= 1 - elapsed / 0.84;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(x, q.z - 42, elapsed * (235 + i * 75), 0, 2 * Math.PI);
      g.strokeStyle = bone;
      g.lineWidth = 4;
      g.stroke();
    }
    g.restore();
  }
}
