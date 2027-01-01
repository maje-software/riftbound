// Tangible loot at the actual landing point. Keep labels sparse during a fight.
import { equipmentModel, consumable } from './catalogue.js';
import { miniatureRelic } from './relicArt.js';
import { drawnAim } from './pointer.js';
import { ctx as g } from './canvas.js';
import { keep } from './gradients.js';
import { outline } from './outlines.js';
import { state, player } from '../core/state.js';
import { heightOf } from '../combat/altitude.js';
import { fieldLoot, labelFor, colourFor } from '../items/field.js';
const { sin, cos, PI } = Math;
function paint(d, fill, edge = '#1a1029', w = 1.7) {
  const p = outline(d);
  if (edge) {
    g.lineJoin = 'round';
    g.strokeStyle = edge;
    g.lineWidth = w;
    g.stroke(p);
  }
  g.fillStyle = fill;
  g.fill(p);
}
const emblems = {
  mainhand: 'M-2 7V1H-8V-2H-3V-13L0 -18L3 -13V-2H8V1H2V7Z',
  offhand: 'M-9 -12L0 -16L9 -12L8 -3Q6 4 0 7Q-9 2 -9 -12Z',
  legs: 'M-10 -12H9L8 4L3 5L1 -3L-2 -3L-4 5L-9 4Z',
  hands: 'M-6 6L-6 0L-11 -6L-9 -8L-5 -6V-13L-2 -15L6 -14L8 -11L6 0L7 5Z',
  head: 'M-10 2V-7Q-9 -16 0 -15Q10 -15 10 -7V2L4 5V-3L9 -6L1 -5V6H-1V-5L-9 -6L-4 -3V5Z',
  shoulders: 'M-13 2L-10 -8L0 -14L10 -8L13 2L6 5L0 2L-6 5Z',
  chest: 'M-10 -14H-4Q0 -7 4 -14H10L7 -7L6 4L0 6L-6 4L-7 -7Z',
  cloak: 'M-5 -11Q0 -17 6 -11L10 5L2 2L-4 6L-11 3Z',
  neck: 'M0 -12L7 -5L0 5L-7 -5Z',
  trinket: 'M0 -16L5 -10L10 -8L7 -3L7 3L2 2L-3 6L-5 2L-10 0L-8 -5L-10 -11L-3 -10Z',
  ring: 'M0 -12A8 8 0 1 1 -.01 -12M0 -9A5 5 0 1 0 .01 -9',
};
const fall = (key, x0, y0, x1, y1, stops) =>
  keep(key, () => {
    const f = g.createLinearGradient(x0, y0, x1, y1);
    for (const [at, colour] of stops) f.addColorStop(at, colour);
    return f;
  });
// One lookup per drop and local class. Field loot keeps the same appearance until collection.
const models = new WeakMap();
function token(d, c, t) {
  if (d.quest) {
    g.rotate(-0.18);
    paint('M-12 -9H12V6H-12Z', '#dfb476', '#221128', 3);
    paint('M-12 -9H12L0 1Z', '#fff0c4', '#88603b', 1);
    paint('M-4 0L-2 -4H2L4 0L2 4H-3Z', '#c02932', '#672421');
    g.rotate(0.18);
    g.translate(0, -21 + sin(t * 3) * 3);
    const gold = fall('quest gold', 0, -24, 0, 6, [
      [0, '#fffed1'],
      [0.34, '#ffed5e'],
      [1, '#ff9e0c'],
    ]);
    paint('M-4 -3L-6 -20Q-6 -25 0 -25Q6 -25 6 -20L3 -3Z M0 0A4 4 0 1 1 -.01 0', gold, '#301622', 5);
    paint('M-4 -19Q-3 -24 2 -23L-2 -19L-2 -10Z', '#ffffdf', null);
    return;
  }
  let picture = models.get(d.item);
  if (d.item && (!picture || picture.id !== player.classId)) {
    picture = { id: player.classId, design: equipmentModel(d.item, d.item.equipSlot, player.classId) || consumable(d.item) };
    models.set(d.item, picture);
  }
  const design = picture?.design;
  if (design) {
    g.translate(0, -6);
    miniatureRelic(g, design, 37, t);
    return;
  }
  g.rotate(d.item?.equipSlot === 'mainhand' ? 0.62 : 0.2);
  if (d.item?.id === 'item_potion_001') {
    paint('M-4 -12H4V-8Q14 -1 6 6H-6Q-14 -1 -4 -8Z', '#ff4866', '#35162a', 3);
    paint('M-5 -16H5V-12H-5Z', '#edb867');
    paint('M-7 -1Q-5 -6 0 -5L-5 0Z', '#fff1f7', null);
  } else {
    const p = d.item?.equipSlot;
    const mat = fall('drop metal ' + c, -7, -14, 6, 5, [
      [0, '#ffffec'],
      [0.28, c],
      [0.61, '#5b617c'],
      [0.68, '#292639'],
      [1, c],
    ]);
    paint(emblems[p] || emblems.trinket, mat, '#100d1b', 3);
    if (p !== 'legs') paint('M0 -4L3 0L0 3L-3 0Z', c, '#ffdc83', 1);
  }
}
// Hit-test the actual token and its shifted label, keeping private drops local to their owner.
let inspected, show, previous;
export function watchDrop(callback) {
  show = callback;
}
export function finishDropFrame() {
  if (inspected || previous) show?.(inspected);
  previous = !!inspected;
  inspected = null;
}
export function drawDrops(visible) {
  const labels = [];
  for (const d of fieldLoot()) {
    if (!visible(d.x, d.y, 180)) continue;
    const t = state.time,
      age = Math.max(0, t - d.born),
      k = Math.max(0, 1 - age / 0.41),
      c = colourFor(d),
      high = d.quest || d.sceptre || ['Epic', 'Legendary', 'Rare'].includes(d.item?.rarity);
    g.save();
    const foot = d.y - heightOf(d);
    const inspect = drawnAim.known && !k && d.item && !d.sceptre;
    if (inspect && Math.abs(drawnAim.x - d.x) < 18 && Math.abs(drawnAim.planeY - foot + 8) < 18) inspected = d.item;
    g.translate(d.x, foot);
    g.fillStyle = '#0d0918aa';
    g.beginPath();
    g.ellipse(0, 5, 16, 5, 0, 0, PI * 2);
    g.fill();
    g.strokeStyle = c + 'ba';
    g.lineWidth = 1.2;
    g.stroke();
    const tall = high ? 81 : 39;
    g.fillStyle = fall('drop beam ' + c + tall, 0, -tall, 0, 4, [
      [0, c + '00'],
      [0.88, c + '68'],
      [1, c + '1a'],
    ]);
    g.fillRect(-6, -tall, 12, tall);
    g.fillRect(-2, -tall, 4, tall);
    for (let j = 0; j < (high ? 7 : 3); j++) {
      const u = (age * 0.59 + j * 0.38197) % 1;
      const x = cos(j * 17 + t) * 13,
        y = 4 - u * tall;
      g.fillStyle = j % 2 ? c : '#fff5cf';
      g.globalAlpha = sin(u * PI);
      g.fillRect(x - 1, y - 3, 2, 6);
      g.fillRect(x - 2, y - 1, 4, 2);
    }
    g.globalAlpha = 1;
    g.save();
    g.translate(d.dx * k, d.dy * k - 125 * k * (1 - k) - 3 + sin(t * 2.8 + d.x) * 1.1);
    g.rotate(k * 1.3);
    token(d, c, t);
    g.restore();
    const dist = Math.hypot(player.x - d.x, player.y - d.y);
    if (!k && (dist < 132 || (high && dist < 325))) {
      const seconds = Math.ceil(d.expires - t);
      const name = labelFor(d) + (seconds > 0 && seconds <= 30 ? ' · ' + seconds + 's' : '');
      g.font = 'bold 12px Georgia, serif';
      g.textAlign = 'center';
      const w = g.measureText(name).width + 15;
      // Offset only the cards, never an icon or its shadow.
      let y = 27;
      const hero = player.y - heightOf(player) - foot;
      // Reserve the feet, party ring and shadow, including a drop directly under the hero.
      if (Math.abs(player.x - d.x) < w * 0.5 + 34 && hero > -16 && hero < 110) y = hero + 43;
      // Five below each other at most. The first place always counts, however far down the hero pushed it.
      const lowest = Math.max(115, y + 1);
      while (labels.some((l) => Math.abs(d.x - l.x) < (l.w + w) * 0.5 && Math.abs(foot + y - l.y) < 20)) y += 20;
      if (y < lowest) {
        if (inspect && Math.abs(drawnAim.x - d.x) < w / 2 && Math.abs(drawnAim.planeY - foot - y + 5) < 9) inspected = d.item;
        labels.push({ x: d.x, y: foot + y, w });
        g.fillStyle = '#100e1bec';
        g.strokeStyle = c + 'b0';
        g.lineWidth = 1;
        g.beginPath();
        g.roundRect(-w / 2, y - 14, w, 18, 4);
        g.fill();
        g.stroke();
        g.fillStyle = c;
        g.fillText(name, 0, y - 1);
      }
    }
    g.restore();
  }
}
