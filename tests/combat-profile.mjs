// Opt-in combat lab. Fixed startup, camera and input sequence. Sample real ticks and frames without guessing retail FPS.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import puppeteer, { openGame, pickOrigin, startCampaign } from './browser.mjs';

const samples = Number(process.env.COMBAT_FRAMES || 100);
const out = process.env.SHOTS;
const movie = process.env.COMBAT_MOVIE === '1';
const pacing = process.argv.includes('--pacing');
const sustain = process.argv.includes('--sustain');
const barrage = sustain || process.argv.includes('--barrage');
const cadence = process.argv.includes('--cadence');
const quick = process.argv.includes('--volley');
const scenes = ['explore', 'pack', 'crowd', 'assault', 'siege', 'seraph', 'annihilation', 'critical', 'overlap'];
const frames = ['arrows500', 'arrows1000', 'arrows2000', 'arrows4000', 'enemy1000', 'mixed500'];
assert.ok(
  [sustain, process.argv.includes('--barrage'), cadence, pacing, quick].filter(Boolean).length <= 1,
  'Select one combat profile mode',
);
const results = {};
if (out) fs.mkdirSync(out, { recursive: true });
const errors = [];
const browser = await puppeteer.launch({ headless: true, fullGround: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await openGame(browser, { query: '?manual&seed=12345', errors });
  await page.waitForSelector('[data-class=ranger]');
  await pickOrigin(page, 'ranger', 'human');
  await startCampaign(page);
  const cdp = await page.createCDPSession();
  await cdp.send('Performance.enable', { timeDomain: 'threadTicks' });
  const metrics = async () =>
    Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const gc = [];
  cdp.on('Tracing.dataCollected', ({ value }) => {
    for (const event of value) {
      if (event.ph === 'X' && (event.name === 'MinorGC' || event.name === 'MajorGC')) {
        gc.push({ type: event.name, ms: event.dur / 1000 });
      }
    }
  });
  await page.evaluate(async () => {
    const debug = __riftboundDebug;
    const { enemies } = debug.peek();
    const { player: p, state, localSlot, enemyShots, projectiles, particles } = await import('/src/core/state.js');
    const { shapeLife, shapes } = await import('/src/combat/shapes.js');
    const { spawnHazard } = await import('/src/combat/hazards.js');
    const { setupSeed } = await import('/src/core/seed.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { canvas, setZoom, applyResolution } = await import('/src/render/canvas.js');
    const { debugHelix } = await import('/src/encounters/helix.js');
    const { helix } = await import('/src/world/helix.js');
    const { guideAction } = await import('/src/player/firstFlight.js');
    const { setHudNextAt, renderHud, updateSkillHud, toastFrame } = await import('/src/ui/hud.js');
    const ctx = canvas.getContext('2d');
    const advance = (n) => debug.step(1 / 60, n);
    const draw = () => {
      debug.render();
      ctx.getImageData(640, 360, 1, 1);
    };
    const boss = () => enemies.find((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0);
    const classes = ['ranger', 'warrior', 'shadowstalker', 'mage', 'necromancer', 'hemomancer'];
    p.godMode = true;
    localSlot.progress.skyborne = true;
    guideAction({ op: 'hide' });
    applyResolution('high');
    advance(20);
    const volley = (name, offset = 0) => {
      const count = Number(name.match(/\d+/)[0]);
      const pid = debug.peek().slots[0].id;
      for (let i = offset; i < offset + count; i++) {
        const a = 2.39996323 * i;
        const x = Math.cos(a),
          y = Math.sin(a);
        const r = 40 + (i % 53) * 4;
        const origin = classes[name.startsWith('mixed') ? i % classes.length : 0];
        const shot = { x: p.x + x * r, y: p.y + y * r, z: p.z, vx: x * 97, vy: y * 97, r: 7, life: 2.3, damage: 1 };
        if (name.startsWith('enemy')) enemyShots.push(spawnHazard({ ...shot, blood: i % 3 === 0, arenaShot: i % 3 === 1 }));
        else projectiles.push(spawnHazard({ ...shot, pid, origin, arrow: origin === 'ranger', skill: 0 }));
      }
    };
    function setup(name) {
      debug.hold(false);
      if (name === 'pack' || name === 'crowd') {
        const n = name === 'pack' ? 6 : 100;
        let i = 0;
        for (const e of enemies) {
          if (e.boss || e.quest || e.dungeonBoss || e.friend || !(e.hp > 0) || e.y < 0 || e.y > 44000 || e.x > 65000) continue;
          const a = (i * Math.PI) / 10,
            r = 150 + Math.floor(i / 20) * 60;
          e.homeX = e.x = p.x + r * Math.cos(a);
          e.homeY = e.y = p.y + r * Math.sin(a);
          e.hp = e.max = 9000;
          e.aggro = true;
          setSupport(e, '');
          if (++i === n) break;
        }
        if (i !== n) throw Error('Incomplete crowd');
        debug.aim(p.x + 160, p.y);
        debug.hold(true);
        advance(62);
      } else if (name === 'assault') {
        setupSeed(12345);
        debugHelix({ id: 'replay' });
        advance(75);
        debug.interact();
        advance(115);
      } else if (['siege', 'seraph', 'annihilation', 'critical'].includes(name)) {
        const phase = ['assault', 'siege', 'seraph', 'annihilation', 'critical'].indexOf(name);
        const b = boss();
        b.hp = phase === 4 ? b.max * 0.08 : Math.floor(b.max * (1 - phase / 4));
        if (phase === 4) debug.keys({ 6: true }); // The lethal deck purge requires wings even with ordinary damage disabled.
        advance(phase === 4 ? 110 : phase === 3 ? 288 : 213);
        if (helix.phase !== Math.min(3, phase)) throw Error('Phase missed ' + name);
      } else if (name === 'overlap') {
        volley('mixed1000');
        debug.aim(boss().x, boss().y);
        debug.hold(true);
      } else if (name !== 'explore') {
        if (name === 'arrows500') {
          debug.keys({});
          debugHelix({ id: 'throne' });
          advance(20);
        }
        if (projectiles.length || enemyShots.length) throw Error('Residual shots before ' + name);
        volley(name);
      }
      setZoom(name === 'explore' ? 1 : name === 'pack' ? 0.89 : name === 'crowd' ? 0.76 : 0.62);
      followPlayer();
      setHudNextAt(0);
      renderHud();
      updateSkillHud();
      toastFrame(5);
      draw();
    }
    let nextShot = 1000;
    window.combatLab = {
      prepareVolley(count) {
        debug.hold(false);
        advance(52);
        const initial = projectiles.length;
        volley('mixed' + count);
        if (projectiles.length !== initial + count) throw Error('Incomplete volley');
        debug.aim(boss().x, boss().y);
        debug.hold(true);
      },
      present: () => debug.render(),
      fly: () => debug.keys({ 6: true }),
      setup,
      draw,
      advance,
      frame: () => canvas.toDataURL('image/jpeg', 0.92),
      sample(maintain = false) {
        const t = performance.now();
        advance(1);
        // Leave every impact and expiry intact. For the sustained case alone, replace spent shots
        // before drawing. Continue around the spiral so new projectiles do not pile up at its origin.
        if (maintain && projectiles.length < 1000) {
          const missing = 1000 - projectiles.length;
          volley('mixed' + missing, nextShot);
          nextShot += missing;
        }
        const u = performance.now();
        draw();
        const end = performance.now();
        return [u - t, end - u, end - t, projectiles.length, enemyShots.length, shapes.length, particles.length];
      },
      state() {
        const b = boss();
        return {
          mode: helix.mode,
          phase: helix.phase,
          boss: b && [b.x, b.y, b.hp],
          player: [p.x, p.y, p.hp, p.alt],
          enemies: enemies.length,
          tick: state.time,
          projectiles: projectiles.length,
          hostile: enemyShots.length,
          casts: shapes.map((s) => [s.label, s.kind, s.x, s.y, s.age, shapeLife(s)]),
        };
      },
      count() {
        const proto = CanvasRenderingContext2D.prototype,
          initial = {},
          counts = {};
        for (const key of [
          'drawImage',
          'fill',
          'stroke',
          'fillRect',
          'fillText',
          'lineTo',
          'arc',
          'ellipse',
          'quadraticCurveTo',
          'save',
          'restore',
        ]) {
          initial[key] = proto[key];
          counts[key] = 0;
          proto[key] = function (...args) {
            counts[key]++;
            return initial[key].apply(this, args);
          };
        }
        try {
          draw();
        } finally {
          Object.assign(proto, initial);
        }
        return counts;
      },
    };
  });
  // Measure one batch at a time. Readback forces paints to complete before the following measurement.
  if (barrage || cadence) {
    await measureBarrage();
  } else if (pacing) {
    if (!out) throw Error('Set SHOTS to a fresh output directory for the pacing comparison');
    await measurePacing();
  }
  const traced = quick ? frames : [...scenes, ...frames];
  for (const name of pacing || barrage || cadence ? [] : traced) {
    const stress = frames.includes(name);
    const before = await page.evaluate((name) => {
      combatLab.setup(name);
      for (let i = 0; i < 4; i++) combatLab.sample();
      return combatLab.state();
    }, name);
    await cdp.send('HeapProfiler.collectGarbage');
    gc.length = 0;
    await cdp.send('Tracing.start', { categories: '-*,devtools.timeline,v8', transferMode: 'ReportEvents' });
    const initial = await metrics();
    const trace = await page.evaluate((count) => Array.from({ length: count }, () => combatLab.sample()), samples);
    const end = await metrics();
    const done = new Promise((finish) => cdp.once('Tracing.tracingComplete', finish));
    await cdp.send('Tracing.end');
    await done;
    const state = await page.evaluate(() => combatLab.state());
    if (scenes.indexOf(name) >= 3) {
      assert.equal(state.mode, 'battle');
      assert.ok(state.boss?.[2] > 0);
      assert.equal(state.phase, Math.min(3, scenes.indexOf(name) - 3));
    }
    const calls = await page.evaluate(() => combatLab.count());
    if (out) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 });
    if (movie && out && (name === 'annihilation' || name === 'critical')) {
      for (let i = 0; i < 72; i++) {
        const image = await page.evaluate(() => {
          combatLab.advance(3);
          combatLab.draw();
          return combatLab.frame();
        });
        fs.writeFileSync(out + '/' + name + '-' + i + '.jpg', Buffer.from(image.split(',')[1], 'base64'));
      }
    }
    if (stress) {
      const expected = parseInt(name.match(/\d+/)[0], 10);
      assert.equal(before.projectiles + before.hostile, expected, name + ' before');
      assert.equal(state.projectiles + state.hostile, expected, name + ' after');
      const left = await page.evaluate(() => {
        combatLab.advance(149);
        return combatLab.state();
      });
      assert.equal(left.projectiles + left.hostile, 0, name + ' expired');
    }
    await cdp.send('HeapProfiler.collectGarbage');
    const settled = await metrics();
    results[name] = {
      before,
      state,
      calls,
      trace,
      gc: gc.slice(),
      cpu: ((end.TaskDuration - initial.TaskDuration) * 1000) / samples,
      heap: [initial.JSHeapUsedSize, end.JSHeapUsedSize, settled.JSHeapUsedSize],
    };
    const dt = trace.map((r) => r[2]).sort((a, b) => a - b);
    console.log(
      name,
      'ms',
      dt[Math.floor(samples / 2)].toFixed(2),
      'draw calls',
      Object.values(calls).reduce((a, b) => a + b),
      'shots',
      state.projectiles + state.hostile,
    );
    if (out) fs.writeFileSync(out + '/combat.json', JSON.stringify(results));
  }
  // Keep tracing, screenshots and explicit collections out of the hot loop. Snapshot state between
  // batches so two captures can be checked for identical attacks, positions, timings and shot counts.
  async function measurePacing() {
    const extended = Number(process.env.PACING_FRAMES || 1100);
    assert.ok(Number.isInteger(extended) && extended > 0);
    for (const scene of [...scenes, 'arrows500', 'arrows2000', 'enemy1000']) {
      const before = await page.evaluate((name) => {
        const lab = combatLab;
        lab.setup(name);
        for (let k = 0; k < 4; k++) lab.sample();
        return lab.state();
      }, scene);
      const total = scene === 'annihilation' || scene === 'critical' ? extended : 100;
      const trace = [],
        snapshots = [],
        heap = [];
      let cpu = 0;
      while (trace.length < total) {
        const start = await metrics();
        const rows = await page.evaluate(
          (at, n, fly) => {
            const lab = combatLab;
            const batch = [];
            for (let i = 0; i < n; i++) {
              if (fly && i + at === 316) lab.fly();
              batch.push(lab.sample());
            }
            return batch;
          },
          trace.length,
          Math.min(100, total - trace.length),
          scene === 'annihilation',
        );
        const end = await metrics();
        cpu += (end.TaskDuration - start.TaskDuration) * 1000;
        trace.push(...rows);
        heap.push(end.JSHeapUsedSize);
        const state = await page.evaluate(() => combatLab.state());
        if (scenes.indexOf(scene) >= 3) {
          assert.equal(state.mode, 'battle');
          assert.equal(state.phase, Math.min(3, scenes.indexOf(scene) - 3));
          assert.ok(state.boss?.[2] > 0 && state.player[2] > 0);
        }
        snapshots.push(state);
      }
      results[scene] = { before, snapshots, trace, cpu: cpu / total, heap };
      fs.writeFileSync(out + '/pacing.json', JSON.stringify(results));
      console.log(scene, total, 'frames', Math.round(cpu / total), 'ms CPU per frame');
      await page.screenshot({ path: out + '/' + scene + '.png' });
      if (frames.includes(scene)) {
        const initial = Number(scene.match(/\d+/)[0]);
        assert.ok(trace.every((r) => r[3] + r[4] === initial));
        const after = await page.evaluate(() => {
          combatLab.advance(149);
          return combatLab.state();
        });
        assert.equal(after.projectiles + after.hostile, 0);
      }
    }
  }
  // Approach the same Overload tick as --pacing, then let every volley hit or expire in real combat.
  // The cadence path times callbacks without readback, so its intervals stay separate from paint costs.
  async function measureBarrage() {
    if (!out) throw Error('Set SHOTS to a fresh output directory for the barrage');
    await page.evaluate(
      (names) => {
        const lab = combatLab;
        for (const name of names) {
          lab.setup(name);
          if (name === 'annihilation') {
            lab.advance(320);
            lab.fly();
            lab.advance(784);
          } else lab.advance(name === 'critical' ? 1104 : 104);
        }
      },
      scenes.slice(0, -1),
    );
    const counts = sustain ? Array(6).fill(1000) : cadence ? [1000, 1000] : [1000, 1000, 1000, 1000, 2000, 4000];
    for (const [i, count] of counts.entries()) {
      const name = 'volley' + count + '-' + (i + 1);
      const before = await page.evaluate(
        (count, first, maintain) => {
          const lab = combatLab;
          if (first) lab.setup('overlap');
          else if (maintain) return lab.state();
          else lab.prepareVolley(count);
          for (let j = 0; j < 4; j++) lab.sample();
          return lab.state();
        },
        count,
        i === 0,
        sustain,
      );
      const start = await metrics();
      const trace = await page.evaluate(
        async (cadence, maintain) => {
          const lab = combatLab;
          const rows = [];
          if (!cadence) {
            for (let j = 0; j < 100; j++) rows.push(lab.sample(maintain));
          } else {
            const frame = () => new Promise((done) => requestAnimationFrame(done));
            await frame();
            await frame();
            let last = performance.now();
            for (let j = 0; j < 100; j++) {
              lab.advance(1);
              lab.present();
              await frame();
              const now = performance.now();
              rows.push(now - last);
              last = now;
            }
          }
          return rows;
        },
        cadence,
        sustain,
      );
      const end = await metrics();
      const state = await page.evaluate(() => combatLab.state());
      for (const s of [before, state]) {
        assert.equal(s.mode, 'battle');
        assert.equal(s.phase, 3);
        assert.ok(s.player[2] > 0 && s.boss?.[2] > 0);
      }
      if (sustain) assert.ok(trace.every((row) => row[3] >= 1000));
      results[name] = { before, state, trace, cpu: (end.TaskDuration - start.TaskDuration) * 10, heap: end.JSHeapUsedSize };
      fs.writeFileSync(out + '/' + (sustain ? 'sustain' : cadence ? 'cadence' : 'barrage') + '.json', JSON.stringify(results));
      console.log(name, before.projectiles, 'to', state.projectiles, 'shots', Math.round(results[name].cpu), 'ms CPU');
      await page.screenshot({ path: out + '/' + name + '.png' });
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
