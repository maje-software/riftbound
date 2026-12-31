// Seeded camp distribution, live AoE and group aggro, shared caches, distant sleep and respawns.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1344, height: 800 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const { onIsle } = await import('/src/world/relief.js');
    const { outposts } = await import('/src/world/outposts.js');
    const { enemies } = await import('/src/world/map.js');
    const { chests, chestOpened, chestGuardCount } = await import('/src/world/chests.js');
    const { asPlayer, slots, player, state } = await import('/src/core/state.js');
    const { strike } = await import('/src/player/strike.js');
    const { lootHint } = await import('/src/items/field.js');
    const { onRoad } = await import('/src/world/city.js');
    const { collides } = await import('/src/world/collision.js');
    const d = window.__riftboundDebug,
      step = () => d.step(1 / 60);
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const forts = outposts.filter((s) => s.fort),
      caches = outposts.filter((s) => s.chest);
    check(outposts.length > 310 && new Set(outposts.map((s) => s.region)).size === 15, 'missing biome');
    check(new Set(chests.map((c) => c.legacyId)).size === chests.length, 'duplicate saved chest IDs');
    for (const group of [outposts, forts]) {
      const ratio = group.filter((s) => s.chest).length / group.length;
      check(ratio > 0.18 && ratio < 0.32, 'unexpected chest density ' + ratio);
    }
    for (const s of outposts) {
      check(!onIsle(s.x, s.y)?.skerry, 'outpost requires flight ' + s.id);
      check((s.west || !onRoad(s.x, s.y, 120)) && !collides(s.x, s.y, 26), 'bad yard ' + s.id);
      for (let i = 0; i < s.count; i++) {
        const a = s.theta + (2 * Math.PI * i) / s.count,
          r = i % 2 ? 73 : 52;
        check(!collides(s.x + Math.round(r * Math.cos(a)), s.y + Math.round(r * Math.sin(a)), 21), 'guard in solid ' + s.id);
      }
    }
    const fort = forts.find((s) => s.chest && s.tier === 0);
    const c = fort.chest;
    const guards = (s) => enemies.filter((e) => e.outpost === s.id);
    const move = (s, dy = 0) => {
      d.teleport(s.x, s.y + dy);
      step();
    };
    check(chestGuardCount(c) === fort.count, 'sealed before approach');
    move(fort);
    const pack = guards(fort);
    check(pack.length === fort.count, 'guards not present');
    d.interact();
    step();
    check(!chestOpened(c), 'opened while guarded');
    d.aim(fort.x + 100, fort.y);
    d.cast(0);
    step();
    const hit = pack.filter((e) => e.hp < e.max).length;
    check(hit >= 3, 'Cleave hit only ' + hit);
    d.render();
    const helper = d.addPlayer('Bea');
    d.use(helper);
    move(fort, 30);
    d.use(null);
    for (const e of pack) if (e.hp > 0) strike(e, 5000, 0);
    step();
    // Nearby drops take priority over a chest on the same tile.
    if (lootHint()) {
      d.interact();
      step();
      check(!lootHint() && !chestOpened(c), 'failed to collect drops separately');
    }
    d.interact();
    step();
    check(chestOpened(c) && !chestGuardCount(c), 'locked after clearing');
    asPlayer(slots[1], () => check(chestOpened(c), 'partner should see an open chest'));
    const count = slots[1].progress.chests;
    d.use(helper);
    d.interact();
    step();
    d.use(null);
    check(slots[1].progress.chests === count, 'partner reclaimed an empty chest');
    const west = forts.find((s) => s.west && s.chest);
    move(west, 340);
    check(guards(fort).length === fort.count && guards(west).length === west.count, 'split party streaming');
    d.render();
    const b = guards(west);
    strike(b[0], 1, 0);
    step();
    check(
      b.every((e) => e.ai.state === 'combat'),
      'pull did not enlist defenders',
    );
    d.use(helper);
    // Nobody is near the cleared fort. Leaving the ordinary streaming radius
    // should retire the dead guards even within the live squad's 300-unit buffer.
    const left = pack[0].respawn;
    move(fort, 2200);
    check(guards(fort).length === 0, 'cleared fort retained a squad in the outer buffer');
    state.time += 2;
    move(fort);
    check(guards(fort).length === fort.count && pack[0].respawn <= left - 2 && pack[0].respawn > 0, 'cooldown lost on return');
    move(west, 320);
    d.use(null);
    check(guards(fort).length === 0, 'distant guards retained');
    move(fort);
    check(
      guards(fort).length === fort.count && guards(fort).every((e) => !e.hp),
      'fast return reset kills',
    );
    move(west, 320);
    state.time += 105;
    move(fort);
    check(
      guards(fort).length === fort.count && guards(fort).every((e) => e.hp > 0) && chestOpened(c),
      'respawn or shared lock lost',
    );
    move(fort, 2200);
    check(guards(fort).length === fort.count, 'living guards reset at the edge');
    check(enemies.filter((e) => e.outpost).length < 160, 'active packs growing');
    return {
      sites: outposts.length,
      caches: caches.length,
      forts: forts.length,
      fortCaches: forts.filter((s) => s.chest).length,
      hit,
    };
  });
  assert.deepEqual(errors, []);
  console.log('Enemy camps passed', result);
} finally {
  await browser.close();
}
