// Lay the streets onto the terrain, then sort each frontage and its inhabitants at projected foot height.
import { provinces } from '../world/provinces.js';
import { terrainZ } from '../world/elevation.js';
import { state, player } from '../core/state.js';
import { ctx, W, H, cam, stillCanvas, stillContext } from './canvas.js';
import { materials, line, oval, shape, box, gem, sign } from './masonry.js';
import { seal } from './heraldry.js';
import { provincialBuilding, workday } from './provincialArt.js';
import { cargoAt, deliveries, festival } from './fair.js';
import { drawPerson } from './people.js';
import { addLamp } from './sunlight.js';

const seen = (x, y, pad) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H + 400;
const publicDoor = (b) => b.type === 'post' || b.type === 'inn' || b.type === 'watch';
const frontage = (b) => !['wall', 'fence', 'rampart', 'tower', 'bastion', 'gardenPlot'].includes(b.type);

// Cobble courses, drainage borders and a mosaic in the central square are static. Cache just the nearest two districts.
const squares = new Map();
function pave(p) {
  if (squares.has(p)) return squares.get(p);
  if (squares.size === 2) squares.delete(squares.keys().next().value);
  const { r, kind } = p,
    c = stillCanvas(r * 2, r * 2),
    g = stillContext(c),
    m = materials[p.side];
  g.translate(r, r);
  const earth = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [k, a] of [
    [0, 'f2'],
    [0.53, 'd3'],
    [0.78, '86'],
    [1, '00'],
  ])
    earth.addColorStop(k, (m.sun ? '#7a563b' : '#55586b') + a);
  box(g, -r, -r, 2 * r, 2 * r, earth);
  const road = m.sun ? '#b1885c' : '#77899d',
    town = kind === 'town';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  function path(x, y, breadth) {
    const u = x * 0.64,
      v = y * 0.34;
    line(g, m.ink + '67', breadth + 6, 0, 0, u, v, x, y);
    line(g, road, breadth, 0, 0, u, v, x, y);
    line(g, m.light + '42', breadth - 8, 0, 0, u, v, x, y);
  }
  // At the outskirts the lanes turn back into a pair of cart tracks.
  const gateX = Math.sign(p.spur.x - p.x),
    gateY = Math.sign(p.spur.y - p.y);
  if (kind === 'village') path(gateX * (r - 20), gateY * (r - 20), 37);
  if (town || kind === 'outpost') {
    for (const s of [-1, 1]) {
      path(0, (r - 28) * s, 66);
      path((r - 20) * s, 0, 44);
    }
  }
  for (const s of [-1, 1]) {
    const u = s * 9 * gateY,
      v = s * 9 * gateX;
    line(
      g,
      m.joint + '69',
      2,
      u + r * 0.46 * gateX,
      v + r * 0.46 * gateY,
      u + r * 0.71 * gateX + 2,
      v + r * 0.71 * gateY + 2,
      u + r * 0.96 * gateX,
      v + r * 0.96 * gateY,
    );
  }
  for (const b of p.buildings)
    if (frontage(b)) {
      const x = b.x - p.x,
        y = b.y - p.y;
      if (town && y < -240) {
        line(g, road, 38, x, y, x, -268, 0, -268);
      } else if (town && y > 300) {
        line(g, road, 38, x, y, 0, y);
      } else if (y > 0) {
        line(g, road, 26, x, y + 10, 0, y + 10, 0, 0);
      } else path(x, y, publicDoor(b) ? 56 : 32);
    }
  // Uneven pavers and carriage ruts stop at the perimeter of the village.
  if (town)
    for (let i = -24; i <= 24; i++)
      for (let j = -1; j <= 1; j++) {
        const y = i * 17,
          x = j * 20;
        box(g, x - 9, y - 8, 18, 16, (i + j) % 3 ? m.light + '49' : m.shade + '44');
        box(g, x - 9, y - 8, 18, 1, m.white + '98');
      }
  // Fade the ends of the country lanes into the existing road underlay.
  const fade = g.createRadialGradient(0, 0, 0, 0, 0, r);
  fade.addColorStop(0, '#000');
  fade.addColorStop(0.68, '#000');
  fade.addColorStop(0.94, '#0000');
  g.globalCompositeOperation = 'destination-in';
  box(g, -r, -r, 2 * r, 2 * r, fade);
  g.globalCompositeOperation = 'source-over';
  let randomState = p.x * 6721 + p.y;
  const random = () => ((randomState = Math.imul(randomState, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 1200; i++) {
    const a = random() * 6.28,
      d = r * Math.sqrt(random()) * 0.95;
    const u = Math.cos(a) * d,
      v = Math.sin(a) * d;
    oval(g, u, v, 1 + random() * 6, 1 + random() * 2, i % 3 ? m.light + '40' : m.joint + '4a');
    if (i % 11 === 1 && Math.abs(u) > 68 && Math.abs(v) > 58) {
      const color = m.sun ? '#757342' : '#4c6773';
      for (let j = 0; j < 8; j++) {
        const x = u + (random() - 0.5) * 40,
          y = v + (random() - 0.5) * 16;
        oval(g, x, y, 6, 4, color + '99');
        shape(g, j % 2 ? color : m.stone, null, x - 1, y, x - 4, y - random() * 11, x + 1, y);
      }
    }
  }
  for (const b of p.buildings) {
    const x = b.x - p.x,
      y = b.y - p.y;
    const contact = g.createRadialGradient(x, y, 0, x, y, b.w * 0.82);
    contact.addColorStop(0, '#10092196');
    contact.addColorStop(0.64, '#10092140');
    contact.addColorStop(1, '#10092100');
    oval(g, x, y - b.d * 0.5, b.w * 0.83, b.d * 0.92, contact);
    oval(g, x, y - b.d * 0.47, b.w * 0.6, b.d * 0.61, '#120d214d');
    if (publicDoor(b)) {
      box(g, x - 41, y, 82, 62, m.shade, m.joint);
      for (let i = 0; i < 6; i++) box(g, x - 40, y + 2 + 10 * i, 80, 8, i % 2 ? m.light : m.stone);
    }
  }
  const rad = town ? 91 : kind === 'outpost' ? 52 : 60;
  g.scale(1, 0.74);
  oval(g, 0, 0, rad, rad, m.shade, m.joint);
  oval(g, 0, 0, rad - 4, rad - 4, m.stone, m.light);
  for (let i = 0; i < 24; i++) {
    g.rotate(Math.PI / 12);
    const y = -rad;
    line(g, m.joint, 1.5, 0, y, 0, y + rad * 0.28);
    if (i % 2 === 0) gem(g, rad * 0.1, y + rad * 0.15, rad * 0.045, m.tile);
  }
  oval(g, 0, 0, rad * 0.71, rad * 0.71, m.deep, m.light);
  oval(g, 0, 0, rad * 0.65, rad * 0.65, m.cloth, m.metal);
  seal(g, p.side, 0, 0, rad * 1.15);
  squares.set(p, c);
  return c;
}
export function provinceGround() {
  for (const p of provinces)
    if (seen(p.x, p.y, p.r)) {
      ctx.drawImage(pave(p), p.x - p.r, p.y - p.r);
    }
}

// Render the masonry only on first approach. A small set of sprites is shared by all villages on either side.
const fronts = new Map();
const BARE = new Set(['wall', 'tower', 'rampart', 'bastion']); // these look the same everywhere on their side
// What never changes about a building: where its foot is on the screen, its place in the depth order, and the names of its
// pictures by the cargo that has arrived. No field here may be called x: the depth queue would lift the building once more.
const sites = new WeakMap();
function siteOf(b, p) {
  let site = sites.get(b);
  if (!site) {
    const y = b.y - terrainZ(b.x, b.y),
      look = [p.side, b.type, b.w, b.type === 'gardenPlot' ? p.trade : BARE.has(b.type) ? 0 : b.seed % 6].join('/');
    site = {
      building: b,
      place: p,
      foot: y,
      // A corner tower faces the road over its adjoining curtains, even where the return wall runs south.
      order: b.type === 'tower' || b.type === 'bastion' ? y + 10 : b.type === 'rampart' && b.y < p.y ? y - b.d : y,
      market: publicDoor(b) || b.type === 'stall' || b.type === 'supply',
      keys: [0, 1, 2, 3].map((cargo) => look + '/' + cargo),
    };
    sites.set(b, site);
  }
  return site;
}
function paint({ building: b, place: p, keys }, m, cargo) {
  const key = keys[cargo ? (cargo.grain ? 1 : 0) + (cargo.sea ? 2 : 0) : 0];
  let tile = fronts.get(key);
  const w = b.w + 32,
    h = b.type === 'wall' || b.type === 'fence' || b.type === 'gardenPlot' ? 114 : 245;
  if (!tile) {
    if (fronts.size >= 50) fronts.delete(fronts.keys().next().value);
    tile = stillCanvas(Math.ceil(w * 1.5), Math.ceil((h + 32) * 1.5));
    const g = stillContext(tile);
    g.scale(1.5, 1.5);
    g.translate(w / 2, h);
    provincialBuilding(g, m, b, p.trade);
    if (cargo) deliveries(g, m, b, cargo);
    fronts.set(key, tile);
  }
  ctx.drawImage(tile, -w / 2, -h, w, h + 32);
}
function turnpike(p, m, enqueue) {
  const dx = Math.sign(p.spur.x - p.x),
    dy = Math.sign(p.spur.y - p.y);
  const x = p.spur.x - 76 * dx + 83 * dy,
    v = p.spur.y - 76 * dy - 83 * dx;
  if (!seen(x, v, 135)) return;
  const y = v - terrainZ(x, v);
  enqueue(y, () => {
    ctx.save();
    ctx.translate(x, y);
    oval(ctx, 0, 0, 18, 6, '#130d2766');
    box(ctx, -4, -73, 8, 73, m.shade, m.ink);
    box(ctx, -6, -77, 12, 10, m.metal, m.ink);
    sign(ctx, m, 0, -49, p.name.toUpperCase());
    oval(ctx, 0, -76, 17, 17, m.cloth, m.metal);
    seal(ctx, m.side, 0, -76, 27);
    ctx.restore();
  });
}

function drawBuilding(site) {
  const { building: b, place, foot, market } = site,
    m = materials[place.side],
    goods = cargoAt(place.side);
  ctx.save();
  ctx.translate(b.x, foot);
  if (b.type !== 'gardenPlot') {
    const dx = Math.max(0, Math.abs(player.x - b.x) - b.w * 0.5),
      dy = b.y - player.y;
    if (dx < 24 && dy > 0 && dy < 218) {
      const fade = Math.min(1, (24 - dx) / 22, dy / 25, (218 - dy) / 38);
      ctx.globalAlpha *= 1 - 0.62 * fade;
    }
  }
  paint(site, m, market && (goods.grain || goods.sea) ? goods : null);
  if (market && goods.grain && goods.sea && b.type !== 'supply') festival(ctx, m, b, state.time);
  workday(ctx, m, b, state.time);
  ctx.restore();
}
export function provinceObjects(enqueue) {
  for (const p of provinces)
    if (seen(p.x, p.y, p.r + 260)) {
      const m = materials[p.side];
      const goods = cargoAt(p.side);
      turnpike(p, m, enqueue);
      for (const b of p.buildings) {
        if (!seen(b.x, b.y, 260)) continue;
        const site = siteOf(b, p);
        if (publicDoor(b) || b.type === 'forge' || (b.type === 'stall' && goods.grain && goods.sea)) addLamp(b.x, b.y);
        enqueue(site.order, drawBuilding, site);
      }
    }
}

// Equip the same face used in conversation with the job animation from the ordinary town cast.
const tools = {
  'Lens grinder': 'gems',
  Astronomer: 'books',
  Clerk: 'books',
  'Ink seller': 'books',
  'Letter writer': 'books',
  Herbalist: 'circle',
  Gatherer: 'circle',
  Apothecary: 'alchemist',
  Dyer: 'alchemist',
  'Field surgeon': 'alchemist',
  Weaver: 'circle',
  'Lamp keeper': 'tide',
  'Lamp fitter': 'tide',
  'Trail warden': 'tide',
  Surveyor: 'books',
  'Post rider': 'stable',
  Carter: 'stable',
  Mason: 'cairn',
  Carpenter: 'cairn',
  Bellfounder: 'cairn',
  Armourer: 'cairn',
  Cooper: 'cairn',
  Quartermaster: 'stores',
};
const figures = new Map();
export function paintProvincial(n) {
  const guard = n.role === 'guard',
    m = materials[n.side];
  // Everything drawPerson() reads except the position is fixed for an id, so only that follows the living person.
  let actor = figures.get(n.id);
  if (!actor) {
    actor = { ...n, role: n.title, vendor: guard ? '' : tools[n.title], name: '' };
    figures.set(n.id, actor);
  }
  const z = terrainZ(n.x, n.y);
  actor.x = n.x;
  actor.y = n.y;
  ctx.save();
  ctx.translate(0, -z);
  drawPerson(actor);
  if (guard) {
    ctx.translate(n.x, n.y - 5);
    const face = n.face || 0,
      swing = Math.sin(Math.PI * (n.swing || 0)),
      pulse = Math.sin(state.time * 3 + n.x);
    const side = Math.cos(face) < 0 ? -1 : 1;
    ctx.save();
    ctx.scale(side, 1);
    const blocking = n.blocking && n.swing > 0;
    if (!n.alert) {
      // A sentry rests the point of the spear above their shoulder.
      ctx.translate(16, -3 + pulse);
      ctx.rotate(0.16 + pulse * 0.03);
      line(ctx, m.ink, 5, 0, 19, 0, -39);
      line(ctx, m.metal, 2, 0, 18, 0, -39);
      shape(ctx, m.white, m.ink, 0, -54, 6, -37, 0, -34, -6, -37);
      shape(ctx, m.shade, null, 0, -54, 5, -37, 0, -35);
      oval(ctx, 0, 0, 4.5, 5, m.shade, m.ink);
    } else if (!blocking) {
      // Align with the outgoing bolt. Recoil, then winch the string back.
      const aim = Math.atan2(Math.sin(face), Math.abs(Math.cos(face)));
      ctx.translate(8, -3);
      ctx.rotate(aim - swing * 0.08);
      ctx.translate(9 - 5 * swing, 0);
      line(ctx, m.ink, 8, -7, 0, 21, 0);
      line(ctx, m.shade, 5, -7, 0, 21, 0);
      line(ctx, m.ink, 5, 5, -20, 15, -9, 16, 0, 15, 9, 5, 20);
      line(ctx, m.metal, 2, 5, -20, 15, -9, 16, 0, 15, 9, 5, 20);
      line(ctx, m.white, 1.2, 5, -20, 9 * swing - 2, 0, 5, 20);
      if (!n.swing || n.swing > 0.7) {
        line(ctx, m.light, 2, -2, 0, 25, 0);
        shape(ctx, m.white, m.ink, 27, 0, 20, -4, 20, 4);
      }
      oval(ctx, 0, 2, 4, 5, m.shade, m.ink);
    }
    ctx.restore();
    ctx.translate(side * (blocking ? 13 : -13), blocking ? -5 : 7 + 2 * pulse);
    if (blocking) ctx.scale(1 + swing * 0.38, 1 + swing * 0.38);
    shape(ctx, m.cloth, m.metal, -11, -8, 0, -12, 11, -8, 10, 5, 0, 14, -10, 5);
    seal(ctx, n.side, 0, 0, 18);
  }
  ctx.restore();
}
