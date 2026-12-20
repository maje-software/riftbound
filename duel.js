import { drawFighter } from './src/render/forgeArt.js';
// Cast the same shaded pose along the backstep without four extra passes through the mesh.
const echo = document.createElement('canvas');
echo.width = 500;
echo.height = 460;
const echoBrush = echo.getContext('2d');
// The Moon Hunt — independent close-up combat test. The replay is driven by timed inputs to the same simulation.
import {
  g,
  C,
  actor,
  ready,
  back,
  cream,
  colors,
  gem,
  flash,
  text,
  halo,
  arrow,
  floor,
  step,
  ease,
  clamp,
  dust,
  path,
  impact,
  lerp,
} from './stage.js';
import { playDuel } from './src/audio/duelSounds.js';
const film = location.search === '?film',
  nav = document.querySelector('nav');
const { sin, cos, PI, abs, max, min } = Math;
let ac,
  gain,
  t,
  kind,
  war,
  h,
  w,
  bolts,
  hits,
  steps,
  held = new Set(),
  over,
  events,
  script,
  offset = 0,
  demonstration = true,
  muted = false,
  delay = 0;
const keys = {
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Space: 'attack',
  KeyJ: 'attack',
  KeyK: 'skill',
  ShiftLeft: 'skill',
  KeyR: 'reset',
  Tab: 'switch',
  KeyM: 'mute',
  KeyP: 'watch',
};
const wolfName = 'Starfang';
// Scale the back buffer with the window so fullscreen characters and type stay crisp.
let density = 1;
function sizeStage() {
  const w = C.getBoundingClientRect().width;
  const scale = film ? 1 : Math.max(1, Math.min(2, Math.ceil((w * devicePixelRatio) / 160) * 0.125));
  if (scale === density) return;
  density = scale;
  C.width = 1280 * scale;
  C.height = 720 * scale;
  echo.width = Math.ceil(500 * scale);
  echo.height = Math.ceil(460 * scale);
}
if (!film && location.hash === '#starfang') {
  sizeStage();
  addEventListener('resize', sizeStage);
}

window.score = [];
window.duration = 24;
function sound(c, v = 1, rate = 1, x = 640) {
  const pan = clamp((x - 640) / 1350, -0.45, 0.45);
  if (film) window.score.push([offset + t, c, v, rate, pan]);
  else if (ac && !muted) {
    const place = ac.createStereoPanner();
    place.pan.value = pan;
    place.connect(gain);
    const src = playDuel(ac, place, c, ac.currentTime, v, rate);
    if (src) src.onended = () => place.disconnect();
  }
}
function startAudio() {
  if (!ac) {
    ac = new AudioContext();
    gain = ac.createGain();
    gain.gain.value = 0.83;
    gain.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume();
}
function start(id, auto) {
  kind = id;
  war = id === 'warrior';
  t = 0;
  held.clear();
  over = 0;
  events = [];
  demonstration = auto;
  delay = 0;
  h = {
    x: war ? 306 : 270,
    hp: 100,
    attack: -8,
    guard: -8,
    evade: -8,
    hit: -8,
    run: 0,
    phase: 0,
    combo: 0,
    heavy: false,
  };
  w = { x: 972, hp: 100, hit: -8, wind: 0, snap: 0, run: 0, phase: 0, next: 1.28, push: 0, stun: 0, active: false };
  bolts = [];
  hits = [];
  steps = [];
  script = war
    ? [
        [0.34, 'right'],
        [1.07, 'stop'],
        [1.87, 'skill'],
        [2.53, 'right'],
        [2.84, 'stop'],
        [2.87, 'attack'],
        [3.73, 'attack'],
        [4.74, 'skill'],
        [5.35, 'right'],
        [5.69, 'stop'],
        [5.73, 'attack'],
        [6.87, 'attack'],
        [7.79, 'skill'],
        [8.36, 'right'],
        [8.59, 'stop'],
        [8.88, 'attack'],
        [9.98, 'attack'],
      ]
    : [
        [0.68, 'attack'],
        [1.75, 'skill'],
        [2.42, 'right'],
        [2.84, 'stop'],
        [2.97, 'attack'],
        [3.85, 'attack'],
        [4.57, 'skill'],
        [5.31, 'right'],
        [5.86, 'stop'],
        [5.96, 'attack'],
        [7.71, 'skill'],
        [8.24, 'right'],
        [8.31, 'attack'],
        [8.7, 'stop'],
        [9.81, 'attack'],
      ];
  controls();
}
function act(a) {
  if (a === 'stop') held.clear();
  if (a === 'left' || a === 'right') held.add(a);
  if (over) return;
  const age = t - h.attack;
  if (a === 'attack' && age > (war ? 0.65 : 0.82) && t - h.evade > 0.39 && t - h.guard > 0.48) {
    h.attack = t;
    h.resolved = false;
    h.guard = -8;
    h.combo = age > 2.4 ? 1 : h.combo + 1;
    h.heavy = h.combo === 3;
    if (h.heavy) h.combo = 0;
    if (!war) sound('draw', 1, 0.69, h.x);
  }
  if (a === 'skill' && t - max(h.guard, h.evade) > 1.44 && age > (war ? 0.28 : 0.44)) {
    if (war) h.guard = t;
    else {
      h.evade = t;
      h.launch = h.x;
      sound('swing', 0.6, 1.23, h.x);
    }
  }
}
function burst(x, y, c, mag = 1) {
  hits.push({ x, y, t, c, mag });
}
function damage(amount, type) {
  if (over) return;
  const x = w.x - 95;
  w.hp = max(0, w.hp - amount);
  w.hit = t;
  w.push = type === 'heavy' ? 379 : 172;
  burst(x, 402, type === 'parry' ? cream : colors[kind], type === 'heavy' ? 1.44 : 1);
  sound(type, 1, 0.94 + 0.047 * sin(t * 33), x);
  events.push([+t.toFixed(2), type, w.hp]);
  if (!w.hp) {
    over = t;
    w.snap = w.wind = w.run = 0;
    sound('down', 1, 1, w.x);
  }
}
function gait(o, dx, hero, dt) {
  o.run = lerp(o.run, clamp(abs(dx) / (dt * 153)), 1 - Math.exp(-dt * 21));
  const old = Math.floor(o.phase / PI);
  o.phase += dx * (hero ? 0.042 : -0.037);
  if (old !== Math.floor(o.phase / PI) && o.run > 0.13) {
    steps.push({ x: o.x, t, d: -Math.sign(dx) });
    sound(hero && war ? 'plate' : 'foot', hero ? 0.77 : 0.5, 1 + 0.045 * sin(t * 113), o.x);
  }
}
function update(dt) {
  t += dt;
  if (demonstration) while (script.length && script[0][0] <= t) act(script.shift()[1]);
  if (over) return;
  if (held.has('attack')) act('attack');
  if (held.has('skill')) act('skill');
  const age = t - h.attack,
    parry = t - h.guard,
    evade = t - h.evade;
  let old = h.x;
  h.x += dt * 281 * ((held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)) * (age < 0.31 ? 0.3 : 1);
  if (evade < 0.45) h.x = h.launch - 181 * step(evade, 0, 0.45);
  h.x = clamp(h.x, 155, min(w.x - 208, 852));
  gait(h, h.x - old, true, dt);
  if (!h.resolved && age < 2) {
    if (war && !h.swept && age > 0.082) {
      sound('swing', 1, h.heavy ? 0.79 : 1, h.x);
      h.swept = true;
    }
    if (war && age >= 0.184) {
      h.swept = false;
      h.resolved = true;
      if (w.x - h.x < 371) damage(h.heavy ? 23 : 14, h.heavy ? 'heavy' : 'clang');
    } else if (!war && age >= 0.36) {
      h.resolved = true;
      sound('loose', 1, h.heavy ? 0.87 : 1, h.x);
      sound('fly', 0.76, 1, h.x + 200);
      bolts.push({ x: h.x + 154, y: 378, heavy: h.heavy });
    }
  }
  for (const b of bolts) {
    b.x += dt * 1470;
    b.y += dt * 54;
    if (b.x >= w.x - 96) {
      b.spent = true;
      damage(b.heavy ? 22 : 14, 'pierce');
    }
  }
  bolts = bolts.filter((b) => !b.spent);
  if (over) return;
  old = w.x;
  w.x = min(1050, w.x + w.push * dt);
  w.push *= Math.exp(-dt * 6.9);
  let ageW = t - w.next;
  if (ageW >= 0 && !w.active) {
    w.active = true;
    w.origin = w.x;
    w.struck = false;
    sound('growl', 0.76, 1, w.x);
  }
  if (!w.active) {
    const reach = war ? 324 : 415;
    w.x += clamp(h.x + reach - w.x, -210 * dt, 144 * dt);
  } else {
    if (ageW >= 0.62 && !w.snarl) {
      sound('bite', 0.94, 1, w.x);
      w.snarl = true;
    }
    w.wind = step(ageW, 0, 0.61) * (1 - step(ageW, 0.62, 0.83));
    w.snap = step(ageW, 0.62, 0.86) * (1 - step(ageW, 0.92, 1.37));
    if (ageW >= 0.61 && ageW < 0.91) w.x -= dt * 663;
    if (ageW >= 0.87 && !w.struck) {
      w.struck = true;
      if (w.x - h.x < 309) {
        if (parry < 0.73) {
          burst(h.x + 92, 413, cream);
          damage(3, 'parry');
          w.push = 292;
        } else if (evade > 0.58) {
          h.hit = t;
          h.hp = max(0, h.hp - 26);
          burst(h.x + 47, 402, '#ff7254');
          sound('heavy', 0.65, 1.13, h.x);
          events.push([+t.toFixed(2), 'hurt', h.hp]);
          if (!h.hp) {
            over = t;
            sound('down', 0.84, 1, h.x);
          }
        } else burst(h.x + 60, 425, colors.ranger, 0.5);
      }
    }
    if (ageW > 0.94 && ageW < 1.58) w.x += dt * 213;
    if (ageW > 1.59) {
      w.next += 2.92;
      w.active = w.snarl = false;
    }
  }
  w.x = clamp(w.x, h.x + 208, 1064);
  gait(w, w.x - old, false, dt);
  steps = steps.filter((e) => t - e.t < 0.58);
  hits = hits.filter((e) => t - e.t < 0.68);
}
function bar(name, x, ratio, c, right) {
  const y = 73;
  g.save();
  g.translate(x, y);
  if (right) g.scale(-1, 1);
  path(
    [
      [-2, 0],
      [17, -12],
      [438, -12],
      [409, 12],
      [17, 12],
    ],
    '#0b1222',
    '#bc9457',
    1.6,
  );
  const width = ratio * 406;
  if (width > 0) {
    const grad = g.createLinearGradient(0, -7, 0, 8);
    grad.addColorStop(0, c);
    grad.addColorStop(1, c + '8c');
    path(
      [
        [10, 0],
        [19, -7],
        [17 + width, -7],
        [max(18, 4 + width), 7],
        [19, 7],
      ],
      grad,
    );
    g.fillStyle = '#fffbdb97';
    g.fillRect(19, -7, width, 2);
  }
  for (let i = 1; i <= 3; i++) {
    g.fillStyle = '#111b325f';
    g.fillRect(17 + 102 * i, -6, 2, 12);
  }
  gem(6, 0, 13, '#d1a660');
  gem(6, 0, 10, '#151627');
  gem(6, 0, 6, c);
  g.restore();
  text(name, x + (right ? -2 : 2), 48, 30, '#fff0d1', 'Title', 1, right ? 'right' : 'left');
  text(String(Math.round(100 * ratio)), x + (right ? -412 : 412), 48, 23, c, 'Body', 1, right ? 'left' : 'right');
}
function draw() {
  const guard = step(t - h.guard, 0, 0.109) * (1 - step(t - h.guard, 0.55, 0.83));
  const age = t - h.attack,
    evade = t - h.evade;
  const ageW = t - w.next,
    collapse = over ? step(t - over, 0, 0.61) : 0;
  const c = colors[kind],
    Y = 526;
  back(t);
  bar(war ? 'Warrior' : 'Ranger', 51, h.hp / 100, c, false);
  bar(wolfName, 1229, w.hp / 100, colors.wolf, true);
  // Three copper tongues repeat the guardian's silhouette in the boss crest.
  g.save();
  g.translate(1007, 35);
  for (const side of [-1, 1, 0]) {
    g.save();
    g.translate(side * 6, side ? 2 : 0);
    g.rotate(side * 0.74);
    g.scale(side ? 0.74 : 1, side ? 0.78 : 1);
    path(
      [
        [0, 12],
        [-6, 0],
        [0, -16],
        [6, 0],
      ],
      '#291925',
      '#e8ad58',
      1.35,
    );
    path(
      [
        [0, 7],
        [-3, 0],
        [0, -10],
        [3, 0],
      ],
      side ? '#e25528' : '#ffc352',
    );
    g.restore();
  }
  g.restore();
  text('BOSS', 971, 42, 18, '#edb66e', 'Body', 2.1, 'right');
  text('RIFTBOUND', 640, 44, 22, '#e8bd7a', 'Title', 4);
  text('The Moon Hunt', 640, 80, 25, '#fff1d1', 'Title', 0.5);
  const shake = hits.length ? clamp(1 - 6 * (t - hits.at(-1).t)) : 0;
  g.save();
  // Leave room for the sweeping flames and the Ranger's silks at the two limits of the arena.
  const pan = 34 * (1 - step(h.x, 155, 272)) - 116 * step(h.x, 275, 693);
  g.translate(shake * 6 * cos(139 * t) + pan, shake * 5 * sin(163 * t));
  floor(h.x, Y, 155, c, t);
  floor(w.x, Y, 181, colors.wolf, t);
  if (!over && ageW >= 0 && ageW < 0.89) {
    const end = w.origin - 480;
    const u = clamp(ageW / 0.76);
    g.save();
    const fade = g.createLinearGradient(end, 0, w.origin - 25, 0);
    fade.addColorStop(0, '#ff462ab3');
    fade.addColorStop(1, '#ff491211');
    g.globalAlpha = 0.7;
    path(
      [
        [end, Y],
        [end + 63, Y - 30],
        [w.origin, Y - 30],
        [w.origin, Y + 30],
        [end + 63, Y + 30],
      ],
      fade,
      '#ff9b73',
      2,
    );
    g.strokeStyle = '#ffd69c';
    g.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const x = lerp(w.origin - 50, end + 27, u) + i * 39;
      g.beginPath();
      g.moveTo(x + 18, Y - 16);
      g.lineTo(x, Y);
      g.lineTo(x + 18, Y + 16);
      g.stroke();
    }
    g.restore();
  }
  for (const e of steps) dust(e.x, Y, t - e.t, e.d);
  const lift = evade < 0.44 ? sin((evade / 0.44) * PI) : 0;
  if (lift > 0) halo(h.x + 60, Y - 111, 176, c, 0.25 * lift);
  const pose = {
    time: t,
    face:
      0.16 +
      (war ? 0.73 : 0.52) *
        (1 - 0.77 * h.run) *
        (1 - step(age, 0, war ? 0.11 : 0.26) * (1 - step(age, war ? 0.31 : 0.47, war ? 0.63 : 0.77))) *
        (1 - 0.76 * guard) +
      0.21 * collapse,
    phase: h.phase,
    run: over ? 0 : h.run,
    attack: age > (war ? 0.72 : 1) ? -1 : war ? age : age < 0.36 ? age / 3 : age - 0.24,
    heavy: h.heavy,
    guard,
    hit: clamp(1 - 5 * (t - h.hit)),
    elev: 0.23,
  };
  if (evade < 0.44) {
    echoBrush.setTransform(1, 0, 0, 1, 0, 0);
    echoBrush.clearRect(0, 0, echo.width, echo.height);
    echoBrush.setTransform(3.63 * density, 0, 0, 3.63 * density, 226 * density, 375 * density);
    drawFighter(echoBrush, kind, pose);
    for (let i = 1; i <= 3; i++) {
      g.save();
      g.globalAlpha = lift * (4 - i) * 0.075;
      g.drawImage(echo, h.x + 34 * i - 226, Y - 55 * lift - 375, 500, 460);
      g.restore();
    }
  }
  actor('wolf', w.x, Y, 3.14, {
    time: t,
    face: PI - 0.18 - 0.11 * (1 - step(t, 0.05, 0.51)),
    phase: w.phase,
    run: over ? 0 : w.run,
    wind: w.wind,
    snap: w.snap,
    hit: clamp(1 - 4.6 * (t - w.hit)),
    down: w.hp ? 0 : collapse,
    ground: 0.49,
    elev: 0.23,
  });
  g.save();
  g.translate(h.x, Y - 55 * lift);
  g.rotate(-0.2 * lift - (h.hp ? 0 : collapse * 1.27));
  if (evade < 0.44) g.drawImage(echo, -226, -375, 500, 460);
  else actor(kind, 0, 0, 3.63, { ...pose, ground: h.hp ? 0.48 : 0.48 * (1 - collapse) });
  g.restore();
  if (guard > 0.01) {
    g.save();
    g.scale(1, 1);
    g.globalAlpha = guard;
    g.strokeStyle = '#a2eaff';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(h.x + 47, Y - 135, 81, 106, 0.1, -1.54, 1.07);
    g.stroke();
    halo(h.x + 112, Y - 161, 56, '#57ecff', 0.22);
    g.restore();
  }
  for (const b of bolts) arrow(b.x, b.y, 1, 0.035);
  for (const e of hits) impact(e.x, e.y, t - e.t, e.c, e.mag, e.t);
  g.restore();
  if (over) {
    g.save();
    g.globalAlpha = step(t - over, 0.18, 0.53);
    text(h.hp ? 'Victory' : 'Defeat', 640, 196, 59, cream, 'Title', 2);
    g.restore();
  }
  if (!film) {
    const message = over
      ? 'R   /   Rematch'
      : demonstration
        ? 'Watching a duel    ·    J to play    ·    P to replay with sound'
        : ageW > 0 && ageW < 0.73
          ? war
            ? 'Brace for the pounce!'
            : 'Evade the pounce!'
          : t - max(h.guard, h.evade) < 1.44
            ? 'Recovering…'
            : war
              ? 'Guard is ready'
              : 'Evade is ready';
    text(message, 640, 618, 24, cream, 'Body', 0.83);
  } else {
    const msg = over
      ? war
        ? 'STORM HERALD'
        : 'MOON HUNTRESS'
      : guard > 0.5
        ? 'SHIELD GUARD'
        : evade < 0.5
          ? 'BACKSTEP'
          : age < (war ? 0.54 : 0.78)
            ? war
              ? h.heavy
                ? 'FINISHER'
                : 'CLEAVE'
              : h.heavy
                ? 'PIERCING SHOT'
                : 'AIMED SHOT'
            : w.wind > 0.36 || w.snap > 0.34
              ? 'POUNCE'
              : war
                ? 'AXE  &  SHIELD'
                : 'LONGBOW';
    text(msg, 640, 650, 25, cream, 'Body', 3);
    for (const s of [-1, 1]) {
      g.fillStyle = '#ebc37a82';
      g.fillRect(640 + 173 * s, 640, 151 * s, 1);
      gem(640 + 173 * s, 640, 3.4, c);
    }
    const fade = 1 - step(t, 0, 0.24) + step(t, 11.68, 12);
    g.fillStyle = 'rgba(3,7,15,' + clamp(fade) + ')';
    g.fillRect(0, 0, 1280, 720);
  }
}
function action(a) {
  startAudio();
  if (a === 'mute') {
    muted = !muted;
    gain.gain.value = muted ? 0 : 0.83;
    controls();
    return;
  }
  if (a === 'switch' || a === 'watch' || a === 'reset') {
    start(a === 'switch' ? (war ? 'ranger' : 'warrior') : kind, a === 'watch');
    return;
  }
  if (demonstration || over) start(kind, false);
  if (a === 'skill' || a === 'attack') held.add(a);
  act(a);
}
function controls() {
  if (film) return;
  const cmds = [
    ['switch', war ? 'Ranger  ⇥' : 'Warrior  ⇥'],
    ['left', 'A  ‹'],
    ['right', 'D  ›'],
    ['attack', war ? 'J   Cleave' : 'J   Shoot'],
    ['skill', war ? 'K   Guard' : 'K   Evade'],
    ['reset', 'R   Restart'],
    ['watch', 'P   Watch'],
    ['mute', muted ? 'M   Sound off' : 'M   Sound on'],
  ];
  for (const [key, label] of cmds) {
    let b = nav.querySelector('[data-key=' + key + ']');
    if (!b) {
      b = document.createElement('button');
      b.dataset.key = key;
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        action(key);
      };
      b.onclick = (e) => {
        if (e.detail === 0) action(key);
      };
      b.onlostpointercapture = () => held.delete(key);
      nav.append(b);
    }
    b.textContent = label;
  }
}
export async function startHunt() {
  await ready;
  if (film) {
    window.renderShot = (frame, fps) => {
      const seconds = frame / fps,
        off = seconds >= 12 ? 12 : 0;
      if (!h || off !== offset || seconds < offset + t - 0.012) {
        if (h) console.log(JSON.stringify(events));
        offset = off;
        start(off ? 'ranger' : 'warrior', true);
      }
      while (t + 1 / 240 < seconds - offset) update(1 / 120);
      draw();
    };
    window.trialEvents = () => events;
  } else {
    start('warrior', true);
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const a = keys[e.code];
      if (!a) return;
      if (e.code === 'Tab' && e.shiftKey) return;
      e.preventDefault();
      if (!e.repeat) action(a);
    });
    addEventListener('keyup', (e) => held.delete(keys[e.code]));
    addEventListener('blur', () => held.clear());
    document.addEventListener('visibilitychange', () => {
      if (ac) document.hidden ? ac.suspend() : ac.resume();
    });
    let last = performance.now();
    function loop(now) {
      delay += clamp((now - last) / 1000, 0, 0.077);
      last = now;
      while (delay >= 1 / 120) {
        update(1 / 120);
        delay -= 1 / 120;
      }
      if (demonstration && t > 12) start(war ? 'ranger' : 'warrior', true);
      draw();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
  if (!film) {
    const b = document.createElement('button');
    b.textContent = 'Black Altar';
    b.onclick = () => {
      location.hash = '';
      location.reload();
    };
    nav.append(b);
  }
}
