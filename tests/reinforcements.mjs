// Supplied roads gain longbow patrols. Their arrows can help, but cannot grant free chest keys or loot.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(base + '?manual&seed=' + (process.env.PROVINCE_SEED || 12345));
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const d = window.__riftboundDebug;
    const { state, lootState } = await import('/src/core/state.js');
    const { roadPatrol, watch, watchFight } = await import('/src/encounters/watch.js');
    const { secureRoute, restoreRoutes, supplyDuration } = await import('/src/world/prosperity.js');
    const { provinces } = await import('/src/world/provinces.js');
    const { cargoAt } = await import('/src/render/fair.js');
    const { enemies } = await import('/src/world/map.js');
    const { collides } = await import('/src/world/collision.js');
    const check = (v, msg) => {
      if (!v) throw Error(msg);
    };
    const time = state.time;
    check(
      provinces.every((p) => !roadPatrol(p).length),
      'ordinary watch',
    );
    for (const side of ['sun', 'moon']) {
      secureRoute('isle', side);
      check(cargoAt(side).sea && !cargoAt(side).grain, 'wrong island goods');
      for (const p of provinces) check(roadPatrol(p).length === Number(side === p.side), 'side mixup ' + p.id);
      secureRoute('weir', side);
      check(cargoAt(side).sea && cargoAt(side).grain, 'missing fair goods');
      for (const p of provinces.filter((p) => p.side === side)) {
        const first = roadPatrol(p);
        check(first.length === 2 && first[0].id !== first[1].id, 'missing archers ' + p.id);
        // The patrol updates its guards in place. Keep the coordinates from the start of the walk.
        const { x: startX, y: startY } = first[0];
        let travel = 0;
        for (let j = 0; j <= 44; j++) {
          state.time = time + j / 4;
          const guards = roadPatrol(p);
          for (const g of guards) check(!collides(g.x, g.y, 12), 'blocked patrol ' + g.id + ' ' + [g.x, g.y]);
          travel = Math.max(travel, Math.hypot(startX - guards[0].x, startY - guards[0].y));
        }
        check(travel > 75, 'stationary patrol ' + p.id);
        state.time = time;
        d.teleport(p.x, p.y);
        d.render();
      }
      restoreRoutes();
    }

    const fort = provinces.find((p) => p.kind === 'outpost');
    d.teleport(fort.x, fort.y);
    secureRoute('weir', fort.side);
    check(cargoAt(fort.side).grain && !cargoAt(fort.side).sea, 'wrong weir goods');
    secureRoute('isle', fort.side);
    const archers = roadPatrol(fort);
    const gold = lootState.coins;
    const quarry = { x: archers[0].x, y: archers[0].y, hp: 100, max: 100, ai: {} };
    const protectedTargets = [{ cacheGuard: true }, { boss: true }, { quest: true }, { friend: true }].map((flags) => ({
      ...quarry,
      ...flags,
    }));
    enemies.push(...protectedTargets, quarry);
    watchFight.update();
    check(
      protectedTargets.every((e) => e.hp === 100),
      'protected enemies harmed',
    );
    check(
      archers.every((g) => watch.volleys.some((v) => v.guard === g.id)),
      'no supporting fire',
    );
    check(quarry.hp <= 52, 'missing damage');
    d.render();
    enemies.splice(-protectedTargets.length - 1);
    let raids = 0,
      shots = 0;
    for (let i = 0; i < 24; i++) {
      d.step(1 / 60, 30);
      const alive = enemies.filter((e) => e.raidPost === fort.id && e.hp > 0);
      raids = Math.max(raids, alive.length);
      if (i > 5 && watch.volleys.some((v) => archers.some((a) => a.id === v.guard))) shots++;
      if (i === 7) d.render();
    }
    check(raids > 0 && raids <= 2 && shots > 0, 'missing real skirmish');
    check(lootState.coins === gold, 'guard kills awarded gold');
    state.time = time + supplyDuration + 1;
    check(!roadPatrol(fort).length, 'lingering archers');
    check(!cargoAt(fort.side).grain && !cargoAt(fort.side).sea, 'lingering goods');
    return { settlements: provinces.length, raids, shots };
  });
  assert.deepEqual(errors, []);
  console.log(result);
} finally {
  await browser.close();
}
