// A mountain until its painted sheet has arrived (render/ranges.js): one plain silhouette for every kind of rock.
import { ctx } from './canvas.js';
import { poly, still } from './battlePaint.js';
import { regionAt } from '../world/regions.js';

// Outline, body, shaded side, lit side, cap and the light on the cap.
const rocks = {
  pine: ['#192634', '#28384a', '#475261', '#b2a47b', '#5c8a55', '#a9c564'],
  ice: ['#17213e', '#293c62', '#425a80', '#a2c5dc', '#cde3f4', '#fcfef7'],
  fire: ['#291523', '#441e2d', '#6f3436', '#d98b56', '#ee5325', '#ffd468'],
  moon: ['#191934', '#312749', '#51406b', '#a483be', '#8256ae', '#e6bfff'],
  spore: ['#102231', '#1a3641', '#235858', '#739a76', '#249886', '#8effcb'],
  glass: ['#342035', '#593653', '#8b5269', '#e8ac80', '#fdc865', '#fff2b8'],
  gloam: ['#110f26', '#241c3d', '#392d57', '#765281', '#5e5290', '#bc89b7'],
};
const geology = {
  pale: 'ice',
  abyss: 'ice',
  cairn: 'moon',
  cinder: 'fire',
  ashfall: 'fire',
  shadow: 'moon',
  march: 'moon',
  spore: 'spore',
  glass: 'glass',
};
export const rockAt = (x, y) => geology[regionAt(x, y).id] || 'pine';
// prettier-ignore
function paint([ink, body, shade, lit, cap, bright]) {
  poly([[-111, 12], [-75, -62], [-29, -137], [0, -146], [21, -138], [76, -67], [112, 9], [39, 63], [-61, 49]], ink);
  poly([[-101, 9], [-61, -62], [0, -136], [61, -63], [98, 4], [37, 50], [-64, 41]], body);
  poly([[-96, 8], [-64, -62], [0, -136], [-19, -31], [-52, 34]], lit);
  poly([[0, -136], [65, -63], [83, 2], [22, -16]], shade);
  poly([[-52, -81], [-24, -133], [0, -141], [18, -134], [49, -91], [19, -97], [11, -65], [-7, -96]], cap);
  poly([[-52, -81], [-24, -133], [0, -141], [-6, -107], [-22, -111]], bright);
}
export function crag(kind, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 100, r / 100);
  still('crag ' + kind, 240, 220, 152, () => paint(rocks[kind]));
  ctx.restore();
}
