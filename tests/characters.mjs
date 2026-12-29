// Separate local characters, including a legacy save, and a selected host campaign through the real relay.
import assert from 'node:assert/strict';
import puppeteer, { base, relayQuery, startCampaign, takePicture } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const navigate = (selector) => Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click(selector)]);
  const name = (text) =>
    page.$eval(
      '#playerName',
      (el, value) => {
        el.value = value;
        el.dispatchEvent(new Event('input'));
      },
      text,
    );
  const key = 'riftbound-firstlight-v1';
  const original = () => page.evaluate((k) => localStorage.getItem(k), key);
  await page.goto(base + '?manual&seed=12345' + relayQuery);
  await name('Rowan');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  await page.evaluate(async () => {
    const { player } = await import('/src/core/state.js');
    player.xp = 13;
    if (!(await import('/src/save/campaign.js')).saveCampaign()) throw Error('Save failed');
  });
  const first = await original();
  await page.goto(base + '?manual' + relayQuery);
  await page.waitForSelector('#heroRoster');
  await name('Ash');
  await page.click('[data-class=mage]');
  await page.click('#acceptOrigin');
  await navigate('#start');
  await page.waitForSelector('body.playing');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#switchHero');
  await takePicture(page, 'switch-character');
  await navigate('#switchHero');
  await page.waitForSelector('#heroRoster');
  assert.equal(await original(), first);
  const choices = await page.$$eval('#heroRoster option', (options) => options.map((o) => [o.value, o.textContent]));
  assert.equal(choices.length, 2);
  assert.match(choices[0][1], /Ash.*Mage/);
  assert.match(choices[1][1], /Rowan.*Ranger/);
  const second = await page.evaluate((k) => localStorage.getItem(k), key + '.hero.' + choices[0][0]);
  assert.notEqual(JSON.parse(second).seed, 12345);
  await takePicture(page, 'saved-heroes');
  assert.equal(await page.$eval('#overlay', (el) => el.scrollHeight <= el.clientHeight), true);
  // Title imports add a hero, even with the same name, class and world as an existing one.
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load' }),
    page.$eval(
      '#titleFile',
      (input, raw) => {
        const transfer = new DataTransfer();
        transfer.items.add(new File([raw], 'copy.json', { type: 'application/json' }));
        input.files = transfer.files;
        input.dispatchEvent(new Event('change'));
      },
      second,
    ),
  ]);
  const copy = new URL(page.url()).searchParams.get('hero');
  assert.match(copy, /^[0-9a-f]{24}$/);
  assert.notEqual(copy, choices[0][0]);
  assert.equal(await original(), first);
  await page.goto(base + '?manual' + relayQuery);
  const copies = await page.$$eval('#heroRoster option', (options) => options.map((o) => o.textContent));
  assert.equal(copies.length, 3);
  assert.equal(new Set(copies).size, 3);
  // A damaged character can still recover while the healthy ones remain selectable.
  await page.evaluate(
    (k) => {
      localStorage.setItem(k + '.previous', localStorage.getItem(k));
      localStorage.setItem(k, 'broken');
    },
    key + '.hero.' + copy,
  );
  // Pick an older hero. The title had preloaded the newer hero's world.
  await page.goto(base + '?manual' + relayQuery);
  await page.select('#heroRoster', copy);
  assert.ok(await page.$('#recoverSave'));
  assert.ok(await page.$eval('#continueGame', (b) => b.disabled));
  assert.ok(await page.$eval('#playSavedHero', (b) => b.disabled));
  await page.select('#heroRoster', 'first');
  assert.equal(await page.$('#recoverSave'), null);
  await navigate('#continueGame');
  await page.waitForSelector('#start', { visible: true });
  assert.equal(await page.$eval('#playerName', (el) => el.value), 'Rowan');
  const hero = () =>
    page.evaluate(async () => {
      const { player, localSlot } = await import('/src/core/state.js');
      const { worldSeed } = await import('/src/core/seed.js');
      return [localSlot.name, player.classId, player.xp, worldSeed];
    });
  assert.deepEqual(await hero(), ['Rowan', 'ranger', 13, 12345]);
  await navigate('#hostBtn');
  await page.waitForSelector('#roomInfo .code');
  await startCampaign(page, { resume: true });
  assert.deepEqual(await hero(), ['Rowan', 'ranger', 13, 12345]);
  const code = await page.$eval('#roomInfo .code', (el) => el.textContent);
  const guest = await (await browser.createBrowserContext()).newPage();
  guest.on('pageerror', (e) => errors.push(e.message));
  await guest.goto(base + '?mp=' + code + relayQuery);
  await guest.waitForFunction(() => window.__riftboundDebug?.net().status === 'connected');
  await startCampaign(guest);
  await page.waitForFunction(() => __riftboundDebug.peek().slots[1]?.avatar.originLocked);
  assert.equal(await guest.evaluate(async () => (await import('/src/core/seed.js')).worldSeed), 12345);
  assert.ok(await page.evaluate(async () => (await import('/src/save/campaign.js')).saveCampaign()));
  assert.equal(await page.evaluate((k) => localStorage.getItem(k), key + '.hero.' + choices[0][0]), second);
  // Continue with the preloaded save, then the older one that needs a different world.
  await guest.close();
  await page.goto(base + '?manual' + relayQuery);
  await page.select('#heroRoster', 'first');
  await page.click('#playSavedHero');
  await page.waitForSelector('body.playing');
  assert.deepEqual(await hero(), ['Rowan', 'ranger', 13, 12345]);
  await page.goto(base + '?manual' + relayQuery);
  await page.select('#heroRoster', choices[0][0]);
  await navigate('#playSavedHero');
  await page.waitForSelector('body.playing');
  assert.deepEqual(await hero(), ['Ash', 'mage', 0, JSON.parse(second).seed]);
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#start', { visible: true });
  assert.equal(await page.$('body.playing'), null);
  assert.deepEqual(errors, []);
  console.log('Separate heroes, save and switch, and hosting the selected campaign passed.');
} finally {
  await browser.close();
}
