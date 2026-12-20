// Sample actual Skyfall casts and wildlife frames. Drawing must never move hitboxes or leak transforms.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=ranger]');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek(),
      a = P.player;
    const { dens, aerie } = await import('/src/world/aerie.js');
    const { state } = await import('/src/core/state.js');
    const { wyrmFight } = await import('/src/encounters/wyrm.js');
    const { skyfallPose, vaelrath } = await import('/src/render/furnace.js');
    const { drawWildling } = await import('/src/render/wildlings.js');
    const { beginGround, finishGround } = await import('/src/render/canvas.js');
    const check = (ok, why) => {
      if (!ok) throw new Error(why);
    };
    // Use the game renderer on a transparent backing so the outer wing tips, paws and shadows can be measured.
    const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const w = (g.canvas.width = 900),
      h = (g.canvas.height = 750);
    const image = (e, draw, scale = 1) => {
      const { x, y } = e;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      g.translate(w / 2, scale === 1 ? 601 : 478);
      g.scale(scale, scale);
      g.translate(-x, -y);
      const before = g.getTransform().toString();
      beginGround(g, 0);
      try {
        draw(e);
      } finally {
        finishGround();
      }
      check(x === e.x && y === e.y && g.getTransform().toString() === before, 'art moved the mob or leaked its transform');
      const pixels = g.getImageData(0, 0, w, h).data;
      let n = 0,
        sum = 0,
        edges = 0,
        left = w,
        right = 0,
        top = h,
        colours = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 224) continue;
        const j = i >> 2,
          bx = j % w,
          by = Math.floor(j / w);
        ++n;
        sum += by;
        if (bx < 2 || bx > w - 3 || by < 2 || by > h - 3) ++edges;
        left = Math.min(left, bx);
        right = Math.max(right, bx);
        top = Math.min(by, top);
        colours += pixels[i] + pixels[i + 1] * 2 + pixels[i + 2] * 4;
      }
      check(n > 1000 && !edges, 'missing or clipped ' + e.kind);
      return { width: right - left, top, mid: Math.round(sum / n), colours };
    };
    const variants = new Set();
    for (const kind of [
      'stalker',
      'ashStalker',
      'mossStalker',
      'moorStalker',
      'duneProwler',
      'lynxProwler',
      'prairieProwler',
      'rareStalker',
      'brute',
      'rareBrute',
      'boneguard',
      'skeletonArcher',
      'archer',
      'demon',
      'demonArcher',
    ]) {
      const mob = { kind, x: 100, y: 200, r: 16, hp: 100, max: 100 };
      const idle = image(mob, drawWildling, 5);
      variants.add(idle.colours);
      mob.x += 6;
      state.time += 0.09;
      check(image(mob, drawWildling, 5).colours !== idle.colours, kind + ' did not move');
    }
    check(variants.size === 15, 'repeated mob art');
    Object.assign(a, { level: 60, inv: 1e5, godMode: true });
    const d = dens[2];
    D.teleport(d.gate.x, d.gate.y + 52);
    D.step(1 / 60, 3);
    D.interact();
    D.step(1 / 60, 6);
    D.teleport(d.x - 126, d.y + 129);
    D.step(1 / 60, 3);
    const e = P.enemies.find((e) => e.kind === 'hearthwyrm');
    check(e, 'dragon asleep');
    const poses = {},
      frames = {};
    let prev = 0;
    for (let i = 0; i < 1800; i++) {
      state.time += 1 / 60;
      wyrmFight.update(1 / 60);
      wyrmFight.updateMob(e, 1 / 60);
      if (e.cast !== 'plunge') continue;
      const crater = aerie.marks.find((h) => h.type === 'plunge');
      const q = skyfallPose(e, crater);
      if (crater) {
        const delayed = skyfallPose({ ...e, wind: e.wind + 0.08 }, crater);
        check(delayed.lift === q.lift, 'guest landed out of sync with damage');
      }
      check(Math.abs(q.lift - prev) < 10, 'vertical pop');
      prev = q.lift;
      check(q.lift < 55 || e.buried, 'airborne body is targetable');
      for (const [key, time] of Object.entries({
        crouch: 0.15,
        launch: 0.31,
        high: 0.49,
        dive: 0.865,
        brace: 0.96,
        land: 1.055,
        settle: 1.32,
      })) {
        if (q.age < time || poses[key]) continue;
        poses[key] = q;
        D.render();
        frames[key] = image(e, vaelrath);
      }
      if (poses.settle) break;
    }
    check(
      poses.settle && poses.crouch.crouch > 0.9 && poses.high.tuck > 0.9 && poses.brace.brace > 0.9 && poses.land.landing > 0.9,
      'incomplete plunge',
    );
    check(poses.high.beat - poses.launch.beat > 1.2 && frames.launch.width > frames.crouch.width + 60, 'wings did not open');
    check(
      frames.crouch.mid - frames.high.mid > 100 && frames.land.mid - frames.high.mid > 100,
      'body did not lift or touch down',
    );
    check(e.x === e.targetX && e.y === e.targetY && !e.buried, 'missed landing');
    return { variants: variants.size, frames };
  });
  assert.deepEqual(errors, []);
  console.log(result);
} finally {
  await browser.close();
}
