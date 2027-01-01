// Two real guests of the mill. The choice belongs to the host world, each purse and title to one visitor.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { queueAction } = await import('/src/core/actions.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { flour, nest, restoreFlour } = await import('/src/world/flour.js');
    const { beyondCamp } = await import('/src/world/dawnGate.js');
    const { personById } = await import('/src/quests/people.js');
    const { closeDialogue } = await import('/src/ui/dialogue.js');
    const { campaignData, saveCampaign } = await import('/src/save/campaign.js');
    const { readSlot, decodeCampaign } = await import('/src/save/archive.js');
    const { readHero } = await import('/src/save/hero.js');
    const places = { kitt: personById('barley-local-0'), meg: personById('barley-local-1'), nest };
    const visit = (place) => {
      const p = places[place];
      for (const s of S.slots)
        S.asPlayer(s, () => {
          teleportTo(p.x + (s.remote ? 24 : -24), p.y);
          if (!beyondCamp(s)) throw Error('Test site inside starter walls');
        });
      return S.slots[1].avatar.tp;
    };
    const reward = (s = S.localSlot) => [
      s.lootState.coins,
      ...['barley-fig', 'barley-nest'].map((id) => s.progress.claimed.filter((c) => c === id).length),
      (s.progress.titles || []).filter((t) => t === 'Friend of Finches').length,
    ];
    const ask = (id) => queueAction({ type: 'talk', npc: places.meg.id, op: 'flour', id });
    window.mill = { S, flour, restoreFlour, queueAction, visit, reward, ask, closeDialogue, saveCampaign, readSlot, readHero };
    // Campaign restores have no old carrier. Validate interrupted runs on copies before touching the live world.
    const copy = { ...campaignData(), flour: 'return' };
    if (!decodeCampaign(JSON.stringify(copy))) throw Error('A rescue in progress must save');
    if (decodeCampaign(JSON.stringify({ ...copy, flour: { stage: 'seed', carrier: 1 } }))) throw Error('Accepted actor data');
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], setup, driven: 25, query: '&seed=12345&lag=30&jitter=9' });
const { host, errors } = pair;
let { guest } = pair;
const both = (fn) => Promise.all([host, guest].map(fn));
const option = (id) => '#dialogue [data-op="flour"][data-quest="' + id + '"]';
const visible = { visible: true, timeout: 10000 };
async function visit(place) {
  const tp = await host.evaluate((p) => mill.visit(p), place);
  await guest.waitForFunction((n) => mill.S.player.tp === n, {}, tp);
}
const party = () => host.evaluate(() => mill.S.slots.map(mill.reward));
// A later action must round-trip before checking that duplicate input changed nothing.
async function sync() {
  const quiet = await guest.evaluate(() => {
    const before = !!mill.S.localSlot.progress.firstFlight.quiet;
    mill.queueAction({ type: 'firstFlight', op: 'mute' });
    return before;
  });
  await guest.waitForFunction((q) => !!mill.S.localSlot.progress.firstFlight.quiet !== q, {}, quiet);
}
try {
  await guest.waitForFunction(() => mill.S.player.originLocked);
  const seat = await host.evaluate(() => mill.S.slots[1].heroId);
  assert.ok(seat);
  await visit('kitt');
  await guest.keyboard.press('e');
  await guest.waitForSelector(option('search'), visible);
  await guest.click(option('search'));
  await guest.waitForFunction(() => mill.flour.stage === 'trail' && mill.flour.x > 0);
  const trail = (p) => p.evaluate(() => [mill.flour.stage, Math.round(mill.flour.x), Math.round(mill.flour.y)]);
  assert.deepEqual(await trail(guest), await trail(host));
  await guest.evaluate(() => mill.closeDialogue());

  // The solo check covers the thieves and the walk. Resume at the real baker's door for the shared decision.
  await host.evaluate(() => mill.restoreFlour('home'));
  await visit('meg');
  await guest.waitForFunction(() => mill.flour.stage === 'home');
  const [[a], [b]] = await party();
  const paid = [a + 20, 1, 0, 0];
  const thanked = [b + 20, 1, 0, 0];
  const found = [b + 58, 1, 1, 1];
  await both((p) => p.keyboard.press('e'));
  await both((p) => p.waitForSelector(option('bread'), visible));
  // Hold the simulation until both decisions are on the host. The local slot is processed first in the tick.
  await host.evaluate(() => (window.pauseStep = true));
  await guest.click(option('bread'));
  await host.waitForFunction(() => mill.S.slots[1].actions.some((a) => a.op === 'flour' && a.id === 'bread'));
  await host.click(option('seed'));
  await host.evaluate(() => (window.pauseStep = false));
  await guest.waitForFunction(() => mill.flour.stage === 'seed');
  await guest.waitForSelector(option('thanks'), visible);
  assert.deepEqual(await party(), [paid, [b, 0, 0, 0]], 'stale answer changed the world or paid twice');
  await guest.click(option('thanks'));
  await guest.waitForFunction(() => mill.reward()[1] === 1);
  await guest.evaluate(() => {
    mill.ask('thanks');
    mill.ask('bread');
  });
  await sync();
  assert.deepEqual(await party(), [paid, thanked]);
  assert.deepEqual(await guest.evaluate(() => mill.reward()), thanked);
  await both((p) => p.evaluate(() => mill.closeDialogue()));
  await visit('nest');
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => mill.reward()[2] === 1);
  await guest.keyboard.press('e');
  await sync();
  assert.deepEqual(await party(), [paid, found], 'nest reward must be personal and once only');
  assert.deepEqual(await guest.evaluate(() => mill.reward()), found);
  await host.keyboard.press('e');
  await host.waitForFunction(() => mill.reward()[2] === 1);
  const final = [[a + 58, 1, 1, 1], found];
  assert.deepEqual(await party(), final);
  const key = await host.evaluate(() => {
    const s = mill.S.slots[1];
    if (!mill.saveCampaign() || mill.readSlot()?.flour !== 'seed') throw Error('Lost world choice');
    return 'riftbound.visitor.v1.' + s.visitor + '.' + s.heroId;
  });
  await guest.close();
  await host.waitForFunction(() => mill.S.slots.length === 1);
  assert.deepEqual(
    await host.evaluate((key) => {
      const d = mill.readHero(localStorage.getItem(key));
      if (!d || Object.hasOwn(d, 'flour')) throw Error('Visitor record missing or contains world state');
      return mill.reward(d);
    }, key),
    found,
  );
  guest = await pair.enter(pair.code);
  await guest.waitForFunction(() => mill.S.player.originLocked && mill.flour.stage === 'seed');
  assert.equal(await host.evaluate(() => mill.S.slots[1].heroId), seat);
  assert.deepEqual(await guest.evaluate(() => mill.reward()), found);
  await visit('meg');
  await guest.evaluate(() => mill.ask('thanks'));
  await sync();
  await guest.evaluate(() => mill.closeDialogue());
  await visit('nest');
  await guest.keyboard.press('e');
  await sync();
  assert.deepEqual(await party(), final, 'rejoining must not renew either prize');
  assert.deepEqual(errors, []);
  console.log('Barleycross co-op trail, shared decision, personal pay, finch nest, saves and rejoin passed.');
} finally {
  await pair.close();
}
