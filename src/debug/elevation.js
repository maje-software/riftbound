// F8 in development. Draw after the world transform is restored so the gauge stays legible at any zoom.
import {spans} from '../world/spans.js';
import {ferries} from '../world/homelands.js';
import {progress} from '../player/progress.js';
import { packTargets, toggleTargets } from './practice.js';
import { channel, debugOn } from './console.js';
import { player, state } from '../core/state.js';
import { H, W, canvas, ctx as g, zoom, cam } from '../render/canvas.js';
import { activePanel } from '../ui/panels.js';
import { frontTab } from '../ui/frontierPanel.js';
import { talking } from '../ui/dialogue.js';
import { worldToScreen, supportHeight, supportAt } from '../core/projection.js';
import { landName } from '../world/landforms.js';
import {
  isTrial,
  terrainZ,
  ledgeAt,
  causeway,
  shore,
  surfaces,
  walls,
  solidEdges,
  surfaceZ,
  terrainState,
  MAX_SLOPE,
} from '../world/elevation.js';
import { terrainLab, NET } from '../core/session.js';
import { dungeonTeleport } from '../encounters/dungeon.js';
import { arena } from '../world/map.js';
import { startArena } from '../encounters/arena.js';
import { encounterActive } from '../encounters/rules.js';
import { mouths } from '../world/caves.js';
import { bridges } from '../world/rivers.js';
import { toast } from '../core/events.js';
import { collides } from '../world/collision.js';

// The lab uses ordinary gameplay and a separate save. Keep touring out of network sessions.
let stop = 0, excursion = 0;
function nextLookout(living=false) {
  packTargets();
  const stops = [
    [bridges[1].x, bridges[1].y, 'RIVER CROSSING'],
    [42900, 17010, 'PALE EXILE  ·  THE ICE FALLS'],
    [11610, 24270, 'CINDER SEA  ·  LAVA VIADUCT'],
    [50520, 19900, 'LUMINOUS MYCELIUM  ·  SPORE FALLS'],
    ...mouths.filter((m) => m.tint).map((m) => [m.x, m.y + 22, m.name.toUpperCase() + '  ·  E TO DESCEND']),
    [26520, 29650, 'SHADOW WASTES  ·  THE DARK SPAN'],
    [15630, 14900, 'DROWNED HOLLOW  ·  ROPE BRIDGE'],
    [62300, 26630, 'DEATHLESS MARCH  ·  EASTERN VIADUCT'],
    [7630, 7594, 'HOLLOWROOT VALE  ·  WALK EAST TO CLIMB'],
    [17892, 14628, 'THE CRYSTAL BOWL  ·  WALK EAST TO EAST TOR'],
    [56332, 22056, 'SUNKEN WELL  ·  CLIMB SOUTHEAST'],
    [13130, 29046, 'CALDERA  ·  CLIMB NORTHEAST'],
    [14180, 14126, 'FOREST RANGE'],
    [24420, 11472, 'THE GLOAMSPINE'],
    [1700, 10400, 'SALTWIND SHIPYARD  ·  E TO SAIL'],
    [82192, 12940, 'BELLHAVEN FORTRESS'],
    [82821, 11448, 'BELLHAVEN  ·  THE PALM CROSSING'],
    [96384, 9374, 'THE LAST HARBOUR  ·  THE VIOLET FALLS'],
    [81020, 13266, 'THE MERCY  ·  TAKE THE SKIFF'],
    [2969, 16944, 'HEARTHMERE  ·  BELLMARKET'],
    [14378, 22980, 'HIGHCROWN  ·  PARADE GROUND'],
    [35159, 10690, 'LUMENFALL  ·  ASTRAL COURT'],
    [arena.x, arena.y, 'BLACK DEATH ARENA  ·  E TO ENTER'],
    [39800, 13520, 'PALE EXILE  ·  WALK NORTH'],
    [66910, 39400, 'SKYBREAK  ·  WALK EAST'],
  ];
  const tour=[
    [spans[0].cx-spans[0].len-32,spans[0].cy,'SUNBELL · WALK EAST UP THE RAMP'],
    [spans[0].cx,spans[0].cy+135,'SUNBELL · WALK NORTH UNDERNEATH'],
    [15020,5700,'WING PREVIEW · HOLD SPACE TO FLY'],
    ...ferries.slice(2,3).map(f=>[f.x,f.y,'THE NARROWS · E TO SAIL']),
    [37301,1942,'THE GHOST FLEET'],
    [40606,561,'THE ICEBERGS'],
    [52236,934,'LANTERN JELLIES'],
    [2628,28258,'GLASSFIRE BEACH'],
    [62069,20050,'THE DROWNED ARMY'],
    [3440,16302,'DAWN MARKET'],
    ...spans.filter(s=>s.cave).map(s=>[s.cx,s.cy,'BENEATH '+s.name.toUpperCase()])
  ];
  if(living)progress().skyborne=true;
  const [x, y, name] = living?tour[excursion++%tour.length]:stops[stop++ % stops.length];
  for (let r = 0; r <= 320; r += 32) {
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8,
        u = x + r * Math.cos(angle),
        v = y + r * Math.sin(angle);
      if (collides(u, v, player.r)) continue;
      dungeonTeleport(u, v);
      state.moveTarget = null;
      player.fallT=player.edgeT=player.dash=0;
      toast(name + (living?'  ·  F10 NEXT':'  ·  F7 NEXT  ·  F8 SURVEY'));
      return;
    }
  }
  toast('NO CLEAR LANDING  ·  F7 NEXT');
}
function playing() {
  return (
    state.started &&
    !state.dead &&
    !state.won &&
    !state.shopOpen &&
    !state.talentsPaused &&
    !activePanel &&
    !frontTab &&
    !talking() &&
    document.getElementById('overlay').style.display === 'none'
  );
}

if (import.meta.env.DEV || import.meta.env.MODE === 'skybreak') {
  channel('elevation', 'F8 · terrain surfaces, contacts and the projected position of your feet', { temporary: true });
  const toggle = (e) => {
    if (
      (e.code !== 'F8' && !(['F6', 'F7', 'F9','F10'].includes(e.code) && terrainLab && NET.role === 'solo' && !player.alt)) ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      !playing() ||
      e.target?.matches?.('input,textarea,[contenteditable]')
    )
      return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.code === 'F6') toggleTargets();
    else if (e.code === 'F7') nextLookout();
    else if (e.code === 'F10') nextLookout(true);
    else if (e.code === 'F9') {
      if (encounterActive()) return toast('FINISH THE ACTIVE ENCOUNTER FIRST');
      packTargets();
      dungeonTeleport(arena.x, arena.y);
      state.moveTarget = null;
      startArena(4);
    } else void globalThis.debug.elevation;
  };
  window.addEventListener('keydown', toggle, true);
  if (import.meta.hot) import.meta.hot.dispose(() => window.removeEventListener('keydown', toggle, true));
}

const ink = '#0b1220',
  gold = '#ffda83',
  paper = '#fff6dc',
  aqua = '#64f4dc',
  coral = '#ff836c',
  blue = '#81bdff';
const fmt = (n) => n.toFixed(1);
function polygon(points, color, opacity, dashed = false) {
  g.beginPath();
  points.forEach(({ x, y }, i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (opacity) {
    g.globalAlpha = opacity;
    g.fillStyle = color;
    g.fill();
    g.globalAlpha = 1;
  }
  g.setLineDash(dashed ? [5, 4] : []);
  g.strokeStyle = color;
  g.lineWidth = dashed ? 1.25 : 1.8;
  g.stroke();
  g.setLineDash([]);
}

function tag(x, y, text, color) {
  g.font = 'bold 12px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(text).width + 12;
  g.fillStyle = '#06111bec';
  g.fillRect(x - w / 2, y - 10, w, 20);
  g.fillStyle = color;
  g.fillText(text, x, y);
}

const screen = (x, y, z = 0) => worldToScreen(x, y, z, cam, zoom);
const corners = ({ x, y, w, h }) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
const level = (s, z = 0) => corners(s).map(([x, y]) => screen(x, y, z));
function edge(a, b, color, width = 1) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.stroke();
}
function label(o, text, z, color) {
  const at = screen(o.x + o.w / 2, o.y + o.h / 2, z);
  if (at.x < 0 || at.x > innerWidth || at.y < 0 || at.y > innerHeight) return;
  const foot = screen(player.x, player.y, supportHeight(player));
  const clearY = foot.y - 65 * zoom - 18;
  const near = Math.abs(foot.x - at.x) < 110 && at.y > clearY && at.y < foot.y + 26;
  tag(at.x, near ? clearY : at.y, text, color);
}
function slopes() {
  const stride = zoom < 0.78 ? 160 : 100;
  const left = Math.floor(cam.x / stride) * stride,
    top = Math.floor(cam.y / stride) * stride;
  const right = cam.x + innerWidth / zoom + stride,
    bottom = cam.y + innerHeight / zoom + 200;
  // Project shared nodes at their physical height. Red segments cross a steep drop.
  for (let y = top; y < bottom; y += stride)
    for (let x = left; x < right; x += stride) {
      if (isTrial(x, y)) continue;
      const z = terrainZ(x, y),
        p = screen(x, y, z);
      for (const [u, v] of [
        [x + stride, y],
        [x, y + stride],
      ]) {
        const h = terrainZ(u, v);
        edge(p, screen(u, v, h), Math.abs(z - h) > stride * MAX_SLOPE ? coral : aqua + '6b', 1.1);
      }
      if (x % (stride * 4) === 0 && y % (stride * 3) === 0 && Math.hypot(x - player.x, y - player.y) > 135)
        tag(p.x, p.y, fmt(z), aqua);
    }
}
// Nothing of a box (a surface or a wall, up to its top) is in view.
const unseen = (b, top) => b.x + b.w < cam.x || b.x > cam.x + W || b.y + b.h < cam.y || b.y - top > cam.y + H;
let edgesOf = null; // surface id -> its solid edges
function wireframe() {
  if (!edgesOf) {
    edgesOf = new Map();
    for (const e of solidEdges) edgesOf.has(e.owner) ? edgesOf.get(e.owner).push(e) : edgesOf.set(e.owner, [e]);
  }
  polygon(
    shore.map(([x, y]) => screen(x, y)),
    aqua,
    0.04,
  );
  polygon(level(causeway), aqua, 0.07);
  label(causeway, 'CAUSEWAY  0', 0, aqua);
  for (const s of surfaces) {
    if (unseen(s, 400)) continue;
    const walk = s.slope <= MAX_SLOPE;
    const color = walk ? aqua : coral;
    const foot = level(s);
    const top = corners(s).map(([x, y]) => screen(x, y, surfaceZ(s, x, y)));
    polygon(foot, blue, 0.04, true);
    for (let i = 0; i < 4; i++) edge(foot[i], top[i], blue);
    polygon(top, color, player.surfaceId === s.id ? 0.18 : 0.08);
    // Only the solid portions are coral. Open intervals mark genuine connections to ramps or another surface.
    for (const { x1, y1, x2, y2 } of edgesOf.get(s.id) || []) {
      const z1 = surfaceZ(s, x1, y1),
        z2 = surfaceZ(s, x2, y2);
      edge(screen(x1, y1, z1), screen(x2, y2, z2), coral, 3);
    }
    const n = s.steps || 4;
    if (s.axis)
      for (let j = 1; j < n; j++) {
        const x = s.x + (s.w * j) / n,
          y = s.y + (s.h * j) / n;
        if (s.axis === 'N') {
          const z = surfaceZ(s, s.x, y);
          edge(screen(s.x, y, z), screen(s.x + s.w, y, z), color + 'bb');
        } else {
          const z = surfaceZ(s, x, s.y);
          edge(screen(x, s.y, z), screen(x, s.y + s.h, z), color + 'bb');
        }
      }
    label(s, s.id.toUpperCase() + '  ' + (s.axis ? '0–' : '') + s.z, surfaceZ(s, s.x + s.w / 2, s.y + s.h / 2), color);
  }
  for (const wall of walls) {
    if (unseen(wall, wall.z + wall.height + 400)) continue;
    const base = level(wall, wall.z);
    const top = level(wall, wall.z + wall.height);
    if (wall.z) polygon(level(wall), blue, 0, true);
    polygon(base, coral, 0.25, true);
    for (let i = 0; i < 4; i++) edge(base[i], top[i], coral);
    polygon(top, coral, 0.17);
    label(wall, 'WALL  ' + wall.z + '–' + (wall.z + wall.height), wall.z + wall.height, coral);
  }
}
function anchors(ground, foot) {
  const r = player.r * zoom;
  g.beginPath();
  g.moveTo(foot.x, foot.y);
  g.lineTo(ground.x, ground.y);
  g.lineWidth = 4;
  g.strokeStyle = ink;
  g.stroke();
  g.lineWidth = 1.8;
  g.strokeStyle = gold;
  g.stroke();
  g.beginPath();
  g.arc(ground.x, ground.y, r, 0, Math.PI * 2);
  g.strokeStyle = ink;
  g.lineWidth = 4;
  g.stroke();
  g.strokeStyle = blue;
  g.lineWidth = 2;
  g.stroke();
  // The blue circle is the actual XY collider. Its gold outline follows the current level across slopes and joins.
  const footprint = [];
  for (let i = 0; i < 48; i++) {
    const t = (2 * i * Math.PI) / 48;
    const x = player.x + player.r * Math.cos(t);
    const y = player.y + player.r * Math.sin(t);
    footprint.push(screen(x, y, supportAt(x, y, player)));
  }
  polygon(footprint, gold, 0.12, Math.abs(ground.y - foot.y) < 2);
  const { x, y } = foot;
  polygon(
    [
      { x, y: y - 6 },
      { x: x + 6, y },
      { x, y: y + 6 },
      { x: x - 6, y },
    ],
    gold,
    1,
  );
  if (Math.abs(ground.y - y) > 34) {
    tag(x + r + 36, y, 'FEET', gold);
    tag(ground.x + r + 36, ground.y, 'XY', blue);
  }
}

function gauge(id, elevation, ground, motion, transition, contact, supported, foot) {
  g.save();
  const scale = Math.min(1, innerWidth / 780, innerHeight / 595);
  g.translate(13, Math.min(179, innerHeight * 0.29));
  g.scale(scale, scale);
  const width = 286;
  const border = g.createLinearGradient(0, 0, width, 0);
  border.addColorStop(0, '#866d46');
  border.addColorStop(0.55, gold);
  border.addColorStop(1, '#866d46');
  g.fillStyle = '#081421f5';
  g.strokeStyle = border;
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(0, 0, width, 275, 7);
  g.fill();
  g.stroke();
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = gold;
  g.font = 'bold 15px Georgia, serif';
  g.fillText('Terrain survey', 13, 18);
  g.textAlign = 'right';
  g.font = 'bold 13px monospace';
  g.fillText('F8', width - 13, 18);
  g.fillStyle = '#847452';
  g.fillRect(11, 35, width - 22, 1);
  function row(y, name, value, color = paper) {
    g.font = '12px sans-serif';
    g.textAlign = 'left';
    g.fillStyle = '#bbcede';
    g.fillText(name, 13, y);
    g.font = 'bold 12px monospace';
    g.textAlign = 'right';
    g.fillStyle = color;
    g.fillText(value, width - 13, y, width - 90);
  }
  row(51, 'World XY', fmt(player.x) + '   ' + fmt(player.y), blue);
  row(72, 'World Z', fmt(elevation), gold);
  row(93, 'Screen XY', Math.round(foot.x) + '   ' + Math.round(foot.y), gold);
  row(114, 'Surface', id);
  row(135, 'Ground Z', fmt(ground), aqua);
  row(156, 'Transition', transition || '—');
  row(177, 'Motion', motion);
  row(198, 'Radius', fmt(player.r), blue);
  row(219, 'Collision', contact, contact === 'clear' ? aqua : coral);
  row(240, 'Walkable', supported ? 'YES' : 'NO', supported ? aqua : coral);
  g.font = 'bold 11px sans-serif';
  g.textAlign = 'left';
  for (const [x, color, name] of [
    [13, aqua, 'SURFACE'],
    [91, blue, 'BASE'],
    [151, coral, 'SOLID'],
    [215, gold, 'FEET'],
  ]) {
    g.fillStyle = color;
    g.fillRect(x, 258, 6, 6);
    g.fillText(name, x + 10, 261);
  }
  g.restore();
}

export function drawElevationDebug() {
  if (!(import.meta.env.DEV || import.meta.env.MODE === 'skybreak') || !debugOn.elevation || !playing()) return;
  g.save();
  try {
    const s = canvas.width / innerWidth; // one scale for both directions: setZoom() in render/canvas.js
    g.setTransform(s, 0, 0, s, 0, 0);
    g.globalAlpha = 1;
    g.lineJoin = 'round';
    if (!isTrial(player.x, player.y)) slopes();
    wireframe();
    const z = player.z ?? 0;
    const ground = supportHeight(player);
    const foot = screen(player.x, player.y, ground);
    anchors(screen(player.x, player.y), foot);
    const { motion, collision, transition, valid } = terrainState(player);
    const walkable = valid && !collides(player.x, player.y, player.r, player.surfaceId);
    const contact = !walkable && collision === 'clear' ? 'obstacle' : collision;
    const place = player.surfaceId || (ledgeAt(player.x, player.y) ? 'Rock crown' : landName(player.x, player.y));
    gauge(place, z, ground, player.dash > 0 ? 'dashing' : motion, transition, contact, walkable, foot);
  } finally {
    g.restore();
  }
}
