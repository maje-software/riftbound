// Two real clients contest the last swing. Dry Wood and the cart are personal, the timber is shared.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { queueAction } = await import('/src/core/actions.js');
    const { scenery } = await import('/src/world/breakables.js');
    const { stores } = await import('/src/world/earthworks.js');
    const { signalCart } = await import('/src/world/emberwatch.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { personById } = await import('/src/quests/people.js');
    const status = ({ progress: p, bag } = S.localSlot) => [
      p.story?.done.ember2 ? 'done' : p.story?.on.ember2?.step,
      p.woodcutting || 0,
      bag.filter((o) => o.name === 'Hale’s Old Lantern').map((o) => o.equipSlot),
    ];
    window.wood = { S, queueAction, scenery, stores, signalCart, teleportTo, hale: personById('hale'), status };
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], setup, driven: 25 });
const { host } = pair;
let { guest } = pair;
const both = (fn) => Promise.all([host, guest].map(fn));
async function approach({ x, y }, offset = 20) {
  await host.evaluate(
    (x, y, offset) => {
      const { S, teleportTo } = wood;
      S.slots.forEach((s, i) => S.asPlayer(s, () => teleportTo(x + (i ? offset : -offset), y)));
    },
    x,
    y,
    offset,
  );
  await guest.waitForFunction((x, y) => Math.hypot(wood.S.player.x - x, wood.S.player.y - y) < 1, {}, x + offset, y);
}
// A later action makes negative assertions wait for the host, even with a delayed relay.
async function syncGuest() {
  const before = await guest.evaluate(() => {
    const quiet = !!wood.S.localSlot.progress.firstFlight.quiet;
    wood.queueAction({ type: 'firstFlight', op: 'mute' });
    return quiet;
  });
  await guest.waitForFunction((before) => !!wood.S.localSlot.progress.firstFlight.quiet !== before, {}, before);
}
async function recover() {
  const until = await host.evaluate(() => wood.S.state.time + 0.38);
  await host.waitForFunction((t) => wood.S.state.time >= t, {}, until);
}
const talk = (page, op) => page.evaluate((op) => wood.queueAction({ type: 'talk', npc: 'hale', op, id: 'ember2' }), op);
const axe = (page, site) => page.evaluate((site) => wood.queueAction({ type: 'build', op: 'axe', site }), site);
const party = () => host.evaluate(() => wood.S.slots.map(wood.status));
try {
  await guest.waitForFunction(() => wood.S.player.originLocked);
  const { trees, cart, hale, start } = await host.evaluate(async () => {
    const { S, scenery, signalCart, hale, stores } = wood;
    const { collides } = await import('/src/world/collision.js');
    const { enemies } = await import('/src/world/map.js');
    const { story } = await import('/src/quests/journey.js');
    // Stage the previous quest only. Every subsequent action goes through the two players’ normal queues.
    for (const s of S.slots) S.asPlayer(s, () => (story().done.ember1 = 1));
    for (const e of enemies) if (!e.friend && Math.hypot(e.x - hale.x, e.y - hale.y) < 1550) e.hp = 0;
    const cart = signalCart();
    const trees = scenery
      .filter(
        (o) =>
          o.grove &&
          o.hp === 4 &&
          !o.burn &&
          !o.retired &&
          Math.hypot(o.x - cart.x, o.y - cart.y) > 350 &&
          !collides(o.x - 75, o.y, 14) &&
          !collides(o.x + 75, o.y, 14),
      )
      .slice(0, 2)
      .map(({ id, x, y }) => ({ id, x, y }));
    return { trees, cart, hale: { x: hale.x, y: hale.y }, start: stores.wood };
  });
  assert.equal(trees.length, 2, 'two usable trees away from the signal cart');
  await approach(hale);
  await both((p) => talk(p, 'accept'));
  await both((p) => p.waitForFunction(() => wood.status()[0] === 0));
  await approach(cart);
  await guest.keyboard.press('e');
  await syncGuest();
  assert.deepEqual(
    await party(),
    [
      [0, 0, []],
      [0, 0, []],
    ],
    'repair without a harvest',
  );

  // Two swings on each tree. Only one player may receive the last swing of the first.
  for (const [index, tree] of trees.entries()) {
    await approach(tree, 75);
    const worker = index ? ((await party())[0][0] === 0 ? host : guest) : guest;
    await axe(worker, tree.id);
    await guest.waitForFunction((id) => wood.scenery[id].hp === 2, {}, tree.id);
    assert.equal((await party()).filter(([step]) => step === 1).length, index, 'a partial cut gave credit');
    await recover();
    if (!index) await both((p) => axe(p, tree.id));
    else await axe(worker, tree.id);
    await guest.waitForFunction(
      (id, total) => !wood.scenery[id].hp && wood.stores.wood === total,
      {},
      tree.id,
      start + 7 * (index + 1),
    );
    await recover();
    assert.equal(await host.evaluate(() => wood.stores.wood), start + 7 * (index + 1));
    if (!index)
      assert.deepEqual(
        (await party()).sort(),
        [
          [0, 0, []],
          [1, 1, []],
        ],
        'one finish, one skill and one quest advance',
      );
  }
  await guest.waitForFunction(() => wood.status()[0] === 1);
  await guest.keyboard.press('e');
  await syncGuest();
  assert.deepEqual(
    await party(),
    [
      [1, 1, []],
      [1, 1, []],
    ],
    'remote repair',
  );
  await approach(hale);
  await talk(guest, 'finish');
  await syncGuest();
  assert.deepEqual(
    await party(),
    [
      [1, 1, []],
      [1, 1, []],
    ],
    'cannot turn in until the cart is repaired',
  );

  // Rejoin with the unrepaired cart and verify the private and shared state independently.
  const seat = await host.evaluate(() => wood.S.slots[1].heroId);
  assert.ok(seat);
  await guest.close();
  await host.waitForFunction(() => wood.S.slots.length === 1);
  guest = await pair.enter(pair.code);
  await guest.waitForFunction(() => wood.S.player.originLocked && wood.status()[0] === 1);
  assert.equal(await host.evaluate(() => wood.S.slots[1].heroId), seat);
  assert.deepEqual(
    await guest.evaluate((trees) => [wood.status(), wood.stores.wood, ...trees.map((t) => wood.scenery[t.id].hp)], trees),
    [[1, 1, []], start + 14, 0, 0],
  );

  await approach(cart);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => wood.status()[0] === 2);
  assert.deepEqual(
    await party(),
    [
      [1, 1, []],
      [2, 1, []],
    ],
    'one repair did not repair the other hero’s cart',
  );
  await host.keyboard.press('e');
  await host.waitForFunction(() => wood.status()[0] === 2);
  await approach(hale);
  await both(async (p) => {
    await p.keyboard.press('e');
    await p.waitForSelector('#dialogue [data-op=finish]', { visible: true });
    await p.click('#dialogue [data-op=finish]');
    await p.waitForFunction(() => wood.status()[0] === 'done' && wood.status()[2].length);
    await talk(p, 'finish');
  });
  await syncGuest();
  const done = ['done', 1, ['trinket']];
  assert.deepEqual(await party(), [done, done], 'one personal lantern each after a duplicate claim');
  assert.deepEqual(await guest.evaluate(() => wood.status()), done);
  assert.deepEqual(pair.errors, []);
  console.log('Dry Wood shared timber, personal credit, range, reconnect, two repairs and single rewards passed.');
} finally {
  await pair.close();
}
