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

// Per-receiver memory of what was sent: diff() returns only the fields that changed since the last call
// for the same key (null when nothing changed). One encoder per receiving player.
export class DeltaEncoder {
  constructor() {
    this.last = new Map();
  }
  diff(key, obj) {
    let prev = this.last.get(key);
    if (!prev) {
      prev = new Map();
      this.last.set(key, prev);
    }
    let out = null;
    for (const k in obj) {
      const j = JSON.stringify(obj[k]);
      if (prev.get(k) !== j) {
        prev.set(k, j);
        (out ??= {})[k] = obj[k];
      }
    }
    return out;
  }
  // Forget a key so the next diff() sends everything again (e.g. an entity left and re-entered view).
  forget(key) {
    this.last.delete(key);
  }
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
