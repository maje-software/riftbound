// The Rift plays before a fresh solo campaign. The origin picker can replay it without starting a character.
import './prologue.css';
import { captions, chapters } from './riftFilm.js';
import { audioMuted } from '../audio/audio.js';
import { NET, NET_PARAMS, previewOrison } from '../core/session.js';
import { frontSettings } from '../save/settings.js';

const key = 'riftbound.prologue.seen.v3';
let open = false,
  seen = false;

export function beforeAdventure(enter) {
  if (open) return true;
  if (previewOrison || seen || NET.role !== 'solo' || NET_PARAMS.has('mp') || NET_PARAMS.has('resume')) return false;
  try {
    if (localStorage.getItem(key) === '1') return false;
  } catch {}
  play(enter);
  return true;
}
export function setupPrologue() {
  const watch = document.querySelector('#watchPrologue');
  if (previewOrison) watch?.remove();
  else watch?.addEventListener('click', () => play());
}

// The portable HTML carries base64. Decode only when requested and give the decoder a seekable Blob.
// Keep the atob fallback chunked to avoid a second full-size copy on older browsers.
function filmSource() {
  const data = globalThis.__riftArt?.riftFilm;
  if (!data) return './assets/video/rift.webm';
  const chunks = [];
  for (let i = 0; i < data.length; i += 262144) {
    const part = data.slice(i, i + 262144);
    if (Uint8Array.fromBase64) chunks.push(Uint8Array.fromBase64(part));
    else {
      const chars = atob(part);
      const bytes = new Uint8Array(chars.length);
      for (let j = 0; j < chars.length; j++) bytes[j] = chars.charCodeAt(j);
      chunks.push(bytes);
    }
  }
  return URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
}
const stamp = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

function play(enter) {
  if (open) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'prologue';
  dialog.setAttribute('aria-label', 'Riftbound prologue. The Rift');
  dialog.innerHTML = `<video preload="auto" playsinline disablepictureinpicture aria-label="The Rift"></video>
    <header><strong>The Rift</strong><nav>
      <button type="button" data-cmd="captions" title="Sound captions · C" aria-label="English sound captions">CC</button>
      <button type="button" data-cmd="mute" title="Toggle sound · N"></button>
      <button type="button" data-cmd="skip">${enter ? 'Skip' : 'Close'} · Esc</button>
    </nav></header>
    <div class="filmMessage" role="status" hidden></div>
    <div class="lines" aria-live="off" hidden></div>
    <footer><button type="button" data-cmd="previous" title="Previous chapter · ←" aria-label="Previous chapter">◀</button>
      <button type="button" data-cmd="pause" title="Play or pause · Space"></button>
      <time></time><nav class="filmTrack" aria-label="Chapters"></nav>
      <button type="button" data-cmd="next" title="Next chapter · →"></button>
    </footer>`;
  const overlay = document.getElementById('overlay');
  const find = (s) => dialog.querySelector(s);
  const video = find('video'),
    note = find('.filmMessage'),
    label = find('.lines'),
    time = find('time');
  const prev = find('[data-cmd=previous]'),
    next = find('[data-cmd=next]'),
    pause = find('[data-cmd=pause]');
  const sound = find('[data-cmd=mute]'),
    cc = find('[data-cmd=captions]');
  const track = find('.filmTrack');
  const marks = chapters.map(([start, title], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.jump = i;
    b.title = title + ' · ' + stamp(start);
    b.setAttribute('aria-label', title);
    track.append(b);
    return b;
  });
  const scope = new AbortController();
  const on = (target, type, fn, capture = false) => target.addEventListener(type, fn, { signal: scope.signal, capture });
  let index = -1,
    currentCue,
    failed = false,
    raf = 0,
    timer = 0,
    request = 0;
  let paused = !!enter && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let subtitled = false;
  video.muted = !!audioMuted;
  video.volume = Math.min(1, Math.max(0, frontSettings.master));

  function controls() {
    clearTimeout(timer);
    dialog.classList.remove('idle');
    if (!paused && !failed && !video.paused && !document.hidden) timer = setTimeout(() => dialog.classList.add('idle'), 2050);
  }
  function status(text) {
    note.textContent = text;
    note.hidden = !text;
  }
  function sync() {
    pause.textContent = paused ? 'Play' : 'Pause';
    sound.textContent = video.muted ? 'Sound off' : 'Sound on';
    sound.setAttribute('aria-pressed', String(!video.muted));
    cc.setAttribute('aria-pressed', String(subtitled));
    controls();
  }
  function render() {
    const t = video.currentTime;
    let i = 0;
    while (chapters[i + 1]?.[0] <= t + 0.0001) i++;
    if (i !== index) {
      index = i;
      dialog.dataset.scene = index;
      prev.disabled = index === 0;
      next.textContent = index === chapters.length - 1 ? (enter ? 'Enter world ▸' : 'Return ▸') : 'Next ▸';
      marks.forEach((b, j) => {
        b.style.setProperty('--progress', j < index ? 1 : 0);
        if (j === index) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
    }
    const duration = video.duration;
    if (Number.isFinite(duration)) {
      const length = (chapters[index + 1]?.[0] ?? duration) - chapters[index][0];
      marks[index].style.setProperty('--progress', Math.max(0, Math.min(1, (t - chapters[index][0]) / length)));
      const counter = stamp(t) + ' / ' + stamp(duration);
      if (time.textContent !== counter) time.textContent = counter;
    }
    const cue = subtitled && captions.find(([start, end]) => t >= start && t < end);
    if (cue !== currentCue) {
      currentCue = cue;
      label.hidden = !cue;
      label.textContent = cue?.[2] || '';
    }
  }
  function frame() {
    render();
    if (!video.paused && !failed) raf = requestAnimationFrame(frame);
  }
  function finish(done) {
    if (scope.signal.aborted) return;
    scope.abort();
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    const url = video.src;
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    if (!failed && (enter || done)) {
      seen = true;
      try {
        localStorage.setItem(key, '1');
      } catch {}
    }
    dialog.close();
    dialog.remove();
    overlay.classList.remove('watchingPrologue');
    open = false;
    enter?.();
  }
  function fail() {
    if (failed) return;
    failed = true;
    video.pause();
    cancelAnimationFrame(raf);
    label.hidden = true;
    controls();
    status('The film could not be loaded. You can replay it from the title screen.');
    dialog.classList.add('unavailable');
    find('[data-cmd=skip]').textContent = enter ? 'Enter world' : 'Return';
    find('[data-cmd=skip]').focus();
  }
  function playback() {
    if (failed) return;
    const id = ++request;
    if (paused || document.hidden) {
      video.pause();
      sync();
      return;
    }
    video.play().catch((err) => {
      if (scope.signal.aborted || id !== request || failed) return;
      if (err.name === 'NotSupportedError') return fail();
      paused = true;
      sync();
      status('Press Play to begin.');
    });
    sync();
  }
  function jump(i) {
    if (i >= chapters.length) return finish(true);
    video.currentTime = chapters[Math.max(0, i)][0];
    render();
  }
  function command(cmd) {
    if (cmd === 'skip') return finish(false);
    if (failed) return;
    if (cmd === 'previous' || cmd === 'next') return jump(index + (cmd === 'next' ? 1 : -1));
    if (cmd === 'pause') {
      paused = !paused;
      playback();
    } else if (cmd === 'mute') video.muted = !video.muted;
    else if (cmd === 'captions') subtitled = !subtitled;
    sync();
    render();
  }
  function keyDown(e) {
    const cmd = {
      Escape: 'skip',
      ArrowLeft: 'previous',
      ArrowRight: 'next',
      Space: 'pause',
      KeyN: 'mute',
      KeyC: 'captions',
    }[e.code];
    controls();
    if (cmd) {
      e.preventDefault();
      if (!e.repeat) command(cmd);
    }
    e.stopImmediatePropagation();
  }
  on(dialog, 'cancel', (e) => {
    e.preventDefault();
    finish(false);
  });
  on(dialog, 'pointermove', controls);
  on(dialog, 'pointerdown', controls);
  on(dialog, 'focusin', controls);
  on(dialog, 'click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.jump != null) jump(+b.dataset.jump);
    else if (b?.dataset.cmd) command(b.dataset.cmd);
    else if (e.target === video) {
      if (e.pointerType === 'touch' && !paused) controls();
      else command('pause');
    }
  });
  on(video, 'ended', () => finish(true));
  on(video, 'seeked', render);
  on(video, 'playing', () => {
    cancelAnimationFrame(raf);
    frame();
    status('');
    controls();
  });
  on(video, 'error', fail);
  on(video, 'waiting', () => {
    if (!paused && !failed) {
      controls();
      status('Loading…');
    }
  });
  on(video, 'canplay', () => {
    if (!failed) status('');
  });
  on(video, 'loadedmetadata', () => {
    marks.forEach((b, i) => {
      b.style.flexGrow = Math.max(0.1, (chapters[i + 1]?.[0] ?? video.duration) - chapters[i][0]);
    });
    render();
  });
  on(window, 'keydown', keyDown, true);
  on(document, 'visibilitychange', playback);
  open = true;
  document.body.append(dialog);
  overlay.classList.add('watchingPrologue');
  dialog.showModal();
  dialog.focus();
  status('Loading…');
  try {
    video.src = filmSource();
    playback();
    render();
  } catch {
    fail();
  }
}
