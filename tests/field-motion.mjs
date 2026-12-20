// Draw the same replicated actors through combat, including a gate sentry without host-only home coordinates.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1160, height: 740 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual=1&seed=12345');
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    const { state, player } = await import('/src/core/state.js'),
      { ctx: g } = await import('/src/render/canvas.js'),
      { horrorPose, abyssal } = await import('/src/render/abyssal.js'),
      { nullPose, singularity } = await import('/src/render/singularity.js'),
      { drawFrontierMob } = await import('/src/encounters/frontier.draw.js'),
      { drawNatureMob } = await import('/src/encounters/wardens.draw.js'),
      { drawGateGuard } = await import('/src/encounters/gate.draw.js'),
      { drawRealmMob } = await import('/src/render/realmMobs.js'),
      coast = await import('/src/render/wreckfolk.js'),
      { monsterPose } = await import('/src/render/colossi.js'),
      { pruneEnt } = await import('/src/net/replication.js');
    const problems = [],
      check = (v, why) => {
        if (!v) problems.push(why);
      };
    const D = window.__riftboundDebug;
    D.step(1 / 60, 2);
    const e = {
      x: player.x - 95,
      y: player.y + 20,
      hp: 77,
      max: 80,
      phase: 2,
      seed: 1.4,
      ai: { state: 'combat' },
      windup: 0,
      hit: 0,
      r: 16,
      homeX: player.x,
    };
    let h = { ...e, pattern: 0, attackIn: 0.12 };
    check(horrorPose(h, []).seal > 0.9, 'mark anticipation');
    h.pattern = 1;
    h.attackIn = 2.17;
    check(horrorPose(h, []).cast > 0.85, 'marks released');
    h.attackIn = 0.05;
    check(horrorPose(h, []).nova > 0.95, 'volley anticipation');
    h.pattern = 2;
    h.attackIn = 2.15;
    check(horrorPose(h, []).wave > 0.9, 'volley released');
    check(horrorPose(h, [{ left: 0 }]).slam > 0.97, 'slam at impact');
    let v = { phase: 1, nextHole: 0.05, nextPulse: 1.2, rings: [], holes: [] };
    check(nullPose(e, v).grasp > 0.97 && !nullPose(e, v).charge, 'hole preparation');
    v.nextPulse = 0.04;
    v.nextHole = 2;
    v.holes = [{ age: 0.13 }];
    check(nullPose(e, v).hole > 0.95 && nullPose(e, v).charge > 0.97, 'overlap');
    for (const age of [0, 0.64]) {
      v.rings = [{ age: age + 0.13 }, { age: age - 0.51 }];
      check(nullPose(e, v).pulse > 0.98, 'double pulse');
    }
    for (const age of [1.285, 1.925]) {
      v.rings = [{ age }, { age: age - 0.64 }];
      check(nullPose(e, v).fracture > 0.98, 'ring activation');
    }
    v.rings = [{ age: 1.17 }, { age: 0.53 }];
    check(nullPose(e, v).fracture === 0, 'premature contact');
    const cases = [];
    function add(key, render, o = {}) {
      cases.push({ key, render, a: pruneEnt({ ...e, ...o }) });
    }
    add('god', (o) => abyssal(o, []));
    add('null', (o) => singularity(o, v));
    for (const site of ['glass', 'spore', 'cinder']) add(site, drawFrontierMob, { site, kind: 'frontier_' + site, aim: 0.3 });
    for (const kind of ['crabber', 'lantern', 'helmsman'])
      add(kind, (o) => {
        g.save();
        g.translate(o.x, o.y);
        coast[kind]('spore', state.time, o.hit > 0, !!o.windup, monsterPose(o, o.windup, 0.65));
        g.restore();
      });
    for (const range of [0, 320]) add('guard' + range, drawGateGuard, { kind: 'covenantGuard', range });
    for (const kind of ['galeWraith', 'gloomSeer', 'crystalGolem', 'caveCrawler', 'ramSentinel'])
      add(kind, drawRealmMob, { kind, range: /Wraith|Seer/.test(kind) ? 350 : 0 });
    for (let i = 0; i < 3; i++) {
      add('boss' + i, drawNatureMob, { dungeonBoss: true, wing: i, r: 45 });
      add('acolyte' + i, drawNatureMob, { variant: i, wing: i });
    }
    // Trap invalid transforms, including NaN that browsers otherwise silently discard.
    let tag = '',
      depth = 0;
    for (const k of [
      'scale',
      'rotate',
      'transform',
      'translate',
      'lineTo',
      'moveTo',
      'ellipse',
      'arc',
      'bezierCurveTo',
      'quadraticCurveTo',
      'fillRect',
      'save',
      'restore',
    ]) {
      const draw = g[k].bind(g);
      g[k] = (...args) => {
        if (k === 'save') depth++;
        if (k === 'restore') depth--;
        if (args.some((x) => typeof x === 'number' && !Number.isFinite(x))) throw Error(tag + ' non-finite ' + k);
        return draw(...args);
      };
    }
    let count = 0;
    for (const { key, render, a } of cases) {
      tag = key;
      check(!('homeX' in a), 'network omission');
      const hashes = new Set();
      for (let i = 0; i < 17; i++) {
        state.time += 0.05;
        Object.assign(a, {
          phase: 1 + Math.floor(i / 6),
          attackIn: i < 10 ? (10 - i) * 0.05 : 1.6 - (i - 10) * 0.05,
          hit: i === 14 ? 0.12 : 0,
          shotCd: i < 10 ? (10 - i) * 0.05 : 1.75 - (i - 10) * 0.05,
          pattern: i < 10 ? 0 : 1,
          windup: i < 10 ? (10 - i) * 0.05 : 0,
          x: a.x + 2,
        });
        v.phase = a.phase;
        v.nextPulse = a.attackIn;
        v.nextHole = a.shotCd;
        v.rings = i < 10 ? [] : [{ age: (i - 10) * 0.1 }];
        v.holes = i < 10 ? [] : [{ age: (i - 10) * 0.1 }];
        const before = JSON.stringify(a);
        g.resetTransform();
        g.fillStyle = '#1a2030';
        g.fillRect(0, 0, 420, 390);
        g.save();
        g.translate(210, 258);
        const size = key === 'null' ? 0.78 : key.startsWith('boss') ? 0.74 : key === 'god' ? 1 : 2;
        g.scale(size, size);
        g.translate(-a.x, -a.y);
        render(a);
        g.restore();
        check(!depth, key + ' unbalanced save');
        check(before === JSON.stringify(a), key + ' mutated simulation');
        const pixels = new Uint32Array(g.getImageData(0, 0, 420, 390).data.buffer);
        let n = 0,
          sum = 0;
        for (let j = 0; j < pixels.length; j += 7)
          if (pixels[j] !== pixels[0]) {
            n++;
            sum = (Math.imul(sum, 31) ^ pixels[j]) | 0;
          }
        check(n > 35, key + ' missing pixels');
        hashes.add(sum);
        count++;
      }
      check(hashes.size > 7, key + ' frozen animation');
    }
    return { problems: problems.slice(0, 15), count, types: cases.length };
  });
  assert.deepEqual([...errors, ...result.problems], []);
  console.log('Casts, attack overlap, network poses and canvas state passed', result);
} finally {
  await browser.close();
}
