// Regenerate the fixed seed's atlas base after edits to the map, seed or terrain. No labels or live markers.
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import puppeteer from '../tests/browser.mjs';

const server = await createServer({
  configFile: false,
  server: { port: 5489, host: '127.0.0.1', hmr: false, watch: null },
  plugins: [
    {
      name: 'export-atlas-printer',
      transform(source, id) {
        if (id.endsWith('/src/render/ground.js')) return source + '\nexport { bloodStep, bloodWorldTexture };\n';
        if (id.endsWith('/src/render/minimap.js')) return source + '\nexport { makeSheet };\n';
      },
    },
  ],
});
let browser;
try {
  await server.listen();
  browser = await puppeteer.launch({
    fullGround: true,
    headless: true,
  });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(e));
  await page.evaluateOnNewDocument(() => {
    globalThis.__eastTest = true;
  });
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/?manual', {
    waitUntil: 'domcontentloaded',
    timeout: 90000,
  });
  await page.waitForFunction(
    async () => {
      if (document.querySelector('#realmLoad') || document.querySelector('#overlay')?.style.display !== 'none')
        return false;
      const { terrainStep, bloodStep } = await import('/src/render/ground.js');
      return terrainStep === 16 && bloodStep === 16;
    },
    { timeout: 90000, polling: 250 },
  );
  for (const kind of ['terrain', 'corruption', 'atlas']) {
    const image = await page.evaluate(async (kind) => {
      const { worldSeed } = await import('/src/core/seed.js');
      if (worldSeed !== 12345) throw new Error('Update the atlas seed guard for this layout first');
      const { makeSheet } = await import('/src/render/minimap.js');
      const { groundTextures, bloodWorldTexture } = await import('/src/render/ground.js');
      const base = kind === 'atlas' ? makeSheet() : kind === 'terrain' ? groundTextures[0] : bloodWorldTexture;
      return base.toDataURL('image/webp', kind === 'atlas' ? 0.975 : kind === 'terrain' ? 0.925 : 0.88);
    }, kind);
    if (!image.startsWith('data:image/webp;base64,')) throw new Error('WebP encoder unavailable');
    const dest = 'public/assets/east-' + kind + '.webp';
    const bytes = Buffer.from(image.split(',')[1], 'base64');
    await writeFile(dest, bytes);
    console.log('Wrote', dest, bytes.length, 'bytes');
  }
} finally {
  await browser?.close();
  await server.close();
}
