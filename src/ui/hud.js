// The HUD, derived from state about 10 times a second.
import { pocketAt, shadowBorder, sporeBorder, whiteBorder } from '../core/constants.js';
import { freeFlight } from '../core/session.js';
import { localSlot, lootState, player, skills, slots, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { dungeon, dungeonHint, dungeonInside, dungeonRooms } from '../encounters/dungeon.js';
import { fights } from '../encounters/fights.js';
import { frontierEncounter, frontierSites } from '../encounters/frontier.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { expansionHint } from '../player/interact.js';
import { count, progress } from '../player/progress.js';
import { activeQuests, stepOf, story } from '../quests/journey.js';
import { personById } from '../quests/people.js';
import { hallAt } from '../world/caves.js';
import { CITY, inCity } from '../world/city.js';
import { layerOf } from '../world/layers.js';
import { arena, boss, cows, enemies, shards, shrine } from '../world/map.js';
import { regionAt, regionWeights, regions } from '../world/regions.js';
import { islandAt, windRings } from '../world/sky.js';
import { frontierHint, openFrontPanel } from './frontierPanel.js';
import { syncClassHud } from './lobby.js';
import { arenaHud } from './panels.js';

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
function sayQuest() {
  let n = count();
  if (n < 3) {
    document.getElementById('qtitle').textContent = `Find the Ember Shards · ${n}/3`;
    document.getElementById('qdesc').textContent = 'Search the glowing ruins. The shards are guarded by creatures of the Hollow.';
  } else if (!boss.alive && !boss.hp) {
    document.getElementById('qtitle').textContent = 'The Hollow is safe';
    document.getElementById('qdesc').textContent = 'The rift has been sealed. The Ember remembers.';
  } else {
    document.getElementById('qtitle').textContent = 'Defeat the Rift Warden';
    document.getElementById('qdesc').textContent = 'The shrine has opened the rift. Destroy its guardian.';
  }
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
export function updateSkillHud() {
  syncClassHud();
  skills.forEach((sk, i) => {
    const u = skillUI[i],
      cd = state.skillCooldowns[i],
      slotState = cd > 0 ? 'cooling' : player.energy < sk.cost ? 'no-energy' : 'ready';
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
    const num = cd > 0 ? (Math.ceil(cd * 10) / 10).toFixed(1) : slotState === 'no-energy' ? 'LOW' : '';
    if (num !== u.lastNumber) {
      u.number.textContent = num;
      u.lastNumber = num;
    }
    const shade = cd > 0 ? `scaleY(${Math.ceil((cd / sk.cd) * 20) / 20})` : 'scaleY(0)';
    if (shade !== u.lastShade) {
      u.shade.style.transform = shade;
      u.lastShade = shade;
    }
    const xp = `Lv ${sk.level} · ${sk.xp}/${sk.next}`;
    if (xp !== u.lastXp) {
      u.xp.textContent = xp;
      u.lastXp = xp;
    }
    u.b.classList.toggle('active', i === state.selectedSkill);
  });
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
  const inZone = player.x > shadowBorder - 100 && player.x < whiteBorder;
  arenaHud.style.display = inZone || arena.state !== 'idle' ? 'block' : 'none';
  if (inZone || arena.state !== 'idle') {
    document.getElementById('shadowStatus').textContent =
      arena.state === 'idle'
        ? 'THE SHADOW WASTES'
        : `WAVE ${arena.wave || 1} · ${arena.state === 'rest' ? 'PREPARE' : 'SURVIVE'}`;
    document.getElementById('shadowInfo').textContent =
      arena.state === 'idle'
        ? `Find the altar · Best cleared: ${arena.best}`
        : arena.state === 'rest'
          ? `Next wave in ${Math.ceil(arena.wait)}s · Leave the ring to retreat`
          : `${enemies.filter((e) => e.arenaMob && e.hp > 0).length} enemies left · Best: ${arena.best}`;
  }
  const el = document.getElementById('walletHud');
  if (el) el.textContent = `◈ ${lootState.coins} coins · ${lootState.materials} materials`;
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
  const show = player.x >= whiteBorder && player.x < sporeBorder;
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
  renderPartyFrames();
  updateTracker();
  updateDungeonHud();
  document.getElementById('hud').style.visibility = blood.state === 'summoning' ? 'hidden' : '';
  if (count() > 0 || boss.alive || boss.hp === 0) sayQuest(); // keep the intro text until the quest progresses
  const bossbar = document.getElementById('bossbar');
  bossbar.style.display = boss.alive ? 'block' : 'none';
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
  // Player stats, interaction hint, Rift Warden bar (moved from the end of update()).
  let nearestShard = shards.find((s) => !s.got && Math.hypot(player.x - s.x, player.y - s.y) < 68);
  const nearbyCow = cows.find((c) => c.hp > 0 && Math.hypot(player.x - c.x, player.y - c.y) < 82);
  near = nearestShard
    ? 'Press E to claim the Ember Shard'
    : nearbyCow
      ? 'Press E to greet the cow'
      : Math.hypot(player.x - shrine.x, player.y - shrine.y) < 78
        ? 'Press E at the shrine'
        : '';
  near = dungeonHint() || (dungeonInside(player.x, player.y) ? '' : frontierHint() || expansionHint() || near);
  updateExpansionHud();
  updatePaleHud();
  updateFrontierHud();
  updateDungeonHud();
  document.getElementById('hint').textContent = near;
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
  if (boss.alive) {
    document.getElementById('bossfill').style.width = (boss.hp / boss.max) * 100 + '%';
    document.getElementById('bosstext').textContent = Math.ceil((boss.hp / boss.max) * 100) + '%';
  }
}
// The tasks that are going on, below the main purpose.
const tracker = document.createElement('div');
let tracked = '';
function updateTracker() {
  const list = activeQuests().slice(0, 4),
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
function updateFrontierHud() {
  if (dungeonInside(player.x, player.y)) {
    document.getElementById('frontRegion').textContent = 'THE VERDANT COVENANT';
    document.getElementById('frontEvent').textContent = 'Instanced dungeon · 25–30';
    return;
  }
  if (pocketAt(player.x, player.y) === 'maw') {
    document.getElementById('frontRegion').textContent = 'THE CLEANSING MAW';
    document.getElementById('frontEvent').textContent =
      fights()
        .map((f) => f.status?.())
        .find(Boolean) || 'Raid · level 40 to 75';
    return;
  }
  document.getElementById('flyHint').hidden = !progress().skyborne && !freeFlight;
  const layer = layerOf(player.y);
  if (layer !== 'ground') {
    const sky = layer === 'sky',
      place = sky ? islandAt(player.x, player.y) : hallAt(player.x, player.y);
    document.getElementById('frontRegion').textContent = sky ? 'THE SKYREACH' : 'THE UNDERROADS';
    document.getElementById('frontEvent').textContent = sky
      ? `${ISLAND_NAMES[place?.kind] || 'Open sky'} · ${(progress().rings || []).length}/${windRings.length} wind rings`
      : place?.name || 'Between the halls';
    return;
  }
  const r = regionAt(player.x, player.y),
    f = frontierEncounter;
  const weights = regionWeights(player.x, player.y),
    order = weights.map((w, i) => ({ w, i })).sort((a, b) => b.w - a.w);
  document.getElementById('frontRegion').textContent = inCity(player.x, player.y)
    ? CITY.name + ' · SAFE'
    : order[1].w > 0.22
      ? regions[order[0].i].name.toUpperCase() + ' / ' + regions[order[1].i].name.toUpperCase()
      : r.name.toUpperCase();
  document.getElementById('frontEvent').textContent = f.active
    ? `${frontierSites.find((s) => s.id === f.site)?.title} · Wave ${f.wave}/3`
    : f.starfall
      ? `Starfall · ${Math.ceil(f.starfall.left)}s · ${f.starfall.fragments.filter((f) => f.got).length}/3`
      : fights()
          .map((f) => f.status?.())
          .find(Boolean) || '';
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
  partyEl.innerHTML =
    '<div class="kicker">PARTY</div>' +
    others
      .map((s) => {
        const a = s.avatar,
          hp = s.sim.dead ? 0 : Math.max(0, a.hp / a.max);
        return `<div style="margin-top:6px"><div style="display:flex;justify-content:space-between"><b style="color:${s.color}">${s.name}</b><span>${s.sim.downed ? 'DOWN' : s.sim.dead ? '—' : Math.ceil(a.hp) + ' / ' + a.max} · Lv ${a.level}</span></div><div class="bar" style="margin:3px 0 0;height:5px"><div class="fill" style="width:${hp * 100}%;background:${s.sim.downed ? '#a33' : s.color}"></div></div></div>`;
      })
      .join('');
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
  updateExpansionHud();
  frontHud.id = 'frontHud';
  frontHud.className = 'panel';
  frontHud.innerHTML =
    '<b id="frontRegion"></b><small id="frontEvent"></small><nav><button data-tab="map">MAP</button><button data-tab="quests">QUESTS</button><button data-tab="forge">FORGE</button><button data-tab="guide">GUIDE</button><button data-tab="settings">SETTINGS</button></nav><small id="frontFps"></small>';
  frontHud.append(tracker);
  document.getElementById('hud').append(frontHud);
  frontHud.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) openFrontPanel(b.dataset.tab);
  });
}
