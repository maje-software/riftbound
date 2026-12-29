// Local outfitting preview. Only a confirmed, validated livery is sent through the player's action queue.
import { upgrades, price, rank, boardable } from '../world/privateers.js';
import { player, state, localSlot, lootState } from '../core/state.js';
import { clearInput, queueAction } from '../core/actions.js';
import { onSurface } from '../render/canvas.js';
import { schemes, badges, swatch, colour } from '../render/liveries.js';
import { ship } from '../render/passage.js';
import { keyHtml } from './bindings.js';
import { sovereign, joinDeep } from '../world/hadal.js';
import { chartPoint } from '../world/soundings.js';

let panel,
  canvas,
  tools,
  design = 0,
  mode = '';
function refresh() {
  for (const button of panel.querySelectorAll('[data-tone]')) {
    const i = +button.dataset.part;
    button.setAttribute('aria-pressed', +button.dataset.tone === swatch(design, i));
  }
  schemes.forEach((_, i) => (panel.querySelector('#tone' + i).textContent = colour(design, i)[0]));
}
let lastRefit = '';
function refit() {
  const p = localSlot.progress;
  const key = [lootState.coins, ...upgrades.map((_, i) => rank(p, i))].join('/');
  if (lastRefit === key) return;
  lastRefit = key;
  panel.querySelector('.refit small').textContent = 'Permanent upgrades · ' + lootState.coins + ' gold';
  upgrades.forEach((o, i) => {
    const b = panel.querySelector('[data-upgrade="' + i + '"]'),
      level = rank(p, i),
      cost = price(p, i);
    b.disabled = level === 3 || cost > lootState.coins;
    b.innerHTML =
      '<strong>' +
      o.name +
      ' · ' +
      level +
      '/3</strong><span>' +
      (level === 3 ? 'Fully upgraded' : o.bonus + ' · ' + cost + ' gold') +
      '</span>';
  });
}
function preview() {
  if (!panel.open) return;
  if (!player.voyage || player.voyage.swim || player.voyage.board || state.dead) {
    panel.close();
    return;
  }
  refit();
  const g = canvas.getContext('2d'),
    t = performance.now() * 0.001;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.save();
  g.scale(2, 2);
  g.translate(234, 272);
  for (let i = 0; i < 66; i++) {
    const x = ((i * 93 + t * 23) % 490) - 280,
      y = Math.sin(i * 625) * 88 + 13;
    g.fillStyle = i % 2 ? '#bffefc49' : '#9ae1fc38';
    g.fillRect(x, y, 7 + (i % 30), 1);
  }
  onSurface(g, () => {
    g.scale(1.11, 1.11);
    ship(t, Math.PI, 780, 0, design);
  });
  g.restore();
  requestAnimationFrame(preview);
}
export function shipwright() {
  if (!player.voyage || player.voyage.swim || player.voyage.board || panel?.open) return;
  if (!panel) {
    panel = document.createElement('dialog');
    panel.id = 'shipwright';
    panel.setAttribute('aria-label', 'Sunfin shipwright');
    panel.innerHTML =
      '<header><div><small>SALTWIND  /  SHIPWRIGHT</small><h2>The Sunfin</h2></div><button data-close aria-label="Close">×</button></header>' +
      '<section><div class="shipPreview"><span>N</span><canvas width="900" height="760"></canvas><small>LIVE PREVIEW</small></div><div class="outfit">' +
      schemes
        .map(
          ([part, ...options], i) =>
            '<div><label>' +
            part +
            '<strong id="tone' +
            i +
            '"></strong></label><div>' +
            options
              .map(
                ([name, sw], j) =>
                  '<button title="' +
                  name +
                  '" aria-label="' +
                  part +
                  ' · ' +
                  name +
                  '" data-part="' +
                  i +
                  '" data-tone="' +
                  j +
                  '" style="--dye:' +
                  sw +
                  '">' +
                  (i === 2 ? badges[j] : '') +
                  '</button>',
              )
              .join('') +
            '</div></div>',
        )
        .join('') +
      '</div></section><div class="refit"><small></small><div>' +
      upgrades.map((_, i) => '<button data-upgrade="' + i + '"></button>').join('') +
      '</div></div><footer><button data-original>Original</button><button data-save>Apply design</button></footer>';
    canvas = panel.querySelector('canvas');
    document.body.append(panel);
    panel.onclick = (e) => {
      const el = e.target.closest('button');
      if (!el) return;
      const d = el.dataset;
      if ('upgrade' in d) queueAction({ type: 'helm', upgrade: +d.upgrade, level: rank(localSlot.progress, +d.upgrade) });
      if ('close' in d) panel.close();
      if ('original' in d) design = 0;
      if ('tone' in d) {
        const shift = +d.part * 3;
        design = (design & ~(7 << shift)) | (+d.tone << shift);
      }
      if ('save' in d) {
        queueAction({ type: 'helm', style: design });
        panel.close();
      }
      refresh();
    };
    panel.addEventListener('keydown', (e) => e.stopPropagation());
  }
  clearInput();
  design = player.voyage.style || 0;
  refresh();
  if (player.voyage.helm) queueAction({ type: 'helm' });
  panel.showModal();
  preview();
}
const landKeys = [
  ['j', 'Cannon'],
  ['e', 'Swim / dock'],
  ['2', 'Overboard'],
  [' ', 'Pilot'],
  ['shift', 'Full sail'],
  ['3', 'Shipwright'],
];
const boardKeys = [
  ['j', 'Slash'],
  ['shift', 'Dodge'],
  ['e', 'Loot'],
  ['2', 'Retreat'],
];
const swimKeys = [
  ['j', 'Lance'],
  ['1', 'Pulse'],
  ['shift', 'Surge'],
  ['x', 'Descend'],
  ['z', 'Rise'],
  [' ', 'Dive'],
  ['2', 'Ship'],
];
export function deckHud() {
  const v = player.voyage;
  if (!v && !tools) return;
  if (!tools) {
    tools = document.createElement('div');
    tools.id = 'deckTools';
    document.getElementById('hud').append(tools);
    tools.onpointerdown = (e) => {
      const k = e.target.closest('button')?.dataset.command;
      if (!k) return;
      e.preventDefault();
      e.stopPropagation();
      if (k === '3') return shipwright();
      if (['j', 'x', 'z'].includes(k)) {
        localSlot.live.keys[k] = true;
        const up = () => {
          localSlot.live.keys[k] = false;
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
        };
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
        if (k === 'j') queueAction({ type: 'attack' });
      } else if (k === 'e') queueAction({ type: 'interact' });
      else if (k === 'shift' || k === ' ') queueAction({ type: 'helm', boost: k === 'shift' });
      else queueAction({ type: 'cast', slot: +k - 1 });
    };
  }
  const next = v && !state.dead ? (v.board ? 'board' : v.swim ? 'swim' : 'sail') : '';
  if (next !== mode) {
    mode = next;
    tools.parentElement.classList.toggle('atSea', !!mode);
    tools.hidden = !mode;
    if (mode)
      tools.innerHTML = (v.board ? boardKeys : v.swim ? swimKeys : landKeys)
        .map(([k, n]) => '<button data-command="' + k + '"><kbd>' + keyHtml(k) + '</kbd><span>' + n + '</span></button>')
        .join('');
  }
  if (!mode) return;
  const show = (key, name, time = 0) => {
    const b = tools.querySelector('[data-command="' + key + '"]');
    b.querySelector('span').textContent = time > 0 ? time.toFixed(1) + ' s' : name;
    b.classList.toggle('charging', time > 0);
  };
  if (v.board) {
    show('shift', 'Dodge', v.board.cool - state.time);
    return;
  }
  if (!v.swim) {
    show('j', 'Cannon', v.reloadGun - state.time);
    show('e', boardable(player) ? 'Board' : boardable(player, true) ? 'Occupied' : v.land ? 'Land' : 'Swim / dock');
  } else show('2', 'Ship', v.repairAt - state.time);
  show(' ', v.swim ? (v.auto > 0 || (!v.auto && v.metres > 0.5) ? 'Surface' : 'Dive') : v.helm ? 'Manual' : 'Pilot');
  show('shift', v.swim ? 'Surge' : 'Full sail', v.cool);
  if (v.swim) show('1', 'Pulse', v.resonate - state.time);
  tools.parentElement.classList.toggle('seaBoss', !!sovereign() && joinDeep(chartPoint(player), v));
}
