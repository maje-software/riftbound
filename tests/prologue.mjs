// The opening must run before a fresh solo game, without consuming a save or holding up later visits.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({
  headless: true,
  skipPrologue: false,
  fullGround: !!process.env.FILM,
  defaultViewport: { width: 1366, height: 768 },
});
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => {
    console.log('Page error', e.message);
    errors.push(e.message);
  });
  const film = async (name) => {
    if (process.env.FILM) await p.screenshot({ path: '/tmp/eqfilm-' + name + '.jpg', quality: 90 });
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const sel = '#prologue[open]';
  await p.goto(base + '?seed=12345');
  await p.waitForSelector('#watchPrologue', { visible: true, timeout: 12000 });
  await p.click('[data-class=ranger]');
  await p.click('[data-race=vulpin]');
  await film('step1');
  await p.click('#watchPrologue');
  await p.waitForSelector(sel, { visible: true });
  await p.keyboard.press('Space');
  await p.waitForFunction(() => document.querySelector('[data-cmd=pause]').textContent === 'Play');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.$eval(sel, (el) => el.dataset.scene), '1');
  await p.keyboard.press('Escape');
  await p.waitForSelector(sel, { hidden: true });
  assert.equal(await p.evaluate(() => __riftboundDebug.peek().player.originLocked || false), false);
  await p.click('#acceptOrigin');
  await p.click('[data-body=female]');
  await film('step2');
  await p.click('#start');
  await p.waitForSelector(sel, { visible: true, timeout: 6000 });
  for (let i = 0; i < 6; i++) {
    if (i) await p.click('[data-jump="' + i + '"]');
    assert.equal(await p.$eval(sel, (el) => +el.dataset.scene), i);
    assert.ok((await p.$eval('#prologue .lines div', (el) => el.textContent.length)) > 62);
    if (process.env.FILM) await wait(i === 5 ? 2900 : i === 1 ? 1250 : 710);
    await film(i);
  }
  assert.equal(await p.evaluate(() => document.querySelector('#overlay').style.display === 'none'), false);
  await p.click('[data-cmd=next]');
  await p.waitForSelector(sel, { hidden: true });
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  const after = await p.evaluate(() => {
    let a = __riftboundDebug.peek().player;
    return [a.raceId, a.classId, a.bodyId, localStorage.getItem('riftbound.prologue.seen.v1')];
  });
  assert.deepEqual(after, ['vulpin', 'ranger', 'female', '1']);
  await p.goto(base + '?seed=12345');
  await startCampaign(p);
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none', { timeout: 6000 });
  assert.equal(await p.$(sel), null);
  assert.deepEqual(errors, []);
  console.log('Prologue preview, pause, skip, six scenes, character handoff and repeat visit passed');
} finally {
  await browser.close();
}
