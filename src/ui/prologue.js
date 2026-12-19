// A first-run film before solo simulation begins. Replay from the origin picker without creating a save.
import './prologue.css';
import { paintScene } from '../render/chronicle.js';
import { score } from '../audio/score.js';
import { audioMuted } from '../audio/audio.js';
import { NET, NET_PARAMS } from '../core/session.js';
import { frontSettings } from './frontierPanel.js';

const key = 'riftbound.prologue.seen.v1';
let open = false,
  seen = false;
const scenes = [
  ['The barley field', 'Nine years ago, Edda and Ysolde went into the fields to call their families home.'],
  [
    'The Rift',
    'The earth split. Two villages vanished, along with Edda’s sons and Ysolde’s husband. The women dragged each other clear.',
  ],
  [
    'A month later',
    'A letter came for Ysolde. She knew the hand that had written her name. Her husband was writing from the other side.',
  ],
  ['Dawnhold', 'Edda learned that Ember fire could drive the Rift back. She raised the Dawnward Legion to burn it shut.'],
  ['Veilspire', 'By then, thousands of families had heard from their dead. Ysolde’s soldiers would die to keep the Rift open.'],
  [
    'Nine years of war',
    'Both armies want your oath, NAME. Find Sorrel in Hearthmere. Hear both sides before you choose a banner.',
  ],
];
const length = 7.6;
export function beforeAdventure(hero, enter) {
  if (open) return true;
  if (seen || NET.role !== 'solo' || NET_PARAMS.has('mp') || NET_PARAMS.has('resume')) return false;
  try {
    if (localStorage.getItem(key) === '1') return false;
  } catch {}
  play(hero, enter);
  return true;
}
export function setupPrologue(profile) {
  document.querySelector('#watchPrologue')?.addEventListener('click', () => play(profile));
}
function play(hero, enter) {
  if (open) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'prologue';
  dialog.setAttribute('aria-label', 'Riftbound prologue. The Barley Field');
  dialog.innerHTML = `<canvas aria-hidden="true"></canvas><header><strong>Riftbound</strong><nav><button data-cmd="mute" aria-label="Toggle music"></button><button data-cmd="skip">${enter ? 'Skip' : 'Close'} · Esc</button></nav></header>
 <div class="lines" aria-live="polite" aria-atomic="true"><strong></strong><div></div></div>
 <footer><nav><button data-cmd="previous" aria-label="Previous scene">◀</button><button data-cmd="pause">Pause</button></nav><div class="filmTrack">${scenes.map(([name], i) => '<button data-jump="' + i + '" aria-label="' + name + '" title="' + name + '"></button>').join('')}</div><button data-cmd="next">Next ▸</button></footer>`;
  const overlay = document.querySelector('#overlay'),
    find = (s) => dialog.querySelector(s),
    canvas = find('canvas'),
    g = canvas.getContext('2d', { alpha: false });
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const music = score(frontSettings.music * frontSettings.master, frontSettings.fx * frontSettings.master);
  const name =
    String(hero.name || 'wanderer')
      .trim()
      .slice(0, 16) || 'wanderer';
  const prev = find('[data-cmd=previous]'),
    next = find('[data-cmd=next]'),
    pause = find('[data-cmd=pause]'),
    sound = find('[data-cmd=mute]');
  const marks = [...dialog.querySelectorAll('[data-jump]')];
  let scene = 0,
    clock = 0,
    paused = false,
    muted = !!audioMuted,
    raf = 0,
    last = performance.now(),
    painted = -1;
  const frozen = () => document.hidden || paused;
  function render() {
    const cssW = dialog.clientWidth,
      cssH = dialog.clientHeight;
    const pixel = Math.min(devicePixelRatio || 1, 1800 / Math.max(1, cssW), 1200 / Math.max(1, cssH));
    const w = Math.max(1, Math.floor(cssW * pixel)),
      h = Math.max(1, Math.floor(cssH * pixel));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      painted = -1;
    }
    if (painted < 0 || (!quiet && clock - painted >= 1 / 32)) {
      paintScene(g, w, h, scene, clock, hero, quiet);
      painted = clock;
    }
    marks[scene].style.setProperty('--progress', clock / length);
    canvas.style.opacity = quiet || paused ? '1' : Math.min(1, (length - clock) * 3.6);
  }
  function sync() {
    prev.disabled = scene === 0;
    next.textContent = scene === scenes.length - 1 ? (enter ? 'Enter world ▸' : 'Return ▸') : 'Next ▸';
    pause.textContent = paused ? 'Play' : 'Pause';
    sound.textContent = muted ? 'Sound off' : 'Sound on';
    sound.setAttribute('aria-pressed', String(!muted));
    music.play(scene, clock, muted || frozen());
    last = performance.now();
    render();
  }
  function end(done = true) {
    if (!open) return;
    if (enter || done) {
      seen = true;
      try {
        localStorage.setItem(key, '1');
      } catch {}
    }
    open = false;
    cancelAnimationFrame(raf);
    music.stop();
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('keydown', keyDown, true);
    dialog.close();
    dialog.remove();
    overlay.classList.remove('watchingPrologue');
    enter?.();
  }
  function jump(i) {
    if (i >= scenes.length) return end();
    scene = Math.max(0, i);
    clock = 0;
    painted = -1;
    const [title, line] = scenes[scene];
    find('.lines strong').textContent = title;
    find('.lines div').textContent = line.replace('NAME', () => name);
    marks.forEach((b, k) => {
      b.style.setProperty('--progress', k < scene ? 1 : 0);
      if (k === scene) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    dialog.dataset.scene = scene;
    sync();
  }
  function advance(now) {
    if (!open) return;
    raf = requestAnimationFrame(advance);
    if (frozen()) {
      last = now;
      return;
    }
    clock += Math.max(0, Math.min(0.25, (now - last) * 0.001));
    last = now;
    if (clock >= length) return jump(scene + 1);
    render();
  }
  function command(what) {
    if (what === 'skip') return end(false);
    if (what === 'next' || what === 'previous') return jump(scene + (what === 'next' ? 1 : -1));
    if (what === 'pause') paused = !paused;
    if (what === 'mute') muted = !muted;
    sync();
  }
  function keyDown(e) {
    const cmd = { Escape: 'skip', ArrowLeft: 'previous', ArrowRight: 'next', Space: 'pause', KeyN: 'mute' }[e.code];
    if (cmd) {
      e.preventDefault();
      if (!e.repeat) command(cmd);
    }
    e.stopImmediatePropagation();
  }
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    end(false);
  });
  dialog.onclick = (e) => {
    const el = e.target.closest('button');
    if (el?.dataset.jump != null) jump(+el.dataset.jump);
    else if (el?.dataset.cmd) command(el.dataset.cmd);
  };
  open = true;
  document.body.append(dialog);
  overlay.classList.add('watchingPrologue');
  dialog.showModal();
  dialog.focus();
  window.addEventListener('keydown', keyDown, true);
  document.addEventListener('visibilitychange', sync);
  jump(0);
  raf = requestAnimationFrame(advance);
}
