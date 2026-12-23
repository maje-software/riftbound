// Inventory art, and the talent window: three spec trees whose ability talents show that ability's picture.
import { relicDesign, relicIcon } from '../render/relicArt.js';
import { family } from '../items/loadout.js';
import { cloakMotif, cloakTint } from '../render/cloaks.js';
import { crest } from './medallions.js';
import { prettyKey } from './bindings.js';
import { safe } from './html.js';
import { arts as sigArts } from '../player/signatures.js';
import { weaponType } from '../player/armory.js';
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
const bottles = {
  heal: '#eb2850',
  bigheal: '#c51653',
  fury: '#f26e23',
  stone: '#778fa2',
  swift: '#12b7be',
  wisdom: '#a24ef4',
  apple: '#bb2140',
  milk: '#5595c7',
};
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
const named = {
  'Suspicious Cow Mask': 'cowMask',
  'Cairnstone Pauldrons': 'shoulders',
  'Moorwalker Boots': 'boot',
  'Boots That Never Stopped': 'boot',
  'Copperleaf Cloak': 'cloak',
  'Mantle of the Unburnt': 'cloak',
  'Fountain Charm': 'neck',
  'Fox-Ear Circlet': 'diadem',
  'Two-Bend Knife': 'knives',
  Tidecaller: 'tidalBlade',
  'Horn-Crowned Helm': 'horns',
  'Thornweave Hood': 'cowl',
  'Oathkeeper’s Signet': 'ring',
  'The Freeholder’s Crown': 'diadem',
  'Crown of Goldhorn': 'diadem',
  'Crown of the Unburnt': 'diadem',
  'Lantern of the Standard-Bearer': 'lamp',
  'Obsidian Heart': 'darkHeart',
  'Glade-Heart Charm': 'neck',
  'Beacon Lens': 'gemEye',
  Wyrmtooth: 'tooth',
  'Seraphel’s Last Tooth': 'tooth',
  'The Unfinished Sentence': 'riftbook',
  'Lanternjaw Claws': 'talons',
};
export function itemArt(it, slot = it.equipSlot) {
  slot = family(slot);
  if (it.tonic && Object.hasOwn(bottles, it.tonic)) return crest('flask_' + it.tonic, bottles[it.tonic]);
  if (it.cut && Object.hasOwn(cuts, it.cut)) return crest(...cuts[it.cut]);
  if (it.art && Object.hasOwn(trade, it.art)) return crest(it.art, trade[it.art]);
  const design = relicDesign(it, slot, player.classId);
  if (design)
    return (
      '<i class="treeSpell relicIcon" aria-hidden="true" style="background:url(' +
      relicIcon(design) +
      ') center/cover!important"></i>'
    );
  if (slot === 'cloak') {
    const motif = cloakMotif(it);
    return crest(['tower', 'wyrm', 'halo', 'star'].includes(motif) ? 'cloak_' + motif : 'cloak', cloakTint(motif));
  }
  if (slot) {
    // Generated relics have a rarity prefix. Fixed patterns retain their short name.
    const name = it.name?.replace(/^(Rare|Epic|Legendary) /, '');
    return crest(
      Object.hasOwn(named, name) ? named[name] : slot === 'mainhand' ? weaponType(it) : slot,
      { Poor: '#89827a', Common: '#72b563', Rare: '#368aed', Epic: '#b662fe', Legendary: '#ff9828' }[it.rarity] || '#86aea3',
      it.order || (it.set ? 'faction' : null),
    );
  }
  if (it.tonic || it.id === 'item_potion_001') return crest('tonic', it.tonic ? '#4facba' : '#d62354');
  return icon(it.type === 'Currency' ? 14 : 13);
}
// ---- The talent window (T): three spec trees side by side, seven tiers each ------------------------------------------------
// Ability upgrades use the spell that they change. Shared passives use the same stat glyph in each class.
function nodeIcon(x) {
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
                      (why && !full ? `\n\n${why}.` : full ? '' : '\n\nClick to learn.') +
                      (r ? `\n\n${refundBlock(x) || 'Right-click to refund one rank outside combat'}.` : '');
                  return `<button class="node ${r ? 'lit' : ''} ${full ? 'full' : ''} ${x.gives.path ? 'final' : ''} ${t === 6 ? 'capstone' : ''}" data-learn="${safe(x.id)}" data-tooltip="${safe(tip)}" ${why ? 'aria-disabled="true"' : ''}>${nodeIcon(x)}<em>${r}/${x.ranks}</em><span>${safe(x.name)}</span></button>`;
                })
                .join('') +
              '</div>'
            );
          })
          .join('');
      return `<section class="specTree ${spec === tr ? 'main' : ''}" style="--spec:${tr.color}"><header>${crest(tr.id, tr.color)}<div><h3>${tr.name}</h3><small>${tr.role}</small><div class="sigLine" data-tooltip="${safe(sigArts[tr.id].text)}">${safe(prettyKey('v'))} · ${sigArts[tr.id].name}</div></div><b>${spent}</b></header>${tiers}</section>`;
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
