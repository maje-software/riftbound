// Private charts for royal residences and the two disputed crossings. These draw from the live room
// plans and bridge state, so a closed sluice can never be mistaken for a passable span on the map.
import { rail } from '../world/helixPlans.js';
import { helix, deckOf, decks, zone, elevator, gap, nextRelay } from '../world/helix.js';
import { progress } from '../player/progress.js';
import { player } from '../core/state.js';
import { hallAt, stairOpen, court, servants, bridgeEnd, throne, mirror, bridgeOut } from '../world/bloodCourt.js';
import { berthAt, berths, CHEST, PLANK, railing } from '../world/corsairDeck.js';
import { archive, archiveHall, archiveExit, archiveSeals } from '../world/archive.js';
import { wayhouses } from '../world/wayhouses.js';
import { excursion } from '../encounters/refuges.js';
import { palaces } from '../world/palaces.js';
import { bridgeOpen, disputes, disputeState } from '../world/disputes.js';
import { FACTIONS } from '../world/front.js';
import { seal, herald } from './heraldry.js';
import { sign } from './mapSigns.js';

const archivePlan = {
  ...archiveHall,
  id: 'archive',
  name: 'The Hollow Archive',
  legend: 'Read the west and east volumes, then summon Orryx at the book. The south gate leads to Salt Cathedral.',
  bounds: {
    left: archiveHall.x - 1350,
    right: archiveHall.x + 1350,
    top: archiveHall.y - 1050,
    bottom: archiveHall.y + 1860,
  },
};
const deckPlans = berths.map((b) => ({
  ...b,
  id: 'corsair',
  name: 'Pirate deck',
  legend: 'Defeat the crew, then open the chest at the bow. The plank at the stern leads back to the Sunfin.',
  bounds: { left: b.x - 900, right: b.x + 960, top: b.y - 480, bottom: b.y + 480 },
}));
const plans = { hemon: court, archive: archivePlan, ...wayhouses, highcourt: palaces.sun, mooncourt: palaces.moon, ...disputes };
export const statePlan = (id) => (id === 'helix' ? enginePlan() : id === 'corsair' ? deckPlans[berthAt(player).index] : id === 'hemon' ? hallAt(player) || court : plans[id]);
export const tint = { sun: '#ffdb88', moon: '#aef2ef', free: '#fff0bc' };
const cloth = { sun: '#992e38', moon: '#116077', free: '#714056' };

// Engraved signs share a narrow outline to keep their shape against snow, torchlight and water.
const emblems = {
  lift: 'M-6 5H6V7H-6Z M-6 0L0 -7L6 0H2V3H-2V0Z',
  relay: 'M0 -8L3 -4L1 0L6 6H3L0 3L-3 6H-6L-1 0L-3 -4Z',
  cache: 'M-7 -2V-5H7V-2Z M-7 -1H-2V1H2V-1H7V5H-7Z',
  town: 'M-7 6V-3L-4 -6L-2 -3V-6L0 -9L2 -6V-3L4 -6L7 -3V6H2V1Q0 -2 -2 1V6Z',
  village: 'M-7 0L0 -6L7 0H5V5H1V1H-1V5H-5V0Z',
  outpost: 'M-4 7V-7L6 -4L-2 0V7Z',
  exit: 'M-6 -6H6V2H3V-3H-3V2H-6Z M-1 -1H1V3H5L0 8L-5 3H-1Z',
  battle: 'M-3 6L-7 2L-5 1L-4 2L4 -6L7 -7L6 -4L-2 4L-1 5L-2 7Z M3 6L7 2L5 1L4 2L-4 -6L-7 -7L-6 -4L2 4L1 5L2 7Z',
  court: 'M-7 -4L-3 0L0 -6L3 0L7 -4L5 5H-5Z',
  lore: 'M0 -7L2 -2L6 0L2 2L0 7L-2 2L-6 0L-2 -2Z',
  aid: 'M-2 -6H2V-2H6V2H2V6H-2V2H-6V-2H-2Z',
  site: 'M0 -7L7 0L0 7L-7 0Z M0 -3L-3 0L0 3L3 0Z',
};
export function stateMark(g, x, y, side, kind, size) {
  g.save();
  g.translate(x, y);
  g.scale(size / 10, size / 10);
  g.lineJoin = 'round';
  g.beginPath();
  g.arc(0, 0, 9.5, 0, Math.PI * 2);
  g.fillStyle = cloth[side];
  g.fill();
  g.strokeStyle = '#101725';
  g.lineWidth = 3.8;
  g.stroke();
  g.strokeStyle = tint[side];
  g.lineWidth = 1.25;
  g.stroke();
  if (kind === 'seal') seal(g, side, 0, 0, 16, tint[side]);
  else herald(g, emblems[kind], tint[side]);
  g.restore();
}

// Furniture is drawn at the footprint used by palaceSolid, so the gold line down the central aisle stays clear.
function floorPlan(g, p) {
  const { bounds: b, side, x, y, props, width: w, height: h } = p,
    sun = side === 'sun';
  g.save();
  g.translate(x, y);
  const rect = (u, v, r, s, fill, edge, line = 4) => {
    if (fill) {
      g.fillStyle = fill;
      g.fillRect(u - r, v - s, r * 2, s * 2);
    }
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = line;
      g.strokeRect(u - r, v - s, r * 2, s * 2);
    }
  };
  rect(0, 0, w, h, sun ? '#624047' : '#27425c', tint[side], 12);
  rect(0, 0, w - 28, h - 28, sun ? '#836350' : '#345c71', '#111724', 9);
  for (let i = -4; i <= 4; i++)
    for (let j = -2; j <= 2; j++) if ((i + j) % 2 === 0) rect(i * 225, j * 238, 111, 118, '#fff8d309');
  for (const d of [-1, 1])
    for (const e of [-1, 1]) {
      rect(d * 751, (e * h) / 2, 300, h / 2 - 70, sun ? '#a0805b' : '#446f84', tint[side], 5);
      rect(d * 751, (e * h) / 2, 282, h / 2 - 88, null, '#161d2f86');
    }
  rect(0, 44, 118, h - 45, cloth[side], tint[side], 5);
  for (const d of [-1, 1]) rect(d * 102, 44, 2, h - 47, tint[side]);
  seal(g, side, 0, 0, 175, tint[side]);
  for (const o of props) {
    const water = o.kind === 'rill' || o.kind === 'fountain';
    const round = water || ['column', 'spire', 'orange', 'lotus', 'orrery'].includes(o.kind);
    const u = o.x - x,
      v = o.y - y,
      color = water ? '#31a1a9' : sun ? '#41272b' : '#152942';
    if (round && o.kind !== 'rill') {
      g.fillStyle = color;
      g.strokeStyle = tint[side];
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(u, v, o.w, o.d, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    } else rect(u, v, o.w, o.d, color, '#f0d595ba', 3);
  }
  rect(0, b.bottom - y, 108, 14, '#101927');
  g.restore();
}
function frontPlan(g, p) {
  g.save();
  g.lineJoin = 'round';
  for (const bank of p.banks) {
    g.beginPath();
    for (const [x, y] of bank) g.lineTo(x, y);
    g.closePath();
    for (const [w, col] of [
      [265, '#164259'],
      [157, '#1c6271'],
      [92, '#479293'],
      [33, '#f7d9a4'],
    ]) {
      g.lineWidth = w;
      g.strokeStyle = col;
      g.stroke();
    }
    const light = g.createLinearGradient(p.x - 1560, p.y - 1740, p.x + 1430, p.y + 1520);
    light.addColorStop(0, '#ba9660');
    light.addColorStop(0.42, p.id === 'isle' ? '#697d56' : '#798695');
    light.addColorStop(1, '#305967');
    g.fillStyle = light;
    g.fill();
    g.save();
    g.clip();
    g.lineWidth = 120;
    g.strokeStyle = '#ffd8883d';
    g.stroke();
    g.lineWidth = 29;
    g.strokeStyle = '#17273b40';
    g.stroke();
    // Old supply tracks connect the batteries and infirmaries. Clip them at the flood channel.
    g.beginPath();
    for (const side of ['sun', 'moon']) {
      const d = side === 'sun' ? -1 : 1;
      g.moveTo(p.exits[side].x, p.y);
      g.bezierCurveTo(p.x + 920 * d, p.y - 52, p.x + 476 * d, p.y + 71, p.x, p.y);
      g.moveTo(p.x + 980 * d, p.y - 280);
      g.lineTo(p.x + 1030 * d, p.y + 20);
      g.quadraticCurveTo(p.x + 946 * d, p.y + 668, p.x + 710 * d, p.y + 840);
      if (p.id === 'weir') {
        for (const dir of [-1, 1]) {
          g.moveTo(p.x + 876 * d, p.y + dir * 15);
          g.quadraticCurveTo(p.x + 921 * d, p.y + dir * 712, p.x + 372 * d, p.y + dir * 820);
        }
      }
    }
    g.lineWidth = 49;
    g.strokeStyle = '#f7d99961';
    g.stroke();
    for (const d of [-1, 1]) {
      const side = d === -1 ? 'sun' : 'moon';
      g.fillStyle = cloth[side] + 'c0';
      g.strokeStyle = tint[side];
      g.lineWidth = 8;
      g.beginPath();
      g.arc(p.exits[side].x, p.y, 265, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.restore();
  }
  for (const b of p.bridges) {
    const open = bridgeOpen(b.index);
    g.fillStyle = open ? '#a98763' : '#0f445d';
    g.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    g.strokeStyle = open ? '#ffe49f' : '#5bacbe';
    g.lineWidth = 18;
    g.beginPath();
    for (const d of [-1, 1]) {
      g.moveTo(b.x - b.w / 2, b.y + (d * b.h) / 2);
      g.lineTo(b.x + b.w / 2, b.y + (d * b.h) / 2);
    }
    g.stroke();
    if (!open) {
      g.strokeStyle = '#ff9570';
      g.lineWidth = 32;
      g.beginPath();
      for (const d of [-1, 1]) {
        g.moveTo(b.x - 77, b.y + d * 77);
        g.lineTo(b.x + 77, b.y - d * 77);
      }
      g.stroke();
    }
  }
  for (const o of p.obstacles) {
    g.fillStyle = '#203342';
    g.beginPath();
    g.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#f0cb8e';
    g.stroke();
  }
  g.restore();
}

// Three connected chambers per deck. Districts extend past the halfway point to the neighbouring deck.
// Keep their access road on the guardian's sheet until the party ascends.
const engineSheets = new Map();
function enginePlan() {
  const district = helix.mode === 'district' ? zone() : null;
  const deck = deckOf(district?.y ?? player.y);
  const key = deck + (district ? 'd' : 'r');
  if (engineSheets.has(key)) return engineSheets.get(key);
  const rooms = decks[deck],
    [first, , last] = rooms;
  const bounds = {
    left: first.x - 1230,
    right: district ? district.x + 2780 : last.x + last.r + 590,
    top: first.base - (district ? 2530 : 1490),
    bottom: first.base + (district ? 2530 : 1490),
  };
  const plan = {
    id: 'helix',
    key,
    rooms,
    district,
    bounds,
    x: (bounds.left + bounds.right) / 2,
    y: first.base,
    name: 'Deck ' + (deck + 1) + ' · ' + (district?.name || first.title),
    legend:
      '<b style="color:#ffda65">●</b> Objective · <b style="color:#7df7ff">●</b> Evacuation beacon. ' +
      (district
        ? 'Disconnect both relays to power the lift. Look for sealed caches in the side passages.'
        : 'Clear each chamber to open the next bridge. After the guardian falls, follow the east bridge or take the lift.'),
  };
  engineSheets.set(key, plan);
  return plan;
}
function engineLink(g, a, b, open) {
  g.save();
  g.translate(a.x, a.y);
  g.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  const length = Math.hypot(b.y - a.y, b.x - a.x);
  const edge = open ? '#55dce0' : '#925565';
  g.fillStyle = edge;
  g.fillRect(0, -135, length, 270);
  g.fillStyle = open ? '#24576c' : '#352d41';
  g.fillRect(0, -112, length, 224);
  g.strokeStyle = open ? '#9bfff3' : '#c27a80';
  g.lineWidth = 21;
  for (let x = 250; x < length - 250; x += 275) {
    g.beginPath();
    g.moveTo(x, -47);
    g.lineTo(x + (open ? 49 : 0), 0);
    g.lineTo(x, 47);
    g.stroke();
  }
  g.restore();
}
function engineRoom(g, c) {
  const locked = c.index > helix.step;
  const active = c.index === helix.step && !['lift', 'district', 'cleared'].includes(helix.mode);
  const trim = locked ? '#746477' : active ? c.color : '#6bdfce';
  g.save();
  g.translate(c.x, c.y);
  const circle = (r, w, color, fill) => {
    g.beginPath();
    if (r > 405) {
      for (const [x, y] of c.edge) g.lineTo((x * r) / c.r, (y * r) / c.r);
      g.closePath();
    } else g.arc(0, 0, r, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
  };
  circle(c.r, 20, trim, locked ? '#242435' : active ? '#29314b' : '#14374a');
  circle(c.r - 79, 19, trim + '88', trim + '0d');
  g.save();
  for (let i = 0; i < 24; i++) {
    g.rotate(Math.PI / 12);
    const len = i % 3 === 0 ? 109 : 55;
    g.fillStyle = trim;
    g.fillRect(-12, rail(c, Math.PI / 2 + ((i + 1) * Math.PI) / 12) - len, 24, len - 10);
  }
  g.restore();
  circle(220, 12, trim + '88', trim + '13');
  if (c.task === 'boss') {
    circle(405, 10, trim + '77');
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      g.fillStyle = trim + '55';
      g.fillRect(-13, 410, 26, c.r - 570);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.strokeStyle = trim + '70';
      g.strokeRect(-75, 293, 150, 150);
    }
  }
  g.restore();
}
function engineFloor(g, p) {
  const { rooms, district: d, bounds } = p;
  const w = bounds.right - bounds.left,
    h = bounds.bottom - bounds.top;
  g.save();
  g.lineWidth = 8;
  g.strokeStyle = '#3b697838';
  g.beginPath();
  for (let x = 0; x < w; x += 320) {
    g.moveTo(bounds.left + x, bounds.top);
    g.lineTo(bounds.left + x, bounds.bottom);
  }
  for (let y = 0; y < h; y += 320) {
    g.moveTo(bounds.left, bounds.top + y);
    g.lineTo(bounds.right, bounds.top + y);
  }
  g.stroke();
  g.restore();
  for (const c of rooms)
    for (const path of c.spans) for (let j = 1; j < path.length; j++) engineLink(g, path[j - 1], path[j], c.index < helix.step);
  if (d) {
    engineLink(g, rooms[2], d, true);
    g.save();
    g.translate(d.x, d.y);
    g.lineWidth = 24;
    g.strokeStyle = rooms[2].color;
    g.fillStyle = '#1e4051';
    g.fillRect(-2340, -2060, 4680, 4120);
    g.strokeRect(-2340, -2060, 4680, 4120);
    g.fillStyle = '#102130';
    g.strokeStyle = '#5e8595';
    g.lineWidth = 17;
    for (const [x, y, w, h] of d.blocks) {
      g.fillRect(x, y, w, h);
      g.strokeRect(x, y, w, h);
      g.fillStyle = '#456172';
      g.fillRect(x + 16, y + 10, w - 32, 38);
      g.fillStyle = '#102130';
    }
    g.restore();
  }
  for (const c of rooms) engineRoom(g, c);
}
function engineMarks({ g, p, X, Y, mark, names, extent }) {
  const { rooms, district: d } = p;
  for (const c of rooms) {
    const over = c.index < helix.step || (c.index === helix.step && ['lift', 'district', 'cleared'].includes(helix.mode));
    const text = (over ? '✓  ' : '') + (c.task === 'boss' && c.index > helix.step ? 'Guardian' : c.name);
    if (names && extent > 350)
      sign(
        g,
        X(c.x),
        Y(c.y - c.r) - 15,
        text,
        over ? '#9dffdf' : c.index === helix.step ? c.color : '#bdc3d6',
        extent > 710 ? 14 : 11,
      );
  }
  if (d) {
    // Do not bury the live objective dot beneath the relay or lift icon.
    const active = nextRelay();
    g.save();
    g.strokeStyle = '#ffda65';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(X(active.x), Y(active.y), names ? 14 : 9, 0, Math.PI * 2);
    g.stroke();
    g.restore();
    for (let i = 0; i < 2; i++) {
      const done = helix.locks & (1 << i);
      mark(d.sites[i], (done ? '✓ ' : '') + 'Relay ' + (i + 1), done ? 'moon' : 'sun', 'relay', 21);
    }
    const ready = helix.locks === 3;
    mark(d.sites[2], ready ? 'Lift' : 'Sealed lift', ready ? 'sun' : 'free', 'lift', -21);
    for (let i = 3; i <= 4; i++) {
      const opened = helix.caches & (1 << (i - 3));
      if (opened || gap(d.sites[i], player) < 640)
        mark(d.sites[i], opened ? 'Opened' : 'Sealed cache', opened ? 'moon' : 'sun', 'cache', 16);
    }
  } else if (helix.mode === 'lift' || helix.mode === 'cleared') {
    mark(elevator(), helix.mode === 'lift' ? 'Lift' : 'Skyreach', 'sun', 'lift', 19);
  }
}

// Each kind of place: floor() paints it in world units, marks() puts the signs on it, in pixels. on: the arguments of
// drawStatePlan(), with p, extent (its width in pixels) and mark(at, label, side, kind, dy): dy moves the name off the sign.
const KINDS = {
  helix: { floor: engineFloor, marks: engineMarks },
  // A hall of the Blood Court, with the stair at its end.
  hall: {
    floor(g, p) {
      g.fillStyle = '#522237';
      g.strokeStyle = '#e0a274';
      g.lineWidth = 11;
      g.fillRect(p.x - p.width, p.y - p.height, p.width * 2, p.height * 2);
      g.strokeRect(p.x - p.width, p.y - p.height, p.width * 2, p.height * 2);
      g.fillStyle = '#87253d';
      g.fillRect(p.x - 97, p.y - p.height, 194, p.height * 2);
      g.fillStyle = stairOpen(p) ? '#83ecd0' : '#be5d57';
      for (let i = 0; i < 8; i++) g.fillRect(p.x - 110, p.y - 514 - i * 19, 220, 12);
    },
    marks({ p, mark }) {
      mark(p.stairs, stairOpen(p) ? 'Ascend' : 'Sealed stair', 'free', 'court', -20);
      mark(p.exit, 'Blackwake', 'free', 'exit', 18);
    },
  },
  throneRoom: {
    floor(g, p) {
      g.fillStyle = '#6e1c33';
      g.strokeStyle = '#f3b582';
      g.lineWidth = 14;
      if (!bridgeOut()) {
        g.fillRect(p.x - 108, p.y + 420, 216, 537);
        g.beginPath();
        g.arc(p.x, p.y + 907, 161, 0, Math.PI * 2);
        g.fill();
      }
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    },
    marks({ p, mark }) {
      if (!bridgeOut()) mark(bridgeEnd, 'Blackwake', 'free', 'exit', 18);
      mark(throne, 'Throne', 'free', 'court', -18);
      if (!bridgeOut() && progress().bosses.includes('hemon')) {
        mark(mirror, 'Hemon’s Echo', 'free', 'battle', 18);
        for (const n of servants) mark(n, n.name, 'free', 'aid', 17);
      } else mark(p, 'Hemon', 'free', 'battle', 18);
    },
  },
  archive: {
    floor(g, p) {
      g.translate(p.x, p.y);
      g.beginPath();
      for (const [x, y] of p.outline) g.lineTo(x, y);
      g.closePath();
      g.fillStyle = '#40365b';
      g.fill();
      g.lineWidth = 14;
      g.strokeStyle = '#ead099';
      g.stroke();
      g.fillStyle = '#101422';
      for (const [x, y] of p.pillars) {
        g.beginPath();
        g.arc(x, y, 62, 0, 2 * Math.PI);
        g.fill();
        g.stroke();
      }
    },
    marks({ mark }) {
      mark(archiveExit, 'Salt Cathedral', 'free', 'exit', 20);
      mark(archiveHall, 'The Last Witness', 'free', 'battle', -19);
      for (const [i, at] of archiveSeals.entries())
        mark(at, (i ? 'Last Hour' : 'First Hour') + (archive.seals & (1 << i) ? ' ✓' : ''), 'free', 'lore', 18);
    },
  },
  deck: {
    floor(g, p) {
      g.beginPath();
      for (const [x, y] of railing(24)) g.lineTo(p.x + x, p.y + y);
      g.closePath();
      g.fillStyle = '#8a5333';
      g.fill();
      g.strokeStyle = '#ffcd67';
      g.lineWidth = 14;
      g.stroke();
    },
    marks({ p, mark }) {
      mark({ x: p.x + PLANK.x, y: p.y }, 'Sunfin', 'free', 'exit', 20);
      mark({ x: p.x + CHEST.x, y: p.y }, 'Strongbox', 'free', 'cache', -20);
    },
  },
  wayhouse: {
    floor(g, p) {
      g.beginPath();
      for (const b of p.floor) g.roundRect(b.x - b.rx, b.y - b.ry, b.rx * 2, b.ry * 2, b.r);
      g.strokeStyle = p.colour;
      g.lineWidth = 12;
      g.stroke();
      g.fillStyle = p.tower ? '#305366' : '#34554e';
      g.fill();
    },
    marks({ p, mark }) {
      const clear = excursion.stage === 'clear';
      mark(p.exit, p.exit.name, 'free', 'exit', 20);
      mark(p.arena, clear ? 'Return' : p.boss, 'free', clear ? 'exit' : 'battle', -22);
      for (const [i, d] of p.devices.entries()) mark(d, d.name + (excursion.lit & (1 << i) ? ' ✓' : ''), 'free', 'lore', 19);
    },
  },
  palace: {
    floor: floorPlan,
    marks({ g, p, X, Y, names, extent, mark }) {
      const { side } = p;
      if (names && extent > 430)
        for (const r of p.rooms) sign(g, X(r.x), Y(r.y) - 33, r.name, tint[side], extent < 620 ? 11 : 13);
      mark(p.throne, 'Audience', side, 'court', 18);
      mark(p.exit, 'Return to ' + FACTIONS[side].hold.name, 'free', 'exit', -21);
      for (const f of p.features) mark(f, f.name, 'free', 'lore', extent > 570 ? 19 : 0);
    },
  },
  front: {
    floor: frontPlan,
    marks(on) {
      const { p, extent, mark } = on,
        { owner } = disputeState[p.id];
      for (const side of ['sun', 'moon']) mark(p.exits[side], FACTIONS[side].short, side, 'exit', 21);
      for (const [i, o] of p.sites.entries()) {
        if (i >= 5) {
          if (bridgeOpen((i - 5) * 2)) mark(o, o.name, 'free', 'lore');
          continue;
        }
        const side = i ? (i % 2 ? 'sun' : 'moon') : owner || 'free';
        mark(o, o.name, side, i > 2 ? 'aid' : i === 0 ? 'battle' : 'site', i < 3 ? -21 : extent > 265 ? 21 : 0);
      }
      if (on.names) contest(on);
    },
  },
};
// Who holds a war front, and which of its bridges stand.
function contest({ g, p, X, Y, extent }) {
  const { owner, meter } = disputeState[p.id];
  for (const b of p.bridges) {
    if (b.index === 1) continue;
    const open = bridgeOpen(b.index);
    sign(g, X(b.x), Y(b.y) + (b.index === 0 ? -26 : 46), open ? 'Escort Seal' : 'Flooded', open ? '#ffdc96' : '#ffb295', 11);
  }
  // Match the west/east positions of the two landing parties. A positive meter belongs to the west.
  const x = X(p.x),
    y = Y(p.y - 2090),
    r = Math.min(106, extent * 0.31),
    side = meter > 0 ? 'sun' : meter < 0 ? 'moon' : 'free';
  stateMark(g, x - r - 13, y, 'sun', 'seal', 10);
  stateMark(g, x + r + 13, y, 'moon', 'seal', 10);
  g.fillStyle = '#3a4a55';
  g.fillRect(x - r, y - 2, r * 2, 4);
  g.fillStyle = tint[side];
  g.fillRect(x, y - 2, -meter * r, 4);
  g.fillStyle = tint.free;
  g.fillRect(x - 1, y - 4, 2, 8);
  const label = owner ? FACTIONS[owner].short + ' holds' : Math.round(Math.abs(meter) * 100) + '% · Contested';
  sign(g, x, y - 12, label, tint[side], 11);
}
function kindOf(p) {
  if (p.id === 'helix') return KINDS.helix;
  if (p.id === 'hemon') return p.stairs ? KINDS.hall : KINDS.throneRoom;
  if (p.id === 'archive') return KINDS.archive;
  if (p.id === 'corsair') return KINDS.deck;
  if (wayhouses[p.id]) return KINDS.wayhouse;
  return p.side ? KINDS.palace : p.banks && KINDS.front;
}
// Paints the floor of p (from statePlan()) and returns a function that puts the signs on it, to be called after the dots of
// the troops: signs(put). X, Y, scale, names, small and put: see paintMap() in minimap.js.
export function drawStatePlan(g, p, { X, Y, scale, names, small }) {
  const kind = kindOf(p),
    extent = (p.bounds.right - p.bounds.left) * scale,
    size = small ? 6 : extent < 420 ? 8 : 10;
  if (!kind) return () => {};
  g.save();
  g.translate(X(p.x), Y(p.y));
  g.scale(scale, scale);
  g.translate(-p.x, -p.y);
  kind.floor(g, p);
  g.restore();
  return (put) => {
    function mark(at, label, side, emblem, dy = 0) {
      const draw = (x, y) => {
        stateMark(g, x, y, side, emblem, size);
        if (names && dy) sign(g, x, y + dy, label, tint[side], extent < 440 ? 10 : 12);
      };
      put(at.x, at.y, label, draw, { landmark: at });
    }
    kind.marks({ g, p, X, Y, names, extent, mark });
  };
}
