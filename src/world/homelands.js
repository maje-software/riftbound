// The homelands where the other races begin: a camp with huts, a fire and an elder in each, low-level packs around it,
import {channelX} from './sound.js';
import { strand } from './landforms.js';
// the ferry between Gullrest Isle and the mainland, the isles' own trees and plants, and placing a new hero at home.
// The districts and the isles' outlines: world/relief.js. Looks: render/homelands.js. Tasks: quests/book/homelands.js.
import { closeEnough } from '../combat/altitude.js';
import { hash2, segmentHitsCircle } from '../core/math.js';
import { player } from '../core/state.js';
import { RACE_DEFS } from '../player/origins.js';
import { progress } from '../player/progress.js';
import { freeSpot } from '../quests/journey.js';
import { personById } from '../quests/people.js';
import { nearChasm } from './chasms.js';
import { nearPath, rockFace } from './scarps.js';
import { landClear } from './city.js';
import { addWall, collides, forgetTrees } from './collision.js';
import { wildDecor } from './discoveries.js';
import { enemies, trees } from './map.js';
import { atSea, districtAt, districts, isles, onIsle } from './relief.js';
import { waypoints } from './waypoints.js';

export const camps = []; // { home, name, x, y, huts: [{ x, y, w, kind, seed }], fire: { x, y } }
export const isleProps = []; // { x, y, kind, scale, seed, biome }: the isles' own trees, bushes, rocks, shells
export const ferries = []; // { x, y, to, name, angle }: E at one sails to the other
const ELDERS = { glade: 'thessaly', cairn: 'brannoc', ashfall: 'veshka', isle: 'maren', claw: 'russet' };
const HUTS = { glade: 'leaf', cairn: 'stone', ashfall: 'tent', isle: 'stilt', claw: 'lodge' };
const FOES = { glade: 'mossStalker', cairn: 'moorStalker', ashfall: 'ashStalker', isle: 'duneProwler', claw: 'lynxProwler' };

function clearTrees(x, y, r) {
  const gone = new Set();
  for (let i = trees.length - 1; i >= 0; i--) if (Math.hypot(trees[i].x - x, trees[i].y - y) < r) gone.add(trees.splice(i, 1)[0]);
  forgetTrees(gone);
}
const own = (home) => (x, y) => districtAt(x, y)?.id === home && !atSea(x, y, 40);

function buildCamp(d) {
  const [x, y] = d.camp || [d.x, d.y],
    inside = own(d.id),
    camp = { home: d.id, name: d.name, x, y, huts: [], fire: freeSpot(x - 40, y - 30, 40) };
  clearTrees(x, y, 560);
  for (const o of wildDecor) if (Math.hypot(o.x - x, o.y - y) < 700) o.hidden = true;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (!e.boss && !e.rare && !e.side && Math.hypot(e.x - x, e.y - y) < 450) enemies.splice(i, 1);
  }
  addWall({ x: camp.fire.x - 6, y: camp.fire.y, x2: camp.fire.x + 6, y2: camp.fire.y, r: 22, vault: 34 });
  const narrow = d.id === 'claw';
  for (const [dx, dy, w] of [
    [-250, -150, 120],
    [230, -170, 128],
    [-240, 160, 112],
    [270, 150, 120],
    [0, -290, 104],
  ]) {
    const hx = x + dx * (narrow ? 0.55 : 1),
      hy = y + dy * (narrow ? 0.9 : 1);
    if (!inside(hx, hy) || !landClear(hx, hy - 30, w / 2 + 10, true) || collides(hx, hy - 20, w / 2)) continue;
    camp.huts.push({ x: hx, y: hy, w, kind: HUTS[d.id], seed: hash2(hx, hy) });
    addWall({ x: hx - w / 2 + 12, y: hy - 22, x2: hx + w / 2 - 12, y2: hy - 22, r: 22 });
  }
  camps.push(camp);
  const elder = personById(ELDERS[d.id]);
  if (elder) Object.assign(elder, freeSpot(x + 70, y - 60, 40));
  // Packs of weak beasts all around the camp, never in it: enough for the first task, and they come back.
  let n = 0;
  for (let k = 0; k < 400 && n < 10; k++) {
    const a = k * 2.399,
      r = 480 + (k % 9) * 70,
      ex = x + Math.cos(a) * r * (narrow ? 0.6 : 1.3),
      ey = y + Math.sin(a) * r * (narrow ? 1.6 : 0.9);
    if (!inside(ex, ey) || collides(ex, ey, 24)) continue;
    n++;
    enemies.push({
      x: ex,
      y: ey,
      homeX: ex,
      homeY: ey,
      hp: 37,
      max: 37,
      r: 14,
      speed: 74,
      kind: FOES[d.id],
      hit: 0,
      respawn: 0,
      respawnDelay: 27,
      ai: {
        state: 'idle',
        returnX: null,
        returnY: null,
        aggroRadius: 185,
        leashDistance: 340,
        combatSpeed: 1.32,
        returnSpeed: 1.55,
      },
    });
  }
}

// The isles grow their own plants: palms and broad trees on Gullrest, autumn oaks and toadstools on the Claw.
const GROWTH = {
  isle: [
    ['palm', 0.42],
    ['tree', 0.2],
    ['bush', 0.22],
    ['rock', 0.16],
  ],
  claw: [
    ['tree', 0.5],
    ['bush', 0.2],
    ['toadstool', 0.12],
    ['log', 0.18],
  ],
};
const KEEP_CLEAR = [
  [6600, 41700, 340], // the shells of 'isle2'
  [59100, 40300, 230], // the acorns of 'claw2'
];
function plant(o) {
  const camp = camps.find((c) => c.home === o.id),
    kinds = GROWTH[o.ground],
    spots = [];
  for (let k = 0; k < 3600 && spots.length < (o.id === 'isle' ? 380 : 280); k++) {
    const x = o.x0 + hash2(k, 401 + o.x0) * (o.x1 - o.x0),
      y = o.y0 + hash2(k, 409 + o.y0) * (o.y1 - o.y0),
      seed = hash2(k, 419);
    const beach = onIsle(x, y, 25) && !onIsle(x, y, 150);
    if (!onIsle(x, y, beach ? 25 : 150)) continue;
    if (camp && Math.hypot(x - camp.x, y - camp.y) < 360) continue;
    if (ferries.some((f) => Math.hypot(x - f.x, y - f.y) < 200)) continue;
    if (KEEP_CLEAR.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r)) continue;
    let kind;
    if (beach) kind = o.ground === 'isle' ? (seed < 0.5 ? 'shells' : 'driftwood') : 'rock';
    else {
      let roll = seed;
      kind = kinds.find(([, w]) => (roll -= w) < 0)?.[0] || kinds[0][0];
    }
    const tall = kind === 'palm' || kind === 'tree',
      margin = tall ? 113 : 42;
    if (o.ground === 'claw' && strand.some(([u,v], i) => i && segmentHitsCircle(...strand[i-1], u, v, x, y, margin))) continue;
    if (nearChasm(x, y, margin) || nearPath(x, y, margin) || rockFace(x, y, margin)) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < (tall && (s.kind === 'palm' || s.kind === 'tree') ? 130 : 70))) continue;
    if (collides(x, y, tall ? 20 : 10) || !landClear(x, y, tall ? 20 : 6)) continue;
    const p = { x, y, kind, seed, scale: 0.8 + hash2(k, 421) * 0.5, biome: o.ground };
    spots.push(p);
    if (tall) addWall({ x: x - 2, y, x2: x + 2, y2: y, r: 15 });
  }
  isleProps.push(...spots);
}

// The ferry: a jetty on Gullrest's north shore and one on the mainland across the bay.
function buildFerry() {
  const isle = isles.find((o) => o.id === 'isle'),
    camp = camps.find((c) => c.home === 'isle');
  if (!isle || !camp) return;
  let x = camp.x,
    y = camp.y;
  while (onIsle(x, y - 20, 40)) y -= 20;
  const here = freeSpot(x, y, 20);
  let my = y;
  while (atSea(x, my, 60) && my > y - 18000) my -= 20;
  const there = freeSpot(x, my - 60, 24);
  if (!landClear(there.x, there.y, 10)) Object.assign(there, freeSpot(there.x + 120, there.y - 80, 24));
  const a = { ...here, name: 'GULLREST ISLE', angle: -Math.PI / 2 },
    b = { ...there, name: 'THE MAINLAND', angle: Math.PI / 2 };
  a.to = b;
  b.to = a;
  ferries.push(a, b);
  // Meet the actual waterline on both sides of each gulf. Stay clear of fragile rock and the open narrows.
  for(const [latitude,westName,eastName] of [[20200,'RIME WHARF','LANTERN BEACH'],[30200,'PEARL STAIRS','THE MOTH QUAY']]){
    for(let n=0;n<34;n++){
      const y=latitude+Math.round(n/2)*(n%2?-30:30);
      const pair=[-1,1].map(side=>{
        let x=channelX(y);
        while(atSea(x,y,52)&&Math.abs(x-44300)<4900)x+=side*16;
        return {x,y,name:side<0?westName:eastName,angle:side<0?0:Math.PI};
      });
      if(pair.some(p=>collides(p.x,p.y,40)||nearChasm(p.x,p.y,150)||onIsle(p.x,p.y)))continue;
      pair[0].to=pair[1];pair[1].to=pair[0];ferries.push(...pair);break;
    }
  }
}

// Runs once at startup, called by main.js (after world/passes.js has shaped the coast).
export function setupHomelands() {
  // The isles keep nothing of the land the sea took: no trees, no decor, no creatures of the biome underneath.
  const gone = new Set();
  for (let i = trees.length - 1; i >= 0; i--) if (onIsle(trees[i].x, trees[i].y, -60)) gone.add(trees.splice(i, 1)[0]);
  forgetTrees(gone);
  for (const o of wildDecor) if (onIsle(o.x, o.y, -40)) o.hidden = true;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (!e.boss && !e.rare && !e.guardId && !e.cacheGuard && !e.side && onIsle(e.x, e.y, -80)) enemies.splice(i, 1);
  }
  for (const d of districts) if (d.home) buildCamp(d);
  // A new hero wakes at these fires: no chest guards or cache guards next to them (their chest just opens).
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if ((e.guardId || e.cacheGuard) && camps.some((c) => Math.hypot(e.x - c.x, e.y - c.y) < 700)) enemies.splice(i, 1);
  }
  buildFerry();
  for (const o of isles) plant(o);
}

// Retired origins keep their quest route and respawn camp. New humans still start in Emberwatch.
export function campaignHome() {
  return progress().homeDistrict === 'claw' ? 'claw' : RACE_DEFS[player.raceId]?.home || 'ember';
}
export function homeCamp(raceId) {
  const home = raceId == null ? campaignHome() : RACE_DEFS[raceId]?.home;
  return camps.find((c) => c.home === home) || null;
}
// A new hero wakes in their own homeland, with its waystone already attuned (death brings them back there).
export function startAtHomeland() {
  const c = homeCamp();
  if (!c) return;
  Object.assign(player, freeSpot(c.x + 60, c.y + 110, player.r || 14));
  player.tp = (player.tp || 0) + 1;
  if (waypoints.some((w) => w.id === c.home) && !progress().waypoints.includes(c.home)) progress().waypoints.push(c.home);
}
// What the screen says when a new hero wakes.
export function wakeLine(raceId) {
  const c = homeCamp(raceId),
    elder = c && personById(ELDERS[c.home]);
  return c
    ? `${c.name.toUpperCase()} · FIND ${elder.name.toUpperCase()} BY THE FIRE`
    : 'EMBERWATCH · MEET WARDEN HALE AT THE FIRE';
}
// The ferry within reach of the current player, if any.
export const ferryNear = () => ferries.find((f) => closeEnough(player, f, 90));
export function sail(f) {
  Object.assign(player, freeSpot(f.to.x, f.to.y, player.r || 14));
  player.tp = (player.tp || 0) + 1;
  player.flying = false;
}
