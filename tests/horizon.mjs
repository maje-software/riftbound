// Camera, weather anchoring, phase dial and two-way crossings in the campaign.
import puppeteer, { base, startCampaign } from './browser.mjs';
import assert from 'node:assert/strict';
const b = await puppeteer.launch({
  headless: true,
  fullGround: !!process.env.HORIZON,
  args: ['--disable-gpu'],
  defaultViewport: { width: 1440, height: 900 },
});
try {
  const page = await b.newPage(),
    errors = [];
  page.on('pageerror', (e) => {
    console.error(e.stack?.slice(0, 400));
    errors.push(e.message);
  });
  await page.goto(base + '?seed=12345&manual');
  await page.waitForSelector('#acceptOrigin', { visible: true });
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const run = await page.evaluate(async () => {
    const { setHour } = await import('/src/world/day.js');
    const { cam, W, H, zoom, setZoom } = await import('/src/render/canvas.js');
    const { horizonFrame } = await import('/src/ui/armillary.js');
    const { field } = await import('/src/render/drift.js');
    const { port, dock } = await import('/src/world/tide.js');
    const { frontSettings } = await import('/src/save/settings.js');
    const { focus } = await import('/src/core/scout.js');
    const { pointer } = await import('/src/render/pointer.js');
    const D = __riftboundDebug,
      a = D.peek().player;
    a.inv = 999;
    const tick = (n = 2) => {
      D.step(1 / 60, n);
      horizonFrame(n / 60);
      D.render();
    };
    D.teleport(6130, 6984);
    tick();
    const clock = [];
    for (const t of [0, 5.61, 7, 12, 14, 18.9, 19.9]) {
      setHour(t);
      horizonFrame(0.033);
      const dial = document.querySelector('.ephemeris');
      clock.push(dial?.textContent.split(' · ')[0]);
    }
    const here = [a.x, a.y],
      originalX = cam.x;
    Object.assign(pointer, { x: innerWidth - 2, y: innerHeight * 0.5, inside: true });
    for (let i = 0; i < 10; i++) horizonFrame(0.05);
    tick();
    const moved = cam.x - originalX,
      scout = focus() != null;
    const stood = here[0] === a.x && here[1] === a.y;
    document.querySelector('#scoutReturn').click();
    tick();
    const centered = !focus() && Math.abs(cam.x - originalX) < 1;
    pointer.inside = false;
    frontSettings.edgeScroll = false;
    // A small change in zoom should move a cloud only by the camera's scale relative to its centre.
    const tests = [];
    for (const z of [1, 1.01, 1.4, 0.82]) {
      setZoom(z);
      const v = await import('/src/render/canvas.js');
      cam.x = 6130 - v.W * 0.5;
      cam.y = 6984 - v.H * 0.5;
      field(6130 * 0.81 + 50, 6984 * 0.81 - 42, 0.81, 2500, 1880, 100, 100, (x, y) =>
        tests.push([Math.round(x - v.W / 2), Math.round(y - v.H / 2)]),
      );
    }
    D.zoomNow();
    const { chartPoint } = await import('/src/world/navigation.js');
    window.embark = (back) => {
      const where = back ? dock : port;
      D.teleport(where.x, where.y);
      D.keys({});
      tick(4);
      D.interact();
      tick(3);
      const west = a.voyage.westbound;
      D.act({ type: 'jump' });
      tick(back ? 1050 : 480);
      const middle = chartPoint(a);
      const facing = Math.sign(Math.cos(a.voyage.heading));
      D.keys({ s: true });
      tick(8);
      const manual = !a.voyage.helm;
      D.keys({});
      tick(22);
      return { west, middle, facing, manual };
    };
    window.disembark = (back) => {
      D.act({ type: 'jump' });
      D.step(1 / 60, 3000);
      const there = back ? port : dock;
      D.interact();
      tick(3);
      return !a.voyage && Math.hypot(a.x - there.x, a.y - there.y) < 85;
    };
    return { clock, moved, scout, stood, centered, tests };
  });
  console.log(run);
  assert.deepEqual(run.clock, ['Midnight', 'Sunrise', 'Morning', 'Midday', 'Afternoon', 'Sunset', 'Twilight']);
  assert(run.scout && run.stood && run.centered && run.moved > 40);
  assert.deepEqual(run.tests, Array(4).fill([50, -42]));
  for (const back of [false, true]) {
    const { west, middle, facing, manual } = await page.evaluate((r) => window.embark(r), back);
    assert.equal(west, !back);
    assert(middle.x < -2000 && middle.x > -27000 && manual);
    assert.equal(facing, back ? 1 : -1, 'The ship should point toward its destination on the atlas');
    if (process.env.HORIZON) {
      await new Promise((r) => setTimeout(r, 1430));
      await page.screenshot({ path: process.env.HORIZON + Number(back) + '.jpg', quality: 96 });
    }
    assert(await page.evaluate((r) => window.disembark(r), back), 'Missed the far pier');
    assert.equal(await page.$('#seaPassage'), null);
  }
  assert.deepEqual(errors, []);
  console.log('Both sailing directions, helm override, edge return and sky checks passed');
} finally {
  await b.close();
}
