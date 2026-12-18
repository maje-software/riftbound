// Character portrait, quick actions, world directions, cooldown feedback and equipment preview.
import { weaponArt } from '../player/armory.js';
import { icon } from './icons.js';
import { tracking, showTarget } from './tracker.js';
import { blessings, trial } from '../encounters/boons.js';
import { queueAction } from '../core/actions.js';
import { bag, localSlot, player, state } from '../core/state.js';
import { unspent } from '../player/talents.js';
import { classOf } from '../player/origins.js';
import { progress } from '../player/progress.js';
import { BOOK, story, stepOf } from '../quests/journey.js';
import { personById } from '../quests/people.js';
import { paintHero } from '../render/hero.js';
import { pin, onMap } from '../render/minimap.js';
import { frontSettings, frontTab } from './frontierPanel.js';
import { waitingForMenu, activePanel, togglePanel } from './panels.js';
import { showToast } from './hud.js';

const el = (id) => document.getElementById(id);
const write = (id, value) => {
  const o = el(id);
  if (o.textContent !== String(value)) o.textContent = value;
};
const potion = (it) => it.id === 'item_potion_001';
export function quickHeal() {
  if (!state.started || state.dead || state.won || state.talentsPaused || state.shopOpen) return;
  const index = bag.findIndex(potion);
  if (index < 0) return showToast('No healing potions left');
  if (player.hp >= player.max) return showToast('Already at full vitality');
  queueAction({ type: 'quickHeal' });
}
let lastKeys = '';
export function refreshKeys(icons) {
  const keys = icons
    .map((_, i) => frontSettings.bindings[i + 1])
    .join('')
    .toUpperCase();
  if (lastKeys === keys) return;
  lastKeys = keys;
  icons.forEach(({ b }, i) => (b.querySelector('kbd').textContent = keys[i]));
}
let previous = '';
export function destinations() {
  const side = progress().war?.side;
  const main = side && BOOK.find((q) => q.side === side && q.chapter && !story().done[q.id]);
  const step = main && stepOf(main);
  const options = tracking.id
    ? []
    : !side
      ? [
          ['edda', 'Dawnhold'],
          ['ysolde', 'Veilspire'],
        ]
      : main && !step
        ? [[main.giver, personById(main.giver).name]]
        : [];
  const key = JSON.stringify(options);
  if (previous === key) return;
  previous = key;
  el('destinations').replaceChildren(
    ...options.map(([id, name]) => {
      const b = document.createElement('button');
      b.textContent = '◇  ' + name;
      b.title = 'Mark ' + personById(id).name + ' on the atlas';
      b.onclick = () => {
        const { x, y } = personById(id);
        pin.at = { x, y, name };
        showToast(name + ' marked on the atlas');
        b.blur();
      };
      return b;
    }),
  );
}
let draftKey = '';
function updateBoonPanel() {
  const t = trial(),
    panel = el('boonPanel'),
    active = !!t?.offer.length && !state.dead;
  panel.hidden = !active;
  const ranks =
    t &&
    Object.keys(t.ranks)
      .map((k) => blessings[k].name + ' ×' + t.ranks[k])
      .join(' · ');
  write('trialBuild', ranks || '');
  const key = active ? [t.run, t.wave, ...t.offer].join('-') : '';
  if (draftKey === key) return;
  draftKey = key;
  if (!active) return;
  panel.replaceChildren(
    ...t.offer.map((pick) => {
      const { name, text, icon } = blessings[pick],
        b = document.createElement('button');
      b.type = 'button';
      b.dataset.boon = pick;
      b.innerHTML =
        '<i style="background-position:' +
        (icon % 5) * 25 +
        '% ' +
        (Math.floor(icon / 5) * 100) / 5 +
        '%"></i><strong>' +
        name +
        '</strong><small>' +
        text +
        '</small>';
      b.onclick = () => {
        queueAction({ type: 'boon', run: t.run, wave: t.wave, pick });
        b.blur();
      };
      return b;
    }),
  );
}
export function updateRibbon() {
  updateBoonPanel();
  const portrait = el('heroPortrait').firstElementChild;
  if (portrait.dataset.hero !== player.classId) portrait.dataset.hero = player.classId || 'warrior';
  write('heroName', localSlot.name);
  write('heroClass', classOf().name);
  write('potionCount', bag.filter(potion).length);
  const [art, desc, num, cd] = weaponArt(),
    b = el('weaponArt');
  if (b.dataset.name !== art) {
    b.dataset.name = art;
    b.innerHTML = icon(num) + '<em id="artCount"></em><kbd>X</kbd>';
    b.dataset.tip = art + ' · 14 Ember · ' + cd + 's · ' + desc;
    b.setAttribute('aria-label', b.dataset.tip);
  }
  const left = (player.artReady || 0) - state.time;
  b.classList.toggle('spent', left > 0 || player.energy < 14);
  write('artCount', left > 0 ? left.toFixed(1) : '');
  const points = unspent();
  write('unspent', points > 0 ? points : '');
  el('quickHeal').classList.toggle('spent', !bag.some(potion));
  el('quickDash').classList.toggle('spent', player.dashCd > 0 || player.alt > 0 || player.energy < 12);
  write('dashCount', player.dashCd > 0 ? player.dashCd.toFixed(1) : '');
  el('top').classList.toggle('danger', player.hp < player.max * 0.28 && !state.dead);
  const bearing = el('bearing');
  bearing.hidden = !pin.at || !onMap() || !state.started;
  if (!bearing.hidden) {
    const dx = pin.at.x - player.x,
      dy = pin.at.y - player.y;
    bearing.firstElementChild.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
    bearing.querySelector('b').textContent = (pin.at.name || 'Map pin') + '   ·   ' + Math.round(Math.hypot(dx, dy) / 10) + ' m';
  }
}
let dollFrame;
function doll() {
  if (activePanel !== 'characterPanel') return;
  const canvas = el('paperDoll'),
    g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.translate(231, 365);
  g.scale(5.5, 5.5);
  const t = performance.now() / 1000;
  paintHero(g, { ...player, face: 0.49, walkCycle: 0, walkBlend: 0, swordSwing: 0 }, t, -0.54 + 0.045 * Math.sin(t * 3));
  dollFrame = requestAnimationFrame(doll);
}
export function setupRibbon() {
  new MutationObserver(() => {
    cancelAnimationFrame(dollFrame);
    if (activePanel === 'characterPanel') dollFrame = requestAnimationFrame(doll);
  }).observe(el('characterPanel'), { attributes: true, attributeFilter: ['style'] });
  el('bearing').lastElementChild.onclick = () => {
    showTarget(null, pin);
    pin.at = null;
  };
  el('weaponArt').onclick = () => queueAction({ type: 'weapon' });
  el('quickHeal').onclick = quickHeal;
  el('quickDash').onclick = () => queueAction({ type: 'dash' });
  el('interactMobile').onclick = () => queueAction({ type: 'interact' });
  el('heroPortrait').dataset.ui = 'characterPanel';
  el('hud').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    b.blur();
    const ui = b.dataset.ui;
    if (!ui || state.dead || state.shopOpen || frontTab || waitingForMenu() || !state.started) return;
    if (ui === 'talents') queueAction({ type: 'openTalents' });
    else togglePanel(ui);
  });
}
