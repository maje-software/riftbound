// The Crimson-Frost Abyss on the ground: glowing cracks, shards of ice and ember, and its name along the northern edge.
import { ABYSS_BORDER, far } from '../core/constants.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { landClear } from '../world/city.js';
import { still } from './battlePaint.js';
import { H, W, cam, ctx } from './canvas.js';
import { atGate } from './doorways.js';

// They stand where the land is clear. That never changes, so the places are worked out once: [x, y, number].
const clear = (count, at, room) =>
  Array.from({ length: count }, (_, i) => [...at(i), i]).filter(([x, y]) => !atGate(x, y) && landClear(x, y, room));
let cracks, shards;
// Blurred light costs a lot to paint, so each shape is a picture in its few colours, its alpha included.
function crack(colour, width) {
  still('abyss crack ' + colour + width, 176, 96, 48, () => {
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = ctx.shadowColor = colour;
    ctx.lineWidth = width;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-54, 0);
    ctx.lineTo(-18, -12);
    ctx.lineTo(8, 10);
    ctx.lineTo(48, -6);
    ctx.stroke();
  });
}
function shard(r, fill, edge) {
  still('abyss shard ' + r + edge, 84, 104, 62, () => {
    ctx.lineJoin = 'miter';
    ctx.fillStyle = fill;
    ctx.strokeStyle = ctx.shadowColor = edge;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, r * 0.65);
    ctx.lineTo(-r * 0.28, -r * 0.7);
    ctx.lineTo(0, -r * 1.35);
    ctx.lineTo(r * 0.38, -r * 0.55);
    ctx.lineTo(r * 0.8, r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}
function title() {
  const x = far(3150);
  if (Math.abs(x - cam.x - W / 2) > W / 2 + 240 || cam.y > 130) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 25px Georgia';
  ctx.fillStyle = '#ff8292';
  ctx.shadowBlur = 18;
  ctx.shadowColor = '#ff244c';
  ctx.fillText('THE CRIMSON-FROST ABYSS', x, 72);
  ctx.font = 'bold 12px Georgia';
  ctx.fillStyle = '#8fdfff';
  ctx.fillText('WHERE EMBERS FREEZE AND DEMONS STIR', x, 96);
  ctx.restore();
}
export function drawAbyss() {
  if (cam.y - 40 >= ABYSS_BORDER) return;
  cracks ??= clear(78, (i) => [160 + ((i * 487) % far(6100)), 80 + ((i * 173) % far(1040))], 50);
  shards ??= clear(126, (i) => [95 + ((i * 311) % far(6200)), 55 + ((i * 251) % far(1090))], 25);
  const blood = worldBloodAmount() > 0.5,
    seen = (x, y, pad) => x > cam.x - pad && x < cam.x + W + pad && y > cam.y - pad && y < cam.y + H + pad;
  for (const [x, y, i] of cracks) {
    if (!seen(x, y, 110)) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((i % 5) * 0.37);
    crack(blood ? '#f52c49' : i % 2 ? '#ff3e59' : '#48b9ff', 5 + (i % 3) * 2);
    ctx.restore();
  }
  for (const [x, y, i] of shards) {
    if (!seen(x, y, 80)) continue;
    const ice = !blood && i % 3 === 0;
    ctx.save();
    ctx.translate(x, y);
    shard(12 + ((i * 7) % 18), blood ? '#6f1428' : ice ? '#3b9fc5' : '#261d35', blood ? '#ef4964' : ice ? '#83e3ff' : '#a83b50');
    ctx.restore();
  }
  title();
}
