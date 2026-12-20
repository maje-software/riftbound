// The three stacked realms share projected coordinates but never symbols, targets or fog.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const url = process.argv.find((arg) => arg.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 860 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(85000);
  await page.goto(url + '?manual&seed=12345');
  await page.waitForSelector('[data-class=ranger]', { visible: true });
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  await page.evaluate(async () => {
    const D = __riftboundDebug;
    D.step(1 / 60, 3);
    const { paintMap, pin, onMap, onAtlas } = await import('/src/render/minimap.js');
    const { atlasData } = await import('/src/render/survey.js');
    const { stillCanvas } = await import('/src/render/canvas.js');
    const { survey, chartKey } = await import('/src/core/scout.js');
    const { fights } = await import('/src/encounters/fights.js');
    const { story } = await import('/src/quests/journey.js');
    const { passes } = await import('/src/world/gloam.js');
    const { dens } = await import('/src/world/aerie.js');
    const { SANCTUM } = await import('/src/world/sky.js');
    const { outposts } = await import('/src/world/outposts.js');
    const { dock } = await import('/src/world/tide.js');
    const { slots, halls } = D.peek();
    const check = (ok, msg) => {
      if (!ok) throw Error(chartKey() + ' / ' + msg);
    };
    const id = D.addPlayer('Traveller');
    const ally = slots.find((s) => s.id === id);
    const ctx = stillCanvas(750, 430).getContext('2d');
    const seen = [];
    const fill = ctx.fill.bind(ctx);
    ctx.fill = (...args) => {
      if (ctx.fillStyle.startsWith('#ab2c')) seen.push(ctx.fillStyle);
      fill(...args);
    };
    function chart(x, y, small = false, scale = 0.1) {
      seen.length = 0;
      return paintMap(ctx, 750, 430, { x, y, scale }, { small, names: !small });
    }
    // Stack three encounter markers at the very same pixel over a known crossing.
    const { x, y } = passes[0];
    const levels = [0, D.SKY, D.DEEP];
    const fixture = { marks: () => levels.map((dy, i) => [x, y + dy, '#ab2c0' + i, 6]) };
    fights().push(fixture);
    const camp = { x: x + 230, y, fort: false };
    const fort = { x: dock.x, y: dock.y, fort: true };
    outposts.push(camp, fort);
    pin.at = { x, y };
    Object.assign(ally.avatar, { x, y });
    survey.debug = true;
    for (const [i, offset] of levels.entries()) {
      D.teleport(x, y + offset);
      for (const small of [false, true]) {
        const items = chart(x, y, small);
        check(seen.length === 1 && seen[0] === '#ab2c0' + i, 'overlapping encounter dots ' + seen);
        check(items.some((s) => s.name.includes('Gloamspine')) === !offset, 'pass marker on the wrong sheet');
        check(items.some((s) => s.name === ally.name) === !offset, 'party member in wrong realm');
        check(onMap() === !offset && onAtlas(pin.at) === !offset, 'pin belongs to another layer');
        if (!small) check(items.some((s) => s.camp === camp) === !offset, 'camp visibility');
        const close = chart(SANCTUM.x, SANCTUM.y - D.SKY, small);
        check(close.some((s) => s.waypoint === 'sky') === (offset === D.SKY), 'Sanctum waypoint visibility');
        check(close.some((s) => s.name === 'Sky Relay') === (offset === D.SKY), 'Sky Relay visibility');
        const lift = halls.find((h) => h.kind === 'entrance');
        const cave = chart(lift.x, lift.y - D.DEEP, small);
        check(cave.some((s) => s.name.includes('Lift to surface')) === (offset === D.DEEP), 'lift marker visibility');
      }
    }
    D.teleport(dens[0].x, dens[0].y);
    check(!onAtlas(dens[1]) && onAtlas(dens[0]), 'different bell caves share a chart');
    D.teleport(x, y);
    survey.debug = false;
    const before = atlasData().ground;
    // Scouting another coast cannot reveal its camps, even when they would otherwise be visible.
    const remote = () => paintMap(ctx, 750, 430, { ...dock, scale: 0.1 }, { names: true, surface: 'tide' });
    check(!remote().some((s) => s.camp === fort), 'fort spoiler in fog');
    D.teleport(fort.x, fort.y);
    check(
      remote().some((s) => s.camp === fort),
      'discovered fort not marked',
    );
    check(JSON.stringify(atlasData().ground) === JSON.stringify(before), 'changed the other chart');
    outposts.splice(outposts.indexOf(camp), 2);
    fights().splice(fights().indexOf(fixture), 1);
    pin.at = null;
    D.teleport(x, y);
    Object.assign(story().on, { foundry: { step: 0 }, quarry: { step: 0 }, updraft: { step: 0 } });
    slots[0].progress.waypoints.push('sky');
  });
  await page.keyboard.press('m');
  await page.waitForSelector('#atlas .chartShores', { visible: true });
  // Simulate an online transfer while the atlas stays open. Buttons and hints must switch too.
  for (const [layer, title, tasks] of [
    ['sky', 'Skyreach', ['updraft']],
    ['deep', 'Underroads', ['quarry']],
    ['ground', 'World Atlas', ['foundry', 'quarry']],
  ]) {
    await page.evaluate(async (layer) => {
      const D = __riftboundDebug;
      const { halls } = await import('/src/world/caves.js');
      const { SANCTUM } = await import('/src/world/sky.js');
      const pos = layer === 'sky' ? SANCTUM : layer === 'deep' ? halls[0] : D.peek().merchant;
      D.teleport(pos.x, pos.y);
      const { mapFrame } = await import('/src/ui/mapFrame.js');
      mapFrame();
    }, layer);
    await page.waitForFunction((name) => document.querySelector('#frontTitle').textContent === name, {}, title);
    const panel = await page.evaluate(() => ({
      quests: [...document.querySelectorAll('.atlasLog [data-locate]')].map((b) => b.dataset.locate),
      waystone: document.querySelector('.atlasTrails select').textContent.includes('The Skyreach Sanctum'),
      shores: !!document.querySelector('.chartShores'),
    }));
    assert.deepEqual(
      panel.quests.filter((id) => ['foundry', 'quarry', 'updraft'].includes(id)),
      tasks,
    );
    assert.equal(panel.shores, layer === 'ground');
    if (layer !== 'sky') assert.equal(panel.waystone, false);
  }
  assert.deepEqual(errors, []);
  console.log(
    'Atlas and minimap layer isolation, local waypoints, cave rooms, campsite fog and live map changes passed.',
  );
} finally {
  await browser.close();
}
