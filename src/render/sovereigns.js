// Lit moving actors keep the last completed pose. Feet, health bars and attack markers remain on the simulation clock.
import { manualMode } from '../core/session.js';
import SovereignWorker from './sovereigns.worker.js?worker&inline';
import { sculpt, sovereignRigs } from './sovereignMesh.js';
import { castShadow } from './reliquary.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { state } from '../core/state.js';

const records = new Map(),
  waiting = new Map();
let worker,
  busy = null,
  cost = 0,
  turn = 0;
let direct =
  manualMode || typeof Worker !== 'function' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function';
function release() {
  worker?.terminate();
  worker = null;
  busy = null;
  waiting.clear();
  direct = true;
}
function accept(slot, frame, pose) {
  if (slot.closed || slot.id !== pose.id) {
    frame.bitmap.close?.();
    return;
  }
  if (slot.frame?.bitmap !== frame.bitmap) slot.frame?.bitmap.close?.();
  slot.frame = frame;
  slot.detail = pose.detail;
}
function submit() {
  if (!worker || busy || !waiting.size) return;
  const now = performance.now();
  let winner,
    rank = -Infinity;
  for (const [actor, job] of waiting) {
    if (actor.closed || now - actor.seen > 220) {
      waiting.delete(actor);
      continue;
    }
    // Give the first visible wind-up priority, but never let one large actor starve the rest.
    const value = now - job.since + job.priority;
    if (value > rank) {
      winner = job;
      rank = value;
    }
  }
  if (!winner) return;
  waiting.delete(winner.slot);
  busy = winner;
  busy.start = now;
  try {
    worker.postMessage(busy.pose);
  } catch {
    release();
  }
}
function boot() {
  try {
    worker = new SovereignWorker();
    worker.onmessage = ({ data }) => {
      if (!busy) {
        data.bitmap?.close();
        return;
      }
      const { slot, pose, start } = busy;
      cost = cost ? 0.87 * cost + 0.13 * (performance.now() - start) : performance.now() - start;
      busy = null;
      if (data.error) {
        console.warn('Animation fallback', pose.id, data.error);
        release();
        return;
      }
      accept(slot, data, pose);
      submit();
    };
    worker.onerror = () => release();
    worker.onmessageerror = release;
  } catch {
    release();
  }
}
function trim(now) {
  for (const [key, entry] of records) {
    if (records.size < 60 && now - entry.seen < 3500) break;
    entry.frame?.bitmap.close?.();
    entry.closed = true;
    waiting.delete(entry);
    records.delete(key);
  }
}
function renderHere(actor, p) {
  const frame = sculpt(p, (source, x, y, w, h, left, top) => {
    const bitmap = (actor.canvas ??= document.createElement('canvas'));
    bitmap.width = w;
    bitmap.height = h;
    bitmap.getContext('2d').drawImage(source, x, y, w, h, 0, 0, w, h);
    return { bitmap, left, top };
  });
  if (frame) accept(actor, frame, p);
}
// World position, rotation of the enclosing context and telegraphs belong to the caller.
// Optional fields include action, rage, wind, step, lift, strike, emissive key light and local offsets.
export function drawSovereign(g, e, id, opts = {}) {
  if ((!trialEnabled && !opts.inspect) || !Object.hasOwn(sovereignRigs, id)) return false;
  const now = performance.now();
  if (++turn % 48 === 0 || records.size > 60) trim(now);
  if (!worker && !direct) boot();
  const key = opts.owner ?? e ?? id;
  let slot = records.get(key);
  if (slot) records.delete(key);
  if (!slot || slot.id !== id) {
    if (slot) {
      slot.frame?.bitmap.close?.();
      slot.closed = true;
      waiting.delete(slot);
    }
    slot = { id, at: -Infinity };
  }
  records.set(key, slot);
  slot.seen = now;
  const t = opts.t ?? state.time,
    scale = opts.scale ?? 1;
  const hit = opts.flinch ?? Math.min(1, (e?.hit || 0) * 7);
  const attack = !!(opts.wind || opts.strike || opts.howl || opts.rear || hit);
  const hero = Math.abs(scale) >= 1.04 || opts.priority > 0;
  const hz = direct ? (attack ? 21 : 14) : attack ? (hero ? 50 : 32) : hero ? 32 : 24;
  const change = attack !== slot.attack || opts.phase !== slot.phase || slot.action !== opts.action || t < slot.at;
  if (
    (opts.inspect && opts.face !== slot.angle) ||
    (manualMode && slot.at !== t) ||
    !slot.frame ||
    change ||
    t - slot.at >= 1 / hz - 0.001
  ) {
    const matrix = g.getTransform();
    const pixels = Math.hypot(matrix.a, matrix.b) * Math.abs(scale);
    const detail = opts.detail ?? (pixels > 2.25 && cost < 28 ? 4 : pixels > 1.12 && cost < 38 ? 3 : 2);
    const p = {
      t,
      step: 0,
      lift: 0,
      wind: 0,
      strike: 0,
      flinch: hit,
      hit,
      phase: 0,
      rage: 0,
      action: '',
      face: 0,
      elev: 0.32,
      key: 1.14,
    };
    for (const k in opts) {
      const v = opts[k];
      if (k === 'owner') continue;
      if (
        typeof v === 'number'
          ? Number.isFinite(v)
          : typeof v === 'string' || typeof v === 'boolean' || (k === 'light' && Array.isArray(v))
      )
        p[k] = v;
    }
    p.id = id;
    p.detail = detail;
    slot.at = t;
    slot.angle = opts.face;
    slot.attack = attack;
    slot.phase = opts.phase;
    slot.action = opts.action;
    if (!slot.frame || direct) {
      p.detail = Math.min(detail, direct && !manualMode ? 2 : 3);
      renderHere(slot, p);
    } else {
      const since = waiting.get(slot)?.since ?? now;
      waiting.set(slot, { slot, pose: p, since, priority: (hero ? 28 : 0) + (attack ? 16 : 0) + (change ? 18 : 0) });
      submit();
    }
  }
  if (!slot.frame) return false;
  const { bitmap, left, top } = slot.frame;
  g.save();
  g.translate(opts.x ?? 0, opts.y ?? 0);
  g.scale(scale * (opts.flip ? -1 : 1), scale);
  const w = bitmap.width / slot.detail,
    h = bitmap.height / slot.detail;
  if (opts.ground > 0) castShadow(g, bitmap, 0, 0, bitmap.width, bitmap.height, -left, -top, w, h, opts.ground);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'low';
  g.drawImage(bitmap, -left, -top, w, h);
  g.restore();
  return true;
}
if (typeof window !== 'undefined')
  window.addEventListener('pagehide', ({ persisted }) => {
    if (persisted) return;
    release();
    for (const slot of records.values()) slot.frame?.bitmap.close?.();
    records.clear();
  });
