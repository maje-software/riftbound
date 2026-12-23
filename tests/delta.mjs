// Exercise the wire format without running a browser or a live relay.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DeltaEncoder, applyRemovals } from '../src/net/sync.js';

const encoder = new DeltaEncoder();
const remote = {};
function receive(state) {
  const patch = JSON.parse(JSON.stringify(encoder.diff('avatar', state, true)));
  applyRemovals(remote, patch);
  Object.assign(remote, patch);
  assert.deepEqual(remote, state);
}
receive({ jumpT: 0.25, jumpZ: 122, hp: 10 });
receive({ jumpT: 0, hp: 10 });
receive({ jumpT: 0.25, hp: 10 });
receive({ jumpT: 0.25, hp: 10, jumpZ: 122 });
receive({ jumpT: 0.25, hp: 10, jumpZ: 122 });
encoder.diff('me', { gear: { cloak: null }, progress: 2 });
assert.deepEqual(encoder.diff('me', { progress: 3 }), { progress: 3 });
function cap(file, name) {
  const found = readFileSync(file, 'utf8').match(new RegExp(name + ' = (\\d+)'));
  assert.ok(found, `${file} no longer says "${name} = <number>": this check has to be told where the limit is now`);
  return Number(found[1]);
}
assert.equal(cap('src/core/session.js', 'PARTY_LIMIT'), cap('server/relay.js', 'MAX_PLAYERS'));
console.log('Delta resets, retained inventory and player limits passed.');
