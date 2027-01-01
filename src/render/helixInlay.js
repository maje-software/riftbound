// Factory-specific machinery inset under the walkable glass. Only the small power indicators move.
import { ctx as g } from './canvas.js';
import { at, box, circle, line, poly, tau } from './battlePaint.js';

const recess = '#090f22cc',
  steel = '#647995',
  ink = '#0a0c1d';
function conduit(k, ...path) {
  line(ink, 20, ...path);
  line(steel, 14, ...path);
  line(recess, 11, ...path);
  line(k + '96', 3, ...path);
}
const repeat = (n, f) => {
  for (let j = 0; j < n; j++) at(0, 0, 1, (tau * j) / n, () => f(j));
};

export function inlay(c) {
  const k = c.color,
    index = c.index % 3,
    r = c.r;
  at(0, 0, 1, [0, Math.PI / 4, Math.PI / 2][index], () => {
    if (c.deck === 0) {
      for (const s of [-1, 1]) {
        const y = s * 122;
        box(-r, y - 32, 2 * r, 64, recess);
        for (let j = -10; j <= 10; j++) {
          box(j * 85 - 40, y - 25, 80, 50, '#293b51');
          line(k + '72', 6, j * 85 - 9, y - 16, j * 85 + 9, y, j * 85 - 9, y + 16);
          box(j * 85 - 37, y + 17, 16, 3, steel);
        }
        conduit(k, -r, y * 1.34, r, y * 1.34);
      }
    } else if (c.deck === 1) {
      repeat(2, () => {
        for (let j = -1; j < 2; j++) {
          const x = 265 + j * 48;
          box(x - 23, -r, 46, 2 * r, ink);
          box(x - 17, -r, 34, 2 * r, '#ab482d');
          box(x - 10, -r, 13, 2 * r, '#ffc754a6');
          for (let y = -r; y < r; y += 45) {
            line(ink, 14, x - 20, y, x + 20, y + 15);
            line(steel, 4, x - 20, y - 4, x + 20, y + 11);
          }
        }
        for (const y of [-115, 115]) conduit(k, 0, y, 120, y, 180, y * 1.5, 380, y * 1.5);
      });
    } else if (c.deck === 2) {
      repeat(6 + index * 2, (i) => {
        poly(
          [
            [0, -25],
            [-135, -242],
            [0, -435],
            [135, -242],
          ],
          i % 2 ? '#6e499638' : '#987bb538',
          recess,
          8,
        );
        poly(
          [
            [0, -31],
            [-128, -239],
            [0, -280],
          ],
          '#a9bef038',
          k + '55',
          2,
        );
        poly(
          [
            [0, -31],
            [128, -239],
            [0, -280],
          ],
          '#3614547f',
        );
        line('#ffe9ff6e', 2, -128, -239, 0, -399, 4, -280);
      });
    } else if (c.deck === 3) {
      repeat(2, () => {
        for (let j = -14; j <= 14; j++) {
          const y = 22 * j,
            x = 120 + Math.sin(j * 0.6) * 55;
          line(ink, 17, x, y, r, y);
          line('#bd9b68aa', 10, x, y, r, y);
          line('#ffe4a684', 3, x, y - 3, r, y - 3);
          circle(x, y, 10, 10, ink, 0, k + '7a', 2);
        }
      });
    } else if (c.deck === 4) {
      repeat(5 + index, (j) => {
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(-162, -160, -26, -321, 124, -424);
        g.bezierCurveTo(92, -249, 202, -160, 0, 0);
        g.fillStyle = j % 2 ? '#105158aa' : '#1d55417a';
        g.fill();
        g.strokeStyle = '#87ffaf85';
        g.lineWidth = 4;
        g.stroke();
        for (let i = 0; i < 8; i++) {
          const d = 90 + 32 * i,
            x = (d / 34) ** 2;
          line('#87ffaf63', 3, x - 52, -d - 47, x, -d, x + 52, -d - 40);
        }
      });
    } else if (c.deck === 5) {
      for (const s of [-1, 1])
        at(s * 221, 0, 1, 0, () => {
          circle(0, 0, 176, 176, '#0d1d35c0', 0, steel, 6);
          circle(0, 0, 116, 116, '#38548396', 0, ink, 9);
          repeat(32, (i) => box(-9, -181, 18, i % 4 ? 23 : 48, k + '72'));
          repeat(6, () => conduit(k, 0, -103, 0, -28));
        });
    } else {
      repeat(4, () => {
        for (let j = 0; j < 5; j++) {
          const y = -85 - j * 36,
            x = 100 + j * 41;
          conduit(k, 0, y, x, y, x + 100, y - 100, x + 100, -r);
          circle(x, y, 12, 12, ink, 0, '#f3748c', 3);
        }
      });
    }
  });
}
export function drive(c, t) {
  const k = c.color;
  if (c.deck === 5) {
    at(0, 0, 1, [0, Math.PI / 4, Math.PI / 2][c.index % 3], () => {
      for (const s of [-1, 1])
        at(s * 221, 0, 1, s * t * 0.65, () => {
          line(ink, 9, 0, 22, 0, -145);
          line(k, 3, 0, 22, 0, -145);
          line(k + '99', 5, 0, 0, 62, 56);
          circle(0, 0, 13, 13, steel, 0, ink, 3);
        });
    });
  }
  const n = [3, 4, 6, 8, 5, 12, 4][c.deck];
  at(0, 0, 1, c.deck % 2 ? t * 0.29 : -t * 0.19, () =>
    repeat(n, () => {
      g.beginPath();
      g.arc(0, 0, 157, -1.8 / n, 1.8 / n);
      g.strokeStyle = k + 'a8';
      g.lineWidth = 3;
      g.stroke();
      circle(161, 0, 5, 5, k);
    }),
  );
}
