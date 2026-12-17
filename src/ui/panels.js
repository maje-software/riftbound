// Bag, gear, character, talents and shop panels, tooltips.
import { clearInput, queueAction } from '../core/actions.js';
import { bag, gear, lootState, player, skills, state } from '../core/state.js';
import { rarityColors } from '../items/gear.js';
import { canPay } from '../items/loot.js';
import { costText, offers } from '../items/shop.js';
import { classOf, raceOf } from '../player/origins.js';
import { statLine, statTotals } from '../player/progress.js';
import { frontTab } from './frontierPanel.js';

export let activePanel = null;
export function togglePanel(which) {
  const el = document.getElementById(which);
  if (state.started && !state.dead && !state.shopOpen && !frontTab) {
    queueAction({ type: 'menuPause', open: activePanel !== which });
    clearInput();
  }
  if (activePanel === which) {
    el.style.display = 'none';
    activePanel = null;
    itemHoverTip.style.display = 'none';
    return;
  }
  ['characterPanel', 'bagPanel'].forEach((id) => (document.getElementById(id).style.display = 'none'));
  itemHoverTip.style.display = 'none';
  activePanel = which;
  el.style.display = 'grid';
}
function itemTooltip(it, slotLabel = '') {
  if (!it) return `${slotLabel}: Empty`;
  const lore = it.lore || 'No known lore. Just a simple, ordinary item.';
  const old = it.equipSlot ? gear[it.equipSlot] : null,
    comparison =
      it.equipSlot && !slotLabel
        ? '\n\nCompared with ' +
          (old?.name || 'empty slot') +
          '\n' +
          ['vitality', 'attack', 'defense', 'haste', 'crit']
            .map((k) => {
              const a = old?.stats?.[k] || 0,
                b = it.stats?.[k] || 0;
              return a === b ? null : k + ': ' + a + ' → ' + b + ' (' + (b > a ? '+' : '') + (b - a) + ')';
            })
            .filter(Boolean)
            .join('\n')
        : '';
  return `${it.name}\n${it.description || 'A basic item.'}\n${lore}\n${statLine(it.stats)}${it.qty > 1 ? '\nQuantity: ' + it.qty : ''}${comparison}\nID: ${it.id}`;
}
export const itemHoverTip = document.getElementById('itemHoverTip');
function showItemTooltip(el, x, y) {
  const detail = el?.dataset?.tooltip;
  if (!detail) {
    itemHoverTip.style.display = 'none';
    return;
  }
  itemHoverTip.textContent = detail;
  itemHoverTip.style.display = 'block';
  const pad = 12,
    w = itemHoverTip.offsetWidth,
    h = itemHoverTip.offsetHeight;
  let left = x + 16,
    top = y + 16;
  if (left + w > innerWidth - pad) left = x - w - 16;
  if (top + h > innerHeight - pad) top = y - h - 16;
  itemHoverTip.style.left = Math.max(pad, Math.min(innerWidth - w - pad, left)) + 'px';
  itemHoverTip.style.top = Math.max(pad, Math.min(innerHeight - h - pad, top)) + 'px';
}
let bagFilter = 'All';
export function renderBag() {
  const indices = bag
    .map((it, i) => ({ it, i }))
    .filter(
      ({ it }) =>
        bagFilter === 'All' ||
        (bagFilter === 'Gear'
          ? !!it.equipSlot
          : bagFilter === 'Materials'
            ? ['Material', 'Currency'].includes(it.type)
            : !it.equipSlot && !['Material', 'Currency'].includes(it.type)),
    )
    .sort(
      (a, b) =>
        ['Legendary', 'Epic', 'Rare', 'Common'].indexOf(a.it.rarity || 'Common') -
        ['Legendary', 'Epic', 'Rare', 'Common'].indexOf(b.it.rarity || 'Common'),
    );
  document.getElementById('bagWallet').textContent = `◈ ${lootState.coins} Ashen Coins · ${lootState.materials} materials`;
  const slots = Array.from({ length: Math.max(8, indices.length) }, (_, j) => indices[j] || null);
  document.getElementById('bagItems').innerHTML = slots
    .map((entry, j) => {
      const it = entry?.it,
        i = entry?.i ?? j;
      return it
        ? `<div class="bag-item" ${it.equipSlot ? `data-equip="${i}" style="--rarity:${rarityColors[it.rarity] || '#bcb1e6'}"` : ''} ${it.id === 'item_potion_001' ? `data-use="${i}"` : ``} data-tooltip="${itemTooltip(it).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/\n/g, '&#10;')}" aria-label="${it.name}"><span class="slot-number">${i + 1}</span><span class="item-icon">${it.icon || { item_potion_001: '🧪', item_shard_001: '🔶', item_scrap_001: '⚙️' }[it.id] || '📦'}</span><b>${it.name}${it.qty > 1 ? ` ×${it.qty}` : ``}</b>${it.id === 'item_potion_001' ? `<small>CLICK TO HEAL</small>` : ``}${it.equipSlot ? `<small>${it.rarity || 'Common'} · EQUIP</small>` : ``}</div>`
        : `<div class="bag-item empty" aria-label="Empty bag slot"><span class="slot-number">${i + 1}</span><span class="item-icon">＋</span><small>Empty</small></div>`;
    })
    .join('');
}
export function renderGear() {
  const label = document.getElementById('originSummary');
  if (label) label.textContent = player.classId ? raceOf().name + ' · ' + classOf().name : 'Legacy wanderer';
  const icons = { head: '🪖', chest: '🛡️', hands: '🧤', legs: '🥾', mainhand: '⚔️', offhand: '🔰' };
  const labels = { head: 'Head', chest: 'Chest', hands: 'Hands', legs: 'Legs', mainhand: 'Main hand', offhand: 'Off hand' };
  document.querySelectorAll('.gear-slot[data-slot]').forEach((el) => {
    const slot = el.dataset.slot,
      it = gear[slot];
    const detail = itemTooltip(it, labels[slot]);
    el.classList.toggle('empty', !it);
    el.dataset.tooltip = detail;
    el.setAttribute('aria-label', detail.replace(/\n/g, ' '));
    el.innerHTML = `<span class="item-icon">${it ? it.icon || icons[slot] : '＋'}</span>`;
    el.style.borderColor = it?.rarity ? rarityColors[it.rarity] : '';
  });
  const totals = statTotals();
  document.getElementById('characterStats').innerHTML = Object.entries(totals)
    .map(
      ([k, v]) =>
        `<div class="char-stat"><span>${{ vitality: 'Vitality', attack: 'Attack', defense: 'Defense', haste: 'Haste', crit: 'Critical' }[k] || k}</span><b>${v}${k === 'crit' || k === 'haste' ? '%' : ''}</b></div>`,
    )
    .join('');
}
export function renderTalents() {
  const labels = [
    ['Basic damage +7', 'Projectile speed +45', 'Basic damage +5'],
    ['Nova radius +25', 'Nova damage +8', 'Slow lasts longer'],
    ['Power duration +1s', 'Power damage +5', 'Power radius +18'],
    ['Healing +12', 'Restore +5 energy', 'Healing +20%'],
    ['Riftstep distance +35', 'Extra invulnerability', 'Rift burst damage +8'],
  ];
  document.getElementById('talentgrid').innerHTML = skills
    .map(
      (sk, i) =>
        `<section class="talent-branch"><h3>${sk.name} · LEVEL ${sk.level}</h3><p>${sk.xp}/${sk.next} category XP · ${sk.points} talent point(s)</p>${labels[i].map((label, j) => `<button data-talent="${i}" data-node="${j}" ${sk.points <= 0 || sk.talents[j] >= 3 ? 'disabled' : ''}>${label} · RANK ${sk.talents[j]}/3</button>`).join('')}</section>`,
    )
    .join('');
  document.getElementById('talentpoints').textContent = 'Talent points are earned separately in each spell category.';
}
export const merchantPanel = document.getElementById('merchantPanel'),
  arenaHud = document.getElementById('shadowHud');
export function renderShop() {
  document.getElementById('shopWallet').textContent =
    `${lootState.coins} Ashen Coins  •  ${lootState.counts.bone || 0} Demon Bones  •  ${lootState.counts.hide || 0} Beast Hides  •  ${lootState.counts.frostCrystal || 0} Frostbound Crystals`;
  document.getElementById('shopOffers').innerHTML = offers
    .map(
      (o, i) =>
        `<div class="shopOffer"><b style="color:${rarityColors[o.rarity] || '#cbb9ee'}">${o.name}</b><p>${o.desc}</p><p>${costText(o.cost)}</p><button data-buy="${i}" ${canPay(o.cost) ? '' : 'disabled'}>${canPay(o.cost) ? 'BUY' : 'INSUFFICIENT MATERIALS'}</button></div>`,
    )
    .join('');
}
export function setActivePanel(v) {
  return (activePanel = v);
}

// Runs once at startup, called by main.js.
export function setupPanels() {
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('[data-tooltip]');
    if (el) showItemTooltip(el, e.clientX, e.clientY);
  });
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('[data-tooltip]');
    if (el && itemHoverTip.style.display === 'block') showItemTooltip(el, e.clientX, e.clientY);
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest?.('[data-tooltip]');
    if (el && !el.contains(e.relatedTarget)) itemHoverTip.style.display = 'none';
  });
  document.getElementById('bagItems').addEventListener('click', (e) => {
    const use = e.target.closest('[data-use]');
    if (use) {
      queueAction({ type: 'usePotion', index: Number(use.dataset.use) });
      return;
    }
    const el = e.target.closest('[data-equip]');
    if (el && !state.dead && !state.won) queueAction({ type: 'equip', index: Number(el.dataset.equip) });
  });
  document.getElementById('closeShop').onclick = () => queueAction({ type: 'closeShop' });
  merchantPanel.addEventListener('click', (e) => {
    if (e.target === merchantPanel) {
      queueAction({ type: 'closeShop' });
      return;
    }
    const b = e.target.closest('[data-buy]');
    if (!b || !state.shopOpen) return;
    queueAction({ type: 'buy', index: Number(b.dataset.buy) });
  });
  document.getElementById('bagFilter').addEventListener('change', (e) => {
    bagFilter = e.target.value;
    renderBag();
  });
}
