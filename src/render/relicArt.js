// Named equipment. The inventory, the landing sprite and the hero use the same cut and enamel work.
import { stillCanvas } from './canvas.js';
import { path, disk, star, ink, ivory, white, gold } from './enamel.js';
import { headpieces } from './headpieces.js';
import { greatHelms } from './greatHelms.js';
import { shelf } from './pictures.js';
import { linear } from './gradients.js';

const brass = () => linear(0, -13, 5, 9, '#9c4824', '#ffb53c', '#fff8ba', '#d97a29', '#71302b', '#ffda7b');
const iron = () => linear(0, -12, 5, 9, '#1c182a', '#646078', '#c0c8cb', '#514a5a', '#241e32', '#675b6a');
const cut = () => linear(22, -12, 48, 10, white, '#7790aa', '#fff6d6', '#b2dcea', '#50607e', white);

// The notch is missing metal. The bright cutting edge follows it around the inside of the hook.
function billhook(g) {
  path(g, 'M-5 -3L16 -4L28 -4L29 3L10 3L-3 5L-7 2Z', linear(0, -4, 0, 5, '#fbb661', '#9f4827', '#552033', '#321f27'), 3);
  path(g, 'M-6 -4L-1 -4L1 5L-5 6L-8 2Z', iron(), 2);
  path(g, 'M-6 -3L-2 -3L-1 0L-6 1Z', '#e5d4b3');
  for (let i = 1; i < 18; i += 4) {
    g.save();
    g.translate(i, -i * 0.04);
    path(g, 'M0 -3L3 -3L1 4L-2 4Z', '#66352a', 1.2);
    path(g, 'M0 -3H3L.5 -1L-1 3Z', '#db8652');
    g.restore();
  }
  path(
    g,
    'M19 -6L32 -9L33 -7L36 -10Q49 -14 54 -7Q60 0 49 10L50 5L47 2L43 1L35 2L33 0L32 3L21 4Z',
    linear(26, -10, 30, 5, '#edd5a6', '#96503a', '#4d3537', '#aa5c32', '#6a4c45'),
    3,
  );
  path(g, 'M20 -5L31 -8L32 -5L36 -9Q50 -13 54 -5Q47 -9 37 -6L33 -4L31 -5Z', '#ffd29a');
  path(g, 'M21 0L31 -.5L33 -3L36 -1L45 -3Q54 -4 55 -2Q56 3 49 10L50 5L47 2L43 1L35 2L33 0L32 3L21 4Z', cut());
  path(g, 'M21 3L32 1L32 3L21 4ZM35 1L44 0L35 2ZM50 9L54 0L54 4Z', ivory);
  path(g, 'M26 -5L31 -6L29 -4L33 -4L29 -2L27 -3ZM41 -7L49 -7L47 -5L44 -6L40 -4Z', '#da7636');
  path(g, 'M17 -6L22 -7L25 5L19 6Z', iron(), 2);
  disk(g, 21, -1, 1.8, ink);
  disk(g, 20.8, -1.4, 1.15, '#ffdda0');
}

// A long leather wrap leaves the rig's gripping point at (15,0) clear.
function haft(g, moon) {
  path(g, 'M-9 -3L38 -4L40 3L-7 3L-12 0Z', moon ? '#233361' : '#63272a', 3);
  path(g, 'M-9 -2L38 -4V-2L-6 0Z', moon ? '#86b5ec' : '#ec7842');
  for (let i = 0; i < 21; i += 4) {
    g.save();
    g.translate(i, 0);
    path(g, 'M0 -3L3 -3L6 3L2 3Z', moon ? '#423975' : '#914530', 1.4);
    path(g, 'M0 -3H3L4 -1L1 -2L3 3Z', moon ? '#af90e7' : '#eb9261');
    g.restore();
  }
  const metal = moon ? brass() : iron();
  path(g, 'M-1 -4L-2 4L-7 5L-13 0L-7 -5ZM19 -5L24 -6L27 5L19 4Z', metal, 2);
  path(g, 'M-11 0L-6 -2L-4 0L-6 2Z', moon ? '#53fff3' : '#ff923a', 1.5);
  path(g, 'M19 -4L23 -5L20 1ZM-11 0L-7 -4L-3 -3L-7 -2Z', ivory);
}
function breaker(g) {
  haft(g, false);
  // One massive bearded bit with a balancing pick on the poll. The vents follow its heat gradient.
  path(g, 'M29 0L27 -10L19 -16L34 -14L43 -7L46 2Z', iron(), 3);
  path(g, 'M20 -16L34 -14L42 -8L32 -11Z', cut());
  path(
    g,
    'M26 -2L39 -8L51 -8L47 -2L57 6L53 8L54 11Q39 24 13 18L19 16L15 13L25 10L30 5Z',
    linear(36, -8, 43, 17, '#dc8950', '#61516a', '#38223c', '#160f23', '#754052'),
    3,
  );
  path(g, 'M14 18L25 13Q45 13 51 1L57 6L53 8L54 11Q39 24 14 18Z', cut(), 1.4);
  path(g, 'M14 18Q38 20 53 10Q40 23 14 18ZM50 3L54 6L50 8Z', white);
  path(g, 'M23 12L33 5L36 6L43 0L42 5L49 0L45 7L39 10L41 6L32 12L33 9Z', '#ec321a', 2.4);
  path(g, 'M26 11L33 6L35 7L42 2L35 9L33 8ZM40 9L47 3L44 7Z', '#ffab25');
  path(g, 'M24 -6L36 -11L44 -5L38 4L29 6L23 2Z', linear(28, -11, 32, 7, '#fff3a2', '#cb652d', '#723331', '#ef9742'), 2);
  path(g, 'M26 -5L36 -9L41 -5L36 2L30 4L25 1Z', '#281827', 1);
  path(g, 'M28 0L30 -6L31 -3L36 -8L36 -4L39 -5L36 1L31 2Z', '#ff5016');
  path(g, 'M30 0L35 -5L34 -2L37 -3L34 1Z', '#ffdf5b');
  path(g, 'M43 -6L49 -7L45 -3Z', '#fff3b8');
  disk(g, 28, -10, 1.1, gold);
}

// The Last Watch is a broken astronomical clock. A crescent cradles its open escapement.
function watch(g) {
  haft(g, true);
  const bronze = brass();
  const midnight = linear(21, -21, 47, 19, '#6749bb', '#1d235c', '#0e1231', '#363c8b', '#7f78dc');
  const moon = linear(30, -22, 42, 24, white, '#55c4ee', '#235dbf', '#6a52d7', '#83f5ff', white);
  path(g, 'M18 -2L24 -9L32 -7L37 -14L47 -6L59 0L47 6L37 14L32 7L24 9L18 2Z', bronze, 2.7);
  path(g, 'M25 0L32 -7L42 -5L56 0L42 5L32 7Z', midnight, 1.3);
  path(g, 'M39 0L46 -1.5L54 0L46 1.5Z', '#55ffef');
  for (const side of [-1, 1]) {
    g.save();
    g.scale(1, side);
    path(g, 'M19 4Q28 13 37 9L46 3L53 6Q47 17 32 21L24 20L28 17L23 16L26 14Z', midnight, 3);
    path(g, 'M23 21Q36 16 47 8L51 4L56 7Q41 26 23 21Z', moon, 1.8);
    path(g, 'M23 21Q36 22 56 7Q39 26 23 21Z', white);
    path(g, 'M23 20L24 17L23 15L29 15Q41 12 48 5L47 9Q34 18 23 20Z', '#82faff');
    path(g, 'M20 10L21 10L25 6L31 8L28 12L34 12L19 17L22 13Z', bronze, 1.6);
    path(g, 'M18 15L23 11L27 10L25 13Z', '#fff0ad');
    path(g, 'M45 4L51 1L49 6L40 10Z', bronze, 1.4);
    star(g, 35, 13, 2.2, white);
    g.restore();
  }
  disk(g, 35, 0, 11, ink);
  disk(g, 35, 0, 9.7, bronze);
  disk(g, 35, 0, 7.9, '#141737');
  disk(g, 35, 0, 6.5, linear(30, -7, 38, 6, '#3357bc', '#161137', '#1870ad'));
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    disk(g, 35 + Math.cos(a) * 7.3, Math.sin(a) * 7.3, i % 3 ? 0.45 : 0.92, ivory);
  }
  path(g, 'M24 0L30 -2L35 -12L38 -3L47 0L38 3L35 12L32 3Z', bronze, 1.1);
  path(g, 'M26 0H35V-10L37 -2L45 0H35V10L33 2Z', ivory);
  disk(g, 35, 0, 4.3, ink);
  disk(g, 35, 0, 3.4, '#0fafbd');
  disk(g, 34.6, -0.6, 2.6, '#50fff6');
  star(g, 34.5, -0.8, 2.9, white);
}

// The spiral is a single horn on each shoulder. The trailing tufts hide the joint on a stride.
function ram(g) {
  const fur = linear(1, -8, 7, 10, '#fff1b6', '#d48943', '#7a3523', '#431b26');
  path(g, 'M-8 2Q-9 -8 2 -10L10 -7L17 -1L14 0L18 7L14 6L14 12L7 8L6 12L0 8L-3 11L-4 6L-8 7Z', fur, 2.5);
  path(g, 'M-6 -2L-4 6L-2 3L2 8L1 4L6 8L5 3L10 6L13 10L12 5L16 6L11 1L4 -3Z', '#c67236');
  path(g, 'M-8 1L-6 -6L-2 -10L8 -8L14 -2L10 3L3 6L-4 4Z', linear(-3, -10, 3, 6, '#f59744', '#923c20', '#321b29'), 1.9);
  path(g, 'M-7 0L-3 3L4 4L9 1L6 5L1 6L-5 4Z', '#f7b15e');
  for (const x of [-3, 2]) disk(g, x, 2, 1, ivory);
  path(
    g,
    'M-4 -5C-5 -16 15 -17 16 -6C17 1 9 6 5 0C2 -5 8 -9 10 -5L7 -4Q7 -1 10 -2C15 -6 7 -12 3 -6L0 -2Z',
    linear(1, -13, 7, 3, '#b56637', '#ffe6a5', '#fdefc7', '#a77348', '#ffe7b0'),
    2.5,
  );
  path(g, 'M-3 -8Q3 -16 11 -11Q3 -12 0 -6ZM14 -7Q16 -4 13 -2Z', ivory);
  path(g, 'M0 -11L2 -6L3 -8ZM5 -13L6 -9L7 -9ZM11 -11L10 -8L12 -10ZM15 -4L13 -5L15 -3ZM9 1L10 -1L11 1Z', '#845133');
}

function crown(g) {
  const metal = linear(-6, -24, 3, -5, '#ccacff', '#693499', '#241132', '#9147c4', '#271835');
  const edge = linear(-14, -15, 16, -13, '#edbe78', '#ffeda9', '#d37437', '#fff4b0', '#a64f2f');
  path(g, 'M-16 -5Q-20 -21 0 -20Q20 -21 16 -5L0 -11Z', '#160e27', 2);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    path(g, 'M0 -16L7 -19L13 -28L12 -17L16 -14L22 -22L19 -9L16 -5L16 6L10 1L12 -6L1 -10Z', metal, 2.5);
    path(g, 'M7 -17L13 -28L9 -16L15 -11L21 -20L17 -10L13 -8L11 -4L12 -9Z', '#cba1ff');
    path(g, 'M1 -9L8 -14L16 -10L20 -14L17 -6L15 4L13 -6L9 -8L6 -7Z', edge, 1.5);
    path(g, 'M8 -11Q12 -14 16 -9Q12 -6 8 -11Z', '#70ffe1', 1.6);
    path(g, 'M11 -12L13 -11L12 -9Z', ink);
    path(g, 'M14 -2L16 -5L15 4Z', '#fff6a0');
    g.restore();
  }
  path(g, 'M0 -32L6 -19L5 -15L10 -12L0 -4L-10 -12L-5 -16L-6 -19Z', edge, 2.2);
  path(g, 'M0 -29L4 -19L0 -13L-4 -19Z', metal, 1.7);
  path(g, 'M0 -28V-15L-3 -19Z', '#e584ff');
  path(g, 'M-9 -12Q0 -23 9 -12Q0 -2 -9 -12Z', ink);
}

// A skull with an exposed heart. Its socket and horns are also stitched into the moving mantle.
function skull(g) {
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    path(g, 'M0 -5L5 -7L12 -13L10 -5L7 -2L13 -4L8 2L6 3L4 9L0 5Z', brass(), 2.1);
    path(g, 'M4 -4L11 -11L8 -5L4 -2ZM2 3L6 1L4 6Z', ivory);
    path(g, 'M2 1L10 -3L5 3L2 3Z', '#3a1320');
    path(g, 'M3 1L8 -1L5 2Z', '#ff6329');
    g.restore();
  }
  path(g, 'M0 -10L5 -4L0 3L-5 -4Z', ink);
  path(g, 'M0 2L3 5L0 11L-3 5Z', gold, 1.3);
}
function mantle(g) {
  path(
    g,
    'M-11 -17Q0 -12 11 -17L16 -10L20 18L10 13L8 18L0 22L-8 18L-10 13L-20 18L-16 -10Z',
    linear(-16, 0, 17, 0, '#fb5c29', '#500e25', '#ad1420', '#330f23', '#ef4122'),
    2.6,
  );
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    path(
      g,
      'M0 -15L7 -18L15 -22L14 -16L21 -10L17 -11L21 0L9 -6L12 -2L0 -6Z',
      linear(5, -21, 18, -4, '#ec8443', '#7e2d36', '#180f24', '#57132b'),
      2,
    );
    path(g, 'M3 -13L13 -20L10 -14L16 -13L12 -11L18 -6L9 -9Z', '#ed6530');
    path(g, 'M7 1L13 6L16 -3L21 17L13 12L10 13L0 21L0 18L11 9L15 11L13 8L10 9Z', '#ff9528', 1.2);
    path(g, 'M11 7L14 8L13 5L16 0L19 14L16 10L12 10L0 20L9 11Z', '#ffde62');
    g.restore();
  }
  path(g, 'M-5 8L0 11L5 8L0 16Z', '#ff4c18');
  skull(g);
}
function pulse(g, t) {
  const beat = Math.max(0, Math.sin(t * 3.4)) ** 8;
  disk(g, 0, -4, 3.5, '#d31b05');
  path(g, 'M0 -8L3 -4L0 1L-3 -4Z', '#ff9d19');
  star(g, 0, -4, 2.5 + beat * 3, ivory);
}
function blink(g, t) {
  const h = 1 - 0.96 * Math.max(0, Math.cos(t * 1.73 + 0.7)) ** 96;
  g.save();
  g.translate(0, -12.5);
  g.scale(1, h);
  path(g, 'M-7 0Q0 -8 7 0Q0 8 -7 0Z', '#55fff3');
  path(g, 'M-7 0Q0 -8 7 0Q1 -3 -7 0Z', white);
  g.translate(Math.sin(t * 1.7) * 1.4, 0);
  path(g, 'M0 -4Q4 -1 0 4Q-4 -1 0 -4Z', '#180625');
  disk(g, 1, -1.6, 0.9, white);
  g.restore();
}
function dial(g, t, flash) {
  g.save();
  g.translate(35, 0);
  g.rotate(t * 0.85);
  for (let i = 0; i < 2; i++) {
    g.rotate(Math.PI);
    path(g, 'M-10 0Q-8 -7 0 -10Q-7 -6 -10 0Z', '#82fcff');
    star(g, 0, -10, 2.7 + flash * 2, white);
  }
  g.restore();
  star(g, 35, 0, 3 + Math.sin(t * 4) + flash * 6, white, -0.32);
  for (const side of [-1, 1]) {
    const f = (t * 0.5 + (side === 1 ? 0.5 : 0)) % 1;
    star(g, 24 + 24 * f, side * (22 - 10 * f * f), 3.6 * Math.sin(f * Math.PI), white, 0.36);
  }
}

// Firekeeper’s Blade. A spine of broken obsidian contains a white-hot edge.
function cinder(g) {
  path(g, 'M-4 -3L19 -3V3H-4L-8 0Z', '#632434', 3);
  for (let i = -1; i < 16; i += 5) {
    g.save();
    g.translate(i, 0);
    path(g, 'M-1 3L1 -3H4L2 3Z', '#f5b75c', 1.5);
    path(g, 'M0 0L1 -3H4L3 -1Z', ivory);
    g.restore();
  }
  path(g, 'M-9 0L-5 -4L0 -3L-1 3L-6 4Z', brass(), 2.2);
  path(g, 'M-8 0L-5 -2L-2 -1L-5 2Z', '#f73512', 1.1);
  path(
    g,
    'M20 -4L30 -7L28 -4L39 -10L38 -6L48 -9L46 -5L63 -7L54 2L41 5L43 3L29 6L21 5Z',
    linear(31, -7, 33, 5, '#53162b', '#ff3c12', '#ff8c0c', '#fff092'),
    3,
  );
  path(g, 'M20 -3L33 -8L30 -4L39 -8L34 -1L29 -2L24 1ZM39 -6L48 -9L44 -5L46 -6L39 -2Z', '#48182b');
  path(
    g,
    'M21 3L33 0L32 2L41 0L37 -1L49 -2L46 -3L62 -7L53 1L41 5L43 3L29 6Z',
    linear(26, 3, 54, -2, ivory, '#ffbd1e', '#fff07a', white),
  );
  path(g, 'M26 6L41 2L39 4L54 0L63 -7L54 2L41 5L43 3L29 6Z', white);
  path(g, 'M26 0L37 -5L35 -2L46 -3L32 1L33 -1Z', '#ff4b0d');
  path(g, 'M15 -14L25 -8L24 -4L32 -4L26 0L30 5L24 4L24 9L15 14L18 5L14 0L18 -5Z', brass(), 3);
  path(g, 'M16 -13L22 -7L19 -6ZM17 12L21 6L23 8Z', ivory);
  path(g, 'M14 0L22 -7L28 0L22 7Z', ink);
  path(g, 'M17 0L22 -5L26 0L22 4Z', '#ee341a');
  path(g, 'M17 0L22 -5L21 0L22 4Z', '#ff8e19');
  disk(g, 22, -0.5, 1.75, ivory);
}
function flame(g, t, flash) {
  for (let i = 0; i < 4; i++) {
    const f = (t * 1.48 + i * 0.61) % 1,
      h = Math.sin(Math.PI * f);
    if (h <= 0) continue;
    g.save();
    g.translate(28 + i * 6.6 + 3 * f, -2 - i * 0.72);
    g.transform(1, 0, Math.sin(t * 8 + i * 3) * 0.24, 1, 0, 0);
    g.scale(1, h * (0.68 + 0.36 * (i % 2) + flash * 0.66));
    path(g, 'M-4 1Q0 -2 -2 -6L0 -5Q2 -7 -1 -12Q5 -8 3 -5L6 -7Q6 -3 1 0Z', '#ff4516');
    path(g, 'M-2 1Q2 -2 1 -7Q5 -4 3 -2L5 -3L1 1Z', '#ffb216');
    path(g, 'M0 1L2 -3L2 0Z', '#fff58c');
    g.restore();
    star(g, 29 + i * 7 - 5 * f, -5 - 14 * f, h * 1.6, '#ffb42c', 0.4);
  }
}

// Two ice chisels, each rooted on a gold tenon either side of the head.
function glacier(g) {
  haft(g, true);
  const blue = linear(23, -18, 50, -6, '#2a457f', '#52cce9', '#2163b1', '#2c285e');
  const edge = linear(22, -15, 51, -18, white, '#a1fffe', '#4ee5ff', white);
  for (const s of [-1, 1]) {
    g.save();
    g.translate(36, 0);
    g.scale(s, s);
    g.translate(-36, 0);
    path(g, 'M32 -4L31 -13L43 -14L39 -3Z', brass(), 3);
    path(g, 'M21 -10L25 -19L34 -23L38 -22L41 -24L46 -22L55 -8L45 -12L40 -8L31 -9Z', blue, 3.2);
    path(g, 'M21 -10L25 -19L34 -23L38 -22L41 -24L46 -22L55 -8L43 -17L37 -19L31 -17Z', edge);
    path(g, 'M21 -10L30 -16L37 -19L32 -10Z', '#3585c2');
    path(g, 'M32 -10L37 -19L43 -17L45 -12Z', '#2c549c');
    path(g, 'M37 -19L45 -18L55 -8L44 -13Z', '#7ee6ff');
    path(g, 'M23 -13L26 -18L34 -22L29 -18ZM39 -21L42 -23L46 -21L52 -13L45 -19Z', white);
    path(g, 'M29 -16L33 -18L33 -14L30 -10L31 -15Z', '#b7f7ff');
    path(g, 'M27 -12L33 -9L32 -5L26 -3Z', gold, 2);
    g.restore();
  }
  path(g, 'M29 -8L50 0L29 8L32 0Z', cut(), 2.8);
  path(g, 'M29 0L36 -10L43 0L36 10Z', '#192048', 2);
  path(g, 'M31 0L36 -7L41 0L36 7Z', '#34c7fa');
  path(g, 'M36 -7L41 0L36 7L37 0Z', white);
  path(g, 'M33 0L36 -4L39 0L36 4Z', '#182756');
  path(g, 'M34 0L36 -2L38 0L36 2Z', '#b9ffff');
}
function frost(g, t, flash) {
  for (const s of [-1, 1]) {
    g.save();
    g.translate(36, 0);
    g.scale(s, s);
    const f = (t * 0.67 + (s === 1 ? 0.5 : 0)) % 1;
    for (let i = 0; i < 3; i++) {
      const a = (f + i / 3) % 1;
      star(g, -10 + 10 * i + Math.sin(a * 6), -18 - 13 * a, Math.sin(a * Math.PI) * (2.3 + flash * 1.5), '#93faff', a * 0.8);
    }
    // Split a sliver from each edge. They drift on opposite beats.
    const size = Math.sin(f * Math.PI) * (1 + 0.5 * flash);
    g.save();
    g.translate(-12 + 6 * f, -17 - 13 * f);
    g.rotate(-0.64 + 1.46 * f);
    g.scale(size, size);
    path(g, 'M0 -4L2 1L0 4L-2 0Z', '#77ffff', 1.25, '#172849');
    path(g, 'M0 -4L2 1L0 4Z', '#4088f7');
    path(g, 'M0 -4L0 1L-2 0Z', white);
    g.restore();
    star(g, 5, -21, Math.max(0, Math.sin(f * 6.28)) ** 4 * 4 + flash * 2, white, 0.4);
    g.restore();
  }
}

// One eye on each of the Widow's pauldrons. A paired view is used for the pack and field.
function watcher(g) {
  const violet = linear(-3, -16, 12, 8, '#b274e8', '#462769', '#140e28', '#722795', '#261237');
  path(g, 'M-6 3L-7 -13L-1 -9L3 -20L9 -10L19 -16L16 -5L19 3L13 11L6 9L2 11Z', violet, 3);
  path(g, 'M-5 -10L2 -6L3 -18L9 -8L17 -14L12 -3Z', '#9954e0');
  path(g, 'M3 -18L8 -8L4 -9ZM17 -14L14 -7L11 -8Z', '#f7dbff');
  path(g, 'M-6 4L4 1L16 3L12 10L5 6L3 10Z', '#49306d', 1.8);
  path(g, 'M-7 -4Q5 -13 17 -2L18 6L11 4L4 8L-6 4Z', linear(-6, -4, 14, 7, ivory, '#dd8434', '#ffdc78', ivory, '#aa502b'), 2.4);
  path(g, 'M-5 -3Q6 -10 16 0L12 1L4 6L-4 3Z', '#21102e');
  path(g, 'M-6 -4Q3 -12 13 -5Q4 -9 -6 -2Z', ivory);
}
function gaze(g, t, flash, side) {
  const h = 1 - 0.98 * Math.max(0, Math.cos(t * 2.15 + 0.36 + side * 0.19)) ** 90;
  g.save();
  g.translate(4.5, -1);
  g.scale(1, h);
  path(g, 'M-8 0Q-1 -9 9 0Q-1 9 -8 0Z', linear(0, -4, 0, 4, '#dc6cfd', '#ffdbfa', '#ed8bff'));
  g.translate(2.1 * side * Math.sin(t * 1.9) + flash, 0);
  disk(g, 0, 0, 3.95, '#380948');
  path(g, 'M0 -3L2 0L0 3L-2 0Z', '#cd6bff');
  path(g, 'M0 -2.7L1 0L0 2.7L-1 0Z', white);
  disk(g, 1, -1.7, 0.68, white);
  g.restore();
  for (const i of [0, 1, 2]) {
    const f = (t * 0.65 + i / 3) % 1;
    star(g, i * 8 - 0.5, -11 - 8 * f - (i === 1 ? 3 : 0), Math.sin(f * Math.PI) * 2.4, '#ecadff');
  }
}

// All coordinates are local to the existing joints. Frame centres, angles and scales apply to thumbnails only.
const hook = { paint: billhook, gemX: 21, x: 24, y: -1, angle: -0.68, scale: 1.07, light: '#cd854c' };
const coal = { paint: breaker, gemX: 33, x: 25, y: 2, angle: -0.78, scale: 1.02, light: '#ed4c1f' };
const moon = { paint: watch, gemX: 35, motion: dial, x: 25, y: 0, angle: -0.78, scale: 1, light: '#277bdd' };
const hide = { paint: ram, x: 5, y: -1, angle: -0.14, scale: 1.9, light: '#bf7441' };
const eyes = { paint: crown, motion: blink, x: 0, y: -13, angle: 0, scale: 1.24, light: '#993ae8' };
const wyrm = { paint: mantle, motion: pulse, x: 0, y: 0, angle: 0, scale: 1.2, light: '#cf371a' };
const sigil = { paint: skull, motion: pulse, x: 0, y: 0 };
const fang = { paint: cinder, gemX: 22, motion: flame, x: 27, y: -1, angle: -0.7, scale: 1, light: '#ff4821' };
const ice = { paint: glacier, gemX: 36, motion: frost, x: 25, y: 0, angle: -0.58, scale: 0.89, light: '#31d7ff' };
const widow = { paint: watcher, motion: gaze, x: 5, y: -4, angle: 0, scale: 1, light: '#b961ff', paired: true };
const designs = {
  mainhand: new Map([
    ['Firekeeper’s Blade', fang],
    ['Moonsplitter', ice],
    ['Rusty Billhook', hook],
    ['Coalbreaker', coal],
    ['The Last Watch', moon],
  ]),
  shoulders: new Map([
    ['Ramhide Mantle', hide],
    ['Pauldrons of the Widow', widow],
  ]),
  head: new Map([...headpieces, ['Crown of the Thousand Eyes', eyes]]),
  cloak: new Map([['Wyrmheart Mantle', wyrm]]),
};
export function relicDesign(item, slot, classId) {
  if (!Object.hasOwn(designs, slot) || typeof item?.name !== 'string') return;
  // Unspecialised rewards take the wielder's class weapon. Leave bows, guns and caster forms intact.
  if (slot === 'mainhand' && (item.weapon ? item.weapon !== 'sword' && item.weapon !== 'axe' : classId !== 'warrior')) return;
  const name = item.name.replace(/^(Common|Uncommon|Rare|Epic|Legendary) /, '');
  if (slot === 'head' && greatHelms.has(name)) {
    const helm = greatHelms.get(name);
    if (helm.epicOnly && item.rarity !== 'Epic' && item.rarity !== 'Legendary') return;
    return helm;
  }
  return designs[slot].get(name);
}
const plates = shelf();
function bake(design) {
  const canvas = stillCanvas(336, 224),
    g = canvas.getContext('2d');
  g.setTransform(4, 0, 0, 4, 168 - 4 * design.x, 112 - 4 * design.y);
  g.lineJoin = 'round';
  design.paint(g);
  return canvas;
}
export function paintRelic(g, design, t, flash = 0, side = 1) {
  const plate = plates.find(design) || plates.keep(design, () => bake(design));
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'medium';
  g.drawImage(plate, design.x - 42, design.y - 28, 84, 56);
  if (design.motion) design.motion(g, t, flash, side);
  g.restore();
}
export function furnaceSeal(g, t) {
  paintRelic(g, sigil, t);
  for (let i = 0; i < 5; i++) {
    const f = (t * 0.65 + i * 0.2) % 1;
    star(g, (i % 2 ? 1 : -1) * (9 + 2 * Math.sin(i + f * 3)), 17 - f * 16, Math.sin(Math.PI * f) * 1.7, '#ffbb47');
  }
}
export function miniatureRelic(g, design, size, t, paint = paintRelic) {
  g.save();
  const s = (size / 64) * design.scale;
  g.scale(s, s);
  g.rotate(design.angle);
  if (design.paired) {
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      g.translate(8, -design.y);
      g.rotate(0.14);
      paint(g, design, t, 0, side);
      g.restore();
    }
  } else {
    g.translate(-design.x, -design.y);
    paint(g, design, t, 0, 1);
  }
  g.restore();
}

// A smooth, high-density inventory tile, shared by the shop, forge, bag, equipment and tooltips.
const tiles = new WeakMap();
export function relicIcon(design) {
  if (tiles.has(design)) return tiles.get(design);
  const canvas = stillCanvas(256, 256);
  const g = canvas.getContext('2d');
  g.setTransform(4, 0, 0, 4, 128, 128);
  const light = design.light;
  g.fillStyle = '#0c0a1b';
  g.fillRect(-32, -32, 64, 64);
  const sky = g.createRadialGradient(1, -2, 1, 0, 0, 41);
  sky.addColorStop(0, light + 'ef');
  sky.addColorStop(0.55, light + '68');
  sky.addColorStop(1, light + '00');
  g.fillStyle = sky;
  g.fillRect(-32, -32, 64, 64);
  for (let i = 0; i < 18; i++) {
    const r = 17 + 10 * Math.sin(i * 6.7);
    star(g, r * Math.cos(i * 2.4), r * Math.sin(i * 2.4), i % 4 === 0 ? 1.35 : 0.72, ivory + '8c');
  }
  g.strokeStyle = light + 'ad';
  g.lineWidth = 0.8;
  g.strokeRect(-30, -30, 60, 60);
  g.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    path(g, 'M-30 -30H-24L-28.5 -28.5L-30 -24Z', '#ffdea2');
    path(g, 'M-28 -27L-27 -28L-26 -27L-27 -26Z', gold);
  }
  // Ink the paths directly at tile resolution, including small armour enlarged to fill the frame.
  miniatureRelic(g, design, 60, 1.02, (ctx, piece, t, flash, side) => {
    piece.paint(ctx);
    piece.motion?.(ctx, t, flash, side);
  });
  const url = canvas.toDataURL();
  tiles.set(design, url);
  return url;
}
