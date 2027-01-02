// Turns simulation events into toasts, sounds, particles and panel refreshes.
import { pin } from '../render/minimap.js';
import { records, showTarget } from './tracker.js';
import { bellDestination } from '../world/kestrelRoad.js';
import { confirmHit } from '../render/pointer.js';
import { workImpact } from '../render/homestead.js';
import { castOff } from '../render/voyage.js';
import { receiveCast } from '../render/performance.js';
import { hitSparks, showNumber, torchTrail } from '../render/contact.js';
import { clearGore } from '../render/gore.js';
import { playBloodScreech, playBloodVoiceNow, playNatureVoice, playSfx } from '../audio/audio.js';
import { playBossVoice, hushVoice, say } from '../audio/bossVoices.js';
import { clearInput } from '../core/actions.js';
import { eventVisibleTo, simEvents } from '../core/events.js';
import { project, supportAt } from '../core/projection.js';
import { NET } from '../core/session.js';
import { bloodArcFx, damageNumbers, localSlot, particles, player, slotById } from '../core/state.js';
import { compact } from '../net/sync.js';
import { setShakeValue, shake, spawnBurst } from '../render/effects.js';
import { closeDialogue, openDialogue, showSpeech } from './dialogue.js';
import { refreshDebug } from './debugMenu.js';
import { stationReply } from './townHall.js';
import { closeFrontPanel, frontTab, openTown, renderFrontPanel } from './frontierPanel.js';
import { fillBar, setHudNextAt, showToast, updateSkillHud } from './hud.js';
import { showCard } from './pauseMenu.js';
import {
  activePanel,
  hideTooltip,
  merchantPanel,
  renderBag,
  renderGear,
  renderShop,
  renderTalents,
  renderTalentStatus,
  setActivePanel,
} from './panels.js';

// ---- Client presentation layer --------------------------------------------------------------------------
// Applies simulation events, runs visual-only effects and renders the HUD from the state.
// Nothing here may change gameplay state.
export function flushEvents() {
  // Out of the queue before anything is shown: an event that fails must not come back, or go to the guests, every frame.
  const batch = simEvents.splice(0);
  if (NET.role === 'host') for (const e of batch) NET.outEvents.push(compact(e));
  applyEvents(batch);
}
// The windows that the events changed are drawn once, at the end: a chest with five things in it draws the bag once.
const stale = new Set();
export function applyEvents(list, resync = false) {
  for (const e of list) applyEvent(e);
  // Relinking can reset the host's shop and station without a matching one-shot close event.
  // Otherwise the merchant panel can stay over the game after the host has stopped accepting its buttons.
  if (resync) {
    const { shopOpen, talentsPaused } = localSlot.sim;
    if (!!shopOpen !== (merchantPanel.style.display === 'grid')) applyUiChange(shopOpen ? 'openShop' : 'closeShop');
    if (!talentsPaused && document.getElementById('talents').style.display === 'grid') applyUiChange('closeTalents');
    if (!talentsPaused && frontTab === 'town') closeFrontPanel(false);
  }
  for (const draw of stale) draw();
  stale.clear();
}
function applyEvent(e) {
  if (e.type === 'clearInput') {
    clearInput(slotById(e.pid) || localSlot);
    return;
  }
  if (!eventVisibleTo(e, localSlot)) return;
  switch (e.type) {
    case 'craft':
      workImpact(e);
      break;
    case 'passage':
      castOff();
      break;
    case 'toast':
      if (frontTab === 'town' && e.station != null) stationReply(e);
      else showToast(e.text);
      break;
    case 'sfx':
      if (e.name === 'bloodScreech') playBloodScreech();
      else {
        receiveCast(e);
        playSfx(e.name, e);
      }
      break;
    case 'voice':
      playBloodVoiceNow(e.i);
      break;
    case 'natureVoice':
      playNatureVoice(e.i);
      break;
    case 'dialogue':
      openDialogue(e);
      break;
    case 'speech':
      if (!e.cinematic) showSpeech(e);
      if (e.clip && !e.scored) playBossVoice(e.clip);
      break;
    case 'voiceStop':
      hushVoice('blood');
      break;
    case 'tinder':
      torchTrail(e);
      break;
    case 'burst': {
      // Anchor at emission so moving particles don't pop when they drift past a cliff.
      const z = supportAt(e.x, e.y, slotById(e.pid)?.avatar);
      const at = z ? project(e.x, e.y, z) : e;
      spawnBurst(at.x, at.y, e.color, e.n);
      break;
    }
    case 'damageNumber': {
      const n = e.n,
        z = n.z ?? supportAt(n.x, n.y, slotById(e.pid)?.avatar);
      if (n.weapon) {
        if (e.pid === localSlot.id && n.primary) confirmHit(n);
        playSfx('impact', { ...n, y: n.hitY, pid: e.pid });
        hitSparks(n, z);
      }
      // Every client owns its own offsets. The host has already packed the unmodified event.
      showNumber({ ...n, ...project(n.x, n.y, z) });
      break;
    }
    case 'bloodArc':
      bloodArcFx.push({ ...e.fx, jitter: Math.random() * 99 });
      break;
    case 'shake':
      setShakeValue(e.mode === 'atLeast' ? Math.max(shake, e.v) : e.v);
      break;
    case 'ui':
      if (e.what === 'town') openTown(e);
      else if (e.what === 'debugResult') refreshDebug(e.message);
      else applyUiChange(e.what);
      break;
    case 'deathCry':
      say('hero', e.body === 'female' ? 'voice/hero-death-female' : 'voice/hero-death-male', 0.79);
      break;
    case 'death':
      onDeath();
      break;
    case 'respawn':
      onRespawn();
      break;
  }
}
function applyUiChange(what) {
  if (what === 'bag') {
    if (activePanel === 'bagPanel') stale.add(renderBag); // it is drawn anew whenever it opens
  } else if (what === 'gear') stale.add(renderGear);
  else if (what === 'skills') updateSkillHud();
  else if (what === 'hideTooltip') hideTooltip();
  else if (what === 'openShop') {
    closeDialogue();
    playSfx('folio');
    renderShop();
    merchantPanel.style.display = 'grid';
  } else if (what === 'shop') renderShop();
  else if (what === 'closeShop') {
    playSfx('clasp');
    merchantPanel.style.display = 'none';
    hideTooltip();
  } else if (what === 'talentWait') renderTalentStatus();
  else if (what === 'talents' || what === 'openTalents') {
    renderTalents();
    if (what === 'openTalents') {
      playSfx('folio');
      document.getElementById('talentcard').scrollTop = 0;
      document.getElementById('talents').style.display = 'grid';
    }
  } else if (what === 'closeTalents') {
    playSfx('clasp');
    hideTooltip();
    document.getElementById('talents').style.display = 'none';
  } else if (what === 'rareFind' && (frontTab === 'hunts' || frontTab === 'quests')) renderFrontPanel();
  else if (what === 'bellRoute') {
    const task = records(true).find((r) => r.q.id === 'kestrel' && r.s);
    if (task) showTarget(task, pin);
    else {
      showTarget(null, pin);
      const target = bellDestination(player, localSlot.progress.ringer, false);
      pin.at = { x: target.x, y: target.y, name: 'Kestrel Bell', bell: true };
    }
  } else if (what === 'frontRefresh' && frontTab) renderFrontPanel();
  else if (what === 'frontClose') closeFrontPanel(false);
}
function onDeath() {
  closeDialogue();
  closeFrontPanel(false);
  setActivePanel(null);
  document.getElementById('hptext').textContent = `0 / ${player.max}`;
  fillBar(document.getElementById('health'), 0);
  document.getElementById('hint').classList.remove('show');
  document.getElementById('toast').classList.remove('show');
  document.getElementById('hud').style.visibility = '';
  for (const id of ['bagPanel', 'characterPanel', 'talents']) document.getElementById(id).style.display = 'none';
  hideTooltip();
}
function onRespawn() {
  clearGore();
  particles.length = 0;
  damageNumbers.length = 0;
  bloodArcFx.length = 0;
  setActivePanel(null);
  merchantPanel.style.display = 'none';
  showCard(false);
  setHudNextAt(0);
}
