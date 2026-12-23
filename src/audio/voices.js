// The wordless voice of conversations: one short blip per syllable in the speaker's register, and a chime as a talk opens.
import { hushVoice, say } from './bossVoices.js';
import { audible, audio } from './audio.js';
import { frontSettings } from '../save/settings.js';

// The blip's frequency for every kind of person. The words themselves stay on screen.
const TONES = {
  man: 185,
  'man-low': 130,
  'man-high': 250,
  'man-old': 160,
  woman: 300,
  'woman-low': 240,
  'woman-high': 370,
  'woman-old': 255,
  child: 450,
  cow: 62,
  seraph: 150,
};
// Two resonances per vowel (a, e, i, o, u) give each blip its colour.
const VOWELS = [
  [730, 1090],
  [530, 1840],
  [390, 1990],
  [570, 840],
  [440, 1020],
];
// The blips go through the voice channel (audio/audio.js), whose volume is the Voices setting.
const heard = () => audible() && !!frontSettings.voices && !!frontSettings.master;
let spoke = null, // the last blip: { at, len, power }, for the portrait's mouth
  hello = 0;

// One syllable. fall: 0 in the middle of a sentence, up to 1 on its last syllables (the pitch drops);
// ask: a question (it rises instead); stress: a capital letter.
export function murmur(kindName, { fall = 0, ask = false, stress = false } = {}) {
  if (!heard()) return;
  const tone = TONES[kindName] || TONES.man,
    { ac } = audio,
    t = ac.currentTime,
    len = 0.07 + Math.random() * 0.035 + (stress ? 0.03 : 0),
    [f1, f2] = VOWELS[(Math.random() * VOWELS.length) | 0],
    lift = tone > 280 ? 1.15 : 1,
    base = tone * (0.95 + Math.random() * 0.12) * (ask ? 1 + fall * 0.25 : 1 - fall * 0.18) * (stress ? 1.08 : 1),
    o = ac.createOscillator(),
    vib = ac.createOscillator(),
    vibDepth = ac.createGain(),
    a = ac.createBiquadFilter(),
    b = ac.createBiquadFilter(),
    mixA = ac.createGain(),
    mixB = ac.createGain(),
    g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(base, t);
  o.frequency.linearRampToValueAtTime(base * (ask ? 1.06 : 0.94), t + len);
  vib.frequency.value = 6;
  vibDepth.gain.value = base * 0.015;
  vib.connect(vibDepth).connect(o.frequency);
  for (const [f, freq, q] of [
    [a, f1 * lift, 7],
    [b, f2 * lift, 9],
  ]) {
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
  }
  mixA.gain.value = 1;
  mixB.gain.value = 0.55;
  o.connect(a).connect(mixA).connect(g);
  o.connect(b).connect(mixB).connect(g);
  const v = 0.32; // 0.075 could barely be heard with Voices at 100 %
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.012);
  g.gain.setValueAtTime(v * 0.8, t + len * 0.6);
  g.gain.linearRampToValueAtTime(0, t + len);
  g.connect(audio.voice);
  o.start(t);
  vib.start(t);
  o.stop(t + len + 0.02);
  vib.stop(t + len + 0.02);
  o.onended = () => g.disconnect();
  spoke = { at: t, len: len * 1.3, power: stress ? 1 : 0.8 };
}

// These speakers have an opening sound of their own. Replies keep the normal chime and blips.
const greetings = new Set(['ferrix', 'odo', 'drowned', 'hush', 'thirdcub', 'ninth']);
export function greet(kindName, openingId) {
  if (greetings.has(openingId)) {
    if (frontSettings.fx && frontSettings.master) say('greeting', 'voice/npc-' + openingId, 1, 'fx');
    return;
  }
  if (!heard()) return;
  const { ac } = audio,
    t = ac.currentTime;
  for (const [freq, when] of [
    [660, 0],
    [990, 0.07],
  ]) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = 'triangle';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t + when);
    g.gain.linearRampToValueAtTime(0.08, t + when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + when + 0.5);
    o.connect(g).connect(audio.voice);
    o.start(t + when);
    o.stop(t + when + 0.55);
    o.onended = () => g.disconnect();
  }
  clearTimeout(hello);
  hello = setTimeout(() => murmur(kindName, { stress: true, ask: true, fall: 1 }), 120);
}

// The speaker falls silent (a blip is too short to need cutting off).
export function hush() {
  hushVoice('greeting');
  clearTimeout(hello);
  spoke = null;
}

// How far the portrait's mouth is open, 0 to 1: it follows the blips.
export function talkingMouth() {
  if (!spoke || !heard()) return 0;
  const u = (audio.ac.currentTime - spoke.at) / spoke.len;
  return u < 0 || u > 1 ? 0 : Math.sin(Math.PI * u) * spoke.power;
}
