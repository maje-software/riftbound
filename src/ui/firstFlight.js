// One actionable hint at a time. Read the existing quest and combat state, never award progress for a UI click.
import { lanternLead, lanternTarget } from './patrol.js';
import { learned } from '../player/training.js';
import './firstFlight.css';
import { canEquipReward } from './earnedWeapon.js';
import { player, state, bag, gear, localSlot } from '../core/state.js';
import { progress } from '../core/record.js';
import { queueAction } from '../core/actions.js';
import { nightKiteNear } from '../encounters/nightKite.js';
import { talking } from './dialogue.js';
import { campaignLead, records, tracking } from './tracker.js';
import { keyHtml, prettyKey, touchControls } from './bindings.js';
import { safe } from './html.js';
import { say, hushVoice } from '../audio/bossVoices.js';
import { classOf } from '../player/origins.js';
import { overflowCap } from '../player/abilities/hemomancer.js';
import { castCost } from '../player/spells.js';
import { skillCard } from './spellbook.js';
import { spentTotal, unspent } from '../player/talents.js';
import { lanternNames, invitations, missed, nearbyLantern, noteAt, keepsake } from '../player/firstFlight.js';
import { personById } from '../quests/people.js';
import { BOOK, ready, story, isActive } from '../quests/journey.js';
import { campaignHome } from '../world/homelands.js';
import { dawnWard, separation, insideWard } from '../world/dawnGate.js';
import { reach } from '../world/plans.js';
import { practiceKnight } from '../world/practice.js';
import { trail } from '../render/lark.js';
import { inView } from '../render/canvas.js';
import { terrainZ } from '../world/elevation.js';
import { lines } from './larkLines.js';
import { basics, powers } from './combatHelp.js';

const el = (id) => document.getElementById(id);
const touch = { ' ': 'Jump', shift: 'Dash', mouse0: 'Attack', 7: 'Build', r: 'Potion', t: 'Talents', b: 'Bag' };
const key = (id) => '<kbd>' + ((touchControls() && touch[id]) || keyHtml(id)) + '</kbd>';
const move = () => {
  if (touchControls()) return 'the arrows';
  const walk = ['w', 'a', 's', 'd'].map(key).join('');
  return walk + ' or ' + (prettyKey('mouse2') === 'RMB' ? '<kbd>Right mouse</kbd>' : key('mouse2'));
};
const hint = (id, title, text, target, cue = id) => ({ id, title, text, target, cue });
const focus = {
  timber: '#buildTrigger',
  hunt: '[data-skill="0"]',
  power: '[data-skill="1"]',
  heal: '#quickHeal',
  weapon: '[data-ui="bagPanel"]',
  gift: '[data-ui="bagPanel"]',
  talent: '[data-ui="talents"]',
  dash: '#quickDash',
};
const routeLessons = new Set([
  'wake',
  'meet',
  'hunt',
  'power',
  'pack',
  'back',
  'errand',
  'gather',
  'timber',
  'repair',
  'home',
  'road',
]);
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

function combatLesson(d, secondary, prey, count) {
  const id = player.classId;
  const drill = prey?.drill;
  const tally = drill ? '' : `<span class="lessonCount">Enemies driven off ${count}</span>`;
  if (!secondary) {
    const attack = touchControls()
      ? 'Touch and hold the target'
      : 'Hold ' + (prettyKey('mouse0') === 'LMB' ? '<kbd>Left mouse</kbd>' : key('mouse0'));
    if (drill) {
      const far = separation(player, prey) > (id === 'warrior' ? 110 : 400);
      const aim = far ? 'Move closer to the <b>straw knight</b>.' : 'Aim at the straw knight’s <b>red shield</b>.';
      const result = learned(1) ? 'It won’t hit back.' : 'Hit to learn ' + safe(d.names[1]) + '.';
      return hint('hunt', d.names[0], `${aim} ${attack} to attack for free. ${result}`, prey);
    }
    return hint('hunt', d.names[0], `${attack} to attack for free. ${basics[id]} ${tally}`, prey);
  }
  const card = skillCard(d, 1);
  const activate = touchControls() ? 'Tap ' + safe(card.name) : 'Press ' + key('2');
  const cost = castCost(1);
  const price = Math.round(cost * 10) / 10;
  const readyIn = Math.ceil(state.skillCooldowns[1]);
  // Sanguine Orb can already have capped the shield. Holding attack renews it
  // indefinitely, so the next channel would have no healing or shielding to do.
  if (
    id === 'hemomancer' &&
    player.hp >= player.max &&
    player.shell >= player.max * overflowCap - 0.005 &&
    player.shellEnd > state.time
  )
    return hint(
      'power',
      card.name,
      `Your shield is full. Release attack and let it fade (${Math.ceil(player.shellEnd - state.time)}s), or aim at a wounded ally. ${activate} to heal.`,
      prey,
      'power-full',
    );
  const cue =
    readyIn > 0
      ? `Ready in ${readyIn}s`
      : player.energy < cost
        ? `Wait for ${price} Ember`
        : cost === 0
          ? activate + ' · Free during Ember Rush'
          : activate + ` · ${price} Ember`;
  let aim = powers[id];
  if (drill) {
    if (id === 'warrior') aim = 'Step close and face the red shield.';
    if (id === 'mage') aim = 'Stand beside the straw knight to freeze the ground.';
    if (id === 'ranger' || id === 'necromancer') aim = 'Aim at the ground beneath the straw knight.';
  }
  return hint('power', card.name, `${aim} <b>${cue}.</b> The blue bar refills on its own. ${tally}`, prey, 'power-' + id);
}
function woodLesson(f, task, target, giver, building) {
  if (task.step >= 2)
    return missed(f, 'home')
      ? null
      : hint(
          'home',
          'A light on the north wall',
          `Tell <b>Warden Hale</b> about the signal. Press ${key('e')} at the fire to claim your lantern.`,
          giver,
          'answer',
        );
  if (task.step === 1) {
    if (missed(f, 'repair')) return null;
    const leave = building ? `Leave Build with ${touchControls() ? '<b>Combat</b>' : key('7')}. ` : '';
    return hint(
      'repair',
      'Light the signal',
      `${leave}Bring the kindling to the <b>red feather</b> east of the fire. Press ${key('e')} by the cart to repair it.`,
      target,
    );
  }
  if (missed(f, 'timber')) return null;
  // On a short screen a valid Gather target can be well beyond the camera.
  // Show a direction until the trunk itself can be seen and touched.
  let point = 'Find a <b>tree</b> near the cottages.';
  if (target?.tree) {
    const visible = inView(target.x, target.y - terrainZ(target.x, target.y) - 28, -24);
    const angle = Math.atan2(target.y - player.y, target.x - player.x);
    const direction = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
    const toward = direction[(Math.round((angle * 4) / Math.PI) + 8) % 8];
    point =
      visible && separation(player, target) <= reach
        ? 'The marked tree is in reach.'
        : `Walk <b>${toward}</b> to the marked tree.`;
  }
  const enter = building ? '' : touchControls() ? 'Tap <b>Build</b>. ' : `Open Build ${key('7')}. `;
  const hold = touchControls() ? 'Touch and hold the trunk' : `Hold ${key('mouse0')} on the trunk`;
  const carried =
    Number.isInteger(task.have) && task.have > 0 ? ` <b>${task.have} of 5</b> saved. One tree supplies the rest.` : '';
  return hint('timber', 'Dry Wood', `${point} ${enter}Choose <b>Gather</b>. ${hold} until it falls.${carried}`, target);
}
function findLesson(w, f, building) {
  const [hunt, gather, journey] = homeQuests(w.home),
    giver = personById(hunt.giver);
  const todo = (id) => !missed(f, id);
  const own = story(),
    d = classOf(),
    weapon = d.earned.name;
  const meet = (id, q) =>
    hint(
      id,
      q.title,
      `Talk to <b>${safe(giver.name)}</b> with ${key('e')} and accept the quest.`,
      giver,
      w.home === 'ember' ? { meet: 'hale', errand: 'cart' }[id] || id : id,
    );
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
  const knight = w.home === 'ember' && practiceKnight();
  const attack = !f.primary && todo('hunt');
  const power = !f.power && learned(1) && todo('power');
  if (!near && !f.moved && todo('wake') && !isActive(hunt) && !own.done[hunt.id])
    return hint('wake', 'Follow the firebird', `Move with ${move()}. Follow the sparks to <b>${safe(giver.name)}</b>.`, giver);
  if ((!near || isActive(hunt)) && !own.done[hunt.id]) {
    if (!isActive(hunt) && todo('meet')) return meet('meet', hunt);
    if (ready(hunt) && todo('back')) return back('back', hunt);
    if (isActive(hunt) && !ready(hunt)) {
      const n = own.on[hunt.id].have;
      const prey = target(hunt);
      const count = `<b>${n} / ${hunt.steps[0].count}</b>`;
      if (knight) {
        const quiet = !prey || prey === giver || !(prey.hp > 0);
        // Teach at the fire. Anyone who heads straight for a live target can learn there instead.
        const practise = !quiet && tracking.id !== hunt.id && separation(player, knight) < 270 && separation(player, prey) > 270;
        if ((attack || power) && (quiet || practise)) return combatLesson(d, !attack, knight);
        if (quiet && todo('pack'))
          return hint('pack', hunt.title, `The clearing is quiet. Practice here while the patrols return. ${count}`, knight);
      }
      if (attack) return combatLesson(d, false, prey, count);
      if (power) return combatLesson(d, true, prey, count);
      if (todo('pack'))
        return hint(
          'pack',
          hunt.title,
          `${hunt.steps[0].text}. ${count} · Watch for glowing attacks and dash clear with ${key('shift')}.`,
          prey,
        );
    }
  }
  // Taking a job is a choice. A talent point or a bag prompt must not hide the actual next action.
  if (own.on.ember2 && w.home === 'ember') return woodLesson(f, own.on.ember2, target(gather), giver, building);
  if (!near && own.done[hunt.id] && !own.done[gather.id]) {
    if (!isActive(gather) && todo('weapon') && gear.mainhand?.id?.startsWith('gear_origin_') && canEquipReward(weapon))
      return hint(
        'weapon',
        'Your first weapon',
        `Press ${key('b')} to open your bags. ${touchControls() ? 'Tap' : 'Right-click'} <b>${weapon}</b> to try it on.`,
        giver,
      );
    // Shared kills may have finished the hunt. Let the hero claim their reward first,
    // then offer any missed practice without displacing the next active quest.
    if (knight && (attack || power) && !isActive(gather)) return combatLesson(d, !attack, knight);
    if (!isActive(gather) && todo('talent') && unspent() && !spentTotal())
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
// Saved skip bits belong to the lesson. Audio and captions may vary by class or settlement.
function narration() {
  return lines[guide.cue] ? guide.cue : guide.id;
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
  if (op === 'replay') return narrate(narration(), progress().firstFlight.quiet);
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
  // Leave room for side quests even when a class instruction wraps onto extra lines.
  const objectives = el('objectives');
  new ResizeObserver(([entry]) => {
    const h = entry.borderBoxSize[0].blockSize;
    if (h) objectives.style.setProperty('--lesson-height', Math.ceil(h) + 'px');
  }).observe(card, { box: 'border-box' });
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
  card.querySelector('[data-guide=replay]').disabled = !lines[narration()];
  card.querySelector('[data-guide=skip]').hidden = id === 'gate';
}
export function updateFirstFlight() {
  if (!card) return;
  const f = progress().firstFlight;
  if (!wasInside && !trail.guiding && (!f || f.left) && ending.hidden && !guide && resume.hidden && !spoken) return;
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
  const memory = live && lanternLead();
  const active = inside && live && !f.hidden && !memory;
  const previous = guide && narration();
  guide = active && (!creating || story().on.ember2) ? findLesson(w, f, creating) : null;
  const wood = guide?.id === 'timber' || guide?.id === 'repair';
  if (creating && !wood) guide = null;
  el('hud').classList.toggle('larkWood', wood);
  if (guide?.id === 'wake' && !heard.has('wake') && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    trail.wake = state.time;
    trail.fire = w.fire;
  }
  // Let the projections carry their own markers. A following bird can hide a moving target.
  const leadToCart = memory && inside && !f.hidden && !localSlot.patrol;
  trail.guiding = !!guide || !!leadToCart;
  trail.target = leadToCart ? lanternTarget() : guide?.target;
  // Keep the real map shortcut beside the directions while the tutorial covers the campaign panel.
  const links = el('destinations');
  const direct = routeLessons.has(guide?.id) && links.childElementCount === 1;
  const owner = direct ? card.querySelector('section') : el('quest');
  if (links.parentElement !== owner) {
    owner.append(links);
    lastHTML = '';
  }
  card.toggleAttribute('hidden', !guide);
  resume.toggleAttribute('hidden', !(inside && live && f.hidden && !creating && !memory));
  el('hud').classList.toggle('guided', !!guide);
  el('hud').classList.toggle('waking', guide?.id === 'wake');
  el('hud').classList.toggle('larkExercise', !!guide && (!!player.flightTest || guide.id === 'fight'));
  const teachingLead = routeLessons.has(guide?.id) && tracking.id && tracking.id === campaignLead()?.id;
  el('hud').classList.toggle('larkCampaign', !!guide && (!tracking.id || teachingLead));
  highlight(guide?.id);
  if (spoken && (!live || (!guide && ending.hidden) || now > spoken.until)) silence();
  if (!guide) return;
  paintCard(f);
  const cue = narration();
  if (lastQuiet !== f.quiet && spoken) {
    if (f.quiet) hushVoice('lark');
    else if (lines[cue]) narrate(cue, false);
  }
  lastQuiet = f.quiet;
  // Fast learners can trigger several hints within one sentence. Interrupt stale equipment instructions and urgent combat cues.
  if (cue !== previous && spoken && spoken.id !== cue) {
    const urgent = ['heal', 'fight', 'hunt', 'power', 'timber', 'repair', 'home'].includes(guide.id);
    if (urgent || spoken.id.startsWith('power') || ['fight', 'gift', 'victory', 'weapon', 'hunt', 'answer'].includes(spoken.id))
      silence();
  }
  // At a sprint there is only time for the farewell. The gate line is still available on replay.
  if (guide.id === 'gate' && separation(player, w.gate) < 245) return;
  if (!spoken && lines[cue] && !heard.has(cue)) narrate(cue, f.quiet);
}
