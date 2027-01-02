// Options → Debug menu. Keep filters and the visible page stable while waiting on the host.
import './debugMenu.css';
import { queueAction } from '../core/actions.js';
import { NET } from '../core/session.js';
import { bag, lootState, player } from '../core/state.js';
import { debugItems, debugProfile, debugSets, maxDebugLevel } from '../items/debug.js';
import { fitDrop, dual, handLabel, hand } from '../items/loadout.js';
import { itemPower } from '../items/powers.js';
import { rarityColors } from '../items/gear.js';
import { statLine } from '../items/attributes.js';
import { safe } from './html.js';
import { itemArt } from './icons.js';

const groups = {
  mainhand: 'Main hand',
  offhand: 'Off hand',
  head: 'Head',
  shoulders: 'Shoulders',
  neck: 'Neck',
  cloak: 'Cloak',
  chest: 'Chest',
  hands: 'Hands',
  legs: 'Legs',
  ring: 'Rings',
  trinket: 'Trinkets',
  consumable: 'Consumables',
  gem: 'Gems',
  mount: 'Mounts',
  pickup: 'Pickups',
  goods: 'Goods',
  evidence: 'Quest finds',
};
const size = 10;
const normal = (text) => text.toLowerCase().replace(/[’']/g, '');
const enabled = () => NET.role === 'solo' || NET.testing;
const locked = 'The host must enable Room testing in Options.';
export function debugLink() {
  return `<div class="debugLink"><button data-debug-open>Debug menu</button><span>Test the Helix Engine, unlock the endgame or grant gear and levels. Changes are saved.</span></div>`;
}
export function refreshDebug(message) {
  const status = document.getElementById('debugStatus');
  if (!status) return;
  const allowed = enabled();
  const text = allowed
    ? `Level ${player.level} · ${lootState.coins.toLocaleString('en-US')} gold · ${bag.length} in bag`
    : locked;
  if (status.textContent !== text) status.textContent = text;
  const box = document.getElementById('debugTools');
  if (box.dataset.profile !== debugProfile()) return mountDebug(box.parentElement, message);
  for (const b of box.querySelectorAll('[data-helix]:not([data-helix="rim"])')) b.disabled = NET.role === 'guest';
  if (box.disabled === allowed) box.disabled = !allowed;
  if (message) {
    document.getElementById('debugResult').textContent = message;
    if (message.startsWith('Level ')) {
      const level = document.getElementById('debugLevel');
      level.value = '';
      level.placeholder = player.level;
    }
  }
}

export function mountDebug(el, message) {
  const previous = el.querySelector('#debugTools');
  if (previous?.dataset.profile === debugProfile()) return refreshDebug(message);
  const items = [...debugItems().values()]
    .map((entry) => {
      const item = { ...entry.item };
      if (!item.bound || item.bound === player.classId) fitDrop(item, item.order || player.classId);
      return { ...entry, item };
    })
    .sort(
      (a, b) =>
        Object.keys(rarityColors).indexOf(b.item.rarity) - Object.keys(rarityColors).indexOf(a.item.rarity) ||
        a.item.name.localeCompare(b.item.name),
    );
  const matches = (slot, entry) => slot === entry.group || (hand(slot) && dual(player.classId, entry.item));
  const options = Object.entries(groups)
    .map(([id, label]) => `<option value="${id}">${label} (${items.filter((e) => matches(id, e)).length})</option>`)
    .join('');
  const sets = [...debugSets()].map(([name, n]) => `<option value="${safe(name)}">${safe(name)} · ${n} pieces</option>`).join('');
  el.innerHTML = `<div class="debugHead"><strong id="debugStatus"></strong><span>Changes are saved to this character.</span></div>
    <fieldset id="debugTools">
    <div class="debugActions"><button data-grant="gold">+10,000 gold</button><button data-grant="level">+1 level</button>
    <form id="levelForm"><input id="debugLevel" type="number" min="1" max="${maxDebugLevel}" step="1" required placeholder="${player.level}"
      aria-label="Target level" title="Level 1–${maxDebugLevel}. Changing level clears current XP. Lowering it removes excess talent ranks first.">
      <button type="submit">Set level</button></form>
    <output id="debugResult" aria-live="polite">Select an item to spawn it.</output></div>
    <div class="debugActions debugHelix">
      <strong>Helix Engine</strong>
      <button data-helix="cycle" title="Clear the current Helix objective and its guards">Finish platform trial</button>
      <button data-helix="throne" title="Bring the raid to the west checkpoint outside ORISON’s pull range">Teleport to ORISON</button>
      <button data-helix="replay" title="Bring the raid to the throne and replay the full speech before combat">Replay ORISON intro</button>
      <button data-helix="ending">Play ORISON finale &amp; unlock endgame</button>
      <button data-helix="rim">Teleport to the Unmaking</button>
      <small>Host controls the raid. The finale permanently opens the Rift for this campaign without granting loot.</small>
    </div>
    <div class="debugSet"><select id="debugSet" aria-label="Tier set">${sets}</select>
    <button data-equip-set>Spawn &amp; equip set</button><button data-great-set>Equip 2H set</button></div>
    <div class="debugSearch"><input type="search" aria-label="Search items" placeholder="Search items, sets or sources…" maxlength="80">
    <select id="debugSlot" aria-label="Item slot"><option value="">All slots (${items.length})</option>${options}</select>
    <select id="debugTier" aria-label="Item rarity"><option value="">All rarities</option>${Object.keys(rarityColors)
      .map((r) => '<option>' + r + '</option>')
      .join('')}</select></div>
    <div class="debugPages"><span></span><button data-page="-1" aria-label="Previous items">‹ Prev</button><button data-page="1" aria-label="Next items">Next ›</button></div>
    <div class="debugList"></div></fieldset>`;
  const root = el.querySelector('#debugTools'),
    search = root.querySelector('input[type=search]'),
    slot = root.querySelector('#debugSlot'),
    tier = root.querySelector('#debugTier'),
    pages = root.querySelector('.debugPages');
  root.dataset.profile = debugProfile();
  if (previous) {
    // A two-handed set can change the available slots without closing this menu.
    for (const selector of ['input[type=search]', '#debugSlot', '#debugTier', '#debugSet'])
      root.querySelector(selector).value = previous.querySelector(selector).value;
  }
  let page = 0;
  function draw() {
    const term = normal(search.value.trim());
    const filtered = items.filter(
      ({ item, group, source }) =>
        (!slot.value || matches(slot.value, { item, group })) &&
        (!tier.value || tier.value === item.rarity) &&
        normal(
          [item.name, item.weapon, item.weapon === 'knives' ? 'dagger' : '', item.rarity, item.set, groups[group], source].join(
            ' ',
          ),
        ).includes(term),
    );
    const first = page * size,
      entries = filtered.slice(first, first + size);
    pages.querySelector('span').textContent = entries.length
      ? `${first + 1}–${first + entries.length} of ${filtered.length} items`
      : 'No matches. Try a different slot or search.';
    pages.querySelector('[data-page="-1"]').disabled = !page;
    pages.querySelector('[data-page="1"]').disabled = first + size >= filtered.length;
    root.querySelector('.debugList').innerHTML = entries
      .map(({ id, item, group, source }) => {
        const detail = [
          item.rarity,
          handLabel(player.classId, item) || groups[group],
          item.weapon === 'knives' ? '' : item.weapon,
          source,
        ]
          .filter(Boolean)
          .join(' · ');
        const tip = [detail, item.desc || statLine(item.stats, ''), itemPower(item)?.text, item.lore].filter(Boolean).join('\n');
        return `<button class="debugItem" data-grant="${safe(id)}" title="${safe(tip)}" aria-label="Spawn ${safe(item.name)}">
        ${itemArt(item)}<span><b style="color:${rarityColors[item.rarity] || '#f1e1ba'}">${safe(item.name)}</b>
        <small>${safe(detail)}</small></span><i aria-hidden="true">+</i></button>`;
      })
      .join('');
  }
  const level = root.querySelector('#debugLevel');
  root.querySelector('#levelForm').onsubmit = (e) => {
    e.preventDefault();
    if (enabled()) queueAction({ type: 'debugGrant', id: 'setLevel', level: level.valueAsNumber });
  };
  level.oninput = () => {
    const target = level.valueAsNumber;
    document.getElementById('debugResult').textContent = !level.validity.valid
      ? 'Enter a whole level from 1 to ' + maxDebugLevel
      : target < player.level
        ? 'Clears current XP and removes excess talent ranks.'
        : 'Changing level clears current XP.';
  };
  root.oninput = (e) => {
    if (e.target !== search && e.target !== slot && e.target !== tier) return;
    page = 0;
    draw();
  };
  root.onclick = (e) => {
    const button = e.target.closest('button');
    if (!button || button.disabled || !enabled()) return;
    if (button.dataset.helix) {
      queueAction({ type: 'debugHelix', id: button.dataset.helix });
    } else if (button.hasAttribute('data-great-set')) {
      queueAction({ type: 'debugGrant', id: 'equipGreatSet', set: root.querySelector('#debugSet').value });
    } else if (button.hasAttribute('data-equip-set')) {
      queueAction({ type: 'debugGrant', id: 'equipSet', set: root.querySelector('#debugSet').value });
    } else if (button.dataset.page) {
      page += Number(button.dataset.page);
      draw();
    } else if (button.dataset.grant) queueAction({ type: 'debugGrant', id: button.dataset.grant });
  };
  draw();
  refreshDebug(message);
}
