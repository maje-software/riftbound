// Sail the two optional stops from Saltwind using the regular simulation and keyboard actions.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true }),
  errors = [];
try {
  const page = await openGame(browser, { classId: 'warrior', errors });
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player: a, lootState, bag, localSlot } = await import('/src/core/state.js');
    const { home, pirate, logbook, booty, shrine, altars, chartPoint, range, oceanUse } = await import(
      '/src/world/navigation.js'
    );
    const { heroData, readHero, restoreCheckpoint } = await import('/src/save/hero.js');
    const record = () => readHero(JSON.stringify(heroData()));
    const tick = (n) => D.step(1 / 60, n);
    const use = (expected) => {
      const actual = oceanUse(a, localSlot.progress);
      if (expected !== actual) throw Error('Expected ' + expected + ' at ' + JSON.stringify(chartPoint(a)) + ', got ' + actual);
      D.interact();
      tick(4);
      D.render();
    };
    const move = (keys, t) => {
      D.keys(keys);
      tick(t);
      D.keys({});
      tick(70);
    };
    const go = (target) => {
      for (let i = 0; i < 120; i++) {
        const q = chartPoint(a),
          dx = target.x - q.x,
          dy = target.y - q.y;
        if (range(q, target) < 37) break;
        D.keys({ a: dx < -24, d: dx > 24, w: dy < -24, s: dy > 24 });
        tick(4);
      }
      D.keys({});
      tick(30);
      if (range(chartPoint(a), target) > 75)
        throw Error('Cannot reach ' + JSON.stringify(target) + ' from ' + JSON.stringify(chartPoint(a)));
    };
    // Folding wings over open water does not mean this hero has sailed from either port.
    const { swimFromBank } = await import('/src/encounters/tide.js');
    const { nearestStone } = await import('/src/player/death.js');
    const splash = { x: 22500, y: 15000 };
    const stone = nearestStone(splash);
    swimFromBank(splash, null);
    const wetSave = record();
    if (!a.voyage.swim || !stone || wetSave?.checkpoint !== stone.id) throw Error('Wing landing claimed a distant port');
    restoreCheckpoint(wetSave.checkpoint);
    if (a.voyage || range(a, stone) > 1) throw Error('Failed to resume at a known waystone');
    D.teleport(home.land.x, home.land.y);
    tick(3);
    use('home');
    move({ a: true }, 867);
    if (record()?.checkpoint !== 'saltwind-dock') throw Error('Mid-ocean save skipped the crossing');
    use('dock');
    if (a.voyage || range(a, pirate.land) > 24) throw Error('Missed the jetty');
    go(chartPoint(booty));
    if (oceanUse(a, localSlot.progress) === 'dig') throw Error('Treasure exposed before finding the chart');
    go(chartPoint(logbook));
    use('log');
    go(chartPoint(booty));
    const gold = lootState.coins;
    use('dig');
    use('dig');
    const reward = lootState.coins - gold;
    go(chartPoint(pirate.land));
    use('pirate');
    move({ a: true }, 254);
    use('swim');
    const anchor = a.voyage.anchor;
    D.act({ type: 'jump' });
    tick(30);
    if (!(a.voyage.depth > 0 && a.voyage.depth < 1)) throw Error('Missing dive transition');
    tick(50);
    go(shrine);
    use('temple');
    if (localSlot.progress.nacrePearl) throw Error('Unlit temple gave a pearl');
    D.keys({ a: true });
    D.act({ type: 'dash' });
    tick(12);
    if (!a.voyage.boost) throw Error('No surge');
    D.keys({});
    tick(48);
    for (const q of altars) {
      go(q);
      use(q.id);
    }
    go(shrine);
    use('temple');
    use('temple');
    go(anchor);
    D.act({ type: 'jump' });
    tick(80);
    use('board');
    const aboard = !!a.voyage && !a.voyage.swim;
    const saved = record();
    if (!saved?.progress.nacrePearl || !saved.progress.corsairGold) throw Error('Missing saved rewards');
    restoreCheckpoint(saved.checkpoint);
    if (a.voyage || range(a, pirate.land) > 1) throw Error('Failed to resume at departure jetty');
    return {
      reward,
      lights: localSlot.progress.nacreLights,
      pearls: bag.filter((i) => i.name === 'Heart of Nacre').length,
      aboard,
    };
  });
  assert.deepEqual(result, { reward: 650, lights: 7, pearls: 1, aboard: true });
  assert.deepEqual(errors, []);
  console.log('Cutlass Cay chart and cache, swimming, conches and anchored return passed.');
} finally {
  await browser.close();
}
