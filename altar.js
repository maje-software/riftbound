// The Black Altar · close-up duel. The campaign and the duel share models, rigging and shaders.
import { startHunt } from './duel.js';
import { g, C, ready, clamp, step, gem, path, text } from './stage.js';
import { playDeath } from './src/audio/deathAudio.js';
import { begin, tick, input, dt, spells, hints, cooldown, phaseNames, life, gap } from './ritual.js';
import { scene } from './chancel.js';

const film = location.search === '?film',
  nav = document.querySelector('nav');
const { min, max, abs, sin, PI } = Math;
const bg = new Image(),
  parchment = '#f6e8ce',
  brass = '#c5a16b',
  jade = '#96dac0',
  red = '#f5ae83',
  base = '#0b1013';
let s,
  active = false,
  muted = false,
  ac,
  bus,
  clock = 0,
  acc = 0,
  sc = 1,
  hover = -1,
  quality = 5,
  lastDraw = 0;
const held = new Set(),
  buttons = new Map();
function sound(n, v, r, p) {
  if (film) window.score.push([s.t, n, v, r, p]);
  else if (ac && !muted) playDeath(ac, bus, n, ac.currentTime, v, r);
}
function reset(mode) {
  held.clear();
  s = begin(sound, mode === 'watch');
  active = mode !== 'idle';
  acc = 0;
  if (mode === 'watch') clock = 0;
}
function size() {
  const w = C.getBoundingClientRect().width;
  sc = film ? 1 : clamp(Math.ceil((w * devicePixelRatio) / 160) / 8, 1, 1.875);
  C.width = 1280 * sc;
  C.height = 720 * sc;
}
const magic = [
  'M-10 9Q-16 0 -1 -7L13 -12L6 -5Q17 -7 14 4L9 1Q6 14 -5 13L0 10Q-8 10 -7 3L-1 5L4 0L0 -3L-6 -1Z',
  'M-13 12L-15 -6L-6 8L-6 13ZM-3 12L-1 -15L4 6L2 12ZM6 13L7 5L15 -9L12 12Z',
  'M-11 0Q-14 -13 0 -13Q14 -13 11 0L8 5L5 5L4 11L2 12L1 8L0 13L-2 12L-3 8L-4 12L-6 11L-6 5L-9 4ZM-8 -3L-7 2L-2 1L-2 -2ZM8 -3L2 -2L2 1L7 2ZM-1 5L1 5L0 2Z',
  'M-13 11L5 -12L7 -12L-8 13ZM-6 -13Q11 -14 15 5Q6 -9 -10 -8ZM7 5L10 10L7 15L4 10Z',
  'M-14 9Q-8 4 -10 -3L0 -15L10 -3Q9 4 14 9L3 13L8 3L0 -6L-8 3L-3 13ZM-5 1L-1 2L-2 5ZM5 1L2 5L1 2Z',
  'M-14 -7L-6 -1L0 -14L6 -1L14 -7L10 7L-10 7ZM0 -4L-3 2L0 5L3 2ZM-10 10L10 10L7 13L-7 13Z',
  'M-14 0L0 -14L14 0L0 14ZM-8 0L0 9L8 0L0 -9ZM-4 0L0 -5L4 0L0 5Z',
].map((a) => new Path2D(a));
function crest(i, x, y, sz, c) {
  g.save();
  g.translate(x, y);
  g.scale(sz, sz);
  g.fillStyle = c;
  g.fill(magic[i], 'evenodd');
  g.restore();
}
function line(x, y, w, c = brass, h = 1) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function shadow(top, h, flip) {
  const a = g.createLinearGradient(0, top, 0, top + (flip ? -h : h));
  a.addColorStop(0, '#060a0efd');
  a.addColorStop(0.48, '#080d11d6');
  a.addColorStop(1, '#080e1400');
  g.fillStyle = a;
  g.fillRect(0, top, 1280, flip ? -h : h);
}
function tracker(s, left) {
  const hp = left ? s.hp : s.bhp,
    total = left ? 100 : life,
    ink = left ? jade : red;
  const pos = (n) => (left ? n : 1280 - n);
  const end = left ? 'left' : 'right',
    opposite = left ? 'right' : 'left';
  g.save();
  if (!left) {
    g.translate(1280, 0);
    g.scale(-1, 1);
  }
  path(
    [
      [67, 51],
      [419, 51],
      [409, 67],
      [67, 67],
    ],
    '#0b1015',
    '#a6885a',
    1.35,
  );
  const w = (hp / total) * 332;
  const grad = g.createLinearGradient(0, 54, 0, 64);
  grad.addColorStop(0, left ? '#82bea3' : '#d4896e');
  grad.addColorStop(1, left ? '#257465' : '#922f2e');
  if (w > 0) line(76, 54, w, grad, 10);
  if (!left) for (const k of [0.3, 0.65]) line(76 + 332 * k, 52, 2, '#23170e', 14);
  path(
    [
      [28, 53],
      [56, 21],
      [84, 53],
      [56, 85],
    ],
    '#0c1418',
    '#9b784a',
    1.45,
  );
  path(
    [
      [33, 53],
      [56, 27],
      [79, 53],
      [56, 79],
    ],
    left ? '#17352e' : '#3b2023',
    brass,
    0.8,
  );
  crest(left ? 2 : 6, 56, 53, 1, ink);
  g.restore();
  text(left ? 'Necromancer' : 'NULL', pos(91), 42, 23, parchment, 'Title', 1.3, end);
  text(hp + '  /  ' + total, pos(410), 41, 17, parchment, 'Body', 1, opposite);
  if (left) {
    text(
      s.evade > 0 ? 'Evade   ·   ' + s.evade.toFixed(1) + 's' : 'Evade ready',
      pos(91),
      88,
      16,
      s.evade > 0 ? brass : jade,
      'Body',
      1,
      end,
    );
  } else {
    text(
      'Phase ' + ['', 'I', 'II', 'III'][s.phase] + '   ·   ' + phaseNames[s.phase],
      pos(91),
      88,
      16,
      red,
      'Body',
      1,
      end,
    );
  }
}
function hotbar(s) {
  for (let i = 0; i < 6; i++) {
    const x = 286 + 142 * i,
      y = 617,
      cd = s.cd[i],
      used = s.cast?.id === i,
      on = used || hover === i;
    const col = i === 5 ? '#eaca88' : i === 3 ? '#efac87' : i === 1 ? '#ead6b9' : jade;
    g.save();
    g.translate(x, y);
    path(
      [
        [-66, -24],
        [56, -24],
        [68, -12],
        [68, 13],
        [57, 24],
        [-66, 24],
      ],
      on ? '#29403b' : '#0c1519',
      on ? col : '#7c684e',
      on ? 1.7 : 1,
    );
    const a = g.createLinearGradient(-60, -18, -28, 16);
    a.addColorStop(0, col + '39');
    a.addColorStop(1, col + '08');
    path(
      [
        [-62, -19],
        [-24, -19],
        [-24, 19],
        [-62, 19],
      ],
      a,
      '#785f40',
      0.85,
    );
    crest(i, -43, 0, 1, col);
    text(spells[i], 19, 6, 16, cd > 0.01 && !used ? '#bab2a1' : parchment, 'Body', 0.12);
    if (cd > 0.045) {
      g.fillStyle = '#020508b5';
      g.fillRect(-62, -19, 38, 38);
      text(cd.toFixed(1), -43, 7, 19, '#fff2d6', 'Body');
      line(-65, 22, 120 * (1 - cd / cooldown[i]), col, 1.7);
    }
    if (!film) {
      path(
        [
          [-69, -30],
          [-45, -30],
          [-45, -12],
          [-69, -12],
        ],
        base,
        brass,
        0.8,
      );
      text(i ? String(i + 1) : 'J', -57, -16, 14, parchment, 'Body', 0.6);
    }
    g.restore();
  }
}
function hud() {
  shadow(0, 150, false);
  shadow(720, 193, true);
  tracker(s, true);
  tracker(s, false);
  text('RIFTBOUND', 643, 32, 16, '#dbbd8d', 'Title', 5.9);
  text('The Black Altar', 640, 68, 31, parchment, 'Title', 1.3);
  for (const sign of [-1, 1]) {
    line(640 + sign * 84, 26, sign * 91, '#bb9868');
    gem(640 + sign * 84, 26, 3.1, brass);
  }
  const a = s.attack;
  let cue = '',
    ink = parchment;
  if (!active) {
    cue = 'Move or cast to begin     ·     Hold J for Soulbolt';
  }
  if (a?.ring && !a.resolved) {
    cue = a.r > 0 && gap(s) ? 'Fracture   ·   Clear passage' : 'Reality Fracture   ·   Evade the wave';
    ink = gap(s) && a.r > 0 ? jade : red;
  } else if (a && !a.ring && !a.resolved) {
    const safe = abs(s.x - a.x) >= 109 + 6 * s.phase;
    cue = 'Gravity Well   ·   ' + (safe ? 'Clear' : 'Move away') + '   ' + (a.duration - a.age).toFixed(1) + ' s';
    ink = safe ? jade : red;
  } else if (active && !s.end && s.t - s.phaseTime < 1.53) {
    cue = phaseNames[s.phase];
    ink = red;
  }
  if (!s.end && hover >= 0 && !a) {
    cue = hints[hover];
    ink = parchment;
  }
  if (cue) {
    const grad = g.createLinearGradient(360, 0, 920, 0);
    grad.addColorStop(0, '#090c0e00');
    grad.addColorStop(0.22, '#090c0edc');
    grad.addColorStop(0.78, '#090c0edc');
    grad.addColorStop(1, '#090c0e00');
    g.fillStyle = grad;
    g.fillRect(360, 542, 560, 37);
    text(cue, 640, 566, 20, ink, 'Body', 0.84);
  }
  if (s.end) {
    const u = step(s.t - s.end, 0.18, 0.8);
    g.save();
    g.globalAlpha = u;
    const won = s.bhp === 0;
    const gradient = g.createLinearGradient(348, 0, 932, 0);
    gradient.addColorStop(0, '#070b0f00');
    gradient.addColorStop(0.25, '#070b0fdf');
    gradient.addColorStop(0.75, '#070b0fdf');
    gradient.addColorStop(1, '#070b0f00');
    g.fillStyle = gradient;
    g.fillRect(348, 267, 584, 109);
    text(won ? 'NULL vanquished' : 'The altar claims you', 640, 320, 31, parchment, 'Title', 1.1);
    text(film ? 'T H E   B L A C K   A L T A R' : 'Press R to restart', 640, 353, 17, brass, 'Body', 1.5);
    g.restore();
  }
  hotbar(s);
  if (film) {
    text(s.end ? 'The Pale Exile' : s.action || 'Necromancer', 640, 688, 23, parchment, 'Title', 2.5);
    for (const i of [-1, 1]) {
      line(640 + i * 155, 680, i * 83, brass);
      gem(640 + i * 155, 680, 3, brass);
    }
  } else {
    if (s.demo && !s.end) text('REPLAY', 111, 626, 17, brass, 'Body', 2.9);
  }
}
function render() {
  g.setTransform(sc, 0, 0, sc, 0, 0);
  g.save();
  if (film) {
    const z =
      1 + 0.042 * step(s.t, 0.08, 3.7) * (1 - step(s.t, 4, 7)) + 0.031 * step(s.t, 12, 16) * (1 - step(s.t, 19, 21));
    g.translate(640, 329);
    g.scale(z, z);
    g.translate(-640, -329);
  }
  scene(bg, s, clock, film ? 7 : quality, film);
  g.restore();
  hud();
  if (film && s.t > 23.46) {
    g.fillStyle = 'rgba(4,7,10,' + step(s.t, 23.46, 24) + ')';
    g.fillRect(0, 0, 1280, 720);
  }
}
function wake() {
  if (!window.AudioContext) return;
  if (!ac) {
    ac = new AudioContext();
    bus = ac.createGain();
    bus.gain.value = 0.82;
    bus.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
}
function act(id) {
  if (id === 'hunt') {
    location.hash = 'starfang';
    location.reload();
    return;
  }
  wake();
  if (id === 'sound') {
    muted = !muted;
    if (bus) bus.gain.value = muted ? 0 : 0.82;
    buttons.get('sound').textContent = 'M   Sound ' + (muted ? 'off' : 'on');
    return;
  }
  if (id === 'watch' || id === 'retry') {
    reset(id === 'watch' ? 'watch' : 'idle');
    return;
  }
  if (s.demo || s.end) reset('fight');
  active = true;
  if (['0', 'left', 'right'].includes(id)) held.add(id);
  if (id !== 'left' && id !== 'right') input(s, id);
}
function install() {
  C.setAttribute(
    'aria-label',
    'Necromancer versus NULL. A and D move. Space evades. Hold J for Soulbolt or press 2 through 6 for other spells.',
  );
  for (let i = 0; i < 6; i++) {
    const b = document.createElement('button');
    b.className = 'spell';
    b.title = spells[i] + ' · ' + hints[i];
    b.setAttribute('aria-label', spells[i]);
    b.style.left = (218 + 142 * i) / 12.8 + '%';
    b.onpointerenter = () => (hover = i);
    b.onpointerleave = () => (hover = -1);
    b.onfocus = () => (hover = i);
    b.onblur = () => (hover = -1);
    command(b, String(i));
    nav.parentNode.append(b);
  }
  for (const [id, label] of [
    ['left', 'A   Left'],
    ['right', 'D   Right'],
    ['dodge', 'Space   Evade'],
    ['retry', 'R   Restart'],
    ['watch', 'P   Watch'],
    ['sound', 'M   Sound on'],
    ['hunt', 'Starfang   ›'],
  ]) {
    const b = document.createElement('button');
    b.textContent = label;
    command(b, id);
    nav.append(b);
  }
  const keys = {
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    Space: 'dodge',
    ShiftLeft: 'dodge',
    KeyJ: '0',
    KeyP: 'watch',
    KeyR: 'retry',
    KeyM: 'sound',
  };
  for (let i = 0; i < 6; i++) keys['Digit' + (i + 1)] = keys['Numpad' + (i + 1)] = String(i);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || !keys[e.code]) return;
    e.preventDefault();
    if (!e.repeat) act(keys[e.code]);
  });
  addEventListener('keyup', (e) => held.delete(keys[e.code]));
  addEventListener('blur', () => held.clear());
  document.addEventListener('visibilitychange', () => {
    held.clear();
    if (ac) document.hidden ? ac.suspend() : ac.resume();
  });
}
function command(b, id) {
  b.dataset.key = id;
  buttons.set(id, b);
  b.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    act(id);
  };
  b.onclick = (e) => {
    if (e.detail === 0) act(id);
  };
  b.onlostpointercapture = () => held.delete(id);
  b.onpointerup = b.onpointercancel = () => held.delete(id);
}
async function altar() {
  document.body.className = 'altar';
  bg.src = globalThis.assets?.chapel || '/chapel.jpg';
  await Promise.all([ready, bg.decode()]);
  size();
  reset(film ? 'watch' : 'idle');
  if (film) {
    window.duration = 24;
    window.score = [];
    window.renderShot = (n, fps) => {
      const target = n / fps;
      if (target < s.t - dt) {
        window.score = [];
        reset('watch');
      }
      while (s.t + dt * 0.49 < target) tick(s);
      clock = s.t;
      render();
    };
    return;
  }
  install();
  addEventListener('resize', size);
  let last = performance.now(),
    cost = 0,
    frames = 0;
  function loop(now) {
    const seconds = clamp((now - last) / 1000, 0, 0.106);
    last = now;
    clock += seconds;
    if (active) {
      acc += seconds;
      while (acc >= dt) {
        tick(s, +held.has('right') - +held.has('left'), held.has('0'));
        acc -= dt;
      }
      if (s.demo && s.end && s.t > s.end + 3.4) reset('idle');
    }
    if (active || now - lastDraw > 32) {
      lastDraw = now;
      const n = performance.now();
      render();
      cost += performance.now() - n;
      if (++frames === 24) {
        if (cost / frames > 26 && quality > 3) quality--;
        else if (cost / frames < 13 && quality < 6) quality++;
        frames = cost = 0;
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
if (location.hash === '#starfang') await startHunt();
else await altar();
