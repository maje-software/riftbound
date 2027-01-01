// Personal training over a real relay. The guest predicts Blink, but only the host can unlock it.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { NET } = await import('/src/core/session.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { practiceKnight } = await import('/src/world/practice.js');
    const { changeLevel } = await import('/src/player/progress.js');
    const { learned } = await import('/src/player/training.js');
    const D = window.__riftboundDebug;
    // The manual clock has yet to send this new guest's choice. A key pressed
    // with Enter must not aim or move the provisional avatar as a veteran.
    if (NET.role === 'guest' && !S.player.originLocked) {
      const { x, y, face } = S.player;
      D.act({ type: 'cast', slot: 4, aim: { x: x + 100, y: y - 80 } });
      D.step(0.01);
      if (S.player.x !== x || S.player.y !== y || S.player.face !== face) throw Error('Premature guest Blink');
    }
    const kit = (s = S.localSlot) => S.asPlayer(s, () => [0, 1, 2, 3, 4, 5].filter((i) => learned(i)));
    const combat = (s = S.localSlot) =>
      S.asPlayer(s, () => {
        const { x, y, energy, ultReady, barrier } = S.player;
        return [x, y, energy, ultReady || 0, barrier || 0, S.state.selectedSkill, ...S.state.skillCooldowns];
      });
    function practice(slot) {
      const knight = practiceKnight();
      D.aim(knight.x, knight.y - 12);
      D.cast(slot);
    }
    window.training = { S, D, NET, kit, combat, practice, practiceKnight, teleportTo, changeLevel };
  });
}
const pair = await openPair({ classes: ['warrior', 'mage'], setup, driven: 25, query: '&seed=12345&lag=20&jitter=12' });
const { host } = pair;
let { guest } = pair;
const party = () => host.evaluate(() => training.S.slots.map(training.kit));
const mage = () => host.evaluate(() => training.combat(training.S.slots[1]));
// An acknowledgement after the tested actions, even when they should change nothing.
async function syncGuest() {
  const before = await guest.evaluate(() => {
    const quiet = !!training.S.localSlot.progress.firstFlight.quiet;
    training.D.act({ type: 'firstFlight', op: 'mute' });
    return quiet;
  });
  await guest.waitForFunction((before) => !!training.S.localSlot.progress.firstFlight.quiet !== before, {}, before);
}
try {
  await guest.waitForFunction(() => training.S.player.originLocked);
  assert.deepEqual(await party(), [[0], [0]]);
  assert.deepEqual(await guest.evaluate(() => training.kit()), [0]);

  // Key 2 still takes a swimmer overboard, even though class slot 2 is locked.
  const portX = await host.evaluate(async () => {
    const { S, teleportTo } = training;
    const { port } = await import('/src/world/tide.js');
    S.asPlayer(S.slots[1], () => teleportTo(port.x, port.y));
    return port.x;
  });
  await guest.waitForFunction((x) => training.S.player.x === x, {}, portX);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => training.S.player.voyage?.westbound);
  await guest.keyboard.press('2');
  await guest.waitForFunction(() => training.S.player.voyage?.swim);
  assert.deepEqual(await guest.evaluate(() => training.kit()), [0]);

  const spot = await host.evaluate(() => {
    const { S, practiceKnight, teleportTo } = training;
    const { x, y } = practiceKnight();
    for (const s of S.slots) S.asPlayer(s, () => teleportTo(x + (s.remote ? 0 : -20), y + 82));
    return [x, y + 82];
  });
  await guest.waitForFunction(([x, y]) => training.S.player.x === x && training.S.player.y === y, {}, spot);
  const before = await mage();
  const tp = await guest.evaluate(() => training.S.player.tp);
  const local = await guest.evaluate(() => {
    const { D, S, combat } = training;
    const sample = () => [S.player.face, ...combat()];
    const start = sample();
    const aim = { x: S.player.x, y: S.player.y - 100 };
    for (const slot of [1, 2, 3, 4]) D.act({ type: 'cast', slot, aim });
    D.act({ type: 'ultimate', aim });
    D.step(0.01);
    return [start, sample()];
  });
  assert.deepEqual(local[1], local[0], 'locked input changed aim, position, resources or cooldowns before the host replied');
  await syncGuest();
  assert.deepEqual(await mage(), before);
  assert.equal(await guest.evaluate(() => training.S.player.tp), tp, 'a locked Blink needed a correction');

  // Bypass the guest queue, as a stale client could. The next ordinary position
  // packet also carries the predicted move. The host must reject both immediately.
  await guest.evaluate(() => {
    const { NET, S } = training;
    const { x, y } = S.player;
    const aim = { x, y: y - 80 };
    const send = (a) => NET.conn.send({ k: 'act', a: { ...a, aim } }, 'host');
    send({ type: 'cast', slot: { toString: null } });
    send({ type: 'cast', slot: 3 });
    send({ type: 'ultimate' });
    send({ type: 'cast', slot: 4, moved: aim });
    Object.assign(S.player, aim);
    NET.conn.send({ k: 'state', ...aim, tp: S.player.tp, ak: NET.snapN }, 'host');
  });
  await syncGuest();
  assert.deepEqual(await mage(), before, 'the host accepted a locked action or its movement sample');
  assert.deepEqual(await guest.evaluate(() => training.combat()), before, 'the correction did not restore the guest');
  assert.equal(await guest.evaluate(() => training.S.player.tp), tp + 1);

  await guest.evaluate(() => {
    training.D.act({ type: 'firstFlight', op: 'hide' });
    training.practice(0);
  });
  await guest.waitForFunction(() => training.S.localSlot.progress.training.hit);
  assert.deepEqual(await party(), [[0], [0, 1]], 'a shared practice target taught the wrong hero');
  assert.deepEqual(await guest.evaluate(() => training.kit()), [0, 1]);
  assert.equal(await guest.evaluate(() => training.S.localSlot.progress.firstFlight.hidden), true);
  await guest.evaluate(() => training.practice(1));
  await host.waitForFunction(() => training.S.slots[1].sim.skillCooldowns[1] > 0);
  await guest.waitForFunction(() => training.S.state.skillCooldowns[1] > 0);
  await host.evaluate(() => training.practice(0));
  await host.waitForFunction(() => training.S.localSlot.progress.training.hit);
  await host.evaluate(() => training.practice(1));
  await host.waitForFunction(() => training.S.localSlot.progress.firstFlight.power);
  assert.deepEqual(await party(), [
    [0, 1],
    [0, 1],
  ]);

  const seat = await host.evaluate(() => training.S.slots[1].heroId);
  assert.ok(seat);
  await guest.close();
  await host.waitForFunction(() => training.S.slots.length === 1);
  guest = await pair.enter(pair.code);
  await guest.waitForFunction(() => training.S.player.originLocked);
  assert.equal(await host.evaluate(() => training.S.slots[1].heroId), seat);
  assert.deepEqual(await guest.evaluate(() => [training.S.player.classId, training.kit()]), ['mage', [0, 1]]);

  // Stage later levels on the host. The same guest input can now predict and complete a real Blink.
  const level = (n) =>
    host.evaluate((n) => {
      const { S, changeLevel } = training;
      S.asPlayer(S.slots[1], () => changeLevel(n));
    }, n);
  await level(6);
  await guest.waitForFunction(() => training.S.player.level === 6);
  assert.deepEqual(await guest.evaluate(() => training.kit()), [0, 1, 2, 3, 4]);
  const moved = await guest.evaluate(() => {
    const { S, D } = training;
    const { x, y } = S.player;
    D.aim(x, y - 125);
    D.cast(4);
    D.step(0.01);
    return y - S.player.y;
  });
  assert.ok(moved > 20, 'learned Blink failed to move on the initiating frame');
  await host.waitForFunction(
    (y) => {
      const s = training.S.slots[1];
      return s.sim.skillCooldowns[4] > 0 && s.avatar.y < y - 20;
    },
    {},
    spot[1],
  );
  await level(8);
  await guest.waitForFunction(() => training.S.player.level === 8);
  assert.deepEqual(await party(), [
    [0, 1],
    [0, 1, 2, 3, 4, 5],
  ]);
  await guest.evaluate(() => {
    const { D, S } = training;
    D.aim(S.player.x, S.player.y);
    D.act({ type: 'ultimate' });
  });
  await guest.waitForFunction(() => training.S.player.ultReady > training.S.state.time);
  assert.deepEqual(pair.errors, []);
  console.log('Private training, denied prediction and movement, independent practice, reconnect, Blink and ultimate passed.');
} finally {
  await pair.close();
}
