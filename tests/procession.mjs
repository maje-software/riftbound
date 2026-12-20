// Chromium smoke test for all campaign animal and troop meshes. Run against a Vite dev server.
import assert from 'node:assert/strict';
import puppeteer from './browser.mjs';
const base = process.argv.find((arg) => arg.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Load the source modules at the dev server's origin without booting a world or touching the player's saves.
  await page.goto(new URL('src/render/warbands.js', base).href);
  const result = await page.evaluate(async () => {
    const { ranks, rasterEastern } = await import('/src/render/easternArms.js');
    const { ROSTER } = await import('/src/enemies/roster.js');
    const missing = Object.keys(ROSTER).filter((k) => !Object.hasOwn(ranks, k)),
      failures = [];
    const sample = document.createElement('canvas');
    sample.width = sample.height = 96;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    let count = 0;
    for (const kind of Object.keys(ranks)) {
      const hashes = new Set();
      for (const mode of ['idle', 'run', 'flinch', 'sleep', 'draw', 'strike', 'detail']) {
        const walking = mode === 'run',
          t = 1.38,
          detail = mode === 'detail' ? 3 : 2;
        const pose = {
          kind,
          t,
          detail,
          elev: 0.355,
          face: 0.86,
          walking,
          sleep: +(mode === 'sleep'),
          strike: +(mode === 'strike'),
          wind: +(mode === 'draw'),
          hit: +(mode === 'flinch'),
          flinch: +(mode === 'flinch'),
          step: walking ? Math.sin(t) : 0,
          lift: walking ? Math.cos(t) : 0,
        };
        const ok = rasterEastern(pose, (cv, l, top, w, h, dx, dy) => {
          if (!(w > 1 && h > 1 && l >= 0 && top >= 0 && l + w <= cv.width && top + h <= cv.height && Number.isFinite(dx + dy)))
            return false;
          ctx.clearRect(0, 0, 96, 96);
          ctx.drawImage(cv, l, top, w, h, 48 - dx * 0.56, 68 - dy * 0.56, (w * 0.56) / detail, (h * 0.56) / detail);
          const p = ctx.getImageData(0, 0, 96, 96).data;
          let solid = 0,
            hash = 0;
          for (let i = 3; i < p.length; i += 4)
            if (p[i] > 64) {
              hash = Math.imul(hash ^ i ^ p[i - 3], 16777619);
              solid++;
            }
          if (mode !== 'detail') hashes.add(hash);
          return solid > 36;
        });
        if (!ok) failures.push(kind + ' empty or clipped in ' + mode);
        count++;
      }
      if (hashes.size < 2) failures.push(kind + ' static');
    }
    return { missing, failures, count, kinds: Object.keys(ranks).length };
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.failures, []);
  console.log('Campaign procession passed', result.kinds, 'rig entries,', result.count, 'poses');
} finally {
  await browser.close();
}
