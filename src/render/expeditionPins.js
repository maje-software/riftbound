// Map badges and clickable destinations for doors on the active layer.
import { chartAt } from '../core/scout.js';
import { expeditions } from '../world/expeditions.js';

const colours = { Raid: `#ff697e`, Mythic: `#c599ff`, Trial: `#80dfff`, Vault: `#63f3dd`, Dungeon: `#ffc26a` };
function marker(g, x, y, kind, scale) {
  let a = colours[kind],
    o = kind === `Raid`,
    s = kind === `Mythic`;
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(scale, scale);
  g.lineJoin = `round`;
  g.lineCap = `round`;
  function c(t, n, ...r) {
    g.beginPath();
    g.moveTo(t, n);
    for (let t = 0; t < r.length; t += 2) g.lineTo(r[t], r[t + 1]);
    g.closePath();
  }
  c(0, -10, 8, -6, 8, 5, 0, 11, -8, 5, -8, -6);
  g.lineWidth = 4;
  g.strokeStyle = `#100d1a`;
  g.stroke();
  g.fillStyle = `#101321`;
  g.fill();
  g.strokeStyle = a;
  g.lineWidth = 1.5;
  g.stroke();
  g.fillStyle = a;
  if (o || s) {
    (s
      ? c(-6, -1, -9, -9, -3, -5, 0, -13, 3, -5, 9, -9, 6, -1, 4, 4, 0, 7, -4, 4)
      : c(-5, 3, -7, -3, -11, -5, -12, -12, -7, -7, -2, -6, 2, -6, 7, -7, 12, -12, 11, -5, 7, -3, 5, 3, 3, 3, 3, 6, -3, 6, -3, 3),
      (g.strokeStyle = `#140a1d`),
      (g.lineWidth = 2),
      g.stroke(),
      g.fill(),
      (g.fillStyle = `#1a111b`));
    for (let t of [1, -1]) (c(t * 5, -3, t, 0, t * 3, 2, t * 5, 1), g.fill());
    s || g.fillRect(-0.65, 3, 1.3, 4);
  } else
    ((g.lineWidth = 2.5),
      g.beginPath(),
      g.moveTo(-4.5, 4),
      g.lineTo(-4.5, -1),
      g.arc(0, -1, 4.5, Math.PI, 2 * Math.PI),
      g.lineTo(4.5, 4),
      g.stroke(),
      (g.fillStyle = `#fffae1`),
      g.fillRect(-1.25, -7, 2.5, 3),
      g.fillRect(-3, 4, 6, 1.5));
  g.restore();
}
export function expeditionPins(g, chart, known, X, Y, put, small, scale) {
  if (![`ground`, `deep`, `tide`].includes(chart)) return;
  let c = small ? 0.64 : scale < 0.018 ? 0.84 : 1.12;
  for (let { at: o, name: s, kind: l } of expeditions()) {
    let { x: u, y: d } = o;
    chartAt(u, d) === chart &&
      known(X(u), Y(d)) &&
      put(u, d, l + ` · ` + s, (t, n) => marker(g, t, n, l, c), { landmark: o, expedition: true });
  }
}
