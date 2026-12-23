// Ruby warnings stop at the lip. Gold arcs can be jumped, mint glass is shelter.
import { ctx as g, inView } from '../render/canvas.js';
import { openView } from '../render/effects.js';
import { at, circle, line, shine, tau, sat, plate, art, box } from '../render/battlePaint.js';
import { drawHall } from '../render/crimsonHall.js';
import { drawRoom } from '../render/blackwakeRooms.js';
import { vortex } from '../render/bloodVortex.js';
import { sentinel } from './ascent.js';
import { courtFigure, palaceGuard } from '../render/bloodRegalia.js';
import { drawParty, drawCombat } from '../render/actors.js';
import { state, player } from '../core/state.js';
import { court, crown as c, hallAt } from '../world/bloodCourt.js';
import { BLADE, CORONATION, RISES, WAVE, reformation, ringWidth, tempo } from './hemon.js';
import { progress } from '../player/progress.js';

export const drawCourtFoe = (e) => (sentinel(e) ? palaceGuard(e) : courtFigure(e));
const { cos, sin, PI } = Math,
  amber = '#ffca63',
  mint = '#72ffde',
  red = '#ff505c',
  ivory = '#fff2c9';
function band(r, width, centre, edge) {
  circle(0, 0, r, r, null, 0, centre, width);
  for (const rad of [r + width / 2, r - width / 2]) if (rad > 0) circle(0, 0, rad, rad, null, 0, edge, 2);
}
function blast(h) {
  const wait = h.wait - h.age,
    hit = wait <= 0,
    f = sat(h.age / h.wait),
    t = state.time;
  if (wait > 1.35 / tempo && h.type !== 'draw' && h.type !== 'shove') return;
  const col = hit ? ivory : red;
  const fill = hit ? '#ff6d5c9b' : '#ff16353a';
  at(h.x, h.y, 1, 0, () => {
    if (hit) g.globalAlpha *= sat((wait + h.life) * 10);
    if (h.type === 'lane') {
      g.rotate(h.angle);
      box(0, -h.r, h.length, h.r * 2, fill);
      for (const s of [-1, 1]) line(col, 2, 0, s * h.r, h.length, s * h.r);
      line(col, 2, h.length, -h.r, h.length, h.r);
      for (let j = 0; j < h.length - 40; j += 80) {
        const x = j + 32 * f;
        line(col, 3, x, -12, x + 12, 0, x, 12);
      }
      if (hit) line(amber, 6, 0, 0, h.length, 0);
    } else if (h.type === 'rings') {
      for (let j = h.parity; j < 5; j += 2) {
        const r = (j + 0.5) * ringWidth;
        band(r, ringWidth - 3, fill, col);
        for (let i = 0; i < 6 + j * 4; i++) {
          g.rotate(tau / (6 + j * 4));
          line(col, 2, r - 14, -8, r, -1, r - 14, 7);
        }
      }
    } else if (h.type === 'wave') {
      const r = hit ? -wait * tempo * h.speed : 42 * f;
      band(r, WAVE * 2, '#fcb3486e', amber);
    } else if (h.type === 'blade') {
      for (let j = 0; j < 4; j++)
        at(0, 0, 1, h.angle + (j * PI) / 2, () => {
          box(0, -BLADE, 1370, BLADE * 2, fill);
          for (const s of [-1, 1]) line(col, 2, 0, BLADE * s, 1360, BLADE * s);
          line(hit ? ivory : '#fe607277', hit ? 8 : 2, 0, 0, 1350, 0);
          for (let i = 56; i < 1190; i += 105) {
            const x = i + f * 76;
            line(col, 3, x - 10, -13, x, 0, x - 10, 13);
          }
        });
    } else if (h.type === 'draw' || h.type === 'shove') {
      const pull = h.type === 'draw',
        colour = pull ? red : amber;
      for (let j = 0; j < 23; j++) {
        const u = (t * 1.2 + j * 0.618) % 1,
          a = j * 2.4 + (pull ? 1 - u : u) * 0.65;
        const r = (pull ? 1 - u : u) * 646 + 74;
        at(cos(a) * r, sin(a) * r, 1, a + (pull ? PI : 0), () => {
          line(colour, 2, -22, 0, 8, 0);
          line(colour, 2, -5, -9, 8, 0, -5, 9);
          if (hit) circle(-15, 0, 11, 2, ivory);
        });
      }
      if (!pull) band(hit ? (-wait / h.life) * 1150 : 53 + 167 * (1 - f), 18, '#ffc43877', amber);
      else if (wait > 0) circle(0, 0, h.r, h.r, '#df083b32', 0, red, 3);
    } else if (h.type === 'end') {
      circle(0, 0, court.r, court.r, '#cc083866', 0, ivory, 6);
    } else {
      const safe = h.type === 'writ',
        r = h.r,
        edge = safe ? mint : col;
      circle(0, 0, r, r, safe ? '#21daac46' : fill, 0, edge, 3);
      const k = sat(1 - (wait * tempo) / 1.25);
      circle(0, 0, r * k, r * k, null, 0, safe ? mint : ivory, 2);
      for (let j = 0; j < 9; j++)
        at(0, 0, 1, (j * tau) / 9 + t * 0.5, () => {
          line(edge, 2, r - 15, -5, r - 5, 0, r - 15, 5);
        });
      if (hit) shine(0, 0, r, edge + '9b');
      if (safe) plate('RETURN', 0, 38, mint);
      if (h.index) plate(String(h.index), 0, 0, ivory);
    }
  });
}
function kneel() {
  const u = sat(1 - c.clock / CORONATION);
  for (let i = 0; i < 56; i++) {
    const r = (1 - u) ** 2 * 343,
      a = i * 2.4 + u * 5;
    circle(court.x + r * cos(a), court.y - 51 - 120 * u + sin(a) * r, 2 + (i % 4), 5, i % 3 ? red : amber, a);
  }
  at(court.x, court.y - 92 - 80 * u, 1.2, sin(u * 5) * 0.08, () => {
    shine(0, 0, 103, '#ffc35ca7');
    art('M-31 10L-42 -34L-16 -10L0 -53L17 -10L42 -34L32 10Z', '#a73332', amber, 4);
    art('M0 -26L11 -7L0 8L-11 -7Z', red, ivory, 2);
  });
}
export function drawBloodCourt() {
  openView(g);
  const room = hallAt(player);
  if (room) drawRoom(room);
  else drawHall(progress().bosses.includes('hemon'));
  g.save();
  g.beginPath();
  if (room) g.rect(room.x - room.width, room.y - room.height, room.width * 2, room.height * 2);
  else g.arc(court.x, court.y, court.r, 0, tau);
  g.clip();
  for (const h of c.marks) blast(h);
  g.restore();
  if (!room && c.clock > 0 && c.fallen && c.phase === 1) vortex(c.fallen, sat(1 - c.clock / reformation), reformation);
  else if (c.clock > 0 && c.fallen) {
    const end = c.mode === 'coronation';
    courtFigure(
      { ...c.fallen, phase: c.phase, face: PI / 2, r: 59, kind: 'hemon' },
      sat(((end ? CORONATION : RISES) - c.clock) / 1.1),
    );
    if (end) kneel();
  }
  drawCombat((x, y, r) => inView(x, y, r) && hallAt({ x, y }) === room);
  drawParty();
  if (player.bloodDaze > state.time) plate('STUNNED', player.x, player.y - 92, amber);
  g.restore();
}
