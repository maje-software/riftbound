// Keyboard, mouse and touch input.
import { toggleTrial } from './modelTrial.js';
import {progress} from '../player/progress.js';
import {FLIGHT} from '../player/flight.js';
import {freeFlight} from '../core/session.js';
import { addRecapButton } from './recap.js';
import { pointer, trackPointer, leavePointer } from '../render/pointer.js';
import { bridges } from '../world/rivers.js';
import { setSupport } from '../world/elevation.js';
import { beforeAdventure } from './prologue.js';
import { focus, survey } from '../core/scout.js';
import { actionKey, relayPointer } from './bindings.js';
import { arrival, saveCampaign } from '../save/campaign.js';
import { quickHeal } from './ribbon.js';
import { initAudio, toggleGameAudio } from '../audio/audio.js';
import { clearInput, queueAction } from '../core/actions.js';
import { world } from '../core/constants.js';
import { pickGround } from '../core/projection.js';
import { toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { terrainLab, NET } from '../core/session.js';
import { input, mouseWorld, player, slots, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { chooseOrigin } from '../player/origins.js';
import { cam, canvas, zoom } from '../render/canvas.js';
import { openPausedOptions, frontSettings, persistFrontSettings } from './frontierPanel.js';
import { profile } from './lobby.js';
import { waitingForMenu, activePanel, renderBag, renderGear, togglePanel } from './panels.js';
import { clampY } from '../world/layers.js';
import { wakeLine } from '../world/homelands.js';

export const start = () => {
  if (!profile) return;
  const opening = document.getElementById('overlay');
  if (NET.role === 'guest' && NET.myId == null) return; // not joined yet
  // A network guest may already be "started" by the host; the title screen still has to close.
  if (state.started && opening.style.display === 'none') return;
  if (!state.started && !terrainLab && !player.originLocked && beforeAdventure(profile, enterWorld)) return;
  enterWorld();
};
function enterWorld() {
  const opening = document.getElementById('overlay');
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
    else chooseOrigin(profile.classId, profile.raceId, true, profile.bodyId, profile.styleCode);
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
  opening.style.display = 'none';
  opening.setAttribute('aria-hidden', 'true');
  toast(NET.returnHero ? 'REJOINING WITH YOUR SAVED HERO' : workshopStart ? 'F6 TARGETS  ·  F7 TOUR  ·  F8 SURVEY  ·  F9 DUEL  ·  F10 WINGS' : arrival ? 'WELCOME BACK  ·  ' + arrival.toUpperCase() : wakeLine(player.raceId));
}
const startButton = document.getElementById('start');
function updateAim(e) {
  trackPointer(e);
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
  clearInput();
  queueAction({ type: 'moveTo', x: null });
};

// Runs once at startup, called by main.js.
export function setupControls() {
  startButton.addEventListener('click', start);
  startButton.addEventListener('pointerup', (e) => {
    e.preventDefault();
    start();
  });
  document.getElementById('overlay').addEventListener('click', (e) => {
    if (e.target === startButton || startButton.contains(e.target)) start();
  });
  addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    const overlay = document.getElementById('overlay');
    if (overlay.classList.contains('watchingPrologue')) return;
    if (overlay.style.display !== 'none' && !overlay.classList.contains('paused') &&
        e.key === 'F8' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      if (!e.repeat) document.getElementById('trialModels')?.click();
      return;
    }
    // A host can already be playing while a guest is creating their hero. Keep native Tab and buttons working.
    if (
      overlay.style.display !== 'none' &&
      !overlay.classList.contains('paused') &&
      (e.key === 'Tab' || (e.target.tagName === 'BUTTON' && e.key !== 'Escape'))
    )
      return;
    let k = actionKey(e);
    if (state.started && k === ' ' && focus()) {
      e.preventDefault();
      survey.focus = null;
      return;
    }
    if (k === 'unbound') return;
    if (state.started && ['tab', ' ', 'arrowup', 'arrowdown', 'arrowright', 'arrowleft', 'enter'].includes(e.key.toLowerCase()))
      e.preventDefault();
    if (state.started && (e.ctrlKey || e.altKey || e.metaKey || e.key.startsWith('F'))) e.preventDefault();
    if (document.getElementById('overlay').style.display !== 'none') {
      if (e.target.tagName === 'BUTTON' && k !== 'escape') return;
      if (!e.repeat && (k === 'enter' || k === ' ' || k === 'escape')) {
        e.preventDefault();
        const resume = document.getElementById('resume');
        const accept = document.getElementById('acceptOrigin'),
          back = document.getElementById('backOrigin');
        if (resume) resume.click();
        else if (k === 'escape') {
          if (back && !back.hidden) back.click();
        } else if (accept && !accept.hidden) accept.click();
        else if (!startButton.hidden && !startButton.disabled) startButton.click();
      }
      return;
    }
    if (k === 'models' && state.started && NET.role === 'solo') {
      e.preventDefault();
      if (!e.repeat) toast(toggleTrial() ? '3D MODELS & SOUNDS' : 'CLASSIC MODELS & SOUNDS');
      return;
    }
    if (k === 'n' && !e.repeat) {
      toggleGameAudio();
      return;
    }
    if (state.dead || state.won || activePanel) return;
    if (state.shopOpen) {
      if (k === 'escape' || k === 'e') {
        if (!e.repeat) queueAction({ type: 'closeShop' });
      }
      return;
    }
    if (k === 't') {
      if (!e.repeat) queueAction({ type: waitingForMenu() ? 'closeTalents' : 'openTalents' });
      return;
    }
    if (waitingForMenu()) {
      if (k === 'escape') {
        e.preventDefault();
        queueAction({ type: 'closeTalents' });
      }
      return;
    }
    if (!state.started && (k === 'enter' || k === ' ')) {
      e.preventDefault();
      start();
      return;
    }
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (k === '=' || k === '-') {
      frontSettings.cameraZoom = clamp(Math.round((frontSettings.cameraZoom + (k === '=' ? 0.08 : -0.08)) * 100) / 100, 0.8, 1.7);
      persistFrontSettings();
      return;
    }
    if (!e.repeat && pointer.inside) aimAt(pointer.x, pointer.y);
    input.keys[k] = true;
    if (k === ' ' || k === 'shift') {
      if (!e.repeat && (k !== ' ' || blood.state === 'summoning' || !(freeFlight || progress().skyborne)))
        queueAction({ type: 'dash', allowSkip: k === ' ' });
    }
    if (k >= '1' && k <= '5') {
      e.preventDefault();
      if (!e.repeat) queueAction({ type: 'cast', slot: Number(k) - 1 });
      return;
    }
    if (k === 'j') queueAction({ type: 'attack' });
    if (k === 'i' && !e.repeat) queueAction({ type: 'torch' });
    // Debug keys (player/cheats.js): L takes 8% of the target's health, K makes you immune to damage.
    if (k === 'l') queueAction({ type: 'debugStrike', x: mouseWorld.x, y: mouseWorld.y });
    if (k === 'k' && !e.repeat) queueAction({ type: 'godMode' });
    if ((k === 'e' || k === 'enter') && !e.repeat) queueAction({ type: 'interact' });
    if (k === 'mouse0') input.holdAttack = true;
    if (k === 'mouse2' && !e.repeat)
      queueAction({ type: 'moveTo', x: clamp(mouseWorld.x, player.r, world.w - player.r), y: clampY(mouseWorld.y, player.r) });
    if (!e.repeat && k === 'tab') queueAction({ type: 'focus' });
    if (!e.repeat && k === 'u') queueAction({ type: 'ultimate' });
    if (!e.repeat && k === 'v') queueAction({ type: 'signature' });
    if (!e.repeat && k === 'x') queueAction({ type: 'weapon' });
    if (!e.repeat && k === 'r') quickHeal();
    if (!e.repeat && k === 'z') queueAction({ type: 'mount' });
    if (!e.repeat && k === 'c') {
      togglePanel('characterPanel');
    }
    if (!e.repeat && k === 'b') {
      togglePanel('bagPanel');
    }
    if (k === 'escape' && state.started && !e.repeat) {
      document.getElementById('overlay').classList.add('paused');
      leavePointer();
      clearInput();
      queueAction({ type: 'moveTo', x: null });
      if (NET.role === 'solo' && slots.length === 1) state.started = false;
      document.getElementById('overlay').removeAttribute('aria-hidden');
      document.getElementById('overlay').style.display = 'grid';
      document.getElementById('card').innerHTML =
        `<div class="eyebrow">${state.started ? 'IN GAME' : 'PAUSED'}</div><h1>RIFT<span>BOUND</span></h1><p>${globalThis.__eastTest ? 'Eastern playtest · Reload to start over' : state.started ? 'Your party is still in the world.' : 'Autosave every 15 seconds · Export in Options'}</p><button id="resume">RESUME ADVENTURE</button><button id="pauseOptions">OPTIONS</button>${!globalThis.__eastTest && NET.role !== 'guest' ? '<button id="quickSave">SAVE CAMPAIGN</button>' : ''}` +
        (NET.role !== 'solo'
          ? '<div style="margin-top:12px"><button id="leaveGame" class="secondary" type="button">LEAVE GAME</button></div>'
          : '');
      document.getElementById('pauseOptions').onclick = openPausedOptions;
      addRecapButton();
      const save = document.getElementById('quickSave');
      if (save)
        save.onclick = () => {
          save.textContent = saveCampaign() ? 'Campaign saved' : 'Could not save';
          save.blur();
        };
      const lv = document.getElementById('leaveGame');
      if (lv)
        lv.onclick = () => {
          location.href = location.pathname;
        };
      document.getElementById('resume').onclick = () => {
        state.started = true;
        document.getElementById('overlay').classList.remove('paused');
        initAudio();
        document.getElementById('overlay').setAttribute('aria-hidden', 'true');
        document.getElementById('overlay').style.display = 'none';
      };
    }
  });
  addEventListener('keyup', (e) => {
    const k = actionKey(e);
    if(k===' ' && input.keys[k] && !player.alt && !player.fallT && (player.holdFly||0)<FLIGHT.holdFor &&
      (freeFlight || progress().skyborne) && state.started && blood.state!=='summoning')queueAction({type:'dash'});
    input.keys[k] = false;
    if (k === 'mouse0') input.holdAttack = false;
  });
  const mouseKeys = new Map();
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
  document.getElementById('talents').addEventListener('click', (e) => {
    if (e.target.id === 'talents') queueAction({ type: 'closeTalents' });
    if (e.target.closest('#resetTalents')) {
      queueAction({ type: 'resetTalents' });
      return;
    }
    const b = e.target.closest('[data-learn]');
    if (b) queueAction({ type: 'talent', id: b.dataset.learn });
  });
  document.querySelectorAll('[data-key]').forEach((b) => {
    let k = b.dataset.key;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.keys[k] = true;
      if (k === 'j') queueAction({ type: 'attack' });
      if (k === ' ') queueAction({ type: 'dash' });
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => (input.keys[k] = false)));
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!state.started || state.talentsPaused || e.ctrlKey || state.dead) return;
      e.preventDefault();
      updateAim(e);
      frontSettings.cameraZoom = clamp(Math.round((frontSettings.cameraZoom - 0.08 * Math.sign(e.deltaY)) * 100) / 100, 0.8, 1.7);
      persistFrontSettings();
    },
    { passive: false },
  );
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => {
    updateAim(e);
  });
  addEventListener('pointerup', (e) => {
    const k = mouseKeys.get(e.button);
    if (k === 'mouse0') input.holdAttack = false;
    else if (k) relayPointer(k, false);
    mouseKeys.delete(e.button);
  });
  const exitCanvas = () => {
    leavePointer();
    input.holdAttack = false;
  };
  addEventListener('pointercancel', exitCanvas);
  canvas.addEventListener('pointerleave', exitCanvas);
  addEventListener('blur', dropInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dropInput();
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.started || state.talentsPaused || state.dead || state.won || blood.state === 'summoning') return;
    updateAim(e);
    const sx = mouseWorld.x,
      sy = mouseWorld.y;
    e.preventDefault();
    const key = actionKey(e);
    mouseKeys.set(e.button, key);
    if (key === 'mouse2') {
      queueAction({ type: 'moveTo', x: clamp(sx, player.r, world.w - player.r), y: clampY(sy, player.r) });
    } else if (key === 'mouse0') {
      input.holdAttack = true;
      queueAction({ type: 'attack', aim: { x: sx, y: sy } });
    } else if (key !== 'unbound') relayPointer(key, true);
  });
}
