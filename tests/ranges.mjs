// Check the field renderer against the seeded footprints, real pass openings and a failed texture request.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const requests = [];
  page.on('request', (r) => {
    if (r.url().includes('/assets/ridge-')) requests.push(r.url());
  });
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  assert.deepEqual(requests, [], 'the origin screen should not load mountain sheets');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const firstRidge = page.waitForResponse((r) => r.url().endsWith('/ridge-basalt.webp') && r.ok());
  await page.evaluate(() => {
    const D = window.__riftboundDebug;
    D.teleport(26979, 23869);
    D.step(1 / 60, 12);
    D.render();
  });
  await firstRidge;
  assert.ok(!requests.some((url) => url.endsWith('/ridge-glacier.webp')), 'western walls fetched the distant glacier');
  const info = await page.evaluate(async () => {
    const { peakRuns, peaks } = await import('/src/world/relief.js');
    const { spines, passes, crags } = await import('/src/world/gloam.js');
    const { arch } = await import('/src/world/umbrage.js');
    const { planRanges } = await import('/src/render/ridgePlan.js');
    const { prepareRanges, hasFace, paintFace } = await import('/src/render/ridgeArt.js');
    const { stillCanvas } = await import('/src/render/canvas.js');

    const sheets = await prepareRanges();
    const chain = planRanges(spines),
      groups = [...planRanges(peakRuns), ...chain];
    const expected = [...peaks, ...crags],
      feet = groups.flatMap((p) => p.feet),
      seen = new Set(feet);
    const intact = (p) =>
      p.feet.every((f, i) => {
        if (!i) return true;
        const prev = p.feet[i - 1];
        return Math.hypot(prev.x - f.x, prev.y - f.y) <= prev.r + f.r;
      });
    // Sample the alpha of the painted rock across each opening. Signs, roads
    // and the closed gate itself are separate artwork and should stay visible.
    const canvas = stillCanvas(140, 94),
      g = canvas.getContext('2d', { willReadFrequently: true });
    const covered = [];
    for (const q of [...passes, arch]) {
      g.clearRect(0, 0, 140, 94);
      for (const p of chain) {
        if (Math.abs(p.x - q.x) > p.w * 0.5 + 140 || Math.abs(p.y - q.y) > 1500 || !hasFace(p.face)) continue;
        g.save();
        paintFace(g, p.face, p.x - q.x + 70, p.y + p.toe - q.y + 47, p.w, p.h, p.flip, p.slope);
        g.restore();
      }
      if (g.getImageData(0, 0, 140, 94).data.some((v, i) => i % 4 === 3 && v > 140)) covered.push(q.name || 'Nightgate');
    }
    return {
      sites: expected.length,
      groups: groups.length,
      complete: seen.size === expected.length && feet.length === expected.length && expected.every((f) => seen.has(f)),
      contiguous: groups.every(intact),
      covered,
      loaded: sheets.every((s) => s.status === 'fulfilled') && groups.every((p) => hasFace(p.face)),
      faces: [...new Set(groups.map((p) => p.face))],
      geometry: groups.every((p) => [p.x, p.y, p.w, p.h, p.toe, p.slope].every(Number.isFinite) && p.w > 0 && p.h > 0),
    };
  });
  assert.ok(
    info.sites > 1000 && info.groups < info.sites && info.complete,
    'each original foot must belong to exactly one formation',
  );
  assert.ok(info.contiguous && info.geometry, 'invalid or disconnected ridge');
  assert.deepEqual(info.covered, [], 'mountains cover a marked opening');
  assert.ok(info.loaded && info.faces.length >= 12, 'missing regional faces');
  console.log(info.sites, 'footprints in', info.groups, 'formations using', info.faces.length, 'faces');

  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on('request', (r) => (r.url().endsWith('/ridge-basalt.webp') ? r.abort() : r.continue()));
  await page.reload();
  await page.waitForSelector('[data-class=ranger]');
  const fallback = await page.evaluate(async () => {
    const { spines } = await import('/src/world/gloam.js');
    const { cam, W, H } = await import('/src/render/canvas.js');
    const { prepareRanges, hasFace } = await import('/src/render/ridgeArt.js');
    const { groundRanges, cloudRanges } = await import('/src/render/ranges.js');
    const { SKY } = await import('/src/core/constants.js');
    const rejected = (await prepareRanges()).filter((s) => s.status === 'rejected').length;
    cam.x = 26780 - W / 2;
    cam.y = 23663 - H / 2;
    // Ground draw calls extend off-screen for cast shadows. Compare all the
    // visible missing formations against both fallbacks, independent of that margin.
    const { planRanges } = await import('/src/render/ridgePlan.js');
    const visible = planRanges(spines)
      .filter((p) => !hasFace(p.face) && Math.abs(p.x - 26780) < W / 2 && Math.abs(p.y - 23663) < H / 2)
      .flatMap((p) => p.feet);
    const ground = [],
      air = [];
    const useFoot = (p) => ground.push(p);
    groundRanges(
      (y, fn, p) => {
        if (fn === useFoot) fn(p);
      },
      spines,
      useFoot,
    );
    cam.y += SKY;
    cloudRanges(spines, SKY, (p) => air.push(p));
    return {
      rejected,
      regional: hasFace('ice') && !hasFace('basalt'),
      restored:
        visible.length > 1 && visible.every((p) => ground.includes(p) && air.includes(p)) && air.every((p) => ground.includes(p)),
    };
  });
  assert.deepEqual(fallback, { rejected: 1, regional: true, restored: true });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
