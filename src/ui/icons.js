// Inventory art, and the talent window: three spec trees whose ability talents show that ability's picture.
import { insignia } from './insignia.js';
import { treasures } from '../items/treasures.js';
import { learned, requirement } from '../player/training.js';
import { equipmentModel, consumable } from '../render/catalogue.js';
import { relicIcon } from '../render/relicArt.js';
import { family } from '../items/loadout.js';
import { crest } from './medallions.js';
import { prettyKey } from './bindings.js';
import { safe } from './html.js';
import { arts as sigArts } from '../player/signatures.js';
import { player } from '../core/state.js';
import { TIER_POINTS, blockedBy, refundBlock, myTrees, rankOf, specOf, spentIn, spentTotal, unspent } from '../player/talents.js';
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
// Use the same miniature after purchase. The gem cut follows the socket it fits.
const cuts = {
  mainhand: ['gemRose', '#ed1846'],
  offhand: ['gemStar', '#60bad6'],
  head: ['gemEye', '#fb921b'],
  chest: ['gemKite', '#2f65f0'],
  legs: ['gemStep', '#0caf6e'],
  hands: ['gemStep', '#bd1846'],
  neck: ['gemPear', '#fb7174'],
  ring: ['gemKite', '#d4232e'],
  shoulders: ['gemEye', '#6876ae'],
  trinket: ['gemRose', '#0cc5df'],
  cloak: ['gemPear', '#a58efe'],
};
const trade = {
  escort: '#467ec1',
  satchel: '#c63639',
  riftbook: '#6158cb',
  sunbook: '#ce6332',
  dice: '#345e4d',
  parcel: '#89143c',
  coffer: '#8251d6',
  horseshoes: '#517797',
  boar: '#af6536',
  lynx: '#56659d',
};
export function itemArt(it, slot = it.equipSlot) {
  slot = family(slot);
  if (it.cut && Object.hasOwn(cuts, it.cut)) return crest(...cuts[it.cut], 'merchandise');
  if (it.art && Object.hasOwn(trade, it.art)) return crest(it.art, trade[it.art], 'merchandise');
  const source = treasures[it.treasureId];
  const design = consumable(it) || equipmentModel(it, slot, player.classId);
  if (design)
    return (
      '<i class="treeSpell relicIcon" aria-hidden="true" style="background:url(' +
      relicIcon(design) +
      ') center/cover!important;position:relative">' +
      (source ? insignia(source) : '') +
      '</i>'
    );
  if (slot) return crest(slot, '#89827a');
  return crest(it.type === 'Currency' ? 'coffer' : 'satchel', '#be813d', 'merchandise');
}
// ---- The talent window (T): three spec trees side by side, seven tiers each ------------------------------------------------
// Ability upgrades use the spell that they change. Shared passives use the same stat glyph in each class.
function improves(x) {
  return (
    x.gives.tal?.[0] ??
    x.gives.path?.[0] ??
    Object.keys(x.gives)
      .find((k) => /^(cd|cost)\d$/.test(k))
      ?.slice(-1)
  );
}
function nodeIcon(x) {
  const ability = improves(x);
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
  return crest(Object.keys(x.gives)[0]);
}
export function rankText(x, r) {
  if (r < 2 || x.ranks === 1) return x.text;
  return x.text.replace(/([+−-]?)(\d+(?:\.\d+)?)(%?)/g, (m, sign, num, pct) => {
    // The health threshold stays fixed. Only the damage reduction grows with rank.
    if ((!sign && !pct) || (x.gives?.lowTaken && x.text.startsWith('Below ' + m))) return m;
    return sign + Number((Number(num) * r).toFixed(2)) + pct;
  });
}
export function talentWindow() {
  const spec = specOf();
  return myTrees()
    .map((tr) => {
      const spent = spentIn(tr),
        cap = (tr.tiers.length - 1) * TIER_POINTS,
        remaining = TIER_POINTS - (spent % TIER_POINTS),
        next = spent >= cap ? 'All tiers unlocked' : remaining + (remaining === 1 ? ' point' : ' points') + ' to next tier',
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
                    slot = Number(improves(x)),
                    tip =
                      `${x.name}\nRank ${r} / ${x.ranks}${x.gives.path ? ' · final branch' : ''}\n\n${rankText(x, r)}` +
                      (x.ranks > 1 ? `\n(${r ? 'Total for ' + r + ' ranks' : 'First rank'})` : '') +
                      (slot > 0 && slot < 5 && !learned(slot)
                        ? '\n\nApplies when you learn ' + classOf().names[slot] + '. ' + requirement(slot) + '.'
                        : '') +
                      (why && !full ? `\n\n${why}.` : full ? '' : '\n\nClick to learn.') +
                      (r ? `\n\n${refundBlock(x) || 'Right-click to refund one rank outside combat'}.` : '');
                  return `<button class="node ${r ? 'lit' : ''} ${full ? 'full' : ''} ${x.gives.path ? 'final' : ''} ${t === 6 ? 'capstone' : ''}" data-learn="${safe(x.id)}" data-tooltip="${safe(tip)}" ${why ? 'aria-disabled="true"' : ''}>${nodeIcon(x)}<em>${r}/${x.ranks}</em><span>${safe(x.name)}</span></button>`;
                })
                .join('') +
              '</div>'
            );
          })
          .join('');
      return `<section class="specTree ${spec === tr ? 'main' : ''}" style="--spec:${tr.color}"><header>${crest(tr.id, tr.color)}<div><h3>${tr.name}</h3><small>${tr.role}</small><div class="sigLine" data-tooltip="${safe(sigArts[tr.id].text)}">${safe(prettyKey('v'))} · ${sigArts[tr.id].name}</div></div><b>${spent}</b></header><div class="pathRanks"><span style="--filled:${Math.min(100, (100 * spent) / cap)}%"></span>${next}</div>${tiers}</section>`;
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
    ` · ${spentTotal()} spent · ${prettyKey('v')} uses your leading tree · ${TIER_POINTS} points per tier · Right-click to refund a rank outside combat`
  );
}
