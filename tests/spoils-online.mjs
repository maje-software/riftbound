// One wolf, two participants and one personal discovery across a real guest reconnect.
import assert from 'node:assert/strict';
import { openPair, takePicture, wantsPictures } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    window.spoils = { S, D: window.__riftboundDebug };
  });
}
const pair = await openPair({ classes: ['mage', 'ranger'], driven: 25, setup, query: '&seed=12345&lag=20&jitter=12' });
const { host } = pair;
let { guest } = pair;
const button = '[data-heirloom="whistle"]';
async function openFinds(page) {
  await page.keyboard.press('q');
  await page.waitForSelector('[data-hunt-book]', { visible: true });
  await page.click('[data-hunt-book]');
  await page.waitForSelector('.huntCard.whistle', { visible: true });
}
const calls = () => host.evaluate(() => spoils.S.slots.map((s) => s.avatar.packUntil || 0));
// Wait for a later ordered input so a negative assertion cannot race the action under test.
async function requestWhistle() {
  const before = await guest.evaluate(() => {
    const { S, D } = spoils;
    const quiet = !!S.localSlot.progress.firstFlight.quiet;
    D.act({ type: 'heirloom', id: 'whistle' });
    D.act({ type: 'firstFlight', op: 'mute' });
    return quiet;
  });
  await guest.waitForFunction((was) => !!spoils.S.localSlot.progress.firstFlight.quiet !== was, {}, before);
}
try {
  await guest.waitForFunction(() => spoils.S.player.originLocked);
  await requestWhistle();
  assert.deepEqual(await calls(), [0, 0], 'a visitor used the whistle before finding it');

  const [loser, winner, heroId] = await host.evaluate(async () => {
    const { huntRoll } = await import('/src/items/hunts.js');
    const { engageEnemy } = await import('/src/player/assists.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { slots, asPlayer } = spoils.S;
    const [killer, helper] = slots;
    const { x, y, z, surfaceId } = killer.avatar;
    const wolf = { x, y, z, surfaceId, hp: 25, max: 25, r: 18, kind: 'stalker' };
    // Choose starting records only. The ordinary death and assist handlers must do the rolls.
    const miss = 1,
      win = 2484;
    if (huntRoll(win, 'wolves', 1) >= 0.001 || huntRoll(miss, 'wolves', 1) < 0.001) throw Error('Invalid wolf roll fixture');
    for (const s of slots)
      asPlayer(s, () => {
        s.progress.hunts = { seed: s === helper ? win : miss, counts: {}, found: {} };
        engageEnemy(wolf);
      });
    wolf.hp = 0;
    asPlayer(killer, () => defeatEnemy(wolf));
    asPlayer(helper, () => defeatEnemy(wolf)); // A second damage callback cannot count this life twice.
    return [killer.progress.hunts, helper.progress.hunts, helper.heroId];
  });
  const whistle = { source: 'wolves', at: 1 };
  assert.deepEqual(loser.counts, { wolves: 1 });
  assert.deepEqual(loser.found, {}, 'the killer inherited the assisting hero’s find');
  assert.deepEqual(winner.counts, { wolves: 1 });
  assert.deepEqual(winner.found, { whistle });
  assert.ok(heroId);
  await guest.waitForFunction(() => spoils.S.localSlot.progress.hunts?.found.whistle);
  assert.deepEqual(await guest.evaluate(() => spoils.S.localSlot.progress.hunts), winner);
  assert.equal(
    await guest.evaluate(() => {
      const { slots, localSlot } = spoils.S;
      return slots.some((s) => s !== localSlot && s.progress.hunts?.counts.wolves);
    }),
    false,
    'another player’s hunt log leaked into the guest view',
  );
  await host.evaluate(() => {
    spoils.D.act({ type: 'heirloom', id: 'whistle' });
    spoils.D.step(0.03, 3);
  });
  assert.deepEqual(await calls(), [0, 0], 'the killer used a party member’s whistle');
  await openFinds(host);
  assert.equal(await host.$(button), null, 'the killer’s journal offered an unearned action');
  await host.keyboard.press('Escape');

  // Assists qualify for a story find. Only the killer gets the separate field equipment roll.
  const serial = await host.evaluate(async () => {
    const { asPlayer, slots } = spoils.S;
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { treasures } = await import('/src/items/treasures.js');
    const [host, guest] = slots;
    if (!host.progress.treasure?.wolfPacks || guest.progress.treasure?.wolfPacks) throw Error('field ownership');
    const { x, y, z, surfaceId } = guest.avatar;
    const brute = { kind: 'brute', x, y, z, surfaceId, r: 18, hp: 0, max: 40 };
    guest.progress.treasure = { hillside: { n: treasures.hillside.pity - 1 } };
    asPlayer(guest, () => defeatEnemy(brute));
    asPlayer(host, () => defeatEnemy(brute));
    if (host.progress.treasure.hillside) throw Error('second death credited');
    return guest.progress.unclaimed.find((d) => d.item?.treasureId === 'hillside').item.id;
  });
  await guest.waitForFunction((id) => spoils.S.localSlot.progress.unclaimed?.some((d) => d.item?.id === id), {}, serial);
  assert.equal(
    await guest.evaluate(() => spoils.S.slots.some((s) => s.progress.treasure?.wolfPacks)),
    false,
    'host history leaked',
  );
  await guest.close();
  await host.waitForFunction(() => spoils.S.slots.length === 1);
  const saved = await host.evaluate(async () => {
    const { NET } = await import('/src/core/session.js');
    const { readHero } = await import('/src/save/hero.js');
    const [s] = NET.away.values();
    const saved = readHero(localStorage.getItem('riftbound.visitor.v1.' + s.visitor + '.' + s.heroId));
    return { hunts: saved.progress.hunts, treasure: saved.progress.treasure, items: saved.earnedDrops?.map((it) => it.id) };
  });
  assert.deepEqual(saved.hunts, winner, 'the discovery was only in memory');
  assert.ok(saved.treasure.hillside.won);
  assert.deepEqual(saved.items, [serial]);
  guest = await pair.enter(pair.code);
  await guest.waitForFunction(() => spoils.S.player.originLocked && spoils.S.localSlot.progress.hunts?.found.whistle);
  assert.equal(await host.evaluate(() => spoils.S.slots[1].heroId), heroId);
  assert.deepEqual(await guest.evaluate(() => spoils.S.localSlot.progress.hunts), winner);

  assert.deepEqual(await guest.evaluate(() => spoils.S.localSlot.progress.treasure), saved.treasure);
  assert.equal(
    await guest.evaluate((id) => spoils.S.localSlot.progress.unclaimed.filter((d) => d.item?.id === id).length, serial),
    1,
  );
  await guest.keyboard.press('q');
  await guest.waitForSelector('[data-treasure-book]', { visible: true });
  await guest.click('[data-treasure-book]');
  await guest.type('#sourceQuery', 'Hill brute');
  assert.match(await guest.$eval('.sourceFocus', (e) => e.innerText), /Personal drop/);
  await guest.keyboard.press('Escape');
  if (wantsPictures) {
    const warm = (page) =>
      page.evaluate(async () => {
        const { followPlayer } = await import('/src/core/camera.js');
        const { mapFrame } = await import('/src/ui/mapFrame.js');
        const { renderHud, setHudNextAt, updateSkillHud } = await import('/src/ui/hud.js');
        const { NET } = await import('/src/core/session.js');
        followPlayer();
        setHudNextAt(0);
        renderHud();
        updateSkillHud();
        spoils.D.render();
        mapFrame();
        mapFrame();
        spoils.NET = NET;
        return NET.snapAt;
      });
    await warm(host);
    const snap = await warm(guest);
    await guest.waitForFunction(
      (last) => spoils.NET.snapAt > last && !spoils.NET.lost && !document.getElementById('netLost')?.offsetWidth,
      {},
      snap,
    );
  }
  await openFinds(guest);
  await guest.waitForSelector(button, { visible: true });
  const card = await guest.$eval(button, (b) => b.closest('.huntCard').innerText);
  assert.match(card, /Split Whistle/i);
  assert.match(card, /Found on hunt 1\b/i);
  assert.match(card, /0\.1%/);
  await takePicture(guest, 'spoils-guest');
  const start = await host.evaluate(() => spoils.S.state.time);
  await guest.click(button);
  await guest.waitForSelector(button, { hidden: true });
  await host.waitForFunction(() => spoils.S.slots[1].avatar.packUntil > spoils.S.state.time);
  await guest.waitForFunction(() => spoils.S.player.packUntil > spoils.S.state.time);
  const [, until] = await calls();
  assert.ok(until >= start + 6 && until <= (await host.evaluate(() => spoils.S.state.time)) + 6);
  assert.ok(Math.abs((await guest.evaluate(() => spoils.S.player.packUntil)) - until) < 0.01);
  await requestWhistle();
  assert.deepEqual(await calls(), [0, until], 'repeated use extended the active effect');
  assert.deepEqual(await host.evaluate(() => spoils.S.slots.map((s) => s.progress.hunts)), [loser, winner]);
  if (wantsPictures) {
    await guest.waitForFunction(() => spoils.S.player.packUntil - spoils.S.state.time <= 4.5);
    for (const page of [guest, host]) {
      await page.evaluate(() => spoils.D.render());
      await takePicture(page, page === guest ? 'spoils-pack' : 'spoils-pack-observer');
    }
  }
  assert.deepEqual(pair.errors, []);
  console.log('Independent wolf rolls, one assisted discovery, guest reconnect, ownership and whistle activation passed.');
} finally {
  await pair.close();
}
