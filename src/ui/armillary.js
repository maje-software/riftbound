// Live brass horizon beside the zone name. Use the same game clock that wakes creatures and lights the ground.
import { hour, phase, isNight, cycleLength } from '../world/day.js';
import { pointer } from '../render/pointer.js';
import { W, H, cam, zoom } from '../render/canvas.js';
import { state, player, input } from '../core/state.js';
import { groundY } from '../world/layers.js';
import { chartKey, look, survey, focus } from '../core/scout.js';
import { prettyKey } from './bindings.js';
import { clamp } from '../core/math.js';
import { frontSettings, frontTab } from './frontierPanel.js';
import { OVERWORLD_WIDTH, RAID_BOUNDS, DUNGEON_BOUNDS, BELFRY_BOUNDS, WARREN_BOUNDS } from '../core/constants.js';
const tau = 2 * Math.PI;
function globe(g, at) {
  const night = isNight(),
    dawn = at > 4.55 && at < 7.65,
    dusk = at >= 16.8 && at < 20.5;
  const palettes = [
    [0, 14, 17, 55, 57, 83, 145],
    [4, 16, 21, 62, 93, 89, 147],
    [5.6, 78, 57, 123, 255, 153, 106],
    [6.7, 80, 117, 163, 255, 199, 103],
    [9, 28, 102, 155, 139, 218, 231],
    [14, 17, 81, 151, 144, 213, 246],
    [16.9, 47, 99, 175, 251, 194, 129],
    [18.65, 76, 54, 127, 253, 123, 65],
    [19.7, 44, 40, 101, 236, 99, 123],
    [21.4, 22, 19, 68, 88, 107, 170],
    [24, 14, 17, 55, 57, 83, 145],
  ];
  const i = palettes.findIndex((r) => r[0] > at),
    a = palettes[i - 1],
    b = palettes[i],
    mix = (at - a[0]) / (b[0] - a[0]);
  const tint = (n) =>
    'rgb(' +
    a
      .slice(n, n + 3)
      .map((u, j) => Math.round(u + (b[n + j] - u) * mix))
      .join(',') +
    ')';
  const ring = (x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
  };
  const metal = g.createLinearGradient(-25, -28, 19, 28);
  ['#7f4a22', '#f7d78b', '#825025', '#e8bd73', '#52311b'].forEach((c, j) => metal.addColorStop(j / 4, c));
  g.setTransform(3, 0, 0, 3, 96, 96);
  g.clearRect(-32, -32, 64, 64);
  ring(0, 0, 30, '#0c111b');
  ring(0, 0, 28.6, metal);
  ring(0, 0, 27, '#231920');
  for (let j = 0; j < 24; j++) {
    const t = (j * tau) / 24;
    ring(Math.cos(t) * 25, Math.sin(t) * 25, j % 3 ? 0.48 : 1, '#e8ba79');
  }
  ring(0, 0, 23.7, '#ffcd7b');
  g.save();
  g.beginPath();
  g.arc(0, 0, 22.6, 0, tau);
  g.clip();
  const sky = g.createLinearGradient(0, -23, 0, 14);
  sky.addColorStop(0, tint(1));
  sky.addColorStop(1, tint(4));
  g.fillStyle = sky;
  g.fillRect(-24, -24, 48, 48);
  if (night) for (let j = 0; j < 22; j++) ring(((j * 27) % 43) - 21, 5 - ((j * 19) % 29), j % 4 ? 0.4 : 0.77, '#fcf8db');
  const progress = night ? ((at + 4.5) % 24) / 10.5 : (at - 6) / 13.5;
  const x = (progress - 0.5) * 24,
    y = 4 - 13 * Math.sin(progress * Math.PI),
    radius = night ? 7 : 7.7;
  const glow = g.createRadialGradient(x, y, radius * 0.8, x, y, 18);
  glow.addColorStop(0, night ? '#c3e3ff85' : '#ffdf74cb');
  glow.addColorStop(1, '#ffe19800');
  ring(x, y, 19, glow);
  if (night) {
    g.beginPath();
    g.arc(x, y, 7.9, -0.79, 2.43, true);
    g.bezierCurveTo(x + 1, y + 5, x + 9, y + 3, x + 5.6, y - 5.6);
    g.fillStyle = '#e6f8ff';
    g.fill();
    ring(x + 2, y - 3, 0.88, '#fff6d2');
  } else {
    g.save();
    g.translate(x, y);
    g.rotate(at * 0.23);
    for (let j = 0; j < 16; j++) {
      g.rotate(tau / 16);
      g.fillStyle = '#ffed9c';
      g.beginPath();
      g.moveTo(-0.91, 8.5);
      g.lineTo(0, j % 2 ? 11 : 14);
      g.lineTo(0.91, 8.5);
      g.fill();
    }
    ring(0, 0, 7.5, '#ffca52');
    ring(-0.2, -0.65, 6.4, '#fffcd4');
    g.restore();
  }
  for (let j = 0; j < 2; j++) {
    g.beginPath();
    g.moveTo(-24, 24);
    for (let k = 0; k < 15; k++) {
      const py = 3 + 7 * j + (k % 2 ? 2 : -3) * Math.sin(k * 3.7 + 1) + 4 * Math.cos(k * 0.87 + j) + 3 * Math.sin(k * 0.4);
      g.lineTo(-25 + 3.75 * k, py);
    }
    g.lineTo(25, 24);
    g.fillStyle = j ? '#091724' : dawn || dusk ? '#602942ba' : '#26305591';
    g.fill();
  }
  for (const [u, v] of [
    [-19, 3],
    [-15, 7],
    [14, 5],
    [18, 1],
    [9, 9],
  ]) {
    g.fillStyle = '#09141e';
    g.beginPath();
    g.moveTo(u, v - 4);
    g.lineTo(u - 3, 15);
    g.lineTo(u + 3, 15);
    g.fill();
  }
  g.restore();
}
let dial, note, readout, last;
function attach() {
  const host = document.querySelector('#frontArrival');
  if (!host) return;
  dial = document.createElement('div');
  dial.className = 'ephemeris';
  dial.innerHTML = '<canvas width="192" height="192" aria-hidden="true"></canvas><time></time>';
  host.append(dial);
  readout = dial.querySelector('time');
  note = document.createElement('button');
  note.id = 'scoutReturn';
  note.hidden = true;
  note.onclick = () => {
    survey.focus = null;
    note.hidden = true;
  };
  document.querySelector('#hud').append(note);
}
let edgeTime = 0,
  lastFocus = null,
  locked = false;
const chambers = { verdant: DUNGEON_BOUNDS, maw: RAID_BOUNDS, belfry: BELFRY_BOUNDS, warren: WARREN_BOUNDS };
function edge(dt, here, blocked) {
  const dir = (v, size) => Math.min(1, Math.max(0, (v - size + 20) / 15)) - Math.min(1, Math.max(0, (20 - v) / 15));
  const x = dir(pointer.x, innerWidth),
    y = dir(pointer.y, innerHeight);
  if (blocked || !pointer.inside || !(x || y) || !frontSettings.edgeScroll || input.holdAttack) {
    edgeTime = 0;
    locked = false;
    return;
  }
  if (lastFocus && !here) locked = true;
  if (locked) return;
  edgeTime += dt;
  if (edgeTime < 0.13) return;
  const speed = (Math.min(1, (edgeTime - 0.13) / 0.19) * dt * frontSettings.panSpeed) / zoom / Math.max(1, Math.hypot(x, y));
  const a = (here?.x ?? cam.x + W / 2) + speed * x,
    b = (here?.y ?? groundY(cam.y + H / 2)) + speed * y;
  const z = chartKey();
  if (['ground', 'sky', 'deep', 'tide'].includes(z)) look({ x: a, y: b });
  else {
    const r = chambers[z] || { left: player.x - 1020, right: player.x + 1020, top: player.y - 860, bottom: player.y + 860 };
    survey.focus = { x: clamp(a, Math.max(r.left, OVERWORLD_WIDTH), r.right), y: clamp(b, r.top, r.bottom), tp: player.tp, z };
  }
}
export function horizonFrame(dt) {
  if (!state.started) return;
  if (!dial) attach();
  if (!dial) return;
  const time = hour(),
    minute = Math.floor(time * 60);
  if (!dial.parentElement.hidden && minute !== last) {
    last = minute;
    const label = time >= 4.7 && time < 6.4 ? 'Sunrise' : phase();
    const value = String(Math.floor(time)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
    const msg = label + ' · ' + value;
    globe(dial.firstChild.getContext('2d'), time);
    readout.textContent = msg;
    dial.title = msg + ' · ' + cycleLength() + ' min per day';
    readout.dateTime = value;
  }
  const blocked = !!(
    state.talentsPaused ||
    state.shopOpen ||
    state.dead ||
    state.won ||
    frontTab ||
    document.hidden ||
    document.getElementById('overlay').style.display !== 'none'
  );
  const here = focus();
  edge(dt, here, blocked);
  lastFocus = focus();
  note.hidden = blocked || !lastFocus;
  if (!note.hidden) {
    const msg = 'Return to hero  ·  ' + prettyKey(' ');
    if (note.textContent !== msg) note.textContent = msg;
  }
}
