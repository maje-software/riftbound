// Auras use the local character, including heals from nearby allies. Their timers ignore real elapsed time.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((arg) => arg.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345&coop=4');
  await page.waitForSelector('[data-class=hemomancer]');
  await page.click('[data-class=hemomancer]');
  await startCampaign(page);
  const observed = await page.evaluate(async () => {
    const { state, slots, localSlot } = await import('/src/core/state.js');
    const { ancient, CHAIN } = await import('/src/encounters/ancient.js');
    const { crimson } = await import('/src/player/abilities/hemomancer.js');
    const { renderHud, setHudNextAt } = await import('/src/ui/hud.js');
    const a = localSlot.avatar,
      ally = slots[1];
    const refresh = () => {
      setHudNextAt(0);
      renderHud();
      return Array.from(document.querySelectorAll('#effects li'), (li) => li.getAttribute('aria-label'));
    };
    // A remote shield should never be reported as ours.
    ally.avatar.barrier = 700;
    ally.avatar.barrierUntil = state.time + 20;
    a.shell = 47;
    a.shellEnd = state.time + 6;
    a.slowFor = 0.1;
    a.slowTo = CHAIN.slowTo;
    ancient.hazards.push({ kind: 'chain', pid: localSlot.id, age: 1.5, wait: 0.5, holds: true });
    localSlot.progress.tonics = { swift: state.time + 123 };
    const magic = crimson(ally);
    magic.bond = { p: ally.avatar, q: a, end: state.time + 8, share: 0.4 };
    const first = refresh(),
      same = refresh();
    ancient.hazards.pop();
    a.slowFor = 0;
    a.shell = 0;
    const cleared = refresh();
    a.guardUntil = state.time + 7;
    a.barrier = 80;
    a.barrierUntil = state.time + 8;
    Object.assign(a, {
      frenzyUntil: state.time + 8,
      leechUntil: state.time + 8,
      bannerUntil: state.time + 0.2,
      instinctUntil: state.time + 6,
    });
    localSlot.progress.tonics.fury = state.time + 90;
    const stacked = refresh();
    return { first, same, cleared, stacked };
  });
  assert.deepEqual(observed.first, observed.same);
  assert.match(observed.first[0], /Debuff · Ghostly Chains · 4s/);
  assert.match(observed.first.join(' '), /Crimson Shell · 6s · Absorbs 47/);
  assert.ok(!observed.first.some((x) => x.includes('700')));
  assert.match(observed.cleared.join(' '), /Hemorrhagic Bond · 8s · Share 40%/);
  assert.match(observed.cleared.join(' '), /Quicksilver · 2:03/);
  assert.ok(!observed.cleared.some((x) => /Chains|Shell/.test(x)));
  assert.equal(observed.stacked.length, 8);
  assert.match(observed.stacked.at(-1), /Tonic of Fury/);
  await page.hover('#effects li');
  await page.waitForSelector('#effects .effectInfo', { visible: true });
  await page.click('#soundToggle');
  assert.equal(await page.$eval('#soundToggle', (b) => b.getAttribute('aria-pressed')), 'false');
  await page.keyboard.press('n');
  assert.equal(await page.$eval('#soundToggle', (b) => b.getAttribute('aria-pressed')), 'true');
  for (const [width, height] of [
    [1366, 768],
    [1024, 768],
    [800, 600],
    [390, 844],
  ]) {
    await page.setViewport({ width, height });
    const overlap = await page.evaluate(() => {
      const box = (id) => document.getElementById(id).getBoundingClientRect();
      const audio = box('soundToggle'),
        bar = box('skillbar'),
        row = box('effects');
      return (
        row.top < box('top').bottom ||
        row.bottom > box('sworn').top ||
        audio.width < 1 ||
        audio.left > 80 ||
        audio.top < innerHeight / 2 ||
        (audio.right > bar.left && audio.bottom > bar.top)
      );
    });
    assert.ok(!overlap, 'frame layout at ' + width);
  }
  assert.deepEqual(errors, []);
  console.log('Status effects, shared healing, debuffs, audio controls and portrait layout passed.');
} finally {
  await browser.close();
}
