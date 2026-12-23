// Helpers for keeping game objects in sync over the network. Knows nothing about the game.

// Deep copy with numbers rounded to 2 decimals (non-finite -> null), so tiny float noise doesn't count as a
// change and messages stay short.
export function compact(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) / 100 : null;
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(compact);
  const o = {};
  for (const k in v) {
    const x = v[k];
    if (typeof x !== 'function' && x !== undefined) o[k] = compact(x);
  }
  return o;
}

// Everything that other machines send passes here before the game reads it. Names, titles and colours can end up in the markup
// of the page: the characters that could open a tag or end an attribute become look-alikes.
export function plain(v) {
  if (typeof v === 'string') return /[<"]/.test(v) ? v.replaceAll('<', '‹').replaceAll('"', '”') : v;
  if (v === null || typeof v !== 'object') return v;
  for (const k of Object.keys(v)) {
    if (!Array.isArray(v) && /[<"]|^__proto__$/.test(k)) delete v[k];
    else if (typeof v[k] === 'string' || typeof v[k] === 'object') v[k] = plain(v[k]);
  }
  return v;
}

export function applyRemovals(target, patch) {
  if (!patch?.$unset) return;
  for (const key of patch.$unset) delete target[key];
  delete patch.$unset;
}

// Per-receiver memory of what was sent: diff() returns only the fields that changed since the last call
// for the same key (null when nothing changed). One encoder per receiving player.
export class DeltaEncoder {
  constructor() {
    this.last = new Map();
  }
  diff(key, obj, complete = false) {
    let prev = this.last.get(key);
    if (!prev) {
      prev = new Map();
      this.last.set(key, prev);
    }
    let out = null;
    for (const k in obj) {
      const v = obj[k],
        seen = v !== null && typeof v === 'object' ? JSON.stringify(v) : v;
      if (prev.get(k) !== seen) {
        prev.set(k, seen);
        (out ??= {})[k] = v;
      }
    }
    // Only complete records imply deletion. Private inventory patches deliberately omit unchanged fields.
    if (complete) {
      for (const k of prev.keys()) {
        if (Object.hasOwn(obj, k) && obj[k] !== undefined) continue;
        prev.delete(k);
        ((out ??= {}).$unset ??= []).push(k);
      }
    }
    return out;
  }
  // Forget a key so the next diff() sends everything again (e.g. an entity left and re-entered view).
  forget(key) {
    this.last.delete(key);
  }
}

// A long list of which little changes (a bag, the state of the scenery): the receiver gets each different entry once and from
// then on its number. One per receiving player and list; the other end is readList().
export class ListEncoder {
  constructor() {
    this.numbers = new Map(); // an entry as text -> its number
  }
  pack(list) {
    const fresh = [];
    const order = list.map((entry) => {
      const text = JSON.stringify(entry);
      let n = this.numbers.get(text);
      if (n === undefined) {
        this.numbers.set(text, (n = this.numbers.size));
        fresh.push(entry);
      }
      return n;
    });
    return { order, fresh };
  }
}
// known: everything received so far, by number. Every entry is a copy of its own, also where two are alike.
export function readList(known, { order, fresh }) {
  known.push(...fresh);
  return order.map((n) => structuredClone(known[n]));
}

// Position history for smooth display of things another machine moves: render them slightly in the past
// and interpolate between the two updates around that moment.
export class Interp {
  constructor() {
    this.buf = [];
  }
  push(t, x, y, surface = '') {
    this.buf.push([t, x, y, surface]);
    if (this.buf.length > 10) this.buf.shift();
  }
  sample(t) {
    const b = this.buf;
    if (!b.length) return null;
    if (t <= b[0][0]) return { x: b[0][1], y: b[0][2], surfaceId: b[0][3] };
    for (let i = b.length - 1; i > 0; i--) {
      if (b[i - 1][0] <= t) {
        if (t >= b[i][0]) return { x: b[i][1], y: b[i][2], surfaceId: b[i][3] }; // no newer data yet: hold the last position
        const f = (t - b[i - 1][0]) / (b[i][0] - b[i - 1][0] || 1);
        // Keep both supports during a crossing so the caller can resolve which
        // one physically contains the interpolated point, even after a third update.
        return {
          x: b[i - 1][1] + (b[i][1] - b[i - 1][1]) * f,
          y: b[i - 1][2] + (b[i][2] - b[i - 1][2]) * f,
          from: b[i - 1][3],
          surfaceId: b[i][3],
        };
      }
    }
    return { x: b.at(-1)[1], y: b.at(-1)[2], surfaceId: b.at(-1)[3] };
  }
  // A large jump (teleport/respawn) should not be smoothed.
  reset(t, x, y, surface = '') {
    this.buf = [[t, x, y, surface]];
  }
}

// Unlike a tick-driven actor, a guest on the host moves between ticks when a packet arrives.
// Keep the display history outside the replicated object. The network always sees the accepted pose.
const guestMotion = new WeakMap();
const poseOf = ({ x, y, walkCycle, walkBlend, jumpT, alt }) => ({ x, y, walkCycle, walkBlend, jumpT, alt });
export function recordGuestMotion(a, now, interval) {
  const prev = guestMotion.get(a);
  const gap = prev && now - prev.at;
  const distance = prev && Math.hypot(a.x - prev.x, a.y - prev.y);
  if (
    !prev ||
    gap > 180 ||
    gap < 0 ||
    distance > 96 ||
    prev.tp !== a.tp ||
    prev.surface !== a.surfaceId ||
    a.fallT ||
    a.hp <= 0
  ) {
    guestMotion.set(a, {
      ...poseOf(a),
      tp: a.tp,
      surface: a.surfaceId,
      at: now,
      drawn: now,
      period: interval,
      shown: poseOf(a),
      dx: 0,
      dy: 0,
      stride: 0,
      distance: 0,
    });
    return;
  }
  // Average the normal packet spacing without letting a burst or stall dominate.
  const period = 0.8 * prev.period + 0.2 * Math.max(interval, Math.min(85, gap));
  const stride = a.walkCycle - prev.walkCycle;
  if (stride < 0 || stride > 10) prev.shown.walkCycle = a.walkCycle;
  Object.assign(prev, {
    at: now,
    period,
    distance,
    dx: a.x - prev.x,
    dy: a.y - prev.y,
    stride: stride > 0 && stride < 10 ? stride : 0,
    ...poseOf(a),
  });
}

export function guestMotionAt(a, now) {
  const p = guestMotion.get(a);
  // Host-driven movement (knockback, charge), changing support and respawning take precedence immediately.
  if (
    !p ||
    p.tp !== a.tp ||
    a.x !== p.x ||
    a.y !== p.y ||
    p.surface !== a.surfaceId ||
    a.jumpT !== p.jumpT ||
    a.alt !== p.alt ||
    a.fallT ||
    a.hp <= 0 ||
    now - p.at > 180 ||
    now - p.drawn > 180
  ) {
    guestMotion.delete(a);
    return null;
  }
  const elapsed = Math.max(0, now - p.drawn);
  p.drawn += elapsed;
  const mix = 1 - Math.exp(-elapsed / (0.85 * p.period));
  // Lead the easing target by at most 35ms and 8 world units. Clamp the drawn step at the
  // accepted destination so a stopped guest can never slide through a wall or spring back.
  const lead = Math.min(Math.max(0, now - p.at) / p.period, 35 / p.period, 8 / (p.distance || 1));
  const step = (from, to, delta = 0) => {
    const next = from + (to + delta * lead - from) * mix;
    return Math.max(Math.min(from, to), Math.min(Math.max(from, to), next));
  };
  const shown = p.shown;
  shown.x = step(shown.x, p.x, p.dx);
  shown.y = step(shown.y, p.y, p.dy);
  shown.walkCycle = step(shown.walkCycle, p.walkCycle, p.stride);
  shown.walkBlend = step(shown.walkBlend, p.walkBlend);
  shown.jumpT = p.jumpT ? step(shown.jumpT, p.jumpT) : 0;
  shown.alt = p.alt ? step(shown.alt, p.alt) : 0;
  return shown;
}
