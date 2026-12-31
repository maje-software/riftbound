// Exercise the wire format without running a browser or a live relay.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DeltaEncoder, ListEncoder, applyRemovals, readList } from '../src/net/sync.js';
import { connectRelay } from '../src/net/transport.js';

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
// A dirty inventory notification can arrive without a bag change. Empty bags, reordering and
// duplicate items still have to survive both the initial packet and later edits.
const list = new ListEncoder(),
  known = [],
  potion = { id: 1, qty: 2 },
  sword = { id: 2, enchant: 3 };
for (const items of [[], [potion, sword, sword], [sword, sword, potion], [sword, potion], [{ ...potion, qty: 1 }], []]) {
  const copy = readList(known, list.packChanged(items));
  assert.deepEqual(copy, items);
  if (copy.length === 3) assert.notEqual(copy[0], copy[1]);
  assert.equal(list.packChanged(structuredClone(items)), undefined);
}
assert.deepEqual(known, [potion, sword, { ...potion, qty: 1 }]);
for (let qty = 1; qty <= 3000; qty++) {
  const items = [{ ...potion, qty }, sword];
  assert.deepEqual(readList(known, list.packChanged(items)), items);
}
assert.ok(known.length <= 1025);
assert.equal(known.length, list.numbers.size);

// Loop the transport's frames back through the same decoder as a relay message.
const originalSocket = globalThis.WebSocket;
let socket, received;
globalThis.WebSocket = class {
  readyState = 1;
  constructor() {
    socket = this;
  }
  send(raw) {
    assert.ok(Buffer.byteLength(raw) <= 64 * 1024);
    this.onmessage({ data: JSON.stringify({ t: 'msg', from: 'host', d: JSON.parse(raw).d }) });
  }
  close() {}
};
const line = connectRelay({ relay: 'ws://localhost', room: 'TEST', onMessage: (d) => (received = d) });
try {
  socket.onmessage({ data: JSON.stringify({ t: 'welcome', id: 'guest', room: 'TEST', hostId: 'host' }) });
  for (const text of ['small', '星'.repeat(26000), '⚔🌌'.repeat(39000), '\\'.repeat(30000), 'x'.repeat(5 * 1024 * 1024)]) {
    line.send({ k: 'snap', text });
    assert.ok(received?.text === text, 'Lost or truncated a long snapshot');
  }
} finally {
  line.close();
  globalThis.WebSocket = originalSocket;
}
function cap(file, name) {
  const found = readFileSync(file, 'utf8').match(new RegExp(name + ' = (\\d+)'));
  assert.ok(found, `${file} no longer says "${name} = <number>": this check has to be told where the limit is now`);
  return Number(found[1]);
}
assert.equal(cap('src/core/session.js', 'PARTY_LIMIT'), cap('server/relay.js', 'MAX_PLAYERS'));
console.log('Delta resets, retained inventory, bounded dictionaries, UTF-8 framing and player limits passed.');
