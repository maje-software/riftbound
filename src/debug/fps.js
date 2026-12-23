// debug.fps: once a second, frame rate and where each frame's time went (update, network, HUD, drawing by part), plus slow frames.
//
// Measuring a new part of the frame: call lap('name') right after it. A lap is the time since the previous lap of the
// same frame, so laps must follow the order the work runs in (core/loop.js starts the frame, render/scene.js laps the
// parts of the world it draws). While debug.fps is off a lap is a single property read.
import { channel, debugOn, dlog, dwarn } from './console.js';

const SLOW = 1000 / 55; // a frame longer than this missed 60 fps (with some slack)
const SPIKE = 40; // a frame longer than this is logged on its own line, with its laps
let at = 0, // when the last lap ended
  frame = null, // laps of the frame being measured: name -> ms
  sec = null, // the running second
  observer = null,
  extra = null; // () => object of counts to show (set by the loop: enemies, quality…)

const fresh = () => ({
  start: performance.now(),
  frames: 0,
  ms: [],
  laps: Object.create(null),
  slow: 0,
  ticks: 0,
  longTasks: 0,
  longMs: 0,
  page: 0, // ms of the browser's own page work after our frame (style, layout, paint of the HTML interface), summed
  pageMax: 0,
  pageN: 0,
});
// The browser renders the page (style, layout, paint) right after the frame's animation callbacks; a message posted at the
// end of our frame is delivered only after that, so the time until it arrives measures the browser's page work.
let ping = null, // a MessageChannel, made by setupFpsDebug()
  pingAt = 0;
function pageDone() {
  if (!sec || !pingAt) return;
  const ms = performance.now() - pingAt;
  pingAt = 0;
  sec.page += ms;
  sec.pageN++;
  if (ms > sec.pageMax) sec.pageMax = ms;
}

export function frameStart() {
  if (!debugOn.fps) return;
  at = performance.now();
  frame = Object.create(null);
}
export function lap(name) {
  if (!debugOn.fps || !frame) return;
  const now = performance.now();
  frame[name] = (frame[name] || 0) + now - at;
  at = now;
}
// The end of a frame: elapsed is the time since the previous frame began (what the player feels), ticks the updates run.
export function frameEnd(elapsed, ticks) {
  if (!debugOn.fps || !frame) return;
  sec ??= fresh();
  sec.frames++;
  sec.ms.push(elapsed);
  sec.ticks += ticks;
  if (elapsed > SLOW) sec.slow++;
  for (const k in frame) sec.laps[k] = (sec.laps[k] || 0) + frame[k];
  if (elapsed > SPIKE && sec.ms.length > 2) {
    const work = Object.entries(frame)
      .sort((a, b) => b[1] - a[1])
      .filter(([, v]) => v >= 0.5)
      .map(([k, v]) => `${k} ${v.toFixed(1)}`)
      .join(' · ');
    dwarn(
      'fps',
      `spike ${elapsed.toFixed(0)} ms (${ticks} ticks) — ${work || 'not in measured work: GC, layout or the browser'}`,
    );
  }
  frame = null;
  const now = performance.now();
  if (ping && !pingAt) {
    pingAt = now;
    ping.port2.postMessage(0);
  }
  if (now - sec.start >= 1000) report(now);
}
export function setFpsExtra(fn) {
  extra = fn;
}

function report(now) {
  const s = sec,
    span = now - s.start,
    sorted = s.ms.slice().sort((a, b) => a - b),
    pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] || 0,
    avg = s.ms.reduce((a, b) => a + b, 0) / (s.ms.length || 1);
  const fps = (s.frames * 1000) / span;
  const laps = Object.entries(s.laps)
    .map(([k, v]) => [k, v / s.frames])
    .sort((a, b) => b[1] - a[1]);
  const work = laps.reduce((a, [, v]) => a + v, 0);
  const mem = performance.memory ? ` · heap ${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : '';
  const head =
    `${fps.toFixed(0)} fps · frame avg ${avg.toFixed(1)} / p95 ${pct(0.95).toFixed(1)} / max ${sorted.at(-1)?.toFixed(1) ?? 0} ms` +
    ` · slow ${s.slow}/${s.frames} · ticks/frame ${(s.ticks / s.frames).toFixed(2)} · our work ${work.toFixed(1)} ms` +
    (s.pageN ? ` · page render ${(s.page / s.pageN).toFixed(1)} / max ${s.pageMax.toFixed(1)} ms` : '') +
    (s.slow && work < 12
      ? `\n   slow, but our code is quick: the browser or GPU. Try debug.canvas, or switch parts off: debug.noweather, debug.nohud, debug.noworld`
      : '') +
    (s.longTasks ? ` · long tasks ${s.longTasks} (${s.longMs.toFixed(0)} ms)` : '') +
    mem;
  const counts = extra ? extra() : null;
  // debug.laps lists every part, down to a thousandth of a millisecond, instead of those over 0.05 ms.
  const top = laps
    .filter(([, v]) => v >= (debugOn.laps ? 0.001 : 0.05))
    .map(([k, v]) => `${k} ${v.toFixed(debugOn.laps ? 3 : 2)}`)
    .join(' · ');
  (fps < 58 ? dwarn : dlog)('fps', head + '\n   per frame (ms): ' + top + (counts ? '\n   ' + JSON.stringify(counts) : ''));
  sec = fresh();
}

// Runs once at startup, called by main.js.
export function setupFpsDebug() {
  if (typeof MessageChannel !== 'undefined') {
    ping = new MessageChannel();
    ping.port1.onmessage = pageDone;
  }
  channel('laps', 'With debug.fps: list every part of the frame down to 0.001 ms, not only those over 0.05 ms', {
    temporary: true,
  });
  channel('fps', 'Frame rate each second, where frame time goes, slow frames and spikes over 40 ms', {
    on() {
      sec = null;
      // Long tasks: work the browser did outside our measured laps (GC, style, layout, decoding images…).
      if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
        observer = new PerformanceObserver((list) => {
          if (!sec) return;
          for (const e of list.getEntries()) {
            sec.longTasks++;
            sec.longMs += e.duration;
          }
        });
        observer.observe({ entryTypes: ['longtask'] });
      }
    },
    off() {
      observer?.disconnect();
      observer = null;
      sec = frame = null;
      pingAt = 0; // one still on its way would keep every later one from being sent
    },
  });
}
