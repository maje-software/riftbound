// Synthesised sounds, voice lines, mute; the sound channels and their volumes; schedules the music (themes: audio/music.js,
import { prettyKey } from '../ui/bindings.js';
// recorded songs: audio/tracks.js).
import { player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { dungeon, dungeonInside } from '../encounters/dungeon.js';
import { encounterActive } from '../encounters/rules.js';
import { weather } from '../render/weather.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { musicTheme, playMusicStep } from './music.js';
import { updateSongs } from './tracks.js';

let natureVoiceAudio = null;
export function playNatureVoice(i) {
  if (audioMuted) return;
  try {
    if (natureVoiceAudio) natureVoiceAudio.pause();
    natureVoiceAudio = new Audio(
      globalThis.__riftArt?.['nature-voice-' + i] || (import.meta.env?.BASE_URL || './') + 'assets/nature-voice-' + i + '.mp3',
    );
    natureVoiceAudio.volume = Math.min(1, frontSettings.master * frontSettings.voices * 0.7);
    natureVoiceAudio.play().catch(() => {});
  } catch (_) {}
}
export function playBloodScreech() {
  playBloodVoiceNow(5);
  noise(1.4, 0.14, 950);
  tone(58, 29, 1.5, 0.18, 'sine');
}
const bloodVoiceData = Array.from(
  { length: 8 },
  (_, i) => globalThis.__riftArt?.['blood-voice-' + i] || `assets/blood-voice-${i}.mp3`,
);
const bloodVoiceBuffers = [];
export let bloodVoiceLoading = false,
  bloodVoiceSource = null;
function loadBloodVoices() {
  if (!audio || bloodVoiceLoading) return;
  bloodVoiceLoading = true;
  bloodVoiceData.forEach((url, i) => {
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((buf) => audio.ac.decodeAudioData(buf))
      .then((b) => (bloodVoiceBuffers[i] = b))
      .catch(() => {});
  });
}
export function playBloodVoiceNow(i) {
  if (!audio || audioMuted) return;
  const b = bloodVoiceBuffers[i];
  if (!b) {
    if (i === 7) {
      noise(2.2, 0.2, 140);
      tone(48, 29, 1.6, 0.13, 'sine');
    } else playSfx('roar');
    return;
  }
  const s = audio.ac.createBufferSource(),
    g = audio.ac.createGain();
  if (i !== 5) {
    if (bloodVoiceSource)
      try {
        bloodVoiceSource.stop();
      } catch (_) {}
    bloodVoiceSource = s;
  }
  s.buffer = b;
  g.gain.value = (i === 7 ? 1.05 : i === 6 ? 0.95 : 0.78) * 0.7;
  s.connect(g);
  g.connect(audio.voice);
  s.onended = () => {
    if (bloodVoiceSource === s) bloodVoiceSource = null;
    s.disconnect();
    g.disconnect();
  };
  s.start();
}
// Procedural soundtrack and short synthesized effects (recorded songs: audio/tracks.js).
const MASTER = 0.65; // the master volume at 100 %
export let audio = null,
  audioMuted = false,
  nextMusic = 0,
  lastHitSound = -10,
  voices = 0;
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
      music.connect(master);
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
      audio = { ac, master, music, fx, voice, ambience, rainGain, buffer };
      loadBloodVoices();
      nextMusic = ac.currentTime + 0.03;
    }
    if (audio.ac.state === 'suspended') audio.ac.resume().catch(() => {});
  } catch (e) {
    audioButton.textContent = 'AUDIO UNAVAILABLE';
  }
}
export function toggleGameAudio() {
  audioMuted = !audioMuted;
  if (audioMuted && natureVoiceAudio) natureVoiceAudio.pause();
  if (!audioMuted) initAudio();
  audioButton.textContent = (audioMuted ? '♪ AUDIO OFF · ' : '♪ AUDIO ON · ') + prettyKey('n');
  if (audio) audio.master.gain.setTargetAtTime(audioMuted ? 0 : MASTER * frontSettings.master, audio.ac.currentTime, 0.035);
}
function tone(freq, end, dur, vol, type = 'sine', bus = 'fx', when = 0, attack = 0.025) {
  if (!audio || audioMuted || voices >= 40) return;
  const { ac } = audio,
    t = ac.currentTime + when,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, freq), t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(attack, dur * 0.35));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(audio[bus]);
  voices++;
  o.onended = () => {
    o.disconnect();
    g.disconnect();
    voices--;
  };
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(dur, vol, cutoff = 500, when = 0, bus = 'fx') {
  if (!audio || audioMuted || voices >= 40) return;
  const { ac } = audio,
    t = ac.currentTime + when,
    b = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  b.buffer = audio.buffer;
  b.loop = true;
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.025);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  b.connect(f);
  f.connect(g);
  g.connect(audio[bus]);
  voices++;
  b.onended = () => {
    b.disconnect();
    f.disconnect();
    g.disconnect();
    voices--;
  };
  b.start(t);
  b.stop(t + dur + 0.01);
}
export function playSfx(k) {
  if (!audio || audioMuted) return;
  switch (k) {
    case 'bell0':
    case 'bell1':
    case 'bell2': {
      const pitch = [293.66, 369.99, 440][Number(k[4])];
      tone(pitch, pitch, 1.65, 0.13, 'sine');
      tone(2.01 * pitch, 2 * pitch, 0.87, 0.052, 'sine');
      tone(3.52 * pitch, 3.49 * pitch, 0.27, 0.024, 'triangle');
      break;
    }
    case 'icegrind':
      noise(0.19, 0.045, 1500);
      tone(86, 112, 0.17, 0.035, 'sawtooth');
      tone(173, 135, 0.15, 0.022, 'triangle');
      break;
    case 'iceslash':
      noise(0.16, 0.14, 2900);
      tone(820, 180, 0.19, 0.095, 'triangle');
      break;
    case 'hit':
      if (state.time - lastHitSound < 0.09) return;
      lastHitSound = state.time;
      tone(165, 65, 0.12, 0.13, 'triangle');
      break;
    case 'ember':
      tone(280, 80, 0.23, 0.17, 'sawtooth');
      break;
    case 'frost':
      noise(0.35, 0.18, 3400);
      tone(960, 290, 0.48, 0.11, 'triangle');
      break;
    case 'storm':
      noise(0.65, 0.25, 850);
      tone(90, 32, 0.7, 0.2, 'sine');
      break;
    case 'heal':
    case 'loot':
      for (let i = 0; i < 3; i++) tone(330 * 2 ** (i / 4), 330 * 2 ** (i / 4), 0.28, 0.1, 'sine', 'fx', i * 0.065);
      break;
    case 'dash':
    case 'void':
      noise(0.25, 0.13, 1700);
      tone(180, 55, 0.3, 0.12, 'triangle');
      break;
    case 'kill':
      tone(220, 52, 0.35, 0.14, 'triangle');
      break;
    case 'hurt':
      noise(0.18, 0.22, 900);
      tone(95, 35, 0.23, 0.18, 'sine');
      break;
    case 'thunder': // weather: the ambience channel
      noise(0.3, 0.16, 2200, 0, 'ambience'); // the crack, then a long roll
      noise(2.6, 0.34, 190, 0, 'ambience');
      tone(58, 28, 2.2, 0.2, 'sine', 'ambience', 0.08, 0.2);
      break;
    case 'slam':
      noise(0.2, 0.16, 420);
      tone(120, 42, 0.22, 0.15, 'triangle');
      break;
    case 'meteor':
      noise(0.9, 0.34, 380);
      tone(95, 26, 0.9, 0.26, 'sine');
      break;
    case 'raise':
      noise(0.6, 0.1, 700);
      tone(70, 190, 0.7, 0.14, 'sawtooth', 'fx', 0, 0.25);
      break;
    case 'wave':
      tone(110, 85, 0.55, 0.12, 'triangle');
      tone(155, 110, 0.7, 0.08, 'sawtooth');
      break;
    case 'summon':
      noise(3.5, 0.24, 200);
      tone(36, 58, 3.5, 0.26, 'sine', 'fx', 0, 0.65);
      tone(55, 83, 3.3, 0.14, 'triangle', 'fx', 0, 0.8);
      break;
    case 'summonRise':
      tone(90, 310, 1.6, 0.15, 'triangle', 'fx', 0, 0.3);
      break;
    case 'roar':
      noise(1.6, 0.3, 450);
      tone(75, 31, 1.6, 0.23, 'sawtooth', 'fx', 0, 0.1);
      tone(110, 40, 1.35, 0.14, 'triangle');
      break;
    case 'bearRoar':
      noise(1.3, 0.34, 620);
      tone(120, 44, 1.2, 0.24, 'sawtooth', 'fx', 0, 0.06);
      tone(84, 36, 1.4, 0.2, 'square', 'fx', 0.05, 0.1);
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
    case 'spiritRoar':
      noise(1.5, 0.24, 1500);
      tone(190, 62, 1.5, 0.2, 'sawtooth', 'fx', 0, 0.06);
      tone(380, 128, 1.7, 0.1, 'sine', 'fx', 0.04, 0.1);
      break;
    case 'chain':
      for (let i = 0; i < 5; i++) tone(1500 - i * 130, 900 - i * 60, 0.12, 0.06, 'square', 'fx', i * 0.06);
      noise(0.4, 0.12, 3800);
      break;
    case 'timeStops':
      tone(520, 130, 2.2, 0.12, 'sine', 'fx', 0, 0.1);
      for (let i = 0; i < 8; i++) tone(1200, 1200, 0.05, 0.05, 'square', 'fx', i * 0.5);
      break;
    case 'deepFreeze':
      noise(1, 0.34, 5200);
      tone(1800, 200, 0.9, 0.12, 'triangle');
      tone(70, 28, 1, 0.22, 'sine');
      break;
    case 'iceSpike':
      noise(0.28, 0.2, 4200);
      tone(1250, 340, 0.3, 0.1, 'triangle');
      tone(140, 50, 0.3, 0.14, 'sine');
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
    case 'impact':
      noise(0.55, 0.23, 260);
      tone(76, 28, 0.55, 0.19, 'sine');
      break;
    case 'victory':
      for (let i = 0; i < 4; i++)
        tone([220, 277, 330, 440][i], [220, 277, 330, 440][i], 1.7, 0.11, 'triangle', 'fx', i * 0.16, 0.12);
      break;
  }
}
export function updateAudio() {
  if (!audio) return;
  const { ac } = audio,
    // Menus, conversations and the pause screen keep the sound on (the volumes can be tried out in Options, and people
    // murmur as they talk); death, the end and a hidden window silence it. (audio exists only once a game has started.)
    playing = !state.dead && !state.won && !document.hidden;
  const target = playing && !audioMuted ? MASTER * frontSettings.master : 0;
  if (audio.target !== target) {
    audio.target = target;
    audio.master.gain.setTargetAtTime(target, ac.currentTime, 0.12);
  }
  audio.music.gain.value = frontSettings.music;
  audio.fx.gain.value = frontSettings.fx;
  audio.voice.gain.value = frontSettings.voices;
  audio.ambience.gain.value = frontSettings.ambience;
  if (!playing || audioMuted) {
    updateSongs(audio, musicTheme(player.x, player.y, false, ac.currentTime), true);
    nextMusic = ac.currentTime + 0.04;
    return;
  }
  // Rain is heard where it rains (0.035: about 10 dB under the old 0.119, which sounds half as loud).
  audio.rainGain.gain.setTargetAtTime(weather.rain * 0.035, ac.currentTime, 0.4);
  const bloodIntense = blood.state === 'summoning' || blood.state === 'fighting',
    intense =
      bloodIntense ||
      (dungeonInside(player.x, player.y) && ['trash', 'boss'].includes(dungeon.mode)) ||
      encounterActive('blood', 'dungeon');
  // The place's music, once it is yours (musicTheme(): a short way over a border it waits). A recorded song for it
  // (audio/tracks.js) replaces the generated theme while it plays.
  const theme = musicTheme(player.x, player.y, intense, ac.currentTime);
  if (updateSongs(audio, theme, false)) {
    nextMusic = ac.currentTime + 0.04;
    return;
  }
  // Schedule a little ahead, one eighth note at a time; the themes themselves are in audio/music.js.
  if (nextMusic < ac.currentTime - 0.25) nextMusic = ac.currentTime + 0.02;
  while (nextMusic < ac.currentTime + 0.12)
    nextMusic += playMusicStep(audio, Math.max(0, nextMusic - ac.currentTime), theme, intense);
}
export function setBloodVoiceSource(v) {
  return (bloodVoiceSource = v);
}

// Runs once at startup, called by main.js.
export function setupAudio() {
  audioButton.addEventListener('pointerdown', (e) => e.stopPropagation());
  audioButton.addEventListener('click', toggleGameAudio);
}
