// Real E interactions, both harbour landings and all three optional Crown branches.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((s) => s.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      P = D.peek(),
      A = P.player;
    const { port, dock, rooms, vaults, sea, tideWall } = await import('/src/world/tide.js');
    const { villages } = await import('/src/world/coast.js');
    const frame = () => {
      D.step(1 / 60, 3);
      D.render();
    };
    const interact = () => {
      D.interact();
      frame();
    };
    for (const h of villages) {
      D.teleport(h.x, h.y);
      frame();
    }
    D.teleport(port.x, port.y);
    frame();
    for (const target of [dock, port]) {
      interact();
      if (Math.hypot(A.x - target.x, A.y - target.y) > 10) throw Error('Missed ferry landing ' + A.x + ' ' + A.y);
    }
    for (const v of vaults) {
      const i = v.stage,
        h = rooms[i];
      if (i && !tideWall(v.x, v.y, A.r)) throw Error('Unlocked early ' + v.name);
      sea.stage = i;
      sea.mode = 'approach';
      for (let j = 0; j <= 100; j++) {
        const y = h.y + ((v.y - h.y) * j) / 100;
        if (tideWall(h.x, y, A.r)) throw Error('Gap in ' + v.name + ' at ' + y);
      }
      D.teleport(v.x, v.y);
      frame();
      interact();
      interact();
      if (P.slots[0].progress.bosses.filter((k) => k === 'votive' + i).length !== 1) throw Error('Incorrect vow count ' + v.name);
    }
    return P.bag.filter((o) => o.name.includes('Oath of the Last Diver')).length;
  });
  assert.deepEqual(errors, []);
  assert.equal(result, 1);
  console.log('Both harbour landings, five villages, vault bridges and one-time ring passed.');
} finally {
  await browser.close();
}
