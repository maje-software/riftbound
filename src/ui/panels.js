// Bag, gear, character, talents and shop panels, tooltips.
import {
  heavyFinisherBonus,
  equipmentSlot,
  handLabel,
  twoHanded,
  gearChange,
  dual,
  fitsPicker,
  weaponLock,
  family,
  paired,
  canWield,
} from '../items/loadout.js';
import { talentPauseHint } from '../player/talents.js';
import { prettyKey, withKeys } from './bindings.js';
import { itemArt, talentSummary, talentWindow } from './icons.js';
import { arts, weaponType } from '../player/armory.js';
import { clearInput, queueAction } from '../core/actions.js';
import { bag, gear, lootState, player, state, localSlot, slots } from '../core/state.js';
import { rarityColors } from '../items/gear.js';
import './shop.css';
import { canPay, goldPrice } from '../items/loot.js';
import { offerLock, offers, shopDiscount, shopPrice } from '../items/shop.js';
import { routeClock, routeSeconds, routes } from '../world/prosperity.js';
import { VENDORS } from '../items/vendors.js';
import { classOf, raceOf } from '../player/origins.js';
import { collection } from './armours.js';
import { STATS, statLine, statUnit } from '../items/attributes.js';
import { MOST_ENCHANTS } from '../items/forge.js';
import { setPowers, legendaryPower } from '../items/powers.js';
import { tierSets } from '../items/sets.js';
import { attackFloor, setPieces, attackSpeedFromLevel, recoveryTime, sheetTotals } from '../player/progress.js';
import { frontTab } from './frontierPanel.js';
import { safe } from './html.js';

export let activePanel = null;
// Let rapid menu changes take effect even if the close action is still waiting for the next tick.
export function waitingForMenu() {
  return state.talentsPaused && !localSlot.actions.some((a) => a.type === 'menuPause' && !a.open);
}
export function togglePanel(which) {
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
    itemHoverTip.style.display = 'none';
    return;
  }
  ['characterPanel', 'bagPanel'].forEach((id) => (document.getElementById(id).style.display = 'none'));
  itemHoverTip.style.display = 'none';
  activePanel = which;
  el.style.display = 'grid';
}
const labels = {
  ring: 'Ring I',
  ring2: 'Ring II',
  neck: 'Neck',
  trinket: 'Trinket I',
  trinket2: 'Trinket II',
  shoulders: 'Shoulders',
  head: 'Head',
  chest: 'Chest',
  cloak: 'Cloak',
  hands: 'Hands',
  legs: 'Legs',
  mainhand: 'Main hand',
  offhand: 'Off hand',
};
const title = { interval: 'Attack interval', ...STATS };
const unit = (key) => (key === 'interval' ? ' s' : statUnit(key));
// All names, counts and descriptions below come from the same authored tiers as combat.
function tierNote(name, preview = gear) {
  const current = setPieces(name),
    after = preview === gear ? current : setPieces(name, preview);
  const { size: max, tiers, style, order } = tierSets.get(name);
  const spec = order === player.classId && collection();
  const count = after === current ? current + '/' + max + ' equipped' : current + ' → ' + after + '/' + max + ' after swap';
  const rows = tiers.map(({ pieces, stats, power }) => {
    const eligible = !!(stats || power || spec?.attuned);
    const active = eligible && current >= pieces,
      next = eligible && after >= pieces;
    const state = next ? (active ? 'active' : 'gained') : active ? 'lost' : 'locked';
    const mark = { active: '✓', gained: '+', lost: '−', locked: '◇' }[state];
    let effect = power
      ? '+' + power + '% Damage'
      : stats
        ? statLine(stats)
        : spec
          ? spec.full + (spec.attuned ? ' ' + spec.echo : '')
          : 'Specialisation bonus';
    if (pieces === max) effect += '<small>' + setPowers[style].text + '</small>';
    return `<span class="${state}"><b>${mark} ${pieces} pieces</b> ${effect}</span>`;
  });
  return `<section class="tierNote"><strong>${name}<em>${count}</em></strong>${rows.join('')}</section>`;
}
function itemExtras(it, worn) {
  const lines = [];
  const grip = handLabel(player.classId, it);
  if (it.twoHanded && it.set) lines.push('Occupies both hands · Counts as 2 set pieces');
  if (player.classId === 'warrior' && twoHanded(it) && it.weapon !== 'staff')
    lines.push('+' + heavyFinisherBonus + '% Cleave finisher damage');
  if (grip && twoHanded(it)) lines.push(grip);
  else if (grip) lines.push({ bow: 'Bow · Arrows', gun: 'Gun · Bullets', crossbow: 'Crossbow · Bolts' }[it.weapon] || grip);
  if (it.equipSlot === 'mainhand' && player.classId === 'ranger' && canWield('ranger', it.weapon)) {
    const haste = sheetTotals(worn ? null : it).haste;
    lines.push(recoveryTime(0, 1 + haste / 100, it.weapon).toFixed(2) + ' s between shots' + (worn ? '' : ' after swap'));
  }
  if (it.rarity === 'Legendary' && (it.equipSlot === 'mainhand' || (!worn && dual(player.classId, it))))
    lines.push(prettyKey('x') + ' · Main hand · ' + arts[weaponType(it)].name + ' · ' + arts[weaponType(it)].text);
  if (it.qty > 1) lines.push('Quantity: ' + it.qty);
  const power = legendaryPower(it);
  if (power) lines.push(power.text + (dual(player.classId, it) ? ' Matching weapons share this effect.' : ''));
  if (it.set && !tierSets.has(it.set)) lines.push(it.set);
  if (it.gem) lines.push('Gem · ' + it.gem);
  if (it.enchant) lines.push('Enchanted · ' + it.enchant + '/' + MOST_ENCHANTS);
  if (it.lore) lines.push(it.lore);
  return lines;
}
function itemTooltip(it, slotLabel) {
  if (!it) return slotLabel + ': Empty';
  return [
    it.name + (it.bound ? ' · ' + it.bound.toUpperCase() : ''),
    it.equipSlot ? (it.rarity || 'Common') + ' · ' + labels[it.equipSlot] : it.description || 'A basic item.',
    it.stats && statLine(it.stats),
    ...itemExtras(it, true),
  ]
    .filter(Boolean)
    .join('\n');
}

export const itemHoverTip = document.getElementById('itemHoverTip');
const diff = (a, b, key) => Number(((b?.[key] ?? 0) - (a?.[key] ?? 0)).toFixed(2));
function comparisonRows(table, columns, keys, before, after) {
  const body = table.createTBody();
  const head = body.insertRow();
  for (const label of columns) {
    const cell = document.createElement('th');
    cell.textContent = label;
    head.append(cell);
  }
  for (const key of keys) {
    const row = body.insertRow();
    const delta = diff(before, after, key);
    row.dataset.stat = key;
    row.insertCell().textContent = title[key] || key;
    row.insertCell().textContent = (before?.[key] ?? 0) + unit(key);
    row.insertCell().textContent = (after?.[key] ?? 0) + unit(key);
    const change = row.insertCell();
    change.textContent = delta ? (delta > 0 ? '+' : '') + delta + unit(key) : '—';
    if (delta) {
      const gain = key === 'interval' ? delta < 0 : delta > 0;
      row.className = gain ? 'statGain' : 'statLoss';
    }
  }
}
// Compare the pieces first. A cap, set bonus or class conversion can make the actual character change different.
function compareGear(it, other = false) {
  const slot = equipmentSlot(player.classId, gear, it, other, browse?.slot);
  const old = gear[slot];
  const restricted = it.order || it.bound;
  const locked = restricted && restricted !== player.classId;
  const header = document.createElement('div');
  header.className = 'compareItem';
  header.innerHTML = itemArt(it);
  const info = document.createElement('div');
  const name = document.createElement('strong');
  name.style.color = rarityColors[it.rarity] || '#f8dfae';
  name.textContent = it.name;
  info.append(name, [it.rarity || 'Common', labels[slot], restricted].filter(Boolean).join(' · '));
  header.append(info);
  const equipped = document.createElement('div');
  equipped.className = 'compareWorn';
  equipped.textContent = old ? 'Equipped · ' + old.name : 'Empty ' + labels[slot].toLowerCase() + ' slot';
  const table = document.createElement('table');
  const keys = Object.keys(title).filter((k) => old?.stats?.[k] || it.stats?.[k]);
  if (keys.length) comparisonRows(table, ['Item stats', 'Worn', 'Bag', 'Change'], keys, old?.stats, it.stats);
  const foot = document.createElement('div');
  const reason = weaponLock(player.classId, it, slot, gear);
  if (reason) {
    foot.className = 'statLoss';
    foot.textContent = reason;
  } else if (locked) {
    foot.className = 'statLoss';
    foot.textContent = 'Requires ' + classOf({ classId: restricted }).name;
  } else {
    const before = sheetTotals(),
      after = sheetTotals({ ...it, equipSlot: slot });
    for (const sheet of [before, after])
      sheet.interval = Number(
        recoveryTime(0, 1 + sheet.haste / 100, sheet === after && slot === 'mainhand' ? it.weapon : undefined).toFixed(2),
      );
    const extra = Object.keys(title).filter((k) => diff(before, after, k) !== diff(old?.stats, it.stats, k));
    if (extra.length) comparisonRows(table, ['On character', 'Now', 'After', 'Change'], extra, before, after);
    if (!keys.some((k) => diff(old?.stats, it.stats, k)) && !extra.length) foot.textContent = 'No stat change';
  }
  const notes = document.createElement('div');
  notes.className = 'compareNotes';
  const notesList = itemExtras(it, false);
  if (!browse && (paired(it.equipSlot) || dual(player.classId, it)))
    notesList.unshift('Click · ' + labels[slot] + '    Shift-click · ' + labels[equipmentSlot(player.classId, gear, it, !other)]);
  const displaced = slot === 'mainhand' && twoHanded(it) && gear.offhand;
  if (displaced && !locked && !reason) notesList.unshift('Returns ' + displaced.name + ' to your bag');
  notes.textContent = notesList.join('\n');
  itemHoverTip.replaceChildren(header, equipped, table, foot, notes);
  const preview = foot.className === 'statLoss' ? gear : { ...gear, ...gearChange(slot, it) };
  for (const set of new Set([it.set, old?.set, displaced?.set]))
    if (tierSets.has(set)) itemHoverTip.insertAdjacentHTML('beforeend', tierNote(set, preview));
}
let tooltipTarget, tooltipOther, tooltipAt;
function showItemTooltip(el, x, y, other = false) {
  tooltipAt = [x, y];
  if (tooltipTarget !== el || tooltipOther !== other || itemHoverTip.style.display !== 'block') {
    const it = el.hasAttribute('data-equip') && bag[Number(el.dataset.equip)];
    itemHoverTip.classList.toggle('comparison', !!it?.equipSlot);
    if (it?.equipSlot) compareGear(it, other);
    else {
      itemHoverTip.textContent = el.dataset.tooltip;
      const set = gear[el.dataset.slot]?.set;
      if (tierSets.has(set)) itemHoverTip.insertAdjacentHTML('beforeend', tierNote(set));
    }
    itemHoverTip.style.display = 'block';
    itemHoverTip.style.zoom = '';
    // Long comparisons can include both a lost tier and a new set. Keep the last row on screen.
    const height = itemHoverTip.offsetHeight;
    if (height > innerHeight - 24) itemHoverTip.style.zoom = (innerHeight - 24) / height;
    tooltipTarget = el;
    tooltipOther = other;
  }
  const pad = 12,
    { width: w, height: h } = itemHoverTip.getBoundingClientRect(),
    zoom = Number(itemHoverTip.style.zoom) || 1;
  let left = x + 16,
    top = y + 16;
  if (left + w > innerWidth - pad) left = x - w - 16;
  if (top + h > innerHeight - pad) top = y - h - 16;
  // Keep all adjacent bag slots visible and the comparison still as the cursor crosses a tile.
  const card = el.closest('#bagPanel .inventory-card')?.getBoundingClientRect();
  if (card && card.left >= w + 2 * pad) {
    left = card.left - w - pad;
    top = card.top;
  }
  itemHoverTip.style.left = Math.max(pad, Math.min(innerWidth - w - pad, left)) / zoom + 'px';
  itemHoverTip.style.top = Math.max(pad, Math.min(innerHeight - h - pad, top)) / zoom + 'px';
}
let bagFilter = 'All',
  browse;
function endBrowse() {
  if (!browse) return;
  document.getElementById('bagSearch').value = browse.query;
  browse = null;
  document.getElementById('bagPicker').hidden = true;
  document.getElementById('bagFilter').parentElement.hidden = false;
  document.querySelector('#bagPanel h2').textContent = 'Adventurer’s Bag';
}
function browseSlot(slot) {
  const field = document.getElementById('bagSearch');
  browse = { slot, query: field.value };
  field.value = '';
  document.getElementById('bagPicker').hidden = false;
  document.getElementById('bagFilter').parentElement.hidden = true;
  document.querySelector('#bagPanel h2').textContent = labels[slot] + ' · Bag';
  togglePanel('bagPanel');
  document.querySelector('#bagPanel .inventory-card').scrollTop = 0;
}
export function renderBag() {
  if (activePanel === 'bagPanel') itemHoverTip.style.display = 'none';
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
  if (!indices.length && (browse || query)) {
    const empty = query ? 'No matching items' : 'No other gear for ' + labels[browse.slot] + ' in your bag.';
    document.getElementById('bagItems').innerHTML = '<p class="muted" style="grid-column:1/-1">' + empty + '</p>';
    return;
  }
  const slots = Array.from({ length: browse ? indices.length : Math.max(8, indices.length) }, (_, j) => indices[j] || null);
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
  const tip = safe(it.equipSlot ? it.name : itemTooltip(it)).replace(/\n/g, '&#10;');
  return `<div class="bag-item" ${what} data-tooltip="${tip}" aria-label="${name}"><span class="slot-number">${i + 1}</span><span class="item-icon">${itemArt(it)}</span><b>${name}${it.qty > 1 ? ` ×${Number(it.qty)}` : ''}</b>${note ? `<small>${note}</small>` : ''}</div>`;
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
      : itemTooltip(it && { ...it, equipSlot: slot }, labels[slot]) +
        (it && (paired(family(slot)) || slot === 'offhand') ? '\nRight-click to return to your bag.' : '') +
        (slot === 'cloak' && it ? '\nRight-click to return this cloak to your bag.' : '') +
        '\nClick to browse matching gear.';
    el.classList.toggle('empty', !it);
    el.dataset.tooltip = detail;
    el.setAttribute('aria-label', detail.replace(/\n/g, ' '));
    el.innerHTML = `<span class="item-icon">${itemArt(it || { rarity: 'Poor' }, slot)}</span>`;
    el.style.setProperty('--gear-rim', rarityColors[it?.rarity] || '#526278');
  });
  document.getElementById('itemHoverTip').style.display = 'none';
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
  itemHoverTip.style.display = 'none';
  document.getElementById('talentgrid').innerHTML = talentWindow();
  renderTalentStatus();
}
export function renderTalentStatus() {
  const status = slots.length === 1 ? 'GAME PAUSED' : 'ONLINE WORLD CONTINUES';
  document.getElementById('talentpoints').textContent = [talentSummary(), status, talentPauseHint()].filter(Boolean).join(' · ');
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
  document.getElementById('shopOffers').innerHTML = (v?.wares || offers)
    .map((w, i) => {
      const no = offerLock(w),
        price = shopPrice(w.cost),
        poor = !canPay({ coin: price }),
        original = goldPrice(w.cost),
        was = price < original ? `<s>${original} gold</s>` : '',
        label = no ? no.toUpperCase() : poor ? (v ? 'TOO EXPENSIVE' : 'NOT ENOUGH GOLD') : 'BUY',
        item = v ? w : { ...w.base, name: w.name, rarity: w.rarity },
        hue = rarityColors[w.rarity] || '#efd49b';
      const status = tierSets.has(w.set)
        ? Object.values(gear).some((it) => it?.name === w.name)
          ? 'Equipped'
          : bag.some((it) => it.name === w.name)
            ? 'In bag'
            : ''
        : '';
      const slot = tierSets.has(w.set)
        ? `<small>${paired(w.equipSlot) ? w.equipSlot : labels[w.equipSlot]}${status ? ' · ' + status : ''}</small>`
        : '';
      return `<div class="shopOffer" style="--quality:${hue}">
        <span class="item-icon">${itemArt(item)}</span>
        <div>${slot}<b>${w.name}</b><p>${w.desc}</p></div>
        <div class="shopTerms"><span>${was}${price} gold</span>
        <button data-buy="${i}" data-price="${price}" ${no || poor ? 'disabled' : ''} aria-label="${label} · ${w.name} · ${price} gold">${label}</button></div>
      </div>`;
    })
    .join('');
  for (const name of new Set(v?.wares.map((w) => w.set)))
    if (tierSets.has(name)) document.getElementById('shopOffers').insertAdjacentHTML('afterbegin', tierNote(name));
  if (v?.hint)
    document.getElementById('shopOffers').insertAdjacentHTML('beforeend', `<p class="shopHint">${safe(withKeys(v.hint))}</p>`);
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
    if (el && !el.contains(e.relatedTarget)) itemHoverTip.style.display = 'none';
  });
  const kit = document.getElementById('characterPanel');
  function inspect(e) {
    if (activePanel !== 'characterPanel') return;
    const target = e.target.closest('[data-tooltip]');
    if (!target) return;
    const box = target.getBoundingClientRect();
    showItemTooltip(target, box.left + box.width / 2, box.bottom);
  }
  kit.addEventListener('focusin', inspect);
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
    renderBag();
  };
  kit.addEventListener('focusout', () => (itemHoverTip.style.display = 'none'));
  document.getElementById('kitBag').onclick = () => togglePanel('bagPanel');
  document.getElementById('bagItems').addEventListener('click', (e) => {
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
  document.getElementById('bagSearch').addEventListener('input', renderBag);
  document.getElementById('bagFilter').addEventListener('change', (e) => {
    bagFilter = e.target.value;
    renderBag();
  });
}
