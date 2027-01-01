// Mixed ancestries, shared hunts, late arrivals and a returning hero through the actual relay.
import assert from 'node:assert/strict';
import puppeteer, { base, pickOrigin, relayQuery, startCampaign, takePicture } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
const errors = [];
async function enter(room, job, race, context) {
  const page = await (context || (await browser.createBrowserContext())).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?mp=' + room + '&seed=12345' + relayQuery);
  await page.waitForSelector('#roomInfo .code');
  await pickOrigin(page, job, race);
  await page.evaluate(async () => {
    window.st = await import('/src/core/state.js');
    window.home = await import('/src/world/homelands.js');
    window.tracker = await import('/src/ui/tracker.js');
  });
  return page;
}
try {
  const host = await enter('new', 'warrior', 'stonekin');
  await startCampaign(host);
  const code = await host.$eval('#roomInfo .code', (e) => e.textContent);
  const guest = await enter(code, 'hemomancer', 'sylvan');
  assert.equal(await guest.$('[data-camp]'), null, 'no competing birthplace picker');
  assert.match(await guest.$eval('#originPicker .where', (el) => el.innerText), /emberwatch/i);
  await takePicture(guest, 'arrival');
  await startCampaign(guest);
  await guest.waitForFunction(() => st.player.originLocked && st.localSlot.progress.firstFlight);
  assert.deepEqual(
    await guest.evaluate(() => [
      st.player.raceId,
      home.campaignHome(),
      tracker.campaignLead()?.id,
      st.localSlot.progress.waypoints,
    ]),
    ['sylvan', 'ember', 'ember1', ['home']],
  );
  assert.deepEqual(
    await host.evaluate(() => [
      st.player.raceId,
      home.campaignHome(),
      tracker.campaignLead()?.id,
      st.localSlot.progress.waypoints,
    ]),
    ['stonekin', 'ember', 'ember1', ['home']],
  );
  const separation = await host.evaluate(() => {
    const [a, b] = st.slots.map((s) => s.avatar);
    return Math.hypot(a.x - b.x, a.y - b.y);
  });
  assert.ok(separation > 26 && separation < 200, 'a clear position beside the same fire');
  await guest.waitForFunction(() => document.querySelector('.skill-slot b').textContent === 'Sanguine Orb');
  await guest.evaluate(() => document.fonts.ready);
  const overflow = await guest.$$eval('#skillbar .skill-slot b', (names) =>
    names.filter((name) => name.scrollWidth > name.clientWidth + 1).map((name) => name.textContent),
  );
  await takePicture(guest, 'together');
  assert.deepEqual(overflow, [], 'healer ability labels must fit on the action bar');
  const result = await host.evaluate(async () => {
    const { asPlayer, slots } = st;
    const { questById, accept, huntTarget } = await import('/src/quests/journey.js');
    const { enemies } = await import('/src/world/map.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { bloodArt } = await import('/src/player/abilities/hemomancer.js');
    const { strike } = await import('/src/player/strike.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const [warrior, healer] = slots;
    const hunt = questById('ember1');
    const targets = enemies.filter((e) => e.kind === 'bandit' && e.hp > 0 && !e.friend && huntTarget('ember', e));
    if (targets.length < 4) throw Error('Missing Emberwatch bandits for the shared hunt, found ' + targets.length);
    for (const s of slots) asPlayer(s, () => accept(hunt));
    const results = [];
    for (let i = 0; i < 4; i++) {
      const foe = targets[i];
      for (const s of slots) asPlayer(s, () => teleportTo(foe.x, foe.y + 25));
      const xp = slots.map((s) => s.avatar.xp);
      if (i === 0 || i === 1) asPlayer(slots[i], () => strike(foe, 3, 0));
      if (i === 3) {
        warrior.avatar.hp -= 20;
        asPlayer(healer, () => bloodArt('pulse'));
      }
      asPlayer(i === 0 ? healer : warrior, () => strike(foe, 5000, 0));
      results.push(slots.map((s, j) => s.avatar.xp - xp[j]));
    }
    for (const s of slots) {
      const { x, y } = s.progress.firstFlight;
      asPlayer(s, () => teleportTo(x, y));
    }
    const saved = asPlayer(healer, () => readHero(JSON.stringify(heroData())));
    return { results, camp: saved.progress.firstFlight.camp, credit: saved.progress.story.on.ember1.have, xp: healer.avatar.xp };
  });
  const [first, second, idle, support] = result.results;
  for (const pair of [first, second, support]) assert.ok(pair[0] > 0 && pair[0] === pair[1], 'credit to both contributors');
  assert.ok(idle[0] > 0 && idle[1] === 0, 'no XP for watching');
  assert.equal(result.credit, 4);
  assert.equal(result.camp, 'ember');
  await guest.waitForFunction((xp) => st.player.xp === xp, {}, result.xp);
  // A live seat reconnect keeps the same quest credit and hero, even when the new tab starts at the title.
  const seat = await host.evaluate(() => st.slots[1].heroId);
  const healer = guest.browserContext();
  await guest.close();
  await host.waitForFunction(() => st.slots.length === 1);
  const rejoined = await enter(code, null, null, healer);
  await startCampaign(rejoined);
  await rejoined.waitForFunction(() => st.player.originLocked && st.localSlot.progress.firstFlight);
  assert.ok(seat);
  assert.equal(await host.evaluate(() => st.slots[1].heroId), seat);
  assert.deepEqual(
    await rejoined.evaluate(() => [home.campaignHome(), st.player.raceId, st.localSlot.progress.story.on.ember1.have]),
    ['ember', 'sylvan', 4],
  );
  console.log('Shared hunt, both finishers, healer and idle guest, live seat reconnect passed.');
  // A host who already left a legacy camp must not skip or redirect a new guest's introduction.
  await host.evaluate(() => Object.assign(st.localSlot.progress.firstFlight, { left: true, camp: 'cairn' }));
  const visitor = await enter(code, 'ranger', 'tidekin');
  await visitor.evaluate(async () => {
    const { NET } = await import('/src/core/session.js');
    const send = NET.conn.send.bind(NET.conn);
    NET.conn.send = (msg, to) => {
      if (msg.k === 'act' && msg.a.type === 'character') {
        msg.a.camp = 'cairn'; // Old clients used to ask to join the host's camp.
        window.requestedCamp = true;
      }
      return send(msg, to);
    };
  });
  await startCampaign(visitor);
  await visitor.waitForFunction(() => st.player.originLocked && st.localSlot.progress.firstFlight);
  assert.deepEqual(
    await visitor.evaluate(() => [
      window.requestedCamp,
      st.player.raceId,
      home.campaignHome(),
      tracker.campaignLead()?.id,
      st.localSlot.progress.waypoints,
    ]),
    [true, 'tidekin', 'ember', 'ember1', ['home']],
  );
  assert.deepEqual(
    await host.evaluate(async () => {
      const { dawnWard, insideWard, beyondCamp } = await import('/src/world/dawnGate.js');
      const s = st.slots[2];
      return [home.campaignHome(), home.campaignHome(s), insideWard(dawnWard('ember'), s.avatar), beyondCamp(s)];
    }),
    ['cairn', 'ember', true, false],
  );
  console.log('Shared forest, late join and legacy camp request passed.');

  // Recreate a pre-consolidation visitor record after disconnect. A new room forces a real
  // hero restore from the host's visitor store rather than a live seat reconnect.
  const context = visitor.browserContext();
  await visitor.close();
  await rejoined.close();
  await host.waitForFunction(() => st.slots.length === 1);
  const id = await host.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith('riftbound.visitor.v1.')) continue;
      const d = JSON.parse(localStorage.getItem(key));
      if (d.avatar.raceId !== 'tidekin') continue;
      delete d.progress.firstFlight.camp;
      d.progress.waypoints.push('isle');
      d.progress.visited = ['isle'];
      d.checkpoint = 'isle';
      localStorage.setItem(key, JSON.stringify(d));
      return key.split('.').at(-1);
    }
  });
  assert.ok(id, 'visitor was saved by the host');
  const hall = host.browserContext();
  await host.close();
  const next = await enter('new', 'warrior', 'human', hall);
  await startCampaign(next);
  const newRoom = await next.$eval('#roomInfo .code', (e) => e.textContent);
  const back = await enter(newRoom, null, null, context);
  await back.waitForSelector('#visitorRoster', { visible: true });
  await back.select('#visitorRoster', id);
  await startCampaign(back, { resume: true });
  await back.waitForFunction(() => st.player.originLocked && st.localSlot.progress.firstFlight);
  assert.deepEqual(
    await back.evaluate(async () => {
      const { dawnWard, insideWard } = await import('/src/world/dawnGate.js');
      return [
        home.campaignHome(),
        tracker.campaignLead()?.id,
        st.localSlot.progress.waypoints,
        insideWard(dawnWard('isle'), st.player),
      ];
    }),
    ['isle', 'isle1', ['home', 'isle'], true],
  );
  assert.equal(await next.evaluate(() => home.campaignHome(st.slots[1])), 'isle');
  assert.deepEqual(errors, []);
  console.log('Saved island visitor kept the old lead, waystones and location in a new room.');
} finally {
  await browser.close();
}
