// Independently equipped cloaks. The same dyed fabrics identify the item on the hero and in the bag.
import { sourceDyes, inlay, equipmentLabel } from './treasureDyes.js';
import { houses, houseOf, insignia } from './insignia.js';
import { furnaceSeal } from './relicArt.js';
import { janusSeal } from './helixRelics.js';
const dye = {
  janus: ['#a1d9ff', '#354193', '#10122b', '#ffd875'],
  road: ['#9c7152', '#5d4243', '#281c2c', '#d2ad83'],
  storm: ['#4b91bd', '#244977', '#152340', '#c7e7fb'],
  leaf: ['#9bb95a', '#286655', '#122435', '#f9b965'],
  crimson: ['#ea4561', '#9a183a', '#251426', '#ffb68a'],
  tower: ['#8664b2', '#392b62', '#171124', '#f5c976'],
  halo: ['#fff1b5', '#bf8654', '#48263b', '#fff2ce'],
  wyrm: ['#f76634', '#8f1827', '#220f21', '#ffcb68'],
  hollow: ['#bc91ff', '#4a277e', '#100c2d', '#e6dcff'],
  wrap: ['#c0a887', '#716054', '#382d3a', '#d6c297'],
  trail: ['#b0c5a0', '#496557', '#152837', '#e0b673'],
  grove: ['#78edbb', '#2b7055', '#102539', '#f5d287'],
  tempest: ['#68fff8', '#214385', '#120e36', '#9ce7ff'],
  constellation: ['#a49cff', '#442e81', '#100825', '#fff0af'],
  star: ['#6fcbf5', '#3d5d9e', '#241644', '#ffeead'],
};
for (const [
  house,
  {
    colors: [base, shade, light, rim],
  },
] of Object.entries(houses))
  dye[house] = [light, base, shade, rim];
for (const swatch of sourceDyes.values()) if (swatch.cloth) dye[swatch.cloth] = swatch.thread;
const { abs, sin, min, max } = Math;
export function cloakMotif(it, name = equipmentLabel(it?.name || '')) {
  const house = houseOf(it);
  if (houses[house]) return house;
  const swatch = sourceDyes.get(name);
  if (swatch?.cloth) return swatch.cloth;
  if (name === 'Shroud of the Hollow') return 'hollow';
  if (name === 'Yesterday’s Wake') return 'janus';
  if (name === 'Travel Wrap') return 'wrap';
  if (name === 'Wayfarer’s Cape') return 'trail';
  if (name === 'Greenwood Cape') return 'grove';
  if (name === 'Tempest Cape') return 'tempest';
  if (name === 'Midnight Constellation') return 'constellation';
  if (/Wyrm|Drakescale/.test(name)) return 'wyrm';
  if (name.includes('Blackwake')) return 'tower';
  if (name.includes('Unburnt')) return 'halo';
  if (name.includes('Copperleaf')) return 'leaf';
  if (name.includes('Crimson')) return 'crimson';
  if (name.includes('Stormwatch')) return 'storm';
  if (name.includes('Starweave')) return 'star';
  return 'road';
}
export const cloakTint = (motif) => dye[motif][0];
const signs = [-1, 1];
// Let cloth spill behind the movement vector. While running due north the fold
// lines keep a fixed centre, with a wave travelling vertically down the weave.
export function cloakShape(v) {
  const { rig, t, turn, back, a } = v;
  const speed = min(1, a.walkBlend || 0);
  const lateral = abs(rig.dx) < 0.04 ? 0 : rig.dx;
  // Looking sideways with the mouse must not make a northbound cloak sway.
  const north = rig.northbound || (lateral === 0 && rig.dy < -0.9 && speed > 0.12);
  const bias = north ? 0 : turn * (1 - speed) + lateral * speed;
  const wind = max(0, rig.wind + rig.focus * 0.19);
  const wave = sin(t * 3.9) + speed * sin(rig.phase * 2 - 0.5);
  const weight = min(1, abs(bias) * 2);
  const drift = -bias * (6 + wind * 16) + weight * (wave * 1.8 + rig.trailing * 3);
  const coverage = v.wrap ?? (back ? 1 : 0);
  const hem = 13 + 2 * coverage - abs(bias) * wind * 8 + wave * 1.16 - rig.dy * speed * 3;
  const wid = 22 - 3 * coverage - abs(bias) * 2;
  return { weight, drift, hem, wid };
}
function badge(g, brush, motif, metal, t) {
  const { p, jewel } = brush;
  const shade = '#17132c';
  if (motif === 'janus') return janusSeal(g, t);
  if (motif === 'hollow') {
    p(metal, [-14, -6, -6, -2, 0, -6, 6, -2, 14, -6, 9, 2, 4, 5, 0, 13, -4, 5, -9, 2], shade, 1);
    p(shade, [-10, -2, 0, -4, 10, -2, 4, 3, 0, 8, -4, 3], null);
    jewel(0, 0, 4 + Math.sin(t * 3) * 0.5, '#de55ff');
    p(shade, [0, -3, 1.1, 0, 0, 3, -1.1, 0], null);
  } else if (motif === 'constellation') {
    p(metal, [-12, -7, -4, 0, 0, -5, 5, 4, 11, -7, 6, 7, 0, -2, -4, 3], null);
    for (const [x, y] of [
      [-12, -7],
      [-4, 1],
      [0, -4],
      [6, 6],
      [11, -7],
    ])
      jewel(x, y, 1.6 + 0.5 * sin(t * 2 + x), metal);
  } else if (motif === 'trail') {
    p(metal, [-9, 6, -2, -7, 2, 0, 5, -3, 10, 6, 4, 2, 2, 5, -2, -2], shade, 0.8);
  } else if (motif === 'wyrm') {
    // A gold dragon skull, forked horns, ember eyes and intermittent sparks.
    for (const s of signs) {
      g.save();
      g.scale(s, 1);
      p(metal, [1, -2, 4, -5, 9, -9, 7, -3, 5, -1, 9, 0, 5, 4, 2, 8, 0, 7, 1, 3], shade, 0.86);
      p(shade, [2, 1, 6, 0, 3, 4], null);
      p('#ff872b', [2.2, 1.6, 5, 0.6, 3.1, 2.8], null);
      g.restore();
    }
    jewel(0, -3, 2.22, '#ff682c');
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.6 + 0.167 * i) % 1;
      const x = (i & 1 ? 1 : -1) * (8 + 0.52 * i);
      brush.oval(x, 17 - 14 * u, 0.72, 0.4 + 2 * sin(Math.PI * u), i % 3 ? '#ff8f38' : '#ffe5a3');
    }
  } else if (motif === 'tower') {
    p(metal, [-8, -4, -3, 0, 0, -10, 3, 0, 8, -4, 6, 4, 0, 9, -6, 4], shade, 0.92);
    p(shade, [-4, 3, 0, -2, 4, 3, 0, 8], null);
    jewel(0, 3, 2.2, '#c7a6ff');
  } else if (motif === 'star') {
    p(metal, [0, -9, 2, -2, 8, 0, 2, 2, 0, 8, -2, 2, -8, 0, -2, -2], shade, 0.8);
    jewel(0, 0, 1.9, '#b4ffff');
  } else if (motif === 'leaf' || motif === 'grove') {
    p(metal, [0, 8, -6, 0, -5, -6, 0, -9, 6, -5, 6, 0], shade, 0.9);
    p('#336343', [-1, 3, 0, -8, 1, 2, 5, -2, 0, 6, -4, -1], null);
  } else if (motif === 'halo' || motif === 'crimson') {
    for (const s of signs) {
      g.save();
      g.scale(s, 1);
      p(metal, [1, 2, 4, -1, 10, -6, 8, 0, 5, 4, 2, 5], shade, 0.8);
      g.restore();
    }
    jewel(0, 0, 4, motif === 'crimson' ? '#fa1a48' : '#ffe68d');
  } else if (motif === 'storm' || motif === 'tempest') {
    p(metal, [-1, -8, 5, -8, 1, -1, 5, -1, -5, 9, -2, 2, -5, 2], shade, 0.9);
  }
}
// Reuse the same shape on both sides of the shoulder in a partial turn.
export function drape(v) {
  const it = v.a.look?.cloak;
  if (!it) return;
  const shape = cloakShape(v);
  shape.motif = cloakMotif(it, v.kit?.cloak?.label);
  return shape;
}
export function cloak(g, b, v, shape = drape(v)) {
  if (!shape) return;
  const { motif, weight, drift, wid, hem } = shape;
  const [lit, cloth, dark, metal] = dye[motif];
  const { p, ramp } = b;
  const { rig, t } = v;
  const stamp = v.kit?.cloak?.emblem;
  const rough = motif === 'road',
    royal = motif === 'hollow' || motif === 'constellation' || motif === 'wyrm' || motif === 'tower' || motif === 'halo';
  const end = hem + (royal ? 4 : rough ? -2 : 0);
  const split = rough ? 3.4 : 1.4;
  const lower = (s) => end + s * weight * (1.3 * sin(t * 5.8) - 3);
  const left = lower(-1),
    right = lower(1),
    lo = drift - wid,
    hi = drift + wid;
  g.save();
  g.translate(rig.x * weight, rig.y);
  g.rotate(rig.lean * weight * 0.58);
  g.scale(v.breadth, 1);
  const weave = ramp(-16, -16, 29, 38, lit, cloth, dark);
  p(weave, [
    -14,
    -17,
    0,
    -19,
    14,
    -17,
    16 + drift * 0.2,
    -8,
    hi,
    right - 2,
    hi - 6,
    right + 1,
    hi - 9,
    right - split,
    drift,
    end + 3,
    lo + 10,
    left - split,
    lo + 7,
    left + 2,
    lo,
    left - 2,
    -16 + drift * 0.2,
    -9,
  ]);
  for (const s of signs) {
    const edge = drift + s * wid,
      h = lower(s);
    p(dark, [s * 10, -14, edge, h - 2, edge - s * 5, h - 1, edge - s * 8, h - 6], null);
    p(lit, [s * 8, -12, edge - s * 9, h - 5, edge - s * 12, h - 2], null);
    p('#ffffff24', [s * 13, -14, edge - s * 5, h - 7, edge - s * 4, h - 4], null);
    p('#1f102b62', [s * 3, -9, drift + s * 2, end, drift + s * 6, end - 2], null);
    if (!rough) {
      p(
        metal,
        [
          s * 14,
          -14,
          edge,
          h - 3,
          edge - s * 6,
          h,
          edge - s * 9,
          h - 3,
          drift,
          end + 2,
          drift,
          end,
          edge - s * 9,
          h - 5,
          edge - s * 6,
          h - 2,
          edge - s * 2,
          h - 4,
        ],
        null,
      );
    }
  }
  if (rough) {
    p('#ad8963', [lo + 5, left - 8, lo + 11, left - 9, lo + 10, left - 3, lo + 6, left - 2], dark, 0.55);
    p('#ffdc99', [lo + 6, left - 8, lo + 8, left - 9, lo + 7, left - 7], null);
  }
  if (v.wrap > 0 || v.back) {
    p(ramp(-12, -16, 22, 8, lit, cloth, dark), [-15, -17, -3, -14, 15, -17, 11, -10, 0, -6, -12, -10], dark, 0.8);
    p(metal, [-12, -12, 0, -8, 12, -12, 10, -10, 0, -6, -10, -10], null);
    g.save();
    g.translate(drift * 0.5, -0.25 + (end - 13) * 0.32);
    g.transform(1, 0, drift / 38, 1, 0, 0);
    if (motif === 'halo') {
      for (const side of signs) {
        g.save();
        g.scale(side, 1);
        p('#702838', [0, 8, 4, -2, 15, -7, 11, -2, 14, -2, 8, 5, 10, 6, 0, 11], dark, 1.24);
        p(metal, [0, 8, 6, -1, 13, -5, 7, 1, 11, 0, 5, 5, 8, 5, 0, 10], null);
        g.restore();
      }
      b.jewel(0, 8, 3.2, '#ff6a28');
    }
    if (stamp) {
      // Lark's last lantern echoes in the gilt barbs sewn into the Kite's mantle.
      if (v.kit.cloak.label === 'Mantle of the Night Kite')
        for (const s of signs) {
          p(metal, [s * 5, 1, s * 13, -5, s * 10, 1, s * 13, 0, s * 8, 6, s * 4, 7], dark, 0.75);
          p('#fff6ce', [s * 7, 1, s * 12, -3, s * 9, 1], null);
        }
      inlay(g, stamp, lit, 0.66);
    } else if (v.kit?.cloak?.design) furnaceSeal(g, t);
    else if (houses[motif]) insignia(g, motif, t, 1.04);
    else badge(g, b, motif, metal, t);
    if (v.kit?.cloak?.socket) b.jewel(0, -8, 2.65, v.kit.cloak.gem);
    g.restore();
  }
  g.restore();
}
