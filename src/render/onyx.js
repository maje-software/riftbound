// Cold marble under the Black Court, broken lecterns at the seal, and the astrolabe of NULL.
import { onyx } from './onyxData.js';
import { trialEnabled } from '../ui/modelTrial.js';
const loaded = {};
let started = false;
export function warmOnyx() {
  if (started) return;
  started = true;
  for (const k of Object.keys(onyx)) {
    const im = new Image();
    im.src = globalThis.__riftArt?.['sable-' + k] || './assets/sable-' + k + '.webp';
    im.decode()
      .then(() => {
        loaded[k] = im;
      })
      .catch(() => {});
  }
}
export function basrelief(g, k, x, y, width, flip = false) {
  if (!trialEnabled) return false;
  warmOnyx();
  const im = loaded[k];
  if (!im) return false;
  const [ax, ay, w, h] = onyx[k],
    height = (h * width) / w;
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  if (k !== 'dais') {
    g.save();
    g.scale(width * 0.54, width * 0.165);
    const c = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    c.addColorStop(0, '#080611d3');
    c.addColorStop(0.57, '#10091999');
    c.addColorStop(1, '#12081500');
    g.fillStyle = c;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  g.drawImage(im, -ax * width, -ay * height, width, height);
  g.restore();
  return true;
}
function ember(g, x, y, t, color, r) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.globalCompositeOperation = 'lighter';
  const c = g.createRadialGradient(0, -7, 0, 0, -7, 36);
  c.addColorStop(0, color + '78');
  c.addColorStop(1, color + '00');
  g.fillStyle = c;
  g.fillRect(-36, -43, 72, 72);
  for (let j = 0; j < 5; j++) {
    const u = (j * 0.2 + t * 0.86) % 1;
    g.globalAlpha = 0.82 * (1 - u);
    const dx = Math.sin(j * 4 + t * 2) * 7,
      dy = -u * 36;
    g.fillStyle = j % 2 ? '#c6e5ec' : color;
    g.beginPath();
    g.moveTo(dx - 3, dy);
    g.quadraticCurveTo(dx + sin(t * 6) * 6, dy - 7, dx + 5 * sin(4 * t + j), dy - 16);
    g.quadraticCurveTo(dx + 6, dy - 4, dx + 2, dy);
    g.fill();
  }
  g.restore();
}
const { sin, cos, PI } = Math;
export function tourney(g, r, t, active, color, level) {
  if (!basrelief(g, 'dais', 0, 0, r * 2.117)) return false;
  g.save();
  // This edge is the actual encounter boundary. No animated flourish changes the safe area.
  g.strokeStyle = active ? color + 'c9' : '#aa84bb91';
  g.lineWidth = active ? 2.1 : 1.5;
  g.beginPath();
  g.arc(0, 0, r, 0, 2 * PI);
  g.stroke();
  for (let i = 0; i < 32; i++) {
    if (i % 8 === 0) continue;
    const a = (PI * i) / 16,
      x = (r + 41) * cos(a),
      y = (r + 41) * sin(a);
    if (i % 8 === 1 || i % 8 === 7) continue;
    if (i % 2) {
      basrelief(g, 'pillar', x, y, 57 + 11 * sin(i * 11), i > 16);
    } else {
      basrelief(g, 'pylon', x, y, 63);
      ember(g, x, y - 26, t + i, active ? color : '#9c66da', 1);
    }
  }
  basrelief(g, 'tribunal', 0, -r - 96, 546);
  ember(g, 0, -r - 139, t, color, 1.46);
  // Fragments of each vanquished seal travel along the inlay, never through a player.
  for (let j = 0; j < (active ? 45 : 18); j++) {
    const a = j * 2.4 + t * 0.088,
      u = (j * 0.65 + t * 0.37) % 1,
      rr = r * 0.916;
    const x = rr * cos(a),
      y = rr * sin(a) - u * 34;
    g.globalAlpha = Math.sin(u * PI) * 0.67;
    g.fillStyle = color;
    g.fillRect(x, y, 1.25, 1.9);
  }
  g.restore();
  return true;
}
