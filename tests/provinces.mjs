// Walk in from every highway, then flood the streets using real collision and interaction checks.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1344, height: 800 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const seed = process.env.PROVINCE_SEED || 12345;
  await page.goto(base + '?manual&seed=' + seed);
  await startCampaign(page);
  const report = await page.evaluate(async () => {
    const d = window.__riftboundDebug,
      { player } = d.peek();
    const { provinces, provinceAt } = await import('/src/world/provinces.js');
    const { collides, moveEntity } = await import('/src/world/collision.js');
    const { civicHere } = await import('/src/player/civic.js');
    const { stateAt } = await import('/src/world/states.js');
    const { onRoad } = await import('/src/world/city.js');
    // Test with a mounted-size margin, even when the hero is on foot.
    const r = Math.max(22, player.r);
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    for (const side of ['sun', 'moon'])
      for (const kind of ['town', 'village', 'outpost']) {
        check(
          provinces.filter((p) => p.side === side && p.kind === kind).length >= (kind === 'town' ? 2 : 3),
          'missing ' + side + ' ' + kind,
        );
      }
    const ids = new Set();
    let count = 0,
      fronts = 0;
    for (const p of provinces) {
      const from = { x: p.spur.x, y: p.spur.y, r };
      check(!collides(from.x, from.y, r) && onRoad(from.x, from.y), 'blocked junction ' + p.id);
      moveEntity(from, p.x - from.x, p.y - from.y);
      check(from.x === p.x && from.y === p.y, 'road blocked ' + p.id);
      check(stateAt(p.x, p.y) === p.side, 'wrong side ' + p.id);
      for (const b of p.buildings) {
        check(collides(b.x, b.y - b.d / 2, r), 'missing solid ' + p.id + ' ' + b.type);
        fronts++;
      }
      const key = (x, y) => y * 100000 + x;
      const visited = new Set([key(from.x, from.y)]),
        queue = [from],
        distance = 20;
      check(p.service.kind === { town: 'post', village: 'inn', outpost: 'watch' }[p.kind], 'missing service ' + p.id);
      check(p.citizens.length && p.guards.length, 'empty settlement ' + p.id);
      let targets = [p.service, ...p.citizens, ...p.guards];
      for (const t of targets) {
        check(!ids.has(t.id) && provinceAt(t.x, t.y) === p, 'bad destination ' + t.id);
        if (t !== p.service) check(t.line && t.name, 'missing dialogue ' + t.id);
        ids.add(t.id);
      }
      // A clear doorway is insufficient if it is on the wrong side of an unbroken wall.
      for (let j = 0; j < queue.length && targets.length; j++) {
        const v = queue[j];
        targets = targets.filter((t) => {
          if (Math.hypot(t.x - v.x, t.y - v.y) > 18) return true;
          const walker = { ...v };
          moveEntity(walker, t.x - v.x, t.y - v.y);
          if (walker.x !== t.x || walker.y !== t.y) return true;
          check(!collides(t.x, t.y, r), 'solid at ' + t.id);
          d.teleport(t.x, t.y);
          check(civicHere()?.id === t.id, 'missing interaction ' + t.id);
          count++;
          return false;
        });
        for (const [dx, dy] of [
          [distance, 0],
          [0, distance],
          [-distance, 0],
          [0, -distance],
        ]) {
          const x = v.x + dx,
            y = v.y + dy;
          if (visited.has(key(x, y)) || (x - p.x) ** 2 + (y - p.y) ** 2 > (p.r + 10) ** 2) continue;
          const walker = { ...v };
          moveEntity(walker, dx, dy);
          if (walker.x === x && walker.y === y) {
            visited.add(key(x, y));
            queue.push(walker);
          }
        }
      }
      check(!targets.length, 'unreachable ' + targets.map((t) => t.id).join(', '));
      d.teleport(p.x, p.y);
      d.render();
    }
    return { settlements: provinces.length, fronts, count };
  });
  assert.deepEqual(errors, []);
  console.log('Country roads passed at seed ' + seed, report);
} finally {
  await browser.close();
}
