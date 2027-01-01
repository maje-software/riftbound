// Search only authored source data. Reading a page must never draw loot or mutate a recipe.
import { treasures, flourishText } from '../items/treasures.js';
import { ABYSS } from '../items/sets.js';
import { hunts } from '../items/hunts.js';
import { fieldTreasures } from '../items/fieldTreasures.js';
import { rarityColors } from '../items/gear.js';
import { statLine } from '../items/attributes.js';
import { progress } from '../player/progress.js';
import { itemArt } from './icons.js';
import { previewPattern } from './itemCards.js';
import { insignia } from './insignia.js';
import { keyHtml } from './bindings.js';
import { safe } from './html.js';
import './treasureBook.css';

const tidy = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[’'\u0300-\u036f]/g, '');
const entries = Object.entries(treasures).map(([id, t]) => ({
  id,
  t,
  search: tidy([t.name, t.item.name, t.area, t.item.equipSlot, t.item.rarity, t.base].join(' ')),
}));
const groups = [...new Set(entries.map((r) => r.t.group))];
const obtained = (p, id) =>
  id === 'nightKite' ? !!p.firstFlight?.victory : treasures[id].firstRelic ? p.bosses.includes(id) : !!p.treasure?.[id]?.won;
const location = (p, id) =>
  p.unclaimed?.some((d) => d.item?.treasureId === id) ? 'ground' : p.pendingItems?.some((i) => i.treasureId === id) ? 'held' : '';
const percent = (n) => Number((100 * n).toFixed(3)) + '%';

// The raid clear or event mark predates this catalogue for returning heroes.
function firstClearDue(p, id) {
  if (!treasures[id].repeat || p.treasure?.[id]) return false;
  if (id === 'nightWatch') return !p.roadWins;
  if (id === 'vhoruun') return !p.drownedStar;
  if (id === 'fireWake' || id === 'sealedRift')
    return !p.claimed.includes(id === 'fireWake' ? 'shattering-fire' : 'shattering-rift');
  return !p.bosses.includes(id);
}
function rate(p, id, t) {
  const count = p.treasure?.[id]?.n || 0;
  if (obtained(p, id)) {
    const place = location(p, id);
    const note =
      place === 'ground'
        ? 'Personal drop · ' + keyHtml('e') + ' to pick up'
        : place === 'held'
          ? 'Held until your bag has space'
          : 'Found by this hero';
    return `<strong class="gotIt">✓ ${note}</strong><div>${count ? 'Won on roll ' + count : 'First victory'} · Once per hero</div>`;
  }
  if (id === 'nightKite')
    return p.firstFlight?.left
      ? '<strong>Starting ward already left</strong>'
      : '<strong>Guaranteed on first victory</strong><div>Once per hero · Before you leave the starting ward</div>';
  if (t.firstRelic)
    return '<strong>Guaranteed on first victory</strong><div>Once per hero · This boss stays defeated in this world.</div>';
  if (firstClearDue(p, id))
    return `<strong>Beat this encounter once to unlock the drop</strong><div>${percent(t.odds)} on repeat wins · Guaranteed by repeat ${t.pity}</div>`;
  const left = Math.max(1, t.pity - count);
  if (t.pity === 1) return '<strong>Guaranteed on the first eligible win</strong><div>Once per hero</div>';
  const until = left === 1 ? ' · Guaranteed next' : ' · Guaranteed within ' + left + ' rolls';
  return `<strong>${percent(left === 1 ? 1 : t.odds)} next roll${until}</strong>
  <div class="chanceTrack"><i style="width:${Math.min(100, (100 * count) / t.pity)}%"></i></div>
  <div>${t.repeat ? 'Repeat wins only' : 'Eligible from the start'} · ${count} ${count === 1 ? 'miss' : 'misses'} · Once per hero</div>`;
}

function feature(id, p) {
  const t = treasures[id],
    item = previewPattern(t.item),
    flourish = flourishText(item);
  // Match the set applied by bossRelic after the item rolls.
  if (t.firstRelic && id !== 'nightKite') item.set = ABYSS;
  const label = item.set ? item.set + ' · Rolls bonus stats on drop' : statLine(item.stats);
  const field = fieldTreasures[id];
  const hunt = ['wolfPacks', 'starfang'].includes(id)
    ? hunts.wolves
    : ['redKnife', 'redSash', 'redAmbush'].includes(id)
      ? hunts.bandits
      : '';
  const rules = field
    ? `<details><summary>Regular equipment &amp; supplies</summary>Your first field kill gives Common gear. After that, ${id === 'ironjaw' ? 'gear drops at 45% when roaming or 9.5% at a chest.' : t.rare ? 'gear drops at 45% with a 12.6% overall chance of Rare gear.' : 'gear drops at 9.5% with a 0.76% overall chance of Rare gear.'} Supplies and this item roll separately.</details>`
    : '';
  return `<div class="dropCard" style="--tint:${t.color};--grade:${rarityColors[item.rarity]}">
 <div class="fromPlace">${safe(t.group)} · ${safe(t.area)}</div><h3>${safe(t.name)}</h3>
 <div class="featurePrize">${itemArt({ ...item, treasureId: id })}<div>
 <b>${safe(item.name)}</b><small>${item.rarity} · ${item.equipSlot}${item.bound ? ' · ' + item.bound : ''}</small>
 <div>${safe(label)}</div></div></div>
 <blockquote>“${safe(item.lore)}”</blockquote>
 ${flourish ? '<p class="flourish">' + flourish + '</p>' : ''}
 <div class="chanceBox">${rate(p, id, t)}</div>
 <div class="ownerText"><b>${safe(t.owner)}</b> · ${t.direct ? 'Direct to bag' : 'Personal pickup · ' + keyHtml('e')}</div>
 <p>${safe(t.base)}</p>${hunt ? '<button data-hunt-book>Rare finds · ' + safe(hunt.name) + ' · ' + percent(hunt.odds) + '</button>' : ''}${rules}</div>`;
}

// Only build a model for the selected page. The source index uses inexpensive vector seals.
let refresh;
export function refreshTreasures() {
  refresh?.();
}
export function showTreasures(el) {
  if (el.querySelector('.sourceShelf')) return refreshTreasures();
  el.innerHTML = `<div class="sourceShelf">
 <div class="sourceTools"><button data-back-hunts>Back to quests</button>
 <input type="search" id="sourceQuery" aria-label="Search equipment drops" placeholder="Search enemy, area, item or slot…" maxlength="80">
 <select aria-label="Source type" id="sourceFilter"><option value="">All sources</option>${groups.map((g) => '<option>' + g + '</option>').join('')}</select>
 <button data-hunt-book>Rare finds</button></div>
 <div class="sourceSpread"><div class="sourceIndex"><div class="sourceTally" aria-live="polite"></div>
 <div class="sourceChoices" role="group" aria-label="Equipment sources"></div></div>
 <div class="sourceFocus" aria-live="polite"></div></div>
 <details class="sourceInfo"><summary>How personal drops work</summary>
 <p>Each eligible hero gets a separate chance at one piece. The listed odds stay the same until the guarantee. Finding it ends that hunt for this hero, even if you put the item in shared storage. Other loot still drops.</p>
 <p>Room challenges pay at the checkpoint. Summons, endless reinforcements and training targets give no extra rolls. Repopulating shore patrols still carry their regular supplies or bounty. Defeat an entire crew to plunder its strongbox.</p>
 </details>
 </div>`;
  const find = (q) => el.querySelector(q);
  const search = find('#sourceQuery'),
    filter = find('#sourceFilter'),
    index = find('.sourceChoices'),
    right = find('.sourceFocus');
  let current,
    known = '',
    last = '';
  function detail(p, force = false) {
    if (!current) {
      right.textContent = '';
      last = '';
      return;
    }
    const key = [
      current,
      firstClearDue(p, current),
      p.firstFlight?.left,
      obtained(p, current),
      p.treasure?.[current]?.n,
      location(p, current),
    ].join('/');
    if (!force && key === last) return;
    last = key;
    right.innerHTML = feature(current, p);
  }
  const update = (reset = false) => {
    if (!index.isConnected) return;
    const p = progress();
    const key = entries
      .filter(({ id }) => obtained(p, id))
      .map((r) => r.id)
      .join(',');
    if (!reset && key === known) return detail(p);
    known = key;
    const terms = tidy(search.value).trim().split(/\s+/);
    const rows = entries.filter((r) => (!filter.value || filter.value === r.t.group) && terms.every((w) => r.search.includes(w)));
    if (reset || !rows.some((r) => r.id === current)) current = rows[0]?.id;
    const focus = index.contains(document.activeElement) && document.activeElement.dataset.source;
    const top = reset ? 0 : index.scrollTop;
    find('.sourceTally').textContent =
      rows.length +
      ' ' +
      (rows.length === 1 ? 'source' : 'sources') +
      ' · ' +
      rows.filter((r) => obtained(p, r.id)).length +
      ' found';
    index.innerHTML =
      rows
        .map(
          ({ id, t }) => `<button data-source="${id}" aria-pressed="${id === current}">
   ${insignia(t)}<span><b>${safe(t.name)}</b><small>${safe(t.item.name)}</small></span>
   <em title="Base chance">${obtained(p, id) ? '<span class="gotIt" aria-label="Found">✓</span>' : percent(t.odds)}</em></button>`,
        )
        .join('') || '<p>Nothing matches. Try a shorter name or choose All sources.</p>';
    index.scrollTop = top;
    if (focus) index.querySelector('[data-source="' + focus + '"]')?.focus({ preventScroll: true });
    detail(p, true);
  };
  index.onclick = (e) => {
    const b = e.target.closest('[data-source]');
    if (!b) return;
    index.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    current = b.dataset.source;
    b.setAttribute('aria-pressed', 'true');
    detail(progress());
  };
  search.oninput = filter.onchange = () => update(true);
  refresh = () => update();
  update(true);
}
