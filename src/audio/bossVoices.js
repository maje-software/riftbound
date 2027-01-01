// Recorded boss lines and NPC greetings, fetched on first use or shortly before it.
import { audible, audio } from './audio.js';

const clips = new Map(); // file -> promise of a decoded buffer
const ready = new Map(); // file -> that buffer
const speaking = new Map(); // who -> the line being heard. One at a time: a new one cuts off the one before it.
const asked = new Map(); // who -> { file, at }: the last line asked for
// file: in assets, without .mp3. An offline build carries the same files inside (__riftArt).
const url = (file) =>
  globalThis.__riftArt?.[file.replace('/', '-')] || (import.meta.env?.BASE_URL || './') + 'assets/' + file + '.mp3';
export function clip(file) {
  if (!clips.has(file))
    clips.set(
      file,
      fetch(url(file))
        .then((r) => r.arrayBuffer())
        .then((data) => audio.ac.decodeAudioData(data))
        .then((buffer) => (ready.set(file, buffer), buffer))
        .catch(() => (clips.delete(file), null)), // a hiccup of the network: the next time asks again
    );
  return clips.get(file);
}
// The numbered lines file0, file1 ... of somebody who may speak soon.
export function prepareLines(file, n, first = 0) {
  for (let i = first; i < first + n; i++) clip(file + i);
}
export const lineBuffer = (file) => ready.get(file);
export const lineReady = (file) => ready.has(file);
export function hushHelix() {
  if (asked.get('boss')?.file?.startsWith('voice/helix-')) hushVoice('boss');
}
// Lower the score only during a playing call. The Annihilation introduction leaves space in the recording itself.
export function helixRadio() {
  const file = asked.get('boss')?.file;
  return speaking.has('boss') && file?.startsWith('voice/helix-') && file !== 'voice/helix-phase3';
}
export const larkSpeaking = () => speaking.has('lark');
function stopLine(who) {
  try {
    speaking.get(who)?.stop();
  } catch (_) {}
  speaking.delete(who);
}
export function hushVoice(who) {
  asked.delete(who); // Cancel an outstanding decode as well as a playing line.
  stopLine(who);
}
export function say(who, file, level = 0.9, channel = 'voice') {
  if (!audible()) return;
  const line = { file, at: audio.ac.currentTime },
    last = asked.get(who);
  if (last?.file === file && line.at - last.at < 0.5) return; // the same line reported for two players
  asked.set(who, line);
  clip(file).then((buffer) => {
    if (!buffer || !audible() || asked.get(who) !== line) return;
    // The guide can wait for replay. Never let a late download talk over a
    // live greeting, a boss cue or a death, or let the guide mask one.
    if (who === 'lark') {
      if (speaking.size) return;
    } else if (asked.has('lark')) hushVoice('lark');
    stopLine(who);
    const s = audio.ac.createBufferSource(),
      g = audio.ac.createGain();
    s.buffer = buffer;
    g.gain.value = level;
    s.connect(g).connect(audio[channel]);
    s.onended = () => {
      if (speaking.get(who) === s) speaking.delete(who);
      g.disconnect();
    };
    speaking.set(who, s);
    s.start();
  });
}
// key: a file in assets/voice, such as 'vaelrath-burn'.
export const playBossVoice = (key) => say('boss', 'voice/' + key);
