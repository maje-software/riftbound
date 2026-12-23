// Recorded lines of the bosses that speak: fetched on first use, or a little before (prepareLines()), through the voice channel.
import { audible, audio } from './audio.js';

const clips = new Map(); // file -> promise of a decoded buffer
const ready = new Map(); // file -> that buffer
const speaking = new Map(); // who -> the line being heard. One at a time: a new one cuts off the one before it.
const asked = new Map(); // who -> { file, at }: the last line asked for
// file: in assets, without .mp3. An offline build carries the same files inside (__riftArt).
const url = (file) =>
  globalThis.__riftArt?.[file.replace('voice/', 'voice-')] || (import.meta.env?.BASE_URL || './') + 'assets/' + file + '.mp3';
function clip(file) {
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
export function prepareLines(file, n) {
  for (let i = 0; i < n; i++) clip(file + i);
}
export const lineReady = (file) => ready.has(file);
export function hushVoice(who) {
  try {
    speaking.get(who)?.stop();
  } catch (_) {}
  speaking.delete(who);
}
export function say(who, file, level = 0.9) {
  if (!audible()) return;
  const line = { file, at: audio.ac.currentTime },
    last = asked.get(who);
  if (last?.file === file && line.at - last.at < 0.5) return; // the same line reported for two players
  asked.set(who, line);
  clip(file).then((buffer) => {
    if (!buffer || !audible() || asked.get(who) !== line) return;
    hushVoice(who);
    const s = audio.ac.createBufferSource(),
      g = audio.ac.createGain();
    s.buffer = buffer;
    g.gain.value = level;
    s.connect(g).connect(audio.voice);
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
