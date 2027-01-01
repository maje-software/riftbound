// Character screen, saved appearance, and visual profile migration on resume.
import assert from 'node:assert/strict';
import puppeteer, { acceptOrigin, base, startCampaign } from './browser.mjs';
import { alter, part, validStyle, styleCount } from '../src/player/appearance.js';
import { CLASS_DEFS } from '../src/player/classes.js';

const sample = { skin: 4, hair: 3, eye: 5, dye: 2, cut: 1, mark: 4 };
let code = 0;
for (const [partName, n] of Object.entries(sample)) code = alter(code, partName, n);
for (const [partName, n] of Object.entries(sample)) assert.equal(part(code, partName), n);
for (const bad of [undefined, null, NaN, '4', -1, 1.5, styleCount]) assert.equal(validStyle(bad), 0);

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  const on = (selector) => page.$eval(selector, (element) => element.getAttribute('aria-pressed') === 'true');
  const visible = (selector) => page.$eval(selector, (el) => el.getClientRects().length > 0);
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('#acceptOrigin', { visible: true });
  assert.equal(await visible('#start'), false, 'Choose origins before entering the world');
  assert.equal(await page.$('[data-camp]'), null, 'A new hero never needs to choose a camp');
  for (const key of ['race', 'class']) {
    const options = await page.$$eval('#originPicker [data-' + key + ']', (els, k) => els.map((e) => e.dataset[k]), key);
    if (key === 'race') assert.deepEqual(options.sort(), ['dreadborn', 'human', 'stonekin', 'sylvan', 'tidekin']);
    else assert.equal(new Set(options).size, 6);
    for (const id of options) {
      const selector = '[data-' + key + '=' + id + ']';
      await page.click(selector);
      assert.ok(await on(selector), id);
      if (key === 'race') {
        assert.ok(await visible('#originPicker .where'), id);
        assert.match(await page.$eval('#originPicker .where', (el) => el.innerText), /Emberwatch/i, id);
      } else {
        const label = await page.$eval('#originPicker .firstAttack', (el) => el.innerText);
        assert.ok(label.includes(CLASS_DEFS[id].names[0]), id);
      }
    }
  }
  await page.click('[data-class=ranger]');
  await page.click('[data-race=sylvan]');
  await acceptOrigin(page);
  assert.equal(await visible('#acceptOrigin'), false, 'Only one primary action at a time');
  assert.ok(await visible('#start'));
  await page.click('[data-body=female]');
  for (const n of ['skin', 'hair', 'eye', 'dye']) await page.click('[data-paint=' + n + '][data-tone="' + sample[n] + '"]');
  await page.click('[data-step=cut][data-dir="1"]');
  await page.click('[data-step=mark][data-dir="-1"]');
  await page.click('[data-turn="1"]');
  await page.click('[data-walk]');
  assert.ok(await on('[data-walk]'));
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('riftbound.profile')).styleCode), code);
  await page.click('#backOrigin');
  await page.waitForSelector('#acceptOrigin', { visible: true });
  assert.equal(await visible('#start'), false);
  assert.ok(await on('[data-class=ranger]'));
  assert.ok(await on('[data-race=sylvan]'));
  await acceptOrigin(page);
  assert.ok(await on('[data-body=female]'));
  assert.ok(await on('[data-paint=skin][data-tone="4"]'));
  await page.click('#start');
  const saved = await page.evaluate(async () => {
    const { saveCampaign } = await import('/src/save/campaign.js');
    const { player, bag } = await import('/src/core/state.js');
    const { grantPattern, equipRelic } = await import('/src/items/gear.js');
    const { pattern } = await import('/src/items/regalia.js');
    const { VENDORS } = await import('/src/items/vendors.js');
    const hood = pattern(player.classId, 'head');
    grantPattern(hood, hood.rarity);
    equipRelic(bag.length - 1);
    VENDORS.gems.wares.find((w) => w.cut === 'head').give();
    if (!saveCampaign()) throw Error('Saving failed');
    localStorage.removeItem('riftbound.profile');
    return { styleCode: JSON.parse(localStorage.getItem('riftbound-firstlight-v1')).avatar.styleCode, look: player.look };
  });
  assert.equal(saved.styleCode, code);
  assert.equal(saved.look.head.material, 'Scale');
  assert.equal(saved.look.head.gem, 'Topaz Eye');
  // Try the keyboard shortcuts with a save in place. Back must restore the Continue action.
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('#continueGame', { visible: true });
  await page.focus('#playerName');
  await page.keyboard.press('Enter');
  assert.ok(await visible('#backOrigin'));
  assert.equal(await visible('#continueGame'), false);
  await page.keyboard.press('Escape');
  assert.ok(await visible('#acceptOrigin'));
  assert.ok(await visible('#continueGame'));
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#continueGame')]);
  assert.equal(new URL(page.url()).searchParams.get('resume'), '1');
  await page.waitForSelector('#start', { visible: true });
  assert.deepEqual(await page.evaluate(() => __riftboundDebug.peek().player.look), saved.look, 'Saved preview kept the gear');
  assert.equal(await visible('#acceptOrigin'), false, 'Resume skips origin selection');
  assert.equal(await visible('#originPicker .where'), false, 'Restyling a saved hero does not advertise a fresh start');
  for (const selector of ['[data-class=ranger]', '[data-race=sylvan]', '[data-body=female]', '[data-paint=skin][data-tone="4"]'])
    assert.ok(await on(selector), 'Restored preview ' + selector);
  assert.ok(await page.$eval('[data-class=mage]', (b) => b.disabled), 'Resume keeps the class');
  assert.ok(await page.$eval('[data-race=human]', (b) => b.disabled), 'Resume keeps the race');
  await page.click('[data-paint=eye][data-tone="1"]');
  code = alter(code, 'eye', 1);
  await startCampaign(page, { resume: true });
  assert.deepEqual(await page.evaluate(() => __riftboundDebug.peek().player.look), saved.look, 'Restyling kept the gear');
  assert.equal(await page.evaluate(() => window.__riftboundDebug.peek().player.styleCode), code);
  assert.deepEqual(errors, []);
  console.log('Character screen and appearance persistence passed');
} finally {
  await browser.close();
}
