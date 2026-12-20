// Exercise the real view and pointer projection in every renderer, including the standalone dungeon scene.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({
  headless: true,
  fullGround: !!process.env.SUMMIT_SHOTS,
  defaultViewport: { width: 1366, height: 768 },
});
try {
  const page = await b.newPage(),
    faults = [];
  page.on('pageerror', (e) => faults.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const stops = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { dock, rooms } = await import('/src/world/tide.js');
    const { floors } = await import('/src/world/works.js');
    const { bridges } = await import('/src/world/rivers.js');
    const { MAW_START } = await import('/src/world/sanctuary.js');
    const { halls, islands, ledges, bells, warrenHalls, player: p } = D.peek();
    D.act({ type: 'godMode' });
    D.step(1 / 60, 4);
    return Object.entries({
      camp: p,
      river: bridges[1],
      foothills: { x: 12380, y: 10360 },
      highpass: { x: 23960, y: 16240 },
      winter: { x: 36800, y: 7640 },
      Vesperra: dock,
      raid: rooms[0],
      foundry: floors[0],
      verdant: { x: 75102, y: 4650 },
      maw: MAW_START,
      belfry: bells[0],
      warren: warrenHalls[0],
      underground: halls[0],
      sky: islands[0],
      crown: ledges[0],
      island: { x: 67160, y: 39400 },
    }).map(([name, p]) => [name, p.x, p.y]);
  });
  for (const [name, x, y] of stops) {
    const a = await page.evaluate(
      async (x, y, name, capture) => {
        const D = __riftboundDebug,
          p = D.peek().player,
          C = D.elevationProbe;
        const { pickGround, supportHeight } = await import('/src/core/projection.js');
        const { followPlayer } = await import('/src/core/camera.js');
        const { mapFrame } = await import('/src/ui/mapFrame.js');
        D.teleport(x, y);
        followPlayer();
        // Allow the sky transition to finish before taking a picture of a landing.
        if (capture && ['sky', 'crown'].includes(name)) for (let i = 0; i < 38; i++) D.render();
        const g = C.ctx,
          move = g.translate,
          hits = [];
        const expected = C.worldToScreen(x, y, p.z, C.cam, C.zoom);
        g.translate = function (u, v) {
          move.call(g, u, v);
          if (u === x && v === y) {
            const t = g.getTransform();
            hits.push([(t.e * innerWidth) / C.canvas.width, (t.f * innerHeight) / C.canvas.height]);
          }
        };
        try {
          D.render();
          D.render();
          mapFrame();
          mapFrame();
        } finally {
          g.translate = move;
        }
        const under = pickGround(x, y - p.z, p);
        return {
          z: p.z,
          ground: supportHeight(p),
          offset: Math.abs(under.y - y),
          correct: hits.some(([a, b]) => Math.abs(a - expected.x) < 1 && Math.abs(b - expected.y) < 1),
          hits,
          expected,
        };
      },
      x,
      y,
      name,
      !!process.env.SUMMIT_SHOTS,
    );
    if (process.env.SUMMIT_SHOTS) {
      console.log(name, x, y, JSON.stringify(a).slice(0, 195));
      await page.screenshot({ path: '/tmp/summit-' + name + '.jpg', quality: 94 });
    }
    assert.equal(a.z, a.ground, name);
    assert.ok(a.offset < 0.06, name + ' picking error ' + a.offset);
    assert.ok(a.correct, name + ' actor projection ' + JSON.stringify(a));
  }
  assert.deepEqual(faults, []);
  console.log(
    'Highlands · verified projected feet, pointer, and actual elevation at ' + stops.length + ' points across all scenes.',
  );
} finally {
  await b.close();
}
