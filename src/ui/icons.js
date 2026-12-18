// Inventory art, and the talent window: three spec trees whose ability talents show that ability's picture.
import { arts, weaponType } from '../player/armory.js';
import { player } from '../core/state.js';
import { TIER_POINTS, blockedBy, myTrees, rankOf, specOf, spentIn, spentTotal, unspent } from '../player/talents.js';
import { classOf } from '../player/origins.js';
// hue tints the picture; a filter is costly to paint, so only pictures that need one get it.
export const icon = (n, hue = 0) =>
  '<i aria-hidden="true" class="relicIcon" style="background-position:' +
  (n % 5) * 25 +
  '% ' +
  Math.floor(n / 5) * 25 +
  '%' +
  (hue ? ';filter:hue-rotate(' + hue + 'deg)' : '') +
  '"></i>';
export function itemArt(it, slot = it.equipSlot) {
  const n =
    slot === 'mainhand'
      ? arts[weaponType(it)][2]
      : ({ head: 0, chest: 1, hands: 2, legs: 3, offhand: 4 }[slot] ??
        (it.tonic || it.id === 'item_potion_001' ? 12 : it.type === 'Currency' ? 14 : 13));
  const hue =
    it.equipSlot && it.rarity && it.rarity !== 'Common' && !it.weapon
      ? ({ Rare: 10, Epic: 68, Legendary: 159 }[it.rarity] || 0) + ((it.name?.length || 0) % 17)
      : n === 13 || it.tonic
        ? ((it.name?.length || 0) * 27) % 360
        : 0;
  return icon(n, hue);
}
// ---- The talent window (T): three spec trees side by side, seven tiers each ------------------------------------------------
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// General talents get a picture from the armoury sheet; ability talents show that ability's own picture.
const GENERAL = {
  crit: 9,
  critDmg: 8,
  haste: 7,
  defense: 1,
  hp: 0,
  dmg: 5,
  leech: 11,
  bleed: 8,
  heal: 12,
  taken: 4,
  lowTaken: 4,
};
function nodeIcon(x, row) {
  const ability =
    x.gives.tal?.[0] ??
    x.gives.path?.[0] ??
    Object.keys(x.gives)
      .find((k) => /^(cd|cost)\d$/.test(k))
      ?.slice(-1);
  if (ability !== undefined)
    return `<i class="treeSpell" style="background-position:${ability * 25}% ${(Math.max(0, row) * 100) / 3}%"></i>`;
  const key = Object.keys(x.gives)[0],
    n = GENERAL[key] ?? 15 + (key.length % 10);
  return icon(n);
}
export function talentWindow() {
  const row = ['warrior', 'necromancer', 'mage', 'shadowstalker'].indexOf(player.classId),
    spec = specOf();
  return myTrees()
    .map((tr) => {
      const spent = spentIn(tr),
        tiers = tr.tiers
          .map((tier, t) => {
            const open = spent >= t * TIER_POINTS;
            return (
              `<div class="tier ${open ? 'open' : 'shut'}" data-need="${t * TIER_POINTS}">` +
              tier
                .map((x) => {
                  const r = rankOf(x.id),
                    why = blockedBy(x),
                    full = r >= x.ranks,
                    tip =
                      `${x.name}\nRank ${r} / ${x.ranks}${x.gives.path ? ' · final branch' : ''}\n\n${x.text}` +
                      (x.ranks > 1 ? `\n(per rank; ${x.ranks} ranks)` : '') +
                      (why && !full ? `\n\n${why}.` : full ? '' : '\n\nClick to learn.');
                  return `<button class="node ${r ? 'lit' : ''} ${full ? 'full' : ''} ${x.gives.path ? 'final' : ''} ${t === 6 ? 'capstone' : ''}" data-learn="${esc(x.id)}" data-tooltip="${esc(tip)}" ${why ? 'aria-disabled="true"' : ''}>${nodeIcon(x, row)}<em>${r}/${x.ranks}</em><span>${esc(x.name)}</span></button>`;
                })
                .join('') +
              '</div>'
            );
          })
          .join('');
      return `<section class="specTree ${spec === tr ? 'main' : ''}" style="--spec:${tr.color}"><header>${nodeIcon({ gives: { tal: [tr.icon] } }, row)}<div><h3>${tr.name}</h3><small>${tr.role}</small></div><b>${spent}</b></header>${tiers}</section>`;
    })
    .join('');
}
export function talentSummary() {
  const free = unspent(),
    spec = specOf();
  return (
    (spec ? `${spec.name} ${classOf().name}` : classOf().name) +
    ' · ' +
    (free
      ? `${free} point${free > 1 ? 's' : ''} to spend`
      : player.level < 2
        ? 'Your first point comes at level 2'
        : 'No points left') +
    ` · ${spentTotal()} spent · one point per level · a new tier opens every ${TIER_POINTS} points in a tree`
  );
}
