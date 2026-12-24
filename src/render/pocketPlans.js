// Plans of the separate places on the chart: the western isles, the bell caves, the sunken halls, the Maw and the Covenant.
import { DUNGEON_BOUNDS } from '../core/constants.js';
import { player } from '../core/state.js';
import { dungeon, dungeonRooms, dungeonShrines, dungeonStart, dungeonTrails } from '../encounters/dungeon.js';
import { progress } from '../player/progress.js';
import { denAt } from '../world/bellCaves.js';
import { lineHouse, stations } from '../world/pilots.js';
import { MAW_ARENA, MAW_CHAPELS, MAW_CHOIR, MAW_HALLS, MAW_START } from '../world/sanctuary.js';
import { dock, gate as vault, gyreGates, gyrePair, land as isles, rooms as seaRooms, sea, vaults } from '../world/tide.js';
import { drawAnnexChart } from './annexChart.js';
import { keep } from './gradients.js';
import { diamond, sign } from './mapSigns.js';
import { chartWreck } from './vesperra.js';
import { westernLand, nauticalMarks } from './worldChart.js';

const TURN = Math.PI * 2;
function disc(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, TURN);
}
// The sea of the western isles, seen from there or (surface) from the other continent.
function westernIsles(g, { X, Y, scale, put, names, surface, mark }) {
  westernLand(g, X, Y, scale);
  if (!surface) nauticalMarks(g, X, Y, scale);
  if (scale > 0.024) chartWreck(g, X, Y, scale, names);
  if (scale > 0.032) for (const station of [lineHouse, ...stations]) mark(station, '#fca34e', scale > 0.15);
  for (const h of [dock, ...isles, vault]) {
    if (h === dock && surface) continue;
    const label = h.name || (h === dock ? 'Ferry' : 'Pearl Vault');
    put(h.x, h.y, label, (x, y) => {
      diamond(g, x, y, scale < 0.02 ? 3 : 5, '#ffe594');
      if (names && (scale > 0.027 || h === isles[0] || h === vault))
        sign(g, x, y + (h === isles[5] ? 16 : -15), label, '#fff6ce', scale < 0.02 ? 11 : 13);
    });
  }
}
function bellCave(g, { X, Y, scale, names, mark }) {
  const den = denAt(player.x, player.y);
  if (!den) return;
  g.save();
  g.translate(X(den.x), Y(den.y));
  g.scale(scale, scale);
  g.strokeStyle = den.colour;
  g.lineWidth = 6;
  g.fillStyle = keep('bell cave chart ' + den.colour + den.r, () => {
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, den.r);
    glow.addColorStop(0, den.colour + '40');
    glow.addColorStop(0.82, '#1c1b2e');
    glow.addColorStop(1, den.colour + '86');
    return glow;
  });
  disc(g, 0, 0, den.r);
  g.fill();
  g.stroke();
  g.fillStyle = '#403344';
  g.fillRect(-75, den.r - 50, 150, 172);
  disc(g, 0, den.r + 120, 90);
  g.fill();
  g.stroke();
  g.strokeStyle = den.colour + '61';
  g.lineWidth = 2;
  for (const r of [0.43, 0.86]) {
    disc(g, 0, 0, den.r * r);
    g.stroke();
  }
  g.restore();
  mark({ ...den.start, name: 'Exit' }, '#8effd5');
  if (names) sign(g, X(den.x), Y(den.y - den.r * 0.72), den.name, den.colour, 14);
}
function sunkenHalls(g, { X, Y, scale, mark }) {
  // Only cleared spans are walkable. Paint them behind the hall circles as in the world.
  g.fillStyle = '#bc925e';
  for (let i = 1; i < seaRooms.length && i <= sea.stage; i++) {
    const a = seaRooms[i - 1],
      b = seaRooms[i];
    g.fillRect(X(a.x), Y(a.y - 116), X(b.x) - X(a.x), 232 * scale);
  }
  for (const v of vaults) {
    const a = seaRooms[v.stage];
    g.fillStyle = v.stage <= sea.stage ? '#865878' : '#242136';
    g.fillRect(X(v.x - 95), Y(Math.min(v.y, a.y)), 190 * scale, Math.abs(v.y - a.y) * scale);
    disc(g, X(v.x), Y(v.y), v.r * scale);
    g.fill();
    mark(v, progress().bosses.includes('votive' + v.stage) ? '#79e2ce' : '#ffbd60');
  }
  for (const [i, a] of seaRooms.entries()) {
    g.fillStyle = i <= sea.stage ? '#815571' : '#292235';
    disc(g, X(a.x), Y(a.y), a.r * scale);
    g.fill();
  }
  if (sea.stage !== 1 || sea.mode !== 'battle') return;
  const active = sea.oath ? 0 : gyrePair() & ~sea.gyreMask;
  for (const gate of gyreGates) {
    const waking = active & (1 << gate.i);
    g.strokeStyle = waking ? '#ffc4fb' : '#78ece8';
    g.lineWidth = waking ? 1.8 : 1;
    disc(g, X(gate.x), Y(gate.y), waking ? 2.8 : 1.65);
    g.stroke();
  }
}
const annex =
  (key) =>
  (g, { X, Y, scale, names }) =>
    drawAnnexChart(g, key, X, Y, scale, names);
function maw(g, { X, Y, scale, mark }) {
  g.fillStyle = '#d9c79a';
  for (const [l, t, r, b] of MAW_HALLS) g.fillRect(X(MAW_ARENA.x + l), Y(t), (r - l) * scale, (b - t) * scale);
  for (const room of [MAW_CHOIR, MAW_ARENA, ...MAW_CHAPELS]) {
    g.fillStyle = room.color ? room.color + 'ac' : '#d9c79a';
    disc(g, X(room.x), Y(room.y), room.r * scale);
    g.fill();
    g.strokeStyle = room.color || '#ffefc0';
    g.lineWidth = 1.2;
    g.stroke();
  }
  for (const site of MAW_CHAPELS) mark(site, site.color);
  mark({ ...MAW_START, name: 'Return' }, '#93f9e5');
  mark({ ...MAW_CHOIR, name: 'Choir' }, '#e76988');
  mark({ ...MAW_ARENA, name: 'Seraphel' }, '#e76988');
}
function covenant(g, { X, Y, scale, mark }) {
  const { left, top, right, bottom } = DUNGEON_BOUNDS;
  g.fillStyle = '#2f5b41';
  g.fillRect(X(left), Y(top), (right - left) * scale, (bottom - top) * scale);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  for (const [i, trail] of dungeonTrails.entries()) {
    g.beginPath();
    for (const [x, y] of trail.pts) g.lineTo(X(x), Y(y));
    g.lineWidth = Math.max(1.5, scale * (trail.detour ? 49 : 108));
    g.strokeStyle = trail.detour ? '#7fb993' : i === dungeon.stage * 2 ? '#ffda87' : '#aa966b';
    g.stroke();
  }
  for (const room of dungeonRooms) {
    g.fillStyle = '#182436';
    g.strokeStyle = room.color;
    g.lineWidth = 1.5;
    disc(g, X(room.x), Y(room.y), 457 * scale);
    g.fill();
    g.stroke();
  }
  g.restore();
  mark({ ...dungeonStart, name: 'Return' }, '#93f9e5');
  for (const [i, site] of dungeonShrines.entries()) mark(site, dungeon.seeds & (1 << i) ? '#9eaea9' : site.color);
  for (const [i, room] of dungeonRooms.entries()) mark(room, i < dungeon.stage ? '#93f9e5' : '#ffbe60');
}
const PLANS = {
  tide: westernIsles,
  aerie: bellCave,
  rift: sunkenHalls,
  mine: annex('mine'),
  belfry: annex('belfry'),
  warren: annex('warren'),
  maw,
  verdant: covenant,
};
// m: { X, Y, scale, put, names, small, surface } of paintMap() (render/minimap.js), where the arguments are described.
export function drawPocketPlan(g, pocket, m) {
  const { X, Y, names, small } = m;
  // A diamond for a place inside, with its name below it on the large chart.
  const mark = (site, colour, labelled = true) => {
    const x = X(site.x),
      y = Y(site.y);
    diamond(g, x, y, small ? 3 : 5, colour);
    if (!names || !labelled || small) return;
    g.save();
    g.font = 'bold 12px Georgia';
    g.textAlign = 'center';
    g.strokeStyle = '#121021';
    g.lineWidth = 3;
    g.strokeText(site.name, x, y + 19);
    g.fillStyle = '#ffecb5';
    g.fillText(site.name, x, y + 19);
    g.restore();
  };
  PLANS[pocket]?.(g, { ...m, mark });
}
