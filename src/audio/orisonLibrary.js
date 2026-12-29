// The last tower alone needs these buffers. Decode the authored sample rate, even on 44.1 kHz hardware.
import { blows, underSeal } from './underSeal.js';
import { address } from '../world/helix.js';
import { helixSound } from './helix.js';
import { synthNoise, synthTone } from './synthesis.js';

export const rate = 48000;
export const frames = { awakening: 3100800, calculation: 17280000, warning: 208800, annihilation: 8320000 };
const spells = { knock: 0.9, knock2: 1.1, knock3: 0.94, lift: 1.9, shift: 1.3, thunder: 2.4 };
const recording = (key) => 'voice/helix-' + key;
const calls = [...address.map((_, i) => 'throne' + i), 'boss6', 'phase1', 'phase2', 'phase3', 'critical'];

// Render the exact same synth patches as playSfx. This makes even the tail of a knock seekable on resume.
async function effect(key, buffer) {
  const ac = new OfflineAudioContext(1, Math.round(spells[key] * rate), rate);
  const blow = blows.indexOf(key);
  const mix = { ac, buffer, fx: ac.destination };
  helixSound(
    blow < 0 ? 'helix-' + key : 'helix-knock',
    (...args) => synthTone(mix, null, ...args),
    (...args) => synthNoise(mix, null, ...args),
  );
  const rendered = await ac.startRendering();
  return blow < 0 ? rendered : underSeal(rendered, blow);
}

async function master(key, signal) {
  const file = 'orison-' + key + '.flac';
  const embedded = globalThis.__riftArt?.['music-' + file];
  let bytes;
  if (embedded && Uint8Array.fromBase64) {
    // Avoid copying the complete portable recording into the browser's URL parser.
    bytes = Uint8Array.fromBase64(embedded.slice(embedded.indexOf(',') + 1)).buffer;
  } else {
    const url = embedded || (import.meta.env?.BASE_URL || './') + 'assets/music/' + file;
    const response = await fetch(url, { signal, priority: key === 'warning' || key === 'awakening' ? 'high' : 'low' });
    if (!response.ok) throw Error(file + ' HTTP ' + response.status);
    bytes = await response.arrayBuffer();
  }
  if (signal.aborted) return;
  const buffer = await new OfflineAudioContext(2, 1, rate).decodeAudioData(bytes);
  if (buffer.numberOfChannels !== 2 || buffer.sampleRate !== rate || buffer.length !== frames[key])
    throw Error(file + ' decoded with an incorrect channel count or length');
  return buffer;
}

// Loading never starts playback. Retiring a visit invalidates even a decode already running in the browser.
export function orisonLibrary(audio, clip, lineBuffer) {
  const buffers = new Map(),
    loading = new Set(),
    retryAt = new Map();
  const controller = new AbortController();
  const { signal } = controller;
  function load(key, request) {
    if (buffers.has(key) || loading.has(key) || audio.ac.currentTime < retryAt.get(key)) return;
    loading.add(key);
    request()
      .then((buffer) => {
        if (!signal.aborted) buffers.set(key, buffer);
      })
      .catch((error) => {
        if (signal.aborted) return;
        retryAt.set(key, audio.ac.currentTime + 12);
        console.warn('ORISON audio', key, error);
      })
      .finally(() => loading.delete(key));
  }
  let next = -1,
    requestedMusic;
  return {
    prepare(music) {
      if (signal.aborted || (next > audio.ac.currentTime && requestedMusic === music)) return;
      requestedMusic = music;
      next = audio.ac.currentTime + 3;
      for (const key of calls) clip(recording(key));
      for (const key in spells) load(key, () => effect(key, audio.buffer));
      if (music) for (const key of ['awakening', 'warning', 'calculation', 'annihilation']) load(key, () => master(key, signal));
    },
    get: (key) => buffers.get(key) || lineBuffer(recording(key)),
    ready: () =>
      Object.keys(frames).every((key) => buffers.has(key)) &&
      Object.keys(spells).every((key) => buffers.has(key)) &&
      calls.every((key) => lineBuffer(recording(key))),
    release() {
      controller.abort();
      buffers.clear();
    },
  };
}
