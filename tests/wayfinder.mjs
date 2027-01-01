// Campaign rollback, chart portability, travel, first-quest guidance and reveal-key regression.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('dialog', (d) => d.accept());
  const title = async (seed) => {
    await p.goto(base + '?manual&seed=' + seed);
    await p.waitForSelector('[data-class=ranger]');
  };
  const key = 'riftbound-firstlight-v1';
  const saved = (slot = key) => p.evaluate((slot) => JSON.parse(localStorage.getItem(slot)), slot);
  const tick = () =>
    p.evaluate(async () => {
      const d = __riftboundDebug;
      d.step(1 / 60, 3);
      const { mapFrame } = await import('/src/ui/mapFrame.js');
      mapFrame();
      mapFrame();
    });
  const write = async () =>
    assert.equal(await p.evaluate(async () => (await import('/src/save/campaign.js')).saveCampaign()), true);
  const reveal = async () => {
    await p.keyboard.down('Shift');
    await p.keyboard.press('m');
    await p.keyboard.up('Shift');
    await tick();
    return p.evaluate(async () => [(await import('/src/core/scout.js')).survey.debug, __riftboundDebug.peek().player.dashCd]);
  };
  await title(321031);
  await p.click('[data-race=sylvan]');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  await tick();
  assert.deepEqual(await reveal(), [true, 0]);
  assert.deepEqual(await reveal(), [false, 0]);
  await write();
  const one = await saved();
  assert.ok(one.atlas.ground.length > 10 && one.atlas.ground.length < 100);
  assert.equal(one.checkpoint, 'home');
  assert.equal(one.progress.firstFlight.camp, 'ember');
  assert.deepEqual(one.progress.waypoints, ['home']);
  await p.evaluate((key) => {
    const d = JSON.parse(localStorage.getItem(key));
    for (const k of Object.keys(localStorage)) if (k.startsWith('rift.survey.')) localStorage.removeItem(k);
    // A build before checkpoints. The hero must still return to the Thorn Circle.
    delete d.checkpoint;
    delete d.progress.firstFlight.camp;
    d.progress.waypoints.push('glade');
    localStorage.setItem(key, JSON.stringify(d));
  }, key);
  await p.goto(base + '?manual&resume=1');
  await startCampaign(p, { resume: true });
  const restored = await p.evaluate(async () => {
    const a = __riftboundDebug.peek().player,
      c = (await import('/src/world/homelands.js')).homeCamp();
    if ((await import('/src/save/hero.js')).heroData().checkpoint !== 'glade') throw Error('Lost Thorn Circle checkpoint');
    return [a.raceId, Math.round(Math.hypot(a.x - c.x, a.y - c.y)), (await import('/src/render/survey.js')).atlasData().ground];
  });
  assert.equal(restored[0], 'sylvan');
  assert.ok(restored[1] < 300);
  assert.deepEqual(restored[2], one.atlas.ground);
  // A retired origin from before checkpoints: preserve its local chart, quest, appearance and equipment.
  const legacy = await p.evaluate((key) => {
    const d = JSON.parse(localStorage.getItem(key));
    d.avatar.raceId = 'vulpin';
    d.avatar.styleCode = 77;
    d.avatar.max = 174;
    d.avatar.shotDamage = 27;
    d.progress.waypoints = ['home', 'claw', 'city'];
    d.progress.story = { done: { claw1: true }, on: { claw2: { step: 0, have: 3 } } };
    delete d.atlas;
    localStorage.setItem('rift.survey.3.' + d.seed + '.vulpin.ranger.ground', '[442,771]');
    localStorage.setItem(key, JSON.stringify(d));
    return d;
  }, key);
  await p.goto(base + '?manual&resume=1');
  await startCampaign(p, { resume: true });
  const returned = await p.evaluate(async () => {
    const { player: a } = __riftboundDebug.peek();
    const { campaignLead } = await import('/src/ui/tracker.js');
    const { validRace } = await import('/src/player/origins.js');
    return [validRace('vulpin'), Math.hypot(a.x - 55300, a.y - 44500) < 300, campaignLead()?.id];
  });
  assert.deepEqual(returned, ['human', true, 'claw2']);
  await write();
  const converted = await saved();
  assert.equal(converted.avatar.raceId, 'human');
  assert.equal(converted.avatar.classId, 'ranger');
  assert.equal(converted.avatar.max, 179);
  assert.equal(converted.avatar.shotDamage, 26);
  assert.equal(converted.avatar.styleCode, legacy.avatar.styleCode);
  assert.equal(converted.progress.homeDistrict, 'claw');
  assert.deepEqual(converted.progress.waypoints, legacy.progress.waypoints);
  assert.equal(converted.progress.story.on.claw2.have, 3);
  assert.deepEqual(converted.gear, legacy.gear);
  assert.deepEqual(converted.bag, legacy.bag);
  assert.ok([442, 771].every((n) => converted.atlas.ground.includes(n)));
  const again = await p.evaluate(async () => (await import('/src/save/archive.js')).readSlot().avatar);
  assert.deepEqual(again, converted.avatar, 'Reading a migrated save must not apply racial bonuses twice');
  await title(12345);
  await p.click('[data-race=human]');
  await p.click('[data-class=warrior]');
  await startCampaign(p);
  await tick();
  assert.match(await p.$eval('#destinations', (el) => el.textContent), /Warden Hale/);
  await p.click('#destinations button');
  assert.equal(await p.evaluate(async () => (await import('/src/render/minimap.js')).pin.at.giver), 'hale');
  await p.keyboard.press('q');
  await p.waitForSelector('[data-book="ember1"].selected');
  assert.ok(await p.$eval('.worldLeads', (list) => !list.open && list.querySelectorAll('button').length > 0));
  await p.click('.worldLeads summary');
  await p.click('.worldLeads button');
  await p.waitForSelector('.worldLeads[open] .selected', { visible: true });
  await p.click('[data-book="ember1"]');
  await p.keyboard.press('Escape');
  await p.evaluate(async () => {
    const q = await import('/src/quests/journey.js'),
      t = await import('/src/ui/tracker.js');
    if (!q.accept(t.campaignLead())) throw Error('Missing starting task');
    t.records(true);
  });
  await new Promise((done) => setTimeout(done, 130));
  await tick();
  assert.equal(await p.$eval('#tracker', (el) => el.childElementCount), 0, 'Duplicate starter objective');
  await p.click('#destinations button');
  assert.equal(await p.evaluate(async () => (await import('/src/ui/tracker.js')).tracking.id), 'ember1');
  await write();
  await write();
  const second = key + '.hero.' + (await p.evaluate(async () => (await import('/src/save/archive.js')).slotId));
  const two = await saved(second);
  assert.deepEqual(await saved(), converted, 'Starting a new character must leave the old one intact');
  assert.equal(await saved(second + '.previous'), null, 'A new hero starts without a backup');
  assert.equal(two.seed, 12345);
  await p.keyboard.press('o');
  await p.waitForSelector('[data-import]');
  const importSave = (raw) =>
    p.evaluate((raw) => {
      const inp = document.querySelector('[data-import]'),
        dt = new DataTransfer();
      dt.items.add(new File([raw], 'campaign.json', { type: 'application/json' }));
      inp.files = dt.files;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }, raw);
  await importSave('{"version":1}');
  await p.waitForFunction(() => document.querySelector('#saveStatus').textContent.includes('unchanged'));
  assert.deepEqual(await saved(second), two);
  // Only an explicit replacement from Options should rotate this character's backup.
  await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), importSave(JSON.stringify(converted))]);
  assert.equal((await saved(second)).seed, one.seed);
  assert.deepEqual(await saved(second + '.previous'), two);
  const corrupt = await p.evaluate(async (key) => {
    const { writeSlot, readSlot } = await import('/src/save/archive.js');
    const d = readSlot(),
      before = localStorage.getItem(key);
    const cases = [
      { bag: [null] },
      { skills: [null, null, null, null, null] },
      { gear: { head: { stats: 'wrong' } } },
      { progress: { ...d.progress, visited: 'bad' } },
      { progress: { ...d.progress, faith: 'ember' } },
      { progress: { ...d.progress, war: 'moon' } },
      { progress: { ...d.progress, war: { side: 'unknown' } } },
      { progress: { ...d.progress, war: { side: 'sun', gear: 7 } } },
      { progress: { ...d.progress, tonics: 'swift' } },
      { progress: { ...d.progress, rumours: { fox: 'active' } } },
      { progress: { ...d.progress, rings: {} } },
      { progress: { ...d.progress, nectar: {} } },
      { progress: { ...d.progress, titles: 'bad' } },
      { progress: { ...d.progress, pendingItems: [null] } },
      { progress: { ...d.progress, hearth: { seed: 12345, k: -4 } } },
      { progress: { ...d.progress, story: { on: { q: null }, done: {} } } },
      { avatar: { ...d.avatar, xp: 'bad' } },
    ];
    const bad = cases.some((obj) => writeSlot(JSON.stringify({ ...d, ...obj }), true));
    return [bad, localStorage.getItem(key) === before, readSlot(true)?.seed];
  }, second);
  assert.deepEqual(corrupt, [false, true, two.seed]);
  const durations = await p.evaluate(async () => {
    const { readSlot } = await import('/src/save/archive.js');
    const { migrateHero } = await import('/src/save/hero.js');
    const d = readSlot();
    d.clock = 100;
    Object.assign(d.progress, { faith: { ends: 160 }, tonics: { swift: 155 }, rumours: { fox: 119, bear: 99 } });
    migrateHero(d);
    migrateHero(d);
    const { faith, tonics, rumours } = d.progress;
    const left = (t) => +(t - d.clock).toFixed(3);
    return [left(faith.ends), left(tonics.swift), left(rumours.fox), 'bear' in rumours];
  });
  assert.deepEqual(durations, [60, 55, 19, false]);
  const oldHands = await p.evaluate(async () => {
    const { BAG_LIMIT } = await import('/src/core/validation.js');
    const { readSlot, decodeCampaign } = await import('/src/save/archive.js');
    const { migrateHero } = await import('/src/save/hero.js');
    const d = readSlot();
    d.avatar.classId = 'warrior';
    d.gear.mainhand = { id: 'hammer', name: 'Hammer', equipSlot: 'mainhand', weapon: 'hammer' };
    d.gear.offhand = { id: 'buckler', name: 'Shield', equipSlot: 'offhand' };
    d.bag = Array(BAG_LIMIT).fill({ id: 'item_potion_001', name: 'Potion' });
    const migrated = migrateHero(d);
    const saved = decodeCampaign(JSON.stringify(migrated));
    return [saved?.bag.length === BAG_LIMIT, saved?.gear.offhand, saved?.progress.pendingItems?.map((it) => it.id)];
  });
  assert.deepEqual(oldHands, [true, null, ['buckler']]);
  await title(18350);
  await p.waitForSelector('#recoverSave');
  await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.click('#recoverSave')]);
  await startCampaign(p, { resume: true });
  assert.equal((await saved(second)).seed, two.seed);
  assert.equal((await saved(second + '.previous')).seed, one.seed);
  assert.deepEqual(await saved(), converted);
  const race = await p.evaluate(async (key) => {
    const { saveCampaign } = await import('/src/save/campaign.js');
    localStorage.setItem(key, localStorage.getItem(key + '.previous'));
    return [saveCampaign(), JSON.parse(localStorage.getItem(key)).seed];
  }, second);
  assert.deepEqual(race, [false, one.seed]);
  assert.deepEqual(errors, []);
  console.log('Campaign integrity, rollback, stale tab, atlas, lead and Shift+M passed.');
} finally {
  await browser.close();
}
