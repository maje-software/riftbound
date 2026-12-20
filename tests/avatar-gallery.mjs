// Check the in-game guide and the actual shaded action poses, including the worker's cropped borders.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
import fs from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const target = process.argv[2] || 'http://localhost:5173/';
const site = target.startsWith('http'),
  dir = process.env.PLATES;
const b = await puppeteer.launch({
  headless: true,
  fullGround: !site,
  args: ['--disable-gpu'],
  defaultViewport: { width: 1366, height: 768 },
});
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => {
    console.error(e.stack);
    errors.push(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'warn' || m.type() === 'error' || m.type() === 'warning') {
      console.log(m.text().slice(0, 128));
      if (m.text().includes('Animation fallback')) errors.push(m.text());
    }
  });
  if (!site) {
    await p.setOfflineMode(true);
    await p.evaluateOnNewDocument(() => localStorage.setItem('riftbound.prologue.seen.v1', '1'));
  }
  await p.goto((site ? target : pathToFileURL(resolve(target)).href) + '?seed=12345', { timeout: 60000 });
  await p.waitForSelector('#acceptOrigin', { visible: true });
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  await p.keyboard.press('h');
  await p.waitForSelector('[data-guide=specimens]', { visible: true, timeout: 7500 });
  await p.click('[data-guide=specimens]');
  await p.waitForSelector('.vigilStage canvas', { visible: true });
  await p.click('[data-act=cast]');
  await new Promise((r) => setTimeout(r, 1100));
  if (dir) {
    fs.mkdirSync(dir, { recursive: true });
    await p.screenshot({ path: dir + '/gallery.jpg', quality: 94 });
  }
  const options = await p.$$eval('.vigilIndex option', (arr) => arr.map((i) => i.textContent));
  console.log('Book entries', options.length);
  assert(options.length >= 40);
  await p.click('.vigilBook [data-turn="-1"]');
  await p.click('.vigilPlay');
  await p.click('[data-act=move]');
  if (site) {
    const result = await p.evaluate(async (shots) => {
      const { specimens, stagePose } = await import('/src/ui/specimens.js');
      const { sculpt, sovereignRigs } = await import('/src/render/sovereignMesh.js');
      const issues = [],
        results = {},
        poses = [
          ['show', 0.14],
          ['move', 0.7],
          ['cast', 1.59],
          ['cast', 1.74],
        ];
      const sheet = document.createElement('canvas');
      sheet.width = 6 * 210;
      sheet.height = 151 * Math.ceil(specimens.length / 6);
      const ctx = sheet.getContext('2d');
      ctx.fillStyle = '#1d2a39';
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      for (const [i, entry] of specimens.entries()) {
        const marks = new Set();
        for (const [j, [mode, time]] of poses.entries()) {
          const pose = stagePose(entry, time, mode, -0.22);
          pose.detail = 2;
          const { id } = entry;
          try {
            let ok = false;
            sculpt(pose, (c, x, y, w, h, l, t) => {
              if (w <= 2 || h <= 2) return;
              ok = true;
              if (x <= 0 || y <= 0 || x + w >= c.width || y + h >= c.height) issues.push([id, mode, 'edge', x, y, x + w, y + h]);
              const arr = new Uint32Array(c.getContext('2d').getImageData(x, y, w, h).data.buffer);
              let sum = 0;
              for (let k = 0; k < arr.length; k += 13) sum = Math.imul(sum, 31) ^ arr[k];
              marks.add(sum);
              if (j === 2 && shots) {
                const k = Math.min(197 / w, 124 / h);
                ctx.drawImage(
                  c,
                  x,
                  y,
                  w,
                  h,
                  (i % 6) * 210 + (210 - w * k) * 0.5,
                  Math.floor(i / 6) * 151 + 126 - h * k,
                  w * k,
                  h * k,
                );
                ctx.fillStyle = '#f5e1bf';
                ctx.font = '14px Georgia';
                ctx.textAlign = 'center';
                ctx.fillText(entry.name, (i % 6) * 210 + 105, Math.floor(i / 6) * 151 + 144);
              }
            });
            if (!ok) issues.push([id, mode, 'no visible mesh']);
          } catch (e) {
            issues.push([id, mode, e.stack.slice(0, 180)]);
          }
        }
        if (marks.size < 2) issues.push([entry.id, 'no animation']);
        results[entry.id] = marks.size;
      }
      return {
        issues,
        count: Object.keys(results).length,
        missing: Object.keys(sovereignRigs).filter((k) => !results[k]),
        image: shots ? sheet.toDataURL('image/jpeg', 0.94).split(',')[1] : '',
      };
    }, !!dir);
    if (dir) fs.writeFileSync(dir + '/collection.jpg', Buffer.from(result.image, 'base64'));
    console.log(result.count, 'distinct meshes', result.missing, 'not shown', result.issues);
    assert.deepEqual(result.issues, []);
  }
  await p.keyboard.press('Escape');
  await p.waitForSelector('.vigilStage canvas', { hidden: true, timeout: 4500 });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
