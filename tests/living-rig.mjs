// Exercise field poses, the reward folded and airborne, and the Graphics switch on the real campaign canvas.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player, slots } = D.peek();
    const { RACE_DEFS, CLASS_DEFS } = await import('/src/player/origins.js');
    const { paintHero } = await import('/src/render/hero.js');
    const { gesture } = await import('/src/render/gesture.js');
    const { legChain } = await import('/src/render/kinematics.js');
    const { drawOrigin } = await import('/src/render/players.js');
    const { drawWildling } = await import('/src/render/wildlings.js');
    const { drawPerson } = await import('/src/render/people.js');
    const { drawBear, LOOKS } = await import('/src/encounters/matriarch.draw.js');
    const { paintHorse } = await import('/src/render/horses.js');
    const { MOUNTS } = await import('/src/player/mounts.js');
    const { frontSettings } = await import('/src/ui/frontierPanel.js');
    const { ctx } = D.elevationProbe;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 210;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const actors = new Set(),
      wings = new Set();
    let poses = 0;
    const test = (pass, message) => {
      if (!pass) throw Error(message);
    };
    function paint(actor, t, slot = null, award = 0) {
      const cue = slot === null ? null : { age: 0.109, slot, aim: actor.face, close: true, weapon: actor.look.mainhand.weapon };
      const rig = gesture(actor, t, actor.face - 0.48, false, cue);
      for (const [key, v] of Object.entries(rig)) if (typeof v === 'number') test(Number.isFinite(v), 'Invalid pose: ' + key);
      const leg = legChain({ a: actor, rig, t, fem: false, breadth: 1, height: 1, turn: 1 }, 1);
      test(Object.values(leg).every(Number.isFinite), 'Invalid knee or ankle');
      g.clearRect(0, 0, 256, 210);
      g.save();
      g.translate(128, 120);
      paintHero(g, actor, t, actor.face - 0.48, false, cue, award);
      g.restore();
      test(g.getTransform().isIdentity && g.globalAlpha === 1, 'Pose leaked a transform or alpha');
      poses++;
      const pixels = g.getImageData(0, 0, 256, 210).data;
      let visible = 0,
        min = 256,
        max = 0,
        h = 1;
      for (let i = 3; i < pixels.length; i += 4)
        if (pixels[i] > 100) {
          const x = (i >> 2) % 256;
          min = Math.min(x, min);
          max = Math.max(x, max);
          visible++;
          h = (Math.imul(h, 33) ^ pixels[i - 2] ^ i) >>> 0;
        }
      test(
        visible > 550 && min > 1 && max < 254,
        'Blank or cropped pose ' + [actor.classId, actor.raceId, slot, min, max, visible],
      );
      return { h, width: max - min };
    }
    const weapons = {
      ranger: 'bow',
      warrior: 'hammer',
      mage: 'staff',
      shadowstalker: 'knives',
      necromancer: 'skull',
      hemomancer: 'chalice',
    };
    for (const raceId in RACE_DEFS) {
      for (const classId in CLASS_DEFS) {
        for (const bodyId of ['female', 'male']) {
          const actor = {
            ...player,
            raceId,
            classId,
            bodyId,
            walkBlend: 0,
            walkCycle: 0,
            face: 0.2,
            look: { mainhand: { weapon: weapons[classId], id: 'gear_test' } },
          };
          actors.add(paint(actor, 2).h);
          actor.walkBlend = 1;
          for (let slot = 0; slot < 8; slot++) {
            actor.x += 7;
            actor.y += 3;
            actor.walkCycle += 1.07;
            actor.face = slot * 0.75;
            paint(actor, 2.1 + 0.04 * slot, slot);
          }
          actor.fallT = 0.48;
          paint(actor, 2.52);
        }
      }
      const a = { ...player, raceId, classId: 'warrior', face: 0.21, walkCycle: 0, walkBlend: 0 };
      const folded = paint(a, 4, null, 1);
      a.alt = 1;
      a.flying = true;
      const beat = paint(a, 4.12, null, 1);
      const next = paint(a, 4.26, null, 1);
      test(beat.width > folded.width + 22 && beat.h !== next.h, 'Missing wing extension for ' + raceId);
      wings.add(beat.h);
    }
    const actor = { ...player, face: 0, classId: 'ranger', walkBlend: 1, walkCycle: 3 };
    gesture(actor, 4, 0, false, null);
    actor.x -= 8;
    actor.hp -= 14;
    const reaction = gesture(actor, 4.05, 0, false, null);
    test(reaction.hit > 0 && reaction.dx < 0, 'No recoil or backward strafe');
    actor.tp = (actor.tp || 0) + 1;
    test(gesture(actor, 4.1, 0, false, null).hit === 0, 'A teleport retained the recoil');
    const ranger = { ...actor, bowAt: 4, bowAim: 0 };
    test(
      gesture(ranger, 4.105, 0, false, null).bow.pull > 0.88 && gesture(ranger, 4.165, 0, false, null).bow.burst > 0,
      'Draw must precede release',
    );
    D.step(1 / 60, 2);
    slots[0].progress.skyborne = true;
    ctx.save();
    ctx.resetTransform();
    const draw = (fn) => {
      ctx.clearRect(0, 0, 300, 270);
      ctx.save();
      ctx.translate(145, 145);
      fn();
      ctx.restore();
      test(ctx.getTransform().isIdentity && ctx.globalAlpha === 1, 'Creature pose leaked state');
      const data = ctx.getImageData(0, 0, 300, 270).data;
      let hash = 1;
      for (let i = 0; i < data.length; i += 4) hash = (Math.imul(hash, 33) ^ data[i]) >>> 0;
      return hash;
    };
    const hero = () => {
      ctx.translate(-player.x, -player.y);
      drawOrigin();
    };
    player.alt = 0.85;
    player.flying = true;
    const on = draw(hero);
    frontSettings.wings = false;
    test(
      on !== draw(hero) && player.alt === 0.85 && player.flying && slots[0].progress.skyborne,
      'Cosmetic switch altered flight or left wings visible',
    );
    frontSettings.wings = true;
    const asleep = draw(() => drawWildling({ kind: 'stalker', x: 0, y: 0, hp: 10, max: 10, r: 18, roost: true }));
    test(asleep !== draw(() => drawWildling({ kind: 'stalker', x: 0, y: 0, hp: 10, max: 10, r: 18 })), 'Missing sleeping pose');
    for (const vendor of ['smith', 'books', 'alchemist', 'stable']) draw(() => drawPerson({ x: 0, y: 0, name: vendor, vendor }));
    for (const act of ['sleep', 'walk', 'swipe', 'shoulder'])
      draw(() => drawBear({ x: 0, y: 0, face: 0, act, anim: 0.64, actT: 0.35, actFor: 0.84 }, 0.7, LOOKS.mother));
    const mounts = new Set(Object.values(MOUNTS).map((m) => m.look));
    mounts.add('grave'); // Undead cavalry ride their own skeletal horse.
    for (const kind of mounts)
      test(
        draw(() => paintHorse(kind, 3, 0.9, false, 1.4)) !== draw(() => paintHorse(kind, 3, 0.9, false, 3.1)),
        'Immobile mount ' + kind,
      );
    ctx.restore();
    return { poses, actors: actors.size, wings: wings.size, mounts: mounts.size };
  });
  assert.equal(result.actors, 72);
  assert.equal(result.wings, 6);
  assert.ok(result.mounts >= 10);
  assert.deepEqual(errors, []);
  console.log('Distinct bodies, grounded and airborne wings, all cast tracks, recoil, roosts and mount gaits', result);
} finally {
  await browser.close();
}
