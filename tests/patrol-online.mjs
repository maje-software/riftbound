// The returning patrol is personal. Two clients at the same cart must see and advance only their own scenes.
import assert from 'node:assert/strict';
import { openPair, takePicture, wantsPictures } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { NET } = await import('/src/core/session.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { changeLevel } = await import('/src/player/progress.js');
    const { personById } = await import('/src/quests/people.js');
    const { story, questById } = await import('/src/quests/journey.js');
    const { signalCart } = await import('/src/world/emberwatch.js');
    const { enemies } = await import('/src/world/map.js');
    const { readHero } = await import('/src/save/hero.js');
    const D = window.__riftboundDebug;
    const hale = personById('hale');
    const cart = signalCart();
    const stage = (s) =>
      S.asPlayer(s, () => {
        // Stage only the two opening jobs and level. Leave the patrol untouched.
        changeLevel(4);
        Object.assign(story().done, { ember1: 1, ember2: 1 });
        s.progress.firstFlight.hidden = true;
        teleportTo(hale.x + 26, hale.y + 46);
      });
    const talk = (op, id) => D.act({ type: 'talk', npc: 'hale', op, id });
    const status = (s = S.localSlot) => {
      const id = 'watch_' + s.avatar.classId;
      const log = s.progress.story;
      return [log?.done[id] ? 'done' : (log?.on[id]?.step ?? -1), s.patrol?.job || null, s.patrol?.step ?? null];
    };
    const reward = (s = S.localSlot) => {
      const { titles, rep } = s.progress;
      const rings = s.bag.filter((it) => it.name === 'Kilnheart Coil').map((it) => [it.rarity, it.equipSlot]);
      return [titles || [], rep?.wardens || 0, s.lootState.coins, s.avatar.xp, s.avatar.level, rings];
    };
    window.patrolTest = { S, D, NET, stage, talk, status, reward, cart, hale, teleportTo, readHero, questById };
    if (NET.role === 'host') {
      D.step(1 / 60, 5);
      for (const e of enemies) if (!e.friend && Math.hypot(e.x - cart.x, e.y - cart.y) < 1700) e.hp = 0;
      stage(S.localSlot);
      talk('accept', 'watch_warrior');
      D.step(1 / 60, 5);
      teleportTo(cart.x + 68, cart.y + 8);
      D.interact();
      D.step(1 / 60, 5);
      if (S.localSlot.patrol?.job !== 'warrior') throw Error('Host must begin before the guest connects');
    }
  });
}
const pair = await openPair({ classes: ['warrior', 'mage'], setup, driven: 25, query: '&seed=12345&lag=20&jitter=12' });
const { host } = pair;
let { guest } = pair;
const party = () => host.evaluate(() => patrolTest.S.slots.map(patrolTest.status));
const guestStatus = () => guest.evaluate(() => patrolTest.status());
// Negative assertions wait for the effect of a later input, even with simulated latency.
async function ack() {
  const before = await guest.evaluate(() => {
    const { S, D } = patrolTest;
    D.act({ type: 'firstFlight', op: 'mute' });
    return !!S.localSlot.progress.firstFlight.quiet;
  });
  await guest.waitForFunction((was) => !!patrolTest.S.localSlot.progress.firstFlight.quiet !== was, {}, before);
}
async function visit(place, dy = 0) {
  const tp = await host.evaluate(
    (place, dy) => {
      const { S, teleportTo, hale, cart } = patrolTest;
      const s = S.slots[1];
      const p = place === 'hale' ? hale : place === 'cart' ? cart : s.patrol.goal;
      S.asPlayer(s, () => teleportTo(p.x + (place === 'hale' ? 26 : 0), p.y + dy));
      return s.avatar.tp;
    },
    place,
    dy,
  );
  await guest.waitForFunction((tp) => patrolTest.S.player.tp === tp, {}, tp);
}
async function savedProgress() {
  return host.evaluate(() => {
    const { S, readHero } = patrolTest;
    const s = S.slots[1];
    const key = 'riftbound.visitor.v1.' + s.visitor + '.' + s.heroId;
    const raw = localStorage.getItem(key);
    const d = readHero(raw);
    if (!d) throw Error('No readable visitor save');
    // Check copies of the saved visitor, never mutate the live campaign.
    if (d.progress.story?.on.watch_mage) {
      for (const corrupt of [
        (log) => (log.on.watch_warrior = log.on.watch_mage),
        (log) => (log.on.watch_mage.step = 5),
        (log) => (log.done.watch_mage = 1),
        (log) => (log.on.watch_mage.alarm = true),
      ]) {
        const invalid = JSON.parse(raw);
        corrupt(invalid.progress.story);
        if (readHero(JSON.stringify(invalid))) throw Error('Inconsistent patrol save accepted');
      }
    }
    return [
      d.progress.story?.on.watch_mage?.step ?? null,
      !!d.progress.story?.done.watch_mage,
      d.progress.titles || [],
      'patrol' in d.avatar || 'patrol' in d.progress,
      d.bag.filter((it) => it.name === 'Kilnheart Coil').length,
    ];
  });
}
try {
  await guest.waitForFunction(() => patrolTest.S.player.originLocked);
  assert.deepEqual(await guestStatus(), [-1, null, null], 'late guest inherited a scene');
  const fresh = await host.evaluate(() => {
    const { S, stage, hale } = patrolTest;
    stage(S.slots[1]);
    return hale.x + 26;
  });
  await guest.waitForFunction(
    (x) => patrolTest.S.player.x === x && patrolTest.S.localSlot.progress.story?.done.ember2,
    {},
    fresh,
  );
  await guest.evaluate(() => {
    patrolTest.talk('accept', 'watch_warrior');
    patrolTest.talk('finish', 'watch_mage');
  });
  await ack();
  assert.equal(
    await guest.evaluate(() => patrolTest.S.localSlot.progress.story.on.watch_warrior),
    undefined,
    'wrong class accepted',
  );
  assert.deepEqual(await guestStatus(), [-1, null, null]);
  await guest.evaluate(() => patrolTest.talk('accept', 'watch_mage'));
  await guest.waitForFunction(() => patrolTest.status()[0] === 0);
  await guest.evaluate(() => patrolTest.talk('finish', 'watch_mage'));
  await ack();
  assert.deepEqual(await guestStatus(), [0, null, null], 'early claim advanced the trial');
  await visit('cart', 30);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => patrolTest.S.localSlot.patrol?.job === 'mage' && patrolTest.status()[0] === 1);
  assert.deepEqual(await party(), [
    [1, 'warrior', 1],
    [1, 'mage', 1],
  ]);
  assert.equal(await guest.evaluate(() => patrolTest.S.slots.some((s) => s !== patrolTest.S.localSlot && s.patrol)), false);
  assert.ok(await guest.evaluate(() => patrolTest.S.localSlot.patrol.assist), 'cart assistance not sent');
  assert.ok(await host.evaluate(() => patrolTest.S.slots.every((s) => s.patrol.assist)), 'nearby friends should assist');
  assert.deepEqual(
    await guest.evaluate(() => {
      const p = patrolTest.S.localSlot.patrol;
      return [p.actor.patrol, 'cart' in p, 'lane' in p];
    }),
    [true, false, false],
  );
  // A cold render can stall the manual relay clock. Verify the guest sees another live frame before reconnecting.
  for (const page of [guest, host]) {
    const snapshot = await page.evaluate(async () => {
      const { followPlayer } = await import('/src/core/camera.js');
      const { mapFrame } = await import('/src/ui/mapFrame.js');
      followPlayer();
      patrolTest.D.render();
      mapFrame();
      mapFrame();
      return patrolTest.NET.snapAt;
    });
    if (page === guest) {
      await guest.waitForFunction(
        (last) => {
          const { NET } = patrolTest;
          return NET.snapAt > last && !NET.lost && !document.getElementById('netLost')?.offsetWidth;
        },
        {},
        snapshot,
      );
    }
    if (wantsPictures) {
      await page.evaluate(() => patrolTest.D.render());
      await takePicture(page, page === guest ? 'patrol-mage-guest' : 'patrol-warrior-host');
    }
  }
  const seat = await host.evaluate(() => patrolTest.S.slots[1].heroId);
  assert.ok(seat);
  await guest.close();
  await host.waitForFunction(() => patrolTest.S.slots.length === 1);
  guest = await pair.enter(pair.code);
  await guest.waitForFunction(() => patrolTest.S.player.originLocked && patrolTest.S.localSlot.patrol?.job === 'mage');
  assert.equal(await host.evaluate(() => patrolTest.S.slots[1].heroId), seat);
  assert.deepEqual(await guestStatus(), [1, 'mage', 1], 'full resync omitted the private actor');
  assert.deepEqual(await savedProgress(), [1, false, [], false, 0], 'a visitor must retain the objective without live actors');

  await visit('goal', 15);
  await guest.waitForFunction(() => {
    const { actor, goal, until } = patrolTest.S.localSlot.patrol;
    return until - patrolTest.S.state.time > 1 && Math.hypot(actor.x - goal.x, actor.y - goal.y) < 50;
  });
  await guest.keyboard.press('2');
  await guest.waitForFunction(() => patrolTest.S.localSlot.patrol?.step === 2 && patrolTest.status()[0] === 2);
  // Leaving the area discards the attempt. A fresh lantern must restore the objective.
  await visit('cart', 660);
  await guest.waitForFunction(() => patrolTest.status()[0] === 2 && !patrolTest.S.localSlot.patrol);
  await visit('cart', 30);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => patrolTest.S.localSlot.patrol?.step === 2);
  await visit('goal', 15);
  await guest.evaluate(() => {
    const { S, D } = patrolTest;
    const { x, y } = S.localSlot.patrol.goal;
    D.aim(x, y);
    D.cast(2);
  });
  await guest.waitForFunction(() => patrolTest.S.localSlot.patrol?.step === 3 && patrolTest.status()[0] === 3);
  assert.deepEqual((await party())[0], [1, 'warrior', 1], 'a guest cast advanced the other party member');
  await visit('goal', 15);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => patrolTest.status()[0] === 4 && !patrolTest.S.localSlot.patrol);
  await visit('hale', 46);
  const before = await guest.evaluate(() => patrolTest.reward());
  const title = await guest.evaluate(() => patrolTest.questById('watch_mage').reward.title);
  assert.ok(title);
  await guest.evaluate(() => patrolTest.talk('finish', 'watch_mage'));
  await guest.waitForFunction(() => patrolTest.status()[0] === 'done' && patrolTest.S.localSlot.progress.titles?.length);
  const after = await guest.evaluate(() => patrolTest.reward());
  assert.deepEqual(after[0], [title]);
  assert.deepEqual(after[5], [['Rare', 'ring']]);
  assert.ok(after[1] > before[1] && after[2] > before[2] && (after[3] > before[3] || after[4] > before[4]));
  await guest.evaluate(() => {
    patrolTest.talk('finish', 'watch_mage');
    patrolTest.talk('accept', 'watch_mage');
  });
  await ack();
  assert.deepEqual(await guest.evaluate(() => patrolTest.reward()), after);
  assert.deepEqual(await host.evaluate(() => patrolTest.S.slots.map(patrolTest.reward).map((r) => r[0])), [[], [title]]);
  assert.deepEqual(await party(), [
    [1, 'warrior', 1],
    ['done', null, null],
  ]);
  await host.evaluate(async () => {
    const { saveVisitor } = await import('/src/save/visitors.js');
    saveVisitor(patrolTest.S.slots[1]);
  });
  assert.deepEqual(await savedProgress(), [null, true, [title], false, 1]);
  assert.deepEqual(pair.errors, []);
  console.log('Late join, independent patrols, guest casts, relight, reconnect, save validation and single reward passed.');
} finally {
  await pair.close();
}
