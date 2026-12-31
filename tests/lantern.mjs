// On-hit lanterns used to abort the whole frame before the player could be drawn.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      { player, enemies } = D.peek(),
      { ctx } = D.elevationProbe;
    const { dock } = await import('/src/world/tide.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { strike } = await import('/src/player/strike.js');
    const { makeElite } = await import('/src/enemies/elites.js');
    const { drawElite } = await import('/src/render/elites.js');
    const { ROSTER } = await import('/src/enemies/roster.js');
    const { glow } = await import('/src/render/landscape.js');
    D.teleport(dock.x, dock.y);
    D.step(1 / 60, 4);
    const wake = enemies.find((e) => e.coaster && e.type === 'wakeflame');
    if (!wake) throw Error('Missing Vesperra wake flame');
    D.teleport(wake.x - 128, wake.y);
    followPlayer();
    const foes = [wake, makeElite('falsefire', wake.x - 258, wake.y), makeElite('captainRoan', wake.x, wake.y - 144)];
    enemies.push(...foes.slice(1));
    const move = ctx.translate;
    let visible = false,
      frames = 0;
    ctx.translate = function (x, y) {
      if (x === player.x && y === player.y && this.globalAlpha === 1) visible = true;
      move.call(this, x, y);
    };
    function frame() {
      visible = false;
      D.render();
      if (!visible || ctx.globalAlpha !== 1) throw Error('Missing hero or leaked opacity on frame ' + frames);
      frames++;
    }
    try {
      frame();
      for (const target of foes) {
        for (let i = 0; i < 3; i++) {
          const hp = target.hp;
          strike(target, 1, 0);
          if (!(target.hit > 0 && target.hp < hp)) throw Error('Expected a live hit flash for ' + target.type);
          frame();
          D.step(1 / 60, 11);
          frame();
        }
      }
    } finally {
      ctx.translate = move;
    }
    // Force every elite's hit palette even if its encounter isn't active here.
    ctx.save();
    try {
      for (const [type, d] of Object.entries(ROSTER)) drawElite(makeElite(type, -500, -500, { hit: 0.1, act: d.moves[0] }));
      for (const c of ['#fff', '#fff8', '#ffffffff', 'rgba(255, 247, 192, .5)']) glow(-500, -500, 64, c);
    } finally {
      ctx.restore();
    }
    // A landmark must reach the final canvas at one height, with no shear or stretching.
    // Rendering a sliced terrain sheet to the display instead would miss these text draws.
    const { villages } = await import('/src/world/coast.js');
    const { terrainZ } = await import('/src/world/elevation.js');
    const labels = new Set(),
      drawText = ctx.fillText;
    for (const v of villages) {
      D.teleport(v.x, v.y);
      followPlayer();
      const { a, d } = ctx.getTransform();
      ctx.fillText = function (text, ...args) {
        if (text === v.name.toUpperCase()) {
          const t = this.getTransform();
          if (Math.abs(t.a - a) + Math.abs(t.d - d) + Math.abs(t.b) + Math.abs(t.c) > 0.001)
            throw Error('Warped town label at ' + v.name);
          // Bellhaven uses coordinates local to the quay. The five hill villages use world
          // coordinates high enough to clear the house. Check the actual painted point on both axes.
          const projected = t.transformPoint({ x: args[0], y: args[1] });
          const ground = v.y - terrainZ(v.x, v.y);
          const labelY = v.house
            ? Math.min(ground - 396, v.house.y - terrainZ(v.house.x, v.house.y) - 320)
            : ground - 306;
          const { cam } = D.elevationProbe;
          if (Math.abs(projected.x / a - (v.x - cam.x)) > 0.01 || Math.abs(projected.y / d - (labelY - cam.y)) > 0.01)
            throw Error('Unanchored town at ' + v.name);
          labels.add(text);
        }
        drawText.call(this, text, ...args);
      };
      try {
        D.render();
      } finally {
        ctx.fillText = drawText;
      }
    }
    if (labels.size !== villages.length) throw Error('Missing upright villages ' + labels.size);
    return { frames, elites: Object.keys(ROSTER).length, towns: labels.size };
  });
  assert.deepEqual(errors, []);
  assert.equal(result.frames, 19);
  console.log('Vesperra repeated hits and hero visibility passed.', result);
} finally {
  await browser.close();
}
