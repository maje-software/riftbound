// The campaign has a single shrine guardian alongside ordinary wolves and generated rare packs.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((x) => x.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const errors = [];
  const p = await b.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual=1&seed=12345');
  await p.waitForSelector('#trialModels', { visible: true });
  await p.click('[data-class=warrior]');
  await startCampaign(p);
  const report = await p.evaluate(async () => {
    const { enemies } = await import('/src/world/map.js');
    const { player, state } = await import('/src/core/state.js');
    const { creatureName, isStarfang } = await import('/src/render/wildlings.js');
    const { setZoom } = await import('/src/render/canvas.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const named = enemies.filter(isStarfang);
    const ordinary = enemies.filter((e) => e.kind === 'stalker');
    const alpha = enemies.filter((e) => e.kind === 'rareStalker' && !isStarfang(e));
    const e = named[0];
    if (!e) throw Error('Missing named encounter');
    const zone = (await import('/src/world/regions.js')).regionAt?.(e.x, e.y);
    const D = window.__riftboundDebug;
    setZoom(1.5);
    Object.assign(player, { x: e.x - 140, y: e.y });
    Object.assign(ordinary[0], { x: e.x - 6, y: e.y + 104 });
    e.ai.state = 'combat';
    ordinary[0].ai.state = 'combat';
    followPlayer(1);
    for (let frame = 0; frame < 8; frame++) {
      state.time += 0.045;
      D.render();
    }
    return {
      named: named.length,
      zone: zone?.name,
      unique: enemies.filter((e) => creatureName(e) === 'Starfang').length,
      alpha: alpha.length,
      ordinary: ordinary.length,
      where: [e.x, e.y],
      hp: e.hp,
    };
  });
  console.log(report);
  assert.equal(report.named, 1);
  assert.equal(report.unique, 1);
  assert(report.ordinary > 0);
  assert(report.alpha > 0);
  assert(report.hp > 0);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
