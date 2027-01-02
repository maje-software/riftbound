// Tavi’s atlas. Raised paper miniatures share their ground points with the class ability checks.
import { callingScene } from '../quests/callings.js';
import { player, state } from '../core/state.js';
import { ctx as g, inView } from './canvas.js';
import { light } from './gradients.js';
import { spot, stroke, plane, gem } from './travertine.js';

const ink = '#20162d',
  fold = '#af633d',
  gold = '#fbbb61',
  paper = '#fff0bf',
  shine = '#fffbe4';
const hues = {
  warrior: ['#ffb455', '#c4412f'],
  ranger: ['#aaffb5', '#20867a'],
  mage: ['#83f4ff', '#4b55d1'],
  shadowstalker: ['#f6a2ff', '#7933b8'],
  necromancer: ['#b6ffa7', '#316760'],
  hemomancer: ['#ff98b0', '#bb2555'],
};
const messages = {
  open: 'Unfold the atlas',
  collect: 'Take impression',
  ram: 'Charge',
  sweep: 'Sweeping Cleave',
  quake: 'Earthshatter',
  banner: 'War Banner',
  parry: 'Second Wind',
  arrows: 'Rain of Arrows',
  barb: 'Barbed Volley',
  wolf: 'Call Wolf',
  chase: 'Survival Instinct',
  blink: 'Blink out',
  ward: 'Arcane Ward',
  meteor: 'Meteor',
  freeze: 'Deep Freeze',
  ambush: 'Nightblades from smoke',
  recall: 'Crimson Recall',
  fan: 'Fan of Knives',
  steal: 'Steal from smoke',
  mark: 'Death Mark',
  graves: 'Bone Graves',
  pact: 'Grave Pact',
  bones: 'Raise Dead',
  harvest: 'Soul Harvest',
  shell: 'Crimson Shell',
  release: 'Release Reservoir',
  stream: 'Crimson Stream',
  orb: 'Sanguine Orb',
  overflow: 'Store & release',
};
const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const { sin, cos } = Math;
function mirror(fn) {
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    fn(side);
    g.restore();
  }
}
function seal(high, low) {
  spot(g, 0, 0, 8, 8, ink);
  spot(g, 0, -1, 6.6, 6.7, low);
  gem(g, 0, -1, 4, 5, high);
  gem(g, 0, -2, 1.6, 2.2, shine);
}
function atlas(t, high, low, folded) {
  if (folded) {
    g.rotate(-0.12 + sin(t * 2) * 0.045);
    plane(g, ink, -23, -14, 24, -14, 22, 14, -21, 15);
    plane(g, gold, -21, -10, 21, -11, 20, 12, -19, 12);
    plane(g, paper, -20, -11, 21, -12, 2, 5);
    stroke(g, fold, 1.2, -20, -10, 2, 6, 20, -10);
    g.translate(1, 4);
    seal(high, low);
    return;
  }
  const flap = 3 * sin(t * 2.1);
  mirror((s) => {
    const h = -19 + flap * s;
    plane(g, ink, -2, -10, 13, -16, 30, h, 27, 14, 13, 17, -2, 12);
    plane(g, gold, 0, -8, 15, -13, 27, h + 2, 25, 12, 13, 15, 0, 10);
    plane(g, paper, 0, -8, 13, -13, 12, 14, 0, 10);
    stroke(g, fold, 1.6, 1, -3, 12, -7, 19, -5, 24, -7);
    stroke(g, fold, 1.1, 5, 1, 11, 2, 17, -1);
    plane(g, low, 16, 7, 19, 1, 23, 7);
    stroke(g, shine, 1.4, 0, -8, 13, -13, 27, h + 2);
  });
  g.translate(0, 10);
  seal(high, low);
}
const miniatures = {
  warrior(t, high, low) {
    g.translate(0, 3 * cos(t * 2));
    mirror(() => {
      plane(g, ink, 5, -18, 18, -23, 30, -14, 29, -1, 20, 8, 13, 2, 22, -3, 22, -11, 9, -5);
      plane(g, gold, 6, -15, 18, -20, 27, -13, 26, -2, 20, 5, 17, 2, 24, -3, 23, -12, 7, -6);
      plane(g, paper, 7, -15, 18, -20, 27, -13, 18, -15, 8, -9);
      stroke(g, fold, 1.7, 17, -14, 19, -19);
      plane(g, ink, -1, -17, 17, -11, 12, 9, 4, 18, -1, 18);
      plane(g, low, 0, -15, 14, -10, 10, 8, 1, 15);
      plane(g, paper, 0, -15, 14, -10, 7, -8, 3, 10, 0, 13);
      plane(g, ink, 3, -4, 13, -8, 9, 0, 4, 2);
      stroke(g, high, 2, 5, -2, 10, -5);
    });
    gem(g, 0, -9, 5, 7, ink);
    gem(g, 0, -10, 3, 5, high);
  },
  ranger(t, high, low) {
    const beat = 15 * sin(8 * t);
    g.rotate(-0.12);
    mirror((s) => {
      const f = beat * s * 0.2 + beat;
      plane(g, ink, 0, 7, 12, -10, 35, -16 - f, 24, 2 - f * 0.3, 9, 10);
      plane(g, paper, 3, 5, 12, -8, 31, -13 - f, 19, 1 - f * 0.3);
      plane(g, low, 3, 5, 21, -3 - f * 0.3, 13, 6);
      plane(g, high, 5, 4, 19, -1 - f * 0.3, 10, 5);
    });
    plane(g, ink, -10, 22, -4, -14, 3, -18, 12, -11, 6, -8, 5, 7, 10, 21, 0, 16);
    plane(g, low, -7, 18, -3, -12, 2, -15, 6, -10, 1, 10);
    plane(g, high, 1, -14, 5, -10, 2, 8, 7, 17, 1, 13, -2, 6);
    plane(g, gold, 4, -13, 10, -11, 5, -9);
    spot(g, 2, -10, 1.5, 1.5, ink);
  },
  mage(t, high, low) {
    g.rotate(t * 0.45);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      const y = -19 + 2 * sin(t * 2.5);
      gem(g, 0, y, 5, 8, ink);
      gem(g, 0, y, 3.5, 6, high);
    }
    g.rotate(-t * 0.9);
    gem(g, 0, 0, 15, 21, ink);
    gem(g, 0, 0, 12, 18, low);
    plane(g, paper, -12, 0, 0, -18, 0, -3);
    plane(g, high, 0, -18, 12, 0, 0, -3);
    plane(g, high, -12, 0, 0, -3, 0, 18);
    gem(g, 0, -1, 5, 9, shine);
  },
  shadowstalker(t, high, low) {
    mirror((s) => {
      const flutter = 4 * sin(t * 3 + s);
      stroke(g, ink, 7, 8, -3, 19, 2, 29, -2 + flutter, 38, 7 + flutter);
      stroke(g, low, 4, 8, -3, 19, 2, 29, -2 + flutter, 38, 7 + flutter);
      plane(g, ink, -1, -10, 20, -23, 17, 2, 0, 20);
      plane(g, s === 1 ? paper : low, 0, -7, 17, -18, 14, 1, 0, 16);
      plane(g, ink, 2, -3, 14, -9, 10, 1, 4, 2);
      stroke(g, high, 1.8, 5, -1, 11, -5);
    });
    gem(g, 0, -9, 4, 7, high);
  },
  necromancer(t, high, low) {
    for (let i = 0; i < 3; i++) {
      const y = 9 - ((t * 14 + i * 11) % 34);
      const x = i % 2 ? -19 : 20;
      stroke(g, high, 2, x, y, x, y - 7, x + 4, y - 5);
      spot(g, x - 2, y, 3.3, 2, high);
    }
    spot(g, 0, -6, 16, 15, ink);
    spot(g, 0, -6, 14, 13, paper);
    plane(g, ink, -10, 0, 10, 0, 7, 16, -7, 16);
    plane(g, gold, -8, -1, 8, -1, 6, 13, -6, 13);
    mirror(() => {
      spot(g, 6, -3, 5, 5, ink);
      spot(g, 6, -3, 2.5, 2.5, high);
      stroke(g, fold, 1.5, 3, 9, 3, 14);
    });
    gem(g, 0, -13, 3, 4, low);
    gem(g, 0, 4, 2.5, 4, ink);
  },
  hemomancer(t, high, low) {
    const beat = Math.pow(Math.max(0, cos(4 * t)), 8);
    g.scale(1 + 0.16 * beat, 1 + 0.16 * beat);
    mirror(() => {
      plane(g, ink, 0, -9, 8, -18, 18, -14, 21, -3, 16, 5, 0, 20);
      plane(g, low, 0, -5, 8, -15, 16, -12, 18, -3, 14, 3, 0, 16);
      plane(g, high, 1, -4, 9, -14, 15, -12, 11, -4, 1, 9);
    });
    stroke(g, ink, 5, -30, 3, -8, 3, -3, -5, 2, 7, 7, -2, 11, 3, 30, 3);
    stroke(g, shine, 2, -30, 3, -8, 3, -3, -5, 2, 7, 7, -2, 11, 3, 30, 3);
  },
};
function caption(text, x, y, color) {
  g.font = 'bold 12px Georgia';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const r = g.measureText(text).width / 2 + 10;
  plane(g, ink + 'e6', x - r - 5, y, x - r, y - 10, x + r, y - 10, x + r + 5, y, x + r, y + 10, x - r, y + 10);
  stroke(g, color, 1, x - r, y + 10, x + r, y + 10);
  g.fillStyle = paper;
  g.fillText(text, x, y);
}
function halo(t, high, radius) {
  const spin = t * 0.71;
  spot(g, 0, 0, radius, radius * 0.6, '#110e3566');
  g.strokeStyle = high;
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(0, 0, radius, radius * 0.6, 0, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 2;
    gem(g, cos(a) * radius, sin(a) * radius * 0.6, 3, 5, shine);
  }
  light(g, 0, -16, 46, high + '75', 1.1);
}
export function drawCallings() {
  const scene = callingScene(undefined, inView);
  if (!scene) return;
  const { q, step, marks, base } = scene;
  const [high, low] = hues[q.calling];
  const t = reduce?.matches ? 0 : state.time;
  const sending = step.art === 'send';
  g.save();
  g.lineCap = g.lineJoin = 'round';
  if (step.art === 'blink') {
    const dir = q.rank === 3 ? -1 : 1;
    for (let j = 0; j < 3; j++) {
      const x = base.x + dir * (85 + j * 24 + 4 * sin(t * 3)),
        y = base.y - base.z;
      stroke(g, ink, 7, x, y - 7, x + dir * 8, y, x, y + 7);
      stroke(g, high, 3, x, y - 7, x + dir * 8, y, x, y + 7);
    }
  }
  if (marks.length === 2 && !sending) {
    const [a, b] = marks;
    const y = a.y - a.z,
      dy = b.y - b.z - y;
    stroke(g, ink, 4, a.x, y, b.x, y + dy);
    stroke(g, high, 1.6, a.x, y, b.x, y + dy);
    for (let j = 0; j < 5; j++) {
      const f = (t * 0.35 + j * 0.2) % 1;
      gem(g, a.x + f * (b.x - a.x), y + dy * f, 2.5, 4, paper);
    }
    gem(g, base.x, base.y - base.z, 10, 12, ink);
    gem(g, base.x, base.y - base.z, 6, 9, high);
  }
  for (const mark of marks) {
    const { x, y, z } = mark;
    const color = sending ? (mark.side === 'wardens' ? gold : '#8affe4') : high;
    g.save();
    g.translate(x, y - z);
    const ring = step.art === 'blink' ? 66 : marks.length === 2 ? 23 : 30;
    halo(t, color, ring);
    const hidden = Math.hypot(x - player.x, y - player.y) < 54;
    if (hidden) g.globalAlpha = 0.57;
    g.save();
    g.translate(0, -34 + 4 * sin(t * 2.8 + x));
    if (step.art === 'open' || step.art === 'collect' || sending) atlas(t, color, low, step.art !== 'open');
    else miniatures[q.calling](t, color, low);
    g.restore();
    g.globalAlpha = 1;
    if (sending) caption(mark.label, 0, -80, color);
    g.restore();
  }
  if (!sending) caption(messages[step.art], base.x, base.y - base.z - 84, high);
  g.restore();
}
