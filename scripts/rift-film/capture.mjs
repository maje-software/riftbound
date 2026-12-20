// Render full or selected frames of the cinematic in Chromium.
import puppeteer from '../../tests/browser.mjs';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const b = await puppeteer.launch({
  headless: true,
  fullGround: true,
  args: ['--allow-file-access-from-files', '--font-render-hinting=none'],
  defaultViewport: { width: 1280, height: 720 },
});
let args = process.argv.slice(2);
let preview = !args.includes('--film'),
  start = +args[1] || 0,
  last = +args[2] || 52;
const list = preview
  ? args.map(Number)
  : Array.from({ length: Math.round((last - start) * 24) }, (_, i) => i + Math.round(start * 24));
let count = 0,
  init = Date.now();
fs.mkdirSync('frames', { recursive: true });
try {
  await Promise.all(
    Array.from({ length: preview ? 1 : 3 }, async () => {
      const p = await b.newPage();
      p.on('pageerror', (e) => console.error(e.message));
      await p.goto(pathToFileURL(process.cwd() + '/stage.html').href);
      await p.evaluate(async () => {
        await Promise.all(Array.from(document.images).map((i) => i.decode()));
        await document.fonts.ready;
      });
      for (const src of ['bridge.js', 'defy.js', 'demon.js', 'wyrm.js', 'drake.js', 'rift.js'])
        await p.addScriptTag({ path: src });
      while (list.length) {
        let i = list.shift(),
          path = preview ? 'q' + i + '.jpg' : 'frames/' + String(i).padStart(4, '0') + '.jpg';
        let buffer = await p.evaluate(
          (t) => {
            window.render(t);
            return document.querySelector('canvas').toDataURL('image/jpeg', 0.976).split(',')[1];
          },
          preview ? i : i / 24,
        );
        fs.writeFileSync(path, Buffer.from(buffer, 'base64'));
        if (++count % 96 === 0) console.log(count, Math.round((Date.now() - init) / 1000) + 's');
      }
    }),
  );
} finally {
  await b.close();
}
