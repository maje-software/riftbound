// Play the Sleetwatch chimes together, then race two keepers and two claimants on one host campaign.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { ashPost, snowPost, chimes, roost, cranePost: post, restorePost, savePost } = await import('/src/world/cranePost.js');
    const { deposit, stores } = await import('/src/world/earthworks.js');
    const { personById } = await import('/src/quests/people.js');
    const { closeDialogue } = await import('/src/ui/dialogue.js');
    const { interactHint } = await import('/src/player/interact.js');
    const { readHero } = await import('/src/save/hero.js');
    const { decodeCampaign, readSlot } = await import('/src/save/archive.js');
    const { campaignData, saveCampaign, restoreSavedCampaign } = await import('/src/save/campaign.js');
    const points = {
      ashPost,
      snowPost,
      roost,
      venn: personById('ash-local-0'),
      irsa: personById('sleet-local-0'),
      ...Object.fromEntries(chimes.map((c) => [c.sign, c])),
    };
    const visit = (local, remote) => {
      for (const s of S.slots)
        S.asPlayer(s, () => {
          const p = points[s.remote ? remote : local];
          teleportTo(p.x, p.y + 16);
        });
      return S.slots[1].avatar.tp;
    };
    const pay = (s = S.localSlot) => [
      s.lootState.coins,
      ...['post-sleet', 'post-ash', 'post-fold'].map((id) => s.progress.claimed.filter((key) => key === id).length),
    ];
    const inspect = () => ({ status: savePost(), stock: { ...stores }, pay: pay() });
    window.road = {
      S,
      visit,
      post,
      restorePost,
      pay,
      inspect,
      closeDialogue,
      interactHint,
      readHero,
      readSlot,
      saveCampaign,
      restoreSavedCampaign,
      deposit,
      campaignData,
      decodeCampaign,
    };
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], query: '&seed=12345&lag=30&jitter=9', driven: 25, setup });
const { host, errors } = pair;
let { guest } = pair;
const both = (fn) => Promise.all([host, guest].map(fn));
const press = (p) => p.keyboard.press('e');
const read = (p) => p.evaluate(() => road.inspect());
const pay = () => host.evaluate(() => road.S.slots.map(road.pay));
async function visit(local, remote = local) {
  const tp = await host.evaluate((a, b) => road.visit(a, b), local, remote);
  await guest.waitForFunction((n) => road.S.player.tp === n, {}, tp);
}
async function together(action = 'interact') {
  const selector = (id) => '#dialogue [data-op="post"][data-quest="' + id + '"]';
  // Hold host simulation until both actions are waiting. The same tick must apply the world change once.
  await host.evaluate(() => (window.pauseStep = true));
  if (action === 'talk') await guest.click(selector('home'));
  else await press(guest);
  await host.waitForFunction(
    (type) => road.S.slots[1].actions.some((a) => a.type === type && (type !== 'talk' || a.id === 'home')),
    {},
    action,
  );
  if (action === 'talk') await host.click(selector('watch'));
  else await press(host);
  await host.evaluate(() => (window.pauseStep = false));
}
try {
  await guest.waitForFunction(() => road.S.player.originLocked);
  const seat = await host.evaluate(() => road.S.slots[1].heroId);
  assert.ok(seat);
  const [[h], [g]] = await pay();
  const { stock } = await read(host);
  await host.evaluate(() => {
    // Before the road existed, there was no post field. Impossible end states must not be imported.
    const old = road.campaignData();
    const bad = { ...old.cranePost, cargo: 'watch', tower: true };
    delete old.cranePost;
    if (!road.decodeCampaign(JSON.stringify(old))) throw Error('Missing post invalidated an older save');
    if (road.decodeCampaign(JSON.stringify({ ...old, cranePost: bad })))
      throw Error('Accepted supplies before unlocking the post');
    road.post.ash = true; // The solo route exercises the snare.
  });
  await visit('roost');
  assert.match(await guest.evaluate(() => road.interactHint()), /NEST/);
  await press(guest);
  await guest.waitForFunction(() => road.post.read > 0);
  await visit('Moon');
  assert.match(await guest.evaluate(() => road.interactHint()), /MOON/);
  await together();
  await guest.waitForFunction(() => road.post.snow === 1);
  assert.equal((await read(host)).status.snow, 1, 'duplicate strike reset the first note');
  await visit('Sun', 'Wing');
  await press(host);
  await guest.waitForFunction(() => road.post.snow === 2);
  await guest.close();
  await host.waitForFunction(() => road.S.slots.length === 1);
  guest = await pair.enter(pair.code);
  await guest.waitForFunction(() => road.S.player.originLocked && road.post.snow === 2 && road.post.ash);
  assert.equal(await host.evaluate(() => road.S.slots[1].heroId), seat);
  await visit('Sun', 'Wing');
  await press(guest);
  await guest.waitForFunction(() => road.post.snow === 3);
  assert.equal((await read(host)).status.snow, 3);

  // The keepers are on opposite sides of the range. Neither is entitled to overwrite the other's live answer.
  await visit('venn', 'irsa');
  await both(press);
  await both((p) => p.waitForSelector('#dialogue [data-op="post"][data-quest="watch"]', { visible: true }));
  await together('talk');
  await guest.waitForFunction(() => road.post.cargo === 'watch');
  await guest.waitForSelector('#dialogue [data-op="post"]', { hidden: true });
  assert.equal((await read(host)).status.cargo, 'watch');
  await both((p) => p.evaluate(() => road.closeDialogue()));

  await visit('snowPost');
  assert.match(await guest.evaluate(() => road.interactHint()), /POSTAGE/);
  await press(guest);
  await guest.waitForFunction(() => road.pay()[1] === 1);
  assert.match(await guest.evaluate(() => road.interactHint()), /SHARED/);
  assert.match(await host.evaluate(() => road.interactHint()), /POSTAGE/);
  assert.deepEqual(await pay(), [
    [h, 0, 0, 0],
    [g + 34, 1, 0, 0],
  ]);
  await press(host);
  await host.waitForFunction(() => road.pay()[1] === 1);
  assert.deepEqual((await read(host)).stock, stock, 'postage changed the shared store');
  await together();
  await guest.waitForFunction(() => road.post.tower);
  const snow = { ...stock, wood: stock.wood + 22, crystal: stock.crystal + 4 };
  assert.deepEqual((await read(host)).stock, snow);
  assert.deepEqual((await read(guest)).stock, snow);

  await visit('ashPost');
  await together();
  await guest.waitForFunction(() => road.pay()[2] === 1);
  assert.deepEqual(await pay(), [
    [h + 68, 1, 1, 0],
    [g + 68, 1, 1, 0],
  ]);
  await together();
  await guest.waitForFunction(() => road.post.forge);
  const finalStock = { ...snow, iron: snow.iron + 8, stone: snow.stone + 16 };
  assert.deepEqual((await read(guest)).stock, finalStock);
  await together();
  await visit('snowPost');
  await together();
  await host.waitForFunction(() => road.S.slots.every((s) => !s.actions.length));
  const final = await read(host);
  assert.deepEqual(final.stock, finalStock, 'repeated collection duplicated supplies');
  assert.deepEqual(final.status, { ash: true, cut: false, snow: 3, cargo: 'watch', tower: true, forge: true });
  assert.deepEqual(
    await pay(),
    [
      [h + 68, 1, 1, 0],
      [g + 68, 1, 1, 0],
    ],
    'repeated collection renewed postage',
  );
  const key = await host.evaluate(() => {
    if (!road.saveCampaign()) throw Error('Could not save the route');
    const s = road.S.slots[1];
    return 'riftbound.visitor.v1.' + s.visitor + '.' + s.heroId;
  });
  await guest.close();
  await host.waitForFunction(() => road.S.slots.length === 1);
  const result = await host.evaluate((key) => {
    const visitor = road.readHero(localStorage.getItem(key));
    if (!visitor || Object.hasOwn(visitor, 'cranePost')) throw Error('Visitor missing or carries the world decision');
    const saved = road.readSlot();
    road.restorePost();
    road.deposit({ iron: 1 });
    if (!road.restoreSavedCampaign(true)) throw Error('Could not restore the route');
    return { visitor: road.pay(visitor), post: saved.cranePost, restored: road.inspect() };
  }, key);
  assert.deepEqual(result, { visitor: [g + 68, 1, 1, 0], post: final.status, restored: final });
  assert.deepEqual(errors, []);
  console.log('Crane post alternating notes, reconnect, simultaneous options, postage, shared freight and resume passed.');
} finally {
  await pair.close();
}
