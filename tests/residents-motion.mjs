// Render the full quest cast, market staff, moving civilians and summon attacks on the campaign canvas.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const tally = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { ctx: g } = D.elevationProbe;
    const { state, player, minions } = await import('/src/core/state.js');
    const { people } = await import('/src/quests/people.js');
    const { npcs, traders } = await import('/src/world/map.js');
    const { drawPerson } = await import('/src/render/people.js');
    const { drawSummon } = await import('/src/render/retinue.js');
    const { drawMinions } = await import('/src/render/abilities.js');
    const { roadLife } = await import('/src/render/caravan.js');
    const { roads } = await import('/src/world/city.js');
    const { frontSettings } = await import('/src/ui/frontierPanel.js');
    const { cam } = await import('/src/render/canvas.js');
    const { drawSoldier, drawTravellers } = await import('/src/render/war.js');
    const { traveller, traderAtCart } = await import('/src/render/wayfarers.js');
    const { setHour } = await import('/src/world/day.js');
    const { summon } = await import('/src/player/minions.js');
    D.step(1 / 60, 3);
    D.render();
    let poses = 0;
    function check(v, msg) {
      if (!v) throw Error(msg);
    }
    g.save();
    g.resetTransform();
    const frame = (fn, label) => {
      g.clearRect(0, 0, 232, 248);
      g.save();
      g.translate(116, 154);
      g.scale(1.65, 1.65);
      const before = g.getTransform().toString(),
        opacity = g.globalAlpha;
      fn();
      check(before === g.getTransform().toString() && opacity === g.globalAlpha, label + ' leaked a transform or opacity');
      g.restore();
      const rgba = g.getImageData(0, 0, 232, 248).data;
      let sum = 1,
        count = 0;
      for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i] || rgba[i + 1] || rgba[i + 2]) count++;
        sum = (Math.imul(sum, 33) ^ rgba[i] ^ (rgba[i + 1] << 8) ^ (rgba[i + 2] << 16) ^ (rgba[i + 3] << 24)) >>> 0;
      }
      check(count > 200, label + ' vanished');
      poses++;
      return sum;
    };
    const animate = (label, draw) => {
      const a = frame(() => draw(0), label),
        b = frame(() => draw(0.33), label);
      check(a !== b, label + ' is static');
    };
    setHour(11);
    for (const n of [...people, ...npcs]) {
      const before = JSON.stringify(n);
      const draw = () => {
        g.save();
        g.translate(-n.x, -n.y);
        drawPerson(n);
        g.restore();
      };
      player.x = n.x + 260;
      player.y = n.y + 20;
      state.time = 13.18;
      const far = frame(draw, n.name);
      player.x = n.x - 38;
      check(far !== frame(draw, n.name), n.name + ' ignores visitors');
      animate(n.name, (t) => {
        state.time = 14 + t;
        draw();
      });
      check(JSON.stringify(n) === before, 'NPC mutated by drawing');
    }
    for (const k of [...traders.map((n) => n.name), 'bram', 'mending']) {
      animate(k, (t) => {
        state.time = 42 + t;
        traderAtCart(0, 0, k);
      });
    }
    for (const kind of ['messenger', 'mule', 'pilgrim']) {
      animate(kind, (t) => traveller({ x: kind === 'mule' ? 35 : 0, y: 0, dir: 1, i: 1, kind, phase: t * 6 }));
    }
    // Sample the actual depth entries for the first wagon and pilgrim road.
    const view = { ...cam },
      oldDetail = frontSettings.scenery;
    state.time = 0;
    frontSettings.scenery = true;
    const points = roads[0].points;
    const aim = (f) => {
      const pos = points[Math.round((points.length - 1) * f)];
      cam.x = pos.x - 240;
      cam.y = pos.y - 240;
    };
    aim(0.08);
    const convoy = [];
    roadLife((foot, paint, thing) => {
      if (thing?.front === undefined || thing.i !== 0) return;
      check(thing.y === foot && Number.isFinite(foot + thing.x), 'Invalid caravan depth anchor');
      convoy.push(thing);
      animate('caravan', (t) => paint({ ...thing, x: 0, y: 0, t }));
    });
    check(convoy.length === 3 && convoy.some((c) => c.front), 'Missing wagon escort');
    aim(0.2);
    let queue = 0;
    drawTravellers((foot, paint, thing) => {
      check(thing.y === foot && Number.isFinite(foot + thing.x) && paint === traveller, 'Invalid traveller depth entry');
      queue++;
    });
    check(queue > 0, 'Road empty');
    frontSettings.scenery = false;
    drawTravellers(() => check(false, 'Scenery switch ignored'));
    Object.assign(cam, view);
    frontSettings.scenery = oldDetail;
    for (const side of ['sun', 'moon'])
      for (const role of ['captain', 'archer', 'knight']) {
        const e = { kind: 'soldier', side, role, x: 0, y: 0, face: 0, hp: 50, max: 50, r: 16 };
        animate(role, (t) => {
          state.time = 30 + t;
          e.swing = t ? 0.17 : 0;
          drawSoldier(e);
        });
      }
    for (const kind of ['skeleton', 'wraith', 'wolf']) {
      const m = { kind, id: 700 + poses, life: 5, x: 0, y: 0, face: 0, hitIn: 0, swing: 0 };
      const draw = () => frame(() => drawSummon({ ...m }, { x: 0, y: 0 }), kind);
      state.time = 12;
      const guard = draw();
      m.swing = 0.135;
      check(draw() !== guard, kind + ' has no visible strike');
      m.swing = 0;
      m.face = Math.PI;
      check(draw() !== guard, kind + ' does not turn');
      m.face = 0;
      state.time += 1 / 30;
      m.x += 6;
      const firstStep = draw();
      m.id++;
      check(firstStep !== draw(), kind + ' dropped motion between guest snapshot copies');
    }
    g.restore();
    // Render the same minions through the real visibility and projection pass.
    D.teleport(traders[0].x + 28, traders[0].y + 34);
    for (const kind of ['skeleton', 'wraith', 'wolf']) summon(kind, 1, 12, 1, 4);
    check(minions.length >= 3, 'missing party');
    const unchanged = JSON.stringify(minions);
    drawMinions(() => true);
    D.render();
    check(JSON.stringify(minions) === unchanged, 'drawing wrote to simulation');
    return { speakers: people.length + npcs.length, poses };
  });
  assert.deepEqual(errors, []);
  console.log('Resident and companion motion OK', tally);
} finally {
  await browser.close();
}
