// An idle HUD should leave labels in place. A long or filtered bag must keep its controls in reach.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';

const errors = [];
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await openGame(browser, { classId: 'ranger', errors });
  await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { bag, player } = await import('/src/core/state.js');
    const { renderHud, setHudNextAt } = await import('/src/ui/hud.js');
    const { togglePanel } = await import('/src/ui/panels.js');
    D.step(1 / 60, 20);
    const refresh = () => {
      setHudNextAt(0);
      renderHud();
    };
    refresh();
    const observer = new MutationObserver(() => {});
    for (const id of ['hptext', 'enText', 'levelText', 'xpText', 'dungeonHud', 'walletHud', 'ritualCount', 'bossCard'])
      observer.observe(document.getElementById(id), { childList: true, attributes: true });
    for (let i = 0; i < 10; i++) refresh();
    if (observer.takeRecords().length) throw Error('Idle HUD rewrote the same status');
    player.hp--;
    refresh();
    if (!observer.takeRecords().some((m) => m.target.id === 'hptext')) throw Error('Changed HP was not painted');
    observer.disconnect();
    for (let i = 0; i < 40; i++) bag.push({ id: 'voucher-' + i, name: 'Moonlit token ' + i, type: 'Material' });
    togglePanel('bagPanel');
    D.step(1 / 60);
    D.render();
  });
  for (const [width, height] of [[1280, 720], [844, 390], [390, 844], [320, 568]]) {
    await page.setViewport({ width, height });
    const result = await page.evaluate(async () => {
      const card = document.querySelector('#bagPanel .inventory-card');
      await Promise.all(card.getAnimations().map((anim) => anim.finished));
      const grid = document.getElementById('bagItems');
      const top = document.getElementById('bagSearch').getBoundingClientRect().top;
      grid.scrollTop = grid.scrollHeight;
      const visible = (el) => {
        const b = el.getBoundingClientRect();
        return b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth;
      };
      return {
        accessible: ['#closeBag', '#bagSearch', '#bagFilter', '#bagWallet', '.bag-help'].every((s) => visible(document.querySelector(s))),
        anchored: top === document.getElementById('bagSearch').getBoundingClientRect().top,
        scroll: grid.scrollTop > 0 && visible(grid.lastElementChild),
        unclipped: [...grid.children].every((el) => el.scrollHeight <= el.clientHeight + 1),
        fits: card.scrollWidth <= card.clientWidth && card.scrollHeight <= card.clientHeight,
      };
    });
    assert.deepEqual(result, { accessible: true, anchored: true, scroll: true, unclipped: true, fits: true }, String(width));
    if (width === 844) await takePicture(page, 'bag-scroll');
  }
  await page.select('#bagFilter', 'Gear');
  assert.match(await page.$eval('#bagItems', (el) => el.textContent), /No matching items/);
  await page.select('#bagFilter', 'All');
  await page.type('#bagSearch', 'token 32');
  assert.match(await page.$eval('#bagResults', (el) => el.textContent), /^Showing 1 of /);
  assert.equal(await page.$eval('#bagItems', (el) => el.scrollTop), 0);
  // A full page and a partial one. Search the entire stash, retaining the original index.
  const last = await page.evaluate(async () => {
    const { bag } = await import('/src/core/state.js');
    for (let i = 40; i < 123; i++) bag.push({ id: 'voucher-' + i, name: 'Moonlit token ' + i, type: 'Material' });
    return bag.length - 1;
  });
  await page.focus('#bagSearch');
  await page.$eval('#bagSearch', (el) => el.select());
  await page.keyboard.press('Backspace');
  assert.equal(await page.$$eval('#bagItems [data-inspect]', (els) => els.length), 48);
  await page.click('#bagNext');
  await page.click('#bagNext');
  assert.equal(await page.$eval('#bagNext', (el) => el.disabled), true);
  const index = () => page.$eval('[aria-label="Moonlit token 122"]', (e) => Number(e.dataset.inspect));
  assert.equal(await index(), last);
  await page.click('#bagPrev');
  assert.equal(await page.$eval('#bagPage', (el) => el.textContent), '2 / 3');
  await page.type('#bagSearch', 'token 122');
  assert.equal(await index(), last);
  assert.equal(await page.$eval('#bagPages', (el) => el.hidden), true);
  assert.deepEqual(errors, []);
  console.log('Idle HUD, live health, bag scrolling and filtering passed at four resolutions');
} finally {
  await browser.close();
}
