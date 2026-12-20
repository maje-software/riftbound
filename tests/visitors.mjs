// Two independent browser stores, two rooms and a changed seed through the real relay.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const idx = process.argv.indexOf('--relay');
const url = (code, seed = 12345) =>
  base + '?mp=' + code + '&seed=' + seed + (idx < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[idx + 1]));
const browser = await puppeteer.launch({
  headless: true,
  defaultViewport: { width: 1280, height: 800 },
  args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'],
});
const errors = [];
const shot = async (page, id) => {
  if (process.env.SHOTS) await page.screenshot({ path: '/tmp/vis-' + id + '.jpg', quality: 91 });
};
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
  await g.click('[data-race=vulpin]');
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
  const first = await h.evaluate(async () => {
    const { slots, asPlayer } = await import('/src/core/state.js');
    const { gainXp } = await import('/src/player/progress.js');
    const { grantPattern } = await import('/src/items/gear.js');
    const { saveVisitor } = await import('/src/save/visitors.js');
    const s = slots[1];
    asPlayer(s, () => {
      gainXp(s.avatar.nextXp - s.avatar.xp + 8);
      grantPattern({ equipSlot: 'ring', name: 'Guest ring', icon: '◌', stats: { haste: 3 } }, 'Common');
      s.lootState.coins = 217;
      s.progress.roadWins = 4;
    });
    s.privDirty = true;
    saveVisitor(s);
    return [s.visitorState, s.avatar.classId, s.avatar.raceId, s.avatar.level, slots[0].avatar.level];
  });
  console.log(first);
  assert.deepEqual(first, ['saved', 'ranger', 'vulpin', 2, 1]);
  await g.waitForFunction(() => session.visitorState === 'saved' && st.bag.some((o) => o.name === 'Guest ring'));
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
  await h.goto('about:blank');
  g = observe(await visitors.newPage());
  await join(9642);
  await g.waitForSelector('#visitorRoster', { visible: true });
  await shot(g, 'title');
  const id = await g.$eval('#visitorRoster', (s) => s.options[1].value);
  await g.select('#visitorRoster', id);
  await startCampaign(g, { resume: true });
  await g.waitForFunction(() => st.player.originLocked && st.player.level === 2);
  await g.waitForFunction(() => st.bag.some((o) => o.name === 'Guest ring'));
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
  assert.deepEqual(back, [2, 8, 'ranger', 'vulpin', 217, 4, true, false]);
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
  assert.deepEqual(errors, []);
  console.log('Returning guest, solo export, room testing, private recap and separate inventory passed.');
} finally {
  await browser.close();
}
