// Choose a dry pair of anchors for the bell tower and a place to stand at each end of its shortcut.
import { collides } from './collision.js';
import { inChasm, cavePitAt } from './chasms.js';
import { eachTile, stores, taken } from './earthworks.js';
import { obstacles } from './map.js';
import { landing, kestrel, setupKestrel } from './kestrel.js';
import { chests } from './chests.js';

function safe(x, y, r) {
  return !inChasm(x, y) && !cavePitAt(x, y) && !collides(x, y, r);
}
function vacant(x, y, r) {
  if (!safe(x, y, r) || chests.some((c) => Math.hypot(c.x - x, c.y - y) < 75)) return false;
  let clear = true;
  eachTile(x - 54, y - 54, 108, 108, () => {
    clear = false;
  });
  return clear;
}
let field = [];
export function placeBell(record) {
  setupKestrel(vacant, record);
  const distance = (o) => Math.hypot(o.x - landing.x, o.y - landing.y - 500);
  field = obstacles
    .filter((o) => o.x > 4920 && o.x < 6280 && o.y > 16130 && o.y < 17050 && !o.hidden && !inChasm(o.x, o.y, 60))
    .sort((a, b) => distance(a) - distance(b));
}
// Use the existing host-world rock IDs. A mined rock or enough material in the stores removes the detour for everyone.
export function bellQuarry() {
  if (!kestrel.forge && (stores.stone < 4 || stores.iron < 1)) return field.find((o) => !o.hidden && !taken(o.rockId));
}

// Leave an exit on either side even if a neighbouring character's build has grown close.
export function footing(p) {
  if (safe(p.x, p.y, 20)) return p;
  for (let r = 22; r <= 77; r += 11)
    for (let i = 0; i < 12; i++) {
      const x = p.x + r * Math.cos((Math.PI * i) / 6),
        y = p.y + r * Math.sin((Math.PI * i) / 6);
      if (safe(x, y, 20)) return { x, y };
    }
}
