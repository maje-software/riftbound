// Render full or selected frames of the cinematic in Chromium.
import puppeteer from '../../tests/browser.mjs';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const b = await puppeteer.launch({
  headless: true,
  args: ['--allow-file-access-from-files', '--font-render-hinting=none'],
  defaultViewport: { width: 1280, height: 720 },
});
// node capture.mjs 5.2 18.5        single pictures, at these seconds
// node capture.mjs --film [from to]  every frame of the film, or of this stretch (the flag may stand anywhere)
const preview = !process.argv.includes('--film'),
  numbers = process.argv
    .slice(2)
    .filter((a) => a !== '--film')
    .map(Number),
  [start = 0, last = 52] = numbers;
if (numbers.some((n) => !(n >= 0 && n <= 52)))
  throw Error('Times are seconds between 0 and 52: ' + process.argv.slice(2).join(' '));
const list = preview
  ? [...numbers]
  : Array.from({ length: Math.round((last - start) * 24) }, (_, i) => i + Math.round(start * 24));
// Without the title's font Chromium quietly takes another one. Then the words are as wide as in that other one.
async function titleFont(p) {
  const installed = await p.evaluate(() => {
    const g = document.createElement('canvas').getContext('2d');
    const width = (font) => ((g.font = 'bold 151px ' + font), g.measureText('RIFTBOUND').width);
    return (
      width('"Cormorant Garamond", monospace') !== width('monospace') && width('"Cormorant Garamond", serif') !== width('serif')
    );
  });
  if (!installed) throw Error('The title (from second 47) needs the font Cormorant Garamond Bold: install it first.');
}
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
      });
      if (list.some((i) => (preview ? i : i / 24) >= 47)) await titleFont(p);
      for (const src of ['kit.js', 'bridge.js', 'defy.js', 'demon.js', 'wyrm.js', 'drake.js', 'rift.js'])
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
