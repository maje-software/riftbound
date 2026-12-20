// Short, wordless vowel gestures for conversations. The portrait follows the same envelope as the sound.
import { audio, audioMuted } from './audio.js';
import { frontSettings } from '../ui/frontierPanel.js';

// Fundamental, syllable length and resonance shift. No spoken words or recorded greetings.
const kinds = {
  man: [152, 0.123, 1],
  'man-low': [103, 0.145, 0.87],
  'man-high': [189, 0.11, 1.07],
  'man-old': [126, 0.171, 0.91],
  woman: [231, 0.121, 1.13],
  'woman-high': [285, 0.107, 1.19],
  'woman-low': [179, 0.133, 1.05],
  'woman-old': [184, 0.166, 1.03],
  child: [329, 0.095, 1.25],
  cow: [79, 0.234, 0.73],
  seraph: [167, 0.178, 0.92],
};
const vowels = [
  [752, 1192],
  [501, 1780],
  [341, 2150],
  [532, 876],
  [386, 1004],
  [660, 1590],
];
const rate = 24000;
const tau = 2 * Math.PI;

function envelope(u) {
  if (u < 0 || u > 1) return 0;
  const k = Math.min(1, u * 5.4, (1 - u) * 2.2);
  return k * k * (3 - 2 * k);
}

// Harmonics around two changing vowel resonances give the syllables their colour.
// The same speaker keeps a register, while question endings lift and statements settle.
export function renderBabble(ac, who, length, question = false) {
  let hash = 37;
  for (const c of String(who.id || who.name || '')) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  const [pitch, pace, shift] = kinds[who.voice] || kinds.man;
  const hz = pitch * (0.94 + (hash % 17) * 0.008);
  const count = who.voice === 'cow' ? 3 : Math.min(9, 3 + Math.floor(length / 33));
  let seed = hash + length * 47;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const turns = [];
  let next = 0.012,
    last = -1;
  for (let i = 0; i < count; i++) {
    const final = i === count - 1,
      accent = i % 3 === 0;
    const len = pace * (0.81 + rand() * 0.29) * (final ? 1.32 : accent ? 1.1 : 0.89);
    const v = (last + 1 + Math.floor(rand() * (vowels.length - 1))) % vowels.length;
    last = v;
    const note = hz * (0.89 + rand() * 0.19) * (accent ? 1.16 : 1) * (final ? (question ? 1.13 : 0.87) : 1);
    turns.push({
      at: next,
      len,
      note,
      v,
      power: accent ? 1 : 0.84,
      bend: final ? (question ? 0.29 : -0.25) : rand() * 0.38 - 0.21,
    });
    next += len + 0.008 + (i % 3 === 2 ? 0.077 : 0.015 * rand());
  }
  const buffer = ac.createBuffer(1, Math.ceil(next * rate), rate);
  const samples = buffer.getChannelData(0);
  for (const { at, len, note, v, power, bend } of turns) {
    const [a, b] = vowels[v];
    // Bake one cycle per syllable and read it at a sliding pitch.
    const wave = new Float32Array(512);
    for (let h = 1; h <= Math.min(32, 4400 / note); h++) {
      const f = (h * note) / shift;
      const gain = 0.31 / h + 0.4 * Math.exp(-(((f - a) / 212) ** 2)) + 0.18 * Math.exp(-(((f - b) / 258) ** 2));
      for (let j = 0; j < wave.length; j++) wave[j] += gain * Math.sin((tau * h * j) / wave.length);
    }
    let phase = 0;
    const n = Math.floor(len * rate),
      start = Math.floor(at * rate);
    for (let i = 0; i < n; i++) {
      const u = i / n,
        env = envelope(u);
      const scoop = 1 - 0.28 * Math.max(0, 1 - u * 4) + 0.092 * Math.sin(Math.PI * u) + bend * u;
      phase += (note * scoop * wave.length) / rate;
      const value = wave[phase & 511] + (rand() - 0.5) * 0.042;
      samples[start + i] = (0.31 * env * power * value) / Math.sqrt(0.75 + value * value);
    }
  }
  return { buffer, turns };
}

let active = null;
export function hush() {
  if (!active) return;
  const { src, gain } = active;
  active = null;
  const now = src.context.currentTime;
  gain.gain.setTargetAtTime(0, now, 0.006);
  src.stop(now + 0.032);
}
export function chatter(who, length, question) {
  hush();
  if (!audio || audioMuted || !frontSettings.voices || !frontSettings.master || !length) return;
  const { ac, voice } = audio;
  const { buffer, turns } = renderBabble(ac, who, length, question);
  const src = ac.createBufferSource(),
    gain = ac.createGain();
  src.buffer = buffer;
  src.connect(gain).connect(voice);
  const start = ac.currentTime;
  active = { src, gain, start, turns };
  src.onended = () => {
    if (active?.src === src) active = null;
    src.disconnect();
    gain.disconnect();
  };
  src.start(start);
}
export function talkingMouth() {
  if (!active || audioMuted || !frontSettings.voices || !frontSettings.master) return 0;
  const t = audio.ac.currentTime - active.start;
  for (const s of active.turns) {
    if (t >= s.at && t < s.at + s.len) return envelope((t - s.at) / s.len) * s.power * (0.75 + 0.05 * s.v);
  }
  return 0;
}
