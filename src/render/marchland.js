// What stands around in the Deathless March: graves, the ribs of something huge, torn banners, dead trees with lanterns.
const COLD = '#9fe8d8';
const path = (g, color, w, ...points) => {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
};
const fill = (g, color, ...points) => {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fill();
};
const glow = (g, x, y, r, color = COLD) => {
  const c = g.createRadialGradient(x, y, 1, x, y, r);
  c.addColorStop(0, color + 'aa');
  c.addColorStop(1, color + '00');
  g.fillStyle = c;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
function graves(g, rand) {
  for (let i = 0; i < 6; i++) {
    const x = -62 + i * 24 + rand() * 8,
      y = -6 + (i % 2) * 12,
      h = 26 + rand() * 26,
      lean = (rand() - 0.5) * 10;
    if (i % 3 === 1) {
      path(g, '#4c5a5e', 6, [x, y], [x + lean, y - h - 14]);
      path(g, '#4c5a5e', 5, [x - 11 + lean, y - h], [x + 11 + lean, y - h]);
      continue;
    }
    fill(
      g,
      '#3a474c',
      [x - 10, y],
      [x - 10 + lean, y - h],
      [x - 5 + lean, y - h - 8],
      [x + 5 + lean, y - h - 8],
      [x + 10 + lean, y - h],
      [x + 10, y],
    );
    fill(g, '#66787c', [x - 10, y], [x - 10 + lean, y - h], [x - 5 + lean, y - h - 8], [x - 2 + lean, y - h - 8], [x - 4, y]);
    path(g, '#1c2629', 2, [x - 5 + lean * 0.7, y - h * 0.65], [x + 6 + lean * 0.7, y - h * 0.65]);
  }
  fill(g, '#cfd8cc', [-20, 8], [-24, 1], [-15, -5], [-7, 0], [-9, 8]);
  fill(g, '#0d1416', [-20, 3], [-16, 1], [-15, 5]);
}
function ribs(g, rand) {
  path(g, '#b9c2b4', 13, [-78, 4], [-30, -8], [40, -6], [86, 5]);
  for (let i = 0; i < 6; i++) {
    const x = -62 + i * 25,
      h = 78 + Math.sin(i * 0.7) * 52 + rand() * 14;
    for (const [color, w, dx] of [
      ['#5c6a66', 11, 4],
      ['#cdd6c8', 7, 0],
    ]) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x + dx, -2);
      g.bezierCurveTo(x - 30 + dx, -h * 0.5, x - 14 + dx, -h, x + 26 + dx, -h - 12);
      g.stroke();
    }
  }
  glow(g, 4, -30, 50);
}
function banner(g, rand) {
  for (let i = 0; i < 4; i++) {
    const x = -48 + i * 30;
    path(g, '#4a4038', 4, [x, 4], [x + (rand() - 0.5) * 44, -70 - rand() * 50]);
  }
  path(g, '#5b5046', 6, [0, 6], [4, -168]);
  path(g, '#5b5046', 5, [-30, -152], [38, -158]);
  fill(g, '#2c4a4c', [-28, -150], [36, -156], [33, -90], [24, -104], [16, -70], [6, -96], [-4, -62], [-12, -92], [-22, -78]);
  fill(g, '#3d6668', [-28, -150], [-8, -152], [-10, -92], [-22, -78]);
  g.strokeStyle = COLD;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(4, -126, 12, 0.5, 5.8);
  g.stroke();
  path(g, '#8f9aa0', 5, [44, 6], [56, -34]);
  path(g, '#8f9aa0', 4, [46, -24], [62, -20]);
}
function tree(g, rand) {
  const twig = (x, y, a, len, w) => {
    const x2 = x + Math.cos(a) * len,
      y2 = y + Math.sin(a) * len;
    path(g, '#20282c', w, [x, y], [x2, y2]);
    path(g, '#48565a', w * 0.35, [x - w * 0.2, y], [x2 - w * 0.2, y2]);
    if (w < 3) return;
    for (const s of [-1, 1]) twig(x2, y2, a + s * (0.35 + rand() * 0.45), len * (0.62 + rand() * 0.2), w * 0.62);
  };
  twig(0, 4, -1.57 + (rand() - 0.5) * 0.3, 66, 15);
  for (const x of [-34, 30]) {
    path(g, '#59666a', 1.6, [x, -96], [x, -62]);
    glow(g, x, -56, 34);
    fill(g, '#d6fff4', [x - 5, -62], [x + 5, -62], [x + 4, -50], [x - 4, -50]);
  }
}
export const paintMarch = (g, v, rand) => [graves, ribs, banner, tree][v % 4](g, rand);
