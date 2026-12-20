// An optional, read-only turntable. It uses the encounter rigs without spawning creatures, changing the save or advancing the world.
import { drawSovereign } from '../render/sovereigns.js';
import { basrelief } from '../render/onyx.js';
const halls = [
  [
    'The Cleansing Maw',
    '#e6b477',
    [
      ['seraphel', 'Seraphel', 1],
      ['aurelChoir', 'Aurel'],
      ['vesperChoir', 'Vesper'],
      ['mawVigil', 'Seal Keeper'],
      ['mawLost', 'Choir Echo'],
    ],
  ],
  [
    'The Sunken Crown',
    '#76dbce',
    [
      ['varric', 'Varric the Breakwater'],
      ['gyreSister', 'Sister of the Gyre'],
      ['coralRegent', 'The Coral Regent'],
      ['reefGuard', 'Reef Guard'],
      ['reefHarpooner', 'Harpooner'],
      ['veilWisp', 'Veil Wisp'],
      ['nhal', 'Nhal, the Sea Below'],
    ],
  ],
  [
    'The Matriarch’s Den',
    '#94d9ff',
    [
      ['rimeMother', 'Armored Matriarch'],
      ['rimeFrost', 'Frost Cub'],
      ['rimeFury', 'Fury Cub'],
      ['rimeGhost', 'Cub Spirit'],
      ['rimeAncient', 'The Ancient One'],
    ],
  ],
  [
    'The Outer Gods',
    '#e28baf',
    [
      ['amathis', 'Amathis'],
      ['bloodMirror', 'Blood Mirror'],
      ['redApotheosis', 'Amathis Ascendant'],
      ['abyssal', 'N’Zhaloth'],
      ['nullRegent', 'NULL'],
    ],
  ],
  [
    'Lantern Warren',
    '#e7c481',
    [
      ['wickthief', 'Tallow Wickthief'],
      ['silkwing', 'Lumen'],
      ['silkwing', 'Dusksilk', 1],
      ['brassKestrel', 'The Brass Kestrel'],
    ],
  ],
  [
    'The Verdant Covenant',
    '#a7d992',
    [
      ['thornmaw', 'Thornmaw'],
      ['veyra', 'Veyra'],
      ['auralon', 'Auralon'],
      ['sapwarden', 'Sap Warden'],
      ['stormseed', 'Storm Seed'],
      ['amberpod', 'Amber Pod'],
    ],
  ],
  [
    'The Drowned Belfry',
    '#9fcbea',
    [
      ['brassDiver', 'Brass Diver'],
      ['splitChime', 'Split Chime'],
      ['tideKeeper', 'Orren, the Keeper Below'],
    ],
  ],
  [
    'Cinderclock Works',
    '#faac71',
    [
      ['brassFox', 'Flint, the Brass Fox'],
      ['clockOwl', 'Orla, Keeper of Hours'],
    ],
  ],
  [
    'The Black Court',
    '#c1b3ff',
    [
      ['court_knight', 'Sir Veyr'],
      ['court_gaoler', 'The Kiln Gaoler'],
      ['court_reaper', 'Wick Reaper'],
      ['court_arbalist', 'Ivory Arbalist'],
      ['rivenHound', 'Marrow Jackal'],
      ['brassWidow', 'Toll Widow'],
    ],
  ],
  [
    'The March Roads',
    '#b8cf96',
    [
      ['court_archer', 'Grove Archer'],
      ['court_watch', 'Gate Guard'],
      ['sporekin', 'Sporekin'],
      ['cinderFiend', 'Cinder Imp'],
    ],
  ],
];
export const specimens = halls.flatMap(([zone, colour, arr]) =>
  arr.map(([id, name, variant = 0]) => ({ id, zone, name, colour, variant })),
);
let chosen = 0,
  run = 'show';
export const bestiary = () => `<div class="vigilBook"><div class="vigilStage">
<canvas aria-label="Rotating model" width="1050" height="684"></canvas>
<div class="vigilCount"></div><span>DRAG TO TURN</span></div>
<div class="vigilIndex">
<div class="vigilHall"></div><h3></h3>
<select aria-label="Choose a creature">${halls.map(([place]) => `<optgroup label="${place}">${specimens.map(({ name, zone }, i) => (zone === place ? `<option value="${i}">${name}</option>` : '')).join('')}</optgroup>`).join('')}</select>
<div class="vigilButtons"><button data-turn="-1">‹ Previous</button><button data-turn="1">Next ›</button></div>
<div class="vigilDivider"></div>
<div class="vigilButtons"><button data-act="show">Idle</button><button data-act="move">Move</button><button data-act="cast">Attack</button></div>
<button class="vigilPlay">Pause</button>
</div></div>`;
const { sin, cos, PI, max, min } = Math;
export function stagePose(entry, t, mode = 'cast', yaw = 0) {
  const { id, variant } = entry;
  const u = t % 2.76;
  const wind = mode === 'cast' && u > 0.42 && u < 1.63 ? sin((PI * 0.5 * (u - 0.42)) / 1.21) : 0;
  const strike = mode === 'cast' && u >= 1.63 && u < 2.23 ? sin(PI * Math.sqrt((u - 1.63) / 0.6)) ** 2 : 0;
  const w = mode === 'move' ? 1 : 0;
  const face = yaw + (id === 'nullRegent' ? 1.45 : id.startsWith('rime') ? 0.81 : id === 'rivenHound' ? 0.55 : 0);
  const phase = ['mawVigil', 'reefGuard', 'reefHarpooner'].includes(id) ? 0 : mode === 'cast' ? 3 : 1;
  return {
    id,
    inspect: true,
    detail: 4,
    t,
    time: t,
    step: sin(t * 8) * w,
    lift: cos(t * 8) * w,
    wind,
    strike,
    phase,
    face,
    elev: id.startsWith('rime') ? 0.43 : 0.24,
    hit: 0,
    flinch: 0,
    ground: 0,
    key: 1.21,
    action: 1,
    rage: wind,
    motor: t * 4,
    accent: strike,
    dark: variant,
    lean: wind * 0.4,
    howl: wind,
    rear: wind,
    turn: 0.2 * sin(t * 1.86),
    sweep: strike,
    grasp: wind,
    pulse: strike,
    charge: wind,
    unfold: 1,
    seal: wind,
    slam: strike,
    nova: 0,
    cast: strike,
    wave: 0,
    follow: sin(t) * 0.6,
    age: u,
    count: 2,
    air: wind,
    channel: wind,
    run: w,
    dive: strike,
  };
}
function stage(g, c) {
  g.clearRect(0, 0, 525, 342);
  g.save();
  const fog = g.createRadialGradient(262, 130, 0, 262, 130, 263);
  fog.addColorStop(0, c + '3d');
  fog.addColorStop(0.7, c + '0d');
  fog.addColorStop(1, '#07121b00');
  g.fillStyle = fog;
  g.fillRect(0, 0, 525, 342);
  g.translate(262.5, 266);
  g.scale(1, 0.32);
  g.globalAlpha = 0.77;
  basrelief(g, 'dais', 0, 0, 334);
  g.globalAlpha = 0.57;
  g.lineWidth = 1.2;
  g.strokeStyle = c;
  for (const r of [153, 170]) {
    g.beginPath();
    g.arc(0, 0, r, 0, PI * 2);
    g.stroke();
  }
  const oc = g.createRadialGradient(0, 0, 0, 0, 0, 116);
  oc.addColorStop(0, '#03020bec');
  oc.addColorStop(1, '#03020b00');
  g.fillStyle = oc;
  g.fillRect(-125, -125, 250, 250);
  g.restore();
}
export function openBestiary(el) {
  const book = el.querySelector('.vigilBook');
  if (!book) return;
  const $ = (s) => book.querySelector(s),
    c = $('canvas'),
    g = c.getContext('2d'),
    play = $('.vigilPlay');
  let anchor = 0,
    rot = 0,
    held = false,
    last = 0,
    paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time = 0,
    entry,
    actor;
  function refresh() {
    entry = specimens[chosen];
    actor = {};
    time = 0;
    rot = 0;
    $('.vigilHall').textContent = entry.zone;
    $('h3').textContent = entry.name;
    $('select').value = String(chosen);
    $('.vigilCount').textContent = String(chosen + 1).padStart(2, '0') + '  /  ' + specimens.length;
    book.style.setProperty('--trim', entry.colour);
    controls();
  }
  function controls() {
    play.textContent = paused ? 'Play' : 'Pause';
    for (const b of book.querySelectorAll('[data-act]')) b.setAttribute('aria-pressed', String(run === b.dataset.act));
  }
  book.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.turn) {
      chosen = (chosen + Number(b.dataset.turn) + specimens.length) % specimens.length;
      refresh();
    }
    if (b.dataset.act) {
      run = b.dataset.act;
      time = 0;
      paused = false;
      controls();
    }
    if (b === play) {
      paused = !paused;
      controls();
    }
  });
  $('select').onchange = (e) => {
    chosen = Number(e.target.value);
    refresh();
  };
  c.onpointerdown = (e) => {
    anchor = e.clientX;
    held = true;
    c.setPointerCapture(e.pointerId);
  };
  c.onlostpointercapture = () => {
    held = false;
  };
  c.onpointermove = (e) => {
    if (held) {
      rot += (e.clientX - anchor) * 0.016;
      anchor = e.clientX;
    }
  };
  refresh();
  function frame(ms) {
    if (!book.isConnected || book.closest('#frontPanel')?.style.display === 'none') return;
    requestAnimationFrame(frame);
    if (ms - last < 31 || document.hidden) return;
    if (!paused) time += min(0.082, (ms - last) / 1000);
    last = ms;
    const pose = stagePose(entry, time, run, rot - 0.18 + 0.11 * sin(time * 0.8));
    const size =
      {
        rivenHound: 3.34,
        brassWidow: 3.29,
        sporekin: 3.47,
        cinderFiend: 3.47,
        rimeMother: 2.54,
        rimeFrost: 2.65,
        rimeFury: 2.65,
        rimeGhost: 2.65,
        rimeAncient: 2.42,
        redApotheosis: 1.91,
        nullRegent: 1.98,
        seraphel: 2.13,
      }[entry.id] || 2.31;
    g.setTransform(2, 0, 0, 2, 0, 0);
    stage(g, entry.colour);
    drawSovereign(g, actor, entry.id, { ...pose, x: 262.5, y: 263, ground: 0.35, scale: size });
  }
  requestAnimationFrame(frame);
}
