// Two fresh origins, a shared hunt and an independent visitor through the actual relay.
import assert from 'node:assert/strict';
import puppeteer, { base, pickOrigin, relayQuery, startCampaign, takePicture } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
const errors = [];
async function enter(room, job, race) {
  const page = await (await browser.createBrowserContext()).newPage();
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
  const host = await enter('new', 'warrior', 'human');
  await startCampaign(host);
  const code = await host.$eval('#roomInfo .code', (e) => e.textContent);
  const guest = await enter(code, 'hemomancer', 'sylvan');
  const party = '[data-camp=party]';
  await guest.waitForSelector(party, { visible: true });
  assert.equal(await guest.$eval(party, (b) => b.getAttribute('aria-pressed')), 'true');
  await takePicture(guest, 'arrival');
  await startCampaign(guest);
  await guest.waitForFunction(() => st.player.originLocked && st.localSlot.progress.firstFlight);
  assert.deepEqual(
    await guest.evaluate(() => [st.player.raceId, home.campaignHome(), tracker.campaignLead()?.id, st.localSlot.progress.waypoints]),
    ['sylvan', 'ember', 'ember1', ['home', 'glade']],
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
    const saved = asPlayer(healer, () => readHero(JSON.stringify(heroData())));
    return { results, camp: saved.progress.firstFlight.camp, credit: saved.progress.story.on.ember1.have, xp: healer.avatar.xp };
  });
  const [first, second, idle, support] = result.results;
  for (const pair of [first, second, support]) assert.ok(pair[0] > 0 && pair[0] === pair[1], 'credit to both contributors');
  assert.ok(idle[0] > 0 && idle[1] === 0, 'no XP for watching');
  assert.equal(result.credit, 4);
  assert.equal(result.camp, 'ember');
  await guest.waitForFunction((xp) => st.player.xp === xp, {}, result.xp);
  const visitor = await enter(code, 'ranger', 'stonekin');
  await visitor.click('[data-camp=own]');
  await startCampaign(visitor);
  await visitor.waitForFunction(() => st.player.originLocked && st.localSlot.progress.firstFlight);
  assert.deepEqual(await visitor.evaluate(() => [home.campaignHome(), tracker.campaignLead()?.id]), ['cairn', 'cairn1']);
  assert.deepEqual(errors, []);
  console.log('Shared camp, independent origin, private save, both finishers, healer and idle guest passed.');
} finally {
  await browser.close();
}
