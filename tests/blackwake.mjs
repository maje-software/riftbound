// The three roads, collision and personal Blackwake rewards for two players sharing one garrison.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (err) => {
    console.error(err.stack);
    errors.push(err.message);
  });
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('#acceptOrigin', { visible: true });
  await startCampaign(p);
  const r = await p.evaluate(async () => {
    const D = window.__riftboundDebug,
      P = D.peek(),
      { defeatEnemy } = await import('/src/player/combat.js');
    const { citadel, lava, ways, sideDoors, wards, inBasin, ramp, rampWidth } = await import('/src/world/citadel.js');
    const { inCave, tunnels, halls } = await import('/src/world/caves.js');
    const { heroData } = await import('/src/save/hero.js');
    const { realmChart } = await import('/src/render/realmChart.js');
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 700;
    const g = c.getContext('2d');
    const draw = () => {
      D.zoomNow();
      D.render();
      realmChart(
        g,
        900,
        700,
        (x) => 450 + (x - citadel.x) * 0.12,
        (y) => 350 + (y - citadel.y) * 0.12,
        0.12,
        'deep',
        true,
      )(() => true);
    };
    const result = {};
    const foot = (x, y) => !D.collides(x, y, 18);
    result.landings = sideDoors.every((q) => inBasin(q.x, q.y, 22) && foot(q.x, q.y));
    // smoothLine resamples at 30 u, ending less than a single sample short of its control point.
    result.links = sideDoors.every((q) => tunnels.some((t) => t.line.some(([x, y]) => Math.hypot(x - q.x, y - q.y) < 30)));
    const size = 321,
      step = 44;
    const key = (x, y) => Math.round((y - citadel.y) / step + 160) * size + Math.round((x - citadel.x) / step + 160);
    const start = key(citadel.x, citadel.y);
    const queue = [start],
      seen = new Set(queue);
    for (let k = 0; k < queue.length; k++) {
      const n = queue[k];
      for (const i of [n - 1, n + 1, n - size, n + size]) {
        if (seen.has(i) || i < size || i >= size * (size - 1) || i % size === 0 || i % size === size - 1) continue;
        const x = ((i % size) - 160) * step + citadel.x,
          y = (Math.floor(i / size) - 160) * step + citadel.y;
        if (!foot(x, y)) continue;
        seen.add(i);
        queue.push(i);
      }
    }
    result.connected = [...wards, ...sideDoors.map((q) => halls.find((h) => h.name === q.name))].every((h) =>
      seen.has(key(h.x + (h.kind === 'lake' ? h.r * 0.72 : 0), h.y)),
    );
    result.roads = ways.every((line) =>
      line.every(([x, y], j) => {
        if (!j) return true;
        const [u, v] = line[j - 1];
        for (let i = 0; i < 20; i++)
          if (!foot(citadel.x + u + ((x - u) * i) / 20, citadel.y + v + ((y - v) * i) / 20)) return false;
        return true;
      }),
    );
    result.walls = !inCave(citadel.x, citadel.y - 254, 18, true);
    // Flying clears the parapets, so only the towers can block these points.
    result.pylons = ramp.pylons.every((y) =>
      [-1, 1].every((side) => !inCave(citadel.x + side * (rampWidth(y) + 34), citadel.y + y, 18, true)),
    );
    result.lava = lava.every(
      (o) => !foot(citadel.x + o.x, citadel.y + o.y) && inCave(citadel.x + o.x, citadel.y + o.y, 18, true),
    );
    const guest = D.addPlayer('Coal');
    const tick = () => D.step(1 / 60, 3);
    const use = (q, id = null) => {
      D.use(id);
      D.teleport(q.x, q.y + 47);
      tick();
      D.interact();
      tick();
      D.use(null);
    };
    use(citadel);
    draw();
    result.locked = !P.progress.blackwake;
    result.packs = [];
    result.guardLocks = [];
    result.separate = [];
    for (const q of wards) {
      use(q);
      draw();
      result.guardLocks.push(!(P.progress.brands & q.bit));
      const pack = P.enemies.filter((e) => e.blackwakeGuard === q.bit);
      result.packs.push(pack.length);
      if (!pack.every((e) => foot(e.homeX, e.homeY))) throw new Error('Blocked guard ' + q.name);
      for (const e of pack) {
        e.hp = 0;
        defeatEnemy(e);
      }
      tick();
      use(q);
      result.separate.push(!!(P.progress.brands & q.bit) && !(P.slots[1].progress.brands & q.bit));
      use(q, guest);
      draw();
    }
    use(citadel);
    use(citadel);
    use(citadel, guest);
    use(citadel, guest);
    draw();
    result.saves = heroData().progress.blackwake === true;
    result.brands = P.slots.map((s) => s.progress.brands);
    result.cloaks = P.slots.map((s) => s.bag.filter((i) => i.name === 'Blackwake Shroud' && i.equipSlot === 'cloak').length);
    return result;
  });
  console.log(r);
  for (const key of ['landings', 'links', 'connected', 'roads', 'walls', 'pylons', 'lava', 'locked', 'saves'])
    assert.equal(r[key], true, key);
  assert.deepEqual(r.guardLocks, [true, true, true]);
  assert.deepEqual(r.packs, [3, 3, 2]);
  assert.deepEqual(r.separate, [true, true, true]);
  assert.deepEqual(r.brands, [7, 7]);
  assert.deepEqual(r.cloaks, [1, 1]);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
