// Real pointer interaction with the joined chart. Surveying, pinning and debugging remain independent.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1392, height: 852 } });
const p = await browser.newPage(),
  errors = [];
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.stack?.slice(0, 520));
});
p.setDefaultTimeout(90000);
const step = () =>
  p.evaluate(async () => {
    __riftboundDebug.step(1 / 60, 4);
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    mapFrame();
    mapFrame();
  });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const open = async () => {
  await p.keyboard.press('m');
  await step();
  await p.waitForSelector('#atlas .chartShores', { visible: true });
  await pause(245);
};
const survey = () => p.evaluate(async () => (await import('/src/render/survey.js')).atlasData());
const nav = async (n) => {
  await p.click('.chartShores button:nth-child(' + n + ')');
  await pause(220);
};
try {
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=ranger]', { visible: true });
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  await step();
  await open();
  const atlas = await (await p.$('#atlas canvas')).boundingBox();
  const data = await p.evaluate(async () => {
    const c = document.querySelector('#atlas canvas'),
      r = c.getBoundingClientRect();
    const { fitSurface, projectCoast, unprojectCoast } = await import('/src/render/worldChart.js');
    const { port, dock, land } = await import('/src/world/tide.js');
    const v = fitSurface({ scale: 0 }, c.width, c.height);
    return [dock, port, ...land].map((o) => {
      const a = projectCoast(o),
        point = unprojectCoast(a);
      if (point.x !== o.x || point.y !== o.y) throw Error('Projection does not round trip');
      return [
        r.x + r.width * (0.5 + ((a.x - v.x) * v.scale) / c.width),
        r.y + r.height * (0.5 + ((a.y - v.y) * v.scale) / c.height),
        o.x,
        o.y,
      ];
    });
  });
  for (const [x, y] of data) {
    assert.ok(x > atlas.x && x < atlas.x + atlas.width && y > atlas.y && y < atlas.y + atlas.height);
  }
  const [dock, port] = data,
    first = await survey();
  assert.equal(first.tide.length, 0);
  await p.mouse.click(dock[0], dock[1]);
  const at = await p.evaluate(async () => (await import('/src/render/minimap.js')).pin.at);
  assert.deepEqual([at.x, at.y], dock.slice(2));
  await nav(1);
  const center = async () => {
    await p.keyboard.down('Shift');
    await p.mouse.move(atlas.x + atlas.width * 0.5, atlas.y + atlas.height * 0.5);
    const tip = await p.$eval('.mapTip', (e) => e.textContent);
    await p.keyboard.up('Shift');
    return Number(tip.match(/Jump · (\d+)/)?.[1]);
  };
  const start = await center();
  await p.mouse.move(atlas.x + atlas.width - 3, atlas.y + atlas.height * 0.5);
  await pause(850);
  const end = await center();
  assert.ok(end > start + 50, 'edge pan ' + start + ' → ' + end);
  await nav(2);
  assert.ok((await center()) > 75000, 'western shortcut uses real game coordinates');
  assert.deepEqual(await survey(), first);
  await nav(4);
  for (const [i, [x, y, wx, wy]] of [dock, port].entries()) {
    await p.keyboard.down('Shift');
    await p.mouse.click(x, y);
    await p.keyboard.up('Shift');
    await step();
    const to = await p.evaluate(async () => {
      const { player } = __riftboundDebug.peek(),
        { chartKey } = await import('/src/core/scout.js');
      return [player.x, player.y, chartKey()];
    });
    assert.equal(to[2], i ? 'ground' : 'tide');
    assert.ok(Math.hypot(to[0] - wx, to[1] - wy) < 600);
    if (!i) await open();
  }
  assert.ok((await survey()).tide.length > 0);
  assert.deepEqual(errors, []);
  console.log('Both continents, dock pins, edge panning, fog isolation and safe two-way test travel passed.');
} finally {
  await browser.close();
}
