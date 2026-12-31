// Check foreground combat art against the cast clock and the projected screen, including the two ends of raid zoom.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
const errors = [];
try {
  const page = await openGame(browser, { classId: 'ranger', raceId: 'human', errors });
  await page.evaluate(async () => {
    const { player, projectiles, enemyShots, damageNumbers, state, localSlot, asPlayer, slots } = await import(
      '/src/core/state.js'
    );
    const { shapes, shapeLife, touches, beamAngle, waveRadius } = await import('/src/combat/shapes.js');
    const { gateAt, bladeAt } = await import('/src/combat/encirclement.js');
    const { combatFocus } = await import('/src/render/combatFocus.js');
    const { threatEdges, waveSpans } = await import('/src/render/threatEdges.js');
    const { beam: drawLane } = await import('/src/render/spellfront.js');
    const { drawDanger } = await import('/src/render/shapes.js');
    const { drawCombat } = await import('/src/render/actors.js');
    const { showNumber } = await import('/src/render/contact.js');
    const { onSurface, stillCanvas, setZoom } = await import('/src/render/canvas.js');
    const { drawClassShot, drawHostileShot, drawVolley, shotView } = await import('/src/render/bolts.js');
    const { weaponReadout } = await import('/src/world/orison.js');
    const d = __riftboundDebug;
    const check = (value, name) => {
      if (!value) throw Error(name);
    };
    const c = stillCanvas(520, 520);
    const g = c.getContext('2d', { willReadFrequently: true });
    const ink = (x, y) => g.getImageData(260 + Math.round(x), 260 + Math.round(y), 1, 1).data[3];
    const clear = () => g.clearRect(0, 0, c.width, c.height);
    const paint = (s, scale = 1) => {
      shapes.length = 0;
      shapes.push(s);
      clear();
      g.save();
      g.translate(260, 260);
      g.scale(scale, scale);
      g.translate(-player.x, -player.y + (player.z || 0));
      const json = JSON.stringify(s);
      onSurface(g, () => threatEdges({ shape: s, left: 0.12 }));
      g.restore();
      check(json === JSON.stringify(s), 'A render mutated ' + s.kind);
    };
    setZoom(0.62);
    const base = {
      x: player.x,
      y: player.y,
      z: player.z || 0,
      color: '#ffac49',
      damage: 1,
      delay: 1,
      share: 0,
      age: 1.5,
      helix: true,
      warns: true,
      emitter: 0,
      lasts: 1,
      a: 0,
    };
    const ring = { ...base, kind: 'donut', age: 0.9, r: 114, r0: 65 };
    // Reuse the same layer at several sizes. Expanding it again must not revive stale edges.
    for (const scale of [0.37, 0.56, 0.82, 0.49, 0.82]) {
      paint(ring, scale);
      check(ink(65 * scale, 0) && !ink(0, 0), 'Misplaced inner edge at ' + scale);
      paint({ ...ring, r: 590, r0: 410 }, scale);
      check(!ink(65 * scale, 0), 'Stale warning at ' + scale);
      paint({ ...ring, r: 590 }, scale);
      check(ink(65 * scale, 0), 'Culled inner edge with distant outer rim');
    }
    paint(ring);
    check(ink(65, 0) && ink(-114, 0) && !ink(0, 0), 'Lost donut edge or closed hole');
    for (const age of [-0.01, shapeLife(ring) - 0.1]) {
      paint({ ...ring, age });
      check(!ink(-114, 0), 'Previewed a delayed or spent ring');
    }
    const beam = { ...base, kind: 'beam', len: 220, half: 23, spin: Math.PI };
    paint(beam);
    check(beamAngle(beam) === Math.PI / 2 && ink(23, 121) && !ink(121, 23), 'Beam facing and age');
    paint({ ...beam, x: base.x - 450, len: 610, spin: 0 });
    check(ink(0, 23), 'Culled a beam with distant endpoints');
    // Check the full painted strip too, including the clipped fallback for very narrow beams.
    for (const half of [1, 4, 26]) {
      for (const live of [false, true]) {
        clear();
        const a = 0.4;
        g.save();
        g.translate(260, 260);
        g.rotate(a);
        onSurface(g, () => drawLane('archive', -160, 320, half, 0.6, live));
        g.fillRect(198, -2, 4, 4);
        g.restore();
        const at = (x, y) => ink(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a));
        check(at(0, 0) && at(42, 1 - half) && at(-42, half - 1), 'Missing lane or rails');
        check(!at(42, -half - 3) && !at(-42, half + 3) && !at(163, 0) && !at(-163, 0), 'Beam overrun');
        check(at(200, 0), 'Beam leaked its transform or clip');
      }
    }
    const gate = { ...base, kind: 'gate', reach: 135, half: 17, span: 195, drift: 48, offset: -9, gap: 50 };
    paint(gate);
    const p = gateAt(gate, gate.age);
    check(ink(p.x + gate.half, p.y - 81) && !ink(p.x + gate.half, p.y), 'Moving gate leaves its opening');
    const blades = { ...base, kind: 'blades', count: 3, reach: 205, spin: 1, radius: 21, age: 1.2 };
    paint(blades);
    for (let i = 0; i < blades.count; i++) {
      const b = bladeAt(blades, i, blades.age);
      check(ink(b.x + blades.radius, b.y), 'Blade missing at collision rim');
    }
    const wave = { ...base, kind: 'wave', width: 32, speed: 186, until: 520, gaps: [-0.05, 0.07, Math.PI], gap: 0.35 };
    paint(wave);
    const r = waveRadius(wave);
    check(ink(0, r + 16) && !ink(r + 16, 0) && !ink(-r - 16, 0), 'Wave openings');
    const spans = [];
    waveSpans(wave, (a, b) => spans.push([a, b]));
    for (let i = 0; i < 360; i++) {
      const a = (i * Math.PI) / 180;
      const hit = touches(wave, wave.x + r * Math.cos(a), wave.y + r * Math.sin(a), 0);
      check(hit === spans.some(([l, h]) => a > l && a < h), 'Overlapping wave gaps at ' + i);
    }
    check(combatFocus(), 'Missing local crest');
    d.addPlayer('Sol');
    asPlayer(slots[1], () => check(!combatFocus(), 'Guest inherited local crest'));
    const captions = [];
    g.fillText = (text) => captions.push(text);
    onSurface(g, () => drawDanger({ shape: wave, left: 0.12 }));
    check(!captions.length, 'ORISON labels above hero');
    shapes.length = 0;

    // A bolt can still be on screen with its world centre outside the viewport.
    const shot = { x: 96000, y: 30000, z: 0, vx: 650, vy: 0, r: 7, life: 1, damage: 1 };
    const edge = (x, y, pad) => Math.abs(shot.x - 75 - x) <= pad && Math.abs(shot.y - y) <= pad;
    projectiles.push({ ...shot, arrow: true, ammo: 'bullet', origin: 'ranger' });
    enemyShots.push({ ...shot, x: shot.x - 75, y: shot.y + 460, z: 460, vy: 5 });
    clear();
    g.save();
    g.translate(260 - shot.x, 260 - shot.y);
    onSurface(g, () => drawCombat(edge));
    g.restore();
    check(ink(-49, 0) && ink(-75, 0), 'Culled a visible tail or elevated head');
    projectiles.length = enemyShots.length = 0;
    const before = state.time;
    // Render a fresh and a cached copy of every class, including each Ranger ammunition type.
    for (const origin of ['ranger', 'mage', 'necromancer', 'warrior', 'hemomancer', 'shadowstalker', 'bolt', 'bullet']) {
      const arrow = ['bolt', 'bullet', 'ranger'].includes(origin);
      const q = { ...shot, origin, x: 260, y: 260, arrow, ammo: arrow && origin !== 'ranger' ? origin : null };
      const copy = () => {
        clear();
        onSurface(g, () => drawClassShot(q));
        check(ink(0, 0) || ink(5, 0) || ink(12, 0), 'Missing ' + origin);
        return c.toDataURL();
      };
      check(copy() === copy(), 'Unstable cached art ' + origin);
    }
    // Compare the shared camera and recycled projection with independent canvas transforms.
    // Aim in opposite directions at raid coordinates so centre rounding or a stale heading shows.
    const volley = [
      { ...shot, origin: 'mage', x: shot.x - 32.25, vy: -480, z: 40, saddleLife: 1.08 },
      { ...shot, origin: 'necromancer', vx: -460, vy: 351, slope: { rise: 90, run: 485, life: 1.2 } },
      { ...shot, origin: 'warrior', vx: -310, vy: -400, z: 14 },
      { ...shot, arrow: true, origin: 'ranger', vy: 400 },
      { ...shot, arrow: true, origin: 'ranger', poison: true, vy: -137, x: shot.x + 36 },
      { ...shot, origin: 'shadowstalker', knife: true, vx: -210, vy: 700, z: 7 },
    ];
    const original = JSON.stringify(volley);
    for (const [scale, shear] of [
      [0.42, 0],
      [0.62, 0],
      [1.35, 0],
      [2, 0],
      [1, 0.25],
    ]) {
      const render = (batch) => {
        g.save();
        g.fillStyle = '#172133';
        g.fillRect(0, 0, c.width, c.height);
        g.translate(260.25, 260.75);
        g.transform(scale, 0, shear, scale, 0, 0);
        g.translate(-shot.x, -shot.y);
        const transform = g.getTransform().toString();
        onSurface(g, () => {
          if (batch) {
            let seen = 0;
            drawVolley(volley, (x, y, pad) => {
              const at = shotView(volley[seen++]);
              check(x === at.x && y === at.y && pad === 120, 'Stale projected position or culling margin');
              return true;
            });
            check(seen === volley.length, 'Incomplete volley');
          } else for (const q of volley) drawClassShot(q);
        });
        check(g.globalAlpha === 1 && g.getTransform().toString() === transform, 'Projectile leaked canvas state');
        g.restore();
        return g.getImageData(0, 0, c.width, c.height).data;
      };
      const single = render(false),
        batch = render(true);
      // Canvas rounds world translations internally. Allow small colour rounding in a halo.
      let peak = 0;
      for (let j = 0; j < single.length; j++) peak = Math.max(peak, Math.abs(single[j] - batch[j]));
      check(peak <= 3, 'Volley changed shot art at ' + scale + 'x by ' + peak);
    }
    check(JSON.stringify(volley) === original, 'Drawing mutated a projectile');
    for (const extra of [{}, { arenaShot: true }, { blood: true }, { fletching: 'archer' }]) {
      clear();
      onSurface(g, () => drawHostileShot({ ...shot, ...extra, x: 260, y: 260 }));
      check(ink(0, 0) && ink(-7, 0), 'Hostile centre');
    }
    check(state.time === before, 'Rendering advanced the clock');
    for (let i = 0; i < 5; i++) {
      showNumber({ x: player.x, y: player.y - 12, weapon: 'bow', text: '123', max: 1, life: 1 });
    }
    check(new Set(damageNumbers.slice(-5).map((n) => n.x + '/' + n.y)).size === 5, 'Stacked hit numbers');
    const waiting = weaponReadout({ phase: 3, saber: { at: 3, pattern: 1 } }, 2);
    check(waiting.length === 4 && waiting.every((o) => o.idle), 'Early disclosure of a remote cast');
    check(localSlot === slots[0], 'Local player identity');
  });

  await page.evaluate(async () => {
    const d = __riftboundDebug;
    const { player, localSlot } = await import('/src/core/state.js');
    const { debugHelix } = await import('/src/encounters/helix.js');
    const { helix } = await import('/src/world/helix.js');
    const { enemies } = await import('/src/world/map.js');
    const { guideAction } = await import('/src/player/firstFlight.js');
    const { setupSeed } = await import('/src/core/seed.js');
    guideAction({ op: 'hide' });
    setupSeed(12345);
    player.godMode = true;
    localSlot.progress.skyborne = true;
    debugHelix({ id: 'replay' });
    d.step(1 / 60, 75);
    d.interact();
    d.step(1 / 60, 8);
    const boss = enemies.find((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0);
    helix.phase = boss.phase = 2;
    boss.hp = boss.max / 4;
    d.step(1 / 60, 210);
    if (helix.phase !== 3 || helix.mode !== 'battle') throw Error('No Annihilation');
  });
  for (const [width, height, zoom, quality] of [
    [1920, 1080, 1.25, 'high'],
    [1280, 720, 0.62, 'high'],
    [1024, 640, 0.86, 'auto'],
    [800, 600, 0.62, 'low'],
  ]) {
    await page.setViewport({ width, height });
    const channels = await page.evaluate(
      async (z, preset) => {
        // Let resize events clear the manual-mode canvas before submitting the frame being inspected.
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const { applyResolution, setZoom } = await import('/src/render/canvas.js');
        const { frontSettings } = await import('/src/save/settings.js');
        const { followPlayer } = await import('/src/core/camera.js');
        const { setHudNextAt, renderHud, toastFrame } = await import('/src/ui/hud.js');
        frontSettings.quality = preset;
        applyResolution(preset);
        setZoom(z);
        followPlayer();
        setHudNextAt(0);
        renderHud();
        toastFrame(3);
        __riftboundDebug.render();
        const parts = [...document.querySelectorAll('#bossCard:not([hidden]) .parts span')];
        const card = document.querySelector('#bossCard').getBoundingClientRect();
        for (const id of ['top', 'objectives']) {
          const el = document.getElementById(id).getBoundingClientRect();
          if (el.right > card.x && el.x < card.right && el.bottom > card.y && el.y < card.bottom) {
            throw Error(id + ' obscures boss at ' + innerWidth);
          }
        }
        for (const part of parts) {
          const b = part.getBoundingClientRect();
          if (b.width === 0 || b.x < 0 || b.right > innerWidth || part.scrollWidth > part.clientWidth + 1) {
            throw Error('Weapon overflow ' + part.textContent + ' at ' + innerWidth);
          }
        }
        return parts.map((e) => e.dataset.channel);
      },
      zoom,
      quality,
    );
    assert.deepEqual(channels, ['saber', 'battery', 'pinion', 'reactor']);
    await takePicture(page, 'visibility-' + width);
    assert.ok(
      await page.evaluate(() => {
        const canvas = document.getElementById('game');
        const data = canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 32, 32).data;
        return data.some((v, i) => i % 4 !== 3 && v > 20);
      }),
      'A resize cleared the combat frame at ' + width,
    );
  }
  assert.deepEqual(errors, []);
  console.log('Combat art, projected culling, local crest, hit numbers, safe gaps and ORISON cast rails passed.');
} finally {
  await browser.close();
}
