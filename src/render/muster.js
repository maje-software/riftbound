// Field uniforms, settlement health bars, the capture standard and short-lived battle debris.
import { ctx as g, inView } from './canvas.js';
import { drawSoldier, label, flag } from './war.js';
import { drawResident } from './townsfolk.js';
import { shape, oval, line } from './horses.js';
import { state } from '../core/state.js';
import { GREEN, HOLD, muster } from '../encounters/muster.js';
import { provinces } from '../world/provinces.js';
import { FACTIONS } from '../world/front.js';
import { terrainZ } from '../world/elevation.js';
import { frontSettings } from '../save/settings.js';

function mob(e) {
  if (e.role === 'traveller' && !frontSettings.scenery) return;
  const uniform = ['archer', 'knight', 'captain'].includes(e.role);
  if (uniform) drawSoldier(e);
  if (e.coat) drawResident(e);
  const y = e.y - (e.role === 'official' ? 87 : e.role === 'traveller' ? 73 : uniform ? (e.role === 'captain' ? 91 : 68) : 58);
  if (e.hit > 0) oval(e.x, e.y + 2, 21, 6, '#ff64305a');
  const color = e.friend ? '#89d7a2' : '#ff6149';
  g.fillStyle = '#160f1dd9';
  g.fillRect(e.x - 20, y, 40, 5);
  g.fillStyle = color;
  g.fillRect(e.x - 19, y + 1, (38 * e.hp) / e.max, 3);
  if ((uniform || e.coat) && (!e.friend || e.hit > 0)) label(e.name, e.x, y - 9, e.friend ? '#ffe8b0' : '#ffaf82', 12);
  if (e.role === 'guard' && e.swing > 0) {
    g.save();
    g.translate(e.x, e.y - 13);
    g.rotate(e.face);
    line('#563c2a', 5, [-5, 0], [44, 0]);
    shape('#ffd269', [40, -4], [62, 0], [40, 4]);
    g.restore();
  }
}
function fallenHead(coat) {
  oval(0, 0, 9.5, 9, '#231925');
  oval(0, 1, 7.8, 6.7, '#c67d56');
  oval(1, 0, 6.2, 5, '#ffc18b');
  oval(-6, -1, 3.7, 7, '#703c31', 0.27);
  oval(-1, -5, 10, 5.6, '#231925', 0.12);
  oval(-1, -5, 8.6, 4.3, coat, 0.12);
  line('#e9b366', 1.6, [-9, -4], [8, -2]);
  line('#442334', 1.6, [-3, 0], [-1, 1]);
  line('#442334', 1.6, [6, 0], [4, 1]);
  line('#844136', 1.1, [1, 4], [3, 4]);
}
function sleeve(coat) {
  line('#281a25', 8, [-8, 0], [3, 0], [8, -2]);
  line(coat, 5.6, [-8, 0], [3, 0], [8, -2]);
  line('#ebb15f', 1.8, [3, -3], [4, 3]);
  oval(9, -2, 3.3, 3.1, '#e7ad79');
}
function fall(f) {
  const age = state.time - f.at,
    t = Math.min(1, age * 2),
    sever = frontSettings.gore && !f.fire;
  if (age < 0 || age > 2.1 || !inView(f.x, f.y, 75, 340)) return;
  g.save();
  // The landscape pass projects this layer onto the hills.
  g.translate(f.x, f.y);
  g.scale(f.face, 1);
  g.lineCap = g.lineJoin = 'round';
  g.globalAlpha = Math.min(1, (2.1 - age) * 2);
  oval(0, 1, 24, 6, '#21152999');
  if (sever && age > 0.29) {
    const r = 1 - Math.max(0, 1 - (age - 0.29) * 1.65) ** 3;
    oval(-21, 2, 19 * r, 7 * r, '#590c24');
    oval(-27, 3, 11 * r, 4 * r, '#a61632');
    oval(-42, 5, 3 * r, 1.3 * r, '#85112a');
    oval(29, 4, 8 * r, 3 * r, '#690f29');
  }
  g.save();
  g.rotate(-1.47 * t * t);
  const coat = f.fire ? '#432e32' : f.coat;
  for (const side of [-1, 1]) {
    const x = 4 * side;
    line('#231925', 7, [x, -12], [x + 1.5, -5], [x, 0]);
    line('#644144', 4.5, [x, -12], [x + 1.5, -5], [x, 0]);
    oval(x + 0.5, 0, 4.4, 2.9, '#302030');
  }
  shape('#1c1522', [-9, -7], [-7, -26], [7, -26], [9, -7]);
  shape(coat, [-7, -9], [-5, -25], [5, -25], [7, -9]);
  shape('#170b293b', [-6, -23], [4, -9], [-7, -9]);
  line('#efa755', 2, [-7, -13], [7, -13]);
  oval(0, -13, 2.3, 2.4, '#ffd37e');
  if (!sever || !f.head) {
    g.save();
    g.translate(0, -32);
    fallenHead(coat);
    g.restore();
  }
  if (!sever || f.head) {
    g.save();
    g.translate(5 - 6 * t, -16);
    g.rotate(1.22 + t);
    sleeve(coat);
    g.restore();
  }
  if (sever) oval(f.head ? 0 : 5, f.head ? -26 : -21, f.head ? 5 : 3, 2.5, '#cf1b37');
  g.restore();
  if (sever) {
    // First arc, a short bounce, then roll to rest.
    const u = Math.min(1, age / 0.39),
      v = Math.min(1, Math.max(0, (age - 0.39) / 0.2)),
      x = 28 * u + 11 * v,
      h = (1 - u) * ((f.head ? 26 : 16) + 58 * u) + 25 * v * (1 - v);
    oval(x, 2, 7, 2.4, '#1e102568');
    g.save();
    g.translate(x, -h - (f.head ? 6 : 2));
    g.rotate(u * 5 + v * 1.6);
    if (f.head) {
      oval(0, 7, 5, 2, '#ca1730');
      fallenHead(coat);
    } else {
      sleeve(coat);
      oval(-8, 0, 2, 3.5, '#d1203f');
    }
    g.restore();
  } else if (f.fire) {
    for (let i = 0; i < 11; i++) {
      const x = (i * 3.6 - 35) * (0.54 + 0.46 * t * t) + 8 * (1 - t * t),
        u = (age * 2 + i * 0.37) % 1,
        y = -5 - 25 * u;
      shape('#dc4214b3', [x - 7, 1], [x + 3 * Math.sin(age * 17 + i), y - 16], [x + 9, 1]);
      shape('#ffb831', [x - 4, 1], [x + 2, y], [x + 6, 1]);
      oval(x + 2, y - 4, 1.5, 2, '#ffe173');
    }
  }
  g.restore();
}
function ground() {
  for (const f of muster.fallen) fall(f);
}
function above() {
  for (const s of muster.shots) {
    const u = Math.min(1, (state.time - s.at) / 0.2),
      y = s.y - terrainZ(s.x, s.y) - 20,
      ty = s.ty - terrainZ(s.tx, s.ty) - 11;
    const point = (f) => [s.x + (s.tx - s.x) * f, y + (ty - y) * f - 42 * Math.sin(f * Math.PI)];
    line(s.side === 'sun' ? '#ffbb44' : '#68ecff', 3, point(Math.max(0, u - 0.12)), point(u));
    oval(...point(u), 3, 3, '#ffefc7');
  }
  for (const c of muster.campaigns) {
    const p = provinces.find((p) => p.id === c.id);
    if (!p || c.cool) continue;
    const f = FACTIONS[p.side];
    g.save();
    g.translate(p.x, p.y - terrainZ(p.x, p.y));
    if (!c.left) {
      oval(0, 0, GREEN, GREEN - 2, '#eab84b20');
      g.strokeStyle = '#e4ba6a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, GREEN, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = '#fff3a6';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(0, 0, GREEN, -Math.PI / 2, (c.hold / HOLD) * 2 * Math.PI - Math.PI / 2);
      g.stroke();
      label('HOLD THE GREEN', 0, -101, '#ffe4a9', 14);
    }
    g.translate(-30, 5);
    line('#241a25', 5, [0, 0], [0, -92]);
    line('#dbae5e', 2, [0, 0], [0, -92]);
    shape('#ffdf86', [-4, -89], [0, -99], [4, -89], [0, -84]);
    flag(0, -85, 48, 27, f);
    g.restore();
  }
}
export const residentArt = { mob, ground, above, reach: 125 };
