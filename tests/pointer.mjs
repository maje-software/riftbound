// The frame aim must stay under a stationary mouse as it crosses physically different ground surfaces.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({
  headless: true,
  defaultViewport: { width: 1147, height: 701, deviceScaleFactor: 1.25 },
});
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual=1&seed=12345');
  await startCampaign(p);
  const n = await p.evaluate(async () => {
    const D = window.__riftboundDebug,
      a = D.peek().player;
    const view = await import('/src/render/canvas.js'),
      { canvas, ctx: g, cam } = view;
    const { followPlayer } = await import('/src/core/camera.js'),
      { drawnAim } = await import('/src/render/pointer.js');
    const { mouseWorld } = await import('/src/core/state.js'),
      { terrainZ } = await import('/src/world/elevation.js');
    const { hovered } = await import('/src/render/hover.js');
    const { enemies } = await import('/src/world/map.js');
    let count = 0;
    for (const [z, x, y] of [
      [1, 6190, 5180],
      [1.37, 21406, 8474],
      [0.8, 39800, 13520],
      [1, 66910, 39400],
      [0.91, 85756, 12600],
    ]) {
      D.teleport(x + 0.5, y + 0.5);
      D.step(1 / 60, 2);
      view.setZoom(z);
      followPlayer();
      const e = { x: a.x + 100, y: a.y, r: 18, hp: 2, max: 5, kind: 'target', practice: true, received: 0 };
      enemies.push(e);
      const u = Math.round((e.x - cam.x) * z),
        v = Math.round((e.y - cam.y - terrainZ(e.x, e.y) - 7) * z);
      const event = (type) => canvas.dispatchEvent(new PointerEvent(type, { clientX: u, clientY: v, pointerType: 'mouse' }));
      const plates = [],
        orig = g.roundRect;
      g.roundRect = function (x, y, w, h, ...rest) {
        if (h === 57) {
          const pos = this.getTransform().transformPoint({ x, y });
          plates.push([
            Math.round((pos.x * innerWidth) / canvas.width - u),
            Math.round((pos.y * innerHeight) / canvas.height - v),
          ]);
        }
        return orig.call(this, x, y, w, h, ...rest);
      };
      event('pointermove');
      const aim = { ...mouseWorld };
      for (let step = 0; step < 3; step++) {
        a.x += 8;
        followPlayer();
        D.render();
        if (hovered() !== e) throw Error('Wrong hover target at ' + x);
        if (!drawnAim.known || Math.abs(drawnAim.x - cam.x - u / z) > 0.01) throw Error('Hover lag at ' + x);
        if (mouseWorld.x !== aim.x || mouseWorld.y !== aim.y) throw Error('Drawing changed simulation input');
        count++;
      }
      if (plates.length !== 3 || plates.some(([dx, dy]) => dx !== 18 || dy !== 14))
        throw Error('Plate drift ' + x + ' ' + JSON.stringify(plates));
      // The starter patrol now walks under this pixel after a 120-unit pan. Pan the other
      // way first to keep the empty-ground check, then verify a direct change of target.
      a.x += x === 6190 ? -120 : 120;
      followPlayer();
      D.render();
      if (plates.length !== 3 || hovered()) throw Error('Old target stayed selected');
      if (x === 6190) {
        a.x += 240;
        followPlayer();
        D.render();
        if (plates.length !== 4 || hovered()?.kind !== 'bandit') throw Error('Stationary pointer missed the patrol');
      }
      event('pointerleave');
      D.render();
      if (canvas.style.cursor === 'none' || drawnAim.known) throw Error('Pointer was trapped');
      g.roundRect = orig;
      enemies.pop();
    }
    return count;
  });
  assert.equal(n, 15);
  assert.deepEqual(errors, []);
  console.log(n, 'stationary pointer frames passed on sloping and level terrain at fractional resolution.');
} finally {
  await browser.close();
}
