// Zone announcements and bird motion across zoom changes. No waiting for the day cycle.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const url = process.argv[2] || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1440, height: 900 } });
try {
  const page = await browser.newPage();
  const faults = [];
  page.on('pageerror', (e) => faults.push(e.message));
  await page.goto(url + '?manual&seed=12345');
  await startCampaign(page);
  await page.evaluate(async () => {
    const { setHour } = await import('/src/world/day.js');
    const { horizonFrame } = await import('/src/ui/armillary.js');
    const { land } = await import('/src/world/tide.js');
    const { SKY, DEEP } = await import('/src/core/constants.js');
    const d = window.__riftboundDebug;
    const pane = document.querySelector('#frontArrival');
    d.peek().player.inv = 999;
    window.hudCheck = async (where, hour) => {
      if (where === 'sky') d.teleport(36548, SKY + 15762);
      if (where === 'deep') d.teleport(36548, DEEP + 15762);
      if (where === 'coast') d.teleport(land[3].x, land[3].y);
      await new Promise((r) => setTimeout(r, 125)); // allow one HUD refresh
      d.step(1 / 60);
      if (hour != null) setHour(hour);
      horizonFrame(1 / 60);
      const anim = pane.getAnimations()[0];
      if (anim) {
        anim.pause();
        anim.currentTime = 500;
      }
      return [pane.hidden, document.querySelector('#frontRegion').textContent, pane.querySelector('time').textContent];
    };
    d.zoomNow();
    d.render();
  });
  const enter = (where, hour) => page.evaluate((w, h) => hudCheck(w, h), where, hour);
  const initial = await enter(null, 9);
  assert(!initial[0] && initial[1] && initial[2].includes('09:00'), 'expected heading and time on first entry');
  const snap = async (name) => {
    if (!process.env.SKY_SHOTS) return;
    await page.evaluate(() => __riftboundDebug.render());
    await page.screenshot({ path: process.env.SKY_SHOTS + name + '.jpg', quality: 93 });
  };
  await snap('entry');
  const fade = await page.evaluate(() => {
    const pane = document.querySelector('#frontArrival');
    const anim = pane.getAnimations()[0];
    const alpha = (t) => {
      anim.currentTime = t;
      return Number(getComputedStyle(pane).opacity);
    };
    const values = [alpha(4999), alpha(5300), alpha(5600)];
    anim.finish();
    return values;
  });
  assert(fade[0] === 1 && fade[1] < 1 && fade[1] > 0 && fade[2] === 0, 'five second hold followed by a fade');
  await page.waitForSelector('#frontArrival[hidden]');
  assert((await enter(null, 22))[0], 'changing time of day must not re-open a banner');
  await snap('quiet');
  const sky = await enter('sky', 22);
  assert(!sky[0] && sky[1] === 'THE SKYREACH' && sky[2].includes('22:00'));
  const deep = await enter('deep');
  assert(!deep[0] && deep[1] === 'THE UNDERROADS');
  const coast = await enter('coast', 10);
  assert(!coast[0] && coast[1].startsWith('VESPERRA'));
  await snap('coast');
  const fits = () => page.evaluate(() => {
    const face = document.querySelector('.ephemeris canvas').getBoundingClientRect();
    const hint = document.querySelector('#frontEvent').getBoundingClientRect();
    return face.width > 0 && hint.width > 0 && face.right <= hint.left;
  });
  assert(await fits(), 'dial overlaps the coastal hint');
  await page.setViewport({ width: 1000, height: 700 });
  assert(await fits(), 'dial overlaps the hint at compact widths');
  await snap('compact');
  await page.setViewport({ width: 1440, height: 900 });
  const checks = await page.evaluate(async () => {
    const { drawVesperra } = await import('/src/render/vesperra.js');
    const view = await import('/src/render/canvas.js');
    const { ctx: g, cam } = view;
    const hero = __riftboundDebug.peek().player;
    // Inspect the five-vertex gull strokes actually submitted by the renderer.
    const line = g.lineTo, stroke = g.stroke, begin = g.beginPath;
    let path = [], flock = [];
    try {
      g.beginPath = function () {
        path = [];
        begin.call(this);
      };
      g.lineTo = function (x, y) {
        path.push([x, y]);
        line.call(this, x, y);
      };
      g.stroke = function (...args) {
        if (path.length === 5 && path[4][0] - path[0][0] === 25 && path[3][0] - path[2][0] === 6) {
          flock.push([path[2][0] - cam.x - view.W / 2, path[2][1] - cam.y - view.H / 2]);
        }
        stroke.apply(this, args);
      };
      return [1, 1.01, 0.75, 1.35, 0.52].map((scale) => {
        view.setZoom(scale);
        cam.x = hero.x - view.W / 2;
        cam.y = hero.y - view.H / 2;
        flock = [];
        drawVesperra();
        return flock;
      });
    } finally {
      g.beginPath = begin;
      g.lineTo = line;
      g.stroke = stroke;
    }
  });
  const middle = checks[0].filter(([x, y]) => Math.abs(x) < 500 && Math.abs(y) < 315);
  assert(middle.length, 'no gulls near the centre of the test view');
  for (const [x, y] of middle)
    for (const birds of checks) assert(birds.some(([a, b]) => Math.hypot(x - a, y - b) < 0.01), 'gull jumped while zooming');
  // The tree near the player used to lose its bird as soon as five more trees entered the view.
  const nearby = await page.evaluate(async () => {
    const { canopyLife } = await import('/src/render/townsfolk.js');
    const { ctx: g } = await import('/src/render/canvas.js');
    const { frontSettings } = await import('/src/ui/frontierPanel.js');
    const hero = __riftboundDebug.peek().player;
    frontSettings.scenery = true;
    const trees = Array.from({ length: 6 }, (_, i) => [0, null, {
      x: hero.x + 80 * (i - 5), y: hero.y, id: 45 * (i + 1), tree: { scale: 1 }, hp: 1,
    }, i, 0]);
    const centres = (list) => {
      const ellipse = g.ellipse, xs = [];
      g.ellipse = function (...args) {
        xs.push(g.getTransform().e);
        ellipse.apply(this, args);
      };
      try {
        canopyLife(list);
      } finally {
        g.ellipse = ellipse;
      }
      return xs;
    };
    const [centre] = centres(trees.slice(-1));
    return centre != null && centres(trees).includes(centre);
  });
  assert(nearby, 'a nearby tree lost its songbird when the depth list grew');
  assert.deepEqual(faults, []);
  console.log('Zone entry, fade, time, layer changes and stable Vesperra gulls passed', fade, middle.length);
} finally {
  await browser.close();
}
