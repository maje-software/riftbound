// Non-pausing construction palette. Send an intent through the normal action queue for each stroke.
import './construction.css';
import { orderAt, preview } from '../player/build.js';
import { houseAt, nearbyTown, nextTrade, ranks, trades } from '../world/towns.js';
import { homePoint, campAt } from '../world/waypoints.js';
import { OVERWORLD_WIDTH, world } from '../core/constants.js';
import { player, input } from '../core/state.js';
import { present } from '../player/ready.js';
import { queueAction } from '../core/actions.js';
import { keyHtml, prettyKey } from './bindings.js';
import { cam, zoom, ctx as g, liveCanvas } from '../render/canvas.js';
import { pointer } from '../render/pointer.js';
import { ghost, surfacePath, planIcon } from '../render/homestead.js';
import { pickPlot } from '../core/projection.js';
import {
  tile,
  stores,
  materials,
  MAT,
  keyAt,
  midX,
  midY,
  RISE,
  ROW,
  closestPiece,
  nearPiece,
  CAMP_RANGE,
} from '../world/earthworks.js';
import { terrainZ, naturalZ } from '../world/elevation.js';
import { blueprints, pages, kit, plans, price, listSupplies, reach, pace } from '../world/plans.js';

let button,
  panel,
  hud,
  selected = 'axe',
  page = 0,
  notes,
  strip,
  active = false,
  held,
  timer,
  last = '',
  key = '';
const count = {};
const icons = new Map();
function icon(op) {
  if (!icons.has(op)) {
    const art = liveCanvas(96, 96);
    planIcon(art, op, plans[op][3]);
    icons.set(op, art);
  }
  return icons.get(op);
}
// The project card is a live survey of the structures, including work by other builders.
const parts = ['flag', 'fire', 'bench'];
let invite,
  project,
  projectText,
  projectTitle,
  folded = false;
function setupProject() {
  project = document.createElement('aside');
  project.id = 'campPlan';
  project.hidden = true;
  project.innerHTML =
    '<header><span>Field project</span><button type="button" aria-expanded="true" aria-label="Toggle camp project">−</button></header>' +
    '<h3></h3><section></section><div class="houseLog"></div><p></p><button class="supply" type="button" hidden></button>';
  projectTitle = project.querySelector('h3');
  projectText = project.querySelector('p');
  const log = project.querySelector('.houseLog');
  log.innerHTML =
    '<b></b><div>' +
    trades
      .map(
        (t, i) =>
          '<button type="button" data-invite="' +
          i +
          '" title="Invite a ' +
          t.job +
          ' to new homes. Click again for automatic choice.">' +
          t.job +
          '</button>',
      )
      .join('') +
    '</div>';
  log.addEventListener('click', (e) => {
    const choice = e.target.closest('[data-invite]');
    if (!choice) return;
    const n = Number(choice.dataset.invite);
    invite = invite === n ? undefined : n;
    updateBuilding();
    choice.blur();
  });
  const fold = project.querySelector('header button');
  fold.onclick = () => {
    folded = !folded;
    project.classList.toggle('folded', folded);
    fold.setAttribute('aria-expanded', String(!folded));
    fold.textContent = folded ? '+' : '−';
    fold.blur();
  };
  const supply = project.querySelector('.supply');
  supply.onclick = () => {
    page = 0;
    selectPlan(supply.dataset.tool, true);
    updateBuilding();
    supply.blur();
  };
  for (const op of parts) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.piece = op;
    b.title = plans[op][0] + ' · ' + listSupplies(price(op));
    b.setAttribute('aria-label', b.title);
    b.innerHTML = '<span>' + plans[op][0] + '</span><i></i>';
    const art = liveCanvas(96, 96);
    planIcon(art, op, 'prop');
    b.prepend(art);
    b.onclick = () => {
      page = pages.findIndex(([, ops]) => ops.includes(op));
      selectPlan(op, true);
      updateBuilding();
      b.blur();
    };
    project.querySelector('section').append(b);
  }
  hud.append(project);
}
function townProject() {
  const bed = closestPiece(player, 'bed', reach + 80);
  const h = bed && houseAt(bed.k);
  const town = h?.town || nearbyTown(player);
  const heading = town ? town.name + ' · ' + ranks[town.rank] : 'Found a town';
  if (projectTitle.textContent !== heading) projectTitle.textContent = heading;
  const log = project.querySelector('.houseLog');
  const workers = town?.tenants.length || 0;
  const job = invite ?? nextTrade(player);
  const step = town?.rank || 0;
  const next = [
    'Place a bell near a home for deliveries.',
    'One more household unlocks the forge.',
    'One more household unlocks bell travel.',
    'Collect all four trades for double supplies.',
    'Double deliveries and half-price offers.',
  ][step];
  const title =
    (town ? workers + ' resident' + (workers === 1 ? '' : 's') + ' · ' : '') +
    (invite == null ? 'Auto · ' : 'Inviting ') +
    trades[job].job;
  if (log.firstElementChild.textContent !== title) log.firstElementChild.textContent = title;
  for (const button of log.lastElementChild.children) {
    const i = Number(button.dataset.invite);
    const lit = !!town?.jobs.has(trades[i].job);
    if (button.classList.contains('lit') !== lit) button.classList.toggle('lit', lit);
    if (button.getAttribute('aria-pressed') !== String(invite === i)) button.setAttribute('aria-pressed', invite === i);
  }
  const note = h?.problem
    ? 'Vacant · ' + h.problem
    : selected === 'coffer'
      ? 'Press ' + prettyKey('e') + ' by a chest to share gear and supplies. Empty it before salvaging.'
      : h && !town
        ? h.name + ' moved in. Build a town bell within 18 squares of the bed.'
        : town
          ? next + ' Press ' + prettyKey('e') + ' at the bell.'
          : 'Build a cottage or make a room with a bed, door, floor, roof and light. Add a bell within 18 squares.';
  if (projectText.textContent !== note) projectText.textContent = note;
  const missing = {};
  for (const [m, n] of Object.entries(price(selected))) if (n > stores[m]) missing[m] = n - stores[m];
  supplyHint(missing);
}
function updateProject() {
  const surface = player.x < OVERWORLD_WIDTH && player.y < world.h;
  const town = pages[page][0] === 'Town';
  project.hidden = !surface && !town;
  if (project.hidden || folded) return;
  project.classList.toggle('town', town);
  const section = project.querySelector('header span'),
    label = town ? 'Settlement' : 'Field project';
  if (section.textContent !== label) section.textContent = label;
  if (town) return townProject();
  const flag = closestPiece(player, 'flag', reach + 60);
  const home = homePoint();
  const ready = flag && campAt(flag.k);
  const bound = ready && flag.k === home?.k;
  const title = bound ? 'Your home camp' : ready ? 'Camp ready' : home ? 'A second camp' : 'Build a home camp';
  if (projectTitle.textContent !== title) projectTitle.textContent = title;
  const missing = {};
  for (const b of project.querySelectorAll('[data-piece]')) {
    const op = b.dataset.piece;
    const done = op === 'flag' ? !!flag : nearPiece(flag || player, op, CAMP_RANGE);
    if (!done) {
      for (const [mat, n] of Object.entries(price(op))) missing[mat] = (missing[mat] || 0) + n;
    }
    if (b.classList.contains('built') !== done) {
      b.classList.toggle('built', done);
      b.lastElementChild.textContent = done ? '✓' : '';
      b.setAttribute('aria-label', b.title + (done ? ' · Built' : ''));
    }
    if (b.getAttribute('aria-pressed') !== String(selected === op)) b.setAttribute('aria-pressed', String(selected === op));
  }
  for (const mat of Object.keys(missing)) {
    missing[mat] -= stores[mat];
    if (missing[mat] <= 0) delete missing[mat];
  }
  supplyHint(missing);
  campText(bound, ready, flag, home);
}
function supplyHint(missing) {
  const supply = project.querySelector('.supply');
  const need = listSupplies(missing);
  const tool = missing.wood ? 'axe' : 'pick';
  const text = need ? plans[tool][0] + ' · Need ' + need : '';
  if (supply.textContent !== text) {
    supply.hidden = !need;
    supply.textContent = text;
    supply.dataset.tool = tool;
    supply.title = missing.wood
      ? 'Gather timber from trees or crates'
      : 'Mine boulders or dig at least three layers down for a chance of iron';
  }
}
function campText(bound, ready, flag, home) {
  const note = bound
    ? 'Return when safe from the atlas (' +
      prettyKey('m') +
      ') or journal (' +
      prettyKey('q') +
      '). Friends can choose this home too.'
    : ready
      ? 'Stand beside the banner and press ' + prettyKey('e') + ' to set your home. Return from the atlas.'
      : !flag && home
        ? 'Your current home is marked on the atlas. Choose another banner to move your home.'
        : !flag
          ? 'Place a banner, then build the other two pieces within three squares of it.'
          : 'Keep the hearth and workbench within three squares of the banner to unlock fast travel.';
  if (projectText.textContent !== note) projectText.textContent = note;
}
export const building = () => active;
export function setupBuilding() {
  hud = document.getElementById('hud');
  button = document.createElement('button');
  button.id = 'buildTrigger';
  button.hidden = true;
  button.type = 'button';
  button.innerHTML = 'Build <kbd>7</kbd>';
  button.prepend(liveCanvas(96, 96));
  planIcon(button.firstChild, 'upgrade');
  button.onclick = toggleBuilding;
  panel = document.createElement('div');
  panel.id = 'construction';
  panel.hidden = true;
  panel.innerHTML =
    '<div class="stock"><strong>World stores</strong>' +
    materials.map((m) => '<span class="' + m + '"><i></i>' + MAT[m] + ' <b>0</b></span>').join('') +
    '<em></em></div><div class="blueprints"></div><div class="planNote"></div><div class="sections">' +
    pages.map(([title], i) => '<button data-book="' + i + '">' + title + '</button>').join('') +
    '<button data-return="1">Combat <kbd>7</kbd></button></div>';
  hud.append(panel);
  setupProject();
  document.getElementById('bottom').prepend(button);
  for (const m of materials) count[m] = panel.querySelector('.' + m + ' b');
  strip = panel.querySelector('.blueprints');
  notes = panel.querySelector('.planNote');
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.book) {
      page = Number(b.dataset.book);
      selectPlan(pages[page][1][0], true);
      updateBuilding();
    } else if (b.dataset.plan) selectPlan(b.dataset.plan);
    else if (b.dataset.return) toggleBuilding();
    b.blur();
  });
  strip.addEventListener('pointerover', (e) => description(e.target.closest('button')?.dataset.plan || selected));
  strip.addEventListener('pointerleave', () => description(selected));
  window.addEventListener('blur', buildUp);
  document.addEventListener('visibilitychange', buildUp);
}
function description(id) {
  const [name, hint] = plans[id],
    cost = listSupplies(price(id));
  const text = id === 'upgrade' && stores.rank >= 2 ? 'Fully upgraded' : cost;
  notes.innerHTML = '<strong>' + name + (text ? ' · ' + text : '') + '</strong> ' + hint;
}
function selectPlan(id, reset = false) {
  buildUp();
  selected = id;
  if (reset) {
    for (const b of panel.querySelectorAll('[data-book]')) b.setAttribute('aria-pressed', Number(b.dataset.book) === page);
    strip.replaceChildren();
    for (const [i, op] of pages[page][1].entries()) {
      const b = document.createElement('button');
      b.dataset.plan = op;
      b.setAttribute('aria-label', plans[op][0]);
      b.innerHTML = '<span>' + plans[op][0] + '</span>' + (i < 5 ? '<kbd>' + keyHtml(String(i + 1)) + '</kbd>' : '');
      b.prepend(icon(op));
      strip.append(b);
    }
  }
  for (const b of strip.children) b.setAttribute('aria-pressed', b.dataset.plan === id);
  description(id);
}
export function toggleBuilding() {
  if (!active && !present()) return;
  active = !active;
  input.holdAttack = false;
  buildUp();
  panel.hidden = !active;
  project.hidden = !active;
  hud.classList.toggle('builder', active);
  button.hidden = active || !present();
  if (active) {
    queueAction({ type: 'moveTo', x: null });
    selectPlan(selected, true);
    last = '';
    updateBuilding();
  }
  button.blur();
}
export function updateBuilding() {
  if (!button) return;
  const available = present() && !player.voyage && !player.dive && !player.rising;
  if (active && !available) toggleBuilding();
  button.hidden = !available || active;
  if (key !== prettyKey('7')) {
    key = prettyKey('7');
    for (const k of [button.querySelector('kbd'), panel.querySelector('[data-return] kbd')]) k.textContent = key;
  }
  if (!active) return;
  updateProject();
  const values = materials.map((m) => stores[m]).join(',') + '/' + stores.rank + '/' + page;
  if (last === values) return;
  last = values;
  for (const m of materials) count[m].textContent = stores[m];
  panel.querySelector('em').textContent = kit[stores.rank] + ' tools';
  for (const b of strip.children) {
    const cost = price(b.dataset.plan);
    b.classList.toggle(
      'missing',
      materials.some((m) => stores[m] < cost[m]),
    );
  }
  description(selected);
}
export function buildKey(e, k) {
  if (!active) return false;
  if (k === 'escape' || k === 'mouse2') {
    if (!e.repeat) toggleBuilding();
    return true;
  }
  if (/^[1-5]$/.test(k)) {
    const op = pages[page][1][Number(k) - 1];
    if (op && !e.repeat) selectPlan(op);
    return true;
  }
  if (k === 'mouse0') {
    if (!e.repeat) buildDown(k);
    return true;
  }
  return false;
}
function target() {
  if (held && (held.site != null || held.rock != null)) return held;
  if (
    held &&
    (selected === 'pick' || selected === 'fill' || selected === 'rake') &&
    Math.hypot(held.px - pointer.x, held.py - pointer.y) < 12
  )
    return orderAt(selected, midX(held.k), midY(held.k));
  const { x, y } = pickPlot(cam.x + pointer.x / zoom, cam.y + pointer.y / zoom, player);
  const next = orderAt(selected, x, y);
  if (selected === 'bed' || plans[selected][3] === 'kit') return { ...next, trade: invite };
  // Walk the cursor's path one square per stroke so a quick sweep doesn't leave holes in a roof or bridge.
  if (held && plans[selected][3] && selected !== 'ladder' && next.k !== held.k) {
    const dx = midX(next.k) - midX(held.k),
      dy = midY(next.k) - midY(held.k);
    const step = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * ROW;
    const k = held.k + step;
    return orderAt(selected, midX(k), midY(k));
  }
  return next;
}
function stroke() {
  if (!active || !pointer.inside || !present()) return buildUp();
  const a = target(),
    work = preview(a);
  if (!work.error || !held) queueAction({ type: 'build', ...a });
  if (work.error && (a.site != null || a.rock != null)) return buildUp();
  if (!held || held.k !== a.k) held = { ...a, px: pointer.x, py: pointer.y };
  if (selected !== 'upgrade' && selected !== 'remove' && plans[selected][3] !== 'kit')
    timer = setTimeout(stroke, 1000 * pace(selected) + 35);
}
export function buildDown(k) {
  if (!active || (k !== 'mouse0' && k !== 'mouse2')) return false;
  if (k === 'mouse2') toggleBuilding();
  else if (!held) stroke();
  return true;
}
export function buildUp() {
  clearTimeout(timer);
  held = null;
}
function grid() {
  const k = keyAt(player.x, player.y);
  g.lineWidth = 1;
  for (let j = -5; j <= 5; j++)
    for (let i = -5; i <= 5; i++) {
      const cell = k + j * ROW + i,
        x = midX(cell),
        y = midY(cell),
        d = Math.hypot(x - player.x, y - player.y);
      if (d > reach) continue;
      g.strokeStyle = 'rgba(252,229,173,' + (0.07 + 0.19 * (1 - d / reach)) + ')';
      surfacePath(x, y, (tile(cell)?.level || 0) * RISE);
      g.stroke();
    }
}
export function drawBuilding() {
  if (!active || !present()) return;
  g.save();
  grid();
  if (pointer.inside) {
    const a = target(),
      result = preview(a),
      k = a.k;
    const x = result.at?.x ?? (k == null ? cam.x + pointer.x / zoom : midX(k));
    const y = result.at?.y ?? (k == null ? cam.y + pointer.y / zoom : midY(k));
    const color = result.error ? '#ff9483' : '#8cffe1';
    if (k != null) {
      surfacePath(x, y, (tile(k)?.level || 0) * RISE, 1);
      g.fillStyle = color + '31';
      g.fill();
      g.strokeStyle = color;
      g.lineWidth = 2;
      g.stroke();
      if (plans[selected][3] === 'kit') {
        for (const { offset, parts } of blueprints[selected]) {
          const cell = k + offset;
          surfacePath(midX(cell), midY(cell), 0, 1);
          g.fill();
          g.stroke();
          if (!result.error && parts.prop) ghost(cell, parts.prop, 'prop');
          g.fillStyle = color + '31';
          g.strokeStyle = color;
        }
      } else if (!result.error) ghost(k, selected, plans[selected][3]);
    } else if (result.at) {
      g.beginPath();
      g.ellipse(x, y - terrainZ(x, y), 34, 16, 0, 0, Math.PI * 2);
      g.strokeStyle = color;
      g.lineWidth = 2.4;
      g.stroke();
    }
    const label = result.error || result.label;
    if (label) {
      g.font = 'bold 14px sans-serif';
      const width = Math.ceil(g.measureText(label).width) + 22;
      const py = Math.max(cam.y + 13, y - naturalZ(x, y) - (result.at?.tree ? 172 : 122));
      g.fillStyle = '#0c1125eb';
      g.strokeStyle = color + 'a9';
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(x - width / 2, py, width, 25, 5);
      g.fill();
      g.stroke();
      g.textAlign = 'center';
      g.fillStyle = color;
      g.fillText(label, x, py + 17);
    }
  }
  g.restore();
}
