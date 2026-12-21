// On the authority, visit each earned drop and press the regular interact action.
// Preserve the exact avatar position for tests continuing into a second stage.
import { asPlayer, localSlot } from '../src/core/state.js';
import { interact } from '../src/player/interact.js';
import { findEvidence } from '../src/items/field.js';
export function collect(s = localSlot, choose = (d) => !!d.item) {
  asPlayer(s, () => {
    const a = s.avatar,
      old = {};
    for (const k of ['x', 'y', 'z', 'surfaceId', 'jumpT', 'alt']) old[k] = a[k];
    try {
      for (const d of [...(s.progress.unclaimed || [])]) {
        if (!choose(d) || !s.progress.unclaimed.includes(d)) continue;
        Object.assign(a, { x: d.x, y: d.y, z: d.z, surfaceId: d.surfaceId, jumpT: 0, alt: 0 });
        interact();
        if (s.progress.unclaimed.includes(d)) throw Error('Unable to loot ' + (d.quest || d.item?.name));
      }
    } finally {
      Object.assign(a, old);
    }
  });
}
export function findQuest(q) {
  for (let n = 0; n < q.find.after; n++) findEvidence({ ...localSlot.avatar, kind: q.find.kinds[0] });
  collect(localSlot, (d) => d.quest === q.id);
}
