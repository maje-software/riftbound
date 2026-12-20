// Exercise the same cut, controls and hero handoff on Vite, the portable server and offline HTML.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
import { chapters, captions } from '../src/ui/riftFilm.js';
const base = process.argv.find((a) => /^(https?|file):/.test(a)) || 'http://localhost:5173/';
const offline = base.startsWith('file:');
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
    if (process.env.FILM) await p.screenshot({ path: '/tmp/rift-' + name + '.jpg', quality: 90 });
  };
  const sel = '#prologue[open]',
    movie = sel + ' video';
  const paused = () => p.$eval(movie, (v) => v.paused);
  const playing = () =>
    p.waitForFunction(() => {
      const v = document.querySelector('#prologue[open] video');
      return v && !v.paused && v.readyState >= 2 && v.currentTime > 0;
    });
  const checkChapter = async (i) => {
    await p.waitForFunction(
      ([index, t]) => {
        const el = document.getElementById('prologue'),
          v = el.querySelector('video');
        return +el.dataset.scene === index && !v.seeking && Math.abs(v.currentTime - t) < 0.05;
      },
      {},
      [i, chapters[i][0]],
    );
    assert.ok(await paused(), 'Chapter changes should preserve pause.');
  };
  if (offline) await p.setOfflineMode(true);
  await p.goto(base + '?seed=12345');
  await p.waitForSelector('#watchPrologue', { visible: true });
  // Viewers of both earlier cuts should still get the invasion on a fresh solo campaign.
  await p.evaluate(() => {
    localStorage.setItem('riftbound.prologue.seen.v1', '1');
    localStorage.setItem('riftbound.prologue.seen.v2', '1');
  });
  await p.click('[data-class=ranger]');
  await p.click('[data-race=vulpin]');
  await film('step1');
  await p.click('#watchPrologue');
  await playing();
  const [src, duration] = await p.$eval(movie, (v) => [v.currentSrc, v.duration]);
  assert.match(src, offline ? /^blob:/ : /\/assets\/video\/rift\.webm$/);
  assert.ok(Math.abs(duration - 52) < 0.1, 'Expected the 52-second cut of The Rift');
  assert.equal(chapters[0][0], 0);
  assert.equal(chapters.length, 10);
  for (const [i, [start, title]] of chapters.entries()) {
    assert.ok(title.trim() && start < duration && (!i || start > chapters[i - 1][0]));
  }
  assert.ok(captions.length > 0);
  for (const [i, [start, end, text]] of captions.entries()) {
    assert.ok(start >= 0 && text.trim() && start < end && end <= duration + 0.05, 'Invalid caption ' + i);
    assert.ok(!i || start >= captions[i - 1][1], 'Overlapping caption ' + i);
  }
  await p.keyboard.press('Space');
  assert.ok(await paused());
  await p.keyboard.press('ArrowRight');
  await checkChapter(1);
  await p.keyboard.press('ArrowLeft');
  await checkChapter(0);
  assert.equal(await p.$eval('#prologue .lines', (el) => el.hidden), true);
  assert.equal(await p.$eval('[data-cmd=captions]', (el) => el.getAttribute('aria-pressed')), 'false');
  await p.keyboard.press('c');
  assert.equal(await p.$eval('#prologue .lines', (el) => el.textContent), captions[0][2]);
  for (const [from, to, text] of captions.slice(1)) {
    await p.$eval(
      movie,
      (v, t) => {
        v.currentTime = t;
      },
      (from + to) / 2,
    );
    await p.waitForFunction((str) => document.querySelector('#prologue .lines').textContent === str, {}, text);
  }
  await p.click('[data-cmd=captions]');
  assert.equal(await p.$eval('#prologue .lines', (el) => el.hidden), true);
  const muted = await p.$eval(movie, (v) => v.muted);
  await p.keyboard.press('n');
  assert.equal(await p.$eval(movie, (v) => v.muted), !muted);
  await p.keyboard.press('Escape');
  await p.waitForSelector(sel, { hidden: true });
  assert.equal(await p.evaluate(() => __riftboundDebug.peek().player.originLocked || false), false);
  await p.click('#acceptOrigin');
  await p.click('[data-body=female]');
  await film('step2');
  await p.click('#start');
  await playing();
  await p.waitForSelector('#prologue.idle', { timeout: 6000 });
  await p.keyboard.press('Space');
  for (let i = 0; i < chapters.length; i++) {
    await p.click('[data-jump="' + i + '"]');
    await checkChapter(i);
    await film(i);
  }
  assert.equal(await p.evaluate(() => document.querySelector('#overlay').style.display === 'none'), false);
  await p.$eval(movie, (v) => {
    v.currentTime = v.duration - 0.5;
  });
  await p.keyboard.press('Space');
  await p.waitForSelector(sel, { hidden: true });
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  const after = await p.evaluate(() => {
    let a = __riftboundDebug.peek().player;
    return [a.raceId, a.classId, a.bodyId, localStorage.getItem('riftbound.prologue.seen.v3')];
  });
  assert.deepEqual(after, ['vulpin', 'ranger', 'female', '1']);
  await p.goto(base + '?seed=12345');
  await startCampaign(p);
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none', { timeout: 6000 });
  assert.equal(await p.$(sel), null);
  assert.deepEqual(errors, []);
  console.log('The Rift replay, controls, captions, all chapters, hero handoff and repeat visit passed');
} finally {
  await browser.close();
}
