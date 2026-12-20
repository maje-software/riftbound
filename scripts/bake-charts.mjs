// Render the fixed, transparent relief and ink plates once. The live atlas always uses this save's own terrain.
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import puppeteer from '../tests/browser.mjs';
const server = await createServer({
  configFile: false,
  server: { port: 5597, host: '127.0.0.1', hmr: false, watch: null },
  plugins: [
    {
      name: 'atlas-printer',
      transform(source, id) {
        if (id.endsWith('/src/render/minimap.js')) return source + '\nexport { printInk, printRelief };\n';
      },
    },
  ],
});
let browser;
try {
  await server.listen();
  browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/?manual&seed=903');
  await page.waitForSelector('#acceptOrigin', { visible: true, timeout: 50000 });
  for (const name of ['ink', 'slopes']) {
    const b64 = await page.evaluate(async (kind) => {
      const { printInk, printRelief } = await import('/src/render/minimap.js');
      const tile = kind === 'ink' ? printInk() : printRelief();
      return tile.toDataURL('image/webp', 0.96).split(',')[1];
    }, name);
    await writeFile('public/assets/realm-' + name + '.webp', Buffer.from(b64, 'base64'));
    console.log('Plate ready', name, b64.length);
  }
} finally {
  await browser?.close();
  await server.close();
}
