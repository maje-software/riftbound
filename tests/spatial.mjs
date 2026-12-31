// Broad-phase queries may over-select but must preserve membership and world order.
import assert from 'node:assert/strict';
import { indexSites } from '../src/world/siteIndex.js';
import { addPlayer, asPlayer, curSlot, localSlot, setupState } from '../src/core/state.js';

const sites = [512, -1, 0, 1024, 511, -512, 513].map((x, i) => ({ x, y: i % 2 ? -511 : 512 }));
const query = indexSites(sites);
function check(l, t, r, b) {
  const inside = (o) => o.x >= l && o.x <= r && o.y >= t && o.y <= b;
  assert.deepEqual(query(l, t, r, b).filter(inside), sites.filter(inside));
}
check(-512, -511, 512, 512);
check(512, 512, 512, 512);
sites.push({ x: 1, y: 2 });
check(0, 0, 1, 2);
sites.splice(3, 1);
check(-1024, -1024, 1024, 1024);

setupState({ x: 200, y: 300 });
const guest = addPlayer('Guest');
assert.equal(guest.avatar.x, 280);
assert.equal(guest.avatar.y, 330);
assert.throws(() => asPlayer(guest, () => {
  curSlot.progress.claimed.push('guest-only');
  throw new Error('interrupted');
}), /interrupted/);
assert.deepEqual(localSlot.progress.claimed, []);
assert.equal(curSlot, localSlot);
console.log('Spatial query order, generation changes and isolated slot setup passed.');

// Resting is a proximity optimisation. It must never suppress changed status, diagonal teleports or summons.
globalThis.location = new URL('http://localhost/');
const { enemies } = await import('../src/world/map.js');
const { forgetAwake, lookAround, rests, visitCreatures } = await import('../src/enemies/rest.js');
const unit = (x) => ({ x, y: 0, hp: 1, ai: { state: 'idle' } });
const far = unit(3000), first = unit(0), second = unit(50), summoned = unit(90);
enemies.length = 0;
enemies.push(far, first, second);
lookAround();
assert.equal(rests(far), true);
far.poison = { left: 1 };
assert.equal(rests(far), false);
far.poison = null;
far.x = far.y = 1500;
assert.equal(rests(far), false, 'moving diagonally can preserve the coordinate sum');
const visited = [];
visitCreatures((e) => {
  visited.push(e);
  if (e === first) enemies.push(summoned);
});
assert.deepEqual(visited, [far, first, second, summoned]);
visited.length = 0;
visitCreatures((e) => {
  visited.push(e);
  if (e === first) enemies.splice(2, 1);
});
assert.deepEqual(visited, [far, first, summoned]);
forgetAwake();
