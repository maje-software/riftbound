// Named open headpieces leave the wearer's expression visible. The ox mask has its own closed back.
import { path, disk, star, ink, ivory, white } from './enamel.js';
import { linear } from './gradients.js';
const sides = [-1, 1];
const bullion = () => linear(-12, -21, 10, -5, ivory, '#d98a2f', '#823431', '#ffce60', ivory);
function brow(g, gem) {
  path(g, 'M-17 -13Q0 -7 17 -13L15 -6Q0 -9 -15 -6Z', bullion(), 2.7);
  path(g, 'M-15 -12Q-3 -9 12 -11L0 -9L-12 -10Z', ivory);
  path(g, 'M0 -17L6 -11L0 -4L-6 -11Z', bullion(), 2);
  path(g, 'M0 -15L3 -11L0 -7L-3 -11Z', gem, 1.5);
  star(g, -1, -12, 2, white);
}
function diadem(g, antlers) {
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    const branching = 'M5 -10Q9 -16 8 -26L12 -22L12 -18Q18 -21 17 -29L21 -23L20 -18L25 -21Q23 -15 16 -14L13 -9Z';
    path(g, antlers ? branching : 'M0 -10L0 -27L8 -16L11 -23L13 -14L19 -20L15 -9Z', bullion(), 2.6);
    path(g, antlers ? 'M9 -14L10 -19L11 -16L18 -19L14 -15Z' : 'M1 -24L6 -16L2 -14ZM12 -14L17 -17L13 -12Z', ivory);
    disk(g, 9, -12, 2, ink);
    disk(g, 9, -12, 1.2, '#ffe99c');
    g.restore();
  }
  brow(g, antlers ? '#fd6423' : '#28eaa1');
}
function hood(g, hawk) {
  const cloth = linear(-15, -20, 14, -7, '#8dc858', '#206859', '#153244', '#3a7968');
  path(g, 'M-17 6L-17 -9Q-18 -20 0 -26Q18 -20 17 -9L17 6L13 2L12 -7L0 -12L-12 -7L-13 2Z', cloth, 3);
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    path(
      g,
      hawk ? 'M1 -15L19 -23L15 -16L22 -18L14 -10L5 -11Z' : 'M0 -11L7 -20L6 -16L15 -21L13 -13L18 -15L14 -8Z',
      bullion(),
      1.9,
    );
    path(g, 'M4 -13L14 -17L9 -13Z', ivory);
    g.restore();
  }
  if (hawk) path(g, 'M-6 -13L0 -19L6 -13L0 -5Z', bullion(), 2);
  else brow(g, '#b4ff58');
}
function fox(g) {
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    path(g, 'M3 -11Q7 -24 19 -27L16 -7Z', linear(8, -26, 9, -9, ink, '#c85927', '#ffb654'), 2.8);
    path(g, 'M7 -13L16 -22L13 -11Z', '#ffd9a1');
    g.restore();
  }
  brow(g, '#5cf7ed');
}
function ox(g, back) {
  const bone = linear(-12, -16, 8, 11, white, '#ffebbc', '#ac7553');
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    path(g, 'M8 -15Q19 -12 22 -25Q27 -12 13 -7Z', bone, 2.6);
    path(g, 'M9 -9L23 -8L20 -2L13 -1Z', '#754238', 2.2);
    g.restore();
  }
  path(g, 'M-15 -10Q0 -24 15 -10L14 6L9 14H-9L-14 6Z', bone, 3);
  path(g, 'M-15 -9L-6 -14L0 -10L-4 -5L-3 3L-11 6L-14 2Z M6 -13L14 -10L12 -5Z', '#483340');
  if (!back) muzzle(g);
}
function muzzle(g) {
  for (const side of sides) {
    disk(g, 8 * side, 0, 4, ink);
    disk(g, 8 * side, 0, 2.3, '#ffd36b');
    disk(g, 8 * side - 0.8, -1, 1.25, white);
  }
  path(g, 'M-11 6Q0 0 11 6L12 12Q0 20 -12 12Z', '#ec948b', 2.8);
  for (const side of sides) disk(g, 5 * side, 9, 1.85, ink);
}
const open = (paint, light, scale = 1.22) => ({ paint, x: 0, y: -12, angle: 0, scale, light });
export const headpieces = new Map([
  ['The Freeholder’s Crown', open((g) => diadem(g, false), '#428783')],
  ['Crown of Goldhorn', open((g) => diadem(g, true), '#ce5c23', 1.07)],
  ['Fox-Ear Circlet', open(fox, '#bd6638')],
  ['Thornweave Hood', open((g) => hood(g, false), '#3da853')],
  ['Hawk-Eye Hood', open((g) => hood(g, true), '#44a797')],
  [
    'Suspicious Cow Mask',
    {
      ...open((g) => ox(g, false), '#815153', 1.09),
      y: -4,
      visor: { x: 0, y: -4, paint: muzzle },
      rear: { x: 0, y: -4, paint: (g) => ox(g, true) },
    },
  ],
]);
