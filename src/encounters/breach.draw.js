// The Shattering. Place each seal on its own plane so a hillside cannot shear its rim.
import { WARNING, breach } from './breach.js';
import { state } from '../core/state.js';
import { H, W, cam, ctx as g, inView } from '../render/canvas.js';
import { art, at, box, circle, fade, line, sat, shine, still, tau, trace } from '../render/battlePaint.js';
import { terrainZ } from '../world/elevation.js';
import { glow, shade } from '../render/landscape.js';
import { seeded } from '../core/math.js';

const { sin, cos, PI } = Math;
const ink = '#130f23',
  white = '#fffde5';
const schools = {
  rift: { edge: '#d788ff', core: '#94ffff', deep: '#48216e', light: '#a332ff', shadow: '#190d31' },
  fire: { edge: '#ff883d', core: '#fff58a', deep: '#8b2420', light: '#ff4407', shadow: '#35101e' },
  storm: { edge: '#5fc7ff', core: '#c8fff9', deep: '#283981', light: '#1884ff', shadow: '#081d34' },
};
const ease = (k) => sat(k) ** 2 * (3 - 2 * sat(k));
const done = () => breach.mode === 'won' || breach.mode === 'lost';
const fadeEnd = () => (done() ? ease(breach.remaining / 1.8) : 1);
const opening = () =>
  breach.mode === 'warning' ? 0.15 + 0.85 * ease(1 - breach.remaining / WARNING) : done() ? 1 - ease(breach.elapsed / 1.5) : 1;
const noise = seeded(63457);
const seeds = Array.from({ length: 96 }, () => [noise(), noise(), noise(), noise()]);

// A scar is drawn once per school. The runnel widths taper away from the impact.
function scar(type, school) {
  still('scar:' + type, 768, 576, 288, () => {
    const rng = seeded(85812);
    shine(0, 0, 375, school.shadow + 'de', 0.75);
    function crack(x, y, angle, d, width, branch) {
      const size = branch ? 5 : 16;
      const reach = d / size;
      for (let j = 0; j < size; j++) {
        const strength = 1 - j / size;
        const turn = angle + (rng() - 0.5) * 1.47;
        const dx = cos(turn) * reach,
          dy = sin(turn) * reach * 0.76;
        const r = width * strength * (0.56 + rng() * 0.57);
        line(ink + '94', r * 1.7, x, y, x + dx, y + dy);
        line(school.light + 'be', r, x, y, x + dx, y + dy);
        line(school.core + 'aa', r * 0.31, x, y, x + dx, y + dy);
        x += dx;
        y += dy;
        if (!branch && j > 6 && rng() > 0.73) {
          crack(x, y, angle + (rng() > 0.5 ? 1 : -1) * 0.81, 29 + rng() * 61, r * 0.68, true);
        }
      }
    }
    for (let i = 0; i < 22; i++) {
      const a = ((i + rng() * 0.82) * tau) / 22;
      crack(0, 0, a, 146 + rng() * 221, 5 + 8 * rng(), false);
    }
    for (let i = 0; i < 122; i++) {
      const a = i * 2.4,
        r = 74 + rng() ** 2 * 213;
      const x = cos(a) * r,
        y = sin(a) * r * 0.64,
        s = 0.16 + 0.68 * rng() * (1 - r / 320);
      at(x, y, s, a + 0.3, () => {
        art('M-18 -4L1 -11L16 -6L10 8L-8 11Z', school.shadow, ink);
        art('M-17 -3L2 -11L13 -5L2 -3L-6 5Z', school.deep);
        art('M-16 -3L-2 -8L-6 4Z', school.edge + 'a8');
      });
    }
    shine(0, 0, 163, school.light + 'da', 0.64);
    circle(0, 0, 92, 40, ink);
  });
}

// Two arc families flow at opposite angles, exposing a much darker centre against the hot edge.
function orbit(t, k, palette) {
  const { edge, core, light } = palette;
  g.save();
  g.scale(1, 0.5);
  for (let i = 0; i < 6; i++) {
    const angle = t * (i % 2 ? 1.8 : -1.1) + i * 2.14;
    const r = 65 + sin(t * 1.3 + i) * 11 + i * 4;
    g.beginPath();
    for (let j = 0; j <= 22; j++) {
      const f = j / 22,
        a = angle + f * 3.66,
        dist = r + 49 * (1 - f);
      g.lineTo(cos(a) * dist, sin(a) * dist);
    }
    for (let j = 22; j >= 0; j--) {
      const f = j / 22,
        a = angle + f * 3.66,
        dist = r + 49 * (1 - f) - (i % 2 ? 18 : 9) * sin(f * PI) * k;
      g.lineTo(cos(a) * dist, sin(a) * dist);
    }
    g.fillStyle = i % 3 === 0 ? edge + 'a1' : i % 3 === 1 ? light + 'b6' : core + 'bd';
    g.fill();
  }
  g.restore();
}

function blade(x, y, s, a, t) {
  at(x, y + sin(t * 1.8 + x) * 6, s, a, () => {
    still('shattering-blade', 66, 148, 116, () => {
      art('M-6 21L-21 -37L-14 -75L11 -108L23 -59L14 -20Z', ink, '#100c1d', 3);
      art('M11 -108L-14 -75L-21 -37L-6 -29L0 -72Z', '#68457d');
      art('M11 -108L1 -63L17 -42L23 -59Z', '#382354');
      art('M-21 -37L-6 -29L-6 21Z', '#372553');
      art('M14 -20L17 -42L-2 -25L-6 21Z', '#4f2c75');
      art('M11 -108L-14 -75L-17 -58L-11 -73Z', '#eaccff');
      art('M11 -108L23 -59L18 -57Z', '#bb75ec');
      art('M-17 -40L-3 -33L15 -51L-2 -28Z', '#b53dff');
      art('M-17 -40L-3 -33L9 -44L-3 -31Z', '#fff9fc');
      art('M3 -72L10 -57L0 -45L-6 -56Z', '#c27bfc');
      art('M3 -66L6 -57L0 -51L-2 -56Z', '#2e1944');
    });
    glow(0, -55, 18, '#ab44ff', 0.52 + 0.38 * sin(x + t * 3));
  });
}

function rift(t, k) {
  const p = schools.rift;
  // The larger broken spires hang in the back. Smaller chips pass in front of the tear.
  blade(-90, -30, k * 0.84, -0.6, t);
  blade(-66, -53, k * 1.14, -0.29, t);
  blade(76, -47, k * 0.93, 0.36, t);
  blade(105, -12, k * 0.59, 0.74, t);
  orbit(t, k, p);
  g.save();
  g.scale(0.72 + 0.28 * k, k);
  g.translate(0, -68);
  shine(0, -15, 129, '#ac47fff2', 1.38);
  for (let i = 0; i < 7; i++) {
    const phase = t * 2.9 + i * 0.93;
    const x = sin(phase) * 12;
    g.beginPath();
    g.moveTo(0, 81);
    g.bezierCurveTo(-112 + x, 44, -19 + x, -50, x * 1.6, -127 + sin(phase * 2) * 9);
    g.bezierCurveTo(x, -54, 126 + x, 28, 0, 81);
    g.fillStyle = i < 6 ? '#be6dff30' : '#10092a';
    g.fill();
    g.strokeStyle = i < 6 ? '#e39aff9d' : '#fbe8ff';
    g.lineWidth = i < 6 ? 1.4 : 3;
    g.stroke();
  }
  g.rotate(0.14 * sin(t));
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    const u = t * (i % 2 ? -2.3 : 1.6) + i * 2;
    g.ellipse(0, 16, 26 + i * 3, 41 + i * 4, sin(i + t) * 0.34, u, u + 1.94);
    g.lineWidth = i === 1 ? 3 : 1.2;
    g.strokeStyle = i % 2 ? '#9adffe' : '#ce6df9';
    g.stroke();
  }
  const blink = 1 - 0.93 * Math.max(0, cos(t * 1.9)) ** 24;
  shine(0, 14, 45, '#d372ffbd', 1.41);
  circle(0, 14, 17, 30 * blink, '#110923', 0, '#9affff', 2.2);
  circle(0, 14, 5, 20 * blink, '#d7ffff');
  glow(0, 12, 16, '#87dfff', 0.64);
  g.restore();
  for (let i = 0; i < 9; i++) {
    const angle = (i * tau) / 9 + t * 0.81;
    const x = cos(angle) * 94,
      y = sin(angle) * 40;
    const foreshortening = y > 0 ? 1 : ease((Math.abs(x) - 38) / 36);
    if (foreshortening < 0.04) continue;
    at(x, y - 19 + 7 * sin(angle * 4), k * foreshortening * (0.5 + sin(i) * 0.25), angle + t, () => {
      art('M-9 -5L4 -19L10 7L-4 15Z', '#391755', '#bd79ef', 2);
      art('M-9 -5L4 -19L-4 15Z', '#170e2d');
    });
  }
}

function inferno(t, k) {
  orbit(t, k, schools.fire);
  g.save();
  g.scale(1, k);
  shine(0, -55, 122, '#ff3a0ebc', 1.22);
  // The fire column leans into a rotating wind, broad near the ground and frayed at its crest.
  for (let i = 0; i < 24; i++) {
    const [u, v, w, b] = seeds[i],
      phase = u * 6 + t * (3 + v);
    const age = (t * (0.42 + w * 0.31) + b) % 1;
    const d = 1 - age;
    const x = cos(phase) * (65 + u * 30) * d;
    const y = -age * 156 + sin(phase) * 18 * d;
    const h = 42 + 54 * v,
      r = (13 + 20 * w) * (0.48 + 0.52 * d);
    const lean = sin(phase + 2.45) * r * 1.92 + age * 24;
    g.beginPath();
    g.moveTo(x - r, y);
    g.quadraticCurveTo(x - r * 1.8, y - h * 0.34, x + lean, y - h);
    g.bezierCurveTo(x + lean * 0.36, y - h * 0.54, x + r * 1.7, y - h * 0.41, x + r, y);
    g.quadraticCurveTo(x, y + r, x - r, y);
    const heat = i % 3 === 0 ? '#fff593' : i % 3 === 1 ? '#ff5403' : '#ffac09',
      tall = Math.hypot(lean, h);
    g.save();
    g.globalAlpha *= sin(PI * age);
    // One gradient per heat, of length 1 straight up: turned and stretched from this flame's foot to its tip.
    g.translate(x, y);
    g.rotate(Math.atan2(lean, h));
    g.scale(tall, tall);
    g.fillStyle = fade(0, 0, 0, -1, heat + '08', heat, heat + '24');
    g.fill();
    g.restore();
  }
  glow(0, -22, 89, '#ff9517', 0.74);
  for (let i = 0; i < 8; i++) {
    const f = (i * 0.38 + t * 0.63) % 1,
      y = 14 - f * 183,
      x = sin(f * 9 + t) * 19,
      w = 93 * (1 - f) + 27;
    g.beginPath();
    g.ellipse(x, y, w, w * 0.27, -0.24 + sin(t + i) * 0.12, f * 6 + t, f * 6 + t + 3.6);
    g.lineWidth = 4.8 - 4 * f;
    g.strokeStyle = i % 2 ? '#ffe988bc' : '#ff5913e3';
    g.stroke();
  }
  g.restore();
}

function motes(t, p, k) {
  for (let i = 0; i < 38; i++) {
    const [u, v, w, b] = seeds[i];
    const f = (v + t * (0.27 + w * 0.2)) % 1,
      a = t * 1.3 + u * tau + f * 3;
    const x = cos(a) * (82 + 81 * b) * (1 - f * 0.58);
    const y = sin(a) * 35 - (52 + w * 258) * f * k;
    const s = (2 + 2 * u) * sin(PI * f);
    if (i % 5 === 0) glow(x, y, 5 * s, p.light, 0.65);
    box(x - s * 0.5, y - s, s, s * 1.68, i % 3 ? p.edge : p.core);
  }
}

// The bright perimeter is the interaction radius. A second, inset arc shows held health or water collected.
// y: where its ground stands on the screen, as the terrain lifts each seal by itself.
function seal(node, y, index, t) {
  const r = node.r,
    quench = breach.type === 'fire',
    f = sat(node.charge);
  const broken = !quench && f === 0,
    win = node.sealed && !broken;
  const light = broken ? '#ff7364' : win ? '#64ffd0' : quench ? '#5ae8ff' : '#81cfff';
  g.save();
  g.translate(node.x, y);
  g.lineJoin = 'round';
  glow(0, 0, r * 1.72, light, 0.27);
  still('shattering-well', 154, 154, 77, () => {
    circle(0, 0, r + 5, r + 5, '#191725cd', 0, ink, 2.2);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16;
      at(cos(a) * (r + 6), sin(a) * (r + 6), 1, a, () => {
        art('M-5 -10L5 -13L9 -8L8 9L4 13L-5 10Z', '#373346', ink, 1.8);
        art('M-5 -10L5 -13L9 -8L-2 -6L-5 9Z', '#756477');
        if (i % 4 === 0) art('M-1 -8L12 0L-1 8L-9 0Z', '#c5a478', ink);
      });
    }
    circle(0, 0, r, r, '#0b213ed9', 0, '#0e1025', 3);
  });
  circle(0, 0, r, r, light + '20', 0, light, 2);
  circle(0, 0, r - 6, r - 6, null, 0, '#030915b5', 6);
  if (f > 0) {
    g.beginPath();
    g.arc(0, 0, r - 6, -PI * 0.5, tau * f - PI * 0.5);
    g.lineWidth = 4.6;
    g.strokeStyle = light;
    g.stroke();
  }
  if (broken) {
    art('M-11 -15L0 -5L11 -15L15 -10L5 0L15 10L10 15L0 5L-10 15L-15 10L-5 0L-15 -10Z', '#ff674c', ink);
    art('M-50 27L-21 12L-33 11L-10 8L-6 3L-24 13ZM51 -18L29 -4L17 -8L5 -1L18 -5L31 0Z', ink);
  } else {
    for (let i = 0; i < 4; i++) {
      const a = t * (quench ? 1.1 : -0.44) + i * PI * 0.5,
        radius = 33 + sin(t * 3 + index) * 2;
      at(cos(a) * radius, sin(a) * radius, 0.72, a, () => {
        art('M-5 -8L2 0L-5 8L8 0Z', light);
      });
    }
    g.translate(0, sin(t * 2.4 + index) * 3);
    glow(0, 0, 32, light, 0.58);
    if (win) art('M-17 0L-12 -6L-3 3L13 -14L18 -8L-3 15Z', white, ink, 2);
    else if (quench) {
      art('M0 -22Q-25 6 -9 15Q0 21 9 15Q25 6 0 -22Z', fade(0, -22, 0, 19, white, light, '#157bd5'), ink);
      art('M-3 -6Q-9 10 1 11Q-16 13 -3 -6Z', white);
    } else {
      art('M0 -19L16 -12L13 5Q10 13 0 19Q-10 13 -13 5L-16 -12Z', fade(-16, -6, 16, 6, white, light, '#3274ba'), ink);
      art('M0 -14L0 13L9 4L11 -9Z', '#225388');
      art('M0 -9L5 -2L0 6L-5 -2Z', white, ink, 1.1);
    }
  }
  g.restore();
}

function connection(node, y, t) {
  if (!node.charge && breach.type === 'rift') return;
  const dx = node.x - breach.x,
    dy = y - breach.y,
    len = Math.hypot(dx, dy);
  if (len < node.r + 80) return;
  const angle = Math.atan2(dy, dx);
  at(breach.x, breach.y, 1, angle, () => {
    const edge = node.sealed ? '#64ffd0' : breach.type === 'rift' ? '#ad67fc' : '#ff8a24';
    line(ink + '78', 5, 55, 0, len - node.r, 0);
    line(edge + '62', 2, 55, 0, len - node.r, 0);
    for (let j = 0; j < 4; j++) {
      const f = (j * 0.25 + t * 0.4) % 1;
      const x = 55 + (node.sealed ? 1 - f : f) * (len - 55 - node.r);
      line(edge, 2, x - 6, 0, x, 0);
    }
  });
}

// A summoning mark while Orun is inbound. During the fight the titan owns every ground telegraph.
function stormGate(t, k) {
  const p = schools.storm;
  shine(0, 0, 154, '#082039db', 0.65);
  orbit(t, k, p);
  glow(0, -34, 116, p.light, 0.4 + 0.18 * sin(t * 5));
  for (let i = 0; i < 4; i++) {
    const x = sin(t * 2 + i * 3) * 42;
    const shaft = fade(0, 26, 0, -260, p.edge + 'a0', p.light + '28', p.light + '00');
    box(x - 6, -262, 12, 282, shaft);
  }
  at(0, -43 + sin(t * 2) * 7, 0.78 + k * 0.22, 0, () => {
    const r = 48;
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6 + t * 0.92;
      at(r * cos(a), r * sin(a), 1, a, () => {
        art('M-7 -19L5 -7L13 0L4 8L-7 19L-2 0Z', '#35417b', ink, 2);
        art('M-6 -16L10 0L-6 15L4 0Z', '#75dafa');
        art('M-2 -7L3 0L-2 7L-6 0Z', '#ffd679', ink, 1);
      });
    }
    art('M-5 -32L18 -32L6 -8L22 -8L-11 35L-5 5L-21 5Z', '#79deff', ink, 3);
    art('M-3 -30L12 -30L0 -5L15 -5L-7 24L1 1L-17 1Z', white);
  });
}

export function drawBreachGround() {
  if (breach.mode === 'idle' || !inView(breach.x, breach.y, 1150)) return;
  const t = state.time,
    k = opening(),
    p = schools[breach.type];
  g.save();
  g.globalAlpha *= fadeEnd();
  const z = terrainZ(breach.x, breach.y);
  g.translate(0, -z);
  // A connector joins two independently projected centres. Never shear the discs.
  const lifted = (n) => n.y + z - terrainZ(n.x, n.y);
  if (breach.type === 'storm' && breach.mode === 'warning') at(breach.x, breach.y, 1, 0, () => stormGate(t, k));
  if (breach.type !== 'storm') {
    at(breach.x, breach.y, 1, 0, () => scar(breach.type, p));
    for (const node of breach.nodes) connection(node, lifted(node), t);
    if (k > 0.01)
      at(breach.x, breach.y, 1, 0, () => {
        if (breach.type === 'rift') rift(t, k);
        else inferno(t, k);
        motes(t, p, k);
      });
    breach.nodes.forEach((node, i) => seal(node, lifted(node), i, t));
  }
  if (done()) {
    const f = ease(breach.elapsed / 1.6),
      colour = breach.mode === 'won' ? '#6fffd0' : '#ff5c43';
    g.globalAlpha *= 1 - f;
    glow(breach.x, breach.y, 460, colour, 0.5);
    circle(breach.x, breach.y, f * 480, f * 480, null, 0, colour, 11 * (1 - f) + 1);
  }
  g.restore();
}

function impact(mark, y, t) {
  const { x, r, age, wait } = mark;
  const hot = age >= wait;
  const k = sat(age / wait),
    cool = hot ? sat((age - wait) / mark.life) : 0;
  const p = schools[breach.type];
  g.save();
  g.translate(x, y);
  g.globalAlpha *= 1 - cool;
  circle(0, 0, r, r, hot ? p.edge + 'c4' : '#d8283158', 0, ink, 5);
  circle(0, 0, r, r, null, 0, hot ? white : '#ff7060', 2.8);
  if (!hot) {
    circle(0, 0, r * (1 - k), r * (1 - k), null, 0, white, 1.8);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + t * 0.54;
      at(cos(a) * (r - 7), sin(a) * (r - 7), 1, a, () => art('M3 -7L-8 0L3 7L0 0Z', '#ffd497', ink, 1));
    }
  } else {
    glow(0, 0, r * 1.5, p.light, 0.65);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      line(i % 3 ? p.edge : p.core, 3, cos(a) * r * cool, sin(a) * r * cool, cos(a) * r, sin(a) * r - 39 * (1 - cool));
    }
    const ember = breach.type === 'fire';
    for (let i = 0; i < 7; i++) {
      const [u, v] = seeds[i];
      const dx = (2 * u - 1) * r;
      const dy = -cool * (v * 104 + 46);
      at(dx * cool, dy, 0.55 + v * 0.6, (u - 0.5) * 1.3, () => {
        if (ember) {
          art('M-8 -10L-1 -40L4 -16L9 -29Q17 10 0 9Q-14 6 -14 -22Z', p.light);
          art('M0 -20Q13 3 0 6Q-10 4 0 -20Z', p.core);
        } else {
          art('M-8 -1L5 -32L8 -4L-2 15Z', p.deep, p.edge);
          art('M-8 -1L5 -32L-2 3Z', p.core);
        }
      });
    }
  }
  g.restore();
}
export function drawBreachHazards() {
  if (breach.mode !== 'active') return;
  for (const mark of breach.marks)
    if (inView(mark.x, mark.y, mark.r + 200)) impact(mark, mark.y - terrainZ(mark.x, mark.y), state.time);
}

// The invaders bob above a trailing mantle. The pale bone mask and burning split jaw
// stay fixed to the skull; each pauldron, claw and membrane has its own pivot.
function invaderFace(ember) {
  still(ember ? 'ember-mask' : 'rift-mask', 68, 74, 52, () => {
    if (ember) {
      art('M-12 8L-21 -16L-30 -37L-14 -23L-4 -16L9 -17L21 -30L18 -14L11 -9L19 6L10 4L5 16L1 11L-5 16Z', '#59192b', ink, 2.4);
      art('M-27 -33L-15 -22L-6 -16L-14 -12ZM20 -28L16 -15L12 -14Z', '#f38430');
      art('M-15 -8L3 -16L12 -9L9 -4L17 4L8 1L3 7L-11 3Z', '#ffc650', ink, 1.4);
      art('M-2 -13L4 -22L8 -14L4 -6Z', '#fff6a6');
      art('M-14 -6L-2 0L0 6L-9 3Z', '#a6312f');
      art('M-9 -8L5 -4L2 1L-3 0Z', ink);
      art('M-6 -6L4 -4L1 -1Z', white);
      art('M-5 4L11 3L3 11Z', '#ff7606', ink, 1.1);
      art('M-2 5L6 4L3 8Z', white);
    } else {
      art('M-12 -8Q-23 -14 -18 -32Q-6 -17 5 -18Q16 -20 20 -30Q24 -9 13 -6L12 3L1 15L-14 3Z', '#2a1741', ink, 2.4);
      art('M-17 -28Q-10 -16 3 -17L-9 -12L-13 -14ZM19 -25L14 -14L9 -13Z', '#a966ee');
      art('M-12 -13L4 -18L14 -11L10 2L6 3L2 12L-2 5L-10 0Z', '#cbbadf', ink);
      art('M-10 -11L4 -16L12 -11L6 -9L3 -4L0 -10Z', '#ffefd5');
      art('M-4 -1L-1 4L-9 1L-10 -5Z', '#886ba3');
      art('M-11 -9L1 -5L4 0L8 -6L14 -9L10 0L6 2L3 6L1 2L-4 0Z', ink);
      art('M-7 -6L0 -4L1 -1L-3 -2ZM8 -4L11 -6L9 -2L7 -1Z', '#71ffff');
      art('M-1 -15L4 -23L8 -15L4 -9Z', '#9824de', ink, 1.2);
      art('M2 -15L4 -20L6 -15L4 -12Z', white);
    }
  });
}

export function drawInvader(e) {
  const ember = e.kind === 'emberWraith',
    p = ember ? schools.fire : schools.rift;
  const t = state.time,
    beat = sin((e.anim ?? 0) + t * 5.6);
  g.save();
  g.translate(e.x, e.y);
  shade(0, 2, 20, 7);
  g.lineJoin = 'round';
  g.save();
  g.scale(e.face < 0 ? -1 : 1, 1);
  g.translate(0, -20 + beat * 3);
  for (let j = 0; j < 3; j++) {
    const s = sin(t * 4 + j) * 7,
      y = 10 + j * 4;
    const tail = new Path2D();
    tail.moveTo(-7, -12 + j);
    tail.bezierCurveTo(-13, 7, -28, y + s, -38 - 6 * j, y - 9 + s);
    tail.quadraticCurveTo(-14, y + s + 11, 9, 5);
    trace(tail, j === 0 ? p.light + '80' : j === 1 ? p.light : p.core, j === 1 ? ink : null, 1.3);
  }
  if (ember) {
    at(-4, -8, 1, 0.24 + 0.58 * beat, () => {
      art('M0 4L-19 -17L-40 -23L-31 -13L-39 -11L-18 -5L-26 0L-8 5Z', '#912937', ink, 2.1);
      art('M-1 0L-18 -16L-36 -21L-20 -13Z', '#ffac3e');
      art('M-27 -13L-9 0L-31 -10L-17 -6L-22 -10Z', '#f3541c');
    });
  }
  art('M-16 -10L2 -18L14 -5L10 11L-1 18L-9 10L-22 13L-13 3Z', p.deep, ink, 2.2);
  art('M-14 -8L-5 1L9 -3L4 12L-8 7L-13 9L-10 0Z', p.shadow);
  art('M-9 2L4 6L10 2L3 9Z', p.edge);
  for (const side of [1, -1]) {
    at(side * 14, side === 1 ? 0 : -3, 0.87, side * 0.26 + beat * 0.25, () => {
      art('M-7 0L-5 12L-1 19L4 12L7 3Z', p.shadow, ink, 1.6);
      art('M-9 1L-9 -10L-3 -2L10 -7L7 2L2 6Z', p.deep, ink);
      art('M-9 -10L-3 -2L10 -7L2 1Z', p.edge);
      art('M0 10Q12 15 3 22L4 17L-1 15L-1 21L-4 16Z', p.core, ink, 1.4);
    });
  }
  at(2, -14, 1, beat * 0.09, () => invaderFace(ember));
  glow(5, -17, e.hit > 0 ? 26 : 12, e.hit > 0 ? white : p.core, e.hit > 0 ? 0.9 : 0.32);
  g.restore();
  box(-17, -74, 34, 5, ink);
  box(-16, -73, 32 * sat(e.hp / e.max), 3, '#ff6650');
  g.restore();
}

// Small, distant silhouettes are tethered to the tear in world units. They never track the camera.
function flight(t) {
  for (let i = 0; i < 15; i++) {
    const [u, v, w, b] = seeds[i];
    const f = (u + t * (0.13 + v * 0.09)) % 1,
      side = i % 2 ? 1 : -1;
    const x = side * (95 + w * 425) * f + sin(t * 2 + b * 18) * f * 37;
    const y = -113 - f * (135 + v * 307) + sin(f * PI * 3) * 21;
    const s = 0.15 + f * (0.37 + w * 0.46);
    at(x, y, s, side * 0.48, () => {
      g.globalAlpha *= 0.72 * sin(f * PI);
      const flap = sin(t * (6 + v * 4) + u * 12);
      for (const wing of [-1, 1]) {
        g.save();
        g.scale(wing, 1);
        g.rotate(flap * 0.68);
        art('M0 -5L18 -21L36 -17L48 -6Q26 -10 29 1Q15 -3 16 7L0 1Z', ink, '#9f65da', 1);
        art('M0 -4L18 -18L29 -15L19 -15Z', '#ac66d9');
        g.restore();
      }
      art('M-6 -13L-2 -9L0 -16L4 -9L7 -12L3 0Q8 17 -1 25Q3 12 -4 2Z', ink);
      circle(0, -7, 2.4, 1.1, '#8aefff');
    });
  }
}

function squall(t) {
  glow(0, -88, 737, '#192e65', 0.24);
  for (let j = 0; j < 2; j++) {
    g.beginPath();
    for (let i = j; i < seeds.length; i += 2) {
      const [u, v, w, b] = seeds[i];
      const f = (u + t * (0.64 + w * 0.41)) % 1,
        x = (v - 0.5) * 1210 + (f - 0.5) * -235,
        y = f * 960 - 510;
      const len = (14 + 17 * b) * sin(PI * f);
      g.moveTo(x, y);
      g.lineTo(x - 0.24 * len, y + len);
    }
    g.strokeStyle = j ? '#bcf4ff7d' : '#549deb83';
    g.lineWidth = j ? 1.3 : 0.8;
    g.stroke();
  }
  const cycle = t / 4.6,
    strike = cycle % 1;
  if (strike > 0.13) return;
  const n = Math.floor(cycle) % seeds.length;
  const x = (n % 2 ? 1 : -1) * (308 + seeds[n][0] * 147);
  g.globalAlpha *= 0.45 * (1 - strike / 0.13);
  const bolt = new Path2D();
  bolt.moveTo(x, -564);
  for (let i = 1; i <= 9; i++) {
    const [u, v] = seeds[(n + i) % seeds.length];
    const y = -564 + 46 * i,
      pos = x + u * 67;
    bolt.lineTo(pos, y);
    if (v > 0.55) {
      bolt.lineTo(pos - 34, y + 5);
      bolt.lineTo(pos - 59, y + 45);
      bolt.moveTo(pos, y);
    }
  }
  trace(bolt, null, '#3675ff', 9);
  trace(bolt, null, '#dcffff', 2.5);
}

// A small inlay rides the near edge, still visible through a foreground tree.
// Four shield diamonds correspond to the four hits a seal can withstand.
function objective(node) {
  const water = breach.type === 'fire';
  const f = sat(node.charge);
  const colour = node.sealed ? '#60ffd1' : water ? '#76eaff' : f ? '#93dfff' : '#ff7768';
  const x = node.x - cam.x;
  const y = node.y + node.r + 5;
  at(x, y - cam.y - terrainZ(node.x, node.y), 1, 0, () => {
    art('M-32 0L-24 -8L24 -8L32 0L24 8L-24 8Z', '#131426e8', '#d9b88a', 1.5);
    if (water) {
      box(-21, -3, 42, 6, '#2b425d');
      box(-21, -3, 42 * f, 6, colour);
      art('M-24 -10Q-35 3 -27 5Q-16 7 -24 -10Z', colour, ink, 1.3);
    } else {
      for (let i = 0; i < 4; i++) {
        at((i - 1.5) * 12, 0, 1, 0, () => art('M-4 0L0 -4L4 0L0 4Z', i < Math.round(f * 4) ? colour : '#30263c', colour, 1));
      }
    }
  });
}

export function drawBreachSky() {
  if (breach.mode === 'idle' || !inView(breach.x, breach.y, 960)) return;
  if (!done() && breach.type !== 'storm') for (const node of breach.nodes) objective(node);
  const k = opening(),
    t = state.time;
  if (k < 0.02) return;
  const x = breach.x - cam.x,
    y = breach.y - cam.y - terrainZ(breach.x, breach.y);
  if (x < -780 || x > W + 780 || y < -780 || y > H + 780) return;
  g.save();
  g.translate(x, y);
  g.globalAlpha *= k;
  if (breach.type === 'storm') squall(t);
  else if (breach.type === 'rift') flight(t);
  else
    for (const [u, v, w, b] of seeds) {
      const f = (u + t * (0.16 + w * 0.2)) % 1;
      const x = (v - 0.5) * 990 + sin(t * 1.8 + b * 28 + f * 5) * 25 + 104 * f,
        y = 255 - 691 * f;
      const s = (1.1 + 3 * b) * sin(f * PI);
      if (b > 0.87) glow(x, y, s * 3, '#ff690d', 0.6);
      line(w > 0.64 ? '#fff281ab' : w > 0.31 ? '#ff791bbe' : '#372132ad', s * 0.7, x, y, x - s * 0.6, y + s * 1.4);
    }
  g.restore();
}
