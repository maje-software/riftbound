// Two independent browser stores, two rooms and a changed seed through the real relay.
import assert from 'node:assert/strict';
import puppeteer, { base, relayQuery, startCampaign, takePicture } from './browser.mjs';
const url = (code, seed = 12345) =>
  base + '?mp=' + code + '&seed=' + seed + relayQuery;
const browser = await puppeteer.launch({
  headless: true,
  defaultViewport: { width: 1280, height: 800 },
});
const errors = [];
const shot = (page, id) => takePicture(page, 'vis-' + id);
try {
  const visitors = await browser.createBrowserContext();
  function observe(p) {
    p.setDefaultTimeout(45000);
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('PAGE', e.message);
    });
    p.on('dialog', (d) => d.accept());
    return p;
  }
  const h = observe(await browser.newPage());
  let g = observe(await visitors.newPage());
  const trophies = () =>
    g.evaluate(() => {
      const { progress, bag, gear } = st.localSlot;
      const floor = progress.unclaimed || [];
      const owned = [...bag, ...Object.values(gear), ...(progress.pendingItems || [])];
      return {
        waiting: floor.filter((d) => !d.expires).map((d) => d.item),
        fading: floor.filter((d) => d.expires).map((d) => d.item),
        owned: owned.filter((it) => it?.name.endsWith(' trophy')),
      };
    });
  const join = async (seed) => {
    await h.goto(url('new', seed));
    await h.waitForSelector('#roomInfo .code');
    const code = await h.$eval('#roomInfo .code', (e) => e.textContent);
    await startCampaign(h);
    await g.goto(url(code));
    await g.waitForFunction(() => window.__riftboundDebug?.net().status === 'connected');
    await g.evaluate(async () => {
      window.st = await import('/src/core/state.js');
      window.session = (await import('/src/core/session.js')).NET;
    });
    console.log('Joined', code, 'seed', seed);
  };
  await join(12345);
  await g.click('[data-race=human]');
  await g.click('[data-class=ranger]');
  await startCampaign(g);
  await g.waitForFunction(() => st.player.originLocked);
  // A late join and a live change both sample the host clock through the relay.
  await g.evaluate(async () => { window.sun = await import('/src/world/day.js'); });
  await g.waitForFunction(() => sun.cycleLength() === 60 && sun.hour() >= 9 && sun.hour() < 10);
  await h.evaluate(async () => {
    const day = await import('/src/world/day.js');
    day.setCycle(30);
    day.setHour(23);
  });
  await g.waitForFunction(() => sun.cycleLength() === 30 && sun.isNight() && sun.hour() >= 23);
  const [first, prize, temporary] = await h.evaluate(async () => {
    const { slots, asPlayer } = await import('/src/core/state.js');
    const { gainXp } = await import('/src/player/progress.js');
    const { dropPattern, grantPattern, equipRelic, removeCloak } = await import('/src/items/gear.js');
    const { masterworks } = await import('/src/items/reach.js');
    const { VENDORS } = await import('/src/items/vendors.js');
    const { saveVisitor } = await import('/src/save/visitors.js');
    const s = slots[1];
    const charm = { equipSlot: 'neck', name: 'Boss trophy', icon: '◇', stats: { vitality: 13, crit: 4 } };
    dropPattern(slots[0].avatar, { ...charm, name: 'Host trophy' }, 'Epic');
    let prize, temporary;
    asPlayer(s, () => {
      gainXp(s.avatar.nextXp - s.avatar.xp + 8);
      const bow = masterworks.find((it) => it.weapon === 'bow');
      grantPattern({ ...bow, awakened: true, enchant: 2 }, 'Legendary');
      equipRelic(s.bag.length - 1);
      VENDORS.gems.wares.find((w) => w.cut === 'mainhand').give();
      removeCloak();
      grantPattern({ equipSlot: 'ring', name: 'Guest ring', icon: '◌', stats: { haste: 3 } }, 'Common');
      prize = dropPattern(s.avatar, charm, 'Epic');
      temporary = dropPattern(s.avatar, { ...charm, name: 'Temporary trophy' }, 'Rare', true);
      s.lootState.coins = 217;
      s.progress.roadWins = 4;
    });
    s.privDirty = true;
    saveVisitor(s);
    return [[s.visitorState, s.avatar.classId, s.avatar.raceId, s.avatar.level, slots[0].avatar.level], prize, temporary];
  });
  console.log(first);
  assert.deepEqual(first, ['saved', 'ranger', 'human', 2, 1]);
  await g.waitForFunction(() => session.visitorState === 'saved' && st.bag.some((o) => o.name === 'Guest ring'));
  assert.match(prize.id, /^shadow_relic_\d+$/);
  assert.deepEqual(
    await trophies(),
    { waiting: [prize], fading: [temporary], owned: [] },
    'only the guest sees both guest drops',
  );
  const equipped = await g.evaluate(() => st.player.look);
  assert.equal(equipped.mainhand.gem, 'Blood Ruby');
  assert.equal(equipped.mainhand.enchant, 2);
  assert.equal(equipped.mainhand.awakened, true);
  assert.equal(equipped.cloak, undefined);
  assert.equal(equipped.ring, undefined);
  assert.equal(equipped.mainhand.stats, undefined);
  const copy = await g.evaluate(async () => {
    const { decodeCampaign } = await import('/src/save/archive.js'),
      { campaignData } = await import('/src/save/campaign.js');
    const d = decodeCampaign(JSON.stringify(campaignData()));
    return [d?.avatar.level, d?.avatar.xp, d?.progress.roadWins, !!localStorage.getItem('riftbound-firstlight-v1')];
  });
  assert.deepEqual(copy, [2, 8, 4, false]);
  await g.evaluate(async () => {
    const { queueAction } = await import('/src/core/actions.js');
    queueAction({ type: 'godMode' });
    const { hurtPlayer } = await import('/src/player/damage.js');
    hurtPlayer(5000, 0, 0, 'Tollkeeper · lance');
  });
  await g.waitForFunction(() => st.localSlot.recap?.hits.at(-1)?.name === 'Tollkeeper · lance');
  assert.equal(await h.evaluate(async () => Boolean((await import('/src/core/state.js')).localSlot.recap)), false);
  // A history navigation can leave the previous document in the browser's back/forward cache.
  // Close the real tab so the relay sees a disconnect. Keep its profile to test a return in a fresh tab.
  assert.equal(await h.evaluate(() => __riftboundDebug.peek().slots.length), 2);
  await g.close();
  await h.bringToFront();
  await h.waitForFunction(() => __riftboundDebug.peek().slots.length === 1, { polling: 100 });
  // Make this host record an earlier hero. Only the host may migrate a returning guest.
  await h.evaluate(() => {
    const key = Object.keys(localStorage).find((key) => key.startsWith('riftbound.visitor.v1.'));
    const d = JSON.parse(localStorage.getItem(key));
    d.avatar.raceId = 'vulpin';
    d.avatar.max = 163;
    d.avatar.shotDamage = 32;
    d.progress.waypoints.push('claw');
    d.progress.visited.push('claw'); // A Foxholt native has already earned the region discovery XP.
    d.checkpoint = 'claw';
    localStorage.setItem(key, JSON.stringify(d));
  });
  await h.goto('about:blank');
  g = observe(await visitors.newPage());
  await join(9642);
  await g.waitForSelector('#visitorRoster', { visible: true });
  assert.match(await g.$eval('#visitorRoster', (s) => s.options[1].textContent), /Human/);
  await shot(g, 'title');
  const id = await g.$eval('#visitorRoster', (s) => s.options[1].value);
  await g.evaluate(() => {
    document.getElementById('originPicker').addEventListener('campaignRestored', (e) => {
      window.visitorPreview = e.detail.look;
    }, { once: true });
  });
  await g.select('#visitorRoster', id);
  assert.deepEqual(await g.evaluate(() => window.visitorPreview), equipped, 'Guest preview matches equipped items');
  await startCampaign(g, { resume: true });
  await g.waitForFunction(() => st.player.originLocked && st.player.level === 2);
  await g.waitForFunction(() => st.bag.some((o) => o.name === 'Guest ring'));
  assert.deepEqual(await g.evaluate(() => st.player.look), equipped, 'Returning guest kept the previewed appearance');
  assert.deepEqual(await h.evaluate(() => __riftboundDebug.peek().slots[1].avatar.look), equipped);
  const back = await g.evaluate(() => [
    st.player.level,
    st.player.xp,
    st.player.classId,
    st.player.raceId,
    st.lootState.coins,
    st.localSlot.progress.roadWins,
    st.player.hp === st.player.max,
    !!st.localSlot.recap,
  ]);
  assert.deepEqual(back, [2, 8, 'ranger', 'human', 217, 4, true, false]);
  const migration = await g.evaluate(() => [
    st.player.max, st.player.shotDamage, st.localSlot.progress.homeDistrict, st.localSlot.progress.waypoints.includes('claw'),
  ]);
  assert.deepEqual(migration, [168, 31, 'claw', true]);
  assert.deepEqual(
    await trophies(),
    { waiting: [prize], fading: [], owned: [] },
    'only the permanent roll follows the guest to the new world',
  );
  await h.keyboard.press('o');
  await h.waitForSelector('[data-room-testing]', { visible: true });
  await h.click('[data-room-testing]');
  await g.waitForFunction(() => session.testing);
  await g.evaluate(async () => {
    (await import('/src/core/actions.js')).queueAction({ type: 'godMode' });
  });
  await g.waitForFunction(() => st.player.godMode);
  await h.click('[data-room-testing]');
  await g.waitForFunction(() => !session.testing && !st.player.godMode);
  await shot(g, 'back');
  // The new checkpoint is on a different seed. Test the host at the exact landing,
  // then use the guest's real E key without moving them to the item.
  const stolen = await h.evaluate(async () => {
    const { slots } = await import('/src/core/state.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { takeNearby } = await import('/src/items/field.js');
    const [drop] = slots[1].progress.unclaimed;
    teleportTo(drop.x, drop.y);
    takeNearby();
    return [slots[0].bag.some((it) => it.id === drop.item.id), slots[1].progress.unclaimed.includes(drop)];
  });
  assert.deepEqual(stolen, [false, true], 'the host must not collect a visitor reward');
  await g.keyboard.press('e');
  await g.waitForFunction((id) => st.bag.some((it) => it.id === id), {}, prize.id);
  assert.deepEqual(await trophies(), { waiting: [], fading: [], owned: [prize] }, 'one pickup without rerolling');
  await g.close();
  await h.bringToFront();
  await h.waitForFunction(() => __riftboundDebug.peek().slots.length === 1, { polling: 100 });
  // A fresh tab with its own seat can still own this visitor ID while the first tab is offline.
  const [reclaimed, kept] = await h.evaluate(async () => {
    const { NET } = await import('/src/core/session.js');
    const { addPlayer } = await import('/src/core/state.js');
    const { enterVisitor, guestRoster } = await import('/src/save/visitors.js');
    const old = [...NET.away.values()][0];
    const next = addPlayer('Returning guest');
    next.visitor = old.visitor;
    const [saved] = guestRoster(next);
    enterVisitor(next, { hero: saved.id, bodyId: saved.bodyId, styleCode: saved.styleCode });
    const another = addPlayer('Another guest');
    another.visitor = old.visitor;
    return [
      [next.heroId === old.heroId, next.visitorState, NET.away.has(old.key), guestRoster(another).length],
      [next.progress.unclaimed || [], next.bag.filter((it) => it.name.endsWith(' trophy'))],
    ];
  });
  assert.deepEqual(reclaimed, [true, 'saved', false, 0]);
  assert.deepEqual(kept, [[], [prize]], 'a later restore must not reissue the collected drop');
  assert.deepEqual(errors, []);
  console.log('Returning guest, solo export, room testing, private recap and separate inventory passed.');
} finally {
  await browser.close();
}
