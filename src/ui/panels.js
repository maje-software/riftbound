// Bag, gear, character, talents and shop panels, tooltips.
import { NET } from '../core/session.js';
import { talking } from './dialogue.js';
import { chestAt } from '../world/coffers.js';
import { equipmentSlot, handLabel, twoHanded, fitsPicker, weaponLock, family, paired } from '../items/loadout.js';
import { labels, title, unit, tierNote, itemCard, itemHoverTip, previewPattern } from './itemCards.js';
import { watchDrop } from '../render/fieldDrops.js';
import { pointer } from '../render/pointer.js';
import { canvas } from '../render/canvas.js';
import { sealDesk } from './sealDesk.js';
import { talentPauseHint, spentTotal } from '../player/talents.js';
import { prettyKey, withKeys } from './bindings.js';
import { itemArt, talentSummary, talentWindow } from './icons.js';
import { clearInput, queueAction } from '../core/actions.js';
import { bag, gear, lootState, player, state, localSlot, slots } from '../core/state.js';
import { rarityColors } from '../items/gear.js';
import './shop.css';
import { playSfx } from '../audio/audio.js';
import { canPay, goldPrice } from '../items/loot.js';
import { offerLock, offers, shopDiscount, shopPrice } from '../items/shop.js';
import { routeClock, routeSeconds, routes } from '../world/prosperity.js';
import { VENDORS } from '../items/vendors.js';
import { classOf, raceOf } from '../player/origins.js';
import { forgeInspection } from './armours.js';
import { tierSets } from '../items/sets.js';
import { attackFloor, setPieces, attackSpeedFromLevel, recoveryTime, sheetTotals } from '../player/progress.js';
import { frontTab } from './frontierPanel.js';
import { safe } from './html.js';

export { itemHoverTip };
export let activePanel = null;
// Let rapid menu changes take effect even if the close action is still waiting for the next tick.
export function waitingForMenu() {
  // On a guest the host may still be reporting a window that was just closed.
  // Use the local windows for shortcuts. Movement and actions still obey the host.
  if (NET.role === 'guest')
    return !!(activePanel || frontTab || talking() || document.getElementById('talents').style.display === 'grid');
  return state.talentsPaused && !localSlot.actions.some((a) => a.type === 'menuPause' && !a.open);
}
export function togglePanel(which) {
  playSfx(activePanel === which ? 'clasp' : 'folio');
  if (activePanel === 'bagPanel') endBrowse();
  const el = document.getElementById(which);
  if (which === 'characterPanel') renderGear();
  if (which === 'bagPanel') renderBag();
  if (state.started && !state.dead && !state.shopOpen && !frontTab) {
    queueAction({ type: 'menuPause', open: activePanel !== which });
    clearInput();
  }
  if (activePanel === which) {
    if (el.contains(document.activeElement)) document.activeElement.blur();
    el.style.display = 'none';
    activePanel = null;
    hideTooltip();
    return;
  }
  ['characterPanel', 'bagPanel'].forEach((id) => (document.getElementById(id).style.display = 'none'));
  hideTooltip();
  activePanel = which;
  el.style.display = 'grid';
}
let tooltipTarget, tooltipOther, tooltipAt, tooltipDrop;
function inspection(el) {
  const d = el.dataset;
  if (d.bin) {
    const store = d.bin === 'bag';
    return { item: (store ? bag : chestAt(Number(d.key))?.items)?.[Number(d.index)], mode: store ? 'store' : 'take' };
  }
  if (d.inspect !== undefined) return { item: bag[Number(d.inspect)], mode: 'bag', slot: browse?.slot };
  if (d.slot && gear[d.slot]) return { item: { ...gear[d.slot], equipSlot: d.slot }, mode: 'worn', slot: d.slot };
  if (d.shopItem !== undefined) {
    const vendor = VENDORS[state.shopOpen];
    const ware = (vendor?.wares || offers)[Number(d.shopItem)];
    if (!ware) return;
    // Wandering traders randomise rolls on purchase. Keep their authored estimate separate from fixed comparisons.
    const item = ware.equipSlot
      ? previewPattern(ware)
      : { ...ware, type: ware.tonic ? 'Consumable' : vendor ? 'Merchant goods' : 'Rolled on purchase' };
    return { item, mode: 'shop', cost: shopPrice(ware.cost), lock: offerLock(ware) };
  }
  if (d.forgeItem !== undefined) {
    const info = forgeInspection(Number(d.forgeItem));
    if (info?.mode === 'enchant') return { ...info, slot: info.item.equipSlot };
    if (info?.item.equipSlot && info.mode === 'forge') return { ...info, item: previewPattern(info.item) };
    return info;
  }
}
export function hideTooltip() {
  tooltipTarget?.removeAttribute('aria-describedby');
  tooltipTarget = null;
  tooltipDrop = null;
  itemHoverTip.style.display = 'none';
}
function showItemTooltip(el, x, y, other = false, drop) {
  const pad = 12;
  tooltipAt = [x, y];
  if (tooltipTarget !== el || tooltipDrop !== drop || tooltipOther !== other || itemHoverTip.style.display !== 'block') {
    tooltipTarget?.removeAttribute('aria-describedby');
    const data = drop ? { item: drop, mode: 'drop' } : inspection(el);
    itemHoverTip.classList.toggle('itemCard', !!data?.item);
    itemHoverTip.classList.toggle('comparison', !!data?.item?.equipSlot);
    itemHoverTip.classList.remove('splitCard');
    if (data?.item) itemCard(data, other);
    else itemHoverTip.textContent = el.dataset.tooltip;
    itemHoverTip.style.display = 'block';
    itemHoverTip.style.zoom = '';
    const available = innerHeight - 2 * pad;
    if (itemHoverTip.offsetHeight > available && innerWidth >= 708 && itemHoverTip.querySelector('.itemDetails'))
      itemHoverTip.classList.add('splitCard');
    if (itemHoverTip.classList.contains('splitCard')) {
      const sets = itemHoverTip.querySelectorAll('.tierNote');
      if (sets.length > 1) itemHoverTip.querySelector('.itemFace').append(sets[0]);
    }
    const height = itemHoverTip.offsetHeight;
    if (height > available) itemHoverTip.style.zoom = available / height;
    tooltipTarget = el;
    tooltipDrop = drop;
    tooltipOther = other;
    if (!drop) el.setAttribute('aria-describedby', 'itemHoverTip');
  }
  const { width: w, height: h } = itemHoverTip.getBoundingClientRect(),
    zoom = Number(itemHoverTip.style.zoom) || 1;
  let left = x + 18,
    top = y + 16;
  if (left + w > innerWidth - pad) left = x - w - 18;
  if (top + h > innerHeight - pad) top = y - h - 16;
  // Keep both the hovered slot and adjacent slots clear whenever there is space.
  const card = el
    .closest('#bagPanel .inventory-card,#characterPanel .character-card,#merchantCard,#frontPanel .panel')
    ?.getBoundingClientRect();
  if (card && card.left >= w + 2 * pad) {
    left = card.left - w - pad;
    top = card.top;
  } else if (card) {
    const box = el.getBoundingClientRect();
    if (box.left >= w + 2 * pad) left = box.left - w - pad;
    else if (box.right + w + 2 * pad <= innerWidth) left = box.right + pad;
    else left = box.left + box.width / 2 > innerWidth / 2 ? pad : innerWidth - w - pad;
    top = box.top;
    if (box.left < left + w && box.right > left) top = box.top >= h + 2 * pad ? box.top - h - pad : box.bottom + pad;
  }
  itemHoverTip.style.left = Math.max(pad, Math.min(innerWidth - w - pad, left)) / zoom + 'px';
  itemHoverTip.style.top = Math.max(pad, Math.min(innerHeight - h - pad, top)) / zoom + 'px';
}

// Keep the DOM and high-density icon work bounded even on a long-running campaign.
const PAGE_SIZE = 48;
let page = 0,
  bagFilter = 'All',
  browse;
function endBrowse() {
  if (!browse) return;
  page = browse.page;
  document.getElementById('bagSearch').value = browse.query;
  browse = null;
  document.getElementById('bagPicker').hidden = true;
  document.getElementById('bagFilter').parentElement.hidden = false;
  document.querySelector('#bagPanel h2').textContent = 'Adventurer’s Bag';
}
function browseSlot(slot) {
  const field = document.getElementById('bagSearch');
  browse = { slot, query: field.value, page };
  page = 0;
  field.value = '';
  document.getElementById('bagPicker').hidden = false;
  document.getElementById('bagFilter').parentElement.hidden = true;
  document.querySelector('#bagPanel h2').textContent = labels[slot] + ' · Bag';
  togglePanel('bagPanel');
  document.getElementById('bagItems').scrollTop = 0;
}
export function renderBag() {
  if (activePanel === 'bagPanel') hideTooltip();
  const query = document.getElementById('bagSearch').value.trim().toLowerCase();
  const indices = bag
    .map((it, i) => ({ it, i }))
    .filter(
      ({ it }) =>
        !query ||
        [
          it.name,
          it.rarity,
          it.equipSlot,
          it.weapon,
          handLabel(player.classId, it),
          it.type,
          it.set,
          it.material,
          it.bound,
          ...Object.keys(it.stats || {}),
        ]
          .join(' ')
          .toLowerCase()
          .includes(query),
    )
    .filter(({ it }) =>
      browse
        ? fitsPicker(player.classId, it, browse.slot, gear)
        : bagFilter === 'All' || (bagFilter === 'Gear' ? !!it.equipSlot : !it.equipSlot),
    )
    .sort(
      (a, b) =>
        ['Legendary', 'Epic', 'Rare', 'Common', 'Poor'].indexOf(a.it.rarity || 'Common') -
        ['Legendary', 'Epic', 'Rare', 'Common', 'Poor'].indexOf(b.it.rarity || 'Common'),
    );
  document.getElementById('bagWallet').textContent = `◈ ${lootState.coins} gold`;
  const filtered = browse || query || bagFilter !== 'All';
  const total = indices.length + (indices.length === 1 ? ' item' : ' items');
  document.getElementById('bagResults').textContent = filtered ? 'Showing ' + indices.length + ' of ' + bag.length : total;
  const pages = Math.ceil(indices.length / PAGE_SIZE);
  page = Math.max(0, Math.min(page, pages - 1));
  document.getElementById('bagPages').hidden = pages <= 1;
  document.querySelector('#bagPanel .bag-help').hidden = pages > 1;
  document.getElementById('bagPage').textContent = (page + 1) + ' / ' + Math.max(1, pages);
  document.getElementById('bagPrev').disabled = !page;
  document.getElementById('bagNext').disabled = page + 1 >= pages;
  if (!indices.length && filtered) {
    const empty = query || !browse ? 'No matching items' : 'No other gear for ' + labels[browse.slot] + ' in your bag.';
    document.getElementById('bagItems').innerHTML = '<p class="muted" style="grid-column:1/-1">' + empty + '</p>';
    return;
  }
  // A page contains the original bag indices. Clicking through a filter must never equip a neighbour.
  const slots = indices.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  if (!browse && pages <= 1) while (slots.length < 8) slots.push(null);
  document.getElementById('bagItems').innerHTML = slots.map((entry, j) => (entry ? bagTile(entry) : emptyTile(j))).join('');
}
const emptyTile = (i) =>
  `<div class="bag-item empty" aria-label="Empty bag slot"><span class="slot-number">${i + 1}</span><span class="item-icon">＋</span><small>Empty</small></div>`;
// A guest gets its bag from the host's machine, so names and rarity go through safe().
function bagTile({ it, i }) {
  const name = safe(it.name),
    potion = it.id === 'item_potion_001',
    rarity = it.rarity || 'Common';
  const locked =
    (it.order && it.order !== player.classId) ||
    (it.bound && it.bound !== player.classId) ||
    weaponLock(player.classId, it, equipmentSlot(player.classId, gear, it, false, browse?.slot), gear);
  const what = it.equipSlot
    ? `data-equip="${i}" ${locked ? 'aria-disabled="true"' : ''} style="--rarity:${rarityColors[rarity] || '#bcb1e6'}"`
    : potion || it.tonic
      ? `data-use="${i}"`
      : '';
  const note = potion
    ? 'CLICK TO HEAL'
    : it.tonic
      ? `CLICK TO ${it.tonic === 'apple' ? 'EAT' : 'DRINK'}`
      : it.equipSlot && (locked ? 'CANNOT EQUIP' : `${safe(rarity)} · EQUIP`);
  return `<div class="bag-item" ${what} data-tooltip="${name}" data-inspect="${i}" tabindex="0" ${what ? 'role="button"' : ''} aria-label="${name}"><span class="slot-number">${i + 1}</span><span class="item-icon">${itemArt(it)}</span><b>${name}${it.qty > 1 ? ` ×${Number(it.qty)}` : ''}</b>${note ? `<small>${note}</small>` : ''}</div>`;
}
export function renderGear() {
  document.getElementById('kitName').textContent = localSlot?.name || 'Wanderer';
  const level = document.getElementById('kitLevel');
  level.textContent = player.level;
  level.setAttribute('aria-label', 'Level ' + player.level);
  document.querySelector('#kitBag span').textContent = ' · ' + prettyKey('b');
  document.querySelector('#closeCharacter span').textContent = ' · ' + prettyKey('c');
  const label = document.getElementById('originSummary');
  if (label) label.textContent = player.classId ? raceOf().name + ' · ' + classOf().name : 'Legacy wanderer';

  document.querySelectorAll('.gear-slot[data-slot]').forEach((el) => {
    const slot = el.dataset.slot,
      it = gear[slot];
    const blocked = slot === 'offhand' && twoHanded(gear.mainhand);
    el.dataset.label = blocked ? 'Two-handed' : labels[slot];
    el.setAttribute('aria-disabled', String(blocked));
    const detail = blocked
      ? gear.mainhand.name + ' uses both hands. Equip a one-handed weapon first.'
      : (it ? it.name + ' · ' + labels[slot] : labels[slot] + ' · Empty') +
        (it && (paired(family(slot)) || slot === 'offhand') ? '\nRight-click to return to your bag.' : '') +
        (slot === 'cloak' && it ? '\nRight-click to return this cloak to your bag.' : '') +
        '\nClick to browse matching gear.';
    el.classList.toggle('empty', !it);
    el.dataset.tooltip = detail;
    el.setAttribute('aria-label', detail.replace(/\n/g, ' '));
    el.innerHTML = `<span class="item-icon">${itemArt(it || { rarity: 'Poor' }, slot)}</span>`;
    el.style.setProperty('--gear-rim', rarityColors[it?.rarity] || '#526278');
  });
  hideTooltip();
  const totals = sheetTotals();
  totals.interval = recoveryTime(0, 1 + totals.haste / 100).toFixed(2);
  const details = {
    interval: `Seconds between primary attacks. A shorter interval means faster attacks. Level ${player.level} grants +${attackSpeedFromLevel()}% attack speed. Levels 2–60 each add 1%. Haste and talents stack. Minimum ${attackFloor().toFixed(2)} s.`,
    vitality: 'Maximum health, including equipment and talents.',
    attack: 'Base damage before ability multipliers, damage bonuses and critical hits.',
    crit: 'Chance to land a critical hit. Base critical damage is 160%. Chance caps at 65%.',
    haste: 'Speeds up primary attacks and recovery for skills, signatures, ultimates and weapon attacks. Caps at 65%.',
    leech: 'Restores health from damage dealt. Equipment caps at 25%. Talent and faith healing have separate limits per hit.',
    damage: 'Extra damage from attributes, equipment and passive bonuses, before critical hits.',
    healing: 'Extra healing power from Spirit, equipment and talents.',
    reduction: 'Damage prevented by armour, equipment and talents. Equipment reduction caps at 75%.',
    defense: 'Contributes to damage reduction. Each point prevents a little less than the one before it.',
    strength: 'Warrior • +1% damage per point and +1 armour for every 3 points.',
    agility: 'Ranger and Shadowstalker • +1% damage per point and +1% critical chance for every 4 points.',
    intellect:
      'Mage and Necromancer • +1% damage per point and +1% haste for every 4 points. Hemomancer gains +1% damage per point.',
    spirit: '+2% healing per point. Hemomancer also gains +1% damage per point, Necromancer gains +1% lifesteal.',
  };
  function section(heading, keys) {
    const rows = keys
      .filter((k) => k in totals)
      .map(
        (k) =>
          `<button class="char-stat" data-stat="${k}" data-tooltip="${title[k]} · ${details[k]}"><span>${title[k]}</span><b>${totals[k]}${unit(k)}</b></button>`,
      );
    return `<section><h3>${heading}</h3>${rows.join('')}</section>`;
  }
  document.getElementById('characterStats').innerHTML =
    section('Attributes', ['vitality', 'attack', 'defense', 'strength', 'agility', 'intellect', 'spirit']) +
    section('Combat', ['interval', 'crit', 'haste', 'leech', 'damage', 'healing', 'reduction']);
  const bonus = document.getElementById('kitBonus');
  bonus.innerHTML = '';
  for (const set of tierSets.keys()) if (setPieces(set)) bonus.insertAdjacentHTML('beforeend', tierNote(set));
}
export function renderTalents() {
  hideTooltip();
  document.getElementById('talentgrid').innerHTML = sealDesk() + talentWindow();
  renderTalentStatus();
}
export function renderTalentStatus() {
  const status = slots.length === 1 ? 'GAME PAUSED' : 'ONLINE WORLD CONTINUES';
  const hint = talentPauseHint();
  const reset = document.getElementById('resetTalents');
  reset.disabled = !spentTotal() || !!hint;
  reset.textContent = hint ? (hint.includes('combat') ? 'IN COMBAT' : 'RESET · ' + hint.split(' ').at(-1)) : 'RESET ALL';
  reset.title = hint || (reset.disabled ? 'No points spent' : 'Refund all ranks in every tree for free');
  document.getElementById('talentpoints').textContent = [talentSummary(), status, hint].filter(Boolean).join(' · ');
}
export const merchantPanel = document.getElementById('merchantPanel'),
  arenaHud = document.getElementById('shadowHud');
// Co-op continues while a player shops. Update clocks without replacing focused
// buttons. Only a change in prices or funds requires the shelves to be rebuilt.
let listedDiscount, listedCoins;
function updateSupplies() {
  const label = document.getElementById('shopSupply');
  if (!label) return;
  const text = Object.entries(routes)
    .filter(([id]) => routeSeconds(id, state.shopSide))
    .map(([id, route]) => route.name + ' ' + routeClock(id, state.shopSide))
    .join(' · ');
  if (label.textContent !== text) label.textContent = text;
}
export function refreshShop() {
  if (!state.shopOpen) return;
  if (shopDiscount() !== listedDiscount || listedCoins !== lootState.coins) renderShop();
  else if (listedDiscount) updateSupplies();
}

// Keep the original index for buying. Locked wares still show their art and price.
export function renderShop() {
  hideTooltip();
  const shelf = document.getElementById('shopOffers');
  const opening = merchantPanel.style.display !== 'grid';
  const active = document.activeElement;
  const shopping = !opening && shelf.classList.contains('buyableOnly');
  if (opening) shelf.scrollTop = 0;
  const v = VENDORS[state.shopOpen];
  listedDiscount = shopDiscount();
  listedCoins = lootState.coins;
  document.querySelector('#merchantCard .kicker').textContent = v?.title || 'THE ASHEN EXCHANGE';
  document.querySelector('#merchantCard h2').textContent = v?.line || 'Relics of the Hollow';
  const wallet = document.getElementById('shopWallet');
  wallet.textContent = listedCoins + ' gold';
  if (listedDiscount) {
    wallet.insertAdjacentHTML(
      'beforeend',
      `<span class="shopDeal" title="Savings rounded to the nearest gold">${listedDiscount}% OFF</span><span id="shopSupply"></span>`,
    );
    updateSupplies();
  }
  const stock = v?.wares || offers;
  let ready = 0;
  shelf.innerHTML = stock
    .map((w, i) => {
      const no = offerLock(w),
        price = shopPrice(w.cost),
        poor = !canPay({ coin: price }),
        original = goldPrice(w.cost),
        was = price < original ? `<s>${original} gold</s>` : '',
        label = no ? no.toUpperCase() : poor ? (v ? 'TOO EXPENSIVE' : 'NOT ENOUGH GOLD') : 'BUY',
        item = v ? w : { ...w.base, name: w.name, rarity: w.rarity },
        hue = rarityColors[w.rarity] || '#efd49b';
      if (!no && !poor) ready++;
      const status = tierSets.has(w.set)
        ? Object.values(gear).some((it) => it?.name === w.name)
          ? 'Equipped'
          : bag.some((it) => it.name === w.name)
            ? 'In bag'
            : ''
        : '';
      const slot = labels[item.equipSlot]
        ? `<small>${paired(item.equipSlot) ? item.equipSlot : labels[item.equipSlot]}${status ? ' · ' + status : ''}</small>`
        : '';
      return `<div class="shopOffer" ${no || poor ? 'tabindex="0"' : ''} data-tooltip="${safe(w.name)}" data-shop-item="${i}" style="--quality:${hue}">
        <span class="item-icon">${itemArt(item)}</span>
        <div>${slot}<b>${w.name}</b><p>${w.desc}</p></div>
        <div class="shopTerms"><span>${was}${price} gold</span>
        <button data-buy="${i}" data-price="${price}" ${no || poor ? 'disabled' : ''} aria-label="${label} · ${w.name} · ${price} gold">${label}</button></div>
      </div>`;
    })
    .join('');
  for (const name of new Set(v?.wares.map((w) => w.set)))
    if (tierSets.has(name)) document.getElementById('shopOffers').insertAdjacentHTML('afterbegin', tierNote(name));
  if (v?.hint) shelf.insertAdjacentHTML('beforeend', `<p class="shopHint">${safe(withKeys(v.hint))}</p>`);
  const filter = document.createElement('button');
  filter.id = 'buyable';
  filter.textContent = `Can buy · ${ready} / ${stock.length}`;
  filter.disabled = !ready;
  wallet.append(filter);
  function showReady(only) {
    shelf.classList.toggle('buyableOnly', only);
    filter.setAttribute('aria-pressed', String(only));
  }
  showReady(shopping && ready > 0);
  filter.onclick = () => {
    showReady(!shelf.classList.contains('buyableOnly'));
    shelf.scrollTop = 0;
  };
  if (active.id === 'buyable' && ready) filter.focus();
  else if (active.matches('[data-buy], [data-shop-item]')) {
    const i = active.dataset.buy || active.dataset.shopItem;
    const row = shelf.querySelector(`[data-shop-item="${Number(i)}"]`);
    const target = row?.querySelector('button:enabled') || row;
    (target?.getClientRects().length ? target : document.getElementById('closeShop')).focus({ preventScroll: true });
  }
}
export function setActivePanel(v) {
  return (activePanel = v);
}

// Runs once at startup, called by main.js.
export function setupPanels() {
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('[data-tooltip]');
    if (el) showItemTooltip(el, e.clientX, e.clientY, e.shiftKey);
  });
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('[data-tooltip]');
    if (el) showItemTooltip(el, e.clientX, e.clientY, e.shiftKey);
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest?.('[data-tooltip]');
    if (el && !el.contains(e.relatedTarget)) hideTooltip();
  });
  const kit = document.getElementById('characterPanel');
  function inspect(e) {
    const target = e.target.closest('[data-tooltip]');
    if (!target) return;
    const box = target.getBoundingClientRect();
    showItemTooltip(target, box.left + box.width / 2, box.bottom);
  }
  document.addEventListener('focusin', inspect);
  document.addEventListener('focusout', (e) => {
    if (tooltipTarget?.contains(e.target)) hideTooltip();
  });
  window.addEventListener('blur', hideTooltip);
  window.addEventListener('resize', hideTooltip);
  watchDrop((it) => {
    if (it && !activePanel && !frontTab && !state.shopOpen && !state.talentsPaused) {
      if (tooltipDrop !== it || tooltipAt[0] !== pointer.x || tooltipAt[1] !== pointer.y)
        showItemTooltip(canvas, pointer.x, pointer.y, false, it);
    } else if (tooltipDrop) hideTooltip();
  });
  kit.addEventListener('click', inspect);
  kit.addEventListener('contextmenu', (e) => {
    const slot = e.target.closest('[data-slot]')?.dataset.slot;
    if (!paired(family(slot)) && slot !== 'offhand') return;
    e.preventDefault();
    if (gear[slot]) queueAction({ type: 'removeAccessory', slot });
  });
  for (const type of ['keydown', 'keyup'])
    document.addEventListener(type, (e) => {
      if (e.key !== 'Shift' || e.repeat) return;
      if (!tooltipTarget?.hasAttribute('data-equip') || itemHoverTip.style.display !== 'block') return;
      showItemTooltip(tooltipTarget, ...tooltipAt, e.shiftKey);
    });
  const cloak = kit.querySelector('[data-slot="cloak"]');
  cloak.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (gear.cloak) queueAction({ type: 'removeCloak' });
  });
  kit.addEventListener('click', (e) => {
    const slot = e.target.closest('[data-slot]')?.dataset.slot;
    if (slot && !(slot === 'offhand' && twoHanded(gear.mainhand))) browseSlot(slot);
  });
  document.getElementById('backToKit').onclick = () => togglePanel('characterPanel');
  document.getElementById('showAllItems').onclick = () => {
    endBrowse();
    document.getElementById('bagFilter').value = bagFilter = 'All';
    document.getElementById('bagSearch').value = '';
    resetResults();
  };
  document.addEventListener('keydown', (e) => {
    if ((activePanel || state.shopOpen) && e.key === 'Tab') {
      const panel = document.getElementById(activePanel || 'merchantPanel');
      const controls = [...panel.querySelectorAll('button:enabled, input, select, [tabindex="0"]')].filter(
        (el) => el.getClientRects().length,
      );
      if (controls.length) {
        const ix = controls.indexOf(document.activeElement);
        const next =
          ix < 0 ? (e.shiftKey ? controls.length - 1 : 0) : (ix + (e.shiftKey ? -1 : 1) + controls.length) % controls.length;
        controls[next].focus();
      }
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if ((activePanel || state.shopOpen) && e.target.matches?.('button') && ['Enter', ' '].includes(e.key)) e.stopPropagation();
    const tile = e.target.closest?.('.bag-item[role="button"]');
    if (!tile || !['Enter', ' '].includes(e.key)) return;
    e.stopPropagation();
    e.preventDefault();
    if (!e.repeat) tile.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: e.shiftKey }));
  });
  document.getElementById('kitBag').onclick = () => togglePanel('bagPanel');
  function useItem(e) {
    // Its place and its id: before the host answers, a second click may hit a bag that has moved on.
    const named = (i) => ({ index: Number(i), id: bag[i]?.id });
    const use = e.target.closest('[data-use]');
    if (use) {
      queueAction({ type: 'usePotion', ...named(use.dataset.use) });
      return;
    }
    const el = e.target.closest('[data-equip]');
    if (el && !el.hasAttribute('aria-disabled') && !state.dead)
      queueAction({ type: 'equip', ...named(el.dataset.equip), other: e.shiftKey, slot: browse?.slot });
  }
  const bagItems = document.getElementById('bagItems');
  bagItems.addEventListener('click', useItem);
  // A right click does the same. A long press on a touch screen only shows the item.
  bagItems.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (e.pointerType !== 'touch') useItem(e);
  });
  document.getElementById('closeShop').onclick = () => queueAction({ type: 'closeShop' });
  merchantPanel.addEventListener('click', (e) => {
    if (e.target === merchantPanel) {
      queueAction({ type: 'closeShop' });
      return;
    }
    const b = e.target.closest('[data-buy]');
    if (!b || !state.shopOpen) return;
    queueAction({ type: 'buy', index: Number(b.dataset.buy), quote: Number(b.dataset.price) });
  });
  const shelf = document.getElementById('bagItems');
  function showPage(n) {
    page = n;
    shelf.scrollTop = 0;
    renderBag();
  }
  const resetResults = () => showPage(0);
  document.getElementById('bagPrev').onclick = () => showPage(page - 1);
  document.getElementById('bagNext').onclick = () => showPage(page + 1);
  shelf.addEventListener('scroll', () => {
    if (shelf.contains(tooltipTarget) && document.activeElement !== tooltipTarget) hideTooltip();
  });
  document.getElementById('bagSearch').addEventListener('input', resetResults);
  document.getElementById('bagFilter').addEventListener('change', (e) => {
    bagFilter = e.target.value;
    resetResults();
  });
}
