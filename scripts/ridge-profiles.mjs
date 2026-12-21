// Reads where the rock stands in each mountain face's picture and writes src/world/ridgeProfiles.js, which decides what
// blocks under a range. Run after changing a ridge sheet or its cuts (`sheets` in render/ridgeArt.js):
// node scripts/ridge-profiles.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import puppeteer from '../tests/browser.mjs';

const COLS = 32;
const source = readFileSync('src/render/ridgeArt.js', 'utf8');
const sheets = new Function('return ' + source.match(/const sheets = (\{[\s\S]*?\n\});/)[1])();
const images = Object.fromEntries(
  Object.keys(sheets).map((name) => [
    name,
    'data:image/webp;base64,' + readFileSync(`public/assets/ridge-${name}.webp`).toString('base64'),
  ]),
);
const browser = await puppeteer.launch({ headless: 'new' });
const page = await browser.newPage();
const profiles = await page.evaluate(
  async (sheets, images, COLS) => {
    const out = {};
    for (const [name, cuts] of Object.entries(sheets)) {
      const image = new Image();
      image.src = images[name];
      await image.decode();
      for (const [face, x = 0, y = 0, w = image.naturalWidth, h = image.naturalHeight] of cuts) {
        const canvas = Object.assign(document.createElement('canvas'), { width: COLS, height: 100 }),
          g = canvas.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(image, x, y, w, h, 0, 0, COLS, 100);
        const alpha = g.getImageData(0, 0, COLS, 100).data,
          tops = [],
          bottoms = [];
        for (let i = 0; i < COLS; i++) {
          let top = 100,
            bottom = 0;
          for (let j = 0; j < 100; j++)
            if (alpha[(j * COLS + i) * 4 + 3] > 128) {
              top = Math.min(top, j);
              bottom = j + 1;
            }
          tops.push(top);
          bottoms.push(bottom);
        }
        out[face] = [tops, bottoms];
      }
    }
    return out;
  },
  sheets,
  images,
  COLS,
);
await browser.close();
const lines = Object.entries(profiles).map(([face, [tops, bottoms]]) => `  ${face}: [\n    [${tops}],\n    [${bottoms}],\n  ],`);
writeFileSync(
  'src/world/ridgeProfiles.js',
  `// Where the rock stands in each mountain face's picture: written by scripts/ridge-profiles.mjs, never by hand.
// Per face ${COLS} columns from left to right: where its rock begins and where it ends, in hundredths of the picture's height from the top.
// prettier-ignore
export const FACE_ROCK = {
${lines.join('\n')}
};
`,
);
console.log('wrote', Object.keys(profiles).length, 'faces');
