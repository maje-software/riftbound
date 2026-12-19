// Inventory art, and the talent window: three spec trees whose ability talents show that ability's picture.
import { crest } from './medallions.js';
import { prettyKey } from './bindings.js';
import { arts as sigArts } from '../player/signatures.js';
import { arts, weaponType } from '../player/armory.js';
import { player } from '../core/state.js';
import { TIER_POINTS, blockedBy, myTrees, rankOf, specOf, spentIn, spentTotal, unspent } from '../player/talents.js';
import { CLASS_DEFS, classOf } from '../player/origins.js';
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
  if (it.rarity === 'Poor' || ['trinket', 'neck', 'ring', 'shoulders'].includes(slot))
    return crest(
      slot === 'mainhand' ? 0 : slot,
      { Poor: '#888584', Common: '#63ad78', Rare: '#4086c3', Epic: '#b563ed', Legendary: '#e89b28' }[it.rarity] || '#86aea3',
    );
  if (slot === 'mainhand' && weaponType(it) === 'chalice') return '<i class="relicIcon ruby"></i>';
  const n =
    slot === 'mainhand'
      ? arts[weaponType(it)][2]
      : ({ head: 0, chest: 1, hands: 2, legs: 3, offhand: 4 }[slot] ??
        (it.tonic || it.id === 'item_potion_001' ? 12 : it.type === 'Currency' ? 14 : 13));
  const hue =
    it.equipSlot && it.rarity && it.rarity !== 'Common'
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
  if (player.classId === 'hemomancer') {
    const key = Object.keys(x.gives)[0],
      cut =
        ability ??
        {
          shell: 2,
          shellTime: 2,
          link: 3,
          linkTime: 3,
          orb: 0,
          stream: 1,
          capacity: 4,
          affinity: 5,
          heal: 5,
          memory: 5,
          swornDmg: 6,
          sworn: 3,
          overflow: 4,
          reach: 4,
          orbDmg: 0,
        }[key] ??
        6;
    return crest(Number(cut));
  }
  if (ability !== undefined) return crest(Number(ability));
  const key = Object.keys(x.gives)[0],
    n = GENERAL[key] ?? 15 + (key.length % 10);
  return icon(n);
}
export function rankText(x, r) {
  if (r < 2 || x.ranks === 1) return x.text;
  return x.text.replace(/([+−-]?)(\d+(?:\.\d+)?)(%?)/g, (m, sign, num, pct) => {
    if (!sign && !pct) return m;
    return sign + Number((Number(num) * r).toFixed(2)) + pct;
  });
}
export function talentWindow() {
  const row = Object.keys(CLASS_DEFS).indexOf(player.classId),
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
                      `${x.name}\nRank ${r} / ${x.ranks}${x.gives.path ? ' · final branch' : ''}\n\n${rankText(x, r)}` +
                      (x.ranks > 1 ? `\n(${r ? 'Total for ' + r + ' ranks' : 'First rank'})` : '') +
                      (why && !full ? `\n\n${why}.` : full ? '' : '\n\nClick to learn.');
                  return `<button class="node ${r ? 'lit' : ''} ${full ? 'full' : ''} ${x.gives.path ? 'final' : ''} ${t === 6 ? 'capstone' : ''}" data-learn="${esc(x.id)}" data-tooltip="${esc(tip)}" ${why ? 'aria-disabled="true"' : ''}>${nodeIcon(x, row)}<em>${r}/${x.ranks}</em><span>${esc(x.name)}</span></button>`;
                })
                .join('') +
              '</div>'
            );
          })
          .join('');
      return `<section class="specTree ${spec === tr ? 'main' : ''}" style="--spec:${tr.color}"><header>${nodeIcon({ gives: { tal: [tr.icon] } }, row)}<div><h3>${tr.name}</h3><small>${tr.role}</small><div class="sigLine" data-tooltip="${esc(sigArts[tr.id][1])}">${esc(prettyKey('v'))} · ${sigArts[tr.id][0]}</div></div><b>${spent}</b></header>${tiers}</section>`;
    })
    .join('');
}
export function talentSummary() {
  const free = unspent(),
    spec = specOf();
  return (
    (spec ? `${spec.name} ${classOf().name}` : classOf().name) +
    ' · ' +
    (free ? `${free} point${free > 1 ? 's' : ''} to spend` : 'No points left') +
    ` · ${spentTotal()} spent · ${prettyKey('v')} uses your leading tree · ties favour the leftmost tree · new tier every ${TIER_POINTS} points in a tree`
  );
}
