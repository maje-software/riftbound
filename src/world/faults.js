// Fixed environmental cycles use the synchronized simulation clock, with no spawned entities or random rolls.
import { chasms, onRopeBridge } from './chasms.js';
const fragile = new Set([15630, 50510, 10940, 42900, 20740, 51100, 71460]);
export function fault(c, time) {
  if (fragile.has(c.x)) {
    const phase = (time + (c.seed % 29) + 29) % 29;
    return { kind: 'planks', x: c.x, y: c.y, r: 55, warning: phase >= 22 && phase < 26, active: phase >= 26, age: phase - 22 };
  }
  if (c.bridge || c.coastal || c.rx < 290) return;
  const kind = ['cinder', 'ashfall'].includes(c.zone)
    ? 'lava'
    : ['shadow', 'spore'].includes(c.zone)
      ? 'curse'
      : ['pale', 'glass', 'cairn'].includes(c.zone)
        ? 'stone'
        : null;
  if (!kind) return;
  const phase = (time + Math.abs(c.seed % 8)) % 9;
  const x = c.x + c.rx * 0.18,
    y = c.y + c.ry + 54;
  return {
    kind,
    x,
    y,
    r: 62,
    age: phase - 5,
    warning: phase >= 5 && phase < 7,
    active: phase >= 7 && phase < (kind === 'stone' ? 7.5 : 8.5),
  };
}
export function faultAt(x, y, time) {
  for (const c of chasms) {
    if (Math.abs(c.x - x) > 350 || Math.abs(c.y - y) > 600) continue;
    const f = fault(c, time);
    if (
      f &&
      (f.active || f.warning) &&
      (f.kind === 'planks' ? Math.abs(f.x - x) < 64 && Math.abs(f.y - y) < 47 : Math.hypot(f.x - x, f.y - y) < f.r)
    )
      return f;
  }
}
// Auto-walk and assisted landings must never choose a flashing or missing plank.
export function riskyDeck(x, y, t) {
  if (!onRopeBridge(x, y)) return false;
  const f = faultAt(x, y, t);
  return f?.kind === 'planks';
}
export function fragileGap(x, y, t) {
  const f = faultAt(x, y, t);
  return f?.active && f.kind === 'planks';
}
