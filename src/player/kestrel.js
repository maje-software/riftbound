// Kestrel Bell. World repairs use shared stores. Each hero chooses how to spend the resonators they earn.
import { closeEnough } from '../combat/altitude.js';
import { announce, burst, emit, gameSfx, toast, uiChanged } from '../core/events.js';
import { curSlot, player, state } from '../core/state.js';
import { NET } from '../core/session.js';
import { chimeActive, startChime } from '../encounters/chime.js';
import { inFight } from '../encounters/rules.js';
import { grantKestrelWeapon, kestrelWeapon } from '../items/kestrel.js';
import { grantCurrency } from '../items/loot.js';
import { itemPower } from '../items/powers.js';
import { didDeed } from '../quests/journey.js';
import { footing } from '../world/bellSite.js';
import { MAT, payMaterials, shortfall, stores } from '../world/earthworks.js';
import { forge, kestrel, landing, resonators, tower } from '../world/kestrel.js';
import { gainXp, progress } from './progress.js';
import { mayAct } from './ready.js';
import { movingCable, rideCable } from './cable.js';
import { teleportTo } from './teleport.js';

const stations = { landing, bell: tower, forge };
const signs = { landing: 'South Winch', bell: 'The Kestrel Bell', forge: 'The Feather Forge' };
const repair = { bell: { wood: 3 }, forge: { stone: 4, iron: 1 } };
const supply = (cost) =>
  Object.entries(cost)
    .map(([id, n]) => MAT[id] + ' ' + Math.min(n, stores[id]) + '/' + n)
    .join(' · ');
const ledger = () => (progress().ringer ??= { wins: 0, bell: false, forge: false, landing: false, weapon: false, lift: false });
const inscription = (id, pages, choices, weapon) =>
  emit({
    weapon,
    type: 'dialogue',
    who: { id: 'kestrel-' + id, name: signs[id], title: 'Threshers’ Reach', inscription: 'kestrel' },
    pages,
    options: [...choices, { op: 'bye', label: 'Step away' }],
  });
const choice = (id, label, note, tone = 'quest') => ({ op: 'kestrel', id, label, note, tone });
export function bellHere() {
  if (
    player.cable ||
    player.jumpT ||
    player.alt ||
    player.flying ||
    player.voyage ||
    player.shaftUntil ||
    player.fallT ||
    player.dash ||
    (chimeActive() && player.y < tower.y + 116)
  )
    return;
  if (closeEnough(player, tower, 92)) return 'bell';
  if (closeEnough(player, forge, 92)) return 'forge';
  if (closeEnough(player, landing, 84)) return 'landing';
}
export const bellHint = (key) => 'E · ' + signs[key].toUpperCase();
function stamp(key, amount) {
  const r = ledger();
  if (r[key]) return;
  r[key] = true;
  uiChanged('frontRefresh');
  toast(signs[key].toUpperCase() + ' · +' + amount + ' XP');
  gainXp(amount);
}

const sequence = ['tip', 'heel', 'tip'];
const hammer = new WeakMap();
function temper(n) {
  hammer.set(curSlot, n);
  inscription(
    'forge',
    [
      'The smith left a tapping song in the soot. “Little bird, iron heart, little bird.”',
      'A kestrel marks the tip of the anvil. A heart marks the heel.',
      'Temper   ' + [0, 1, 2].map((i) => (i < n ? '◆' : '◇')).join('   '),
    ],
    [choice('tip', 'Strike the tip'), choice('heel', 'Strike the heel')],
  );
}
const SWEEP = 8;
const wait = () => (kestrel.won < 0 ? 0 : Math.max(0, Math.ceil(kestrel.won + SWEEP - state.time)));
export function readBell(key) {
  if (!mayAct() || inFight() || key !== bellHere()) return;
  const r = ledger();
  hammer.delete(curSlot);
  const pages = [],
    options = [];
  const ladder = key === 'bell' ? 'Climb down to the forge' : 'Climb up to the bell';
  if (key === 'landing') {
    stamp(key, 32);
    pages.push(
      kestrel.lift
        ? 'The cable runs all the way to the north bank.'
        : 'The great cable snapped the night the horses bolted. Someone carved three routes on the winch.',
    );
    if (!kestrel.lift) {
      pages.push(
        'Cross on the long bridge east of here. Or jump from the blue rope to the east and head northwest below ground to the forge. The ladder there reaches the tower.',
      );
      options.push(
        choice('ridge', 'Mark the long bridge'),
        choice('rope', 'Mark the blue rope'),
        choice('deck', 'Mark the timber crossing'),
      );
      pages.push(
        'Or lay seven Planks north from this bank. Save 3 more timber for the bell. The forge needs 4 stone and 1 iron.',
      );
    }
  } else {
    if (kestrel[key]) stamp(key, 64);
    if (!kestrel[key]) {
      const missing = shortfall(repair[key]);
      pages.push(
        key === 'bell'
          ? 'The weight of the bell split the yoke. Crushed into the wood is a small brass feather.'
          : 'Iron filings still cling to the smith’s apron. The firebox is a heap of cracked stone.',
      );
      pages.push(
        missing
          ? key === 'bell'
            ? 'Fell a tree with the axe in Build. The yoke takes three timber.'
            : 'Use the pick in Build on a boulder. One good rock yields enough stone and iron.'
          : 'There’s enough in the shared stores to mend it.',
      );
      options.push(
        choice(
          'repair',
          key === 'bell' ? 'Brace the bell' : 'Rebuild the firebox',
          supply(repair[key]),
          missing ? 'dim' : 'quest',
        ),
      );
    } else if (key === 'bell') {
      if (!kestrel.forge) pages.push('The bell hangs true. Its clapper is ice cold. A ladder leads down to the ruined forge.');
      else {
        pages.push(
          r.wins
            ? 'The wind stirs a nest of brass feathers. The bird will answer another call.'
            : 'The clapper glows red. Beyond the tower, a flock of shadows folds itself into a single pair of wings.',
        );
        pages.push('“Stand clear of the echo. If it strikes the bird, even brass will buckle.”');
        if (!r.weapon && resonators(r)) pages.push('Your resonator fits the anvil below. Ring again to earn another.');
        options.push(
          choice(
            'ring',
            'Ring for the Hollow Chime · Lv 5',
            wait() ? 'The bell cools · ' + wait() + ' s' : 'Summons the guardian on the north bank',
            'danger',
          ),
        );
      }
    } else {
      const it = kestrelWeapon(player.classId);
      pages.push('The first smith signed the anvil with the print of a tiny, three-toed foot.');
      if (!kestrel.bell) pages.push('The bell above needs a new yoke. Take three timber up the ladder.');
      else if (!resonators(r) && !r.weapon)
        pages.push(
          'Ring the bell upstairs and defeat its guardian for a resonator. Each victory gives you another chance at the anvil.',
        );
      if (it && !r.weapon) {
        pages.push(it.name + ' · ' + itemPower(it).text);
        options.push(
          choice('temper', 'Temper ' + it.name, '1 resonator · ' + resonators(r) + ' held', resonators(r) ? 'quest' : 'dim'),
        );
      } else if (r.weapon) pages.push('Your mark rests beside the smith’s. The hammer is quiet.');
    }
    options.push(choice('ladder', ladder, '', ''));
  }
  if (key !== 'forge') {
    if (kestrel.lift)
      options.unshift(
        choice('ride', movingCable() ? 'Cage crossing…' : 'Ride to the ' + (key === 'bell' ? 'south winch' : 'bell tower')),
      );
    else if (kestrel.bell && kestrel.forge && r.wins)
      options.push(
        choice(
          'lift',
          'Restore the cable lift for everyone',
          '1 resonator · ' + resonators(r) + ' held. Defeat the bird again for another.',
          resonators(r) ? 'quest' : 'dim',
        ),
      );
  }
  inscription(key, pages, options);
}

export function rewardChime() {
  if (NET.role === 'guest' || state.dead) return;
  const r = ledger(),
    first = !r.wins;
  kestrel.won = state.time;
  const useful = resonators(r) < Number(!r.weapon) + Number(!kestrel.lift);
  r.wins++;
  if (first) didDeed('hollowChime');
  const xp = first ? 105 : r.wins === 2 ? 54 : 12;
  grantCurrency('coin', first ? 24 : 6);
  uiChanged('frontRefresh');
  toast((useful ? 'BRASS RESONATOR · ' : 'HOLLOW CHIME · ') + '+' + xp + ' XP');
  gainXp(xp);
}
function mend(key) {
  const cost = repair[key];
  if (!cost || kestrel[key]) return;
  if (shortfall(cost)) {
    toast('SHARED STORES · ' + supply(cost).toUpperCase());
    return readBell(key);
  }
  payMaterials(cost);
  kestrel[key] = true;
  const p = stations[key];
  burst(p.x, p.y - 22, '#ffce78', 28);
  gameSfx(key === 'bell' ? 'bellBrace' : 'forgeLight');
  announce(key === 'bell' ? 'THE KESTREL BELL IS RAISED' : 'THE FEATHER FORGE IS LIT');
  readBell(key);
}
// Every action is resolved against the current station, shared supplies and personal record, including a stale guest menu.
export function answerBell(a, saveTransfer) {
  const key = bellHere();
  if (!key || a.npc !== 'kestrel-' + key || !mayAct() || inFight() || NET.role === 'guest') return;
  const r = ledger();
  switch (a.id) {
    case 'ridge':
    case 'rope':
    case 'deck':
      if (key !== 'landing' || kestrel.lift) return;
      r.route = a.id;
      uiChanged('bellRoute');
      return;
    case 'repair':
      return mend(key);
    case 'ladder': {
      if (key === 'landing') return;
      const end = footing(key === 'forge' ? tower : forge);
      if (!end) return toast('CLEAR THE LADDER FIRST');
      teleportTo(end.x, end.y);
      gameSfx('cableLatch');
      return;
    }
    case 'ring':
      if (key !== 'bell' || !kestrel.bell || !kestrel.forge || movingCable()) return;
      if (wait()) return toast('THE BELL COOLS · ' + wait() + ' S');
      if (startChime()) {
        kestrel.rung = state.time;
        gameSfx('kestrelBell');
      }
      return;
    case 'ride':
      if (kestrel.lift && key !== 'forge') rideCable(key === 'bell');
      return;
    case 'lift':
      if (key === 'forge' || kestrel.lift || !kestrel.bell || !kestrel.forge || r.lift) return;
      if (!resonators(r)) return toast('DEFEAT THE HOLLOW CHIME FOR A RESONATOR');
      r.lift = kestrel.lift = true;
      if (!saveTransfer(curSlot)) {
        r.lift = kestrel.lift = false;
        return toast('COULD NOT SAVE THE LIFT · RESONATOR RETURNED');
      }
      announce('CABLE LIFT OPEN · BOTH BANKS');
      gameSfx('bellBrace');
      burst(player.x, player.y, '#89ffe1', 24);
      uiChanged('frontRefresh');
      return;
    case 'temper':
    case 'tip':
    case 'heel': {
      if (key !== 'forge' || !kestrel.forge || r.weapon) return;
      if (!resonators(r)) return toast('DEFEAT THE HOLLOW CHIME FOR A RESONATOR');
      if (a.id === 'temper') return temper(0);
      const n = hammer.get(curSlot);
      if (n === undefined) return;
      if (sequence[n] !== a.id) {
        gameSfx('forgeMiss');
        toast('THE ANVIL FALLS SILENT · TRY AGAIN');
        return temper(0);
      }
      gameSfx(n === 1 ? 'forgeLow' : 'forgeHigh');
      if (n < 2) return temper(n + 1);
      hammer.delete(curSlot);
      const made = grantKestrelWeapon();
      if (!made) return toast('MAKE SPACE IN YOUR BAG · RESONATOR KEPT');
      r.weapon = true;
      burst(player.x, player.y - 20, '#ffda8c', 32);
      gameSfx('forgeLight');
      const it = kestrelWeapon(player.classId);
      inscription('forge', [it.lore, itemPower(it).text], [], { id: made.id, stats: made.stats, kestrel: true });
      uiChanged('bag');
    }
  }
}
