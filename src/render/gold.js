// Minted crowns on the ground. Bake the milled edge, raised rim and die once at high zoom.
import { stillCanvas, stillContext } from './canvas.js';

let coin;
function mint() {
  const c = stillCanvas(96, 88);
  const g = stillContext(c);
  g.setTransform(4, 0, 0, 4, 48, 40);
  const gold = (x, y, stops) => {
    const paint = g.createLinearGradient(-x, -y, x, y);
    for (const [at, colour] of stops) paint.addColorStop(at, colour);
    return paint;
  };
  function disc(y, r, colour, edge) {
    g.beginPath();
    g.ellipse(0, y, r, r * 0.74, 0, 0, 2 * Math.PI);
    g.fillStyle = colour;
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 1.25;
      g.stroke();
    }
  }
  disc(
    2.6,
    10.2,
    gold(10, 0, [
      [0, '#743007'],
      [0.24, '#e99313'],
      [0.43, '#ffce3d'],
      [0.72, '#ad4d00'],
      [1, '#6e2c0c'],
    ]),
    '#3d1e11',
  );
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.236;
    g.fillStyle = '#8c4104';
    g.fillRect(9.65 * Math.sin(a) - 0.33, 6.93 * Math.cos(a), 0.72, 2.4);
  }
  disc(
    0,
    10.2,
    gold(7, 6, [
      [0, '#fffbd5'],
      [0.33, '#ffda39'],
      [0.53, '#ffb411'],
      [0.76, '#fff297'],
      [1, '#f2a010'],
    ]),
    '#623109',
  );
  disc(0, 7.9, '#b06008');
  disc(
    0.68,
    7.12,
    gold(3, 6, [
      [0, '#da7706'],
      [0.56, '#ffc019'],
      [1, '#ffed80'],
    ]),
  );
  // The three points remain legible even at normal play scale.
  g.beginPath();
  g.moveTo(-4.8, -2.1);
  g.lineTo(-2.1, -0.6);
  g.lineTo(0, -3.6);
  g.lineTo(2.1, -0.6);
  g.lineTo(4.8, -2.1);
  g.lineTo(3.45, 2.65);
  g.lineTo(-3.45, 2.65);
  g.closePath();
  g.strokeStyle = '#914006';
  g.lineWidth = 1.55;
  g.lineJoin = 'round';
  g.stroke();
  g.fillStyle = '#fff7a3';
  g.fill();
  g.beginPath();
  g.ellipse(0, 0, 9.54, 6.94, 0, 3.63, 4.76);
  g.lineWidth = 1.48;
  g.strokeStyle = '#ffffec';
  g.stroke();
  return c;
}

export function drawGold(ctx, x, y, phase, amount) {
  coin ??= mint();
  const extra = amount >= 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 2, extra ? 16 : 11, 5.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(31,16,6,.47)';
  ctx.fill();
  if (extra) {
    ctx.drawImage(coin, -6, -16, 24, 22);
    ctx.drawImage(coin, -18, -10, 24, 22);
  }
  ctx.translate(extra ? 1 : 0, (extra ? -7 : -4) - 1.35 * Math.sin(phase * 0.72));
  ctx.rotate(-0.27 + Math.sin(phase * 0.43) * 0.125);
  ctx.drawImage(coin, -12, -10, 24, 22);
  const shimmer = Math.sin(phase * 0.66);
  if (shimmer > 0.84) {
    const t = (shimmer - 0.84) / 0.16;
    ctx.translate(-5.3, -5.7);
    ctx.scale(t, t);
    ctx.fillStyle = '#ffffec';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI * 0.25,
        r = i % 2 === 0 ? 5.8 : 1.32;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
