// Keyboard, mouse and touch input.
import { initAudio, toggleGameAudio } from '../audio/audio.js';
import { clearInput, queueAction } from '../core/actions.js';
import { world } from '../core/constants.js';
import { toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { NET } from '../core/session.js';
import { input, mouseWorld, player, slots, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { chooseOrigin } from '../player/origins.js';
import { cam, canvas, zoom } from '../render/canvas.js';
import { logicalKey } from './frontierPanel.js';
import { profile } from './lobby.js';
import { renderBag, renderGear, togglePanel } from './panels.js';
import { clampY } from '../world/layers.js';

export function showEndScreen(win) {
  document.getElementById('overlay').style.display = 'grid';
  document.getElementById('card').innerHTML = win
    ? `<div class="eyebrow">THE EMBER BURNS AGAIN</div><h1>YOU ARE <span>RIFTBOUND</span></h1><p>You restored the beacon and sealed the Hollow. Every shard found its way home because you did.</p><button onclick="location.reload()">PLAY AGAIN</button><div id="sub">THE END · FOR NOW</div>`
    : `<div class="eyebrow">THE HOLLOW CLAIMS ANOTHER</div><h1>LIGHT <span>FADED</span></h1><p>The rift was stronger this time. The Hollow is still waiting.</p><button onclick="location.reload()">TRY AGAIN</button><div id="sub">LEARN THE PATTERNS · KEEP MOVING</div>`;
}
export const start = () => {
  const opening = document.getElementById('overlay');
  if (NET.role === 'guest' && NET.myId == null) return; // not joined yet
  // A network guest may already be "started" by the host; the title screen still has to close.
  if (state.started && opening.style.display === 'none') return;
  if (!player.originLocked) {
    if (NET.role === 'guest') queueAction({ type: 'character', classId: profile.classId, raceId: profile.raceId });
    else chooseOrigin(profile.classId, profile.raceId, true);
  }
  state.started = true;
  initAudio();
  opening.style.display = 'none';
  opening.setAttribute('aria-hidden', 'true');
  toast('THE HOLLOW AWAITS');
};
const startButton = document.getElementById('start');
function updateAim(e) {
  input.aimX = e.clientX / zoom;
  input.aimY = e.clientY / zoom;
  mouseWorld.x = input.aimX + cam.x;
  mouseWorld.y = input.aimY + cam.y;
  mouseWorld.known = true;
}
const dropInput = () => {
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
    let k = logicalKey(e.key);
    if (k === 'm' && !e.repeat) {
      toggleGameAudio();
      return;
    }
    if (state.dead || state.won) return;
    if (state.shopOpen) {
      if (k === 'escape' || k === 'e') {
        if (!e.repeat) queueAction({ type: 'closeShop' });
      }
      return;
    }
    if (k === 't') {
      if (!e.repeat) queueAction({ type: state.talentsPaused ? 'closeTalents' : 'openTalents' });
      return;
    }
    if (state.talentsPaused) {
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
    input.keys[k] = true;
    if (k === ' ' || k === 'shift') {
      if (!e.repeat) queueAction({ type: 'dash', allowSkip: k === ' ' });
    }
    if (k >= '1' && k <= '5') {
      e.preventDefault();
      if (!e.repeat) queueAction({ type: 'cast', slot: Number(k) - 1 });
      return;
    }
    if (k === 'j' || k === 'k') queueAction({ type: 'attack' });
    if ((k === 'e' || k === 'enter') && !e.repeat) queueAction({ type: 'interact' });
    if (!e.repeat && k === 'z') queueAction({ type: 'mount' });
    if (!e.repeat && k === 'c') {
      renderGear();
      togglePanel('characterPanel');
    }
    if (!e.repeat && k === 'b') {
      renderBag();
      togglePanel('bagPanel');
    }
    if (k === 'escape' && state.started) {
      clearInput();
      queueAction({ type: 'moveTo', x: null });
      if (slots.length === 1) state.started = false;
      document.getElementById('overlay').style.display = 'grid';
      document.getElementById('card').innerHTML =
        '<div class="eyebrow">PAUSED</div><h1>RIFT<span>BOUND</span></h1><p>The Hollow can wait.</p><button id="resume">RETURN TO THE HOLLOW</button>' +
        (NET.role !== 'solo'
          ? '<div style="margin-top:12px"><button id="leaveGame" class="secondary" type="button">LEAVE GAME</button></div>'
          : '');
      const lv = document.getElementById('leaveGame');
      if (lv)
        lv.onclick = () => {
          location.href = location.pathname;
        };
      document.getElementById('resume').onclick = () => {
        state.started = true;
        initAudio();
        document.getElementById('overlay').style.display = 'none';
      };
    }
  });
  addEventListener('keyup', (e) => (input.keys[logicalKey(e.key)] = false));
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
    const b = e.target.closest('[data-talent]');
    if (!b) return;
    queueAction({ type: 'talent', tree: Number(b.dataset.talent), node: Number(b.dataset.node) });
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
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => {
    updateAim(e);
    if (input.holdAttack && !(e.buttons & 1)) input.holdAttack = false;
  });
  addEventListener('pointerup', (e) => {
    if (e.button === 0) input.holdAttack = false;
  });
  addEventListener('pointercancel', () => (input.holdAttack = false));
  canvas.addEventListener('pointerleave', () => (input.holdAttack = false));
  addEventListener('blur', dropInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dropInput();
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.started || state.talentsPaused || state.dead || state.won || blood.state === 'summoning') return;
    updateAim(e);
    const sx = mouseWorld.x,
      sy = mouseWorld.y;
    if (e.button === 2) {
      queueAction({ type: 'moveTo', x: clamp(sx, player.r, world.w - player.r), y: clampY(sy, player.r) });
    } else if (e.button === 0) {
      input.holdAttack = true;
      queueAction({ type: 'attack', aim: { x: sx, y: sy } });
    }
  });
}
