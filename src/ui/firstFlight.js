// One actionable hint at a time. Read the existing quest and combat state, never award progress for a UI click.
import './firstFlight.css';
import { equipmentSlot, gearChange, weaponLock } from '../items/loadout.js';
import { player, state, bag, gear } from '../core/state.js';
import { BAG_LIMIT } from '../core/validation.js';
import { progress } from '../core/record.js';
import { queueAction } from '../core/actions.js';
import { nightKiteNear } from '../encounters/nightKite.js';
import { talking } from './dialogue.js';
import { records, tracking } from './tracker.js';
import { keyHtml, prettyKey } from './bindings.js';
import { safe } from './html.js';
import { say, hushVoice } from '../audio/bossVoices.js';
import { classOf } from '../player/origins.js';
import { skillCard } from './spellbook.js';
import { spentTotal, unspent } from '../player/talents.js';
import { lanternNames, invitations, missed, nearbyLantern, noteAt, keepsake } from '../player/firstFlight.js';
import { personById } from '../quests/people.js';
import { BOOK, ready, story, isActive } from '../quests/journey.js';
import { campaignHome } from '../world/homelands.js';
import { dawnWard, separation, insideWard } from '../world/dawnGate.js';
import { trail } from '../render/lark.js';
import { lines } from './larkLines.js';

const el = (id) => document.getElementById(id);
const mobile = () => matchMedia('(max-width:700px)').matches;
const touch = { ' ': 'Jump', shift: 'Dash', mouse0: 'Attack', r: 'Potion', t: 'Talents', b: 'Bag' };
const key = (id) => '<kbd>' + ((mobile() && touch[id]) || keyHtml(id)) + '</kbd>';
const move = () => (mobile() ? 'the arrows' : `${['w', 'a', 's', 'd'].map(key).join('')} or ${key('mouse2')}`);
const hint = (id, title, text, target) => ({ id, title, text, target });
const focus = {
  hunt: '[data-skill="0"]',
  power: '[data-skill="1"]',
  heal: '#quickHeal',
  weapon: '[data-ui="bagPanel"]',
  gift: '[data-ui="bagPanel"]',
  talent: '[data-ui="talents"]',
  dash: '#quickDash',
};
const routeLessons = new Set(['wake', 'meet', 'hunt', 'power', 'pack', 'back', 'errand', 'gather', 'home', 'road']);
const quests = new Map();
function homeQuests(home) {
  if (!quests.has(home))
    quests.set(
      home,
      BOOK.filter((q) => q.prologue && (q.homeland || 'ember') === home),
    );
  return quests.get(home);
}
function challenge(w) {
  const trial = player.flightTest,
    post = w.lanterns[trial.index];
  const at = noteAt(post, trial.note);
  if (trial.index === 0)
    return hint('dash', 'Ride the wind', `Move toward the feather and press ${key('shift')} to dash through it.`, at);
  if (trial.index === 1)
    return hint('jump', 'Catch the spark', `Stand in the gold ring and tap ${key(' ')} to catch the feather.`, at);
  return hint(
    'dance',
    'Sing with Lark',
    `Collect the notes. Leave each red circle before it fills. <b>${trial.note} / ${post.steps.length}</b>`,
    at,
  );
}

function canEquipReward(name) {
  return !state.downed && bag.some((it) => {
    if (it.name !== name || !it.equipSlot || !Object.hasOwn(gear, it.equipSlot)) return false;
    const id = player.classId;
    if ((it.order && it.order !== id) || (it.bound && it.bound !== id)) return false;
    const slot = equipmentSlot(id, gear, it);
    if (weaponLock(id, it, slot, gear)) return false;
    return bag.length < BAG_LIMIT || Object.keys(gearChange(slot, it)).filter((key) => gear[key]).length <= 1;
  });
}
function findLesson(w, f) {
  const [hunt, gather, journey] = homeQuests(w.home),
    giver = personById(hunt.giver);
  const todo = (id) => !missed(f, id);
  const own = story(),
    d = classOf(),
    weapon = d.earned.name;
  const meet = (id, q) =>
    hint(id, q.title, `Talk to <b>${safe(giver.name)}</b> with ${key('e')}. Choose the quest and accept it.`, giver);
  const back = (id, q) =>
    hint(id, q.title, `Return to <b>${safe(giver.name)}</b> and press ${key('e')} to claim your reward.`, giver);
  const target = (q) =>
    records()
      .find((r) => r.q === q)
      ?.points.find((o) => insideWard(w, o));
  const low = player.hp < player.max * 0.43;
  if (low && todo('heal') && bag.some((it) => it.id === 'item_potion_001'))
    return hint(
      'heal',
      'Catch your breath',
      `Use ${key('r')} for a potion. The fire also restores health when you’re safe.`,
      w.fire,
    );
  const exit = hint(
    'gate',
    'Beyond the walls',
    `Walk through the <b>Dawn Gate</b>. Leaving ends First Flight and unlocks travel to Hearthmere.`,
    w.gate,
  );
  if (nightKiteNear(player))
    return todo('fight')
      ? hint('fight', 'Corven', `Step between the feathers. Jump the wave with ${key(' ')}. Dash across his dive.`)
      : exit;
  if (player.flightTest) {
    const task = challenge(w);
    return todo(task.id) ? task : exit;
  }
  if (separation(player, w.gate) < 245) return exit;
  if (f.feathers === 3 && !f.victory && todo('gift') && canEquipReward(keepsake.name)) {
    return hint(
      'gift',
      'A piece of sunrise',
      `Open your bag ${key('b')} to equip <b>${keepsake.name}</b>. The Dawn Gate is ahead.`,
      w.gate,
    );
  }
  if (!f.victory && f.feathers === 3 && todo('thief') && separation(player, w.lanterns[2]) < 230)
    return hint(
      'thief',
      'The Night Kite',
      `Optional · Press ${key('e')} at the last lantern to challenge Corven for a <b>Rare cloak</b>. Or leave through the gate.`,
      w.lanterns[2],
    );
  if (f.victory && todo('victory') && canEquipReward('Mantle of the Night Kite'))
    return hint(
      'victory',
      'The village sings',
      `Equip the <b>Mantle of the Night Kite</b> in your bag ${key('b')}. Follow the sparks out.`,
      w.gate,
    );
  const nextPost = w.lanterns[f.feathers];
  const near = nearbyLantern();
  if (!near && !f.moved && todo('wake') && !isActive(hunt) && !own.done[hunt.id])
    return hint('wake', 'Follow the firebird', `Move with ${move()}. Follow the sparks to <b>${safe(giver.name)}</b>.`, giver);
  if (!near && !own.done[hunt.id]) {
    if (!isActive(hunt) && todo('meet')) return meet('meet', hunt);
    if (ready(hunt) && todo('back')) return back('back', hunt);
    if (isActive(hunt) && !ready(hunt)) {
      const n = own.on[hunt.id].have;
      const prey = target(hunt);
      const count = `<b>${n} / ${hunt.steps[0].count}</b>`;
      if (!f.primary && todo('hunt'))
        return hint(
          'hunt',
          d.names[0],
          `Aim at an enemy${player.classId === 'warrior' || player.classId === 'shadowstalker' ? ' up close' : ' from a distance'}. Hold ${key('mouse0')} to attack for free. ${count}`,
          prey,
        );
      if (!f.power && todo('power'))
        return hint('power', 'Spend Ember', `Try ${key(2)} <b>${skillCard(d, 1).label}</b>. Ember refills on its own. ${count}`, prey);
      if (todo('pack'))
        return hint(
          'pack',
          hunt.title,
          `${hunt.steps[0].text}. ${count} · Watch for glowing attacks and dash clear with ${key('shift')}.`,
          prey,
        );
    }
  }
  if (!near && own.done[hunt.id] && !own.done[gather.id]) {
    if (todo('weapon') && gear.mainhand?.id?.startsWith('gear_origin_') && canEquipReward(weapon))
      return hint('weapon', 'Your first weapon', `Press ${key('b')} to open your bags. ${mobile() ? 'Tap' : 'Right-click'} <b>${weapon}</b> to try it on.`, giver);
    if (todo('talent') && unspent() && !spentTotal())
      return hint(
        'talent',
        'Choose a talent',
        `Press ${key('t')} and pick a first-row talent. You can refund it outside combat.`,
        giver,
      );
    if (!isActive(gather) && todo('errand')) return meet('errand', gather);
    if (ready(gather) && todo('home')) return back('home', gather);
    if (isActive(gather) && !ready(gather) && todo('gather'))
      return hint(
        'gather',
        gather.title,
        `${gather.steps[0].text}. Press ${key('e')} beside each one. <b>${own.on[gather.id].have} / ${gather.steps[0].count}</b>`,
        target(gather),
      );
  }
  if (!near && own.done[gather.id] && !isActive(journey) && !own.done[journey.id] && todo('road')) return meet('road', journey);
  if (nextPost) {
    const id = invitations[f.feathers];
    if (todo(id))
      return hint(
        id,
        lanternNames[f.feathers],
        `Light the lantern with ${key('e')}. Find all three feathers for a <b>Rare necklace</b>.`,
        nextPost,
      );
  }
  return exit;
}

let card,
  subtitle,
  ending,
  resume,
  guide,
  spoken,
  oldFocus,
  lastHTML,
  wasInside = false,
  lastQuiet;
const heard = new Set();
function silence() {
  hushVoice('lark');
  subtitle.toggleAttribute('hidden', true);
  spoken = null;
}
function narrate(id, quiet) {
  silence();
  heard.add(id);
  spoken = { id, until: performance.now() + Math.max(4800, lines[id].length * 68) };
  subtitle.querySelector('span').textContent = lines[id];
  subtitle.toggleAttribute('hidden', false);
  if (!quiet) say('lark', 'voice/lark-' + id, 0.96);
}
function highlight(id) {
  if (id === oldFocus) return;
  if (focus[oldFocus]) document.querySelector(focus[oldFocus])?.classList.remove('larkFocus');
  if (focus[id]) document.querySelector(focus[id])?.classList.add('larkFocus');
  oldFocus = id;
}
function action(op) {
  if (!guide && op !== 'show') return;
  if (op === 'replay') return narrate(guide.id, progress().firstFlight.quiet);
  if (op === 'hide' || op === 'skip') silence();
  if (op === 'show') heard.clear();
  if (op === 'skip' && guide.id === 'gate') op = 'hide';
  queueAction({ type: 'firstFlight', op, lesson: guide?.id });
}
export function setupFirstFlight() {
  const hud = el('hud');
  hud.insertAdjacentHTML(
    'beforeend',
    `
    <aside id="firstFlight" hidden aria-label="First Flight tutorial">
      <header><span>First flight</span><div class="feathers" aria-label="Feathers"></div>
      <button data-guide="mute" aria-label="Mute narrator"></button></header>
      <section aria-live="polite"><strong></strong><p></p></section>
      <footer><button data-guide="replay">↻ Replay</button><button data-guide="skip">Skip step</button><button data-guide="hide">Skip guide</button></footer>
    </aside>
    <button id="callLark" hidden data-guide="show">✦ Resume guide</button>
    <div id="larkVoice" hidden role="status"><b>Lark</b><span></span></div>
    <div id="dawnTitle" hidden><small>Beyond the Dawn Gate</small><b>The Road to Hearthmere</b><span></span></div>`,
  );
  card = el('firstFlight');
  subtitle = el('larkVoice');
  ending = el('dawnTitle');
  resume = el('callLark');
  hud.addEventListener('click', (e) => {
    const b = e.target.closest('[data-guide]');
    if (b) {
      action(b.dataset.guide);
      b.blur();
    }
  });
}
function paintCard(f) {
  const { id, title, text } = guide;
  const dist = guide.target && !card.contains(el('destinations')) ? Math.round(separation(player, guide.target) / 10) : 0;
  const html = [title, text, dist, f.feathers, f.quiet].join('|');
  if (html === lastHTML) return;
  lastHTML = html;
  card.querySelector('strong').textContent = title;
  card.querySelector('p').innerHTML = text + (dist > 9 ? ` <em>◆ ${dist} m</em>` : '');
  card.querySelector('.feathers').innerHTML = [0, 1, 2].map((i) => `<i class="${f.feathers > i ? 'lit' : ''}"></i>`).join('');
  card.querySelector('.feathers').ariaLabel = `${f.feathers} of 3 feathers`;
  const mute = card.querySelector('[data-guide=mute]');
  mute.textContent = f.quiet ? 'Voice off' : 'Voice on';
  mute.setAttribute('aria-label', f.quiet ? 'Unmute narrator' : 'Mute narrator');
  mute.setAttribute('aria-pressed', String(!!f.quiet));
  card.querySelector('[data-guide=replay]').disabled = !lines[id];
  card.querySelector('[data-guide=skip]').hidden = id === 'gate';
}
export function updateFirstFlight() {
  if (!card) return;
  const f = progress().firstFlight;
  if (!wasInside && (!f || f.left) && ending.hidden && !guide && resume.hidden && !spoken) return;
  const w = f && dawnWard(campaignHome());
  const live = state.started && !state.dead && !state.talentsPaused && !state.shopOpen && !talking() && !document.hidden;
  const inside = w && !f.left && insideWard(w, player) && !player.voyage && !player.fallT;
  const now = performance.now();
  if (wasInside && f?.left && w && separation(player, w.gate) < 500) {
    ending.hidden = false;
    ending.querySelector('span').textContent = `${prettyKey('m')}  ·  Hearthmere waystone unlocked`;
    trail.farewell = state.time;
    if (!f.hidden) narrate(f.feathers === 3 ? 'farewell' : 'goodbye', f.quiet);
  }
  wasInside = !!(inside || (w && !f.left && separation(player, w.gate) < 140));
  if (!ending.hidden && (!live || state.time - trail.farewell > 5.6)) ending.hidden = true;
  const creating = el('hud').classList.contains('builder');
  const active = inside && live && !f.hidden && !creating;
  const previous = guide?.id;
  guide = active ? findLesson(w, f) : null;
  if (guide?.id === 'wake' && !heard.has('wake') && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    trail.wake = state.time;
    trail.fire = w.fire;
  }
  trail.guiding = !!guide;
  trail.target = guide?.target;
  // Keep the real map shortcut beside the directions while the tutorial covers the campaign panel.
  const links = el('destinations');
  const direct = routeLessons.has(guide?.id) && links.childElementCount === 1;
  const owner = direct ? card.querySelector('section') : el('quest');
  if (links.parentElement !== owner) {
    owner.append(links);
    lastHTML = '';
  }
  card.toggleAttribute('hidden', !guide);
  resume.toggleAttribute('hidden', !(inside && live && f.hidden && !creating));
  el('hud').classList.toggle('guided', !!guide);
  el('hud').classList.toggle('waking', guide?.id === 'wake');
  el('hud').classList.toggle('larkExercise', !!guide && (!!player.flightTest || guide.id === 'fight'));
  el('hud').classList.toggle('larkCampaign', !!guide && !tracking.id);
  highlight(guide?.id);
  if (spoken && (!live || (!guide && ending.hidden) || now > spoken.until)) silence();
  if (!guide) return;
  paintCard(f);
  if (lastQuiet !== f.quiet && spoken) {
    if (f.quiet) hushVoice('lark');
    else if (lines[guide.id]) narrate(guide.id, false);
  }
  lastQuiet = f.quiet;
  // Fast learners can trigger several hints within one sentence. Interrupt stale equipment instructions and urgent combat cues.
  if (guide.id !== previous && spoken && spoken.id !== guide.id) {
    if (guide.id === 'heal' || guide.id === 'fight' || ['fight', 'gift', 'victory', 'weapon'].includes(spoken.id)) silence();
  }
  // At a sprint there is only time for the farewell. The gate line is still available on replay.
  if (guide.id === 'gate' && separation(player, w.gate) < 245) return;
  if (!spoken && lines[guide.id] && !heard.has(guide.id)) narrate(guide.id, f.quiet);
}
