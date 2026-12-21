// The HUD, derived from state about 10 times a second.
import { hallAt as blackwakeRoom } from '../world/bloodCourt.js';
import { lootHint } from '../items/field.js';
import { wayhouses } from '../world/wayhouses.js';
import { aerie, denAt } from '../world/aerie.js';
import {prettyKey as flightKey} from './bindings.js';
import { incomingShape } from '../combat/shapes.js';
import { playSfx as alertSound } from '../audio/audio.js';
import { renderRecap } from './recap.js';
import { landName } from '../world/landforms.js';
import { terraces } from '../world/terraces.js';
import { updateStatusEffects } from './effects.js';
import { spaceDistance } from '../combat/altitude.js';
import { depth } from '../world/umbrage.js';
import { sea, coast, decks, wreck } from '../world/tide.js';
import { rawCooldown, statTotals } from '../player/progress.js';
import { prettyKey } from './bindings.js';
import { mastered, releaseReady } from '../player/abilities/hemomancer.js';

import { belfry } from '../encounters/belfry.js';
import { bells } from '../world/belfry.js';
import { halls } from '../world/warren.js';
import { warren } from '../encounters/warren.js';
import { districtAt, districts } from '../world/relief.js';
import { campaignHome } from '../world/homelands.js';
const districtName = (id) => districts.find((o) => o.id === id)?.name || id;
import { tracking, follow, campaignLead } from './tracker.js';
import { pin } from '../render/minimap.js';
import { setupRibbon, updateRibbon, destinations, refreshKeys } from './ribbon.js';
import { DOWNED_DURATION, REVIVE_TIME, SOUTHLANDS, pocketAt, shadowBorder, sporeBorder, whiteBorder } from '../core/constants.js';
import { freeFlight } from '../core/session.js';
import { localSlot, lootState, player, skills, slots, state } from '../core/state.js';
import { costFactor } from '../player/talents.js';
import { blood } from '../encounters/blood.js';
import { dungeon, dungeonHint, dungeonInside, dungeonRooms } from '../encounters/dungeon.js';
import { fights } from '../encounters/fights.js';
import { frontierEncounter, frontierSites } from '../encounters/frontier.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { expansionHint } from '../player/interact.js';
import { progress } from '../player/progress.js';
import { activeQuests, nearThing, ready, stepOf, story } from '../quests/journey.js';
import { personById } from '../quests/people.js';
import { hallAt } from '../world/caves.js';
import { harbourGround } from '../world/harbours.js';
import { strongholdAt } from '../world/strongholds.js';
import { CITY, inCity } from '../world/city.js';
import { layerOf } from '../world/layers.js';
import { nearbyGrazer } from '../player/interact.js';
import { arena, enemies } from '../world/map.js';
import { regionAt, regionWeights, regions } from '../world/regions.js';
import { islandAt, windRings } from '../world/sky.js';
import { frontierHint, openFrontPanel } from './frontierPanel.js';
import { syncClassHud } from './lobby.js';
import { arenaHud, refreshShop } from './panels.js';
import { works } from '../world/works.js';

function updateDungeonHud() {
  const el = document.getElementById('dungeonHud'),
    inside = dungeonInside(player.x, player.y);
  el.style.display = inside ? 'block' : 'none';
  if (!inside) return;
  const r = dungeonRooms[dungeon.stage],
    e = enemies.find((e) => e.dungeonBoss && e.hp > 0);
  el.querySelector('b').textContent = dungeon.mode === 'complete' ? 'THE COVENANT RESTORED' : r.name.toUpperCase();
  el.querySelector('small').textContent = e
    ? r.title + ' · ' + Math.ceil(e.hp) + ' / ' + e.max + ' HP'
    : dungeon.mode === 'trash'
      ? 'Guardians remaining: ' + enemies.filter((e) => e.dungeonMob && e.hp > 0).length
      : dungeon.mode === 'complete'
        ? 'Return through the portal'
        : 'Approach the marked circle and press E';
  el.querySelector('.fill').style.width = e ? (100 * e.hp) / e.max + '%' : '0%';
  el.querySelector('em').textContent = dungeon.subtitleUntil > state.time ? dungeon.subtitle : '';
}
export let toastTimer = 0;
let near = null;
export function showToast(t) {
  const el = document.getElementById('toast');
  el.textContent = t;
  el.classList.add('show');
  toastTimer = 2.1;
}
// YOUR PURPOSE: the main story. First choosing a side, then its chapters one after the other.
const purposeTitle = document.getElementById('qtitle'),
  purposeText = document.getElementById('qdesc');
function mainGoal() {
  const realm=pocketAt(player.x, player.y), audience=courtSide(realm);
  if (audience&&!progress().war?.side) return ['A royal audience',
    'Follow the carpet north to '+(audience==='sun'?'Queen Edda Voss':'Princess Ysolde')+'. Ask about the war before you swear.'];
  if(realm==='hemon')return [blackwakeRoom(player)?.name || 'The Blood Court',fights().find(f=>f.id==='hemon').status()];
  if (realm==='archive') return ['The Hollow Archive',fights().find(f=>f.id==='archive').status()||'Find the two volumes'];
  if (wayhouses[realm]) return [wayhouses[realm].name, fights().find(f => f.id === 'refuges').status() || wayhouses[realm].legend];
  if(disputes[realm]){
    if(!progress().war?.side)return ['Neutral passage','Scout either front. Return at a landing and swear your oath in the palace to take command.'];
    const ds = disputeState[realm], side = progress().war.side;
    if (ds.escortUntil) return ['Guard the convoy', 'Keep someone on foot at the standard for ' + Math.max(0, Math.ceil(ds.escortUntil - state.time)) + 's.'];
    if (ds.owner === side && routeSeconds(realm, side) <= 120)
      return ['Protect a shipment', 'Rally at the ' + (realm === 'isle' ? 'Storm Bell' : 'Regulator') + ' and guard the post for 10s to supply the capital.'];
    if (routeSeconds(realm, side)) return [routes[realm].cargo + ' · ' + routeClock(realm, side),
      'Capital shops offer ' + marketDiscount(side) + '% off. Return at either landing or keep fighting.'];
    return realm==='isle'?['Fleet orders','Fire your battery north of the landing, then rally the marines at the Storm Bell.']:
     ['River orders','Use your sluice to drain a bridge. Call an escort from the exposed seal, then hold the Regulator.'];
  }
  const tracked = follow(pin);
  if (tracked) return [tracked.num + ' · ' + tracked.q.title, tracked.text];
  if (player.surfaceId) {
    const route = {
      causeway: ['Skybreak Isle', 'Cross east on foot. Follow the turquoise arrows up the ramp.'],
      ramp: ['The west ramp', 'Climb east to the western terrace. The deck joins the two summits.'],
      west: ['West terrace', 'Walk east over the arch or descend the grassy slope to the south.'],
      bridge: ['High crossing', 'Continue east. Use the south stairs to reach the lower road.'],
      east: ['East terrace', 'Descend south by the steps or take the steeper slope east. Red scree is impassable.'],
      stairs: ['The south stairs', 'At the foot, head west and follow the green path north under the bridge.'],
      steep: ['Steep trail', 'Climb west. The red scree beside this trail is too steep to cross.'],
      hill: ['Sunward hill', 'Climb north to the western terrace or head south to the shore.'],
    };
    return route[player.surfaceId] || (player.x<66970 && Math.abs(player.y-39400)<200
      ? ['Skybreak Isle', 'Walk east up the ramp. Return west across the causeway to Foxholt.']
      : ['Lower road', 'Walk beneath the central arch. Take the grassy hill or the stone stairs to climb.']);
  }
  const side = progress().war?.side;
  // The starting area first: the tasks of one's own homeland (Warden Hale's at Emberwatch for humans, quests/book/homelands.js
  // for the other races) lead to Hearthmere and the choice of a side.
  const home = campaignHome();
  const first = !side && campaignLead();
  if (first) {
    const step = stepOf(first),
      giver = personById(first.giver).name;
    if (step) return [first.title, step.text + (step.count > 1 ? ` · ${story().on[first.id].have || 0}/${step.count}` : '')];
    if (ready(first)) return [first.title, `Done. Go back to ${giver}.`];
    return [first.title, `Talk to ${giver} by the campfire at ${home === 'ember' ? 'Emberwatch' : districtName(home)}.`];
  }
  if (!side)
    return [
      'Choose a side',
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
function sayPurpose() {
  const [head, words] = mainGoal();
  const place=pocketAt(player.x,player.y);
  const localGoal = place === 'hemon' || place === 'archive' || wayhouses[place] || disputes[place];
  destinations(player.surfaceId || localGoal || (courtSide(place) && !progress().war?.side) ? null : campaignLead());
  if (purposeTitle.textContent !== head) purposeTitle.textContent = head;
  if (purposeText.textContent !== words) purposeText.textContent = words;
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
}));
// The brass rail shrinks on the simulation clock, so it pauses and expires with the combo.
const gauge = document.getElementById('classGauge');
let lastGauge = '';
function updateGauge() {
  const shadow = player.classId === 'shadowstalker';
  const visible = shadow || player.classId === 'warrior';
  if (gauge.hidden !== !visible) gauge.hidden = !visible;
  if (!visible) return;
  const limit = shadow ? 5 : 2;
  const left = (shadow ? player.edgeUntil : player.comboUntil) - state.time;
  const count = left > 0 ? (shadow ? player.edges : player.combo) || 0 : 0;
  const ambush = shadow && player.opener && player.stealthUntil > state.time;
  const full = count === limit;
  const action = ambush ? 'Nightblades ×2.5' : !full ? '' : shadow ? 'Death Mark' : '360° Smash';
  const skill = shadow && !ambush ? 4 : 0;
  const ready = !!action && skillUI[skill].state === 'ready';
  const hint = ready ? action + ' · ' + prettyKey(String(skill + 1)) : action;
  const stamp = [limit, count, hint, ready].join('/');
  if (lastGauge !== stamp) {
    lastGauge = stamp;
    const label = shadow ? 'Edges' : 'Combo';
    gauge.firstElementChild.textContent = label;
    gauge.lastElementChild.textContent = hint;
    gauge.classList.toggle('shadow', shadow);
    gauge.classList.toggle('charged', ready);
    gauge.setAttribute('aria-label', label + ' ' + count + ' / ' + limit + (hint ? ' · ' + hint : ''));
    gauge.querySelectorAll('i').forEach((gem, i) => gem.classList.toggle('lit', i < count));
  }
  gauge.style.setProperty('--remaining', count ? Math.min(1, left / (shadow ? 10 : 3)).toFixed(3) : '0');
}
export function updateSkillHud() {
  syncClassHud();
  refreshKeys(skillUI);
  const haste = 1 + statTotals().haste / 100;
  skills.forEach((sk, i) => {
    const u = skillUI[i],
      cd = state.skillCooldowns[i],
      slotState = releaseReady(i)
        ? 'ready'
        : cd > 0
          ? 'cooling'
          : player.energy < sk.cost * costFactor(i) * (mastered() ? 0.5 : 1)
            ? 'no-energy'
            : 'ready';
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
    const num = releaseReady(i)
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
    const shade =
      !releaseReady(i) && cd > 0 ? `scaleY(${Math.ceil(Math.min(1, cd / rawCooldown(i, haste)) * 20) / 20})` : 'scaleY(0)';
    if (shade !== u.lastShade) {
      u.shade.style.transform = shade;
      u.lastShade = shade;
    }
    const xp = releaseReady(i) ? 'Release' : Math.round(sk.cost * costFactor(i) * (mastered() ? 0.5 : 1) * 10) / 10 + ' Ember';
    if (xp !== u.lastXp) {
      u.xp.textContent = xp;
      u.lastXp = xp;
    }
    u.b.classList.toggle('active', i === state.selectedSkill);
  });
  updateGauge();
}
const ritualCount = document.getElementById('ritualCount'),
  horrorBar = document.getElementById('horrorbar'),
  horrorFill = document.getElementById('horrorfill'),
  horrorPhase = document.getElementById('horrorphase');
const bloodBar = document.getElementById('bloodbar'),
  bloodFill = document.getElementById('bloodfill'),
  bloodPhase = document.getElementById('bloodphase');
let nextHudAt = 0;
function updateExpansionHud() {
  const inZone = player.x > shadowBorder - 100 && player.x < whiteBorder && player.y < SOUTHLANDS;
  arenaHud.style.display = inZone || arena.state !== 'idle' ? 'block' : 'none';
  if (inZone || arena.state !== 'idle') {
    const resting = arena.state === 'rest', active = arena.state !== 'idle';
    const wave = arena.wave + Number(resting);
    document.getElementById('shadowStatus').textContent = active
      ? 'WAVE ' + wave + ' · ' + (arena.trialName || 'Black Death').toUpperCase()
      : 'THE SHADOW WASTES';
    document.getElementById('shadowInfo').textContent = !active
      ? 'Arena altar · Death Knight on wave 5 · Best ' + arena.best
      : resting
        ? 'Next wave in ' + Math.ceil(arena.wait) + 's · Leave to retreat'
        : enemies.filter((e) => e.arenaMob && e.hp > 0).length + ' left · ' +
          (wave % 5 ? 'Champion on wave ' + (wave + 5 - wave % 5) : 'Best cleared ' + arena.best);
  }
  const el = document.getElementById('walletHud');
  if (el) el.textContent = `◈ ${lootState.coins} gold`;
}
const walletEl = document.createElement('div');
// THE PALE EXILE — white ash beyond the Shadow Wastes.
// The shared boss bar: any fight with a bar() in encounters/fights.js.
const bossCard = document.getElementById('bossCard');
function updateBossCard() {
  let bar = null;
  for (const f of fights()) bar ||= f.bar?.();
  bossCard.style.display = bar ? 'block' : 'none';
  if (!bar) return;
  bossCard.classList.toggle('angry', !!bar.angry);
  bossCard.classList.toggle('spirit', !!bar.spirit);
  bossCard.querySelector('.kicker').textContent = bar.title;
  bossCard.querySelector('.status').textContent = bar.status;
  bossCard.querySelector('.fill').style.width = 100 * bar.share + '%';
  const parts = bar.parts || [],
    box = bossCard.querySelector('.parts');
  while (box.children.length > parts.length) box.lastChild.remove();
  while (box.children.length < parts.length) box.insertAdjacentHTML('beforeend', '<span><em></em><i><b></b></i></span>');
  parts.forEach((p, i) => {
    const el = box.children[i];
    el.classList.toggle('dead', p.share <= 0);
    el.querySelector('em').textContent = p.name;
    el.querySelector('b').style.width = 100 * p.share + '%';
    el.querySelector('b').style.background = p.color || '';
  });
}
const voidBar = document.getElementById('voidbar'),
  voidFill = document.getElementById('voidfill'),
  voidStatus = document.getElementById('voidstatus'),
  paleHud = document.getElementById('paleHud');
function updatePaleHud() {
  const v = voidEncounter;
  const show = player.x >= whiteBorder && player.x < sporeBorder && player.y < SOUTHLANDS;
  paleHud.style.display = show ? 'block' : 'none';
  if (!show) return;
  document.getElementById('paleInfo').textContent =
    v.state === 'dormant'
      ? 'Circle the black altar · ' + Math.min(100, Math.round((Math.abs(v.orbit) / 6.238) * 100)) + '%'
      : v.state === 'recovering'
        ? 'Evolution ' + (v.victories + 1) + ' · ' + Math.ceil(v.returnIn) + 's · ' + v.profile.hp.toLocaleString() + ' HP'
        : v.state === 'summoning'
          ? 'The circle is complete'
          : 'Escape the gravity wells · Dodge the rings';
}
// The whole HUD is derived from the state, ~10 times per second.
let hudNextAt = 0;
export function renderHud() {
  const now = performance.now();
  if (now < hudNextAt) return;
  hudNextAt = now + 100;
  refreshShop();
  renderRecap();
  warnOfDanger();
  renderPartyFrames();
  updateRibbon();
  updateStatusEffects();
  updateTracker();
  updateDungeonHud();
  document.getElementById('hud').style.visibility = blood.state === 'summoning' ? 'hidden' : '';
  sayPurpose();
  // Blood God Amathis.
  const be = blood.state === 'fighting' && blood.entity;
  bloodBar.style.display = be ? 'block' : 'none';
  if (be) {
    const e = blood.entity;
    bloodFill.style.width = (100 * e.hp) / e.max + '%';
    bloodPhase.textContent =
      ['', 'I · THE BLOOD COVENANT', 'II · THE FRACTURED GOD', 'III · THE ENDLESS REFLECTION', 'IV · ALL IS BLOOD'][blood.phase] +
      ` · ${Math.ceil(e.hp).toLocaleString()} / ${e.max.toLocaleString()} HP · ${enemies.filter((x) => x.kind === 'bloodMirror' && x.hp > 0).length} MIRRORS`;
  }
  // N'Zhaloth and the ritual counter.
  const he = ritual.state === 'fighting' && ritual.entity;
  horrorBar.style.display = he ? 'block' : 'none';
  if (he) {
    const e = ritual.entity;
    horrorFill.style.width = (e.hp / e.max) * 100 + '%';
    horrorPhase.textContent = ['', 'I · THE AWAKENING', 'II · THE THOUSAND EYES', 'III · THE END OF ALL THINGS'][e.phase];
  }
  ritualCount.parentElement.style.display =
    ritual.state === 'fighting' || ritual.state === 'summoning' || (ritual.awake && ritual.state === 'hunting')
      ? 'block'
      : 'none';
  ritualCount.textContent =
    ritual.state === 'summoning'
      ? 'The seal is broken…'
      : ritual.state === 'fighting'
        ? 'N’Zhaloth has emerged'
        : ritual.state === 'defeated'
          ? 'The God Beneath is banished'
          : state.time < state.ritualRetryAt
            ? 'The God Beneath will return'
            : `Dogmonkeys slain: ${ritual.kills} / 10`;
  updateBossCard();
  // NULL.
  const v = voidEncounter,
    ve = v.state === 'fighting' && v.entity;
  voidBar.style.display = ve ? 'block' : 'none';
  if (ve) {
    const e = v.entity;
    voidFill.style.width = (100 * e.hp) / e.max + '%';
    voidStatus.textContent =
      ['', 'I · THE FACELESS', 'II · EVENT HORIZON', 'III · REALITY ENDS'][v.phase] +
      ' · ' +
      Math.ceil(e.hp).toLocaleString() +
      ' / ' +
      e.max.toLocaleString() +
      ' HP · EVO ' +
      (v.victories + 1);
  }
  if (state.downed) {
    document.getElementById('hptext').textContent = `0 / ${player.max}`;
    document.getElementById('health').style.width = '0%';
    document.getElementById('hint').classList.remove('show');
  }
  if (!state.started || state.dead || state.won || state.talentsPaused) return;
  // Player stats, interaction hint.
  const animal = nearbyGrazer();
  near = animal ? 'Press ' + prettyKey('e') + ' to greet the ' + (animal.kind === 'rabbit' ? 'rabbit' : 'cow') : '';
  near = nearThing()
    ? 'E · TAKE IT'
    : lootHint() || dungeonHint() || (dungeonInside(player.x, player.y) ? '' : frontierHint() || expansionHint() || near);
  updateExpansionHud();
  updatePaleHud();
  updateFrontierHud();
  updateDungeonHud();
  document.getElementById('hint').textContent = (near || '').replace(/\b[EFTQMZ]\b/g, (key) => prettyKey(key.toLowerCase()));
  document.getElementById('hint').classList.toggle('show', !!near);
  document.getElementById('hptext').textContent = `${Math.ceil(player.hp)} / ${player.max}`;
  document.getElementById('health').style.width = (100 * player.hp) / player.max + '%';
  document.getElementById('enText').textContent = Math.floor(player.energy) + '%';
  const emberLabel = document.getElementById('emberLabel');
  emberLabel.textContent = player.emberRegenBuff > 0 ? `EMBER +20% · ${Math.ceil(player.emberRegenBuff)}s` : 'EMBER CHARGE';
  emberLabel.style.color = player.emberRegenBuff > 0 ? '#a5ffb9' : '';
  document.getElementById('energy').style.width = player.energy + '%';
  document.getElementById('levelText').textContent = player.level;
  document.getElementById('xpText').textContent = `${player.xp} / ${player.nextXp} XP`;
  document.getElementById('xpbar').style.width = (player.xp / player.nextXp) * 100 + '%';
}
// The tasks that are going on, below the main purpose.
const tracker = document.createElement('div');
let tracked = '';
function updateTracker() {
  const primary=tracking.id || (!player.surfaceId && campaignLead()?.id);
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
const ISLAND_NAMES = {
  sanctum: 'The Sanctum',
  meadow: 'Drifting meadow',
  ruin: 'Fallen colonnade',
  crystal: 'Crystal garden',
  storm: 'Storm island',
};
const formations = new Set(terraces.map(t=>t.name));
function localContour() {
  if (harbourGround(player.x,player.y) || inCity(player.x,player.y) || strongholdAt(player.x,player.y) || player.surfaceId) return '';
  const name = landName(player.x,player.y);
  return formations.has(name) ? name : '';
}
let lastZone = '', arrivalFade;
import { courtSide, courtName, stateAt } from '../world/states.js';
import { provinceAt } from '../world/provinces.js';
import { disputes, disputeState } from '../world/disputes.js';
import { marketDiscount, routeClock, routeSeconds, routes } from '../world/prosperity.js';
import { palaces } from '../world/palaces.js';
import { FACTIONS } from '../world/front.js';
function announceZone(title, detail = '', live = false) {
  const arrival = document.getElementById('frontArrival'),
    region = document.getElementById('frontRegion'),
    event = document.getElementById('frontEvent');
  if (region.textContent !== title) region.textContent = title;
  if (event.textContent !== detail) event.textContent = detail;
  // A wave timer, raid instruction or war order must outlast the arrival card.
  if (live && event.parentNode !== frontHud) frontHud.insertBefore(event, document.getElementById('frontFps'));
  else if (!live && event.parentNode !== arrival) region.after(event);

  // Border labels may include a neighbouring biome. Only the dominant zone changes the timer.
  const zone = title.split(' / ', 1)[0];
  if (lastZone === zone || document.getElementById('seaPassage')) return;
  lastZone = zone;
  arrivalFade?.cancel();
  arrival.hidden = false;
  arrivalFade = arrival.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 5000, duration: 600, easing: 'ease-out', fill: 'forwards' });
  arrivalFade.onfinish = ({ target }) => {
    if (target !== arrivalFade) return;
    arrival.hidden = true;
    target.cancel();
    arrivalFade = null;
  };
}
function updateFrontierHud() {
  const region = pocketAt(player.x, player.y);
  const court=courtSide(region);
  if(court){
    const d=o=>Math.hypot(o.x-player.x,o.y-player.y);
    const room=palaces[court].rooms.reduce((a,b)=>d(a)<d(b)?a:b);
    return announceZone(courtName[court].toUpperCase()+' · '+room.name.toUpperCase(), 'Audience to the north · Palace doors to the south');
  }
  if(region==='hemon')return announceZone('THE BLOOD COURT','Blackwake Hold');
  if(region==='archive')return announceZone('THE HOLLOW ARCHIVE','Mythic · The Last Witness');
  if(wayhouses[region])return announceZone(wayhouses[region].name.toUpperCase(),'M · View the chamber map');
  if(disputes[region])return announceZone(disputes[region].name.toUpperCase(),fights().find(f=>f.id==='disputes')?.status?.()||'Return at either landing',true);
  if (depth(player.x, player.y) < 1)
    return announceZone('SHADOW WASTES · 60+', 'Find three whispering stones and the buried throne');
  if (region === 'aerie') {
    const room = denAt(player.x, player.y);
    return announceZone(room?.name.toUpperCase() || 'THE DEEP VENTS', aerie.text, true);
  }
  if (region === 'tide' && wreck(player)) {
    const order = sea.crossing === 'clear' ? 'E at the compass to return' :
      sea.crossing === 'cross' ? 'Cross the gangplank east' : sea.deck === 2 ? 'Free Captain Roan' : 'Clear the deck';
    return announceZone('THE STRANDED MERCY', decks[sea.deck].name + ' · ' + order, true);
  }
  if (region === 'rift') return announceZone('THE SUNKEN CROWN', sea.text, true);
  if (region === 'tide') {
    const name = harbourGround(player.x, player.y) ? 'BELLHAVEN FORTRESS' : coast(player.x, player.y)?.name || 'Coast';
    const order =
      !progress().bosses.includes('signal') ? 'M · Light three beacons and open the Pearl Vault' :
      !progress().bosses.includes('pearlVault') ? 'Open the Pearl Vault in the Last Harbour' :
      !progress().bosses.includes('mercy') ? 'A skiff south of Bellhaven leads to the wreck' :
      'Vesperra · ' + progress().bosses.filter(k => String(k).startsWith('drift')).length + '/4 lost letters';
    return announceZone('VESPERRA · ' + name, order);
  }
  if (region === 'mine') {
    const order = {
      first: 'Approach the brass dial to the east',
      levers: 'Power the north and south dynamos · E',
      second: 'Cross the bridge to the east',
      cleared: 'Return through the central lift · E',
      battle: works.text,
    }[works.mode];
    return announceZone('CINDERCLOCK WORKS', order, true);
  }
  if (region === 'belfry') {
    const order = belfry.mode === 'cleared'
      ? 'Return through the last bell'
      : belfry.mode === 'ready'
        ? 'Head east · ' + bells[belfry.stage].name
        : 'Keep clear of the red rings';
    return announceZone('THE DROWNED BELFRY', order, true);
  }
  if (region === 'warren') {
    const order = warren.mode === 'cleared'
      ? 'Climb out from the last hall'
      : warren.mode === 'ready'
        ? 'Head east · ' + halls[warren.stage].name
        : 'Read the warnings on the ground';
    return announceZone('THE LANTERN WARREN', order, true);
  }
  if (dungeonInside(player.x, player.y)) return announceZone('THE VERDANT COVENANT', 'Dungeon · Scales with you');
  if (region === 'maw') {
    const order = fights().map((f) => f.status?.()).find(Boolean);
    return announceZone('THE CLEANSING MAW', order || 'Raid · Scales with you', !!order);
  }
  const hint = document.getElementById('flyHint');
  if (progress().skyborne || freeFlight) {
    const help = ' · Hold ' + flightKey(' ') + ' to fly · Hold ' + flightKey('6') + ' to ascend';
    if (hint.textContent !== help) hint.textContent = help;
  }
  hint.hidden = !progress().skyborne && !freeFlight;
  const layer = layerOf(player.y);
  if (layer === 'sky') {
    const place = islandAt(player.x, player.y);
    return announceZone('THE SKYREACH',
      `${ISLAND_NAMES[place?.kind] || 'Open sky'} · ${(progress().rings || []).length}/${windRings.length} wind rings`);
  }
  if (layer !== 'ground') return announceZone('THE UNDERROADS', hallAt(player.x, player.y)?.name || 'Between the halls');
  const settlement=provinceAt(player.x,player.y);
  if(settlement)return announceZone(settlement.name.toUpperCase(), FACTIONS[settlement.side].name+' · '+settlement.service.name);
  const r = regionAt(player.x, player.y),
    f = frontierEncounter;
  const weights = regionWeights(player.x, player.y),
    order = weights.map((w, i) => ({ w, i })).sort((a, b) => b.w - a.w);
  const title =
    (harbourGround(player.x,player.y) ? 'SALTWIND CITY' : '') ||
    strongholdAt(player.x,player.y)?.name.toUpperCase() ||
    districtAt(player.x, player.y)?.name.toUpperCase() ||
    (inCity(player.x, player.y)
      ? CITY.name + ' · SAFE'
      : order[1].w > 0.22
        ? regions[order[0].i].name.toUpperCase() + ' / ' + regions[order[1].i].name.toUpperCase()
        : r.name.toUpperCase());
  const live = f.active
    ? `${frontierSites.find((s) => s.id === f.site)?.title} · Wave ${f.wave}/3`
    : fights().map((f) => f.status?.()).find(Boolean);
  const realm=FACTIONS[stateAt(player.x,player.y)];
  announceZone(title, live || [realm?.name,localContour()].filter(Boolean).join(' · '), !!live);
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
        const bearing = Math.atan2(a.y - player.y, a.x - player.x);
        const direction = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round((bearing * 4) / Math.PI) + 8) % 8];
        const status = s.sim.downed
          ? s.sim.reviveProgress
            ? 'Reviving ' + Math.floor((100 * s.sim.reviveProgress) / REVIVE_TIME) + '%'
            : 'Down · ' + Math.max(0, Math.ceil(DOWNED_DURATION - s.sim.downedAge)) + 's'
          : s.sim.dead
            ? 'Fallen'
            : Math.ceil(a.hp) + ' / ' + a.max + ' · Lv ' + a.level;
        return `<div class="partyMember" style="margin-top:6px"><div style="display:flex;justify-content:space-between"><b style="color:${s.color}">${s.name.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</b><span>${status}</span></div><div class="bar" style="margin:3px 0 0;height:5px"><div class="fill" style="width:${hp * 100}%;background:${s.sim.downed ? '#a33' : s.color}"></div></div><small>${direction}  ${Math.round(spaceDistance(a, player) / 10)} m${s.sim.downed ? ' · Stand nearby to revive' : ''}</small></div>`;
      })
      .join('');
  if (partyEl.dataset.last !== html) {
    partyEl.innerHTML = html;
    partyEl.dataset.last = html;
  }
}
export function setToastTimer(v) {
  return (toastTimer = v);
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
  updateExpansionHud();
  frontHud.id = 'frontHud';
  frontHud.className = 'panel';
  frontHud.innerHTML =
    '<div id="frontArrival" hidden><b id="frontRegion"></b><small id="frontEvent"></small></div><nav><button data-tab="map">MAP</button><button data-tab="quests">QUESTS</button><button data-tab="forge">FORGE</button><button data-tab="guide">GUIDE</button><button data-tab="settings">OPTIONS</button></nav><small id="frontFps"></small>';
  const nav = frontHud.querySelector('nav');
  nav.id = 'systemMenu';
  nav.prepend(document.getElementById('soundToggle'));
  document.getElementById('bottom').append(nav);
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
