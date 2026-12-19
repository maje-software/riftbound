// Voice acting: the browser reads the lines aloud, with another voice for every kind of person. Without voices: a murmur.
// The browser voices are switched off for now (VOICES_ON); the murmur (a babble per syllable) and the greeting still play.
import { audio, audioMuted } from './audio.js';
import { frontSettings } from '../ui/frontierPanel.js';

export const VOICES_ON = false;

// who: 'm', 'f' · pitch and rate as the browser understands them (1 = normal) · tone: the murmur's frequency
const KINDS = {
  man: { who: 'm', pitch: 1, rate: 1, tone: 130 },
  'man-low': { who: 'm', pitch: 0.65, rate: 0.9, tone: 88 },
  'man-high': { who: 'm', pitch: 1.35, rate: 1.1, tone: 180 },
  'man-old': { who: 'm', pitch: 0.8, rate: 0.82, tone: 110 },
  woman: { who: 'f', pitch: 1.02, rate: 1, tone: 215 },
  'woman-low': { who: 'f', pitch: 0.75, rate: 0.92, tone: 170 },
  'woman-high': { who: 'f', pitch: 1.35, rate: 1.06, tone: 270 },
  'woman-old': { who: 'f', pitch: 0.8, rate: 0.8, tone: 180 },
  child: { who: 'f', pitch: 1.8, rate: 1.12, tone: 340 },
  cow: { who: 'm', pitch: 0.1, rate: 0.55, tone: 62 },
  seraph: { who: 'f', pitch: 0.55, rate: 0.72, tone: 150 },
};
const WOMEN =
    /zira|hazel|susan|jenny|aria|sonia|libby|samantha|karen|moira|tessa|fiona|victoria|ava|emma|michelle|natasha|clara|female|maisie|catherine|linda|heather/i,
  MEN =
    /david|mark|george|ryan|guy|thomas|daniel|alex|fred|james|christopher|eric|brian|andrew|liam|william|richard|sean|roger|steffan|\bmale/i;
let found = null;
const synth = globalThis.speechSynthesis;
function voices() {
  if (found?.length) return found;
  const all = (synth?.getVoices() || []).filter((v) => /^en/i.test(v.lang));
  // The natural ones first, British before others.
  const worth = (v) => (/natural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 1 : 0) + (/GB/i.test(v.lang) ? 1.5 : 0);
  return (found = all.sort((a, b) => worth(b) - worth(a)));
}
// The same person always gets the same voice.
function voiceFor(kind, name) {
  const test = kind.who === 'f' ? WOMEN : MEN,
    fits = voices().filter((v) => test.test(v.name)),
    list = (fits.length ? fits : voices()).slice(0, 4);
  let n = 0;
  for (const c of name) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return list[n % list.length];
}
const volume = () => (!VOICES_ON || audioMuted ? 0 : (frontSettings.voices ?? 0.8));
export const voicesWork = () => voices().length > 0;

// Says a text. onWord(index) tells which letter is being spoken, where the browser knows it.
let current = null;
export function speak(text, kindName, name = '', { onWord, onEnd } = {}) {
  hush();
  const kind = KINDS[kindName] || KINDS.man,
    spoken = text.replace(/[“”()]/g, ' ').replace(/…/g, '... ');
  if (!volume() || !/[a-z0-9]/i.test(spoken)) return false;
  if (!synth || !voices().length) return false;
  const u = new SpeechSynthesisUtterance(spoken),
    v = voiceFor(kind, name);
  u.voice = v;
  u.lang = v.lang;
  u.pitch = kind.pitch;
  u.rate = kind.rate;
  u.volume = volume();
  u.onboundary = (e) => current === u && onWord?.(e.charIndex);
  u.onend = () => {
    if (current === u) {
      current = null;
      onEnd?.();
    }
  };
  current = u;
  synth.speak(u);
  return true;
}
export function hush() {
  current = null;
  if (synth?.speaking || synth?.pending) synth.cancel();
}
export const speaking = () => !!current && !!synth?.speaking;
// One syllable of the murmur that stands in for a voice.
// The murmur is not a computer voice, so it plays even while VOICES_ON is false: a soft babble in the speaker's
// register, one syllable at a time, shaped like vowels (two formant filters) and falling towards the end of a sentence.
// The murmur and the greeting go through the voice channel (audio/audio.js), whose volume is the Voices setting.
const murmurVolume = () => (audioMuted || !frontSettings.voices ? 0 : 1);
const VOWELS = [
  [730, 1090], // a
  [530, 1840], // e
  [390, 1990], // i
  [570, 840], // o
  [440, 1020], // u
];
// fall: 0 in the middle of a sentence, up to 1 on its last syllables (the pitch drops), ask: a question (it rises).
export function murmur(kindName, { fall = 0, ask = false, stress = false } = {}) {
  if (!audio || !murmurVolume() || audio.ac.currentTime < quietUntil) return;
  const { tone } = KINDS[kindName] || KINDS.man,
    { ac } = audio,
    t = ac.currentTime,
    len = 0.07 + Math.random() * 0.035 + (stress ? 0.03 : 0),
    [f1, f2] = VOWELS[(Math.random() * VOWELS.length) | 0],
    lift = tone > 200 ? 1.15 : 1,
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
  const v = 0.075 * murmurVolume();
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
}
// A small sound as a conversation starts: a soft two-note chime, then the speaker's "hm?" in their register.
const clips = new Map();
let quietUntil = 0,
  lastGreeting = '',
  lastAt = -9,
  greetingSource = null;
function sayHello(kind, id) {
  const { ac } = audio;
  if (kind === 'cow' || kind === 'seraph' || (lastGreeting === id && ac.currentTime - lastAt < 12)) return;
  lastAt = ac.currentTime;
  lastGreeting = id;
  const tone = kind === 'child' ? 4 : kind?.startsWith('woman') ? 2 : kind === 'man-old' ? 3 : kind === 'man-low' ? 0 : 1;
  const file = 'hello-' + tone + '-' + Math.floor(Math.random() * 3);
  const src = globalThis.__riftArt?.[file] || 'assets/' + file + '.mp3';
  if (!clips.has(file))
    clips.set(
      file,
      fetch(src)
        .then((r) => r.arrayBuffer())
        .then((b) => ac.decodeAudioData(b)),
    );
  quietUntil = ac.currentTime + 1;
  clips
    .get(file)
    .then((buffer) => {
      if (lastGreeting !== id || audioMuted || ac.currentTime - lastAt > 1.5) return;
      greetingSource?.stop();
      greetingSource = ac.createBufferSource();
      greetingSource.buffer = buffer;
      greetingSource.connect(audio.voice);
      greetingSource.start();
      quietUntil = ac.currentTime + buffer.duration + 0.12;
    })
    .catch(() => {
      quietUntil = 0;
      clips.delete(file);
    });
}
export function greet(kindName, id) {
  if (!audio || !murmurVolume()) return;
  sayHello(kindName, id);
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
    g.gain.linearRampToValueAtTime(0.028 * murmurVolume(), t + when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + when + 0.5);
    o.connect(g).connect(audio.voice);
    o.start(t + when);
    o.stop(t + when + 0.55);
    o.onended = () => g.disconnect();
  }
  setTimeout(() => murmur(kindName, { stress: true, ask: true, fall: 1 }), 120);
}
// Runs once at startup, called by main.js.
export function setupVoices() {
  voices();
  synth?.addEventListener?.('voiceschanged', () => (found = null));
  addEventListener('pagehide', hush);
}
