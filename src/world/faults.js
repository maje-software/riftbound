// Fixed environmental cycles use the synchronized simulation clock, with no spawned entities or random rolls.
// Of a fault: age: seconds since the first crack; warn: how long it warns before it strikes (`active`); and where it strikes:
// w and h, half the gap in a bridge, or r, the radius of a blast. render/chasms.js paints from the same numbers.
import { chasms, onRopeBridge } from './chasms.js';
export function fault(c, time) {
  if (c.bridge?.fragile) {
    const age = ((time + (c.seed % 29) + 29) % 29) - 22,
      warn = 4;
    return { kind: 'planks', x: c.x, y: c.y, w: 64, h: 47, age, warn, warning: age >= 0 && age < warn, active: age >= warn };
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
  const age = ((time + Math.abs(c.seed % 8)) % 9) - 5,
    warn = 2;
  // Place a great rift warning on its actual south rim, away from the approach.
  const [x, bank] = c.steps ? c.south[Math.floor(c.n * 0.65)] : [c.x + c.rx * 0.18, c.y + c.ry];
  const y = bank + 54;
  return {
    kind,
    x,
    y,
    r: 62,
    age,
    warn,
    warning: age >= 0 && age < warn,
    active: age >= warn && age < warn + (kind === 'stone' ? 0.5 : 1.5),
  };
}
export function faultAt(x, y, time) {
  for (const c of chasms) {
    if (Math.abs(c.x - x) > (c.steps ? c.rx : 350) || Math.abs(c.y - y) > (c.steps ? c.ry + 120 : 600)) continue;
    const f = fault(c, time);
    if (
      f &&
      (f.active || f.warning) &&
      (f.kind === 'planks' ? Math.abs(f.x - x) < f.w && Math.abs(f.y - y) < f.h : Math.hypot(f.x - x, f.y - y) < f.r)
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
