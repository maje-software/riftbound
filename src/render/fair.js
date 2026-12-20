// Glass Weir sacks and Bellwake freight stay inside the regular shop footprint. Bake still goods with the facade.
import { routeSeconds } from '../world/prosperity.js';
import { box, gem, line, oval, shape, wash } from './masonry.js';

export function cargoAt(side) {
  return { grain: routeSeconds('weir', side) > 0, sea: routeSeconds('isle', side) > 0 };
}

const beam = '#492538';
function grain(g, m, flour) {
  // Broad canvas sack with a rolled cuff and a twist of ripe wheat.
  oval(g, 0, 1, 23, 6, '#20152679');
  const canvas = wash(g, -18, 0, 17, 0, '#875232', '#e9bf77', '#f8e2a6', '#ba7c47', '#674331');
  shape(g, canvas, beam, -14, -25, 14, -25, 12, -19, 18, -10, 17, -2, 11, 2, -12, 2, -17, -3, -17, -11, -12, -20);
  shape(g, '#956135', null, -15, -4, -8, -17, -11, -5);
  line(g, m.cloth, 3, -1, -21, -2, -13, -2, 1);
  oval(g, 0, -25, 15, 5, '#eab668', beam);
  if (flour) {
    oval(g, 0, -27, 13, 5, '#ead69c', beam);
    oval(g, -1, -29, 9, 4, '#fff3c9');
    line(g, '#9d642a', 3, 5, -29, 11, -41);
    oval(g, 11, -41, 2.5, 2, '#e29b4c');
  } else
    for (let i = -2; i <= 2; i++) {
      const x = i * 4,
        y = -50 + Math.abs(i) * 4;
      line(g, '#845429', 2.5, x, -24, x * 1.9, y - 2);
      for (let j = 0; j < 4; j++) {
        const u = x * 1.9 - x * j * 0.15 + (j % 2 ? 1.5 : -1.5);
        oval(g, u, y + j * 3, 2.3, 3, j % 2 ? '#f7ab31' : '#ffdb66');
        oval(g, u - 0.4, y + j * 3 - 1, 1.3, 1.5, '#fff7b4');
      }
    }
  line(g, '#fbde99', 3, -14, -23, 0, -20, 14, -23);
  gem(g, 0, -11, 4, m.metal, m.ink);
}

function bake(g, m) {
  oval(g, 0, 1, 21, 6, '#20152679');
  for (let i = -1; i <= 1; i++) {
    g.save();
    g.rotate(i * 0.26);
    oval(g, i * 2, -26, 6, 18, '#ce7634', beam);
    oval(g, i * 2 - 1, -29, 4, 12, '#efad4f');
    for (let j = 0; j < 3; j++) line(g, '#fff0b9', 2, i * 2 - 3, -37 + j * 6, i * 2 + 2, -34 + j * 6);
    g.restore();
  }
  shape(g, '#a55528', beam, -19, -19, 19, -19, 14, 1, -14, 1);
  for (let j = 0; j < 3; j++) line(g, '#e49849', 2.5, -16 + j, -14 + j * 5, 16 - j, -14 + j * 5);
  box(g, -20, -21, 40, 5, '#f8ce70', beam);
  gem(g, 0, -10, 4, m.cloth, beam);
}

function amphora(g, m) {
  oval(g, 0, 1, 19, 6, '#20152679');
  for (const s of [-1, 1]) {
    oval(g, s * 10, -31, 6, 8, '#ca7148', beam);
    oval(g, s * 10, -31, 3, 5, m.deep);
  }
  const slip = wash(g, -14, 0, 14, 0, '#803339', '#ec9759', '#d96835', '#782d36');
  oval(g, 0, -16, 14, 18, slip, beam);
  box(g, -6, -40, 12, 12, slip, beam);
  box(g, -9, -43, 18, 5, '#e7883e', beam);
  box(g, -13, -22, 26, 11, m.cloth, m.metal);
  for (const i of [-1, 0, 1]) gem(g, i * 8, -16, 2.3, m.white);
  box(g, -7, -3, 14, 4, '#e7883e', beam);
}

function freight(g, m, military) {
  // Wooden shipping cradle holding dyed bolts or military arrow bundles.
  oval(g, 0, 2, 24, 6, '#20152679');
  box(g, -18, -21, 36, 20, '#8c553a', beam);
  if (military) {
    for (let i = -3; i <= 3; i++) {
      const x = i * 4,
        y = -45 + (i % 2) * 4;
      line(g, m.ink, 3, x, -16, x * 1.35, y - 4);
      line(g, '#f4bd69', 1.5, x, -16, x * 1.35, y - 4);
      shape(g, i % 2 ? m.white : m.metal, null, x * 1.35, y - 6, x * 1.35 + 3, y + 5, x * 1.35 - 3, y + 3);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = i * 10 - 10,
        y = i === 1 ? -42 : -34;
      const silk = [m.cloth, '#34867d', '#a04767'][i];
      box(g, x - 5, y, 10, -y - 16, silk, beam);
      box(g, x - 3, y, 2, -y - 18, '#ffffff55');
      box(g, x - 5, y + 7, 10, 4, '#ebb35f');
      oval(g, x, y, 5.5, 2.7, m.white, beam);
      oval(g, x, y, 2.4, 1.4, silk);
    }
  }
  box(g, -20, -20, 40, 6, '#da854d', beam);
  box(g, -20, -7, 40, 6, '#da854d', beam);
  for (const s of [-1, 1]) box(g, s * 13 - 2, -21, 4, 20, '#ffc981', beam);
  oval(g, 0, -11, 6, 6, m.cloth, m.metal);
  gem(g, 0, -11, 2, m.white);
}

export function deliveries(g, m, b, cargo) {
  // The stall painter selects the shopkeeper’s normal stock with the same seed.
  const wares = b.type === 'stall' ? ['bottles', 'silk', 'fruit'][b.seed % 3] : null;
  const small = b.type === 'stall' || b.type === 'supply';
  const x = b.w / 2 - (small ? 6 : 13);
  const y = small ? 14 : 10;
  if (cargo.grain) {
    g.save();
    g.translate(-x, y);
    if (b.type === 'supply' || wares === 'fruit') bake(g, m);
    else grain(g, m, b.type === 'post' || wares === 'bottles');
    g.restore();
  }
  if (cargo.sea) {
    g.save();
    g.translate(x, y);
    if (b.type === 'inn' || wares === 'bottles' || wares === 'fruit') amphora(g, m);
    else freight(g, m, b.type === 'watch');
    g.restore();
  }
}

// When both routes are open, retailers hang a strand of lanterns between the roof finials.
export function festival(g, m, b, t) {
  const w = b.w,
    r = b.type === 'stall' ? w * 0.4 : w / 2 - 4,
    y = b.type === 'post' ? -140 : b.type === 'stall' ? -126 : -113;
  const small = b.type === 'stall',
    n = small ? 5 : 7;
  const droop = (x) => y + (1 - (x / r) ** 2) * 16;
  const breeze = t * 3.1 + b.seed;
  for (const s of [-1, 1]) {
    const x = r * s;
    line(g, beam, 4, x, y + 42, x, y - 4);
    line(g, m.metal, 2, x - 0.5, y + 42, x - 0.5, y - 4);
    gem(g, x, y - 4, 4, m.glass, m.ink);
  }
  g.beginPath();
  g.moveTo(-r, y);
  g.quadraticCurveTo(0, y + 32, r, y);
  g.strokeStyle = beam;
  g.lineWidth = 2.5;
  g.stroke();
  for (let i = 0; i < n; i++) {
    if (!small && i === 3) continue; // Keep the civic crest readable.
    const x = 2 * r * ((i + 0.5) / n - 0.5);
    const sway = Math.sin(breeze - x / 74);
    g.save();
    g.translate(x, droop(x));
    g.rotate(0.2 * sway);
    if (i % 2) {
      shape(g, i === 3 ? m.white : m.cloth, m.ink, -8, 0, 8, 0, 3 * sway, 18);
      gem(g, 0, 5, 2, m.metal);
    } else {
      line(g, beam, 2, 0, 0, 0, 6);
      oval(g, 0, 12, 11, 11, m.glass + '49');
      oval(g, 0, 12, 6, 8, m.glass, beam);
      oval(g, -1, 12, 3, 6, m.white);
      box(g, -4, 3, 8, 3, m.metal, m.ink);
      box(g, -3, 19, 6, 2, m.metal, m.ink);
    }
    g.restore();
  }
}
