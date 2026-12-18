// Synthesised music and sounds, voice lines, mute.
import { player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { dungeon, dungeonInside } from '../encounters/dungeon.js';
import { encounterActive } from '../encounters/rules.js';
import { weather } from '../render/weather.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { regionWeights, regions } from '../world/regions.js';

let natureVoiceAudio = null;
export function playNatureVoice(i) {
  if (audioMuted) return;
  try {
    if (natureVoiceAudio) natureVoiceAudio.pause();
    natureVoiceAudio = new Audio(
      globalThis.__riftArt?.['nature-voice-' + i] || (import.meta.env?.BASE_URL || './') + 'assets/nature-voice-' + i + '.mp3',
    );
    natureVoiceAudio.volume = Math.min(0.85, frontSettings.fx);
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
  g.gain.value = i === 7 ? 1.05 : i === 6 ? 0.95 : 0.78;
  s.connect(g);
  g.connect(audio.fx);
  s.onended = () => {
    if (bloodVoiceSource === s) bloodVoiceSource = null;
    s.disconnect();
    g.disconnect();
  };
  s.start();
}
// Original procedural soundtrack and short synthesized effects. No downloads or audio assets.
export let audio = null,
  audioMuted = false,
  nextMusic = 0,
  musicBeat = 0,
  lastHitSound = -10,
  voices = 0;
const audioButton = document.getElementById('soundToggle');
export function initAudio() {
  try {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC(),
        master = ac.createGain(),
        music = ac.createGain(),
        fx = ac.createGain(),
        rainGain = ac.createGain();
      master.gain.value = 0;
      music.gain.value = 0.38;
      fx.gain.value = 0.56;
      rainGain.gain.value = 0;
      music.connect(master);
      fx.connect(master);
      rainGain.connect(master);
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
      audio = { ac, master, music, fx, rainGain, buffer };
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
  audioButton.textContent = audioMuted ? '♪ AUDIO OFF · M' : '♪ AUDIO ON · M';
  if (audio) audio.master.gain.setTargetAtTime(audioMuted ? 0 : 0.65, audio.ac.currentTime, 0.035);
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
function noise(dur, vol, cutoff = 500, when = 0) {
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
  g.connect(audio.fx);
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
    case 'thunder':
      noise(0.3, 0.16, 2200); // the crack, then a long roll
      noise(2.6, 0.34, 190);
      tone(58, 28, 2.2, 0.2, 'sine', 'fx', 0.08, 0.2);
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
let audioRegionMix = null;
export function updateAudio() {
  if (!audio) return;
  const { ac } = audio,
    playing = state.started && !state.talentsPaused && !state.dead && !state.won && !document.hidden;
  const target = playing && !audioMuted ? 0.65 : 0;
  if (audio.target !== target) {
    audio.target = target;
    audio.master.gain.setTargetAtTime(target, ac.currentTime, 0.12);
  }
  if (!playing || audioMuted) {
    nextMusic = ac.currentTime + 0.04;
    return;
  }
  // Rain is heard where it rains.
  audio.rainGain.gain.setTargetAtTime(weather.rain * 0.17 * frontSettings.fx, ac.currentTime, 0.4);
  const bloodIntense = blood.state === 'summoning' || blood.state === 'fighting',
    intense =
      bloodIntense ||
      (dungeonInside(player.x, player.y) && ['trash', 'boss'].includes(dungeon.mode)) ||
      encounterActive('blood', 'dungeon');
  if (nextMusic > ac.currentTime + 0.12) return;
  if (nextMusic < ac.currentTime - 0.25) nextMusic = ac.currentTime + 0.02;
  const weights = regionWeights(player.x, player.y);
  if (!audioRegionMix) audioRegionMix = weights;
  else audioRegionMix = audioRegionMix.map((v, i) => v + (weights[i] - v) * 0.18);
  const total = audioRegionMix.reduce((a, b) => a + b, 0) || 1,
    theme = {
      beat: regions.reduce((a, r, i) => a + r.beat * audioRegionMix[i], 0) / total,
      roots: [0, 1, 2, 3].map((k) =>
        Math.exp(regions.reduce((a, r, i) => a + Math.log(r.roots[k]) * audioRegionMix[i], 0) / total),
      ),
    },
    beat = bloodIntense ? 0.29 : intense ? 0.36 : theme.beat,
    when = Math.max(0, nextMusic - ac.currentTime),
    step = musicBeat++ % 16,
    roots = dungeonInside(player.x, player.y)
      ? [65.4, 73.4, 82.4, 55]
      : bloodIntense
        ? [41.2, 43.65, 58.27, 38.89]
        : intense
          ? [55, 51.91, 46.25, 58.27]
          : theme.roots,
    root = roots[Math.floor(step / 4)];
  if (step % 4 === 0) {
    tone(root, root, beat * 4.5, 0.22, 'sine', 'music', when, 0.24);
    tone(root * 1.498, root * 1.498, beat * 4, 0.075, 'triangle', 'music', when, 0.4);
    tone(root * 2.006, root * 2.006, beat * 4, 0.055, 'sine', 'music', when, 0.35);
  }
  if (intense) {
    tone(step % 2 ? root * 2 : root * 1.01, root * 0.5, beat * 0.9, 0.2, 'triangle', 'music', when, 0.025);
    if (step % 2 === 0) tone(78, 32, 0.25, 0.19, 'sine', 'music', when);
  } else if (step % 2 === 1) {
    const n = root * [2, 3, 2.67, 4][(step >> 1) % 4];
    tone(n, n * 0.997, 1.2, 0.055, 'sine', 'music', when, 0.12);
  }
  nextMusic += beat;
}
export function setBloodVoiceSource(v) {
  return (bloodVoiceSource = v);
}

// Runs once at startup, called by main.js.
export function setupAudio() {
  audioButton.addEventListener('pointerdown', (e) => e.stopPropagation());
  audioButton.addEventListener('click', toggleGameAudio);
}
