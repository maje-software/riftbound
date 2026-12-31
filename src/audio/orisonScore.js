// One Web Audio origin per movement. The host determines when combat starts and when it changes forms.
import { address, addressEnd, annihilationLead, knocking } from '../world/helix.js';
import { lastWords } from '../encounters/helixVoice.js';
import { blows } from './underSeal.js';
import { rate } from './orisonLibrary.js';

const normal = [
  ['awakening', 0, 'music', 0.4],
  ['calculation', addressEnd, 'music', 0.4, true],
  ['lift', 0, 'fx', 0.72],
  ['shift', addressEnd, 'fx', 0.72],
  ...address.map((at, i) => ['throne' + i, at, 'voice', 0.9]),
  ...knocking.map((at, i) => [blows[i], at, 'fx', 1]),
];
const emergency = [
  ['warning', 0, 'music', 0.4],
  ['annihilation', annihilationLead, 'music', 0.4, true],
  ['phase3', 0, 'voice', 0.9],
  ['thunder', 0, 'fx', 0.36],
];

// Offset into the original (joined) recording. Source buffers contain no padding or fades.
// Both starts reference the same instant, even when the frame thread stalls at a cut.
function cueSource(audio, buffer, cue, origin, now) {
  const [, at, bus, level, loop = false] = cue;
  const when = Math.max(now, origin + at);
  let offset = Math.round((when - (origin + at)) * buffer.sampleRate);
  if (loop) offset %= buffer.length;
  else if (offset >= buffer.length) return null;
  const source = audio.ac.createBufferSource(),
    gain = audio.ac.createGain();
  source.buffer = buffer;
  source.loop = loop;
  if (loop) {
    source.loopStart = 0;
    source.loopEnd = buffer.length / buffer.sampleRate;
  }
  gain.gain.value = level;
  source.connect(gain).connect(audio[bus]);
  source.start(when, offset / buffer.sampleRate);
  return { source, gain, when, bus, end: loop ? Infinity : when + (buffer.length - offset) / buffer.sampleRate };
}

// The masters have already been released when the seals break. Keep the three
// short closing lines on the caption clock even after a pause, mute or late decode.
export function followLastWords(audio, elapsed, clip, lineBuffer) {
  if (elapsed < 0 && !audio.lastWords) return false;
  const line = lastWords.findLast(([at]) => at <= elapsed);
  let take = audio.lastWords;
  if (take && take.line !== line) {
    take.node?.source.stop();
    take.node?.gain.disconnect();
    audio.lastWords = take = null;
  }
  if (!line) return false;
  const [at, key] = line,
    file = 'voice/helix-' + key;
  if (!take) {
    take = audio.lastWords = { line };
    clip(file);
  }
  const now = audio.ac.currentTime;
  if (take.node === undefined) {
    const buffer = lineBuffer(file);
    if (!buffer) return false;
    take.node = cueSource(audio, buffer, [key, at, 'voice', 0.9], now - elapsed, now);
    if (take.node)
      take.node.source.onended = () => {
        take.node.source.disconnect();
        take.node.gain.disconnect();
      };
  }
  return !!take.node && take.node.end > now;
}

function take(audio, final, stamp, now, elapsed) {
  const origin = now - Math.round(elapsed * rate) / rate;
  const issued = new Set(),
    playing = new Map();
  const cues = final ? emergency : normal;
  let radio;
  function submit(cue, at, start = origin) {
    const id = cue[0] + '@' + cue[1];
    if (issued.has(id)) return;
    const buffer = audio.orisonLibrary.get(cue[0]);
    if (!buffer) return; // Late fetches join at the current sample, never by a callback.
    issued.add(id);
    const node = cueSource(audio, buffer, cue, start, at);
    if (!node) return;
    playing.set(id, node);
    node.source.onended = () => {
      node.source.disconnect();
      node.gain.disconnect();
      playing.delete(id);
    };
    return node;
  }
  return {
    stamp,
    final,
    origin,
    playing,
    fill(h, at, time) {
      for (const cue of cues) submit(cue, at);
      // The warning above belongs to the movement. Other combat calls are independent of its tempo.
      if (h.mode === 'battle' && h.radio && h.radio !== 'phase3' && radio?.key !== h.radio) {
        const cue = [h.radio, h.radioAt - stamp, 'voice', 0.9];
        // A fast video frame must not put the first battle line inside the score's silent bar.
        const node = submit(cue, at, h.radio === 'boss6' ? origin : at - (time - stamp));
        if (node) {
          radio?.source.stop(at);
          radio = { ...node, key: h.radio };
        }
      }
    },
    speaking(at) {
      for (const node of playing.values()) if (node.bus === 'voice' && node.when <= at && at < node.end) return true;
      return false;
    },
    stop(at, transition) {
      for (const { source, gain, bus, when } of playing.values()) {
        // On the health gate only, de-click the outgoing score. It reaches zero before the new pair starts.
        if (transition && bus === 'music' && when < at) {
          gain.gain.setValueAtTime(gain.gain.value, at);
          gain.gain.linearRampToValueAtTime(0, at + transition);
          source.stop(at + transition);
        } else {
          source.stop(at);
          gain.disconnect();
        }
      }
      playing.clear();
    },
  };
}

// Presentation only. With sound disabled, the same lighting can follow the simulation.
let clock;
export function orisonTime(h, time) {
  if (clock && clock.stamp === h.scoreAt && clock.final === (h.phase === 3)) return clock.elapsed;
  return h.mode === 'throne' ? h.timer : Math.max(0, time - h.scoreAt);
}
export function stopOrison(audio, paused = false) {
  const run = audio.orison;
  audio.heldOrison = paused && run ? { stamp: run.stamp, final: run.final, elapsed: audio.ac.currentTime - run.origin } : null;
  run?.stop(audio.ac.currentTime, 0);
  audio.orison = null;
  clock = null;
}

export function followOrison(audio, h, time) {
  const now = audio.ac.currentTime;
  const final = h.phase === 3;
  const elapsed = Math.max(0, time - h.scoreAt);
  let run = audio.orison;
  const changed = !run || run.stamp !== h.scoreAt || run.final !== final;
  // Only a discontinuity in the host timeline can seek a running film. Ordinary frames can advance
  // up to 100 ms at a time. Device clock drift must never cut a word or knock in half.
  const lead = final ? annihilationLead : addressEnd;
  const correct = !changed && elapsed < lead && time - run.lastTime > 0.16 && elapsed - (now - run.origin) > 0.16;
  if (changed || correct) {
    const withdraw = final && run && !run.final ? 0.008 : 0;
    run?.stop(now, withdraw);
    const start = now + 0.008;
    let offset = elapsed;
    const held = audio.heldOrison;
    audio.heldOrison = null;
    if (held && held.stamp === h.scoreAt && held.final === final) {
      offset = Math.max(0, held.elapsed);
    } else if (changed) {
      const entry = final || h.mode === 'throne' ? 0 : addressEnd;
      // A fresh activation can be up to six simulation ticks old by the first rendered frame.
      if (Math.abs(offset - entry) <= 0.1 + 1e-8) offset = entry;
    }
    run = audio.orison = take(audio, final, h.scoreAt, start, offset);
    run.fill(h, start, time);
  } else run.fill(h, now, time);
  run.lastTime = time;
  clock = { stamp: h.scoreAt, final, elapsed: Math.max(0, now - run.origin) };
  return run.speaking(now);
}
