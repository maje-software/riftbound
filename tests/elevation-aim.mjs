// Compare pointer, right-click and spell coordinates on both bridge levels, slopes and the mainland hills.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((x) => x.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=7676');
  await page.waitForSelector('[data-class=mage]');
  await page.click('[data-class=mage]');
  await startCampaign(page);
  await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { cam, canvas, setZoom } = await import('/src/render/canvas.js');
    const { setSupport, terrainZ } = await import('/src/world/elevation.js');
    const { worldToScreen } = await import('/src/core/projection.js');
    const { shotView } = await import('/src/render/bolts.js');
    const { drawCombat } = await import('/src/render/actors.js');
    const { applyActions } = await import('/src/core/actions.js');
    const { player, state, input, mouseWorld, projectiles, frostNovaFx, stormZones } = await import('/src/core/state.js');
    D.step(1 / 60, 3);
    // Caster X/Y, support, cursor world X/Y, cursor height.
    const cases = [
      [34650, 19700, 'west', 34750, 19700, 120],
      [35060, 19700, 'bridge', 35160, 19700, 120],
      [35060, 19700, 'strand', 35160, 19700, 0],
      [34260, 19700, 'ramp', 34355, 19700, 90],
      [34355, 19700, 'ramp', 34260, 19700, 60],
      [34600, 20600, 'hill', 34700, 20475, 60],
      [34700, 20475, 'hill', 34600, 20600, (120 * 300) / 850],
      [35600, 20190, 'stairs', 35650, 20190, 60],
      [player.x, player.y, '', player.x + 100, player.y, terrainZ(player.x + 100, player.y)],
    ];
    for (const [x, y, id, tx, ty, tz] of cases) {
      D.teleport(x, y);
      setSupport(player, id);
      for (const zoom of [0.8, 1.6]) {
        const check = (ok, what) => {
          if (!ok) throw Error((id || 'flat') + ' zoom ' + zoom + ' ' + what);
        };
        const near = (point, px, py) => point && Math.hypot(point.x - px, point.y - py) < 0.9;
        player.energy = 100;
        state.skillCooldowns.fill(0);
        projectiles.length = frostNovaFx.length = stormZones.length = 0;
        setZoom(zoom);
        cam.x = x - 250;
        cam.y = y - player.z - 218;
        const pos = worldToScreen(tx, ty, tz, cam, zoom);
        const pointer = { bubbles: true, clientX: pos.x, clientY: pos.y };
        canvas.dispatchEvent(new PointerEvent('pointermove', pointer));
        check(near(mouseWorld, tx, ty), 'pointer');
        canvas.dispatchEvent(new PointerEvent('pointerdown', { ...pointer, button: 2 }));
        canvas.dispatchEvent(new PointerEvent('pointerup', { ...pointer, button: 2 }));
        state.input = { keys: {}, aimX: input.aimX, aimY: input.aimY };
        for (const i of [0, 1, 2]) D.cast(i);
        applyActions();
        check(near(state.moveTarget, tx, ty), 'right click');
        const [shot] = projectiles,
          [ring] = frostNovaFx,
          [meteor] = stormZones;
        check(shot && ring && meteor, 'missing cast');
        check(near(meteor, tx, ty), 'meteor placement');
        // Rendering culls and draws in the projected plane without moving collision coordinates.
        const anchors = [];
        drawCombat((x, y) => {
          anchors.push({ x, y });
          return false;
        });
        for (const [obj, z] of [
          [shot, player.z],
          [ring, player.z],
          [meteor, tz],
        ]) {
          check(
            anchors.some((at) => near(at, obj.x, obj.y - z)),
            'projected ' + (obj.style || 'shot'),
          );
        }
        const dt = Math.hypot(meteor.x - shot.x, meteor.y - shot.y) / Math.hypot(shot.vx, shot.vy);
        const end = shotView({ ...shot, x: shot.x + dt * shot.vx, y: shot.y + dt * shot.vy, life: shot.life - dt });
        check(near(end, tx, ty - tz), 'shot missed cursor');
        check(player.x === x && player.y === y && near(meteor, tx, ty), 'render changed world position');
      }
    }
  });
  assert.deepEqual(errors, []);
  console.log('Skybreak aiming, click movement and projected spells passed on two zoom levels.');
} finally {
  await browser.close();
}
