// Open the real atlas during a fatal descent. Visiting a waypoint must never cancel the fall.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((s) => s.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 760 } });
try {
  const p = await browser.newPage();
  const faults = [];
  p.on('pageerror', (e) => faults.push(e.message));
  await p.goto(base + '?seed=12345&manual');
  await startCampaign(p);
  const test = await p.evaluate(async () => {
    const D = __riftboundDebug,
      { state, player } = await import('/src/core/state.js'),
      { chasms } = await import('/src/world/chasms.js'),
      { progress } = await import('/src/player/progress.js'),
      { safeTravel, waypoints } = await import('/src/world/waypoints.js'),
      { mapFrame } = await import('/src/ui/mapFrame.js'),
      { fitSurface, projectCoast } = await import('/src/render/worldChart.js');
    const home = waypoints.find((w) => w.id === 'home');
    D.peek().enemies.length = 0;
    const tick = (n) => D.step(1 / 60, n);
    window.refresh = () => {
      tick(3);
      D.render();
      mapFrame();
      mapFrame();
    };
    window.pin = () => {
      const c = document.querySelector('#atlas canvas'),
        r = c.getBoundingClientRect(),
        v = fitSurface({ scale: 0 }, c.width, c.height),
        q = projectCoast(home);
      return [
        r.x + r.width * (0.5 + ((q.x - v.x) * v.scale) / c.width),
        r.y + r.height * (0.5 + ((q.y - v.y) * v.scale) / c.height),
      ];
    };
    window.checkFall = (n) => {
      tick(n);
      return [player.x, player.y, player.fallT > 0, state.dead, state.talentsPaused];
    };
    window.debugJump = () => D.act({ type: 'mapJump', chart: 'ground', x: home.x, y: home.y });
    D.teleport(home.x, home.y);
    refresh();
    const eligible = safeTravel() && progress().waypoints.includes(home.id);
    D.teleport(home.x + 210, home.y);
    D.act({ type: 'frontAction', op: 'travel', id: home.id });
    tick(2);
    const arrived = Math.hypot(player.x - home.x, player.y - home.y) < 2;
    const pit = chasms.find((c) => c.pit && !c.bridge);
    progress().skyborne = true;
    player.alt = 0.65;
    D.keys({ ' ': true });
    D.teleport(pit.x, pit.y);
    tick(5);
    D.keys({});
    for (let i = 0; i < 100 && !player.fallT; i++) tick(1);
    return { eligible, arrived, locked: player.fallLocked && !safeTravel(), pos: [pit.x, pit.y] };
  });
  assert(test.eligible && test.arrived && test.locked, JSON.stringify(test));
  await p.keyboard.press('m');
  await p.evaluate(() => refresh());
  await p.waitForSelector('#atlas canvas', { visible: true });
  await p.waitForFunction(() => document.querySelector('#atlas canvas').getBoundingClientRect().width > 300);
  const [x, y] = await p.evaluate(() => pin());
  await p.mouse.move(x, y);
  await p.waitForFunction(() => document.querySelector('.mapTip')?.textContent.includes('click to travel'));
  await p.mouse.click(x, y);
  assert.deepEqual(await p.evaluate(() => checkFall(4)), [...test.pos, true, false, true]);
  await p.evaluate(() => debugJump());
  assert.deepEqual(await p.evaluate(() => checkFall(2)), [...test.pos, true, false, true]);
  await p.keyboard.press('Escape');
  assert.equal((await p.evaluate(() => checkFall(90)))[3], true);
  assert.deepEqual(faults, []);
  console.log('Travel on land works. Atlas and debug travel cannot interrupt a fall. Closing the map resumes descent.');
} finally {
  await browser.close();
}
