// Walk the western coast, solve Bellhaven's chimes and board the Mercy.
import assert from 'node:assert/strict';
import puppeteer from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const picture = async (name) => {
    if (process.env.FILM) await p.screenshot({ path: '/tmp/vesperra-' + name + '.jpg', quality: 89 });
  };
  await p.goto(base + '?seed=12345&manual');
  await p.waitForSelector('#start');
  await p.click('#start');
  const routes = await p.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek();
    const T = await import('/src/world/tide.js'),
      C = await import('/src/world/coast.js');
    const { deck } = T.sea;
    const { dock, gate, anchorage, port, shrines, decks, west } = T,
      { villages, secrets, bells } = C;
    const at = (o) => {
      D.teleport(o.x, o.y);
      P.player.hp = P.player.max = 2000;
      P.player.inv = 3;
      D.step(1 / 60, 4);
      D.render();
    };
    const use = (o) => {
      at(o);
      D.interact();
      D.step(1 / 60, 3);
      D.render();
    };
    window.isles = { T, C, at, use, D, P };
    const set = [gate, anchorage, ...shrines, ...villages, ...secrets, ...bells, ...P.people.filter((p) => p.shore)];
    for (const q of P.quests.BOOK)
      for (const [i, s] of q.steps.entries())
        if (s.at?.[0] > west) {
          if (s.type === 'gather') set.push(...P.quests.gatherSpots(q, i));
          else set.push({ x: s.at[0], y: s.at[1], name: q.id });
        }
    use(port);
    const cols = 480,
      rows = 324,
      tile = (x, y) => Math.round((x - west) / 20) + cols * Math.round((y - 3000) / 20),
      seen = new Uint8Array(cols * rows),
      q = [tile(dock.x, dock.y)];
    while (q.length) {
      const k = q.pop(),
        x = k % cols,
        y = Math.floor(k / cols);
      if (x < 0 || y < 0 || x >= cols || y >= rows || seen[k]) continue;
      seen[k] = 1;
      if (D.collides(west + x * 20, 3000 + y * 20, 16)) continue;
      seen[k] = 2;
      q.push(k + 1, k - 1, k + cols, k - cols);
    }
    const bad = set.filter((h) => D.collides(h.x, h.y, 16) || seen[tile(h.x, h.y)] !== 2).map((v) => [v.name, v.x - west, v.y]);
    at(villages[0]);
    return { bad, n: set.length };
  });
  console.log(routes);
  await picture('quay');
  const codes = await p.evaluate(() => {
    const { C, T, D, P, at, use } = window.isles;
    const log = P.slots[0].progress.bosses;
    use(C.bells[0]);
    use(C.bells[1]);
    use(C.bells[2]);
    const fail = log.includes('threebells');
    for (const j of [2, 0, 1]) use(C.bells[j]);
    const got = log.includes('threebells');
    for (const h of C.secrets) use(h);
    const count = P.bag.filter((i) => i.name.includes('Letter in a Bottle')).length;
    use(T.anchorage);
    return { fail, got, count, boarded: T.wreck(P.player) };
  });
  console.log(codes);
  await picture('first');
  assert.deepEqual(codes, { fail: false, got: true, count: 1, boarded: true });
  for (const [j, n] of [2, 3, 1].entries()) {
    const check = await p.evaluate(async (j) => {
      const { D, P, at, T } = window.isles;
      const h = T.decks[j];
      at(h);
      D.step(1 / 60, 92);
      D.render();
      const foe = P.enemies.filter((e) => e.mercy && e.hp > 0);
      return [foe.length, T.sea.deck, T.sea.crossing, j === 2 || D.collides(h.x + 490, h.y, 16)];
    }, j);
    await picture('deck' + j);
    console.log(check);
    assert.deepEqual(check, [n, j, 'battle', true]);
    const pass = await p.evaluate(async (j) => {
      const { D, P, T } = window.isles;
      const { defeatEnemy } = await import('/src/player/combat.js');
      const h = T.decks[j];
      for (const e of P.enemies.filter((e) => e.mercy && e.hp > 0)) {
        e.hp = 0;
        defeatEnemy(e);
      }
      D.step(1 / 60, 3);
      if (j === 2)
        return (
          T.sea.crossing === 'clear' &&
          P.slots[0].progress.bosses.includes('mercy') &&
          P.bag.some((i) => i.name.includes('Compass'))
        );
      for (let x = h.x; x < T.decks[j + 1].x; x += 8) if (D.collides(x, h.y, 16)) return false;
      return true;
    }, j);
    assert.ok(pass, 'The next gangway must stay open from end to end');
  }
  assert.ok(
    await p.evaluate(() => {
      const { P, T, use } = window.isles;
      use(T.decks[2]);
      return !T.wreck(P.player) && T.sea.crossing === 'idle';
    }),
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(routes.bad, []);
  console.log('Vesperra, chimes and all decks passed.');
} finally {
  await browser.close();
}
