// Hostile combat in a real solo simulation. Pitched arrows, solid cover, pursuit and two floors sharing one X/Y.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((x) => x.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto(base + '?manual=1&seed=9000');
  await page.waitForSelector('[data-class=warrior]');
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  await page.evaluate(async () => {
    const { player, state, enemyShots } = await import('/src/core/state.js');
    const { enemyShot, tickEnemyShots, groundWave } = await import('/src/combat/hazards.js');
    const { shape, clearShapes, tickShapes } = await import('/src/combat/shapes.js');
    const { setSupport, terrainState } = await import('/src/world/elevation.js');
    const { updateMob } = await import('/src/enemies/mobs.js');
    const { groundPoint, heightOf } = await import('/src/combat/altitude.js');
    const D = window.__riftboundDebug;
    D.step(1 / 60, 2);
    const assert = (ok, what) => {
      if (!ok) throw Error(what + ' at ' + JSON.stringify([player.x, player.y, player.z, player.surfaceId]));
    };
    const stand = (x, y, id = '') => {
      enemyShots.length = 0;
      clearShapes();
      Object.assign(player, { x, y, hp: player.max, inv: 0 });
      setSupport(player, id);
    };
    const { push } = await import('/src/player/strike.js');
    const { terrainZ } = await import('/src/world/elevation.js');
    const cub = { kind: 'matriarchCub', hp: 100, r: 14, x: player.x, y: player.y };
    push(cub, player.x - 30, player.y, 4);
    assert(cub.x > player.x, 'knockback failed');
    // An encounter takes control back from knockback on its own walking tick.
    cub.x += 75;
    cub.y += 15;
    assert(heightOf(cub) === terrainZ(cub.x, cub.y), 'post-knockback support is stale');
    const dt = 1 / 60;
    function shoot(x, y, id = '', dir = 0) {
      const caster = setSupport({ x, y }, id);
      const p = enemyShot({ x, y, vx: 300 * Math.cos(dir), vy: 300 * Math.sin(dir), life: 2, r: 6, damage: 16 }, caster, player);
      enemyShots.push(p);
      assert(Math.abs(Math.hypot(p.vx, p.vy, p.vz) - 300) < 0.001, 'shot speed changed');
      return p;
    }
    const advance = (n) => {
      for (let i = 0; i < n; i++) tickEnemyShots(dt);
    };
    stand(35160, 19700, 'strand');
    shoot(35060, 19700, 'bridge');
    advance(30);
    assert(player.hp === player.max, 'bridge shot struck the underpass');
    stand(35160, 19700, 'bridge');
    shoot(35060, 19700, 'strand');
    advance(30);
    assert(player.hp === player.max, 'lower arrow crossed to bridge');
    stand(35365, 19700, 'strand');
    shoot(35160, 19700, 'strand');
    advance(30);
    assert(!enemyShots.length && player.hp === player.max, 'lower shot ignored pier');
    stand(35365, 19700, 'bridge');
    shoot(35160, 19700, 'bridge');
    advance(45);
    assert(player.hp < player.max, 'upper shot hit pier below');
    stand(34380, 19700);
    const p = shoot(34130, 19700);
    advance(25);
    assert(p.vz > 0 && p.z > 25 && p.z < player.z, 'bolt did not climb');
    advance(35);
    assert(player.hp < player.max, 'climbing arrow missed');
    stand(34130, 19700);
    const q = shoot(34380, 19700, '', Math.PI);
    advance(60);
    assert(q.vz < 0 && player.hp < player.max, 'descending arrow missed');
    stand(35000, 19700, 'strand');
    const upper = groundPoint(player.x, player.y, { surfaceId: 'bridge' });
    assert(!groundWave(upper, player), 'a ground wave crossed two floors at identical X/Y');
    assert(groundWave(groundPoint(35640, 20400), groundPoint(35640, 19700)), 'waves cannot climb stairs');
    shape({ ...upper, kind: 'circle', r: 220, delay: 0.2, damage: 12 });
    tickShapes(0.21);
    assert(player.hp === player.max, 'warning hit another floor');
    setSupport(player, 'bridge');
    tickShapes(dt);
    assert(player.hp < player.max, 'blocked target consumed hit memory');
    stand(35160, 19700, 'bridge');
    const e = setSupport(
      {
        x: 35160,
        y: 19700,
        r: 14,
        hp: 50,
        max: 50,
        hit: 0,
        damage: 10,
        fieldLevel: 1,
        speed: 220,
        ai: { state: 'combat', combatSpeed: 1, leashDistance: 4000, returnX: 35160, returnY: 19700 },
      },
      'strand',
    );
    let climbed = false;
    for (let i = 0; i < 1850 && player.hp === player.max; i++) {
      state.time += dt;
      updateMob(e, dt);
      if (e.surfaceId === 'stairs' || e.surfaceId === 'hill' || e.surfaceId === 'ramp') climbed = true;
      assert(terrainState(e).valid && (player.hp === player.max || e.surfaceId === 'bridge'), 'illegal chase across floors');
    }
    assert(climbed && player.hp < player.max, 'pursuer failed to use a legal entrance ' + JSON.stringify(e));
    stand(35160, 19700, 'strand');
    const archer = setSupport({ ...e, range: 350, shotCd: 0, x: 35160, y: 19700 }, 'bridge');
    updateMob(archer, dt);
    assert(!enemyShots.length && archer.shotCd === 0, 'archer wasted shot into the bridge');
  });
  assert.deepEqual(errors, []);
  console.log('Hostile shots, cover, telegraphs and pursuit across overlapping floors passed.');
} finally {
  await browser.close();
}
