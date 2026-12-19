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
  await page.click('[data-race=vulpin]');
  await startCampaign(page);
  await page.evaluate(() => {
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
        const here = point(0, 0);
        if (Math.abs(here.x - innerWidth / 2) > 1 || Math.abs(here.y + (p.z || 0) * C.zoom - innerHeight / 2) > 1)
          fail('camera lost ground coordinates while scrolling');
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
    // Walk the Crooked Claw from the actual Foxholt start on this seed. No relocation or special travel mode.
    if (Math.hypot(p.x - 27710, p.y - 22360) > 70) fail('Foxholt spawn');
    for (const [x, y] of [
      [27700, 22300],
      [29500, 21550],
      [30150, 19700],
      [30550, 19450],
      [31000, 19300],
      [32850, 19550],
      [32850, 19650],
    ]) {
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
  assert.ok(entry.x > 32950 && entry.id === 'causeway' && !entry.z, JSON.stringify(entry));
  await page.evaluate(() => {
    const { go } = walks;
    go('a', 32865, '', 0);
    go('d', 33600, 'causeway', 0);
    go('s', 19700, 'causeway', 0);
  });
  await shot('causeway');
  await page.evaluate(() => walks.go('d', 34260, 'ramp', 60));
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
    walks.go('d', 34610, 'west', 120);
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
    go('w', 19590, 'west', 120);
    blocked('w', 'west', 19543, 'wall');
    go('s', 19700, 'west', 120);
    go('d', 34800, 'west', 120);
    go('w', 19520, 'west', 120);
    const radius = p.r;
    p.r = radius * 2;
    blocked('w', 'west', 19450);
    p.r = radius;
    blocked('w', 'west', 19450);
    go('s', 19700, 'west', 120);
    go('d', 35160, 'bridge', 120);
  });
  await page.evaluate(() => walks.order('bridge', 'hero', 'rail'));
  await shot('bridge');
  await page.keyboard.press('F8');
  await shot('bridge-debug');
  await page.keyboard.press('F8');
  await page.evaluate(() => {
    const { go, blocked, fail, place } = walks;
    blocked('s', 'bridge', 19780, 'rail');
    go('w', 19700, 'bridge', 120);
    go('d', 35360, 'bridge', 120); // directly above the support pier
    go('d', 35630, 'east', 120);
    go('s', 20035, 'east', 120);
    if (go('s', 20320, 'stairs', 0) < 10) fail('missing stair treads');
    go('s', 20400, 'strand', 0);
    if (go('w', 20070, 'stairs', 110) < 10) fail('stairs do not climb');
    go('w', 19700, 'east', 120);
    go('d', 36020, 'steep', 60);
    go('d', 36200, 'strand', 0);
    go('a', 36020, 'steep', 60);
    go('a', 35770, 'east', 120);
    go('s', 19935, 'east', 120);
    blocked('d', 'east', 35870, 'slope');
    place(36110, 19935);
    blocked('a', 'strand', 36020, 'slope');
  });
  await shot('scree');
  await page.evaluate(() => {
    const { place, go } = walks;
    place(34670, 20975);
    go('w', 20475, 'hill', 60);
  });
  await shot('hill');
  await page.evaluate(() => {
    const { go, place, blocked } = walks;
    go('w', 19990, 'west', 120);
    go('s', 20475, 'hill', 60);
    go('s', 20975, 'strand', 0);
    place(35160, 19210);
    go('s', 19700, 'strand', 0);
    blocked('d', 'strand', 35260, 'wall');
    go('a', 35160, 'strand', 0);
  });
  await page.evaluate(() => walks.order('hero', 'bridge', 'rail'));
  await shot('underpass');
  await page.evaluate(() => {
    const { go, blocked, place } = walks;
    go('s', 20140, 'strand', 0);
    go('w', 19700, 'strand', 0);
    go('a', 34960, 'strand', 0);
    blocked('a', 'strand', 34900);
    place(34945, 20405);
    blocked('s', 'strand', 20500, 'wall');
  });
  await page.evaluate(() => walks.order('hero', 'quay'));
  await shot('behind-wall');
  await page.evaluate(() => {
    const { p, place, go, blocked, C, D, fail } = walks;
    go('w', 20445, 'strand', 0);
    go('d', 35135, 'strand', 0);
    go('s', 20580, 'strand', 0);
    go('a', 34945, 'strand', 0);
    const first = blocked('w', 'strand', 20536, 'wall');
    C.setZoom(1.45);
    C.cam.x -= 150;
    C.cam.y += 80;
    D.render();
    const second = blocked('w', 'strand', 20536, 'wall');
    if (first.x !== second.x || first.y !== second.y || p.z) fail('camera changed wall contact');
  });
  await page.evaluate(() => walks.order('quay', 'hero'));
  await shot('front-wall');
  await page.evaluate(() => {
    const { p, go, D, step, fail, at, place } = walks;
    go('s', 20595, 'strand', 0);
    D.keys({ w: true });
    D.dash();
    step(14);
    D.keys({});
    if (p.dashCd <= 0 || p.y < 20536 + p.r || p.y >= 20595 || at().collision !== 'wall') fail('dash into wall');
    step();
    if (at().motion !== 'idle' || at().collision !== 'clear') fail('motion after releasing controls');
    // The centerline misses the wall entirely. Only the side of the circular footprint clips its SE corner.
    place(35080 + 0.9 * p.r, 20600);
    D.keys({ w: true });
    step(45);
    D.keys({});
    const dist = Math.hypot(p.x - 35080, p.y - 20536);
    if (at().collision !== 'wall' || dist < p.r || dist > p.r + 5 || p.y >= 20536 + p.r) fail('wall corner vs footprint');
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
  assert.ok(Math.hypot(landing.x - 34010, landing.y - 19700) < 8 && landing.z === 0, JSON.stringify(landing));
  assert.deepEqual(errors, []);
  console.log(
    'Skybreak · coast, hills, ramp, bridge and underpass, stairs, cliffs, walls, pointer projection, zoom and F8 passed.',
  );
} finally {
  await browser.close();
}
