// Keyboard, mouse and touch input.
import { building, setupBuilding, toggleBuilding, buildDown, buildUp, buildKey, moveTool } from './construction.js';
import { selectCut } from './sealDesk.js';
import { pointer, trackPointer, leavePointer } from '../render/pointer.js';
import { bridges } from '../world/rivers.js';
import { setSupport } from '../world/elevation.js';
import { beforeAdventure } from './prologue.js';
import { focus, survey } from '../core/scout.js';
import { actionKey, relayPointer, trackShiftDash } from './bindings.js';
import { arrival } from '../save/campaign.js';
import { quickHeal } from './ribbon.js';
import { initAudio, toggleGameAudio } from '../audio/audio.js';
import { keysPoint } from '../core/input.js';
import { clearInput, queueAction } from '../core/actions.js';
import { world } from '../core/constants.js';
import { pickGround } from '../core/projection.js';
import { toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { terrainLab, NET } from '../core/session.js';
import { input, mouseWorld, player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { chooseOrigin } from '../player/origins.js';
import { present } from '../player/ready.js';
import { shipwright } from './shipwright.js';
import { cam, canvas, zoom } from '../render/canvas.js';
import { profile } from './lobby.js';
import { waitingForMenu, activePanel, renderBag, renderGear, togglePanel } from './panels.js';
import { clampY } from '../world/layers.js';
import { zoomBy } from '../save/settings.js';
import { openPauseMenu, showCard } from './pauseMenu.js';
import { newSlot } from '../save/archive.js';
import { startsElsewhere } from './campaigns.js';

export const start = () => {
  if (!profile) return;
  const opening = document.getElementById('overlay');
  if (NET.role === 'guest' && NET.myId == null) return; // not joined yet
  if (NET.role === 'guest' && !state.started) {
    initAudio();
    profile.waitingForHost = !profile.waitingForHost;
    startButton.textContent = profile.waitingForHost
      ? 'WAITING FOR HOST · CANCEL'
      : NET.returnHero
        ? 'CONTINUE ADVENTURE'
        : 'ENTER EMBERWATCH';
    return;
  }
  // A network guest may already be "started" by the host; the title screen still has to close.
  if (state.started && opening.style.display === 'none') return;
  if (!state.started && startsElsewhere()) return;
  if (!state.started && !terrainLab && !player.originLocked && beforeAdventure(enterWorld)) return;
  enterWorld();
};
function enterWorld() {
  if (!player.originLocked) {
    if (NET.role === 'guest')
      queueAction({
        type: 'character',
        hero: NET.returnHero,
        classId: profile.classId,
        raceId: profile.raceId,
        bodyId: profile.bodyId,
        styleCode: profile.styleCode,
      });
    else {
      newSlot();
      chooseOrigin(profile.classId, profile.raceId, true, profile.bodyId, profile.styleCode);
    }
  }
  const workshopStart = terrainLab && !state.started && NET.role === 'solo';
  if (workshopStart) {
    player.x = bridges[1].x;
    player.y = bridges[1].y;
    setSupport(player);
    state.moveTarget = null;
  }
  if (!workshopStart) setSupport(player, player.surfaceId);
  state.started = true;
  initAudio();
  showCard(false);
  if (NET.returnHero) toast('REJOINING WITH YOUR SAVED HERO');
  else if (workshopStart) toast('F6 TARGETS  ·  F7 TOUR  ·  F8 SURVEY  ·  F9 DUEL  ·  F10 WINGS');
  else if (arrival) toast('WELCOME BACK  ·  ' + arrival.toUpperCase());
}
const startButton = document.getElementById('start');
// Queue the press once, even if it ends between ticks. From then on the simulation
// checks recovery, independent of keyboard repeat and the platform's pointer event rate.
const mouseKeys = new Map();
function primaryMode() {
  const buttons = input.primaryButtons;
  input.holdAttack = !!buttons?.size;
  input.forwardAttack = input.holdAttack;
  if (!input.holdAttack) return;
  for (const mode of buttons.values()) {
    if (mode === 'canvas' || (mode === 'key' && pointer.inside)) input.forwardAttack = false;
  }
}
function pressPrimary(id, mode) {
  if (!present() || activePanel || building()) return;
  const buttons = (input.primaryButtons ??= new Map());
  if (buttons.has(id)) return;
  buttons.set(id, mode);
  primaryMode();
  if (buttons.size > 1) return;
  if (input.forwardAttack) {
    // The first attack can arrive before the first step on the same tick.
    const [x, y] = keysPoint(input.keys);
    queueAction({ type: 'attack', heading: x || y ? Math.atan2(y, x) : player.face });
  } else queueAction({ type: 'attack', aim: { x: mouseWorld.x, y: mouseWorld.y } });
}
function releaseButton(id) {
  if (input.primaryButtons?.delete(id)) primaryMode();
}
function updateAim(e) {
  trackPointer(e);
  if (input.primaryButtons?.size) primaryMode();
  aimAt(e.clientX, e.clientY);
}
function aimAt(clientX, clientY) {
  input.aimX = clientX / zoom;
  input.aimY = clientY / zoom;
  // Keep the pointer in view coordinates for zoom and camera motion. Actions consume ground coordinates.
  const target = pickGround(input.aimX + cam.x, input.aimY + cam.y, player);
  mouseWorld.x = target.x;
  mouseWorld.y = target.y;
  mouseWorld.known = true;
}
const dropInput = () => {
  leavePointer();
  mouseKeys.clear();
  clearInput();
  queueAction({ type: 'moveTo', x: null });
};

const walkToCursor = () =>
  queueAction({ type: 'moveTo', x: clamp(mouseWorld.x, player.r, world.w - player.r), y: clampY(mouseWorld.y, player.r) });
// Jump, and a dash when it is pressed twice.
let jumpAt = -Infinity,
  jumpTime = -Infinity;
function travel(k, stamp, physicalShift = false) {
  if (player.voyage) {
    jumpAt = -Infinity;
    queueAction({ type: 'helm', boost: k === 'shift' });
    return;
  }
  if (k === 'shift' || blood.state === 'summoning') {
    jumpAt = -Infinity;
    const action = { type: 'dash', allowSkip: k === ' ' };
    if (physicalShift) trackShiftDash(action);
    queueAction(action);
  } else if (stamp >= jumpAt && stamp - jumpAt <= 300 && state.time - jumpTime <= 0.32) {
    jumpAt = -Infinity;
    queueAction({ type: 'dash', allowSkip: false });
  } else {
    jumpAt = stamp;
    jumpTime = state.time;
    queueAction({ type: 'jump' });
  }
}
const send = (type) => () => queueAction({ type });
const cast = (slot) => () => queueAction({ type: 'cast', slot });
const travels = (e, k) => travel(k, e.timeStamp, !e.riftAction && e.key === 'Shift');
// What a key does in the world, once per press. Walking is read from input.keys by the simulation. The atlas, the journal and the
// other pages of the big panel have their keys in frontierPanel.js.
const PRESS = {
  7: toggleBuilding,
  1: cast(0),
  2: cast(1),
  3: () => (player.voyage && !player.voyage.swim ? shipwright() : cast(2)()),
  4: cast(3),
  5: cast(4),
  ' ': travels,
  shift: travels,
  e: send('interact'),
  enter: send('interact'),
  tab: send('focus'),
  u: send('ultimate'),
  v: send('signature'),
  x: send('weapon'),
  z: send('mount'),
  i: send('torch'),
  home: send('recallCourt'),
  r: () => quickHeal(),
  c: () => togglePanel('characterPanel'),
  b: () => togglePanel('bagPanel'),
  j: () => pressPrimary('j', 'key'),
  mouse0: () => pressPrimary('mouse0', 'key'),
  mouse2: walkToCursor,
  k: send('godMode'), // debug (player/cheats.js): no damage
  escape() {
    dropInput();
    openPauseMenu();
  },
};
// These also answer to the repeats of a key that is held down.
const HOLD = {
  l: () => queueAction({ type: 'debugStrike', x: mouseWorld.x, y: mouseWorld.y }), // debug: 8% of the target's health
  '=': () => zoomBy(1),
  '-': () => zoomBy(-1),
};
// Keys that would scroll the page or leave it.
const SCROLLS = [' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'home', '1', '2', '3', '4', '5'];
const byId = (id) => document.getElementById(id);
// The title, the character creation and the pause menu: Enter goes on, Escape goes back.
function titleKey(e, k) {
  if (e.target.tagName === 'BUTTON' && k !== 'escape') return;
  if (e.repeat || !['enter', ' ', 'escape'].includes(k)) return;
  e.preventDefault();
  const resume = byId('resume'),
    accept = byId('acceptOrigin'),
    back = byId('backOrigin');
  if (resume) resume.click();
  else if (k === 'escape') {
    if (back && !back.hidden) back.click();
  } else if (accept && !accept.hidden) accept.click();
  else if (!startButton.hidden && !startButton.disabled) startButton.click();
}
// A shop or the talents are open (or about to be): true when the key goes no further.
function windowKey(e, k) {
  if (state.shopOpen) {
    if ((k === 'escape' || k === 'e') && !e.repeat) queueAction({ type: 'closeShop' });
    return true;
  }
  if (k === 't') {
    if (!e.repeat) queueAction({ type: waitingForMenu() ? 'closeTalents' : 'openTalents' });
    return true;
  }
  if (!waitingForMenu()) return false;
  if (k === 'escape') {
    e.preventDefault();
    queueAction({ type: 'closeTalents' });
  }
  return true;
}
// Three more modules hear the keys before this one, all in the capture phase: bindings.js (a key being bound, a held modifier),
// frontierPanel.js (its pages, the bag and the hero while they are open) and dialogue.js (a conversation).
function keyDown(e) {
  if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'SELECT') return;
  const overlay = byId('overlay'),
    titled = overlay.style.display !== 'none';
  if (overlay.classList.contains('watchingPrologue')) return;
  // A host can already be playing while a guest is creating their hero. Keep native Tab and buttons working.
  const forButtons = e.key === 'Tab' || (e.target.tagName === 'BUTTON' && e.key !== 'Escape');
  if (titled && !overlay.classList.contains('paused') && forButtons) return;
  const k = actionKey(e);
  if (state.started && k === ' ' && focus()) {
    e.preventDefault();
    jumpAt = -Infinity;
    survey.focus = null;
    return;
  }
  if (k === 'unbound') return;
  if (state.started && ['tab', ' ', 'arrowup', 'arrowdown', 'arrowright', 'arrowleft', 'enter'].includes(e.key.toLowerCase()))
    e.preventDefault();
  if (state.started && (e.ctrlKey || e.altKey || e.metaKey || e.key.startsWith('F'))) e.preventDefault();
  if (titled) return titleKey(e, k);
  if (k === 'n' && !e.repeat) return toggleGameAudio();
  if (state.dead || activePanel || windowKey(e, k)) return;
  if (!state.started && (k === 'enter' || k === ' ')) {
    e.preventDefault();
    return start();
  }
  if (buildKey(e, k)) return;
  if (k === 'j' && (e.repeat || building())) return;
  if (SCROLLS.includes(k)) e.preventDefault();
  if (!e.repeat && pointer.inside) aimAt(pointer.x, pointer.y);
  // A climb clears the held key at the lip. OS repeats must not walk the hero straight back into the opening.
  if (e.repeat && (k === 'w' || k === 'arrowup') && !input.keys[k]) return;
  input.keys[k] = true;
  if (HOLD[k]) HOLD[k]();
  else if (!e.repeat) PRESS[k]?.(e, k);
}

// Runs once at startup, called by main.js.
export function setupControls() {
  setupBuilding();
  startButton.addEventListener('click', start);
  addEventListener('keydown', keyDown);
  addEventListener('keyup', (e) => {
    const k = actionKey(e);
    input.keys[k] = false;
    if (k === 'j' || k === 'mouse0') releaseButton(k);
    if (k === 'mouse0') buildUp();
  });
  document.querySelectorAll('.skill-slot').forEach((b) => {
    b.addEventListener('click', () => {
      queueAction({ type: 'cast', slot: Number(b.dataset.skill) });
      b.blur();
    });
  });
  document.getElementById('closeTalents').addEventListener('click', () => queueAction({ type: 'closeTalents' }));
  document.getElementById('closeCharacter').addEventListener('click', () => togglePanel('characterPanel'));
  document.getElementById('closeBag').addEventListener('click', () => togglePanel('bagPanel'));
  document.getElementById('characterPanel').addEventListener('click', (e) => {
    if (e.target.id === 'characterPanel') togglePanel('characterPanel');
  });
  document.getElementById('bagPanel').addEventListener('click', (e) => {
    if (e.target.id === 'bagPanel') togglePanel('bagPanel');
  });
  renderGear();
  renderBag();
  document.getElementById('talents').addEventListener('contextmenu', (e) => {
    const node = e.target.closest('[data-learn]');
    if (!node) return;
    e.preventDefault();
    if (node.classList.contains('lit')) queueAction({ type: 'refundTalent', id: node.dataset.learn });
  });
  document.getElementById('talents').addEventListener('click', (e) => {
    if (e.target.id === 'talents') queueAction({ type: 'closeTalents' });
    if (e.target.closest('#resetTalents')) {
      queueAction({ type: 'resetTalents' });
      return;
    }
    const cut = e.target.closest('[data-carve], [data-socket-seal]');
    if (cut) return selectCut(cut);
    const b = e.target.closest('[data-learn]');
    if (b) queueAction({ type: 'talent', id: b.dataset.learn });
  });
  document.querySelectorAll('[data-key]').forEach((b) => {
    let k = b.dataset.key;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (k === 'j') return pressPrimary(e.pointerId, 'pad');
      input.keys[k] = true;
      if (k === ' ' || k === 'shift') travel(k, e.timeStamp);
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(ev, (e) => {
        if (k === 'j') releaseButton(e.pointerId);
        else input.keys[k] = false;
      });
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!state.started || state.talentsPaused || e.ctrlKey || state.dead) return;
      e.preventDefault();
      updateAim(e);
      zoomBy(-Math.sign(e.deltaY));
    },
    { passive: false },
  );
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => {
    moveTool(e);
    updateAim(e);
  });
  const releasePointer = (e) => {
    buildUp(e);
    releaseButton(e.pointerId);
    const k = mouseKeys.get(e.pointerId);
    if (k) relayPointer(k, false);
    mouseKeys.delete(e.pointerId);
  };
  addEventListener('pointerup', releasePointer);
  addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('lostpointercapture', releasePointer);
  canvas.addEventListener('pointerleave', (e) => {
    releasePointer(e);
    leavePointer();
    if (input.primaryButtons?.size) primaryMode();
  });
  addEventListener('blur', dropInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dropInput();
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!present()) return;
    updateAim(e);
    e.preventDefault();
    const key = actionKey(e);
    if (buildDown(key, e)) return;
    if (key === 'mouse2') walkToCursor();
    else if (key === 'mouse0' || key === 'j') {
      // Keep an attack drag on the game even over HUD buttons. Up/cancel releases capture.
      if (e.isTrusted && e.pointerType !== 'touch') canvas.setPointerCapture(e.pointerId);
      pressPrimary(e.pointerId, 'canvas');
    } else if (key !== 'unbound') {
      mouseKeys.set(e.pointerId, key);
      relayPointer(key, true);
    }
  });
}
