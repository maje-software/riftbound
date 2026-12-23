// Field uniforms, settlement health bars, the capture standard and short-lived battle debris.
import { ctx as g } from './canvas.js';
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
function fall(f) {
  const age = state.time - f.at,
    t = Math.min(1, age * 2);
  if (age < 0 || age > 2.1) return;
  g.save();
  g.translate(f.x, f.y - terrainZ(f.x, f.y));
  g.scale(f.face, 1);
  g.globalAlpha = Math.min(1, (2.1 - age) * 2);
  oval(0, 1, 24, 6, '#21152999');
  g.save();
  g.rotate(-1.47 * t);
  line('#23192a', 9, [2, -16], [10, 0]);
  line('#171521', 15, [0, -8], [0, -26]);
  line(f.fire ? '#432e32' : f.coat, 11, [0, -8], [0, -26]);
  line('#efa755', 2, [-7, -12], [7, -12]);
  if (f.fire || !f.head) oval(0, -32, 8, 9, '#cb956e');
  if (f.fire || f.head) line('#4f3741', 7, [3, -24], [10, -12]);
  g.restore();
  if (!f.fire) {
    g.save();
    g.translate(37 * t, -26 * (1 - t) - Math.abs(Math.sin(t * 4.6)) * 24 * (1 - t) - 3);
    g.rotate(t * 8);
    if (f.head) {
      oval(0, 0, 9, 8, '#281d2a');
      oval(0, 1, 7, 6, '#dfae80');
      oval(0, -3, 8, 5, '#53352b');
      line('#42232a', 2, [-5, 1], [-2, 2]);
      line('#42232a', 2, [4, 1], [2, 2]);
    } else {
      line('#281a25', 8, [-8, 0], [8, 0]);
      line(f.coat, 6, [-8, 0], [7, 0]);
      oval(8, 0, 3, 4, '#d69664');
    }
    g.restore();
  } else {
    for (let i = 0; i < 11; i++) {
      const x = i * 3.6 - 35,
        u = (age * 2 + i * 0.37) % 1,
        y = -5 - 25 * u;
      shape('#dc4214b3', [x - 7, 1], [x + 3 * Math.sin(age * 17 + i), y - 16], [x + 9, 1]);
      shape('#ffb831', [x - 4, 1], [x + 2, y], [x + 6, 1]);
      oval(x + 2, y - 4, 1.5, 2, '#ffe173');
    }
  }
  g.restore();
}
function above() {
  for (const f of muster.fallen) fall(f);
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
export const residentArt = { mob, above, reach: 125 };
