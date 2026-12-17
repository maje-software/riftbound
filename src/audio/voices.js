// Voice acting: the browser reads the lines aloud, with another voice for every kind of person. Without voices: a murmur.
// Switched off for now (VOICES_ON): conversations are text only until there is something better than computer voices.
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
export function murmur(kindName) {
  if (!audio || !volume()) return;
  const { tone } = KINDS[kindName] || KINDS.man,
    t = audio.ac.currentTime,
    o = audio.ac.createOscillator(),
    g = audio.ac.createGain(),
    f = audio.ac.createBiquadFilter();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(tone * (0.9 + Math.random() * 0.25), t);
  o.frequency.linearRampToValueAtTime(tone * (0.85 + Math.random() * 0.2), t + 0.08);
  f.type = 'bandpass';
  f.frequency.value = 500 + Math.random() * 900;
  f.Q.value = 3;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.16 * volume(), t + 0.015);
  g.gain.linearRampToValueAtTime(0, t + 0.09);
  o.connect(f).connect(g).connect(audio.master);
  o.start(t);
  o.stop(t + 0.1);
}
// Runs once at startup, called by main.js.
export function setupVoices() {
  voices();
  synth?.addEventListener?.('voiceschanged', () => (found = null));
  addEventListener('pagehide', hush);
}
