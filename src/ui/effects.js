// Local portrait effects. Timers follow the simulation clock, including pauses and replicated party magic.
import { afflictions } from '../enemies/auras.js';
import { localSlot, slots, state } from '../core/state.js';
import { inFight } from '../encounters/rules.js';
import { HEARTH_RANGE, nearPiece } from '../world/earthworks.js';
import { inCity } from '../world/city.js';
import { ancient, CHAIN } from '../encounters/ancient.js';
import { dungeon, dungeonInside, dungeonShrines } from '../encounters/dungeon.js';
import { blessings, trial } from '../encounters/boons.js';
import { RATES, TIMED, percent } from '../player/buffs.js';
import { FAITHS } from '../player/faith.js';
import { FLIGHT } from '../player/flight.js';
import { linked } from '../player/healing.js';
import { MOUNTS, rideFactor } from '../player/mounts.js';
import { TONICS } from '../items/tonics.js';
import { emblem } from './medallions.js';
import { STATS } from '../items/attributes.js';

const MAX_ICONS = 8;
// What a prayer adds, where it is not simply one of the STATS.
const prayerNames = { attack: 'damage', regen: 'max health per second', ride: 'riding speed' };
const tonicColors = { fury: '#ea4528', swift: '#52edbf', stone: '#6c97cc', milk: '#f8e9ba' };
const boonArt = {
  wrath: 'dmg',
  shell: 'defense',
  drain: 'leech',
  finish: 'critDmg',
  haste: 'frost',
  seed: 'heal',
  fury: 'fury',
  sacrifice: 'bleed',
};
function collect() {
  const list = [];
  if (!state.started || state.dead || state.downed || !localSlot) return list;
  const { avatar: a, progress: p } = localSlot;
  const now = state.time;
  const effect = (name, info, art, left, tint, bad = false, amount = '') => {
    if (left > 0) list.push({ name, info, art, left, tint, bad, amount });
  };
  for (const [id, mark] of Object.entries(afflictions))
    if (a[id] > now) effect(mark.name, mark.info, mark.art, a[id] - now, mark.colour, true);
  // Slow is locally simulated. Chains refresh it every tick, but a single chain has a known break deadline.
  if (a.slowFor > 0) {
    const chain = ancient.hazards.find((h) => h.kind === 'chain' && h.holds && h.pid === localSlot.id);
    const loss = Math.round(100 * (1 - a.slowTo));
    if (chain)
      effect(
        'Ghostly Chains',
        '−' + loss + '% speed. Run away from the anchor before the chain crushes you.',
        'arcane',
        Math.max(a.slowFor, CHAIN.lasts + chain.wait - chain.age),
        '#bd3359',
        true,
      );
    else effect('Chilled', '−' + loss + '% movement speed.', 'mage/1', a.slowFor, '#8564ea', true);
  }
  if (a.hp > 0 && nearPiece(a, 'fire', HEARTH_RANGE) && !inFight(localSlot))
    effect(
      'Hearth warmth',
      `Rest here to recover ${percent(RATES.sanctuary)} of maximum health each second. Friends can share the fire.`,
      'heal',
      Infinity,
      '#ffc178',
    );
  else if (a.hp > 0 && a.hp < a.max && inCity(a.x, a.y) && !inFight(localSlot))
    effect(
      'Hearthmere sanctuary',
      `Recover ${percent(RATES.sanctuary)} of maximum health each second within the walls.`,
      'heal',
      Infinity,
      '#90d595',
    );
  if (a.barrier > 0)
    effect(
      'Barrier',
      'Absorbs ' + Math.ceil(a.barrier) + ' more damage.',
      'mage/3',
      a.barrierUntil - now,
      '#6cbeff',
      false,
      Math.ceil(a.barrier),
    );
  if (a.shell > 0)
    effect(
      'Crimson Shell',
      'Absorbs ' + Math.ceil(a.shell) + ' more damage.',
      'hemomancer/2',
      a.shellEnd - now,
      undefined,
      false,
      Math.ceil(a.shell),
    );
  for (const b of TIMED) {
    const left = b.seconds ? a[b.field] : a[b.field] - now;
    if (left > 0) effect(b.name, b.info(a), b.art, b.steady ? Infinity : left, b.tint);
  }
  // Two healers can reach the same character. The Eclipse bonus does not stack.
  let eclipse = 0;
  for (const s of slots) {
    if (s.sim.dead || !s.crimson) continue;
    const c = s.crimson;
    if (c.eclipse > now && linked(s.avatar, a, RATES.eclipseReach)) eclipse = Math.max(eclipse, c.eclipse);
    if (c.stream?.ally === a) effect('Crimson Stream', 'Receiving a channelled heal.', 'hemomancer/1', c.stream.end - now);
    const b = c.bond;
    if (b && (b.p === a || b.q === a))
      effect(
        'Hemorrhagic Bond',
        'Share ' + Math.round(100 * b.share) + '% of healing with your partner while in range.',
        'hemomancer/3',
        b.end - now,
      );
  }
  effect(
    'Blood Eclipse',
    `Take ${percent(1 - RATES.eclipseTakes)} less damage and receive ${percent(RATES.eclipseHeals - 1)} more healing.`,
    'hemomancer/5',
    eclipse - now,
  );
  if (a.memory > now && a.memoryOwner != null && slots.some((s) => s.id === a.memoryOwner && !s.sim.dead))
    effect('Blood Memory', 'Gradually restores health.', 'hemomancer/6', a.memory - now);
  if (a.alt > 0)
    effect('Tailwind', `Fly ${percent(FLIGHT.boost - 1)} faster after passing through a wind ring.`, 'haste', a.boost, '#abeaff');
  if (MOUNTS[a.mount])
    effect(
      MOUNTS[a.mount].name,
      'Ride ' + Math.round((rideFactor() - 1) * 100) + '% faster than walking.',
      'move',
      Infinity,
      '#e4b562',
    );
  for (const id in p.tonics) {
    const t = TONICS[id],
      left = p.tonics[id] - now;
    if (t?.give && left < 305)
      effect(t.name, id === 'milk' ? '+1 armour and a moustache.' : t.desc + '.', 'tonic', left, tonicColors[id]);
  }
  const f = p.faith,
    god = FAITHS[f?.god];
  if (god && f.ends > now)
    effect(
      god.name,
      Object.entries(god.prayer)
        .map(([k, v]) => '+' + v + (k === 'defense' ? '' : '%') + ' ' + (prayerNames[k] || STATS[k].toLowerCase()))
        .join(', ') + '.',
      'covenant',
      f.ends - now,
      god.color,
    );
  if (dungeon.seeds && dungeonInside(a.x, a.y))
    dungeonShrines.forEach((shrine, i) => {
      if (dungeon.seeds & (1 << i))
        effect(shrine.name, shrine.gift + ' in the Verdant Covenant.', ['survival', 'crit', 'heal'][i], Infinity, shrine.color);
    });
  const ranks = trial()?.ranks;
  for (const k in ranks) {
    const b = blessings[k];
    if (b && ranks[k])
      effect(b.name, 'Arena boon · ' + b.text + ' per rank.', boonArt[k], Infinity, '#ce8fe7', false, '×' + ranks[k]);
  }
  return list;
}

const duration = (seconds) => {
  if (!Number.isFinite(seconds)) return '';
  const n = Math.ceil(seconds);
  return n < 60 ? n + 's' : Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
};
function populate(row, i, e) {
  let li = row.children[i];
  if (!li) {
    li = document.createElement('li');
    li.tabIndex = 0;
    li.innerHTML =
      '<i aria-hidden="true"></i><b></b><small></small><span class="effectInfo"><strong></strong><span></span></span>';
    row.append(li);
  }
  const [art, amount, timer, info] = li.children;
  const remaining = duration(e.left),
    kind = e.bad ? 'Debuff' : 'Buff';
  const stamp = [e.art, e.tint, e.bad, localSlot.avatar.bodyId, localSlot.avatar.raceId].join('/');
  if (stamp !== li.dataset.stamp) {
    li.dataset.stamp = stamp;
    li.classList.toggle('harmful', !!e.bad);
    li.classList.toggle('overflow', !!e.extra);
    const [type, num] = e.art?.split('/') || [];
    art.style.backgroundImage = e.art
      ? emblem(num === undefined ? type : Number(num), num === undefined ? undefined : type, e.tint)
      : 'none';
  }
  const write = (el, s) => {
    if (el.textContent !== String(s)) el.textContent = s;
  };
  write(art, e.extra || '');
  write(amount, e.amount || '');
  write(timer, remaining);
  const label = e.extra ? e.name : kind + ' · ' + e.name;
  write(info.firstChild, label);
  write(info.lastChild, e.info);
  const accessible = [label, remaining, e.info].filter(Boolean).join(' · ');
  if (li.getAttribute('aria-label') !== accessible) li.setAttribute('aria-label', accessible);
}

export function updateStatusEffects() {
  const row = document.getElementById('effects');
  const list = collect();
  if (list.length > MAX_ICONS) {
    const rest = list.splice(MAX_ICONS - 1);
    list.push({
      name: 'Other active effects',
      extra: '+' + rest.length,
      info: rest.map((e) => e.name + ' ' + duration(e.left) + '\n' + e.info).join('\n\n'),
    });
  }
  while (row.children.length > list.length) row.lastElementChild.remove();
  list.forEach((e, i) => populate(row, i, e));
}
