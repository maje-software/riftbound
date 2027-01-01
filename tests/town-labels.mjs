// Stack three party members around the first quest giver, then separate them across the surface camera.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const errors = [];
  const page = await openGame(browser, { classId: 'ranger', raceId: 'sylvan', errors });
  const result = await page.evaluate(async () => {
    const { addPlayer } = await import('/src/core/state.js');
    const { personById } = await import('/src/quests/people.js');
    const { terrainZ } = await import('/src/world/elevation.js');
    const { TownLabels } = await import('/src/render/nameplates.js');
    const { cam, W, H, ctx } = await import('/src/render/canvas.js');
    const { drawMember } = await import('/src/render/actors.js');
    const d = window.__riftboundDebug;
    d.step(1 / 60, 2);
    const hale = personById('hale');
    const z = terrainZ(hale.x, hale.y);
    const guests = ['Juniper', 'Linen', 'Coal'].map((name, i) => {
      const s = addPlayer(name);
      Object.assign(s.avatar, { x: hale.x + 10 * i - 10, y: hale.y, z });
      return s;
    });
    const labels = [],
      names = [];
    const place = TownLabels.prototype.place;
    const fill = ctx.fillText;
    try {
      TownLabels.prototype.place = function (x, ...rest) {
        const result = place.call(this, x, ...rest);
        if (Math.abs(x - hale.x) < 0.01 && rest[2] > 40) labels.push({ dy: result.dy, items: this.boxes.slice() });
        return result;
      };
      ctx.fillText = function (text, x, y, ...rest) {
        if (guests.some((s) => s.name === text)) names.push([text, y]);
        return fill.call(this, text, x, y, ...rest);
      };
      d.render();
      if (labels.length !== 1) throw Error('Expected Hale with quest mark, got ' + labels.length);
      const { dy, items } = labels[0];
      if (dy >= 0) throw Error('Hale behind the party');
      const sign = items.pop();
      for (const r of items) {
        const overlapX = Math.min(sign.right, r.right) - Math.max(sign.left, r.left);
        const overlapY = Math.min(sign.bottom, r.bottom) - Math.max(sign.top, r.top);
        if (Math.min(overlapX, overlapY) > 0.01) throw Error('Crowded quest sign');
      }
      const heights = names.map(([, y]) => y).sort((a, b) => a - b);
      if (heights.length !== 3 || heights[1] - heights[0] < 16 || heights[2] - heights[1] < 16)
        throw Error('Lost or overlapping party names');
      const s = guests[0],
        a = s.avatar;
      const visible = (x, y, z = 0, main = true) => {
        Object.assign(a, { x, y, z });
        const n = names.length;
        drawMember(s, main);
        return names.length > n;
      };
      const x = cam.x + W / 2,
        y = cam.y + H / 2,
        far = cam.x + W + 900;
      return {
        stack: heights.length,
        distant: visible(far, y),
        edge: visible(cam.x + W + 24, y),
        raised: visible(x, y + 1500, 1500),
        other: visible(far, y, 0, false),
        returned: visible(x, y),
      };
    } finally {
      TownLabels.prototype.place = place;
      ctx.fillText = fill;
    }
  });
  assert.deepEqual(result, { stack: 3, distant: false, edge: true, raised: true, other: true, returned: true });
  assert.deepEqual(errors, []);
  console.log('Stacked party and surface camera', result);
} finally {
  await browser.close();
}
