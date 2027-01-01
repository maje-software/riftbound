// Grounded sun and moon shadows, bounced light, region colours and local lamps. Painted beneath all combat markings.
import { descending } from '../world/descent.js';
import { canopyInfo, canopyModel, canopyWind } from './landscape.js';
import { ridgeShadow } from './ridgeArt.js';
import { paintCrown } from './pines.js';
import { graftAt, paintGraft } from './riftGrafts.js';
import { harbours } from '../world/harbours.js';
import { ctx as g, cam, W, H, renderQuality, zoom, stillCanvas } from './canvas.js';
import { hour, sunlight } from '../world/day.js';
import { slots, projectiles, state } from '../core/state.js';
import { hash2, terrainSmooth } from '../core/math.js';
import { frameEnemies } from './frameEnemies.js';
import { npcs } from '../world/map.js';
import { heightOf } from '../combat/altitude.js';
import { terrainZ } from '../world/elevation.js';
import { buildings, CITY } from '../world/city.js';
import { strongholds } from '../world/strongholds.js';
import { bounds } from '../world/wards.js';
import { campfire, cottages } from '../world/emberwatch.js';
import { camps } from '../world/homelands.js';
import { regionWeights, regions } from '../world/regions.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { waypoints } from '../world/waypoints.js';
import { depth } from '../world/umbrage.js';
import { frontSettings } from '../save/settings.js';

// The light of each region: a bounce colour, the night blue and the direction of the local key.
const LIGHT = {
  plains: [255, 220, 136, 19, 38, 90, 0.08],
  forest: [119, 185, 190, 12, 30, 64, -0.09],
  abyss: [243, 119, 174, 37, 16, 59, -0.06],
  shadow: [114, 75, 191, 27, 13, 56, -0.2],
  pale: [167, 215, 254, 21, 47, 110, 0.14],
  spore: [108, 224, 179, 26, 25, 68, 0.1],
  glass: [247, 182, 141, 38, 23, 77, -0.06],
  cinder: [255, 127, 56, 67, 18, 34, 0.05],
  march: [97, 176, 142, 12, 37, 49, -0.12],
  isle: [156, 223, 234, 19, 52, 87, 0],
  ashfall: [244, 116, 61, 52, 22, 40, 0.06],
  cairn: [160, 182, 208, 19, 40, 83, -0.09],
  glade: [198, 223, 113, 22, 43, 64, 0.14],
  claw: [253, 157, 83, 38, 24, 73, 0.2],
};
const palettes = regions.map((r) => LIGHT[r.id]);
const visible = (p, size) => p.x > cam.x - size && p.y > cam.y - size && p.x < cam.x + W + size && p.y < cam.y + H + size + 225;
// Whether any of a stronghold is near the view. Its buildings stand within its outline.
const near = ({ x, y, side }) => {
  const { x0, x1, y0, y1 } = bounds[side],
    pad = 700;
  return x + x1 > cam.x - pad && x + x0 < cam.x + W + pad && y + y1 > cam.y - pad && y + y0 < cam.y + H + pad;
};
const colours = new Float32Array(7);
let day = 1,
  amber = 0,
  night = 0,
  dawn = 0,
  basin = 0,
  dx = 0,
  dy = 0,
  low = false,
  bloom = 0,
  shadow = 0;
const treeFlames = [],
  places = [];
const lamps = [];
export function lightsForView(coast = false) {
  const x = cam.x + W * 0.5,
    y = cam.y + H * 0.5;
  low = renderQuality < 0.8 || zoom < 0.71;
  bloomsLeft = low ? 26 : 92;
  homesLeft = 96;
  lamps.length = 0;
  treeFlames.length = 0;
  places.length = 0;
  const h = hour();
  day = sunlight();
  dawn = terrainSmooth(4.1, 5.8, h) * (1 - terrainSmooth(6.1, 9.1, h));
  amber = Math.max(dawn * 0.8, terrainSmooth(15.5, 18, h) * (1 - terrainSmooth(18.5, 20.3, h)));
  night = (1 - day) * (frontSettings.cycle ? 1 : 0.46);
  bloom = 0.08 + night * 0.9;
  basin = coast ? 0 : 1 - terrainSmooth(0.8, 1.35, depth(x, y));
  colours.fill(0);
  if (coast) colours.set([190, 232, 228, 16, 41, 80, 0.11]);
  else {
    const weights = regionWeights(x, y);
    for (let j = 0; j < weights.length; j++)
      if (weights[j] > 0) {
        for (let c = 0; c < 7; c++) colours[c] += weights[j] * palettes[j][c];
      }
  }
  // Positive X is west on a morning shadow. The moon follows twelve hours behind the sun.
  const a = ((h - 12.55) * Math.PI) / 12;
  dx = -Math.sin(a) * (day * 0.97 - night * 0.54) + colours[6];
  dy = 0.26 + 0.14 * Math.abs(Math.sin(a));
  shadow = (0.1 + 0.142 * day) * (1 - basin * 0.32);
}
const masks = new Map();
function sprite(key, paint, w = 96, h = 112) {
  if (!masks.has(key)) {
    const a = stillCanvas(w, h);
    paint(a.getContext('2d'));
    masks.set(key, a);
  }
  return masks.get(key);
}
function mask(kind) {
  return sprite(kind, (c) => {
    c.fillStyle = '#110e25';
    c.translate(48, 0);
    const oval = (x, y, a, b, t = 0) => {
      c.beginPath();
      c.ellipse(x, y, a, b, t, 0, 6.29);
      c.fill();
    };
    const path = (points) => {
      c.beginPath();
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      c.closePath();
      c.fill();
    };
    if (kind === 'house') {
      path([-43, 0, 43, 0, 43, 59, 48, 62, 0, 105, -48, 62, -43, 59]);
      c.fillRect(18, 62, 10, 38);
    } else if (kind === 'peak') {
      path([-48, 0, -30, 37, -22, 34, -17, 61, -11, 62, 0, 107, 14, 81, 15, 52, 25, 59, 32, 28, 40, 21, 47, 0]);
    } else if (kind === 'body') {
      oval(2, 87, 23, 19);
      oval(1, 58, 35, 24);
      for (const q of [-1, 1]) {
        oval(q * 17, 26, 12, 28, q * 0.14);
        oval(q * 32, 52, 9, 20, q * 0.18);
      }
    }
  });
}
function canopyShadow(tree, y) {
  const { seed, variant, kind } = canopyInfo(tree);
  const graft = graftAt(tree, kind, seed);
  const id = canopyModel(tree, tree.crown ?? variant);
  const image = sprite(
    graft === undefined ? 'tree' + id + '_' + (Math.floor(seed * 31) % 5) : 'graft' + graft,
    (c) => {
      c.translate(64, 123.52);
      if (graft === undefined) paintCrown(c, id, seed, 128);
      else paintGraft(c, kind, graft, 128);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#100d23';
      c.fillRect(-64, -124, 128, 129);
      c.globalCompositeOperation = 'destination-out';
      c.globalAlpha = 0.77;
      for (let i = 0; i < 38; i++) {
        c.beginPath();
        c.ellipse((hash2(i, 9) - 0.5) * 69, -37 - hash2(i, 4) * 69, 1 + hash2(i, 2) * 2.6, 1.9, hash2(i, 7) * 3, 0, 6.29);
        c.fill();
      }
    },
    128,
    128,
  );
  const h = (132 + seed * 58) * tree.scale;
  const sway = canopyWind(tree.x, tree.y, state.time);
  g.save();
  g.globalAlpha = shadow * 1.14;
  g.transform((seed > 0.53 ? -h : h) / 128, 0, (-(dx + sway) * h) / 128, (-dy * h) / 128, tree.x, y);
  g.drawImage(image, -64, -123.52);
  g.restore();
  return sway;
}
function spotTexture(colour) {
  return sprite(
    colour,
    (c) => {
      const v = c.createRadialGradient(48, 48, 0, 48, 48, 47);
      v.addColorStop(0, colour);
      v.addColorStop(0.21, colour + 'b4');
      v.addColorStop(0.52, colour + '47');
      v.addColorStop(1, colour + '00');
      c.fillStyle = v;
      c.fillRect(0, 0, 96, 96);
    },
    96,
    96,
  );
}
let bloomsLeft = 0;
export function pool(x, y, rx, ry, c, opacity) {
  if (opacity < 0.012 || bloomsLeft <= 0 || x + rx < cam.x || x - rx > cam.x + W || y + ry < cam.y || y - ry > cam.y + H) return;
  bloomsLeft--;
  g.globalAlpha = Math.min(1, opacity);
  g.drawImage(spotTexture(c), x - rx, y - ry, rx * 2, ry * 2);
}
function cast(x, y, w, h, kind, amount = 1) {
  g.save();
  g.globalAlpha = shadow * amount;
  g.transform(w / 96, 0, (dx * h) / 112, (dy * h) / 112, x, y);
  g.drawImage(mask(kind), -48, 0);
  g.restore();
}
// Called after terrain projection, before the trees and architecture. Reuse the depth pass discovery and Z samples.
export function shadowPass(list) {
  g.save();
  for (const [, , site, , z] of list) {
    if (!site || !site.x) continue;
    const { x, y } = site,
      v = y - z;
    if (site.tree && site.hp > 0) {
      const t = site.tree,
        s = t.scale;
      if (site.burn) treeFlames.push({ x, y: v });
      if (low && s < 1) continue;
      const sway = canopyShadow(t, v);
      if (!low) {
        g.globalAlpha = 0.42;
        g.drawImage(spotTexture('#171332'), x - 62 * s, v - 23 * s, 124 * s, 46 * s);
        if (day > 0.55) {
          g.globalAlpha = 0.12 * day;
          g.drawImage(spotTexture('#ffe486'), x + (dx + sway) * 115 * s - 59 * s, v + (dy * 120 - 29) * s, 118 * s, 58 * s);
        }
      }
    } else if (site.kind === 'bivouac' || site.kind === 'furnace' || site.kind === 'astrolabe') {
      places.push({ x, y: v, site });
    } else if (site.feet) {
      g.save();
      g.globalAlpha = shadow;
      ridgeShadow(g, site, z, dx, dy);
      g.restore();
    } else if ((site.drawn || site.inner !== undefined) && site.r > 20) cast(x, v, site.r * 2.16, site.r * 2.7, 'peak', 1.24);
  }
  shadeHomes(cottages);
  shadeHomes(buildings);
  for (const s of strongholds) if (near(s)) shadeHomes(s.buildings);
  g.restore();
}
function shadeHomes(houses) {
  for (const b of houses) {
    if (!visible(b, b.w + b.h)) continue;
    const { x, y, w, h } = b,
      v = y - terrainZ(x, y);
    cast(x, v, w, h * 0.89, 'house', 0.85);
    g.globalAlpha = 0.33;
    g.drawImage(spotTexture('#151129'), x - w * 0.7, v - 26, w * 1.4, 52);
  }
}
// Lamp origins are recorded during drawing, after culling and before the night pass.
export function addLamp(x, y) {
  lamps.push({ x, y });
}
function hearth(x, y, s = 1) {
  const f = 1 + 0.026 * Math.sin(state.time * 9 + x) + 0.04 * Math.sin(state.time * 4 + y);
  pool(x, y, 220 * s * f, 114 * s * f, '#ff9a3a', 0.34 * bloom);
  pool(x, y - 11, 83 * s, 84 * s, '#ff9b32', 0.39 * bloom * f);
  pool(x, y - 13, 28 * s, 36 * s, '#ffcc65', 0.34 * bloom);
}
// The light of a building's two windows is one picture, and what they spill on the ground a second one: two draws for a
// building, where six pools were needed. The pools share one budget for the frame (bloomsLeft), and with a dozen
// buildings in view the later ones of a city stayed dark (all but four with the camera drawn back in flight). Buildings
// have an allowance of their own now, which no view of a city uses up.
const GLOW = 250, // sprite pixels for one building width
  glows = new Map();
function homeGlow(rune, spill) {
  const key = 'home' + (rune ? 1 : 0) + (spill ? 1 : 0);
  if (glows.has(key)) return glows.get(key);
  const sides = rune ? [-0.302, 0.174] : [-0.257, 0.257],
    rx = spill ? 0.36 : 0.26,
    ry = spill ? 0.13 : 0.21,
    left = sides[0] - rx,
    w = Math.ceil((sides[1] + rx - left) * GLOW),
    h = Math.ceil(ry * 2 * GLOW);
  const image = sprite(
    key,
    (c) => {
      c.globalCompositeOperation = 'lighter';
      const spot = (x, a, b, colour, alpha) => {
        c.globalAlpha = alpha;
        c.drawImage(spotTexture(colour), (x - left - a) * GLOW, (ry - b) * GLOW, a * 2 * GLOW, b * 2 * GLOW);
      };
      for (const x of sides) {
        if (spill) spot(x, rx, ry, '#ff9944', 1);
        else {
          spot(x, 0.26, 0.21, '#ffac46', 0.43);
          spot(x, 0.097, 0.13, '#ffe9ad', 0.52);
        }
      }
    },
    w,
    h,
  );
  const glow = { image, left, top: -ry, w: w / GLOW, h: h / GLOW };
  glows.set(key, glow);
  return glow;
}
let homesLeft = 0;
function lightHomes(group, cottage) {
  for (const b of group) {
    if (!visible(b, b.w + b.h)) continue;
    if (!cottage && (b.kind === 'stall' || b.kind === 'market' || b.kind === 'windmill')) continue;
    if (homesLeft-- <= 0) return;
    const x = b.x,
      y = b.y - terrainZ(b.x, b.y),
      w = b.w;
    const rune = cottage || b.kind === 'house' || b.kind === 'inn';
    const f = (0.91 + 0.05 * Math.sin(state.time * 3.5 + y)) * (0.25 + night * 0.75);
    const panes = homeGlow(rune, false);
    g.globalAlpha = Math.min(1, f);
    g.drawImage(panes.image, x + panes.left * w, y - b.h * (rune ? 0.26 : 0.2) + panes.top * w, panes.w * w, panes.h * w);
    if (night <= 0.1) continue;
    const spill = homeGlow(rune, true);
    g.globalAlpha = Math.min(1, night * 0.32 * f);
    g.drawImage(spill.image, x + 4 + spill.left * w, y + 7 + spill.top * w, spill.w * w, spill.h * w);
  }
}
function localSources(coast) {
  if (!coast) {
    if (visible(campfire, 255)) hearth(campfire.x, campfire.y - terrainZ(campfire.x, campfire.y));
    for (const c of camps) if (visible(c.fire, 230)) hearth(c.fire.x, c.fire.y - terrainZ(c.fire.x, c.fire.y), 0.86);
    for (const p of treeFlames) hearth(p.x, p.y - 35, 0.89);
    for (const { site, x, y } of places) {
      if (site.kind === 'bivouac') hearth(x + site.flip * site.scale * 48, y + 12 * site.scale, 0.76);
      else if (site.kind === 'furnace') hearth(x - 9 * site.flip * site.scale, y - 114 * site.scale, 0.78);
      else pool(x, y - 97 * site.scale, 118, 114, '#84d9ff', 0.21 * bloom);
    }
    for (const b of lamps) {
      const y = b.y - terrainZ(b.x, b.y);
      pool(b.x, y - 58, 96, 95, '#ffb14e', bloom * 0.36);
      pool(b.x, y, 107, 57, '#ffb36d', bloom * 0.3);
    }
    if (visible(CITY, 460)) pool(CITY.x, CITY.y - terrainZ(CITY.x, CITY.y), 139, 90, '#7bdbfa', night * 0.2);
    if (night > 0.04) {
      lightHomes(cottages, true);
      lightHomes(buildings, false);
      for (const s of strongholds) if (near(s)) lightHomes(s.buildings, false);
    }
  }
  for (const h of harbours)
    if (visible(h, h.rx + 600) && night > 0.05) {
      for (const p of h.plots)
        if (visible(p, 200)) {
          const py = p.y - terrainZ(p.x, p.y) - p.h * 0.3;
          pool(p.x, py, p.w * 0.54, p.h * 0.81, '#ffad52', 0.25 * night);
          pool(p.x, py, p.w * 0.12, p.h * 0.49, '#ffca60', 0.23 * night);
        }
    }
  for (const p of waypoints)
    if (visible(p, 130)) {
      const v = p.y - terrainZ(p.x, p.y);
      pool(p.x, v - 32, 81, 72, '#6eecff', 0.2 * bloom);
      pool(p.x, v, 120, 54, '#7afaff', 0.18 * bloom);
    }
  let count = 0;
  for (const p of projectiles) {
    if (count >= (low ? 6 : 16)) break;
    if (!visible(p, 120) || p.life <= 0 || p.kind === 'arrow') continue;
    pool(p.x, p.y - heightOf(p), 84, 56, p.fire ? '#ff8c34' : '#89caff', 0.18 * bloom);
    count++;
  }
}
function body(p, amount = 1) {
  if (p.hp <= 0 || descending(p) || p.jumpT || p.alt > 0.04 || p.fallT > 0 || !visible(p, 100)) return;
  const r = Math.max(10, Math.min(50, p.r || 16));
  cast(p.x, p.y - heightOf(p) + 9, r * 2, r * 3.4, 'body', amount);
}
export function lightLandscape(coast = false) {
  const red = worldBloodAmount();
  g.save();
  // Smoothly graded ambient tint, using multiply before the self-luminous pass. The terrain remains visible at midnight.
  const shade = (alpha, colour) => {
    if (alpha < 0.003) return;
    g.globalAlpha = alpha;
    g.fillStyle = colour;
    g.fillRect(cam.x - 32, cam.y - 32, W + 64, H + 64);
  };
  const rgb = (i) => 'rgb(' + Math.round(colours[i]) + ',' + Math.round(colours[i + 1]) + ',' + Math.round(colours[i + 2]) + ')';
  shade(0.054 * (1 - red) * day, rgb(0));
  shade(0.14 * amber * (1 - red), hour() < 11 ? '#ffae8e' : '#ff8e35');
  if (night > 0.004 || basin > 0.004) g.globalCompositeOperation = 'multiply';
  shade((0.13 * basin + 0.46 * night) * (1 - 0.6 * red), rgb(3));
  g.globalCompositeOperation = 'source-over';
  shade((0.12 * night + 0.09 * basin) * (1 - red), rgb(3));
  if (!low) {
    for (const en of frameEnemies()) if (en.hp > 0 && !en.hidden && Math.abs(en.x - cam.x - W / 2) < W / 2 + 100) body(en, 0.81);
    for (const p of npcs) body(p, 0.88);
  }
  for (const s of slots) body(s.avatar, 1.22);
  g.globalCompositeOperation = 'lighter';
  // Distant roofs and ridges recede into cold, shallow banks of high air.
  if (!low && !coast) {
    const shift = (cam.x * 0.11 + state.time * 2) % 519;
    for (let k = -1; k <= Math.ceil(W / 519) + 1; k++) {
      pool(
        cam.x + k * 519 - shift,
        cam.y - 70 + 55 * Math.sin((cam.y + k * 91) * 0.006),
        539,
        260,
        amber > 0.3 ? '#f9b567' : '#79aedb',
        0.036 + 0.037 * dawn,
      );
    }
  }
  localSources(coast);
  // Cool reflected light remains around feet even in the Shadow Wastes.
  if (night > 0.1 || basin > 0)
    for (const { avatar: a } of slots)
      if (!a.fallT && a.hp > 0 && visible(a, 220)) pool(a.x, a.y - heightOf(a), 220, 155, '#749eea', 0.16 * night + 0.11 * basin);
  g.restore();
}
