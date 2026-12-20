// How the people look: the little figure on the map and the big talking portrait in a conversation. Who they are: quests/cast/.
import { trade, occupation } from './bestiary.js';
import { state, player } from '../core/state.js';
import { isNight } from '../world/day.js';
import { mantle, diadem } from './royalRegalia.js';
import { ctx } from './canvas.js';

// look: { skin, hair, style, coat, trim, beard, hat, face, aura }
//   style: short long bun braids bald wild · hat: helm hood wide crown horns halo flower cap
//   face: glasses patch scar mask skull moth cow · aura: colour of a glow
const BASE = { skin: '#e0bb8f', hair: '#4a3324', style: 'short', coat: '#4f6478', trim: '#e8d9b4' };
// The old city cast uses roles on the street and titles in the conversation portrait.
const localDress = {
  Storyteller: { face: 'glasses', hair: '#c3b7a2', style: 'bun', trim: '#f3bc78' },
  Innkeeper: { hair: '#59332b', beard: '#8e4b36', style: 'bald' },
  Mayor: { hair: '#362131', style: 'braids', trim: '#ffce77', hat: 'cap' },
  Child: { hair: '#df8946', style: 'braids' },
  Baker: { hair: '#8a4c26', style: 'bun', hat: 'cap', hatColor: '#f7e4bc' },
  Fishmonger: { hair: '#361e28', beard: '#58363c', hat: 'cap' },
};
const looks = new WeakMap();
export function lookOf(p) {
  let l = looks.get(p);
  if (!l)
    looks.set(
      p,
      (l = {
        ...BASE,
        ...localDress[p.role || p.title],
        ...(p.color ? { coat: p.color } : {}),
        ...(p.guard ? { hat: 'helm' } : {}),
        ...p.look,
        ...(p.id === 'edda' ? { royal: 'sun' } : p.id === 'ysolde' ? { royal: 'moon', aura: '#62e1eb' } : {}),
      }),
    );
  return l;
}
const oval = (g, x, y, rx, ry, color, rot = 0) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, 6.283);
  g.fill();
};
const poly = (g, color, ...points) => {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fill();
};

// Keep the second hand and its burden on one wrist, even when a visitor interrupts.
function supportHand(n, l, bob, t, visitor) {
  const side = n.guard ? 1 : -1,
    k = n.id;
  const staff = ['mira', 'oren', 'tavi', 'hale', 'nels'].includes(k);
  const story = n.role === 'Storyteller' || k === 'russet';
  const beat = 0.5 + 0.5 * Math.sin(t * 4.3 + n.y);
  const greeting = visitor * (0.65 + 0.35 * beat);
  const carry = staff || n.guard;
  const lift = carry ? 3 + 3 * greeting : story ? 3 + 6 * beat + 6 * greeting : occupation(n) ? 13 * greeting : 2 * beat;
  const wrist = [(carry ? 15 + visitor * 1.6 : 12 + 4 * greeting) + 1.3 * beat, bob - lift];
  const elbow = [14 + 1.3 * beat, Math.max(-6, wrist[1] * 0.43)];
  ctx.save();
  ctx.scale(side, 1);
  ctx.lineCap = ctx.lineJoin = 'round';
  line(ctx, '#1c1421', 7, [9, bob - 9], elbow, wrist);
  line(ctx, l.coat, 4.7, [9, bob - 9], elbow, wrist);
  line(ctx, l.trim, 2, [elbow[0] - 1.7, elbow[1]], [elbow[0] + 1.7, elbow[1]]);
  ctx.translate(...wrist);
  if (carry) {
    ctx.save();
    ctx.rotate(0.09 * Math.sin(t * 2 + n.y) + 0.12 * visitor);
    const h = n.guard ? -29 : -20;
    line(ctx, '#251320', 4, [0, 12 - wrist[1]], [0, h]);
    line(ctx, '#9e623c', 2, [0, 11 - wrist[1]], [0, h]);
    ctx.translate(0, h);
    if (n.guard) {
      poly(ctx, '#291f35', [0, -13], [6, 1], [0, 5], [-6, 1]);
      poly(ctx, '#d4f2ff', [0, -11], [4, 1], [0, 3], [-4, 1]);
      poly(ctx, '#798fbd', [0, -11], [4, 1], [0, 3]);
      line(ctx, '#f7c168', 2, [-2, 5], [2, 5]);
    } else if (k === 'oren') {
      line(ctx, '#412432', 5, [-7, 3], [0, -1], [6, 2], [9, 6]);
      line(ctx, '#b4dbef', 3, [-7, 3], [0, -1], [6, 2], [9, 6]);
    } else if (k === 'tavi') {
      oval(ctx, 0, -1, 6, 6, '#563343');
      oval(ctx, 0, -1, 4, 4, '#85edeb');
      oval(ctx, 1, -2, 1, 1, '#fff');
    } else if (k === 'mira' || k === 'nels') {
      const flame = (k === 'nels' ? 4 : 3) + 0.3 * Math.sin(t * 14);
      ctx.rotate(0.16 * Math.sin(t * 2.8));
      line(ctx, '#ffdc94', 1.3, [-5, 1], [0, -5], [5, 1]);
      oval(ctx, 0, 5, 10 + flame, 10 + flame, '#ffac2629');
      poly(ctx, '#52303a', [-7, 0], [0, -3], [7, 0], [5, 10], [0, 12], [-5, 10]);
      oval(ctx, 0, 5, flame, 4, '#ffb331');
      oval(ctx, 0, 5, 1.7, 3, '#fff4aa');
      line(ctx, '#ffc065', 1.4, [-5, 0], [5, 0]);
    } else {
      const fold = Math.sin(t * 5.8) * 2.2;
      poly(ctx, '#a22f20', [0, 0], [16, 2 + fold], [10, 7], [16, 11 + fold], [0, 10]);
      poly(ctx, '#fdad35', [0, 0], [16, 2 + fold], [0, 3]);
      poly(ctx, '#ffe6a1', [3, 5], [6, 2], [9, 5], [6, 8]);
      oval(ctx, 0, -2, 2, 3, '#ffda80');
    }
    ctx.restore();
  }
  oval(ctx, 0, 0, 3.5, 3.5, '#261727');
  oval(ctx, 0, -0.3, 2.65, 2.55, l.skin);
  if (story) {
    line(ctx, '#2a1627', 3.6, [1, -1], [4, -3 - 3 * beat]);
    line(ctx, l.skin, 1.9, [1, -1], [4, -3 - 3 * beat]);
  } else if (!carry && greeting > 0.17) oval(ctx, -2, -2, 1.3, 2.5 * greeting, l.skin, -0.6);
  ctx.restore();
}

// ---- On the map -----------------------------------------------------------------------------------------------------
// mark: '!' (has a task), '?' (waits for your report), '…' (a task is going on), '' (nothing)
export function drawPerson(n, mark = '') {
  const l = lookOf(n),
    t = state.time,
    night = isNight(),
    near = Math.max(0, 1 - Math.hypot(n.x - player.x, n.y - player.y) / 153),
    visitor = near * near * (3 - 2 * near),
    watch = Math.tanh((player.x - n.x) / 33) * visitor,
    tell = n.role === 'Storyteller' || n.id === 'russet',
    nod = Math.sin(t * 5.1 + n.x) * (0.8 * visitor + (tell ? 0.8 : 0)),
    bob = Math.sin(t * (night ? 1.73 : 2.2) + n.x) * 1.02 + 0.82 * visitor * Math.sin(t * 3),
    size = l.royal ? 1.72 : n.small || n.role === 'Child' ? 0.94 : n.tall ? 1.57 : n.id ? 1.31 : 1.14;
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.scale(size, size);
  if (l.aura) {
    const glow = ctx.createRadialGradient(0, -8, 4, 0, -8, 44);
    glow.addColorStop(0, l.aura + '88');
    glow.addColorStop(1, l.aura + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(-44, -52, 88, 88);
  }
  if (n.ghost) ctx.globalAlpha = 0.6 + 0.15 * Math.sin(t * 2);
  oval(ctx, 0, 11, 13, 5, '#0006');
  if (l.face === 'cow') {
    drawCowFolk(l, bob, t, watch);
  } else {
    const wind = Math.sin(n.y + t * 2.5) * 3;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      poly(ctx, '#171322', [1, -14 + bob], [11, -11 + bob], [17 + wind * side, 13], [6, 9], [0, 15]);
      poly(ctx, l.coat, [0, -11 + bob], [10, -10], [15 + wind * side, 10], [4, 6], [0, 12]);
      poly(ctx, '#160a2377', [6, -5], [10, -11], [16 + wind * side, 12], [8, 7]);
      ctx.restore();
    }
    for (const s of [-1, 1]) {
      oval(ctx, s * 5, 10, 5, 4, '#201626');
      oval(ctx, s * 5, 9, 4, 2.5, '#695047');
    }
    if (l.style === 'long' || l.style === 'wild') oval(ctx, 0, -11 + bob, 9, 11, l.hair);
    ctx.fillStyle = l.coat;
    ctx.beginPath();
    ctx.moveTo(-11, 11);
    ctx.quadraticCurveTo(-11, -10 + bob, 0, -11 + bob);
    ctx.quadraticCurveTo(11, -10 + bob, 11, 11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1d1713';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = l.trim;
    ctx.fillRect(-10, 2, 20, 3);
    ctx.fillRect(-1.5, -9 + bob, 3, 19 - bob);
    poly(ctx, '#110e2066', [-9, 1], [-1, -5], [7, 10], [-10, 10]);
    oval(ctx, 0, 3, 3.5, 2.8, '#4d2b22');
    oval(ctx, 0, 2, 2.5, 2, l.trim);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0, bob);
      ctx.scale(side, 1);
      poly(ctx, '#221626', [2, -12], [10, -15], [16, -11], [17, -6], [11, -4], [5, -6]);
      poly(ctx, l.trim, [3, -12], [10, -14], [15, -10], [16, -7], [11, -5], [6, -7]);
      poly(ctx, l.coat, [4, -11], [10, -13], [14, -10], [15, -8], [10, -7], [6, -8]);
      poly(ctx, '#fff6', [4, -11], [10, -13], [14, -10], [9, -11]);
      poly(ctx, '#0c0b204f', [6, -6], [12, -7], [9, 1], [2, 4]);
      poly(ctx, l.trim, [0, -5], [9, -11], [6, -5], [0, -2]);
      ctx.restore();
    }
    poly(ctx, '#43232c', [0, -7 + bob], [4, -4 + bob], [0, 0 + bob], [-4, -4 + bob]);
    poly(ctx, n.id === 'hale' ? '#ffc15b' : '#67cdda', [0, -6 + bob], [2, -4 + bob], [0, -2 + bob], [-2, -4 + bob]);
    if (l.royal) {
      ctx.save();
      ctx.translate(0, bob - 19);
      ctx.scale(0.21, 0.21);
      mantle(ctx, l.royal, bob);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(1.6 * watch, -14 + bob + nod);
    ctx.rotate(0.093 * watch + 0.04 * Math.sin(0.92 * t + n.y));
    ctx.translate(0, 14 - bob);
    oval(ctx, 0, -16 + bob, 8, 8, '#1d1522');
    oval(ctx, 0, -16 + bob, 7, 7, l.face === 'skull' ? '#e4ddc8' : l.skin);
    if (l.face === 'skull' || l.face === 'mask') {
      oval(ctx, -2.6, -16 + bob, 1.8, 2.2, '#15181c');
      oval(ctx, 2.6, -16 + bob, 1.8, 2.2, '#15181c');
    } else {
      for (const s of [-1, 1]) {
        oval(ctx, 2.75 * s + 0.65 * watch, -15.6 + bob, 1.15, Math.sin(t * 2 + n.y) > 0.99 ? 0.25 : 1.55, '#251928');
        oval(ctx, s * 2.75 - 0.35 + 0.65 * watch, -16.2 + bob, 0.44, 0.46, '#fff5dd');
        oval(ctx, s * 4.5, -13.8 + bob, 1.35, 0.65, '#ec715359');
        oval(ctx, s * 3, -18 + bob, 2, 0.6, l.hair, s * 0.18);
      }
    }
    if (!['mask', 'skull'].includes(l.face)) {
      if (l.face === 'glasses') {
        for (const s of [-1, 1]) {
          ctx.strokeStyle = '#452c36';
          ctx.lineWidth = 0.84;
          ctx.beginPath();
          ctx.arc(3.1 * s, -15.7 + bob, 2.53, 0, Math.PI * 2);
          ctx.stroke();
        }
        line(ctx, '#452c36', 1, [-1, -16 + bob], [1, -16 + bob]);
      }
      if (l.face === 'patch') {
        line(ctx, '#342332', 1.3, [0, -17 + bob], [7, -19 + bob]);
        oval(ctx, 3, -15.5 + bob, 2.5, 2.3, '#342332');
      }
      const chatter = tell || visitor > 0.26 ? 0.5 + 0.5 * Math.sin(t * 15 + n.x) : 0;
      oval(ctx, 0, -12.2 + bob, 1.62, 0.46 + chatter * 1.2, '#723639');
    }
    if (l.beard) {
      const flutter = Math.sin(t * 3 + n.x) * 1.5;
      poly(ctx, l.beard, [-6, -14 + bob], [0, -12 + bob], [6, -14 + bob], [4, -8 + bob], [flutter, -4 + bob], [-4, -8 + bob]);
      poly(ctx, '#ffffff42', [-5, -13 + bob], [-2, -11 + bob], [flutter, -6 + bob], [-4, -10 + bob]);
    }
    if (l.style !== 'bald') {
      ctx.fillStyle = l.hair;
      ctx.beginPath();
      ctx.arc(0, -18 + bob, 7.5, Math.PI, 6.283);
      ctx.fill();
      for (const s of [-1, 1]) {
        poly(ctx, l.hair, [s * 7, -21 + bob], [s * 8, -14 + bob], [s * 5, -17 + bob], [0, -21 + bob]);
        poly(ctx, '#ffffff39', [s * 6, -21 + bob], [s * 4, -21 + bob], [0, -23 + bob], [s * 3, -23 + bob]);
      }
      if (l.style === 'bun') oval(ctx, 0, -27 + bob, 4, 4, l.hair);
    }
    if (l.style === 'braids') {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          const sway = j * 0.56 * Math.sin(t * 3.2 + s - 0.47 * j);
          oval(ctx, s * (7.6 + 0.4 * j) + sway, -15 + bob + 2.92 * j, 2.1, 2.5, j === 3 ? l.trim : l.hair);
        }
      }
    }
    if (l.royal) {
      ctx.save();
      ctx.translate(0, bob - 16);
      ctx.scale(0.207, 0.207);
      diadem(ctx, l.royal, t);
      ctx.restore();
    } else drawSmallHat(l, bob);
    // The southern elders carry their homeland's silhouette even at map scale.
    if (n.id === 'thessaly' || n.id === 'veshka' || n.id === 'maren')
      for (const d of [-1, 1]) {
        ctx.save();
        ctx.scale(d, 1);
        ctx.translate(0, bob);
        if (n.id === 'thessaly') {
          poly(ctx, '#edcca1', [5, -17], [17, -23], [9, -14], [6, -14]);
          oval(ctx, 9, -16, 1, 2, '#fcba58');
        }
        if (n.id === 'veshka') {
          poly(ctx, '#e2914e', [5, -20], [12, -22], [13, -31], [7, -26], [3, -24]);
          poly(ctx, '#ffe87a', [8, -22], [12, -29], [11, -24]);
        }
        if (n.id === 'maren') {
          poly(ctx, '#68decd', [7, -12], [15, -17], [11, -18], [14, -22], [5, -19]);
          oval(ctx, 8, -16, 2, 2, '#ffde91');
        }
        ctx.restore();
      }
    ctx.restore();
    supportHand(n, l, bob, t, visitor);
    trade(n, t, bob, l, visitor, night);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = '700 13px Barlow, sans-serif';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0d0f14bb';
  ctx.fillStyle = n.vendor ? '#f5ce70' : '#f0e2c0';
  ctx.strokeText(n.name, 0, l.royal ? -40 : -36);
  ctx.fillText(n.name, 0, l.royal ? -40 : -36);
  if (mark) {
    const y = -54 + Math.sin(t * 3) * 3;
    ctx.font = 'bold 26px Georgia';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#2a1a06';
    ctx.fillStyle = mark === '…' ? '#b9bec8' : '#ffd23c';
    ctx.strokeText(mark, 0, y);
    ctx.fillText(mark, 0, y);
  }
  ctx.restore();
}
function drawSmallHat(l, bob) {
  const y = -18 + bob,
    c = l.hatColor || l.coat;
  switch (l.hat) {
    case 'helm':
      ctx.fillStyle = l.hatColor || '#aab6c4';
      ctx.beginPath();
      ctx.arc(0, y, 8.4, Math.PI, 6.283);
      ctx.fill();
      ctx.fillRect(-1.4, y, 2.8, 6);
      poly(ctx, '#e8f3ff', [-7, y - 1], [-4, y - 6], [1, y - 8], [-3, y - 2]);
      line(ctx, '#352d46', 3, [-8, y], [0, y - 1], [8, y]);
      line(ctx, l.trim, 1.3, [-8, y], [0, y - 1], [8, y]);
      break;
    case 'hood':
      poly(ctx, c, [-9, y + 7], [-9, y - 4], [0, y - 13], [9, y - 4], [9, y + 7], [5, y - 1], [-5, y - 1]);
      break;
    case 'wide':
      oval(ctx, 0, y - 2, 14.5, 4.4, '#231a30');
      oval(ctx, 0, y - 2.6, 13.6, 3.5, c);
      poly(ctx, '#231a30', [-8, y - 3], [-4.8, y - 15], [5, y - 15], [8, y - 3]);
      poly(ctx, c, [-7, y - 3], [-4, y - 14], [4, y - 14], [7, y - 3]);
      poly(ctx, '#ffffff39', [-5, y - 8], [-3.5, y - 13], [3, y - 13], [0, y - 11]);
      line(ctx, l.trim, 2.1, [-6, y - 5], [0, y - 4], [6, y - 5]);
      oval(ctx, -5, y - 5, 2, 2.3, '#c58035');
      oval(ctx, -5.4, y - 5.6, 1, 1.27, '#fff7ae');
      break;
    case 'crown':
      poly(ctx, '#f2c84e', [-7, y - 4], [-8, y - 12], [-3, y - 8], [0, y - 14], [3, y - 8], [8, y - 12], [7, y - 4]);
      break;
    case 'horns':
      poly(ctx, l.trim, [-6, y - 4], [-13, y - 14], [-9, y - 2]);
      poly(ctx, l.trim, [6, y - 4], [13, y - 14], [9, y - 2]);
      break;
    case 'halo':
      ctx.strokeStyle = '#ffe9a0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, y - 13, 9, 3, 0, 0, 6.283);
      ctx.stroke();
      break;
    case 'flower':
      for (let i = 0; i < 5; i++) oval(ctx, -6 + i * 3, y - 6 - (i % 2) * 2, 2.6, 2.6, ['#f08ab0', '#ffd76a', '#fff'][i % 3]);
      break;
    case 'cap':
      oval(ctx, 1, y - 4, 9.8, 5.8, '#291f35');
      oval(ctx, 1, y - 4, 9, 5, c);
      line(ctx, l.trim, 1.7, [-7, y - 2.5], [0, y - 1.5], [8, y - 2.8]);
      oval(ctx, -2, y - 6, 3, 1.2, '#ffffff50', -0.35);
      break;
  }
}
function drawCowFolk(l, bob, t, watch) {
  const hide = '#f0eadb',
    ink = '#2c2127';
  const tail = -18 + Math.sin(t * 4.8) * 3;
  line(ctx, ink, 3, [-7, -4], [tail, -2], [tail - 1, 5]);
  line(ctx, hide, 1.5, [-7, -4], [tail, -2], [tail - 1, 5]);
  oval(ctx, tail, 6, 2.3, 3, ink, 0.22);
  for (const side of [-1, 1]) {
    oval(ctx, side * 6, 8, 4.5, 5.6, ink);
    oval(ctx, side * 6, 6, 3.2, 4, hide);
  }
  oval(ctx, 0, 0, 13, 11.5, ink);
  oval(ctx, 0, 0, 11.5, 10 + 0.39 * bob, hide);
  oval(ctx, -5, 2, 4.5, 5, '#51483f');
  line(ctx, '#ba4325', 3, [-9, -8], [0, -6], [9, -8]);
  oval(ctx, 0, -4, 3, 3.6, l.trim);
  oval(ctx, 0, -5, 2.2, 2.1, '#ffc24e');
  ctx.save();
  ctx.translate(2.5 * watch, bob);
  ctx.rotate(0.17 * watch + 0.08 * Math.sin(t * 2));
  for (const s of [-1, 1]) {
    const tilt = s * (0.14 + 0.3 * Math.sin(t * 3 + s));
    oval(ctx, s * 10, -15, 6.7, 3, ink, tilt);
    oval(ctx, s * 10, -15, 4.8, 1.8, '#ea9d8b', tilt);
    poly(ctx, '#e8dcc0', [s * 7, -20], [s * 11, -27], [s * 4, -22]);
  }
  oval(ctx, 0, -15, 10, 9, ink);
  oval(ctx, 0, -15, 9, 8, hide);
  oval(ctx, -4, -16, 4.5, 5, '#674737');
  const chew = 0.56 * Math.sin(t * 7);
  oval(ctx, 0, -11 + chew, 7.8, 5.3, ink);
  oval(ctx, 0, -11 + chew, 7, 4.5, '#e9a496');
  for (const s of [-1, 1]) {
    oval(ctx, s * 3, -11 + chew, 1, 1.1, '#8c5049');
    oval(ctx, s * 3, -17, 2.4, 2.5, hide);
    oval(ctx, s * 3 + watch, -17, 1.35, Math.sin(t * 2) > 0.99 ? 0.25 : 1.75, ink);
  }
  line(ctx, '#50933d', 1.7, [5, -10], [12, -6 + chew * 4], [17, -8 + chew * 4]);
  drawSmallHat(l, -4);
  ctx.restore();
}

// ---- The portrait in a conversation -----------------------------------------------------------------------------------
// Fills a box of w by h. mouth: 0 closed to 1 wide open. seed: so that not everybody blinks together.
export function paintPortrait(g, p, t, mouth, w, h) {
  const l = lookOf(p),
    s = w / 200,
    nod = Math.sin(t * 1.7) * 2 + mouth * 2.5,
    tilt = Math.sin(t * 0.8) * 0.02 + Math.sin(t * 5.3) * 0.012 * (mouth > 0 ? 1 : 0),
    blink = Math.sin(t * 0.9 + p.name.length) > 0.985 || Math.sin(t * 2.3 + p.name.length) > 0.995;
  const back = g.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.5, w * 0.8);
  back.addColorStop(0, (l.aura || l.coat) + 'cc');
  back.addColorStop(1, '#0a0c14');
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  // Drifting motes behind.
  for (let i = 0; i < 14; i++) {
    const k = (t * 0.06 + i * 0.137) % 1;
    g.globalAlpha = 0.35 * Math.sin(k * 3.14);
    oval(g, ((i * 61) % 200) * s + Math.sin(t + i) * 6, h * (1 - k), 2 * s, 2 * s, l.aura || l.trim);
  }
  g.globalAlpha = p.ghost ? 0.75 : 1;
  g.save();
  g.translate(w / 2, h * 0.56);
  g.scale(s, s);
  g.lineJoin = g.lineCap = 'round';
  if (l.face === 'cow') paintCow(g, t, mouth, nod, blink, l);
  else {
    if (l.style === 'long' || l.style === 'wild') {
      oval(g, 0, 8 + nod, l.style === 'wild' ? 58 : 50, 66, l.hair);
      if (l.style === 'wild')
        for (let i = 0; i < 9; i++)
          poly(g, l.hair, [-50 + i * 12, -30 + nod], [-62 + i * 15, -66 + nod - (i % 3) * 8], [-36 + i * 12, -38 + nod]);
    }
    if (l.style === 'braids')
      for (const q of [-1, 1]) for (let i = 0; i < 6; i++) oval(g, q * (41 + i), 4 + i * 15 + nod, 9, 9, i % 2 ? l.hair : l.trim);
    paintShoulders(g, l, t);
    if (l.royal) mantle(g, l.royal, Math.sin(t * 1.7) * 1.5);
    g.save();
    g.translate(0, nod);
    g.rotate(tilt);
    paintHead(g, l, t, mouth, blink);
    g.restore();
  }
  g.restore();
  g.globalAlpha = 1;
  const shade = g.createLinearGradient(0, h * 0.7, 0, h);
  shade.addColorStop(0, '#0a0c1400');
  shade.addColorStop(1, '#0a0c14cc');
  g.fillStyle = shade;
  g.fillRect(0, h * 0.7, w, h * 0.3);
}
function paintShoulders(g, l, t) {
  const breath = Math.sin(t * 1.7) * 1.5;
  poly(g, l.skin, [-15, 30], [15, 30], [18, 66], [-18, 66]);
  g.fillStyle = l.coat;
  g.beginPath();
  g.moveTo(-98, 120);
  g.quadraticCurveTo(-92, 64 - breath, -34, 54 - breath);
  g.lineTo(0, 74);
  g.lineTo(34, 54 - breath);
  g.quadraticCurveTo(92, 64 - breath, 98, 120);
  g.closePath();
  g.fill();
  g.strokeStyle = l.trim;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-36, 53 - breath);
  g.lineTo(0, 78);
  g.lineTo(36, 53 - breath);
  g.moveTo(0, 78);
  g.lineTo(0, 120);
  g.stroke();
  if (l.hat === 'helm' || l.plate)
    for (const q of [-1, 1]) {
      oval(g, q * 66, 78 - breath, 30, 21, l.hatColor || '#98a4b4', q * 0.3);
      oval(g, q * 66, 73 - breath, 24, 11, '#ffffff33', q * 0.3);
    }
}
function paintHead(g, l, t, mouth, blink) {
  const skull = l.face === 'skull',
    skin = skull ? '#e4ddc8' : l.skin,
    drop = mouth * 7;
  for (const q of [-1, 1]) oval(g, q * 37, 2, 7, 11, skin);
  g.fillStyle = skin;
  g.beginPath();
  g.moveTo(-36, -14);
  g.bezierCurveTo(-38, -58, 38, -58, 36, -14);
  g.bezierCurveTo(38, 18, 22, 40 + drop, 0, 42 + drop);
  g.bezierCurveTo(-22, 40 + drop, -38, 18, -36, -14);
  g.fill();
  // The shaded side of the face.
  g.fillStyle = '#0000001c';
  g.beginPath();
  g.moveTo(8, -50);
  g.bezierCurveTo(40, -50, 38, 20, 12, 41 + drop);
  g.bezierCurveTo(30, 10, 24, -30, 8, -50);
  g.fill();
  const look = Math.sin(t * 0.7) * 2.2;
  for (const q of [-1, 1]) {
    const x = q * 15;
    if (skull) {
      oval(g, x, -6, 9.5, 11, '#14181c');
      g.shadowColor = g.fillStyle = l.aura || '#8fffe0';
      g.shadowBlur = 12;
      oval(g, x + look * 0.6, -5, 3.2, 3.6, l.aura || '#8fffe0');
      g.shadowBlur = 0;
      continue;
    }
    if (l.face === 'patch' && q === 1) {
      oval(g, x, -5, 12, 10, '#1c1620');
      g.strokeStyle = '#1c1620';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x - 6, -12);
      g.lineTo(-34, -34);
      g.moveTo(x + 8, -10);
      g.lineTo(36, -20);
      g.stroke();
      continue;
    }
    if (blink) {
      g.strokeStyle = '#4b3022';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(x, -8, 8, 0.4, 2.74);
      g.stroke();
    } else {
      oval(g, x, -5, 8.5, 6.2, '#fdfaf2');
      oval(g, x + look, -5, 4.2, 5, l.eyes || '#5a3d24');
      oval(g, x + look, -5, 2, 2.6, '#14100e');
      oval(g, x + look + 1.4, -7, 1.2, 1.2, '#fff');
      if (l.royal) {
        g.beginPath();
        g.moveTo(x - 7 * q, -8);
        g.quadraticCurveTo(x, -14, x + 10 * q, -10);
        g.lineTo(x + 8 * q, -5);
        g.strokeStyle = '#452738';
        g.lineWidth = 1.7;
        g.stroke();
        oval(g, x + q * 4, 4, 7, 2.2, '#b9526342');
      }
    }
    g.strokeStyle = l.hair;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x - 10, -17 + q * 1.5 - mouth * 2);
    g.quadraticCurveTo(x, -22 - mouth * 2.5, x + 10, -17 - q * 1.5 - mouth * 2);
    g.stroke();
  }
  if (skull) poly(g, '#14181c', [-4, 14], [0, 5], [4, 14]);
  else {
    g.strokeStyle = '#0000003a';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(1, -4);
    g.lineTo(5, 10);
    g.lineTo(-2, 12);
    g.stroke();
  }
  if (l.beard) {
    g.fillStyle = l.beard;
    g.beginPath();
    g.moveTo(-35, 4);
    g.quadraticCurveTo(-30, 20, -14, 18);
    g.quadraticCurveTo(0, 12, 14, 18);
    g.quadraticCurveTo(30, 20, 35, 4);
    g.quadraticCurveTo(36, 50 + drop, 0, (l.longBeard ? 92 : 60) + drop);
    g.quadraticCurveTo(-36, 50 + drop, -35, 4);
    g.fill();
  }
  // Mouth: opens and closes while talking.
  if (l.royal) {
    g.beginPath();
    g.moveTo(-11, 22);
    g.quadraticCurveTo(0, 24 - mouth * 9, 11, 22);
    g.quadraticCurveTo(0, 28 + mouth * 12, -11, 22);
    g.fillStyle = '#783746';
    g.fill();
    g.strokeStyle = '#57263c';
    g.lineWidth = 1.2;
    g.stroke();
  } else oval(g, 0, 25 + drop * 0.3, 10 - mouth * 2, 1.6 + mouth * 8, '#4a1c1c');
  if (mouth > 0.3 && !l.royal) oval(g, 0, 21 + drop * 0.3, 7, 2, '#f6efe2');
  if (skull) for (let i = -3; i < 4; i++) oval(g, i * 4, 20, 1.7, 3, '#cfc6ac');
  if (l.face === 'scar') {
    g.strokeStyle = '#a65a4c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-26, -24);
    g.lineTo(-12, 16);
    g.stroke();
  }
  if (l.face === 'glasses') {
    g.strokeStyle = '#d9b458';
    g.lineWidth = 2.6;
    for (const q of [-1, 1]) {
      g.beginPath();
      g.arc(q * 15, -5, 12, 0, 6.283);
      g.stroke();
      oval(g, q * 15 - 4, -9, 4, 2, '#ffffff55', -0.6);
    }
    g.beginPath();
    g.moveTo(-3, -5);
    g.lineTo(3, -5);
    g.stroke();
  }
  if (l.face === 'mask' || l.face === 'moth') {
    poly(g, l.trim, [-36, -20], [0, -14], [36, -20], [30, 6], [10, 10], [0, 2], [-10, 10], [-30, 6]);
    for (const q of [-1, 1]) oval(g, q * 15, -5, 7, blink ? 1 : 4.6, '#181420', q * 0.2);
    if (l.face === 'moth')
      for (const q of [-1, 1]) line(g, l.trim, 3, [q * 8, -44], [q * 22, -72], [q * 36, -78 + Math.sin(t * 3) * 3]);
  }
  paintHair(g, l);
  if (l.royal) diadem(g, l.royal, t);
  else paintHat(g, l, t);
}
function line(g, color, width, ...points) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
}
function paintHair(g, l) {
  if (l.style === 'bald' || l.hat === 'hood' || l.hat === 'helm') return;
  g.fillStyle = l.hair;
  g.beginPath();
  g.moveTo(-39, -4);
  g.bezierCurveTo(-48, -66, 48, -68, 39, -4);
  g.quadraticCurveTo(34, -30, 12, -34);
  g.quadraticCurveTo(-18, -38, -30, -24);
  g.quadraticCurveTo(-36, -16, -39, -4);
  g.fill();
  if (l.style === 'bun') oval(g, 0, -62, 17, 15, l.hair);
  line(g, '#ffffff22', 4, [-24, -42], [-4, -50], [18, -46]);
}
function paintHat(g, l, t) {
  const c = l.hatColor || l.coat;
  if (l.hat === 'helm') {
    const m = l.hatColor || '#aab6c4';
    g.fillStyle = m;
    g.beginPath();
    g.moveTo(-43, 2);
    g.bezierCurveTo(-50, -74, 50, -74, 43, 2);
    g.lineTo(31, -2);
    g.quadraticCurveTo(28, -26, 0, -26);
    g.quadraticCurveTo(-28, -26, -31, -2);
    g.closePath();
    g.fill();
    poly(g, m, [-5, -28], [5, -28], [4, 8], [-4, 8]);
    line(g, '#ffffff55', 4, [-26, -42], [-6, -54]);
    poly(g, l.coat, [-6, -56], [0, -86], [30, -70], [10, -54]);
  }
  if (l.hat === 'hood') {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-50, 62);
    g.bezierCurveTo(-64, -40, -34, -78, 0, -82);
    g.bezierCurveTo(34, -78, 64, -40, 50, 62);
    g.lineTo(34, 34);
    g.bezierCurveTo(44, -30, 24, -46, 0, -48);
    g.bezierCurveTo(-24, -46, -44, -30, -34, 34);
    g.closePath();
    g.fill();
    g.strokeStyle = l.trim;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-34, 34);
    g.bezierCurveTo(-44, -30, -24, -46, 0, -48);
    g.bezierCurveTo(24, -46, 44, -30, 34, 34);
    g.stroke();
  }
  if (l.hat === 'wide') {
    oval(g, 0, -34, 70, 13, c);
    poly(g, c, [-34, -36], [-24, -82], [26, -82], [34, -36]);
    poly(g, l.trim, [-33, -42], [-31, -52], [31, -52], [33, -42]);
  }
  if (l.hat === 'cap') {
    oval(g, 4, -44, 44, 19, c, -0.12);
    poly(g, l.trim, [24, -56], [58, -86], [38, -48]);
  }
  if (l.hat === 'crown') {
    poly(g, '#f2c84e', [-36, -34], [-42, -70], [-20, -52], [0, -80], [20, -52], [42, -70], [36, -34]);
    for (const x of [-22, 0, 22]) oval(g, x, -42, 4, 5, '#d8415a');
  }
  if (l.hat === 'horns')
    for (const q of [-1, 1]) poly(g, l.trim, [q * 24, -42], [q * 46, -62], [q * 50, -98], [q * 62, -58], [q * 38, -30]);
  if (l.hat === 'halo') {
    g.shadowColor = '#ffe9a0';
    g.shadowBlur = 18;
    g.strokeStyle = '#ffe9a0';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(0, -70 + Math.sin(t * 2) * 2, 40, 10, 0, 0, 6.283);
    g.stroke();
    g.shadowBlur = 0;
  }
  if (l.hat === 'flower')
    for (let i = 0; i < 9; i++) {
      const x = -36 + i * 9,
        y = -34 - Math.sin((i / 8) * 3.14) * 20;
      oval(g, x, y, 8, 8, ['#f08ab0', '#ffd76a', '#fff4f0', '#b98aff'][i % 4]);
      oval(g, x, y, 3, 3, '#e79a2a');
    }
}
function paintCow(g, t, mouth, nod, blink, l) {
  oval(g, 0, 112, 96, 66, '#f0eadb');
  oval(g, -50, 110, 34, 30, '#51483f');
  g.translate(0, nod);
  for (const q of [-1, 1]) {
    oval(g, q * 56, -14, 22, 11, '#51483f', q * 0.4 + Math.sin(t * 3) * 0.1);
    poly(g, '#e8dcc0', [q * 26, -44], [q * 46, -84], [q * 40, -40]);
  }
  oval(g, 0, -6, 46, 48, '#f0eadb');
  oval(g, 20, -20, 20, 24, '#51483f');
  for (const q of [-1, 1]) {
    oval(g, q * 19, -10, 7, blink ? 1 : 8, '#1c120c');
    if (!blink) oval(g, q * 19 + 2, -13, 2.4, 2.4, '#fff');
  }
  oval(g, 0, 32 + mouth * 3, 37, 23 + mouth * 5, '#e2b3ad');
  for (const q of [-1, 1]) oval(g, q * 13, 26, 4, 5, '#8c5a56');
  oval(g, Math.sin(t * 7) * 4 * (mouth > 0 ? 1 : 0), 42 + mouth * 3, 15, 1.6 + mouth * 7, '#4a1c1c');
  paintHat(g, l, t);
}
