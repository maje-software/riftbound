// Recorded songs (public/assets/music) that loop in some places instead of the generated theme. They go through the
// music channel, so the Music volume and the mute (N) apply. Songs load on arrival or just before a timed scene. While a song
// loads, and if it cannot load, the generated theme plays.
import { helix, annihilationLead } from '../world/helix.js';

// Where: a theme id from themeAt() in audio/music.js (an instance's name, a region, a district) -> a file.
const SONGS = {
  ember: 'first_light.mp3',
  plains: 'bg_long_road.mp3',
  forest: 'the_hollowed_wood.mp3',
  abyss: 'bg_before_storm.mp3',
  shadow: 'under_the_black_pines.mp3',
  pale: 'bg_snowfall.mp3',
  spore: 'bg_rain_library.mp3',
  glass: 'the_endless_stair.mp3',
  cinder: 'bg_tavern.mp3',
  march: 'the_last_wall.mp3',
  salt: 'lullaby_lighthouse_keeper.mp3',
  fen: 'bg_old_map.mp3',
  hearthmere: 'bg_market.mp3',
  sun: 'bg_monastery.mp3',
  moon: 'bg_lanterns.mp3',
  sky: 'picnic_parade.mp3',
  deep: 'hollow_house.mp3',
  verdant: 'bg_unmade_god.mp3',
  warren: 'bg_clockmaker.mp3',
  belfry: 'canon_of_the_sunken_bells.mp3',
  maw: 'bg_deep_below.mp3',
  mine: 'passacaglia_clockwork_heart.mp3',
  battle: 'last_man_standing_v2.mp3',
  vaelrath: 'the-black-procession.wav',
  helixAscent: 'helix-ascent.mp3',
  helixPulse: 'helix-pulse.mp3',
  helixGuardians: 'helix-guardians.mp3',
  helixSeal: 'helix-seal.mp3',
  helixFall: 'helix-fall.mp3',
  helixOrison: 'helix-orison.mp3',
  helixAnnihilation: 'helix-annihilation.mp3',
};
// Carry these movements forward between decks. The final chamber always opens on its first beat.
const timed = new Set([SONGS.helixSeal, SONGS.helixFall]);
const continuous = new Set([SONGS.helixAscent, SONGS.helixPulse, SONGS.helixGuardians]);
const LEVEL = 0.4, // default song volume on the music channel
  FADE_IN = 0.8, // time constants in seconds (about three times as long to the end)
  FADE_OUT = 0.5,
  STOP_AFTER = 2.5, // seconds after leaving until a song stops; back before that, it carries on where it was
  HOLD_AFTER = 1, // seconds of silence (dead, muted) until a song is paused where it is
  WAIT = 2; // seconds the generated theme rests while a song loads

const songs = new Map(); // file -> playback state
function load(audio, file) {
  let s = songs.get(file);
  if (s) return s;
  const el = new Audio(globalThis.__riftArt?.['music-' + file] || (import.meta.env?.BASE_URL || './') + 'assets/music/' + file);
  el.loop = !timed.has(file);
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
    intro: file === SONGS.helixAnnihilation,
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
// Prime the final chamber on the approach. Stream through the same media elements used during playback.
export function prepareHelixSongs(audio, heard) {
  if (helix.step < 19 || helix.mode === 'cleared') return;
  if (helix.mode === 'battle') {
    if (helix.phase < 3) load(audio, SONGS.helixAnnihilation);
    else load(audio, SONGS.helixFall);
  } else if (helix.mode !== 'fall') {
    if (!heard && helix.mode !== 'throne') load(audio, SONGS.helixSeal);
    load(audio, SONGS.helixOrison);
  }
}
// Both cinematics and the transformation have timed music. Correct a late download, a muted interval
// or a guest joining mid-scene against the shared clock. Leave the rest of the song free to loop.
function syncCue(s, file) {
  if (s.restart) s.intro = file === SONGS.helixAnnihilation;
  const at = timed.has(file) ? helix.timer : s.intro ? Math.max(0, annihilationLead - helix.morph) : null;
  if (s.restart) s.el.currentTime = at ?? 0;
  // A paused campaign can keep playing music. Don't seek back to the same instant every frame.
  else if (at !== null && at !== s.lastMark && !s.el.seeking && Math.abs(at - s.el.currentTime) > 0.23) s.el.currentTime = at;
  if (s.ready && !s.el.seeking) {
    s.lastMark = at;
    if (!helix.morph) s.intro = false;
  }
}
// The window is hidden: no frame will come to pause them later (HOLD_AFTER). They keep their place.
export function holdSongs() {
  for (const s of songs.values()) {
    s.el.pause();
    s.holding = s.leaving = 0;
  }
}
// Once a frame. theme: where the player is; silent: no music right now (dead, muted, the Music volume at 0).
// Returns true while a song is heard (or about to be), so the generated music rests.
export function updateSongs(audio, theme, silent) {
  const want = SONGS[theme] || null,
    raid = theme.startsWith('helix'),
    finale = raid && !continuous.has(want),
    t = audio.ac.currentTime;
  for (const [file, s] of songs) {
    if (file === want) continue;
    if (s.failed) {
      songs.delete(file); // perhaps only the network: the next visit asks again
      continue;
    }
    if (!raid || !continuous.has(file)) s.restart = true;
    if (s.el.paused) continue;
    // Cut away from the previous score on the pull, and stop the dragon loop on death or a wipe.
    if (file === SONGS.vaelrath || want === SONGS.vaelrath) {
      s.el.pause();
      s.gain.gain.setValueAtTime(0, t);
      s.leaving = s.holding = 0;
      continue;
    }
    if (!s.leaving) {
      s.gain.gain.setTargetAtTime(0, t, finale ? 0.07 : raid ? 0.22 : FADE_OUT);
      s.leaving = t + STOP_AFTER;
    } else if (t > s.leaving) {
      s.el.pause();
      s.leaving = 0;
    }
  }
  if (!want || (silent && !songs.has(want))) return false; // several megabytes: not for somebody who hears nothing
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
  const level = theme === 'vaelrath' ? 0.26 : LEVEL, // The supplied WAV is 3.6 dB louder than the battle track.
    fade = finale ? 0.05 : raid ? 0.24 : FADE_IN;
  if (finale) {
    syncCue(s, want);
    if (s.el.ended) return true;
  }
  if (s.el.paused) {
    if (performance.now() < s.retryAt) return false;
    if (s.restart && !finale) s.el.currentTime = 0;
    s.from = t;
    s.el.play().catch(() => (s.retryAt = performance.now() + 5000)); // the browser may want a click first
    s.gain.gain.setTargetAtTime(level, t, fade);
  } else if (s.leaving) {
    // Back before it stopped: it carries on where it was.
    s.leaving = 0;
    s.gain.gain.setTargetAtTime(level, t, fade);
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
