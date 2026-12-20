// Runs the same lit meshes as the game. No external model files or off-site assets.
import { createServer } from 'vite';
import puppeteer from '../tests/browser.mjs';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const server = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.vite/outriders',
  server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
});
await server.listen();
let browser;
try {
  browser = await puppeteer.launch({ headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage();
  page.on('pageerror', console.error);
  await page.goto(server.resolvedUrls.local[0] + 'src/render/steedRigs.js');
  const filename = 'src/render/outriderFrames.js';
  const frames = existsSync(filename)
    ? JSON.parse(readFileSync(filename, 'utf8').split('export const outriderFrames = ')[1].trim().replace(/;$/, ''))
    : {};
  const mounts = await page.evaluate(async () => (await import('/src/render/steedRigs.js')).steeds);
  const names = [...mounts, ...['human', 'sylvan', 'vulpin', 'dreadborn', 'stonekin', 'tidekin'].map((k) => 'wing-' + k)];
  for (const name of names) {
    if (
      process.argv.length > 2 &&
      !process.argv
        .slice(2)
        .some((v) => (v === 'mount' ? mounts.includes(name) : v === 'wing' ? name.startsWith('wing-') : name === v))
    )
      continue;
    const { rects, data } = await page.evaluate(async (name) => {
      const { reliquary } = await import('/src/render/reliquary.js');
      const { steed, strideOf, bridleView } = await import('/src/render/steedRigs.js');
      const wings = name.startsWith('wing-');
      const kit = wings ? await import('/src/render/wingRigs.js') : null;
      const lens = document.createElement('canvas').getContext('2d');
      const atlas = document.createElement('canvas');
      atlas.width = 1664;
      atlas.height = 3152;
      const B = atlas.getContext('2d');
      B.imageSmoothingQuality = 'high';
      const rects = [];
      const quality = 3,
        step = 2 / quality;
      let x = 2,
        y = 2,
        row = 0;
      const capture = (sheet, l, t, w, h, left, top) => {
        if (l <= 0 || t <= 0 || l + w >= sheet.width || t + h >= sheet.height)
          throw Error('Sheet clipped ' + name + ' ' + rects.length + ' ' + [l, t, w, h]);
        let ww = Math.ceil(w * step),
          hh = Math.ceil(h * step);
        if (x + ww > atlas.width - 2) {
          x = 2;
          y += row + 4;
          row = 0;
        }
        if (y + hh > atlas.height - 2) throw Error('Too large ' + name);
        B.drawImage(sheet, l, t, w, h, x, y, ww, hh);
        rects.push([x, y, ww, hh, +((left * quality * ww) / w).toFixed(2), +((top * quality * hh) / h).toFixed(2)]);
        x += ww + 4;
        row = Math.max(row, hh);
      };
      for (let j = 0; j < (wings ? 24 : 40); j++) {
        const mesh = reliquary(lens, { ...(wings ? kit.wingView : bridleView), detail: quality, capture });
        if (wings) kit.plume(mesh, name.slice(5), (2 * Math.PI * j) / 24);
        else {
          const run = j >= 12;
          steed(mesh, strideOf(name, 2 * Math.PI * (run ? (j - 12) / 28 : j / 12), run));
        }
        mesh.finish();
      }
      const tmp = document.createElement('canvas');
      tmp.width = atlas.width;
      tmp.height = y + row + 3;
      tmp.getContext('2d').drawImage(atlas, 0, 0);
      return { rects, data: tmp.toDataURL('image/webp', 0.902).split(',')[1] };
    }, name);
    const b = Buffer.from(data, 'base64');
    writeFileSync('public/assets/canter-' + name + '.webp', b);
    frames[name] = rects;
    console.log(name, rects.length, b.length);
  }
  writeFileSync(
    filename,
    '// Source pixel rectangles, projected feet and wing wrist centres from scripts/bake-outriders.mjs.\nexport const outriderFrames = {\n' +
      Object.keys(frames)
        .sort()
        .map((k) => JSON.stringify(k) + ':' + JSON.stringify(frames[k]))
        .join(',\n') +
      '\n};\n',
  );
} finally {
  await browser?.close();
  await server.close();
}
