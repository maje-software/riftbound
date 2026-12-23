// Check regional sprite diversity and the crown cache for clipping without changing a seeded game.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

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
      { deepSprites } = await import('/src/render/wildDecor.js'),
      { bigCrown } = await import('/src/render/pines.js');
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
    // No crown of the newer species may touch the edge of the picture that pines.js paints it into.
    for (let id = 15; id < 20; id++)
      for (let v = 0; v < 5; v++) {
        const c = bigCrown(id, v),
          d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
          inked = (x, y) => d[(y * c.width + x) * 4 + 3] > 0;
        for (let k = 0; k < c.width; k++)
          if (inked(k, 0) || inked(k, c.height - 1) || inked(0, k) || inked(c.width - 1, k)) {
            clipped.push([id, v]);
            break;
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
