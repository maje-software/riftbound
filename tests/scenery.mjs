// Check regional sprite diversity and the crown cache for clipping without changing a seeded game.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((arg) => arg.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1250, height: 750 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const report = await page.evaluate(async () => {
    const D = __riftboundDebug,
      { deepSprites } = await import('/src/encounters/frontier.draw.js'),
      { species } = await import('/src/render/heath.js'),
      { hash2 } = await import('/src/core/math.js');
    D.step(1 / 60, 3);
    D.render();
    const groups = [],
      clipped = [],
      empty = [],
      seen = new Set();
    for (const [id, atlas] of Object.entries(deepSprites)) {
      const group = new Set();
      for (const image of atlas) {
        if (image.w < 24 || image.h < 12) empty.push(id);
        const data = image.toDataURL();
        group.add(data);
        seen.add(data);
      }
      groups.push([id, group.size]);
    }
    // Repeat the transformations from pines.js for each of the five new species and its five versions.
    const c = document.createElement('canvas');
    c.width = c.height = 410;
    const g = c.getContext('2d', { willReadFrequently: true });
    for (let id = 15; id < 20; id++)
      for (let v = 0; v < 5; v++) {
        let i = 1;
        g.reset();
        g.scale(2.05, 2.05);
        g.translate(100, 193);
        species(g, id, v, () => hash2(17 + v * 47, i++));
        const d = g.getImageData(0, 0, 410, 410).data;
        for (let k = 0; k < 410; k++) {
          if ([k, 409 * 410 + k, k * 410, k * 410 + 409].some((t) => d[t * 4 + 3] > 0)) {
            clipped.push([id, v]);
            break;
          }
        }
      }
    const hash = D.worldHash();
    for (let i = 0; i < 4; i++) D.render();
    return { groups, clipped, empty, unique: seen.size, stable: D.worldHash() === hash };
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(report.empty, []);
  assert.deepEqual(report.clipped, []);
  assert.ok(report.stable);
  assert.ok(
    report.groups.length >= 14 && report.groups.every(([, n]) => n >= 6) && report.unique >= 70,
    JSON.stringify(report.groups),
  );
  console.log(
    report.unique,
    'distinct sprites across',
    report.groups.length,
    'regions. No clipped crowns or changes to the world.',
  );
} finally {
  await browser.close();
}
