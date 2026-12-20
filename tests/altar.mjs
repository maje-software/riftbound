// Run node tests/altar.mjs. Test real campaign inputs, meshes and spell cues with a private Vite dev server.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import puppeteer, { chromePath, startCampaign } from './browser.mjs';

const server = await createServer({
  configFile: false,
  server: { port: 0, host: '127.0.0.1', watch: null, hmr: false },
  plugins: [
    {
      name: 'record-relic-poses',
      transform(source, id) {
        if (!id.endsWith('/src/render/relic.js')) return;
        // Wrap the real renderer in the test server only. No testing hooks ship in the game.
        return (
          source.replace('export function drawRelic(', 'function renderModel(') +
          `
        export function drawRelic(g,kind,pose={}) {
          const points=renderModel(g,kind,pose);
          (globalThis.relicPoses??=[]).push({kind,...pose,points});
          return points;
        }
      `
        );
      },
    },
  ],
});
let browser;
try {
  await server.listen();
  const executablePath =
    process.env.CHROME_PATH ||
    (await import('@sparticuz/chromium').then((c) => c.default.executablePath()).catch(() => chromePath));
  browser = await puppeteer.launch({
    executablePath,
    args: executablePath === chromePath ? [] : ['--no-sandbox', '--disable-dev-shm-usage'],
    headless: true,
    defaultViewport: { width: 1366, height: 768 },
  });
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.evaluateOnNewDocument(() => {
    globalThis.__riftArt = {};
  });
  await page.goto(server.resolvedUrls.local[0] + '?manual=1&seed=12345', { waitUntil: 'domcontentloaded' });
  const label = () => page.$eval('.loomHeadline', (e) => e.innerText);
  await page.waitForSelector('#trialModels', { visible: true });
  assert.match(await label(), /necromancer/i);
  await page.click('[data-strike]');
  await page.waitForFunction(() => globalThis.relicPoses?.some((p) => p.kind === 'necromancer' && p.attack >= 0.3));
  await page.keyboard.press('F8');
  assert.equal(await page.$eval('[data-strike]', (x) => x.hidden), true);
  await page.keyboard.press('F8');
  assert.equal(await page.$eval('[data-strike]', (x) => x.hidden), false);
  await page.click('[data-class=mage]');
  assert.equal(await page.$eval('[data-strike]', (x) => x.hidden), true);
  await page.click('[data-class=ranger]');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#trialModels', { visible: true });
  assert.match(await label(), /ranger/i);
  await page.click('[data-class=necromancer]');
  await startCampaign(page);
  await page.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  const step = () =>
    page.evaluate(() => {
      window.__riftboundDebug.step(1 / 60, 20);
      window.__riftboundDebug.render();
    });
  const icon = () => page.$eval('#heroPortrait .face', (e) => e.dataset.medal);
  await step();
  assert.equal(await icon(), 'moon.necromancer');
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player, localSlot, minions } = await import('/src/core/state.js');
    const { drawOrigin } = await import('/src/render/players.js');
    const { receiveCast } = await import('/src/render/performance.js');
    const { drawVoidEntity } = await import('/src/encounters/null.draw.js');
    const { voidEncounter: v } = await import('/src/encounters/null.js');
    const { ultimate } = await import('/src/player/ultimates.js');
    D.aim(player.x + 200, player.y + 80);
    const casts = [],
      bosses = [];
    for (let i = 0; i < 7; i++) {
      // Legendary and signature require loot and talents. Exercise their
      // confirmed presentation cues without granting either to a fresh hero.
      if (i < 5) D.cast(i);
      else receiveCast({ slot: i, pid: localSlot.id, aim: 1 });
      D.step(1 / 60, 8);
      drawOrigin();
      casts.push(globalThis.relicPoses.at(-1));
      if (i === 0) D.render();
      D.step(1 / 60, 52);
    }
    ultimate();
    D.step(1 / 60, 8);
    drawOrigin();
    casts.push(globalThis.relicPoses.at(-1));
    globalThis.relicPoses.length = 0;
    D.render();
    const summons = globalThis.relicPoses.filter((p) => p.kind === 'revenant');
    const e = { kind: 'voidEntity', x: 540, y: 350, r: 81, hp: 4850, hit: 0.04 };
    v.holes = [{ age: 0.03 }];
    v.rings = [{ age: 0.13 }];
    for (let phase = 1; phase <= 3; phase++) {
      v.phase = phase;
      drawVoidEntity(e);
      bosses.push(globalThis.relicPoses.at(-1));
    }
    v.holes = [];
    v.rings = [];
    globalThis.drawBoss = () => drawVoidEntity(e);
    return { casts, bosses, summons, count: minions.length };
  });
  const { casts, bosses, summons, count } = result;
  assert.deepEqual(
    casts.map((c) => c.slot),
    [0, 1, 2, 3, 4, 2, 3, 5],
  );
  assert(casts.every((c) => c.kind === 'necromancer' && c.attack > 0 && c.points.palm.every(Number.isFinite)));
  assert(
    bosses.every(
      (q, i) =>
        q.kind === 'null' &&
        q.phase === i + 1 &&
        q.hole > 0 &&
        q.pulse > 0 &&
        q.hit > 0 &&
        q.points.core.every(Number.isFinite),
    ),
  );
  assert.equal(summons.length, count);
  assert.equal(summons.filter((e) => e.champion).length, 5);
  assert.equal(summons.filter((e) => e.wraith).length, 1);
  const toggle = async () => {
    // Development builds reserve plain F8 for the elevation survey.
    await page.keyboard.down('Shift');
    await page.keyboard.press('F8');
    await page.keyboard.up('Shift');
    await step();
  };
  await toggle();
  assert(!(await icon()).startsWith('moon.'));
  assert(
    await page.evaluate(() => {
      const n = globalThis.relicPoses.length;
      globalThis.drawBoss();
      window.__riftboundDebug.render();
      return n === globalThis.relicPoses.length;
    }),
  );
  await toggle();
  assert.equal(await icon(), 'moon.necromancer');
  assert.deepEqual(errors, []);
  console.log(
    'PASS: character picker, saved profile, 8 Necromancer casts,',
    count,
    'summons, 3 NULL phases, classic comparison.',
  );
} finally {
  await browser?.close();
  await server.close();
}
