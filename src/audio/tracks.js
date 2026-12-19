// Recorded songs (public/assets/music) that loop in some places instead of the generated theme. They go through the
// music channel, so the Music volume and the mute (N) apply. A song is downloaded only when you first get there; while it
// loads, and if it cannot load (the offline single-file build has no songs), the generated theme plays.

// Where: a theme id from themeAt() in audio/music.js (an instance's name, a region, a district) -> a file.
const SONGS = {
  maw: 'bg_lanterns.mp3', // the raid, The Cleansing Maw
};
// Loudness: bg_lanterns averages RMS 0.21 over its 178 s; at 0.4 it sits about as loud as the generated themes (measured
// at the master: songs 0.021, themes 0.016-0.02, all at the default volumes).
const LEVEL = 0.4,
  FADE_IN = 0.8, // time constants in seconds (about three times as long to the end)
  FADE_OUT = 0.5,
  STOP_AFTER = 2.5, // seconds after leaving until a song stops; back before that, it carries on where it was
  HOLD_AFTER = 1, // seconds of silence (dead, muted, window hidden) until a song is paused where it is
  WAIT = 2; // seconds the generated theme rests while a song loads

const songs = new Map(); // file -> { el, gain, ready, failed, from, leaving, holding, restart, retryAt }
function load(audio, file) {
  let s = songs.get(file);
  if (s) return s;
  const el = new Audio((import.meta.env?.BASE_URL || './') + 'assets/music/' + file);
  el.loop = true;
  el.preload = 'auto';
  s = {
    el,
    gain: audio.ac.createGain(),
    ready: false,
    failed: false,
    from: 0,
    leaving: 0,
    holding: 0,
    restart: false,
    retryAt: 0,
  };
  s.gain.gain.value = 0;
  try {
    audio.ac.createMediaElementSource(el).connect(s.gain);
    s.gain.connect(audio.music);
  } catch (_) {
    s.failed = true;
  }
  el.addEventListener('playing', () => (s.ready = true));
  el.addEventListener('pause', () => (s.ready = false));
  el.addEventListener('error', () => (s.failed = true));
  songs.set(file, s);
  return s;
}
// Once a frame. theme: where the player is; silent: no sound right now (dead, muted, the window hidden).
// Returns true while a song is heard (or about to be), so the generated music rests.
export function updateSongs(audio, theme, silent) {
  const want = SONGS[theme] || null,
    t = audio.ac.currentTime;
  for (const [file, s] of songs) {
    if (file === want) continue;
    s.restart = true; // left (also while paused, e.g. respawned elsewhere): the next visit starts from the beginning
    if (s.el.paused) continue;
    if (!s.leaving) {
      s.gain.gain.setTargetAtTime(0, t, FADE_OUT);
      s.leaving = t + STOP_AFTER;
    } else if (t > s.leaving) {
      s.el.pause();
      s.leaving = 0;
    }
  }
  if (!want) return false;
  const s = load(audio, want);
  if (s.failed) return false;
  if (silent) {
    // The master volume is already fading out; pause a moment later and keep the place.
    if (!s.el.paused && !s.holding) s.holding = t + HOLD_AFTER;
    else if (s.holding && t > s.holding) {
      s.el.pause();
      s.holding = 0;
    }
    return true;
  }
  s.holding = 0;
  if (s.el.paused) {
    if (performance.now() < s.retryAt) return false;
    if (s.restart) s.el.currentTime = 0;
    s.from = t;
    s.el.play().catch(() => (s.retryAt = performance.now() + 5000)); // the browser may want a click first
    s.gain.gain.setTargetAtTime(LEVEL, t, FADE_IN);
  } else if (s.leaving) {
    // Back before it stopped: it carries on where it was.
    s.leaving = 0;
    s.gain.gain.setTargetAtTime(LEVEL, t, FADE_IN);
  }
  s.restart = false;
  return s.ready || t < s.from + WAIT;
}
// For tests: the song that is heard, if any.
export function songNow() {
  for (const [file, s] of songs)
    if (!s.failed && !s.el.paused && !s.leaving) return { file, ready: s.ready, at: s.el.currentTime, level: s.gain.gain.value };
  return null;
}
