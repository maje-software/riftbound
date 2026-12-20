// The duel can be tested without graphics. Both the replay and normal play use tick().
import assert from 'node:assert/strict';
import { begin, tick, dt, input, life, spells } from '../ritual.js';
let s;
function run(time, move = 0, fire = false) {
  for (let i = 0; i < Math.round(time / dt); i++) {
    tick(s, move, fire);
    assert(s.x >= 194 && s.x <= 615);
    assert(s.hp >= 0 && s.hp <= 100 && s.bhp >= 0 && s.bhp <= life);
    assert(s.cd.every((c) => c >= 0 && Number.isFinite(c)));
  }
}
const sounds = [];
s = begin((name) => sounds.push(name), true);
run(24);
assert.equal(s.bhp, 0);
assert(s.hp > 0);
assert.deepEqual(
  s.events.filter((e) => e[1] === 'phase').map((e) => e[2]),
  [2, 3],
);
for (const spell of spells) assert(s.events.some((e) => e[1] === spell));
for (const n of ['raise', 'pact', 'legion', 'phase', 'ring', 'collapse', 'well', 'shatter', 'hurt'])
  assert(sounds.includes(n));
s = begin();
run(25);
assert.equal(s.hp, 0);
assert.equal(s.bhp, life);
s = begin();
input(s, 5);
run(0.6);
assert.equal(s.pets.length, 0);
input(s, 2);
run(1.32);
assert.equal(s.pets.length, 2);
input(s, 2);
run(0.32);
assert(!s.cast);
s = begin();
run(3.7);
input(s, 'dodge');
run(0.55);
assert.equal(s.hp, 100);
s = begin();
run(4.15);
assert.equal(s.hp, 69);
input(s, 3);
run(1.1);
assert.equal(s.hp, 91);
s = begin();
run(1.8);
run(2.3, 1);
assert.equal(s.hp, 100);
run(1, -1, true);
assert(s.bhp < life);
s = begin();
for (let i = 0; i < 120 * 37; i++) {
  const a = s.attack;
  if (a && !a.resolved && (a.ring ? a.r > s.bx - s.x - 124 : a.age > a.duration - 0.223)) input(s, 'dodge');
  tick(s, 0, true);
}
assert.equal(s.bhp, 0);
assert(s.hp > 0);
console.log(
  'PASS: six casts, three phases, damage, movement, healing, evasion, summon cooldowns, death and manual win.',
);
