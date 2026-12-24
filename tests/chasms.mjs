// The art follows the actual polygon. Probe both lips, the actor-sized crossing and protected destinations on both continents.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=4882');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { chasms, nearChasm, inChasm, onRopeBridge, chasmRoute } = await import('/src/world/chasms.js');
    const { onShelf } = await import('/src/world/crossings.js');
    const { tryMove, collides } = await import('/src/world/collision.js');
    const { regions } = await import('/src/world/regions.js');
    const { nearPath, rockFace } = await import('/src/world/scarps.js');
    const { atSea, onPeak } = await import('/src/world/relief.js');
    const { inWater } = await import('/src/world/rivers.js');
    const { onRoad } = await import('/src/world/city.js');
    const { waypoints } = await import('/src/world/waypoints.js');
    const { people } = await import('/src/quests/people.js');
    const { mouths } = await import('/src/world/caves.js');
    const { trees, enemies } = await import('/src/world/map.js');
    const { chests } = await import('/src/world/chests.js');
    const { discoveries } = await import('/src/world/discoveries.js');
    const { ferries } = await import('/src/world/homelands.js');
    const faults = new Set(),
      zones = {},
      r = D.peek().player.r;
    const check = (v, k) => {
      if (!v) faults.add(k);
    };
    let count = 0,
      bridges = 0,
      coastal = 0;
    for (const c of chasms) {
      const { x, y, n, north, south, bridge: b } = c;
      const at = (problem) => problem + ' ' + x + ',' + y + ' ' + c.zone;
      if (!c.coastal) zones[c.zone] = (zones[c.zone] || 0) + 1;
      else coastal++;
      for (let i = 1; i < n; i++) {
        const [u, a] = north[i],
          v = south[i][1];
        const center = (a + v) / 2;
        check(nearChasm(u, center, 2), at('gap in no-spawn mask'));
        if (!b || Math.abs(u - x) > b.wide) {
          check(inChasm(u, center, 0) !== onShelf(c, u, center), at('open floor'));
          check(!!collides(u, center, r) !== onShelf(c, u, center, r), at('blocked shelf or open pit'));
          for (const edge of [a - r * 0.6, v + r * 0.6])
            check(inChasm(u, edge, r) !== onShelf(c, u, edge, r), at('missing edge'));
        }
        for (const z of [a, center, v]) {
          check(!nearPath(u, z, 65) && !rockFace(u, z, 55), at('touching scarp'));
          if (!c.coastal) {
            check(!atSea(u, z, 10) && !inWater(u, z, 18), at('touching water'));
            check(!onRoad(u, z, 28), at('touching road'));
            check(!onPeak(u, z, 32), at('touching peak'));
          }
        }
        count++;
      }
      // Simulate a follower coming from the opposite bank. The route must commit to clearing the tip
      // rather than alternating forever between the direct bearing and the last avoidance step.
      const actor = { x: x + c.rx * 0.21, y: y - c.ry - 66, r: 16 };
      const target = { x: actor.x, y: y + c.ry + 66 };
      // Four units per step. A full detour around a great rift can exceed 4,000 units.
      let remaining = Math.max(1000, Math.ceil((2 * c.rx + 2 * c.ry + 600) / 4));
      while (remaining-- > 0 && Math.hypot(target.x - actor.x, target.y - actor.y) > 14) {
        const next = chasmRoute(actor, target),
          heading = Math.atan2(next.y - actor.y, next.x - actor.x);
        const u = actor.x + 4 * Math.cos(heading),
          v = actor.y + 4 * Math.sin(heading);
        if (!inChasm(u, actor.y, actor.r)) actor.x = u;
        if (!inChasm(actor.x, v, actor.r)) actor.y = v;
      }
      check(remaining > 0, at('stalled pursuit'));
      if (b) {
        bridges++;
        for (const lane of [x - 30, x, x + 30]) {
          const traveler = { x: lane, y: b.top - 50, r };
          check(!tryMove(traveler, lane, b.bottom + 50), at('southbound blocked'));
          check(!tryMove(traveler, lane, b.top - 50), at('northbound blocked'));
        }
        check(onRopeBridge(x, y, r) === b.material && nearChasm(x, b.top - 80), at('landing'));
        check(!!tryMove({ x, y, r }, x + b.wide + 28, y), at('walking off the side'));
        const start = { x: x + 112, y: north[n / 2 + 2][1] - 85, r };
        const end = { x: start.x, y: south[n / 2 + 2][1] + 85 };
        check(chasmRoute(start, end) !== end, at('no detour'));
      }
    }
    for (const zone of regions) check(zones[zone.id] >= 5, 'missing ' + zone.id);
    for (const [label, list] of Object.entries({ people, waypoints, mouths, chests, discoveries, ferries, trees, enemies })) {
      for (const a of list) check(!inChasm(a.x, a.y, Math.min(16, a.r || 12)), label + ' stranded ' + a.x + ',' + a.y);
    }
    D.act({ type: 'godMode' });
    for (const c of [chasms.find((c) => c.bridge), chasms.find((c) => c.pit), chasms.find((c) => c.coastal && c.bridge)]) {
      D.teleport(c.x, c.y);
      D.step(1 / 60, 2);
      D.render();
    }
    const { OVERWORLD_WIDTH, world, SKY, DEEP } = await import('/src/core/constants.js');
    const { supplies } = await import('/src/world/breakables.js');
    const { campsites } = await import('/src/world/copses.js');
    const { islands } = await import('/src/world/sky.js');
    const { terraces } = await import('/src/world/terraces.js');
    const { scarps } = await import('/src/world/scarps.js');
    const { footing } = await import('/src/world/footing.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const { survey } = await import('/src/core/scout.js');
    const { player: hero } = D.peek();
    check(OVERWORLD_WIDTH === 2 * 36951 && world.h === 2 * 24228, 'wrong extent');
    check(world.h < SKY && SKY + world.h < DEEP, 'overlapping layers');
    check(supplies.length > 600 && campsites.length > 240 && trees.length > 9000, 'sparse wilderness');
    for (const r of regions)
      check(
        campsites.some((s) => s.region === r.id),
        'no campsite in ' + r.id,
      );
    check(new Set(chests.map((c) => c.legacyId)).size === chests.length, 'chest save id collision');
    for (const c of chasms.filter((c) => c.bridge)) check(footing(c).ground === c.bridge.material, 'deck sounds ' + c.x);
    const shafts = mouths.filter((m) => m.tint);
    check(shafts.length === 3, 'missing lift');
    for (const shaft of shafts) {
      D.teleport(shaft.x, shaft.y + 22);
      D.step(1 / 60, 2);
      D.interact();
      D.step(1 / 60, 2);
      D.render();
      check(hero.y > DEEP && !collides(hero.x, hero.y, r), 'descent ' + shaft.name);
      D.interact();
      D.step(1 / 60, 2);
      D.render();
      check(hero.rising?.lift && hero.y > DEEP && !hero.rising.t, 'lift skipped the climb ' + shaft.name);
      D.keys({ w: true });
      D.step(1 / 60, 47);
      D.keys({});
      D.render();
      check(hero.rising?.t > 0.5 && hero.rising.t < 0.6, 'lift travel ' + shaft.name);
      D.keys({ w: true });
      D.step(1 / 60, 47);
      D.keys({});
      check(!hero.rising && Math.abs(hero.y - shaft.y - 60) < 2 && !collides(hero.x, hero.y, r), 'ascent ' + shaft.name);
    }
    // Both map and fog must project the far side of Vesperra beyond tile column 255.
    const eastern = chasms.filter((c) => c.coastal && c.bridge).sort((a, b) => b.x - a.x)[0];
    D.teleport(eastern.x, eastern.y);
    D.step(1 / 60, 2);
    survey.debug = false;
    mapFrame();
    mapFrame();
    const fogId = Object.keys(localStorage).find((k) => k.startsWith('rift.survey.3.') && k.endsWith('.tide'));
    const fogCells = JSON.parse(localStorage.getItem(fogId) || '[]');
    check(fogCells.includes(Math.floor(hero.x / 370) + Math.floor(hero.y / 370) * 512), 'east coast not charted');
    const size = {
      area: OVERWORLD_WIDTH * world.h,
      trees: trees.length,
      supplies: supplies.length,
      camps: campsites.length,
      islands: islands.length,
      terraces: terraces.length,
      cliffs: scarps.length,
      lifts: shafts.length,
    };
    return { size, zones, coastal, bridges, count, faults: Array.from(faults) };
  });
  console.log(result);
  assert.deepEqual(errors, []);
  assert.deepEqual(result.faults, []);
  assert.ok(result.coastal >= 12 && result.bridges >= 20 && result.count > 2000);
} finally {
  await browser.close();
}
