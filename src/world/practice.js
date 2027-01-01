// Emberwatch’s straw knight has no enemy ID, patrol, threat or loot. A building takes precedence.
import { blockAt, worked } from './earthworks.js';
import { setSupport } from './elevation.js';
import { respawnPoint } from './map.js';

// Compute the same clear lanes before restoring player-built walls on each machine.
// A negative contact ID lets Earthshatter count a single hit across its two waves.
const lanes = [];
export function setupPractice(collides) {
  lanes.length = 0;
  const { x, y } = respawnPoint;
  for (const [dx, dy] of [
    [50, -138],
    [105, -120],
    [15, -185],
    [100, -178],
    [42, -72],
  ]) {
    if (collides(x + dx, y + dy, 38) || collides(x + dx / 2, y + dy / 2, 28)) continue;
    lanes.push(setSupport({ x: x + dx, y: y + dy, r: 21, drill: true, practice: true, kind: 'practice', hp: 1, eid: -1 }));
  }
}
// Re-evaluate against the shared terrain so the first usable spot also works for late joiners.
export function practiceKnight() {
  for (const o of lanes) if (!worked(o.x, o.y) && !blockAt(o.x, o.y, o.r)) return o;
}
