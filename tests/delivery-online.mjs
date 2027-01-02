// Both couriers use the same press. Recover a visitor after one stamp and send the letters in opposite directions.
import { openPair } from './browser.mjs';
import assert from 'node:assert/strict';
async function setup(p) {
  await p.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { changeLevel } = await import('/src/player/progress.js');
    const { standing } = await import('/src/player/standing.js');
    const { ready, accept, questById, finish, story } = await import('/src/quests/journey.js');
    const { postalScene, postPrompt } = await import('/src/quests/postWork.js');
    const q = questById('blankLetter');
    window.delivery = {
      S,
      q,
      accept,
      finish,
      ready,
      story,
      standing,
      postPrompt,
      changeLevel,
      teleportTo,
      go(i) {
        const { marks } = postalScene(q);
        teleportTo(marks[i].x, marks[i].y);
        S.player.inv = 120;
      },
      count() {
        return story().on[q.id]?.have;
      },
      result() {
        return [story().choices?.[q.id], standing('wardens').value, standing('circle').value];
      },
    };
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], query: '&seed=12345&lag=25&jitter=8', setup, driven: 25 });
const { host, errors } = pair;
let { guest } = pair;
const both = async (fn) => await Promise.all([host, guest].map(fn));
const go = async (index) => {
  await host.evaluate((m) => delivery.S.slots.forEach((slot, j) => delivery.S.asPlayer(slot, () => delivery.go(m[j]))), index);
  await guest.evaluate((i) => delivery.go(i), index[1]);
  await both((p) => p.waitForFunction(() => !!delivery.postPrompt(), { timeout: 16000 }));
};
const hit = async () => await both((p) => p.keyboard.press('e'));
const check = async (i) => await both((p) => p.waitForFunction((n) => delivery.count() === n, { timeout: 16000 }, i));
try {
  await host.evaluate(() => {
    for (const slot of delivery.S.slots)
      delivery.S.asPlayer(slot, () => {
        delivery.changeLevel(29);
        delivery.accept(delivery.q);
        delivery.S.player.inv = 90;
      });
  });
  await check(0);
  await go([2, 2]);
  await hit();
  await check(1);
  const ctx = guest.browser().defaultBrowserContext();
  await guest.close();
  await host.waitForFunction(() => delivery.S.slots.length === 1);
  guest = await pair.enter(pair.code, undefined, ctx);
  await check(1);
  console.log('restored one stamp');
  for (const [i, j] of [
    [0, 2],
    [1, 3],
  ]) {
    await go([i, i]);
    await hit();
    await check(j);
  }
  await go([0, 1]);
  await hit();
  await both((p) => p.waitForFunction(() => delivery.ready(delivery.q), { timeout: 16000 }));
  await host.evaluate(() => {
    for (const slot of delivery.S.slots) delivery.S.asPlayer(slot, () => delivery.finish(delivery.q));
  });
  await both((p) => p.waitForFunction(() => delivery.story().done.blankLetter, { timeout: 16000 }));
  const receipts = await both((p) => p.evaluate(() => delivery.result()));
  console.log('receipts', receipts);
  assert.deepEqual(receipts, [
    ['wardens', 175, 0],
    ['circle', 0, 175],
  ]);
  assert.deepEqual(errors, []);
  console.log('Network stamp recovery and divergent standing passed.');
} finally {
  await pair.close();
}
