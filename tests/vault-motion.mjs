// Exercise all nine vault bosses and both diver variants against their actual encounter clocks.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const results = await page.evaluate(async () => {
    const { rooms } = await import('/src/world/annexes.js');
    const { warrenFight } = await import('/src/encounters/warren.js');
    const { belfryFight } = await import('/src/encounters/belfry.js');
    const { worksFight } = await import('/src/encounters/works.js');
    const { drawLanternling, drawBellGuard, clockmaker } = await import('/src/render/vaultKeepers.js');
    const { vaultPose } = await import('/src/render/vaultMotion.js');
    const { state } = await import('/src/core/state.js');
    const { beginGround, finishGround } = await import('/src/render/canvas.js');
    const D = window.__riftboundDebug;
    const c = document.createElement('canvas');
    c.width = 340;
    c.height = 330;
    const g = c.getContext('2d', { willReadFrequently: true });
    const test = (v, msg) => {
      if (!v) throw Error(msg);
    };
    const rows = [];
    const step = 1 / 60;
    D.act({ type: 'godMode' });
    D.step(step, 2);
    for (const [fight, kind, draw] of [
      [warrenFight, 'lanternling', drawLanternling],
      [belfryFight, 'bellguard', drawBellGuard],
      [worksFight, 'clockmaker', clockmaker],
    ]) {
      for (const [i, h] of rooms[fight.id].entries()) {
        D.teleport(h.x - 135, h.y);
        if (fight === worksFight) fight.state.mode = i ? 'second' : 'first';
        else Object.assign(fight.state, { mode: 'ready', stage: i });
        D.step(step, 3);
        const group = D.peek().enemies.filter((e) => e.kind === kind);
        test(group.length, h.name + ' failed to spawn');
        D.render();
        for (const e of group) {
          if (kind === 'bellguard' && e.role === 0 && e.seed > 1) continue;
          const label = e.name || h.name + ' #' + (e.seed || 0);
          const frames = new Set(),
            peaks = new Set();
          const start = state.time;
          let moved = false,
            loaded = false,
            rested = false,
            hit = false;
          // Run all three patterns. Below half health includes Orren's last central hit and the channeled beam.
          e.hp = e.max * 0.4;
          beginGround(g, 0);
          try {
            for (let k = 1; k <= 740; k++) {
              state.time = start + k * step;
              if (k === 22) e.hit = 0.14;
              fight.updateMob(e, step);
              const pose = vaultPose(e, state.time);
              test(Object.values(pose).every(Number.isFinite), label + ' invalid joint position');
              const n = e.casts ?? e.cast;
              if (pose.strike > 0.96) peaks.add(n);
              moved ||= pose.run > 0.32;
              hit ||= pose.hurt > 0.75;
              loaded ||= pose.load > 0.9;
              rested ||= n > 0 && pose.rebound > 0.85;
              if (k % 13 !== 0) continue;
              const before = JSON.stringify(e);
              g.clearRect(0, 0, c.width, c.height);
              g.save();
              g.translate(170 - e.x, 236 - e.y);
              draw(e);
              g.restore();
              test(g.getTransform().isIdentity && g.globalAlpha === 1, label + ' leaked canvas state');
              test(before === JSON.stringify(e), label + ' mutated simulation');
              let coverage = 0,
                hash = 0;
              const rgba = g.getImageData(0, 0, c.width, c.height).data;
              for (let q = 0; q < rgba.length; q += 28) {
                if (rgba[q + 3] > 96) coverage++;
                hash = (Math.imul(hash, 31) + rgba[q]) | 0;
              }
              test(coverage > 200, label + ' unexpectedly blank');
              frames.add(hash);
            }
          } finally {
            finishGround();
            state.time = start;
          }
          test(hit && loaded && rested, label + ' missing flinch, windup or recovery');
          test(frames.size > 45, label + ' repeated frames');
          test(
            [1, 2, 3].every((n) => peaks.has(n)),
            label + ' missing contacts ' + JSON.stringify([...peaks]),
          );
          rows.push({ label, moved, frames: frames.size });
        }
        fight.reset();
      }
    }
    // A lone twin has an additional hit. The extra cone fires backwards and the extra circle lands first.
    const { pruneEnt } = await import('/src/net/replication.js');
    for (const twin of [0, 1]) {
      const e = pruneEnt({
        kind: 'lanternling',
        role: 1,
        x: 0,
        y: 0,
        hp: 40,
        max: 50,
        casts: 1,
        twin,
        wind: 1,
        beats: { lock: 1, hits: twin ? [1, 1.25] : [1, 1.3] },
      });
      vaultPose(e, 0);
      e.wind = 0;
      vaultPose(e, 0.5);
      const first = vaultPose(e, 1),
        second = vaultPose(e, twin ? 1.25 : 1.3);
      test(first.strike > 0.99 && first.accent > 0 && second.strike > 0.99 && second.accent < 0, 'missing twin counterstroke');
    }
    return rows;
  });
  assert.deepEqual(errors, []);
  assert.equal(results.length, 11);
  assert.ok(results.filter((r) => r.moved).length >= 7);
  console.log(
    'Vault motion:',
    results.length,
    'rigs,',
    results.reduce((sum, r) => sum + r.frames, 0),
    'distinct cast frames',
  );
} finally {
  await browser.close();
}
