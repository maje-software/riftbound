// Host-owned environmental combat on a generated map, including the legacy scenery snapshot format.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((s) => s.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=warrior]');
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = __riftboundDebug;
    const { state, player, curSlot, enemyShots, addPlayer, asPlayer } = await import('/src/core/state.js');
    const { NET } = await import('/src/core/session.js');
    const { enemies } = await import('/src/world/map.js');
    const {
      scenery,
      smashGround,
      igniteGround,
      smashArea,
      quenchArea,
      chop,
      sceneryData,
      restoreScenery,
      tickScenery,
      interceptArrow,
    } = await import('/src/world/breakables.js');
    const { refugeAt } = await import('/src/world/refuges.js');
    const { heightOf, canReach } = await import('/src/combat/altitude.js');
    const { enemyShot, tickEnemyShots } = await import('/src/combat/hazards.js');
    const check = (ok, msg) => {
      if (!ok) throw new Error(msg);
    };
    const tick = (dt) => {
      state.time += dt;
      tickScenery();
    };
    const close = (o, p) => Math.hypot(o.x - p.x, o.y - p.y) < 180 && canReach(o, p, 'area');
    enemies.length = 0;
    D.step(1 / 60, 2);
    const kegs = scenery.filter((o) => o.powder && !o.retired && !refugeAt(o.x, o.y, 70));
    const i = kegs.findIndex((o, i) => kegs[i + 1] && close(o, kegs[i + 1]));
    check(i >= 0, 'missing paired powder depot');
    const a = kegs[i],
      b = kegs[i + 1];
    D.teleport(a.x, a.y + 30);
    const foe = { kind: 'brute', x: a.x, y: a.y + 12, hp: 500, max: 500, r: 15, ai: { state: 'idle' } };
    const bystanders = [{ boss: true }, { friend: true }, { quest: true }, { side: 'west' }, { practice: true }].map((flags) => ({
      ...foe,
      ...flags,
    }));
    enemies.push(foe, ...bystanders);
    const hp = player.hp;
    chop(a);
    tick(0.5);
    check(a.burn && !b.burn && a.hp === 1, 'no fuse window');
    const lit = sceneryData(state.time);
    restoreScenery(lit, state.time);
    check(a.litBy === curSlot.id && a.hops === 2, 'lost powder owner on snapshot');
    check(quenchArea(a, 10) === 1 && !a.burn, 'quench missed the fuse');
    tick(1.5);
    smashArea(a, 10, 1, true);
    check(!a.down && !a.burn && !b.burn, 'damp powder detonated');
    tick(1.6);
    const partner = addPlayer('Torchbearer');
    Object.assign(partner.avatar, { x: a.x, y: a.y + 22 });
    asPlayer(partner, () => smashArea(a, 10, 1, true));
    chop(a); // A second player cannot cut the fuse short or take combat credit.
    tick(1.27);
    check(a.down && b.burn && !b.down && b.hops === 1 && b.litBy === partner.id, 'missing delayed relay');
    check(partner.breakdown?.['Powder keg'] > 0 && !curSlot.breakdown?.['Powder keg'], 'wrong player credited');
    check(foe.hp < 500 && foe.stun > 0 && player.hp === hp, 'bad enemy blast or player grief');
    check(
      bystanders.every((e) => e.hp === 500 && !e.stun),
      'protected target hit',
    );
    enemies.length = 0;
    D.render();
    tick(1.27);
    check(b.down, 'relay never detonated');
    restoreScenery([]);
    const tree = scenery.find(
      (o) =>
        o.tree &&
        !o.retired &&
        o.x > 2400 &&
        o.x < 13500 &&
        o.y > 2300 &&
        o.y < 10500 &&
        !refugeAt(o.x, o.y, 90) &&
        D.collides(o.x, o.y, 13) &&
        canReach({ x: o.x - 42, y: o.y }, o, 'area'),
    );
    check(tree, 'no wilderness cover');
    const { x, y } = tree,
      z = heightOf(tree);
    check(!interceptArrow({ x: x + 30, y, z: z + 100, r: 6 }, x - 38, y, z + 100), 'overhead arrow blocked');
    const arrow = enemyShot(
      { x: x - 42, y, vx: 240, vy: 0, r: 6, life: 2, damage: 5 },
      { x: x - 42, y, kind: 'archer' },
      { x: x + 100, y },
    );
    enemyShots.push(arrow);
    tickEnemyShots(0.2);
    check(!arrow.life && tree.hp === tree.max - 1, 'ordinary field shot ignored cover');
    const old = sceneryData().map((row) => row.slice(0, 7));
    restoreScenery(old);
    check(tree.hp === tree.max - 1, 'legacy scenery row dropped');
    NET.role = 'guest';
    check(!smashGround(x, y, 20) && !igniteGround(x, y, 20), 'guest changed simulation');
    NET.role = 'solo';
    check(igniteGround(x, y, 2) && tree.burn, 'wildfire missed tree');
    tick(3.3);
    check(tree.down && scenery.filter((o) => o.burn && !o.down).length <= 1, 'wildfire spread cap');
    restoreScenery([]);
    check(smashGround(x, y, 8) > 0 && tree.down && !D.collides(x, y, 13), 'smash did not open path');
    const safe = scenery.find((o) => !o.retired && o.hp && refugeAt(o.x, o.y));
    check(
      safe && !igniteGround(safe.x, safe.y, 20) && !smashGround(safe.x, safe.y, 20) && safe.hp === safe.max,
      'refuge damaged',
    );
    return kegs.length;
  });
  assert.deepEqual(errors, []);
  console.log('Ruin passed with', result, 'wilderness kegs, relays, damp powder, cover and refuge protection.');
} finally {
  await browser.close();
}
