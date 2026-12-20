// Walk every wing of the Warren, Works and Belfry, then recover optional wards through the ordinary interact action.
import assert from 'node:assert/strict';
import { closed, rooms, wings, passages } from '../src/world/annexes.js';
import { pocketAt, OVERWORLD_WIDTH as W } from '../src/core/constants.js';
import puppeteer, { startCampaign } from './browser.mjs';

const old = { belfry: [445, 445, 535], warren: [430, 430, 520], mine: [438, 490] };
for (const key of Object.keys(rooms)) {
  for (const { x, y, r, name, i } of [...rooms[key], ...wings[key]]) {
    for (let d = 0; d < 6.28; d += 0.09)
      assert.equal(pocketAt(x + Math.cos(d) * r, y + Math.sin(d) * r), key, name + ' out of bounds');
    if (i) assert.ok(closed(key, i - 1, x, y, 15), name + ' already unlocked');
  }
  for (const { a, b, dx, dy, i } of passages[key]) {
    if (i && !b.use) assert.ok(closed(key, i - 1, a.x + dx * 0.5, a.y + dy * 0.5, 19), 'premature bridge');
    for (let n = 0; n <= 100; n++)
      assert.ok(!closed(key, i, a.x + (dx * n) / 100, a.y + (dy * n) / 100, 19), b.name + ' cut off');
  }
  const y0 = rooms[key][0].y;
  let area = 0;
  for (let x = W; x <= W + 4200; x += 12)
    for (let y = y0 - 1250; y <= y0 + 1250; y += 12) if (!closed(key, 2, x, y, 0)) area += 144;
  const baseline = old[key].reduce((a, r) => a + Math.PI * r * r, 0) + (key === 'mine' ? 125000 : 97000);
  assert.ok(area > 1.66 * baseline, key + ' should be substantially larger');
  console.log(key, Math.round((area / baseline) * 100) + '% of former area');
}

const browser = await puppeteer.launch({ headless: true });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto((process.argv[2] || 'http://localhost:5173/') + '?manual=1&seed=12345');
  await p.waitForSelector('[data-class=warrior]');
  await p.click('[data-class=warrior]');
  await startCampaign(p);
  const roomsVisited = await p.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek();
    const { wings, activated } = await import('/src/world/annexes.js');
    const { strength } = await import('/src/encounters/annexes.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { warrenFight } = await import('/src/encounters/warren.js');
    const { belfryFight } = await import('/src/encounters/belfry.js');
    const { worksFight } = await import('/src/encounters/works.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const visited = [];
    D.act({ type: 'godMode' });
    D.step(1 / 60, 3);
    for (const fight of [warrenFight, belfryFight, worksFight]) {
      const key = fight.id,
        s = fight.state;
      for (const b of wings[key]) {
        D.teleport(b.x, b.y);
        if (key === 'mine') s.mode = b.use === 'switch' ? 'levers' : 'second';
        else {
          s.stage = b.i;
          s.mode = 'ready';
        }
        D.step(1 / 60, 3);
        if (D.collides(b.x, b.y, 18) || activated(b, s)) throw Error('Invalid chamber ' + b.name);
        if (b.use === 'rest') P.player.hp = P.player.max / 2;
        const hp = P.player.hp;
        D.interact();
        D.step(1 / 60, 2);
        if (!activated(b, s)) throw Error('No reaction in ' + b.name);
        if (b.use === 'rest' && P.player.hp <= hp) throw Error('No healing in ' + b.name);
        if (b.use === 'rest' && fight.hint()) throw Error('Repeated use in ' + b.name);
        followPlayer();
        D.render();
        mapFrame();
        visited.push(b.name);
      }
      if (strength(key, s) !== (key === 'mine' ? 2 : 3)) throw Error('Missing ward in ' + key);
      fight.reset();
      if (s.recovered) throw Error('Did not reset ' + key);
    }
    return visited;
  });
  assert.equal(roomsVisited.length, 20);
  assert.deepEqual(errors, []);
  console.log('All 20 wings accessible and rendered. Rest, puzzle switches, wards and reset passed.');
} finally {
  await browser.close();
}
