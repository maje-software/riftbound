// Recorded lines of the bosses that speak: fetched on first use, one at a time, through the voice channel.
import { audio, audioMuted } from './audio.js';

const clips = new Map(); // key -> promise of a decoded buffer
let source = null,
  last = '',
  lastAt = 0;
const url = (key) =>
  globalThis.__riftArt?.['voice-' + key] || (import.meta.env?.BASE_URL || './') + 'assets/voice/' + key + '.mp3';
function clip(key) {
  if (!clips.has(key))
    clips.set(
      key,
      fetch(url(key))
        .then((r) => r.arrayBuffer())
        .then((data) => audio.ac.decodeAudioData(data))
        .catch(() => null),
    );
  return clips.get(key);
}
// Fetch a fight's lines ahead of its first word.
export function prepareBossVoice(keys) {
  if (audio) for (const key of keys) clip(key);
}
// key: a file in assets/voice, such as 'vaelrath-burn'. A new line cuts off the one before it.
export function playBossVoice(key) {
  if (!audio || audioMuted) return;
  const now = audio.ac.currentTime;
  if (key === last && now - lastAt < 0.5) return; // the same line reported for two players
  last = key;
  lastAt = now;
  clip(key).then((buffer) => {
    if (!buffer || !audio || audioMuted || last !== key) return;
    silenceBossVoice();
    const s = audio.ac.createBufferSource(),
      g = audio.ac.createGain();
    s.buffer = buffer;
    g.gain.value = 0.9;
    s.connect(g).connect(audio.voice);
    s.onended = () => {
      if (source === s) source = null;
      g.disconnect();
    };
    source = s;
    s.start();
  });
}
export function silenceBossVoice() {
  if (!source) return;
  try {
    source.stop();
  } catch (_) {}
  source = null;
}
