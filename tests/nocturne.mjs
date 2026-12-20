// Live neutral-creature, clock and combat paths, using a single campaign for dusk, battle and dawn.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1152, height: 700 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { burrows } = await import('/src/world/burrows.js');
    const { cows, enemies } = await import('/src/world/map.js');
    const { setHour } = await import('/src/world/day.js');
    const { player, state, lootState } = await import('/src/core/state.js');
    const { regionAt } = await import('/src/world/regions.js');
    const { refugeAt } = await import('/src/world/refuges.js');
    const { collides } = await import('/src/world/collision.js');
    const { shapes } = await import('/src/combat/shapes.js');
    const { interact, nearbyGrazer } = await import('/src/player/interact.js');
    const { strike, foesNear } = await import('/src/player/strike.js');
    const { drawnAim } = await import('/src/render/pointer.js');
    const { hovered } = await import('/src/render/hover.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const step = (n) => D.step(1 / 60, n);
    const rabbits = () => cows.filter((c) => c.kind === 'rabbit');
    const ghosts = () => enemies.filter((e) => e.kind === 'nightHunter');
    const h = burrows.find((b) => b.size === 4 && b.id >= 2);
    check(
      h &&
        burrows.length > 20 &&
        burrows.every(
          (b) =>
            [2, 3, 4].includes(b.size) && regionAt(b.x, b.y).id === 'plains' && !refugeAt(b.x, b.y) && !collides(b.x, b.y, 10),
        ),
      'invalid burrow placement or population',
    );
    const family = () => rabbits().filter((c) => c.burrow === h.id);
    player.godMode = true;
    setHour(14);
    D.teleport(h.x, h.y + 36);
    step(140);
    D.render();
    check(
      !ghosts().length && family().length === 4 && family().every((c) => c.ai.state === 'neutral'),
      'missing or hostile family',
    );
    const c = family()[0];
    D.teleport(c.x, c.y + 8);
    Object.assign(drawnAim, { known: true, x: c.x, planeY: c.y - c.z - 4 });
    check(hovered() === c && nearbyGrazer() === c, 'rabbit has no hover or interaction');
    interact();
    check(c.interactPulse > 0, 'E did not greet a rabbit');
    strike(c, 1, 0);
    check(c.hp > 0 && c.ai.state === 'combat', 'rabbit ignored attack');
    step(80);
    check(
      c.hp === 0 && family().length === 3 && !cows.includes(c) && hovered() !== c && !foesNear(h.x, h.y, 200).includes(c),
      'hidden rabbit still targetable',
    );
    state.time += 16;
    step(90);
    check(family().length === 4, 'frightened rabbit never returned');
    const familyBefore = family();
    const dist = (c) => Math.hypot(c.x - h.x, c.y - h.y);
    const before = familyBefore.map(dist);
    setHour(19.45);
    step(6);
    check(
      familyBefore.every((r, i) => dist(r) < before[i]),
      'family did not run home at dusk',
    );
    step(70);
    check(!rabbits().length, 'rabbits still above ground after sunset');
    D.render();
    const attacks = {};
    for (const [x, y, species, pattern] of [
      [h.x, h.y + 36, 'widow', 'circle'],
      [12000, 10236, 'hart', 'line'],
      [12400, 25606, 'strix', 'cone,cone,cone'],
    ]) {
      D.teleport(x, y);
      state.time += 26;
      setHour(22);
      step(60);
      const e = ghosts()[0];
      check(e?.species === species && !refugeAt(e.x, e.y), 'expected ' + species + ' in wild, got ' + e?.species);
      check(!rabbits().length, 'rabbits emerged during night');
      D.teleport(e.x - 92, e.y + 8);
      const warnings = () => shapes.filter((s) => s.nightId === e.nightId);
      for (let i = 0; i < 120 && !warnings().length; i++) step(2);
      D.render();
      attacks[species] = warnings()
        .map((s) => s.kind)
        .join(',');
      check(attacks[species] === pattern, 'unexpected attack by ' + species + ': ' + attacks[species]);
      if (species === 'widow') {
        for (let i = 0; i < 145 && e.attack < 2; i++) step(2);
        check(
          warnings().some((s) => s.kind === 'donut'),
          'missing undertow',
        );
      } else if (species === 'hart') {
        const origin = [e.x, e.y];
        step(70);
        check(e.rush > 0 && Math.hypot(origin[0] - e.x, origin[1] - e.y) > 15, 'hart failed to charge');
      } else {
        const beforeGold = lootState.coins;
        strike(e, 1e6, 0);
        check(e.hp <= 0 && e.rewarded && !warnings().length && lootState.coins > beforeGold, 'kill cleanup or reward failed');
      }
      setHour(7);
      step(2);
      check(!ghosts().length && !warnings().length, 'daylight did not clear hunters and pending damage');
      if (species === 'widow') {
        D.teleport(h.x, h.y + 36);
        step(155);
        check(family().length === 4, 'family missing after dawn');
      }
    }
    return { burrows: burrows.length, attacks };
  });
  assert.deepEqual(errors, []);
  console.log('Sunlit burrows and night hunters passed', result);
} finally {
  await browser.close();
}
