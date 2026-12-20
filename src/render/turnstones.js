// Polished stone discs lift, turn over, then stay on the new face. All peers read one host timestamp per cast.
import { ctx as g, cam, W, H, stillCanvas, onSurface } from './canvas.js';
import { state } from '../core/state.js';
import { at, art, circle, fade, line, sat, still, tau } from './battlePaint.js';
import { frontSettings } from '../ui/frontierPanel.js';

const palettes = {
  // Bottom, top, rim, inlay, edge while flipping.
  maw: ['#212136', '#665473', '#a78883', '#e0bb86', '#fedcb8'],
  ember: ['#251d31', '#823442', '#ab6655', '#dda57f', '#ffa486'],
  rift: ['#10203b', '#245464', '#679092', '#8ed2c7', '#75eee0'],
  drowned: ['#170f23', '#623868', '#79517e', '#d28cb5', '#fc95c1'],
  belfry: ['#0e2939', '#31737b', '#599f96', '#aad7c3', '#adf7f2'],
  warren: ['#231829', '#603d54', '#a68362', '#ecb46c', '#fadc91'],
  mine: ['#241b24', '#6d463e', '#d38956', '#f4b57c', '#ffc98a'],
  grove: ['#142f29', '#35634e', '#93a674', '#ccce80', '#d2f985'],
  bloom: ['#382539', '#875865', '#b98677', '#f9bda2', '#fad69a'],
};
const sheets = new Map(),
  plans = new Map();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function stamp(id) {
  if (sheets.has(id)) return sheets.get(id);
  const sheet = stillCanvas(150, 150);
  const [dark, high, brass, inlay] = palettes[id];
  onSurface(sheet.getContext('2d'), () => {
    g.translate(75, 75);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    circle(0, 3, 70, 70, '#080e20');
    circle(0, 0, 68, 68, fade(0, -63, 0, 55, brass, high, dark));
    circle(0, 0, 62, 62, fade(-35, -56, 41, 52, high, dark), 0, dark, 3);
    circle(0, 0, 56, 56, null, 0, brass, 1.7);
    const seas = ['rift', 'drowned', 'belfry'].includes(id),
      leaf = ['grove', 'bloom'].includes(id);
    const count = leaf ? 5 : seas ? 3 : id === 'mine' || id === 'warren' ? 8 : 6;
    for (let k = 0; k < count; k++) {
      g.rotate(tau / count);
      if (leaf) {
        art('M0 -9Q-22 -22 -5 -49Q4 -37 12 -33Q21 -26 0 -9Z', high, brass);
        art('M0 -9L-4 -42L5 -30Z', inlay);
      } else if (seas) {
        art('M-24 -43Q5 -59 30 -30C-2 -38 23 -4 0 -8C-18 -11 -2 -26 -15 -31Q-13 -40 -24 -43Z', high, brass);
        art('M-10 -43Q19 -39 4 -12Q10 -32 -10 -43Z', inlay);
        circle(24, -16, 4, 4, inlay);
      } else if (count === 8) {
        art('M-9 -49H9V-40L13 -34L5 -23H-5L-13 -34L-9 -40Z', high, brass);
        line(inlay, 2, 0, -39, 0, -30);
      } else {
        art('M0 -51L11 -32L0 -11L-11 -32Z', high, brass);
        art('M0 -42L5 -30L0 -23L-5 -30Z', inlay);
        circle(-19, -37, 2.5, 2.5, brass);
      }
      circle(0, -59, 3, 3, inlay);
    }
    circle(0, 0, 15, 15, dark, 0, brass, 3);
    art('M0 -10L7 0L0 10L-7 0Z', inlay);
  });
  sheets.set(id, sheet);
  return sheet;
}

// Dense rings that match the diameter of the playable stone. The existing perimeter stays visible.
function plan(radius) {
  if (plans.has(radius)) return plans.get(radius);
  const count = Math.max(4, Math.round(radius / 107));
  const step = radius / (count + 0.56),
    cells = [];
  for (let ring = 0; ring <= count; ring++) {
    const n = ring === 0 ? 1 : 6 * ring;
    for (let i = 0; i < n; i++) {
      const angle = ((i + 0.5 * (ring % 2)) * tau) / n;
      cells.push({
        x: Math.cos(angle) * ring * step,
        y: Math.sin(angle) * ring * step,
        angle,
        ring,
        sign: (i + ring) % 2 === 0 ? 1 : -1,
      });
    }
  }
  cells.sort((a, b) => a.y - b.y);
  const layout = { cells, size: step * 1.015 };
  plans.set(radius, layout);
  return layout;
}

function face(id, n) {
  if (n % 2 === 0) return { maw: 'ember', grove: 'bloom', rift: 'drowned', belfry: 'rift', warren: 'mine' }[id] || id;
  return id;
}
// A shaft of light briefly shines through the lifted stone. Cache the gradients
// with the carved faces so the whole crest can open without allocating a texture per tile.
function well(id) {
  still('floating:stone:' + id, 120, 134, 85, () => {
    const c = palettes[id][4];
    const light = fade(0, -81, 0, 6, c + '00', c + '66', c + 'c6');
    art('M-42 3L-57 -81H57L42 3Q0 65 -42 3Z', light);
    for (let i = -3; i <= 3; i++) {
      const x = i * 11;
      const y = 32 - i * i * 2;
      g.fillStyle = light;
      g.fillRect(x, -67, Math.abs(i) % 2 ? 1.5 : 3.8, y + 67);
      circle(x, y, 2.3, 2.3, '#fffbd4');
    }
  });
}
export function turnstones(id, room, radius, event) {
  if (
    !event ||
    room.x + radius < cam.x ||
    room.x - radius > cam.x + W ||
    room.y + radius < cam.y ||
    room.y - radius - 70 > cam.y + H
  )
    return;
  const elapsed = state.time - event.at,
    n = event.phase || 1;
  if (elapsed < -0.24 && n === 1) return;
  const { cells, size } = plan(radius);
  const skin = face(id, n),
    now = stamp(skin),
    old = n > 1 ? stamp(face(id, n - 1)) : null;
  const color = palettes[skin][4],
    quiet = reduced.matches || !frontSettings.flashes;
  const originX = event.x ?? room.x,
    originY = event.y ?? room.y;
  const settled = elapsed > 1 + (radius + Math.hypot(originX - room.x, originY - room.y)) / event.speed;
  g.save();
  g.translate(room.x, room.y);
  for (const cell of cells) {
    const { x, y, angle, sign, ring } = cell;
    const u = x + room.x,
      v = y + room.y;
    if (u < cam.x - size || u > cam.x + W + size || v < cam.y - size || v > cam.y + H + size) continue;
    const dx = u - originX,
      dy = v - originY;
    const beat = settled ? 1 : elapsed - Math.hypot(dx, dy) / event.speed - (event.gaps ? 0 : 0.07 * Math.sin(angle * 3 + ring));
    // Lift just behind the dangerous crest. A safe opening remains free of rising debris.
    const over = beat > 0.82,
      early = beat < 0;
    if (early && !old) continue;
    const image = old && beat < 0.41 ? old : now;
    const rotation = angle + (n - 1 + sat(beat / 0.82)) * 0.41 + (sign < 0 ? Math.PI : 0);
    if (over || early) {
      g.globalAlpha = 0.395;
      at(x, y, 1, rotation, () => g.drawImage(image, -size / 2, -size / 2, size, size));
      continue;
    }
    const safe = event.gaps?.some((a) => Math.cos(Math.atan2(dy, dx) - a) > Math.cos(event.gap));
    const f = sat(beat / 0.82);
    if (safe || quiet) {
      g.globalAlpha = 0.39 * (old ? 1 : f);
      at(x, y, 1, rotation, () => g.drawImage(image, -size / 2, -size / 2, size, size));
      continue;
    }
    const pulse = Math.sin(Math.PI * f),
      rise = size * 0.49 * pulse,
      tilt = Math.max(0.09, Math.abs(Math.cos(f * Math.PI)));
    g.globalAlpha = 0.41 * pulse;
    circle(x, y, size * 0.48, size * 0.47, '#050614', 0, color, 2);
    g.globalAlpha = 0.71 * pulse * pulse;
    at(x, y, size / 106, 0, () => well(skin));
    at(x, y - rise, 1, 0, () => {
      g.globalAlpha = 0.57 * pulse;
      circle(0, 5, size * 0.436, size * 0.43 * tilt, color);
      g.scale(1, tilt);
      g.rotate(rotation + Math.PI * 0.67 * sign * pulse);
      g.globalAlpha = 0.395 + (old ? 0 : -0.395 * (1 - sat(f * 5))) + 0.52 * pulse;
      g.drawImage(image, -size / 2, -size / 2, size, size);
      if (pulse > 0.48) circle(0, 0, size * 0.447, size * 0.447, null, 0, color, 3.7);
    });
    g.globalAlpha = pulse * 0.93;
    for (let j = 0; j < 3; j++) {
      const a = angle + (tau * j) / 3 + sign * f * 0.8,
        r = size * (0.24 + 0.31 * f);
      at(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 - rise * 1.34, pulse, a, () => {
        art('M0 -8L3 0L0 7L-3 0Z', color);
      });
    }
  }
  g.restore();
}
