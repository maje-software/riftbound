// The same field book shows a doorstep conversation, the town register, or a side-by-side shared chest.
import './townHall.css';
import { BAG_LIMIT } from '../core/validation.js';
import { bag, lootState } from '../core/state.js';
import { pocketAt } from '../core/constants.js';
import { houseAt, townAt, ranks, priceAt, towns } from '../world/towns.js';
import { listSupplies } from '../world/plans.js';
import { tile, layoutVersion, stores } from '../world/earthworks.js';
import { CAPACITY, chestAt, storable } from '../world/coffers.js';
import { drawResident } from '../render/townsfolk.js';
import { stillCanvas, onSurface } from '../render/canvas.js';
import { planIcon } from '../render/homestead.js';
import { safe } from './html.js';
import { itemArt } from './icons.js';
import { prettyKey } from './bindings.js';

let station,
  page,
  signature,
  nextRefresh = 0,
  quotes;
const titles = { coffer: 'Shared chest', bell: 'Town register', bed: 'Household' };
export function selectStation({ k, prop }) {
  station = { k, prop };
  page = 0;
}
// A normal toast sits behind the field book. Keep replies with the open station,
// including rejected actions that do not change the inventory or its version.
export function stationReply({ station: key, text }) {
  if (station?.k !== key) return;
  station.reply = text;
  station.until = performance.now() + 4300;
  showReply();
}
function showReply() {
  const label = document.querySelector('.townHall .registerTop small');
  if (!label) return;
  if (!label.dataset.title) label.dataset.title = label.textContent;
  label.textContent = station.reply || label.dataset.title;
  label.classList.toggle('reply', !!station.reply);
}
export function stationTitle() {
  return titles[station?.prop] || 'Town';
}
const offer = (fields, body, attrs = '') =>
  '<button type="button" data-town="' + (quotes.push(fields) - 1) + '" ' + attrs + '>' + body + '</button>';
export function orderFor(button, one) {
  const quote = quotes[Number(button.dataset.town)];
  if (!quote) return;
  if (quote.page != null) {
    page = quote.page;
    signature = '';
    return;
  }
  return { type: 'town', ...station, ...quote, one };
}
const badge = (kind) => '<span class="seal" data-art="' + kind + '"></span>';
const heading = (kind, label, title, description) =>
  '<div class="registerTop">' +
  badge(kind) +
  '<div><small role="status">' +
  label +
  '</small><h3>' +
  title +
  '</h3><p>' +
  description +
  '</p></div></div>';
function fillBadges(el) {
  for (const icon of el.querySelectorAll('.seal')) {
    const kind = icon.dataset.art;
    const building = kind === 'bell' || kind === 'coffer' || kind === 'bed';
    const size = building ? 96 : 144;
    const canvas = stillCanvas(size, size);
    if (building) planIcon(canvas, kind, 'prop');
    else {
      const trade = houseAt(Number(kind)).trade,
        g = canvas.getContext('2d');
      g.scale(2, 2);
      onSurface(g, () => drawResident({ x: 34, y: 59, role: trade.role, coat: trade.coat, face: 0 }, true));
    }
    icon.append(canvas);
  }
}
function merchant(h, conversation = false) {
  const t = h.trade,
    price = priceAt(h);
  return (
    '<div class="tenant" style="--trade:' +
    t.color +
    '">' +
    badge(h.bed.k) +
    '<div><b>' +
    h.name +
    ' <em>· ' +
    t.job +
    '</em></b>' +
    (conversation ? '<p class="greeting">“' + t.line + '”</p>' : '') +
    '<p>' +
    t.offer +
    '</p></div>' +
    offer(
      { op: 'buy', bed: h.bed.k, price, trade: h.bed.trade },
      'Buy · ' + price + ' gold',
      lootState.coins < price ? 'disabled' : '',
    ) +
    '</div>'
  );
}
function market(homes, personal = false) {
  return (
    '<div class="ledger"><div class="line"><b>' +
    (personal ? 'At home' : 'Market') +
    '</b><span>' +
    lootState.coins +
    ' gold</span></div>' +
    homes.map((h) => merchant(h, personal)).join('') +
    '<p>Materials go to world stores. Tonics go to your bag.</p></div>'
  );
}
const milestones = [
  ['Hamlet', '1 home', 'Residents deliver supplies every 90 seconds.'],
  ['Village', '2 homes', 'Use the forge near the bell with KEY.'],
  ['Town', '3 homes', 'Ring the bell to travel to other towns.'],
  ['Freehold', '4 trades', 'Double deliveries and half-price offers.'],
];
function benefits(town) {
  return (
    '<div class="ledger ranks"><div class="line"><b>Town benefits</b><span>' +
    town.jobs.size +
    ' / 4 trades</span></div>' +
    milestones
      .map(
        ([rank, limit, note], i) =>
          '<div class="rank ' +
          (i < town.rank ? 'earned' : '') +
          '"><i>' +
          (i < town.rank ? '✓' : i + 1) +
          '</i><div><b>' +
          rank +
          '</b> · ' +
          limit +
          '<p>' +
          note.replace('KEY', safe(prettyKey('f'))) +
          '</p></div></div>',
      )
      .join('') +
    '</div>'
  );
}
function routes(src) {
  if (src.rank < 3 || pocketAt(src.x, src.y)) return '';
  const destinations = [...towns()].filter((b) => b !== src && b.rank >= 3 && !pocketAt(b.x, b.y));
  return (
    '<div class="ledger routes"><div class="line"><b>Bell routes</b><span>Travel when safe</span></div>' +
    (destinations
      .map((b) =>
        offer(
          { op: 'ring', to: b.k },
          b.name + ' · ' + ranks[b.rank] + ' · ' + Math.round(Math.hypot(b.x - src.x, b.y - src.y) / 10) + ' m',
        ),
      )
      .join('') || '<p>Settle three households around another bell to open a route.</p>') +
    '</div>'
  );
}
function hall(town) {
  const people = town.tenants;
  return (
    heading(
      'bell',
      ranks[town.rank] + ' · ' + people.length + ' resident' + (people.length === 1 ? '' : 's'),
      town.name,
      people.length
        ? 'Every 90 seconds · ' + listSupplies(town.income)
        : 'Build a cottage within 18 squares. Each home joins the closest bell.',
    ) +
    '<div class="ledgers">' +
    (people.length ? market(people) : roomGuide()) +
    benefits(town) +
    '</div>' +
    routes(town)
  );
}
function roomGuide() {
  return (
    '<div class="ledger"><div class="line"><b>First household</b></div>' +
    '<p>Choose Town → Cottage to place a furnished house, or build your own.</p>' +
    '<p>Enclose 4–64 floor squares with walls, windows and a door. Cover every indoor square with a roof.</p>' +
    '<p>Add one bed and a lantern or hearth inside. Keep the doorstep clear. A resident will move in automatically.</p></div>'
  );
}
function dwelling(h) {
  if (h.problem) return heading('bed', 'Housing inspection', 'Vacant room', h.problem) + roomGuide();
  return (
    heading(
      'bed',
      h.town ? ranks[h.town.rank] + ' · ' + h.town.name : 'Independent household',
      h.name + '’s cottage',
      h.town
        ? 'This household works for ' + h.town.name + '. Visit the bell for all offers.'
        : 'Build a town bell within 18 squares to start receiving deliveries.',
    ) + market([h], true)
  );
}
const hues = { Poor: '#9fa3ac', Rare: '#7bc2ff', Epic: '#dd99ff', Legendary: '#ffcc6b' };
function stock(items, box, store) {
  const offset = store ? page * CAPACITY : 0;
  let html = '';
  for (let i = offset; i < offset + CAPACITY; i++) {
    const it = items[i];
    if (!it) {
      html += '<span class="hollowSlot"></span>';
      continue;
    }
    const allowed = storable(it);
    const attrs =
      'data-tooltip="' +
      safe(it.name) +
      '" data-bin="' +
      (store ? 'bag' : 'box') +
      '" data-index="' +
      i +
      '" data-key="' +
      box.k +
      '" style="--rimColor:' +
      (Object.hasOwn(hues, it.rarity) ? hues[it.rarity] : '#bda489') +
      '" aria-label="' +
      (store ? 'Store ' : 'Take ') +
      safe(it.name) +
      '"' +
      (allowed ? '' : ' disabled');
    html += offer(
      { op: store ? 'store' : 'take', version: box.version, index: i, id: it.id, name: it.name, qty: it.qty || 1 },
      itemArt(it) + (it.qty > 1 ? '<sup>' + it.qty + '</sup>' : '') + '<span>' + safe(it.name) + '</span>',
      attrs,
    );
  }
  return '<div class="stash">' + html + '</div>';
}
function storage(box) {
  if (!box) return '<p>Opening the shared chest…</p>';
  const pages = Math.max(1, Math.ceil(bag.length / CAPACITY));
  page = Math.min(pages - 1, page);
  const pager =
    pages > 1
      ? offer({ page: page - 1 }, '‹', page ? '' : 'disabled') +
        ' ' +
        (page + 1) +
        ' / ' +
        pages +
        ' ' +
        offer({ page: page + 1 }, '›', page + 1 < pages ? '' : 'disabled')
      : bag.length + ' items';
  return (
    heading(
      'coffer',
      'Shared with the whole party',
      'Camp storage',
      'Click to move an item. Shift-click to move one tonic. Story items stay with their hero.',
    ) +
    '<div class="ledgers bins"><div class="ledger"><div class="line"><b>Your bag' +
    (bag.length >= BAG_LIMIT ? ' · Full' : '') +
    '</b><span>' +
    pager +
    '</span></div>' +
    stock(bag, box, true) +
    '</div>' +
    '<div class="ledger"><div class="line"><b>Chest · ' +
    box.items.length +
    ' / ' +
    CAPACITY +
    '</b>' +
    offer({ op: 'takeAll', version: box.version }, 'Take all', box.items.length ? '' : 'disabled') +
    '</div>' +
    stock(box.items, box, false) +
    '</div></div>'
  );
}
export function refreshHall(el, hideTooltip, force = false) {
  if (!station) return;
  const now = performance.now();
  if (!force && now < nextRefresh) return;
  nextRefresh = now + 130;
  if (station.reply && now >= station.until) {
    station.reply = '';
    showReply();
  }
  const { k, prop } = station;
  const box = chestAt(k);
  const changed =
    prop === 'coffer'
      ? [box?.version, page, bag.length, bag.slice(page * CAPACITY, (page + 1) * CAPACITY).map((it) => [it.id, it.name, it.qty])]
      : [lootState.coins, stores.wood, stores.stone, stores.iron, stores.crystal];
  const key = JSON.stringify([layoutVersion, changed]);
  if (!force && key === signature) return;
  signature = key;
  quotes = [];
  hideTooltip();
  const content =
    tile(k)?.prop !== prop
      ? '<p>This building has been dismantled.</p>'
      : prop === 'coffer'
        ? storage(box)
        : prop === 'bed'
          ? dwelling(houseAt(k))
          : hall(townAt(k));
  el.innerHTML = '<div class="townHall">' + content + '</div>';
  fillBadges(el);
  if (station.reply) showReply();
}
