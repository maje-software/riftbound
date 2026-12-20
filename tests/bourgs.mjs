// Compare enclosed area with the old city radii, then actually walk from the squares to each new doorstep and gate.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1320, height: 760 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      { CITY, buildings, gates } = await import('/src/world/city.js');
    const { outlines, bounds } = await import('/src/world/wards.js');
    const { strongholds } = await import('/src/world/strongholds.js');
    const { pavement, avenuesOf, streetBounds } = await import('/src/render/wardStreets.js');
    const { stillCanvas } = await import('/src/render/canvas.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { EMBERWATCH, cottages } = await import('/src/world/emberwatch.js');
    const { people } = await import('/src/quests/people.js');
    const { personHere } = await import('/src/quests/talk.js');
    const { civicHere, civicHint } = await import('/src/player/civic.js');
    const { interact } = await import('/src/player/interact.js');
    const { offices, courtSide } = await import('/src/world/states.js');
    const { palaces } = await import('/src/world/palaces.js');
    const { pocketAt } = await import('/src/core/constants.js');
    const { player } = D.peek();
    const { collides } = await import('/src/world/collision.js');
    const failures = [],
      statistics = [];
    for (const s of [{ ...CITY, buildings, gates, side: 'home' }, ...strongholds]) {
      const pts = outlines[s.side];
      const area = pts.reduce((sum, [x, y], i) => {
        const [u, v] = pts[(i + 1) % pts.length];
        return sum + (x * v - y * u) / 2;
      }, 0);
      const scale = area / (Math.PI * (s.side === 'home' ? 780 : 1100) ** 2);
      if (scale < 3) failures.push(s.name + ' smaller than three old footprints');
      const step = 20;
      const { x0, x1, y0, y1 } = bounds[s.side],
        cols = Math.ceil((x1 - x0 + 500) / step),
        rows = Math.ceil((y1 - y0 + 500) / step);
      const left = s.x + x0 - 250,
        top = s.y + y0 - 250;
      const grid = new Uint8Array(rows * cols),
        queue = [];
      function add(x, y) {
        const idx = x + y * cols;
        if (x < 0 || y < 0 || x >= cols || y >= rows || grid[idx]) return;
        grid[idx] = 1;
        if (collides(left + x * step, top + y * step, 14)) return;
        grid[idx] = 2;
        queue.push([x, y]);
      }
      add(Math.round((s.x - left + 80) / step), Math.round((s.y - top) / step));
      for (let at = 0; at < queue.length; at++) {
        const [x, y] = queue[at];
        add(x + 1, y);
        add(x - 1, y);
        add(x, y + 1);
        add(x, y - 1);
      }
      function reach(x, y, name, max = 40, check) {
        for (let i = Math.ceil((x - left - max) / step); i * step <= x - left + max; i++) {
          for (let j = Math.ceil((y - top - max) / step); j * step <= y - top + max; j++) {
            const u = left + i * step,
              v = top + j * step;
            if (grid[j * cols + i] === 2 && Math.hypot(u - x, v - y) <= max && (!check || check(u, v))) return;
          }
        }
        failures.push(s.name + ' blocked ' + name);
      }
      // Read the baked ground before the towers obscure it. The city must extend through
      // the gate and the verge must already be translucent where the old clip used to cut.
      const frame = streetBounds(s.side);
      const tile = stillCanvas(Math.ceil(frame.w / 4), Math.ceil(frame.h / 4));
      const ink = tile.getContext('2d');
      ink.scale(0.25, 0.25);
      ink.translate(-frame.x, -frame.y);
      pavement(ink, s.side);
      avenuesOf(ink, s.side, s);
      const data = ink.getImageData(0, 0, tile.width, tile.height).data;
      for (const g of s.gates) {
        const u = Math.cos(g.a),
          v = Math.sin(g.a);
        const alpha = (forward, across) => {
          const x = Math.floor((g.x - s.x - frame.x + u * forward - v * across) / 4);
          const y = Math.floor((g.y - s.y - frame.y + v * forward + u * across) / 4);
          if (x < 0 || y < 0 || x >= tile.width || y >= tile.height) throw Error(s.name + ' clipped gate ' + g.a);
          return data[(y * tile.width + x) * 4 + 3];
        };
        if (alpha(35, 0) < 120 || alpha(235, 0) > 10) failures.push(s.name + ' broken approach ' + g.a);
        for (const across of [-106, 106]) {
          const verge = alpha(-5, across);
          if (verge < 5 || verge > 186) failures.push(s.name + ' abrupt verge ' + g.a);
        }
        reach(g.x, g.y, 'gate ' + g.a);
        reach(g.x + Math.cos(g.a) * 95, g.y + Math.sin(g.a) * 95, 'outer gate ' + g.a);
      }
      for (const p of people.filter((p) => p.side === s.side)) {
        if (p.job === 'commander') {
          if (courtSide(pocketAt(p.x, p.y)) !== s.side) failures.push(s.name + ' misplaced ' + p.name);
          continue;
        }
        // A nearby shop counter must leave at least one spot where E can still reach the visitor.
        reach(p.x, p.y, p.name, 60, (x, y) => {
          D.teleport(x, y);
          return !civicHere() && personHere()?.id === p.id;
        });
      }
      for (const e of D.peek().enemies.filter((e) => e.side === s.side && e.home === s.side)) {
        reach(e.x, e.y, e.type + ' post', 50);
        if (collides(e.x, e.y, e.r)) failures.push(s.name + ' obstructed ' + e.pack);
      }
      const doors = offices.filter((o) => o.side === s.side);
      if (s.side !== 'home' && doors.length !== 5) failures.push(s.name + ' missing civic doors');
      for (const d of doors) {
        const palace = d.kind === 'palace',
          r = palace ? 94 : 72;
        reach(d.x, d.y, d.name, 28);
        if (collides(d.x, d.y, 14)) failures.push(s.name + ' blocked threshold ' + d.name);
        D.teleport(d.x, d.y + r + 1);
        if (civicHere()?.id === d.id) failures.push(d.name + ' responds too far away');
        D.teleport(d.x, d.y + r - 1);
        if (civicHere()?.id !== d.id || !civicHint().includes(d.name.toUpperCase())) failures.push(d.name + ' missing door hint');
        D.teleport(d.x, d.y);
        followPlayer();
        D.render();
        if (!palace) continue;
        interact();
        const hall = palaces[s.side];
        if (courtSide(pocketAt(player.x, player.y)) !== s.side || collides(player.x, player.y, 14))
          failures.push(d.name + ' entrance');
        D.render();
        D.teleport(hall.exit.x, hall.exit.y);
        interact();
        if (Math.hypot(player.x - d.x, player.y - d.y) >= r || collides(player.x, player.y, 14))
          failures.push(d.name + ' street return');
      }
      const added = s.buildings.filter((b) => b.ward);
      for (const b of added) {
        reach(b.x, b.y + 38, b.sign || b.kind);
        if (!collides(b.x, b.y - 22, 12)) failures.push(s.name + ' missing footprint ' + b.kind);
      }
      // Exercise every silhouette in the final upright pass, including moving crowns.
      for (const b of added) {
        D.teleport(b.x, b.y + 36);
        followPlayer();
        D.render();
      }
      statistics.push([s.name, scale, added.length]);
    }
    if (EMBERWATCH.rx * EMBERWATCH.ry < 1150 * 900 * 3 || !cottages.some((c) => c.trade)) failures.push('missing outer village');
    D.teleport(EMBERWATCH.x, EMBERWATCH.y);
    followPlayer();
    D.render();
    return { failures, statistics, outposts: cottages.filter((c) => c.trade).length };
  });
  console.log(result);
  assert.deepEqual(errors, []);
  assert.deepEqual(result.failures, []);
} finally {
  await browser.close();
}
