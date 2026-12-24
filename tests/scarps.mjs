// Probe the authored cliff faces and climbable cuts through the same projected input and physics as the player.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=4882');
  await page.waitForSelector('[data-class=mage]');
  await page.click('[data-class=mage]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      { player } = D.peek();
    const { scarps, lip } = await import('/src/world/scarps.js');
    const { terrainZ, MAX_STEP } = await import('/src/world/elevation.js');
    const { collides, tryMove, clearFooting } = await import('/src/world/collision.js');
    const { pickGround, project } = await import('/src/core/projection.js');
    const { canReach, heightOf } = await import('/src/combat/altitude.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { abilityMove, updateLocalPlayer } = await import('/src/player/movement.js');
    const { tideFight } = await import('/src/encounters/tide.js');
    const { advanceProjectile } = await import('/src/player/spells.js');
    const { shoot } = await import('/src/player/strike.js');
    const { projectiles, state } = await import('/src/core/state.js');

    const faults = [],
      results = [];
    D.act({ type: 'godMode' });
    D.step(1 / 60, 4);
    const body = (x, y) => ({ x, y, z: terrainZ(x, y), r: player.r });
    let samples = 0,
      maxAimError = 0;
    for (const s of scarps) {
      const problems = new Set(),
        check = (ok, msg) => {
          if (!ok) problems.add(msg);
        };
      const aimAt = (target) => {
        const projected = project(target.x, target.y, target.z);
        const picked = pickGround(projected.x, projected.y, player);
        const error = Math.hypot(target.x - picked.x, target.y - picked.y);
        maxAimError = Math.max(maxAimError, error);
        samples++;
        check(error < 0.1, 'aim error ' + error.toFixed(2) + ' at ' + Math.round(target.x) + ',' + Math.round(target.y));
      };
      const road = lip(s, s.x),
        top = body(s.x, road - 270),
        foot = body(s.x, road + 270);
      for (const [start, end] of [
        [top, foot],
        [foot, top],
      ]) {
        const walker = { ...start };
        const blocked = tryMove(walker, end.x, end.y);
        check(!blocked && Math.abs(walker.z - end.z) < 0.001, 'central path ' + (blocked || 'height mismatch'));
      }
      D.teleport(foot.x, foot.y);
      const relief = [Math.round(top.z - foot.z)];
      check(top.z > foot.z, 'saddle did not climb');
      for (const direction of [-1, 1]) {
        const x = s.x + direction * s.pass * 0.5,
          y = lip(s, x);
        check(!tryMove(body(x, y + 205), x, y - 205), 'narrow pass on ' + direction);
      }
      check(canReach(body(s.x, road + 38), body(s.x, road - 38), 'shot'), 'blocked short shot in the pass');
      let last = foot.z;
      for (let d = 270; d >= -270; d -= 9) {
        const point = body(s.x, road + d);
        check(!collides(point.x, point.y, point.r), 'obstacle on ramp');
        check(Math.abs(point.z - last) <= MAX_STEP, 'step on ramp');
        aimAt(point);
        last = point.z;
      }
      for (const side of [-1, 1]) {
        const x = s.x + side * 0.62 * s.span,
          y = lip(s, x),
          high = body(x, y - 35),
          low = body(x, y + 35);
        relief.push(Math.round(high.z - low.z));
        for (const delta of [-8, 0, 8]) aimAt(body(x, y + delta));
        check(high.z - low.z >= 45, 'low cliff on ' + side);
        check(collides(x, y, player.r), 'lip not solid on ' + side);
        // An existing save can put the player in a newly added wall.
        const restored = body(x, y);
        clearFooting(restored);
        check(
          !collides(restored.x, restored.y, restored.r) && restored.z === terrainZ(restored.x, restored.y),
          'stuck after loading on ' + side,
        );
        check(!canReach(high, low, 'melee'), 'melee crossed cliff on ' + side);
        for (const [from, to] of [
          [low, high],
          [high, low],
        ]) {
          const actor = { ...from };
          check(tryMove(actor, to.x, to.y) && actor.y === from.y && actor.z === from.z, 'crossed cliff on ' + side);
          aimAt(from);
        }
        D.teleport(x, high.y);
        D.keys({ s: true });
        D.step(1 / 60, 22);
        check(player.y > y + 26 && !player.jumpT && player.z === terrainZ(player.x, player.y), 'run down on ' + side);
        D.keys({ w: true });
        D.step(1 / 60, 22);
        D.keys({});
        check(player.y > y, 'walked back up on ' + side);
        // A shot aimed far behind the lip must meet the wall before it reaches the top.
        const target = body(x, y - 220);
        check(!canReach(low, target, 'shot'), 'low-to-high line of sight on ' + side);
        D.teleport(x, low.y);
        const before = projectiles.length;
        shoot(-Math.PI / 2, 600, { r: 6, life: 1, skill: 0, damage: 1 }, { ...target, known: true });
        if (projectiles.length > before) {
          const shot = projectiles.pop();
          for (let i = 0; i < 30 && shot.life > 0; i++) advanceProjectile(shot, 1 / 60);
          check(shot.life === 0 && shot.y > high.y, 'bolt bypassed cover on ' + side);
        }
        abilityMove(0, -1);
        check(player.y > y, 'blink crossed the wall on ' + side);
      }
      D.teleport(s.x, road + 32);
      D.keys({ w: true });
      D.step(1 / 60, 23);
      D.keys({});
      check(player.y < road && Math.abs(player.z - terrainZ(player.x, player.y)) < 0.01, 'walking through pass');
      // Clicking below a flank should take the direct drop.
      const x = s.x + (s.coastal ? 0.62 : -0.43) * s.span,
        y = lip(s, x);
      D.teleport(x, y - 104);
      D.moveTo(x, y + 104);
      D.step(1 / 60, 1);
      for (let i = 0; state.moveTarget && i < 540; i++) {
        updateLocalPlayer(1 / 60);
        check(Math.abs(player.x - x) < 1, 'detour on descent');
      }
      check(!state.moveTarget && Math.hypot(player.x - x, player.y - y - 104) < 7, 'click stalled on flank');
      if (s.coastal) {
        const guard = { x, y: y - 104, hx: x, hy: y - 104, r: 19, index: -1, role: 0, clock: 30, wind: 0, hit: 0, slow: 0 };
        for (let i = 0; i < 480; i++) tideFight.updateMob(guard, 1 / 60);
        check(Math.hypot(guard.x - player.x, guard.y - player.y) <= 78, 'Vesperra guard stalled on corner');
      }
      // The return trip still needs a detour around the wall.
      D.moveTo(x, y - 104);
      D.step(1 / 60, 1);
      for (let i = 0; state.moveTarget && i < 540; i++) updateLocalPlayer(1 / 60);
      check(!state.moveTarget && Math.hypot(player.x - x, player.y - y + 104) < 7, 'uphill detour stalled');
      followPlayer();
      D.render();
      if (problems.size) faults.push([s.name, ...problems]);
      results.push([s.name, ...relief]);
    }
    // The hero can now clear a wall that stopped a walker above. Check the
    // projected position at every point in both arcs, including the descent.
    const canvas = await import('/src/render/canvas.js');
    const snow = scarps.find((s) => s.name === 'Rimewatch Pass');
    const sx = snow.x + snow.span * 0.62,
      rim = lip(snow, sx);
    for (const dir of [-1, 1]) {
      D.teleport(sx, rim - dir * 46);
      D.keys(dir < 0 ? { w: true } : { s: true });
      D.act({ type: 'jump' });
      const start = player.z;
      let air = 0;
      for (let i = 0; i < 54; i++) {
        D.step(1 / 60, 1);
        followPlayer();
        const y = player.y - heightOf(player) - canvas.cam.y;
        if (Math.abs(y - canvas.H / 2) > 0.01) faults.push(['camera', dir, i, y]);
        if (player.jumpT) air++;
      }
      D.keys({});
      if (
        player.jumpT ||
        air < 16 ||
        dir * (player.y - rim) < 27 ||
        collides(player.x, player.y, player.r) ||
        dir * (start - player.z) < 55
      )
        faults.push(['ridge landing', dir, air, start, player.z, player.y - rim]);
    }
    // Releasing movement on the shelf should leave a legal standing position.
    D.teleport(sx, rim + 36);
    D.keys({ w: true });
    D.act({ type: 'jump' });
    D.step(1 / 60, 16);
    D.keys({});
    D.step(1 / 60, 35);
    if (player.y >= rim || collides(player.x, player.y, player.r)) faults.push(['interrupted landing', player.y - rim]);
    const { campfire } = await import('/src/world/emberwatch.js');
    D.teleport(campfire.x, campfire.y + 53);
    if (!tryMove(body(player.x, player.y), player.x, campfire.y - 53)) faults.push(['walked through a fire']);
    D.keys({ w: true });
    D.act({ type: 'jump' });
    D.step(1 / 60, 40);
    D.keys({});
    if (player.y > campfire.y - 35 || collides(player.x, player.y, player.r))
      faults.push(['campfire jump', player.y - campfire.y]);
    const { citadel: c, ramp, rampWidth } = await import('/src/world/citadel.js');
    const floor = terrainZ(c.x, c.y);
    for (let i = 0; i < 64; i++) {
      const a = (Math.PI * i) / 32;
      if (terrainZ(c.x + 562 * Math.cos(a), c.y - 185 + 395 * Math.sin(a)) !== floor) faults.push(['uneven court', i]);
    }
    const visitor = body(c.x, c.y + ramp.apron);
    if (floor - visitor.z < 110 || tryMove(visitor, c.x, c.y) || visitor.z !== floor) faults.push(['Blackwake ascent']);
    if (tryMove(visitor, c.x, c.y + ramp.apron) || tryMove(body(c.x - 470, c.y + 218), c.x + 470, c.y + 218))
      faults.push(['Blackwake approach roads']);
    for (const side of [-1, 1]) {
      for (let y = ramp.head; y < ramp.foot; y += 12) {
        const x = c.x + side * (rampWidth(y) - 44);
        if (
          collides(x, c.y + y, player.r) ||
          Math.abs(terrainZ(x, c.y + y) - terrainZ(c.x, c.y + y)) > 0.01 ||
          !collides(x + side * 67, c.y + y, player.r)
        )
          faults.push(['Blackwake ramp edge', side, y]);
      }
    }
    D.teleport(c.x, c.y + 252);
    followPlayer();
    D.render();
    return { results, faults, samples, maxAimError };
  });
  console.log(result.results.length, 'cliff passes,', result.samples, 'projected points, max error', result.maxAimError);
  assert.equal(result.results.length, 64);
  assert.deepEqual(errors, []);
  assert.deepEqual(result.faults, []);
} finally {
  await browser.close();
}
