// The HUD, derived from state about 10 times a second.
import { isReply, isPostal, postAdvice, postJourney } from './postTrail.js';
import { lanternLead, paintLantern } from './patrol.js';
import { building, buildingPrompt, updateBuilding } from './construction.js';
import { setupFirstFlight, updateFirstFlight } from './firstFlight.js';
import './training.css';
import { learned, nextSkill, requirement } from '../player/training.js';
import { ultimates } from '../player/ultimates.js';
import { inAudience } from '../world/helix.js';
import { decorateMenu } from './engraving.js';
import { rushReady, rushWindow } from '../player/rush.js';
import { otherLayer } from '../world/layers.js';
import { placeHere } from './places.js';
import { prettyKey, withKeys } from './bindings.js';
import { compass, safe, setText } from './html.js';
import { incomingShape } from '../combat/shapes.js';
import { playSfx as alertSound } from '../audio/audio.js';
import { renderRecap } from './recap.js';
import { updateStatusEffects } from './effects.js';
import { spaceDistance } from '../combat/altitude.js';
import { rawCooldown, recoveryTime, statTotals, progress } from '../player/progress.js';
import { classOf } from '../player/origins.js';
import { castCost } from '../player/spells.js';
import { releaseReady } from '../player/abilities/hemomancer.js';

import { districts } from '../world/relief.js';
import { campaignHome } from '../world/homelands.js';
import { roadAdvice } from '../world/hearthRoad.js';
import { expeditionLead, trailStone } from './expedition.js';
import { tracking, follow, campaignLead, roadDirection } from './tracker.js';
import { pin } from '../render/minimap.js';
import { setupRibbon, updateRibbon, destinations, refreshKeys, revealSkill } from './ribbon.js';
import { DOWNED_DURATION, REVIVE_TIME, SOUTHLANDS, sporeBorder, whiteBorder } from '../core/constants.js';
import { clamp, count } from '../core/math.js';
import { freeFlight } from '../core/session.js';
import { gear, localSlot, lootState, player, skills, slots, state, worldPaused } from '../core/state.js';
import { pathTalent, spentTotal, unspent } from '../player/talents.js';
import { blood } from '../encounters/blood.js';
import { dungeon, dungeonInside, dungeonRooms } from '../encounters/dungeon.js';
import { fights } from '../encounters/fights.js';
import { CIRCLED, voidEncounter } from '../encounters/null.js';
import { ACTS, isDuel } from '../encounters/nightTrial.js';
import { ritual } from '../encounters/ritual.js';
import { deckHud } from './shipwright.js';
import { interactHint } from '../player/interact.js';
import { activeQuests, isActive, ready, stepOf, story } from '../quests/journey.js';
import { inCity } from '../world/city.js';
import { personById } from '../quests/people.js';
import { arena, enemies } from '../world/map.js';
import { openFrontPanel } from './frontierPanel.js';
import { emblem } from './medallions.js';
import { skillCard } from './spellbook.js';
import { arenaHud, refreshShop } from './panels.js';

// A bar always has its full length and is drawn shorter: that costs the browser no layout while it glides.
export const fillBar = (el, share) => (el.style.transform = `scaleX(${clamp(share, 0, 1)})`);
function updateDungeonHud() {
  const el = document.getElementById('dungeonHud'),
    inside = dungeonInside(player.x, player.y);
  el.toggleAttribute('hidden', !inside);
  if (!inside) return;
  const r = dungeonRooms[dungeon.stage],
    e = enemies.find((e) => e.dungeonBoss && e.hp > 0);
  setText(el.querySelector('b'), dungeon.mode === 'complete' ? 'THE COVENANT RESTORED' : r.name.toUpperCase());
  setText(el.querySelector('small'), e
    ? r.title + ' · ' + count(e.hp) + ' / ' + count(e.max) + ' HP'
    : dungeon.mode === 'trash'
      ? 'Guardians remaining: ' + enemies.filter((e) => e.dungeonMob && e.hp > 0).length
      : dungeon.mode === 'complete'
        ? 'Return through the portal'
        : withKeys('Approach the marked circle and press E'));
  fillBar(el.querySelector('.fill'), e ? e.hp / e.max : 0);
  setText(el.querySelector('em'), dungeon.subtitleUntil > state.time ? dungeon.subtitle : '');
}
let toastLeft = 0; // seconds
export function showToast(t) {
  const el = document.getElementById('toast');
  el.textContent = t;
  el.classList.add('show');
  toastLeft = 2.1;
}
// Runs with every picture.
export function toastFrame(dt) {
  if (!(toastLeft > 0)) return;
  toastLeft -= dt;
  if (toastLeft <= 0) document.getElementById('toast').classList.remove('show');
}
// YOUR PURPOSE: the main story. First choosing a side, then its chapters one after the other.
const purposeTitle = document.getElementById('qtitle'),
  purposeText = document.getElementById('qdesc');
function campaignGoal(outing) {
  const side = progress().war?.side;
  // Follow Hale or the saved settlement’s elder to Hearthmere.
  const home = campaignHome();
  const first = !side && campaignLead();
  if (first) {
    const step = stepOf(first),
      giver = personById(first.giver).name;
    if (step) return [first.title, step.text + (step.count > 1 ? ` · ${story().on[first.id].have || 0}/${step.count}` : '')];
    if (ready(first)) return [first.title, `Done. Go back to ${giver}.`];
    return [
      first.title,
      `Talk to ${giver} by the campfire at ${home === 'ember' ? 'Emberwatch' : districts.find((o) => o.id === home)?.name || home}.`,
    ];
  }
  if (isPostal(outing) || isReply(outing)) return postAdvice(outing);
  if (outing?.id === 'kestrel')
    return [
      'Bring the Strays Home',
      ready(outing)
        ? 'Dunstan is waiting at the stables.'
        : isActive(outing)
          ? 'Leave by the east gate. Look for the broken winch north of the road.'
          : 'Ask Dunstan about the Kestrel Bell or visit either capital.',
    ];
  if (outing && outing.id !== 'horse1') {
    const points = unspent();
    const hint = !spentTotal()
      ? ' ' + prettyKey('t') + ' · Spend a point to unlock ' + prettyKey('v') + '.'
      : points >= 3
        ? ' ' + prettyKey('t') + ' · ' + points + ' talent points ready.'
        : '';
    if (isActive(outing))
      return [outing.title, ready(outing) ? 'Report to ' + personById(outing.giver).name + '.' : stepOf(outing).text];
    if (outing.giver === 'nels') {
      const nels = personById('nels');
      if (Math.hypot(player.x - nels.x, player.y - nels.y) < 450)
        return [
          outing.title,
          'Speak to Nels by the campfire. Open the forge near a waystone with ' + prettyKey('f') + '.' + hint,
        ];
      return [outing.title, prettyKey('m') + ' · Visit Nels at Emberwatch. No oath needed.' + hint];
    }
    if (outing.giver === 'tavi') {
      const tavi = personById('tavi');
      const distance = Math.hypot(player.x - tavi.x, player.y - tavi.y);
      const p = progress().waypoints;
      const via = p.includes('reach') ? 'Moonglass Reach' : p.includes('fen') ? 'Briarfall' : '';
      if (distance > 8400 && via) return [outing.title, prettyKey('m') + ' · Travel to ' + via + ' for the road to Tavi.' + hint];
      return [outing.title, 'Find Tavi at the west end of Moonglass Reach for the Glasswing trail.' + hint];
    }
    return [outing.title, 'Dunstan has a hunt on the western plains. Meet him at the stables.' + hint];
  }
  if (outing && isActive(outing))
    return [
      'Hearthmere crossroads',
      ready(outing)
        ? 'Take the apples back to Dunstan at the stables.'
        : 'Look for bitter apples west of the north gate. Stay on this side of the river.',
    ];
  if (outing)
    return [
      'Hearthmere crossroads',
      'Meet Dunstan south of the fountain to earn a horse. Press ' + prettyKey('m') + ' to visit either ruler without pledging.',
    ];
  if (!side && story().done.secondmoon && !progress().titles?.includes('Keeper of Letters'))
    return ['The crane roads', 'Open ' + prettyKey('q') + ' to mark Ashguard or Sleetwatch. Or visit either court.'];
  if (!side)
    return [
      'The two courts',
      'Press ' +
        prettyKey('m') +
        ' to visit Highcrown or Lumenfall. Enter the palace north of the square and ask the ruler about the war.',
    ];
  const q = campaignLead();
  if (!q)
    return ['Seraphel is dead', 'The story is told. Commanders, rare beasts and the Cleansing Maw still have work for you.'];
  const giver = personById(q.giver).name,
    step = stepOf(q);
  if (step) return [q.title, step.text + (step.count > 1 ? ` · ${story().on[q.id].have || 0}/${step.count}` : '')];
  if (ready(q)) return [q.title, `Done. Go back to ${giver}.`];
  return [
    `Chapter ${q.chapter}: ${q.title}`,
    `Talk to ${giver} in ${side === 'sun' ? 'Highcrown' : 'Lumenfall'}.${player.level < (q.level || 1) ? ` Suggested Lv ${q.level}. Ask your commander for orders or open ${prettyKey('q')} for expeditions.` : ''}`,
  ];
}
function sayPurpose({ goal, advice, kicker }) {
  const tracked = follow(pin);
  const post = !tracked && !advice && (!goal || kicker) ? postJourney() : null;
  const onRoad = isPostal(tracked?.q) || (post && isActive(post));
  if (kicker && onRoad) goal = kicker = null;
  setText(purposeTitle.previousElementSibling, kicker || (onRoad ? 'Dead Letter Road' : 'Campaign'));
  const stone = tracked && trailStone(pin.at),
    bearing = tracked && roadDirection(pin.at),
    road =
      tracked &&
      (bearing?.clue || (stone ? prettyKey('m') + ' · Travel to ' + stone.name + ' when safe.' : roadAdvice(bearing, player))),
    quest = tracked && [tracked.num + ' · ' + tracked.q.title, road || tracked.text];
  const lantern = paintLantern(!goal && lanternLead());
  const free = !goal && !advice && !lantern && !quest;
  const campaign = free ? campaignLead() : null;
  const lead = free
    ? post && (isActive(post) || (post.calling && (!campaign || !isActive(campaign)) && !campaign?.prologue))
      ? undefined
      : campaign
    : null;
  const local = free && !lead && (post || (!progress().war?.side && expeditionLead()));
  const outing =
    local && (local === post || inCity(player.x, player.y) || story().done.kestrel || isActive(local)) ? local : null;
  const [head, words] = goal || lantern || quest || advice || campaignGoal(outing);
  const route = outing && pin.at?.giver === 'tavi' && roadAdvice(roadDirection(pin.at), player);
  destinations(lead, outing);
  if (purposeTitle.textContent !== head) purposeTitle.textContent = head;
  purposeText.classList.toggle('roadClue', !!kicker || (!goal && !lantern && !!road));
  if (purposeText.textContent !== (route || words)) purposeText.textContent = route || words;
}
export const skillUI = Array.from(document.querySelectorAll('.skill-slot'), (b, i) => ({
  b,
  number: b.querySelector('.cooldown-number'),
  shade: b.querySelector('.cooldown-shade'),
  xp: document.getElementById('skillxp' + i),
  state: '',
  lastNumber: '',
  lastShade: '',
  lastXp: '',
  flashUntil: 0,
  dress: '',
}));
// Name, picture and tooltip of a slot. The cost and the recovery are part of the key, so whatever changes them renews the text.
function dressSlot(u, i, cost, recovery) {
  const path = skills[i].path || 0,
    { classId, raceId, bodyId } = player;
  const dress = [classId, raceId, bodyId, gear.mainhand?.weapon, spentTotal(), path, cost, recovery].join(':');
  if (u.dress === dress) return;
  u.dress = dress;
  const { b } = u,
    card = skillCard(classOf(), i);
  b.classList.toggle('specialised', !!path);
  setText(b.querySelector('b'), card.name);
  setText(b.querySelector(':scope > span:not(.skill-art)'), card.label.split(' · ')[1]);
  b.querySelector('.skill-art').style.setProperty('background', emblem(card.icon) + ' center/cover', 'important');
  b.setAttribute('aria-label', card.label);
  const branch = path ? ` · ${pathTalent(i).name} · ${pathTalent(i).text}` : '';
  b.dataset.tip = `${card.name} · ${card.note}  •  ${cost ? cost + ' Ember' : 'Free'}  •  ${recovery}s${branch}`;
}
// The brass rail shrinks on the simulation clock, so it pauses and expires with the combo.
const gauge = document.getElementById('classGauge');
let lastGauge = '';
function updateGauge() {
  const shadow = player.classId === 'shadowstalker';
  const ambush = shadow && player.opener && player.stealthUntil > state.time;
  const visible = (shadow && (learned(4) || ambush)) || player.classId === 'warrior';
  if (gauge.hidden !== !visible) gauge.hidden = !visible;
  if (!visible) return;
  const limit = shadow ? 5 : 2;
  const left = (shadow ? player.edgeUntil : player.comboUntil) - state.time;
  const points = left > 0 ? (shadow ? player.edges : player.combo) || 0 : 0;
  const full = points === limit;
  const action = ambush ? 'Nightblades ×2.5' : !full ? '' : shadow ? 'Death Mark' : '360° Smash';
  const skill = shadow && !ambush ? 4 : 0;
  const ready = !!action && skillUI[skill].state === 'ready';
  const hint = ready ? action + ' · ' + prettyKey(String(skill + 1)) : action;
  const stamp = [limit, points, hint, ready].join('/');
  if (lastGauge !== stamp) {
    lastGauge = stamp;
    const label = shadow ? 'Edges' : 'Combo';
    gauge.firstElementChild.textContent = label;
    gauge.lastElementChild.textContent = hint;
    gauge.classList.toggle('shadow', shadow);
    gauge.classList.toggle('charged', ready);
    gauge.setAttribute('aria-label', label + ' ' + points + ' / ' + limit + (hint ? ' · ' + hint : ''));
    gauge.querySelectorAll('i').forEach((gem, i) => gem.classList.toggle('lit', i < points));
  }
  gauge.style.setProperty('--remaining', points ? Math.min(1, left / (shadow ? 10 : 3)).toFixed(3) : '0');
}
// This opens the spellbook. It is separate from the action buttons, so a preview cannot queue a cast.
const preview = document.createElement('button');
function updatePreview() {
  const i = nextSkill();
  if (i < 0) {
    if (!preview.hidden) preview.hidden = true;
    return;
  }
  const stamp = [i, player.classId, player.raceId, player.bodyId, gear.mainhand?.weapon].join('/');
  if (!preview.hidden && preview.dataset.stamp === stamp) return;
  preview.hidden = false;
  preview.dataset.stamp = stamp;
  preview.dataset.next = i;
  const card = i === 5 ? { ...ultimates[player.classId || 'warrior'], icon: 5 } : skillCard(classOf(), i);
  const when = requirement(i);
  preview.querySelector('i').style.backgroundImage = emblem(card.icon);
  preview.querySelector('b').textContent = card.name;
  preview.querySelector('small').textContent = when;
  preview.dataset.tip = card.name + ' · ' + (card.note || card.text) + ' · Open spellbook';
  preview.setAttribute('aria-label', 'Preview ' + card.name + ' in spellbook. ' + when);
}
export function updateSkillHud() {
  const haste = 1 + statTotals().haste / 100;
  refreshKeys(skillUI, building());
  updatePreview();
  skills.forEach((sk, i) => {
    const u = skillUI[i];
    if (!revealSkill(u.b, i)) return;
    const cd = state.skillCooldowns[i],
      burst = releaseReady(i),
      empowered = !burst && rushReady(i),
      cost = castCost(i, empowered),
      shown = Math.round(cost * 10) / 10,
      slotState = burst ? 'ready' : cd > 0 ? 'cooling' : player.energy < cost ? 'no-energy' : 'ready';
    u.b.classList.toggle('rushReady', empowered);
    dressSlot(u, i, shown, Math.round(recoveryTime(i, haste) * (empowered ? 50 : 100)) / 100);
    if (slotState !== u.state) {
      const flash = u.state !== '' && slotState === 'ready';
      u.b.classList.remove('cooling', 'no-energy', 'ready', 'ready-flash');
      u.b.classList.add(slotState);
      u.state = slotState;
      if (flash) {
        u.flashUntil = state.time + 0.68;
        u.b.classList.add('ready-flash');
      } else u.flashUntil = 0;
    }
    if (u.flashUntil && state.time >= u.flashUntil) {
      u.b.classList.remove('ready-flash');
      u.flashUntil = 0;
    }
    const num = burst
      ? 'BURST'
      : cd > 0
        ? (Math.ceil((cd * 10) / haste) / 10).toFixed(1)
        : slotState === 'no-energy'
          ? 'LOW'
          : '';
    if (num !== u.lastNumber) {
      u.number.textContent = num;
      u.lastNumber = num;
    }
    const shade = !burst && cd > 0 ? Math.min(1, cd / rawCooldown(i, haste)).toFixed(2) : '0';
    if (shade !== u.lastShade) {
      u.shade.style.setProperty('--recharge', shade);
      u.lastShade = shade;
    }
    const xp = burst ? 'Release' : empowered ? 'Free · ½ CD' : shown ? shown + ' Ember' : 'Free';
    if (xp !== u.lastXp) {
      u.xp.textContent = xp;
      u.lastXp = xp;
    }
    u.b.classList.toggle('active', i === state.selectedSkill);
  });
  updateGauge();
  const chain = document.getElementById('emberRush');
  const ready = rushReady(1);
  const left = (ready ? player.rushUntil : player.chainUntil) - state.time;
  chain.toggleAttribute('hidden', !(left > 0) || state.dead || !!player.voyage || !learned(1));
  if (!chain.hidden) {
    const line = ready ? 'Ember Rush  ·  Free skill  ·  ' + Math.ceil(left) + 's' : 'Ember Rush  ·  ' + player.embers + ' / 3';
    if (chain.textContent !== line) chain.textContent = line;
    chain.classList.toggle('primed', ready);
    chain.style.setProperty('--burn', Math.min(1, left / rushWindow));
  }
}
const ritualCount = document.getElementById('ritualCount');
function updateExpansionHud() {
  const inZone = Math.hypot(player.x - arena.x, player.y - arena.y) < arena.r + 640;
  arenaHud.toggleAttribute('hidden', !inZone && arena.state === 'idle');
  if (!arenaHud.hidden) {
    const resting = arena.state === 'rest', active = arena.state !== 'idle';
    const wave = arena.wave + Number(resting);
    setText(document.getElementById('shadowStatus'), active
      ? 'WAVE ' + wave + ' · ' + (arena.trialName || 'Black Death').toUpperCase()
      : 'THE SHADOW WASTES');
    setText(document.getElementById('shadowInfo'), !active
      ? 'Arena altar · Death Knight on wave ' + ACTS + ' · Best ' + arena.best
      : resting
        ? 'Next wave in ' + Math.ceil(arena.wait) + 's · Leave to retreat'
        : enemies.filter((e) => e.arenaMob && e.hp > 0).length + ' left · ' +
          (isDuel(wave) ? 'Best cleared ' + arena.best : 'Champion on wave ' + (wave + ACTS - wave % ACTS)));
  }
  const el = document.getElementById('walletHud');
  if (el) setText(el, `◈ ${lootState.coins} gold`);
}
const walletEl = document.createElement('div');
// THE PALE EXILE — white ash beyond the Shadow Wastes.
// The shared boss bar: any fight with a bar() in encounters/fights.js.
const bossCard = document.getElementById('bossCard');
function updateBossCard() {
  let bar = null;
  for (const f of fights()) bar ||= f.bar?.();
  bossCard.toggleAttribute('hidden', !bar);
  if (!bar) return;
  bossCard.classList.toggle('helix', !!bar.helix);
  bossCard.classList.toggle('angry', !!bar.angry);
  bossCard.classList.toggle('spirit', !!bar.spirit);
  setText(bossCard.querySelector('.kicker'), bar.title);
  setText(bossCard.querySelector('.status'), bar.status);
  const rail = bossCard.querySelector('.bar'), hp = Math.ceil(clamp(bar.share, 0, 1) * 100) + '%';
  if (rail.dataset.hp !== hp) rail.dataset.hp = hp;
  fillBar(bossCard.querySelector('.fill'), bar.share);
  const parts = bar.parts || [],
    box = bossCard.querySelector('.parts');
  while (box.children.length > parts.length) box.lastChild.remove();
  while (box.children.length < parts.length) box.insertAdjacentHTML('beforeend', '<span><em></em><i><b></b></i></span>');
  parts.forEach((p, i) => {
    const el = box.children[i];
    el.classList.toggle('dead', !p.channel && p.share <= 0);
    el.classList.toggle('resting', !!p.idle);
    el.classList.toggle('firing', !!p.channel && p.share >= 1);
    if (p.channel && el.dataset.channel !== p.channel) {
      el.dataset.channel = p.channel;
      el.style.setProperty('--signal', p.color);
    } else if (!p.channel && el.hasAttribute('data-channel')) {
      delete el.dataset.channel;
      el.style.removeProperty('--signal');
    }
    setText(el.querySelector('em'), p.name);
    fillBar(el.querySelector('b'), p.share);
    el.querySelector('b').style.background = p.color || '';
  });
}
const paleHud = document.getElementById('paleHud');
function updatePaleHud(place) {
  const v = voidEncounter;
  // A distant, dormant altar used to hide the field objective throughout Sleetwatch.
  const localTask =
    place.goal && (v.state === 'dormant' || v.state === 'recovering') && Math.hypot(player.x - v.x, player.y - v.y) > 850;
  const show = !localTask && player.x >= whiteBorder && player.x < sporeBorder && player.y < SOUTHLANDS;
  paleHud.toggleAttribute('hidden', !show);
  if (!show) return;
  setText(
    document.getElementById('paleInfo'),
    v.state === 'dormant'
      ? 'Circle the black altar · ' + Math.min(100, Math.round((Math.abs(v.orbit) / CIRCLED) * 100)) + '%'
      : v.state === 'recovering'
        ? 'Evolution ' + (v.victories + 1) + ' · ' + Math.ceil(v.returnIn) + 's · ' + count(v.profile.hp) + ' HP'
        : v.state === 'summoning'
          ? 'The circle is complete'
          : 'Escape the gravity wells · Dodge the rings',
  );
}
// The whole HUD is derived from the state, ~10 times per second.
let hudNextAt = 0;
export function renderHud() {
  const now = performance.now();
  if (now < hudNextAt) return;
  hudNextAt = now + 100;
  updateBuilding();
  deckHud();
  refreshShop();
  renderRecap();
  warnOfDanger();
  renderPartyFrames();
  updateRibbon();
  updateStatusEffects();
  updateTracker();
  updateDungeonHud();
  document.getElementById('hud').style.visibility = (blood.state === 'summoning' || inAudience(player)) ? 'hidden' : '';
  const place = placeHere();
  sayPurpose(place);
  updateFirstFlight();
  ritualCount.parentElement.toggleAttribute('hidden', !(
    ritual.state === 'fighting' ||
    ritual.state === 'summoning' ||
    (ritual.awake && ritual.state === 'hunting')
  ));
  setText(ritualCount,
    ritual.state === 'summoning'
      ? 'The seal is broken…'
      : ritual.state === 'fighting'
        ? 'N’Zhaloth has emerged'
        : ritual.state === 'defeated'
          ? 'The God Beneath is banished'
          : state.time < state.ritualRetryAt
            ? 'The God Beneath will return'
            : `Dogmonkeys slain: ${ritual.kills} / 10`);
  updateBossCard();
  if (state.downed) {
    setText(document.getElementById('hptext'), `0 / ${player.max}`);
    fillBar(document.getElementById('health'), 0);
    document.getElementById('hint').classList.remove('show');
  }
  if (!state.started || state.dead || worldPaused()) return;
  updateExpansionHud();
  updatePaleHud(place);
  announceZone(place.zone);
  updateFlyHint();
  // Player stats, interaction hint. In co-op the world goes on behind an open window, where E answers something else.
  const rawHint = state.talentsPaused ? '' : interactHint();
  if (building()) buildingPrompt(rawHint);
  const hint = withKeys(rawHint);
  setText(document.getElementById('hint'), hint);
  document.getElementById('hint').classList.toggle('show', !!hint);
  setText(document.getElementById('hptext'), `${Math.ceil(player.hp)} / ${player.max}`);
  fillBar(document.getElementById('health'), player.hp / player.max);
  setText(document.getElementById('enText'), Math.floor(player.energy) + '%');
  const emberLabel = document.getElementById('emberLabel');
  setText(emberLabel, player.emberRegenBuff > 0 ? `EMBER +20% · ${Math.ceil(player.emberRegenBuff)}s` : 'EMBER CHARGE');
  emberLabel.style.color = player.emberRegenBuff > 0 ? '#a5ffb9' : '';
  fillBar(document.getElementById('energy'), player.energy / 100);
  setText(document.getElementById('levelText'), player.level);
  setText(document.getElementById('xpText'), `${player.xp} / ${player.nextXp} XP`);
  fillBar(document.getElementById('xpbar'), player.xp / player.nextXp);
}
// The tasks that are going on, below the main purpose.
const tracker = document.createElement('div');
let tracked = '';
function updateTracker() {
  const primary = lanternLead()?.id || tracking.id || (!player.surfaceId && campaignLead()?.id);
  const list = activeQuests()
      .filter((q) => q.id !== primary)
      .slice(0, 4),
    html = list
      .map((q) => {
        const step = stepOf(q),
          at = story().on[q.id];
        return `<div class="${step ? '' : 'done'}"><b>${step ? '!' : '?'} ${q.title}</b><span>${step ? step.text + (step.count > 1 ? ` · ${at.have || 0}/${step.count}` : '') : 'Return to ' + personById(q.giver).name}</span></div>`;
      })
      .join('');
  if (html !== tracked) tracker.innerHTML = tracked = html;
}
const frontHud = document.createElement('div');
let lastZone = '',
  arrivalFade;
function announceZone([title, line = '', live = false]) {
  const arrival = document.getElementById('frontArrival'),
    region = document.getElementById('frontRegion'),
    event = document.getElementById('frontEvent'),
    detail = withKeys(line);
  if (region.textContent !== title) region.textContent = title;
  if (event.textContent !== detail) event.textContent = detail;
  // A wave timer, raid instruction or war order must outlast the arrival card.
  if (live && event.parentNode !== frontHud) frontHud.insertBefore(event, document.getElementById('frontFps'));
  else if (!live && event.parentNode !== arrival) region.after(event);

  // Border labels may include a neighbouring biome. Only the dominant zone changes the timer.
  const zone = title.split(' / ', 1)[0];
  if (lastZone === zone) return;
  lastZone = zone;
  arrivalFade?.cancel();
  arrival.toggleAttribute('hidden', false);
  arrivalFade = arrival.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 5000, duration: 600, easing: 'ease-out', fill: 'forwards' });
  arrivalFade.onfinish = ({ target }) => {
    if (target !== arrivalFade) return;
    arrival.hidden = true;
    target.cancel();
    arrivalFade = null;
  };
}
function updateFlyHint() {
  const hint = document.getElementById('flyHint'),
    flies = progress().skyborne || freeFlight;
  hint.toggleAttribute('hidden', !flies);
  if (!flies) return;
  const help = ' · Hold ' + prettyKey(' ') + ' to fly · Hold ' + prettyKey('6') + ' to ascend';
  if (hint.textContent !== help) hint.textContent = help;
}
let partyEl = null;
function renderPartyFrames() {
  const others = slots.filter((s) => s !== localSlot);
  if (!others.length) {
    if (partyEl) partyEl.style.display = 'none';
    return;
  }
  if (!partyEl) {
    partyEl = document.createElement('div');
    partyEl.id = 'partyFrames';
    partyEl.className = 'panel';
    partyEl.style.cssText =
      'position:absolute;left:18px;bottom:112px;padding:8px 11px;min-width:170px;font-size:11px;color:#cfe0ee';
    document.getElementById('hud').appendChild(partyEl);
  }
  partyEl.style.display = 'block';
  const html =
    '<div class="kicker">PARTY</div>' +
    others
      .map((s) => {
        const a = s.avatar,
          hp = s.sim.dead ? 0 : Math.max(0, a.hp / a.max);
        const direction = compass(a.x - player.x, a.y - player.y);
        const away = otherLayer(player, a);
        const location = away || direction + '  ' + Math.round(spaceDistance(a, player) / 10) + ' m';
        const status = s.sim.downed
          ? s.sim.reviveProgress
            ? 'Reviving ' + Math.floor((100 * s.sim.reviveProgress) / REVIVE_TIME) + '%'
            : 'Down · ' + Math.max(0, Math.ceil(DOWNED_DURATION - s.sim.downedAge)) + 's'
          : s.sim.dead
            ? 'Fallen'
            : Math.ceil(a.hp) + ' / ' + safe(a.max) + ' · Lv ' + safe(a.level);
        return `<div class="partyMember" style="margin-top:6px"><div style="display:flex;justify-content:space-between"><b style="color:${safe(s.color)}">${safe(s.name)}</b><span>${status}</span></div><div class="bar" style="margin:3px 0 0;height:5px"><div class="fill" style="width:${hp * 100}%;background:${s.sim.downed ? '#a33' : safe(s.color)}"></div></div><small>${location}${s.sim.downed && !away ? ' · Stand nearby to revive' : ''}</small></div>`;
      })
      .join('');
  if (partyEl.dataset.last !== html) {
    partyEl.innerHTML = html;
    partyEl.dataset.last = html;
  }
}
export function setHudNextAt(v) {
  return (hudNextAt = v);
}

// Runs once at startup, called by main.js.
export function setupHud() {
  walletEl.id = 'walletHud';
  document.getElementById('stats').appendChild(walletEl);
  tracker.id = 'tracker';
  document.getElementById('objectives').append(tracker);
  setupRibbon();
  preview.id = 'nextSkill';
  preview.type = 'button';
  preview.hidden = true;
  preview.innerHTML = '<i aria-hidden="true"></i><span>Up next</span><b></b><small></small>';
  preview.onclick = () => {
    openFrontPanel('spells');
    const article = document.querySelector('#frontContent [data-ability="' + preview.dataset.next + '"]');
    article?.focus({ preventScroll: true });
    article?.scrollIntoView({ block: 'nearest' });
  };
  document.getElementById('signature').before(preview);
  setupFirstFlight();
  updateExpansionHud();
  frontHud.id = 'frontHud';
  frontHud.className = 'panel';
  frontHud.innerHTML =
    '<div id="frontArrival" hidden><b id="frontRegion"></b><small id="frontEvent"></small></div><nav><button data-tab="map">MAP</button><button data-tab="quests">QUESTS</button><button data-tab="forge">FORGE</button><button data-tab="guide">GUIDE</button><button data-tab="settings">OPTIONS</button></nav><small id="frontFps"></small>';
  const nav = frontHud.querySelector('nav');
  nav.id = 'systemMenu';
  nav.prepend(document.getElementById('soundToggle'));
  document.getElementById('bottom').append(nav);
  decorateMenu();
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) openFrontPanel(b.dataset.tab);
  });
  document.getElementById('hud').append(frontHud);
}

// Play once for each incoming pattern. Simultaneous overlapping fields share one sting.
const sounded = new WeakSet();
let lastSting=-1;
function warnOfDanger(){
  if (!state.started || state.dead) return;
  const warning=incomingShape();
  if(!warning || sounded.has(warning.shape)) return;
  sounded.add(warning.shape);
  if(state.time-lastSting<0.95) return;
  lastSting=state.time;
  alertSound('warning');
}
