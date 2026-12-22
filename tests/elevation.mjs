// Skybreak in a real browser. Teleport only to set up walks; all crossings use player controls and full simulation ticks.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((x) => x.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=warrior]');
  await page.click('[data-class=warrior]');
  await page.click('[data-race=human]');
  await startCampaign(page);
  await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      p = D.peek().player,
      C = D.elevationProbe;
    const { worldToScreen, MAX_STEP, terrainState } = C;
    const step = (n = 1) => D.step(1 / 60, n);
    const at = () => ({ x: p.x, y: p.y, z: p.z || 0, id: p.surfaceId || '', ...terrainState(p) });
    const fail = (why) => {
      throw new Error(why + ' at ' + JSON.stringify(at()));
    };
    function place(x, y) {
      D.keys({});
      D.teleport(x, y);
      step();
      if (D.collides(p.x, p.y, p.r) || p.z) fail('invalid flat starting point');
    }
    function go(key, target, id, wantedZ) {
      const axis = key === 'a' || key === 'd' ? 'x' : 'y',
        dir = key === 'd' || key === 's' ? 1 : -1;
      const heights = new Set();
      D.keys({ [key]: true });
      let ticks = 0;
      while (dir * (target - p[axis]) > 2) {
        const prev = p[axis],
          z = p.z || 0;
        const n = Math.min(id === 'stairs' ? 1 : 14, Math.max(1, Math.floor(Math.abs(target - prev) / 5)));
        step(n);
        ticks += n;
        if (ticks > 800 || (p[axis] - prev) * dir <= 0) fail('blocked going ' + key + ' towards ' + target);
        if (p.surfaceId && !terrainState(p).valid) fail('invalid support');
        if (Math.abs((p.z || 0) - z) > MAX_STEP * n + 0.001) fail('elevation jump');
        // The camera follows the projected feet. The same XY on the ground plane sits below them.
        const here = point(0, 0),
          ground = worldToScreen(p.x, p.y, 0, C.cam, C.zoom);
        if (Math.abs(here.x - innerWidth / 2) > 1 || Math.abs(here.y - innerHeight / 2) > 1)
          fail('camera lost the hero while scrolling');
        if (Math.abs(ground.y - innerHeight / 2 - (p.z || 0) * C.zoom) > 1) fail('incorrect ground projection');
        heights.add(p.z);
      }
      D.keys({});
      if (Math.abs(p[axis] - target) > 5 || (p.surfaceId || '') !== id || Math.abs((p.z || 0) - wantedZ) > 2)
        fail('expected ' + id + ' at ' + axis + '=' + target + ', z=' + wantedZ);
      return heights.size;
    }
    function blocked(key, id, limit, reason = 'cliff') {
      D.keys({ [key]: true });
      step(42);
      const before = at(),
        axis = key === 'a' || key === 'd' ? 'x' : 'y';
      step(8);
      const after = at();
      D.keys({});
      if (
        after.id !== id ||
        !after.valid ||
        after.collision !== reason ||
        after.transition !== 'blocked' ||
        Math.abs(after[axis] - limit) < p.r ||
        Math.abs(after[axis] - limit) > p.r + 6 ||
        after.x !== before.x ||
        after.y !== before.y ||
        after.z !== before.z
      )
        fail('failed stop at ' + limit + ' going ' + key);
      return after;
    }
    // Observe actual drawing order and the transformed hero origin on the game canvas.
    function order(...expected) {
      const g = C.ctx,
        { drawImage, translate } = g,
        seen = [];
      g.drawImage = function (tex, ...args) {
        const id = tex.dataset?.relief;
        if (id) seen.push(id);
        return drawImage.call(this, tex, ...args);
      };
      g.translate = function (x, y) {
        translate.call(this, x, y);
        if (x !== p.x || (y !== p.y && y !== p.y - p.z)) return;
        const { e, f } = this.getTransform(),
          at = point(0, 0);
        if (Math.abs((e * innerWidth) / C.canvas.width - at.x) < 1 && Math.abs((f * innerHeight) / C.canvas.height - at.y) < 1)
          seen.push('hero');
      };
      try {
        D.render();
      } finally {
        g.drawImage = drawImage;
        g.translate = translate;
      }
      let prev = -1;
      for (const id of expected) {
        const i = seen.indexOf(id);
        if (i <= prev) fail('expected ' + expected + ' but drew ' + seen);
        prev = i;
      }
    }
    function paint() {
      const ctx = C.ctx,
        labels = [],
        fillText = ctx.fillText;
      ctx.fillText = function (text, ...args) {
        labels.push(String(text));
        return fillText.call(this, text, ...args);
      };
      try {
        D.render();
      } finally {
        ctx.fillText = fillText;
      }
      return labels;
    }
    const point = (dx, dy) => worldToScreen(p.x + dx, p.y + dy, p.z || 0, C.cam, C.zoom);
    window.walks = { D, p, C, step, at, place, go, blocked, order, paint, point, fail };
    D.act({ type: 'godMode' });
    step();
    // Foxholt is now a neutral camp. Start the walk beside its fire and cross the entire trail on foot.
    place(55360, 44610);
    const { strand } = await import('/src/world/landforms.js');
    for (const [x, y] of strand.slice(0,-1)) {
      D.moveTo(x, y);
      step(Math.ceil(Math.hypot(x - p.x, y - p.y) / 3) + 20);
      if (Math.hypot(x - p.x, y - p.y) > 8 || p.z) fail('Foxholt trail to ' + [x, y]);
    }
  });
  const shot = async (name) => {
    if (!process.env.ELEVATION_SHOTS) return;
    await page.evaluate(() => walks.D.render());
    await page.screenshot({ path: '/tmp/strata-' + name + '.jpg', quality: 95 });
  };

  await page.keyboard.down('d');
  const entry = await page.evaluate(() => {
    walks.step(38);
    return walks.at();
  });
  await page.keyboard.up('d');
  assert.ok(entry.x > 65850 && entry.id === 'causeway' && !entry.z, JSON.stringify(entry));
  await page.evaluate(() => {
    const { go } = walks;
    go('a', 65765, '', 0);
    go('d', 66500, 'causeway', 0);
    go('s', 39400, 'causeway', 0);
  });
  await shot('causeway');
  await page.evaluate(() => walks.go('d', 67160, 'ramp', 60));
  await page.evaluate(() => walks.order('ramp', 'hero'));
  await shot('ramp');
  assert.equal(await page.evaluate(() => walks.paint().includes('Terrain survey')), false, 'overlay visible by default');
  await page.keyboard.press('F8');
  const labels = await page.evaluate(() => walks.paint());
  for (const word of [
    'Terrain survey',
    'World XY',
    'World Z',
    'Ground Z',
    'Screen XY',
    'Surface',
    'ramp',
    'Motion',
    'climbing',
    'Radius',
    'Transition',
    'Collision',
    'Walkable',
    'YES',
  ])
    assert.ok(labels.includes(word), 'Missing ' + word);
  assert.ok(
    labels.some((x) => /^\+\d+\.\d+ Z$/.test(x)),
    'uphill Z change missing',
  );
  await shot('ramp-debug');
  await page.keyboard.press('b');
  assert.equal(await page.evaluate(() => walks.paint().includes('Terrain survey')), false, 'overlay visible in the bag');
  await page.keyboard.press('b');
  await page.evaluate(() => {
    walks.step();
    walks.go('d', 67510, 'west', 120);
  });
  await page.keyboard.press('F8');
  assert.equal(await page.evaluate(() => walks.paint().includes('Terrain survey')), false, 'F8 did not hide elevation');

  // Click a spot on the summit, not the visually coincident flat ground 120 units north.
  const point = await page.evaluate(() => walks.point(94, 0));
  await page.mouse.click(point.x, point.y, { button: 'right' });
  await page.evaluate(() => {
    const { p, step, fail } = walks,
      x = p.x,
      y = p.y;
    step(35);
    if (Math.abs(p.x - x - 94) > 8 || Math.abs(p.y - y) > 2 || p.z !== 120) fail('right-click projection');
  });
  await page.evaluate(() => {
    const { go, blocked, p } = walks;
    go('w', 39290, 'west', 120);
    blocked('w', 'west', 39243, 'wall');
    go('s', 39400, 'west', 120);
    go('d', 67700, 'west', 120);
    go('w', 39220, 'west', 120);
    const radius = p.r;
    p.r = radius * 2;
    blocked('w', 'west', 39150);
    p.r = radius;
    blocked('w', 'west', 39150);
    go('s', 39400, 'west', 120);
    go('d', 68060, 'bridge', 120);
  });
  await page.evaluate(() => walks.order('bridge', 'hero', 'rail'));
  await shot('bridge');
  await page.keyboard.press('F8');
  await shot('bridge-debug');
  await page.keyboard.press('F8');
  await page.evaluate(() => {
    const { go, blocked, fail, place } = walks;
    blocked('s', 'bridge', 39480, 'rail');
    go('w', 39400, 'bridge', 120);
    go('d', 68260, 'bridge', 120); // directly above the support pier
    go('d', 68530, 'east', 120);
    go('s', 39735, 'east', 120);
    if (go('s', 40020, 'stairs', 0) < 10) fail('missing stair treads');
    go('s', 40100, 'strand', 0);
    if (go('w', 39770, 'stairs', 110) < 10) fail('stairs do not climb');
    go('w', 39400, 'east', 120);
    go('d', 68920, 'steep', 60);
    go('d', 69100, 'strand', 0);
    go('a', 68920, 'steep', 60);
    go('a', 68670, 'east', 120);
    go('s', 39635, 'east', 120);
    blocked('d', 'east', 68770, 'slope');
    place(69010, 39635);
    blocked('a', 'strand', 68920, 'slope');
  });
  await shot('scree');
  await page.evaluate(() => {
    const { place, go } = walks;
    place(67570, 40675);
    go('w', 40175, 'hill', 60);
  });
  await shot('hill');
  await page.evaluate(() => {
    const { go, place, blocked } = walks;
    go('w', 39690, 'west', 120);
    go('s', 40175, 'hill', 60);
    go('s', 40675, 'strand', 0);
    place(68060, 38910);
    go('s', 39400, 'strand', 0);
    blocked('d', 'strand', 68160, 'wall');
    go('a', 68060, 'strand', 0);
  });
  await page.evaluate(() => walks.order('hero', 'bridge', 'rail'));
  await shot('underpass');
  await page.evaluate(() => {
    const { go, blocked, place } = walks;
    go('s', 39840, 'strand', 0);
    go('w', 39400, 'strand', 0);
    go('a', 67860, 'strand', 0);
    blocked('a', 'strand', 67800);
    place(67845, 40105);
    blocked('s', 'strand', 40200, 'wall');
  });
  await page.evaluate(() => walks.order('hero', 'quay'));
  await shot('behind-wall');
  await page.evaluate(() => {
    const { p, place, go, blocked, C, D, fail } = walks;
    go('w', 40145, 'strand', 0);
    go('d', 68035, 'strand', 0);
    go('s', 40280, 'strand', 0);
    go('a', 67845, 'strand', 0);
    const first = blocked('w', 'strand', 40236, 'wall');
    C.setZoom(1.45);
    C.cam.x -= 150;
    C.cam.y += 80;
    D.render();
    const second = blocked('w', 'strand', 40236, 'wall');
    if (first.x !== second.x || first.y !== second.y || p.z) fail('camera changed wall contact');
  });
  await page.evaluate(() => walks.order('quay', 'hero'));
  await shot('front-wall');
  await page.evaluate(() => {
    const { p, go, D, step, fail, at, place } = walks;
    go('s', 40295, 'strand', 0);
    D.keys({ w: true });
    D.dash();
    step(14);
    D.keys({});
    if (p.dashCd <= 0 || p.y < 40236 + p.r || p.y >= 40295 || at().collision !== 'wall') fail('dash into wall');
    step();
    if (at().motion !== 'idle' || at().collision !== 'clear') fail('motion after releasing controls');
    // The centerline misses the wall entirely. Only the side of the circular footprint clips its SE corner.
    place(67980 + 0.9 * p.r, 40300);
    D.keys({ w: true });
    step(45);
    D.keys({});
    const dist = Math.hypot(p.x - 67980, p.y - 40236);
    if (at().collision !== 'wall' || dist < p.r || dist > p.r + 5 || p.y >= 40236 + p.r) fail('wall corner vs footprint');
  });
  // Selecting the eastern landmark should still centre the landing on a wide desktop atlas.
  await page.keyboard.press('m');
  await page.waitForSelector('.atlasTrails select', { visible: true });
  const key = await page.$$eval('.atlasTrails option', (opts) => opts.find((o) => o.textContent === 'Skybreak Isle').value);
  await page.select('.atlasTrails select', key);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const centre = await page.$eval('#atlas canvas', (el) => {
    const r = el.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  });
  await page.keyboard.down('Shift');
  await page.mouse.click(...centre);
  await page.keyboard.up('Shift');
  const landing = await page.evaluate(() => {
    walks.step(2);
    return walks.at();
  });
  assert.equal(landing.id, 'strand');
  assert.ok(Math.hypot(landing.x - 66910, landing.y - 39400) < 8 && landing.z === 0, JSON.stringify(landing));
  assert.deepEqual(errors, []);
  console.log(
    'Skybreak · coast, hills, ramp, bridge and underpass, stairs, cliffs, walls, pointer projection, zoom and F8 passed.',
  );
} finally {
  await browser.close();
}
