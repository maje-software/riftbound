// Sound channels, synthesized cues, mute and music scheduling.
import { helix, aboard } from '../world/helix.js';
import { synthNoise, synthTone } from './synthesis.js';
import { orisonLibrary } from './orisonLibrary.js';
import { followLastWords, followOrison, stopOrison } from './orisonScore.js';
import { oceanField, seaSound } from './ocean.js';
import { breakers } from './surf.js';
import { nightScore, evening } from './evening.js';
import { prettyKey } from '../ui/bindings.js';
import { accent } from './accents.js';
import { helixSound } from './helix.js';
import { playFoley, prepareFoley } from './foley.js';
import { player, state, localSlot, slotById, worldPaused } from '../core/state.js';
import { descentCue } from './descent.js';
import { nearBloodAltar } from '../encounters/blood.js';
import { dungeonInside } from '../encounters/dungeon.js';
import { inBattle } from '../encounters/rules.js';
import { gust, stormStrength, weather } from '../render/weather.js';
import { gale } from './gale.js';
import { firstCoin } from './firstCoin.js';
import { forgetTheme, musicTheme, playMusicStep } from './music.js';
import { playRaid, stopRaid, updateRaid } from './raid.js';
import { holdSongs, prepareHelixSongs, updateSongs } from './tracks.js';
import { clip, helixRadio, hushHelix, larkSpeaking, lineBuffer, lineReady, prepareLines, say } from './bossVoices.js';
import { frontSettings } from '../save/settings.js';

// Can anything be heard at all? In a hidden window the clock of the sound stands still (setupAudio()): whatever started there
// would be heard all at once on the way back.
export const audible = () => !!audio && !audioMuted && !document.hidden;

// Auralon's recorded lines, and those of the Blood God. If one of hers is not here yet, noise has to do.
const AURALON = 'nature-voice-',
  AMATHIS = 'blood-voice-',
  SCREECH = 5;
export const playNatureVoice = (i) => say('nature', AURALON + i, 1.08);
export function playBloodVoiceNow(i) {
  const level = i === 7 ? 0.735 : i === 6 ? 0.665 : 0.546;
  if (lineReady(AMATHIS + i)) say(i === SCREECH ? 'screech' : 'blood', AMATHIS + i, level);
  else if (i === 7) {
    noise(2.2, 0.2, 140);
    tone(48, 29, 1.6, 0.13, 'sine');
  } else playSfx('roar');
}
export function playBloodScreech() {
  playBloodVoiceNow(SCREECH);
  noise(1.4, 0.14, 950);
  tone(58, 29, 1.5, 0.18, 'sine');
}
// Both are fetched only by those who come close: her first line sounds the moment she is called.
let aheadAt = 0;
function fetchAhead(now) {
  if (now < aheadAt) return;
  aheadAt = now + 4;
  if (frontSettings.voices && frontSettings.master) clip('voice/hero-death-' + (player.bodyId === 'female' ? 'female' : 'male'));
  if (helix.step >= 18 && aboard(player)) {
    if (helix.step === 20 && frontSettings.voices) {
      for (const key of ['victory', 'below', 'free']) clip('voice/helix-' + key);
    }
    if (frontSettings.music && frontSettings.master) prepareHelixSongs(audio);
  }
  if (dungeonInside(player.x, player.y)) prepareLines(AURALON, 4);
  else if (nearBloodAltar(player)) prepareLines(AMATHIS, 8);
}
// Procedural soundtrack and short synthesized effects (recorded songs: audio/tracks.js).
const MASTER = 0.65; // the master volume at 100 %
export let audio = null,
  audioMuted = false;
let voices = 0, // synthesized sounds that are being heard
  nextMusic = 0;
const audioButton = document.getElementById('soundToggle');
export function initAudio() {
  try {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      // The channels, each with its own volume in Options (O): music, effects, voices, and the weather (ambience).
      const ac = new AC(),
        master = ac.createGain(),
        music = ac.createGain(),
        fx = ac.createGain(),
        voice = ac.createGain(),
        ambience = ac.createGain(),
        rainGain = ac.createGain();
      master.gain.value = 0;
      music.gain.value = frontSettings.music;
      fx.gain.value = frontSettings.fx;
      voice.gain.value = frontSettings.voices;
      ambience.gain.value = frontSettings.ambience;
      rainGain.gain.value = 0;
      const score = nightScore(ac, music, master);
      fx.connect(master);
      voice.connect(master);
      ambience.connect(master);
      rainGain.connect(ambience);
      master.connect(ac.destination);
      const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
        data = buffer.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < data.length; i++) {
        prev = 0.83 * prev + 0.17 * (Math.random() * 2 - 1);
        data[i] = prev;
      }
      const rain = ac.createBufferSource(),
        f = ac.createBiquadFilter();
      rain.buffer = buffer;
      rain.loop = true;
      f.type = 'highpass';
      f.frequency.value = 390;
      rain.connect(f);
      f.connect(rainGain);
      rain.start();
      audio = { ac, master, music, fx, voice, ambience, rainGain, buffer, score };
      prepareFoley(audio, (localSlot?.avatar || player).classId);
      nextMusic = ac.currentTime + 0.03;
    }
    if (audio.ac.state === 'suspended') audio.ac.resume().catch(() => {});
  } catch (e) {
    audioButton.textContent = 'AUDIO UNAVAILABLE';
  }
}
export function toggleGameAudio() {
  audioMuted = !audioMuted;
  audioButton.setAttribute('aria-pressed', String(!audioMuted));
  if (!audioMuted) initAudio();
  audioButton.textContent = (audioMuted ? '♪ AUDIO OFF · ' : '♪ AUDIO ON · ') + prettyKey('n');
}
const voiceEnded = () => voices--;
function tone(...args) {
  if (!audible() || voices + (audio.foley?.active || 0) >= 40) return;
  synthTone(audio, voiceEnded, ...args);
  voices++;
}
function noise(...args) {
  if (!audible() || voices + (audio.foley?.active || 0) >= 40) return;
  synthNoise(audio, voiceEnded, ...args);
  voices++;
}
// Sounds of one actor. All the others belong to a moment, and in a party one moment can be reported once per member: equal
// copies on top of each other would only be louder.
const PER_ACTOR = new Set(['springOff', 'touchdown', 'abyssFloor', 'abyssCatch', 'abyssFall']);
const heardAt = new Map(); // cue -> when it last started
export function playSfx(k, e = {}) {
  if (!audible()) return;
  if (
    (k === 'ui' || k === 'folio' || k === 'clasp') &&
    aboard(player) &&
    (helix.mode === 'throne' || (helix.phase === 3 && helix.morph > 0))
  )
    return;
  if (k.startsWith('kiln:')) return playRaid(audio, k.slice(5));
  const remote = e.pid != null && e.pid !== localSlot?.id;
  if (k === 'hurt' && player.voyage?.metres > 3) k = 'sea-hit';
  if (playFoley(audio, k, e, localSlot?.avatar || player, 40 - voices, remote)) return;
  if (!PER_ACTOR.has(k)) {
    const now = audio.ac.currentTime;
    if (now - (heardAt.get(k) ?? -1) < 0.15) return;
    heardAt.set(k, now);
  }
  if (accent(k, tone, noise)) return;
  if (k.startsWith('helix-')) return helixSound(k, tone, noise);
  if (k.startsWith('sea-')) return seaSound(audio, k);
  switch (k) {
    case 'archiveDoor':
      tone(55,37,2.8,.16,'sine'); tone(220,110,2.6,.075,'triangle'); tone(330,325,2.35,.044,'sine','fx',.32);
      noise(.87,.1,590); break;
    case 'archiveEye':
      for(let j=0;j<4;j++) tone(98*Math.pow(1.5,j),123*Math.pow(1.5,j),3.35,.046,'triangle','fx',j*.27,.63);
      tone(42,74,4.26,.15,'sine','fx',0,1.2);break;
    case 'archiveBreak':
      noise(.86,.19,1040); tone(149,36,1.8,.17);
      for(let j=0;j<5;j++) tone(982-j*120,864-j*120,1.4,.042,'sine','fx',j*.088);
      break;
    case 'firstCoin':
      if (!remote) firstCoin(audio);
      break;
    case 'springOff':
    case 'touchdown':
    case 'abyssFloor':
    case 'abyssCatch':
    case 'abyssFall':
      descentCue(audio, k, slotById(e.pid)?.avatar || player, e.pid, remote);
      break;
    case 'bell0':
    case 'bell1':
    case 'bell2': {
      const pitch = [293.66, 369.99, 440][Number(k[4])];
      tone(pitch, pitch, 1.65, 0.13, 'sine');
      tone(2.01 * pitch, 2 * pitch, 0.87, 0.052, 'sine');
      tone(3.52 * pitch, 3.49 * pitch, 0.27, 0.024, 'triangle');
      break;
    }
    case 'thunder': // weather: the ambience channel
      noise(0.3, 0.16, 2200, 0, 'ambience'); // the crack, then a long roll
      noise(2.6, 0.34, 190, 0, 'ambience');
      tone(58, 28, 2.2, 0.2, 'sine', 'ambience', 0.08, 0.2);
      break;
    case 'summon':
      noise(3.5, 0.24, 200);
      tone(36, 58, 3.5, 0.26, 'sine', 'fx', 0, 0.65);
      tone(55, 83, 3.3, 0.14, 'triangle', 'fx', 0, 0.8);
      break;
    case 'summonRise':
      tone(90, 310, 1.6, 0.15, 'triangle', 'fx', 0, 0.3);
      break;
    case 'bearMourn': // a long, falling wail over a deep roar
      noise(2.6, 0.3, 480);
      tone(330, 92, 2.4, 0.2, 'sawtooth', 'fx', 0, 0.35);
      tone(247, 69, 2.6, 0.17, 'triangle', 'fx', 0.12, 0.4);
      tone(62, 30, 2.8, 0.26, 'sawtooth', 'fx', 0, 0.2);
      break;
    case 'ui':
      tone(520, 660, 0.09, 0.05, 'triangle');
      break;
    case 'palaceDoor':
      if (remote) break;
      noise(.38,.12,940);
      tone(139,86,.41,.055,'triangle');
      noise(.5,.11,323,.22);
      tone(71,51,.73,.088,'sine','fx',.24,.009);
      tone(1175,1175,1.6,.018,'sine','fx',.34,.01);
      break;
    case 'courtHarp':
    case 'courtGlass':
    case 'oathSun':
    case 'oathMoon': {
      if (remote) break;
      const vow=k.startsWith('oath'), east=k==='courtGlass'||k==='oathMoon';
      const notes=east?[261.63,392,493.88,587.33,739.99,783.99]:[196,293.66,392,493.88,587.33,783.99];
      for(const [i,f] of notes.entries()){
        const at=i*(vow?.162:.096);
        tone(f,f,1.7,.046,east?'sine':'triangle','fx',at,.011);
        tone(f*2.002,f*2.002,.84,.009,'sine','fx',at+.067,.013);
        if(vow&&i%2===0)tone(f*.498,f*.5,2,.051,'triangle','fx',at,.18);
      }
      if(vow)noise(1.6,.043,east?2400:1200);
      break;
    }
    case 'horn': // two long notes from far away
      tone(147, 150, 0.7, 0.15, 'sawtooth', 'fx', 0, 0.08);
      tone(220, 222, 1.3, 0.14, 'sawtooth', 'fx', 0.55, 0.1);
      tone(110, 111, 1.3, 0.12, 'triangle', 'fx', 0.55, 0.1);
      break;
    case 'wind':
      noise(0.9, 0.16, 1900);
      tone(240, 520, 0.8, 0.05, 'sine', 'fx', 0, 0.2);
      break;
    case 'cubCry':
      tone(760, 470, 0.5, 0.1, 'triangle', 'fx', 0, 0.06);
      tone(880, 520, 0.6, 0.09, 'triangle', 'fx', 0.55, 0.06);
      break;
    case 'spiritRise':
      for (let i = 0; i < 5; i++)
        tone(146 * [1, 1.5, 2, 2.4, 3][i], 148 * [1, 1.5, 2, 2.4, 3][i], 2.6, 0.07, 'sine', 'fx', i * 0.3, 0.6);
      noise(2.8, 0.1, 2600);
      break;
    case 'timeStops':
      tone(520, 130, 2.2, 0.12, 'sine', 'fx', 0, 0.1);
      for (let i = 0; i < 8; i++) tone(1200, 1200, 0.05, 0.05, 'square', 'fx', i * 0.5);
      break;
    case 'iceSlide':
      noise(1.4, 0.1, 5200);
      tone(900, 420, 1.1, 0.05, 'sine', 'fx', 0, 0.2);
      break;
    case 'snowBurst':
      noise(0.45, 0.2, 1200);
      break;
    case 'warning':
      tone(420, 200, 0.7, 0.1, 'triangle');
      break;
    case 'victory':
      for (let i = 0; i < 4; i++)
        tone([220, 277, 330, 440][i], [220, 277, 330, 440][i], 1.7, 0.11, 'triangle', 'fx', i * 0.16, 0.12);
      break;
  }
}
// Preload during the last two trials. No other region retains the large lossless masters.
function lastTower(playing) {
  if (helix.step < 18 || !aboard(player) || ['idle', 'cleared', 'fall'].includes(helix.mode)) {
    audio.orisonLibrary?.release();
    audio.orisonLibrary = null;
  } else if (audible()) {
    audio.orisonLibrary ??= orisonLibrary(audio, clip, lineBuffer);
    audio.orisonLibrary.prepare(!!(frontSettings.music && frontSettings.master));
  }
  if (playing && audio.orisonLibrary && !worldPaused()) {
    if (!audio.orison) hushHelix(); // Retire any outstanding boarding or wipe announcement.
    return followOrison(audio, helix, state.time);
  }
  if (audio.orison) stopOrison(audio, playing && worldPaused());
  if (!playing) audio.heldOrison = null;
  return false;
}
export function updateAudio() {
  if (!audio) return;
  const { ac } = audio,
    // Menus, conversations and the pause screen keep the sound on (the volumes can be tried out in Options, and people
    // murmur as they talk). Death silences the world, but not what a boss has to say about it: the voice channel stays. A
    // hidden window is silent (followWindow()). audio exists only once a game has started.
    alive = !state.dead,
    set = (node, level) => {
      if (node.level === level) return;
      node.level = level;
      node.gain.setTargetAtTime(level, ac.currentTime, 0.12);
    };
  set(audio.master, audible() ? MASTER * frontSettings.master : 0);
  set(audio.voice, frontSettings.voices);
  // Known before the silence below: a fight's song keeps its place while nothing is heard.
  const intense = inBattle(localSlot),
    theme = musicTheme(player.x, player.y, intense, ac.currentTime),
    helixScore = theme.startsWith('helix'),
    orison = theme === 'helixSeal' || theme === 'helixOrison' || theme === 'helixAnnihilation',
    film = theme === 'helixFall',
    closing = followLastWords(audio, film && audible() && !worldPaused() ? helix.timer : -1, clip, lineBuffer),
    speaking = lastTower(orison && alive && audible()),
    radio = helixScore && frontSettings.voices && (orison ? speaking : film ? closing : helixRadio()),
    scoreLevel = orison ? (radio && !(helix.phase === 3 && helix.morph > 0) ? 0.72 : 1) : radio ? 0.63 : 1;
  // Follow audible playback, not the caption timer. Muted lessons and raid mixes keep their normal levels.
  const guideLevel = !helixScore && frontSettings.voices && larkSpeaking() ? 0.78 : 1;
  set(audio.music, alive ? frontSettings.music * scoreLevel * guideLevel : 0);
  set(audio.fx, alive ? frontSettings.fx : 0);
  set(audio.ambience, alive && !orison ? frontSettings.ambience : 0);
  updateRaid(player, alive && audible());
  if (!alive || !audible()) {
    updateSongs(audio, theme, true);
    return restMusic();
  }
  fetchAhead(ac.currentTime);
  oceanField(audio, player.voyage);
  const below = player.voyage?.metres > 2;
  // Rain is heard where it rains (0.035: about 10 dB under the old 0.119, which sounds half as loud).
  audio.rainGain.gain.setTargetAtTime(below ? 0 : weather.rain * 0.035, ac.currentTime, 0.4);
  // The wind of the Pale Exile's snowstorms, and more softly of a boss's blizzard.
  gale(audio, below ? 0 : stormStrength(), gust());
  // The place's music, once it is yours (musicTheme(): a short way over a border it waits). A recorded song for it
  // (audio/tracks.js) replaces the generated theme while it plays.
  if (!below) evening(audio, player, tone, noise, intense);
  if (!player.voyage) breakers(audio, player, tone, noise);
  const unheard = !frontSettings.music || (helixScore && !frontSettings.master);
  if (updateSongs(audio, theme, unheard) || orison || unheard) return restMusic();
  // Schedule a little ahead, one eighth note at a time; the themes themselves are in audio/music.js.
  if (nextMusic < ac.currentTime - 0.25) nextMusic = ac.currentTime + 0.02;
  while (nextMusic < ac.currentTime + 0.12)
    nextMusic += playMusicStep(audio, Math.max(0, nextMusic - ac.currentTime), theme, intense);
}
// The generated music pauses: a song plays, or nothing is heard. It comes back with the theme of wherever the player is then.
function restMusic() {
  nextMusic = audio.ac.currentTime + 0.04;
  forgetTheme();
}
// Nobody listens to a hidden window, and the frames that would wind the sound down do not come there.
let winding = 0;
function followWindow() {
  if (!audio) return;
  const { ac, master } = audio;
  clearTimeout(winding);
  if (!document.hidden) return void ac.resume().catch(() => {});
  stopRaid();
  stopOrison(audio);
  followLastWords(audio, -1);
  master.level = 0;
  master.gain.setTargetAtTime(0, ac.currentTime, 0.04);
  winding = setTimeout(() => {
    holdSongs();
    ac.suspend().catch(() => {});
  }, 200);
}

// Runs once at startup, called by main.js.
export function setupAudio() {
  audioButton.addEventListener('pointerdown', (e) => e.stopPropagation());
  audioButton.addEventListener('click', toggleGameAudio);
  document.addEventListener('visibilitychange', followWindow);
}
