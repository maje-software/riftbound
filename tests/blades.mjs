// Verify that close attacks, stealth, practice targets and the Ranger pack work across two floors.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const id of ['warrior', 'shadowstalker']) {
    await page.goto(base + '?manual=1&seed=4882');
    const button = '[data-class="' + id + '"]';
    await page.waitForSelector(button);
    await page.click(button);
    await startCampaign(page);
    await page.evaluate(async (id) => {
      (await import('/tests/veteran.mjs')).veteranKit();
      const D = window.__riftboundDebug;
      const { player: a, state, input, skills, projectiles, stormZones, frostNovaFx } = await import('/src/core/state.js');
      const { enemies, cows } = await import('/src/world/map.js');
      const { setSupport } = await import('/src/world/elevation.js');
      const { applyActions } = await import('/src/core/actions.js');
      const { flushEvents } = await import('/src/ui/applyEvents.js');
      const { castPose } = await import('/src/render/performance.js');
      const { updateZones } = await import('/src/player/zones.js');
      const { updateProjectile } = await import('/src/player/spells.js');
      const { edges } = await import('/src/player/abilities/shadowstalker.js');
      const { drawAbilityFx, drawZones } = await import('/src/render/abilities.js');
      const check = (ok, what) => {
        if (!ok) throw Error(id + ' · ' + what);
      };
      D.step(1 / 60, 4);
      check(a.classId === id, 'character selection');
      D.teleport(68040, 39400);
      setSupport(a, 'bridge');
      enemies.length = cows.length = 0;
      a.energy = 88;
      const pose = () => castPose(a, state.time);
      const flash = (style) => frostNovaFx.findLast((f) => f.style === style);
      const foe = (dx, floor = 'bridge') => {
        const target = setSupport({ x: a.x + dx, y: a.y, kind: 'slime', r: 15, hp: 5000, max: 5000, level: 1 }, floor);
        enemies.push(target);
        return target;
      };
      const below = foe(70, 'strand');
      check(a.z === 120 && below.z === 0, 'bridge fixture');
      const cd = state.skillCooldowns;
      // Advance only the ability under test, keeping enemy AI and energy regeneration out of assertions.
      function cast(slot, dx = 75) {
        D.aim(a.x + dx, a.y);
        state.input = { keys: {}, aimX: input.aimX, aimY: input.aimY };
        D.cast(slot);
        applyActions();
        flushEvents();
      }
      function primary(dx) {
        cd[0] = 0;
        cast(0, dx);
        check(cd[0] > 0 && pose()?.slot === 0, 'confirmed primary attack cue');
      }
      if (id === 'warrior') {
        const front = foe(87),
          rear = foe(-134),
          far = foe(199);
        primary();
        check(front.hp < front.max && rear.hp === rear.max && a.combo === 1, 'frontal swing');
        primary();
        check(a.combo === 2 && !pose().finisher && rear.hp === rear.max, 'second swing');
        const before = a.energy;
        primary();
        check(pose().finisher && flash('cleave')?.finisher && a.combo === 0, 'third swing pose and flash');
        check(rear.hp < rear.max && rear.stun > 0 && far.hp === far.max, 'circular finisher reach');
        check(projectiles.length === 0 && a.energy > before - skills[0].cost, 'finisher refund and no sword wave');
        cast(1);
        const z = stormZones.find((z) => z.style === 'quake');
        check(z?.reach === 128 && z.done === 0, 'Earthshatter range');
        const first = foe(32),
          second = foe(160);
        updateZones(0.07);
        check(z.done === 1 && first.hp < first.max && second.hp === second.max, 'first eruption');
        const hp = front.hp;
        updateZones(0.1);
        check(z.done === 2 && second.hp < second.max && front.hp === hp, 'second eruption without a double hit');
        updateZones(0.3);
        check(z.done === 2 && far.hp === far.max, 'no third eruption');
        primary();
        primary();
        state.time += 3.1;
        primary();
        check(!pose().finisher && a.combo === 1, 'expired combo starts again');
      } else {
        const before = a.energy;
        cast(4);
        check(a.energy === before && !cd[4] && !pose(), 'blocked Death Mark spent resources or played an animation');
        const ranged = foe(201);
        primary(201);
        check(projectiles.length === 3 && edges() === 0 && !pose().close, 'ranged volley grants no Edges before contact');
        for (let i = 0; i < 23; i++) for (const p of projectiles) if (p.life > 0) updateProjectile(p, 1 / 60);
        check(edges() === 1 && ranged.hp < ranged.max, 'centre blade grants one Edge on impact');
        projectiles.length = 0;
        const near = foe(75);
        primary();
        check(pose().close && near.hp < near.max && edges() === 3 && !projectiles.length, 'melee grants two Edges');
        check(!flash('ambush').empowered, 'unstealthed opener');
        cast(1);
        check(a.stealthUntil > state.time && cd[1] > 0, 'smoke grants stealth');
        primary();
        check(flash('ambush').empowered && edges() === 5 && !a.opener && !a.stealthUntil, 'stealth consumed and Edges capped');
        cast(2);
        check(near.poison?.left > 0, 'Fan of Knives poisons nearby enemies');
        a.hp = a.max * 0.35;
        const hp = near.hp;
        cast(3);
        check(
          a.hp > a.max * 0.35 && near.hp < hp && a.leechUntil > state.time && a.frenzyUntil > state.time,
          'Recall heals and hits',
        );
        check(
          flash('siphon')?.to.length === 2 && flash('siphon').to.every((p) => p[2] === 120),
          'Recall links only visible enemies',
        );
        near.hp = 1;
        const energy = a.energy;
        cast(4);
        check(flash('reap')?.points === 5 && flash('reap').execute && edges() === 0, 'execute consumes Edges');
        check(near.hp === 0 && cd[4] > 0 && cd[1] === 0 && a.energy > energy, 'kill refunds energy and resets Smoke Bomb');
        check(a.opener && a.stealthUntil > state.time && pose()?.slot === 4, 'Death Mark prepares an ambush');
        foe(64);
        primary();
        check(edges() === 3 && flash('ambush').empowered, 'stealthed melee grants three Edges');
        state.time += 10.1;
        check(edges() === 0, 'Edges expire');
      }
      check(below.hp === below.max, 'damage crossed bridge floor');
      check(!castPose(a, state.time + 1.2), 'stale cast pose');
      for (const k of [0.12, 0.42, 0.72, 0.94]) {
        for (const f of frostNovaFx) f.age = f.duration * k;
        drawAbilityFx(() => true);
        drawZones(() => true);
      }
    }, id);
  }
  await page.goto(base + '?manual=1&seed=4882');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  await page.evaluate(async () => {
    (await import('/tests/veteran.mjs')).veteranKit();
    const D = window.__riftboundDebug;
    const { minions, skills, state, player } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { toggleTargets } = await import('/src/debug/practice.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { cast } = await import('/src/player/spells.js');
    D.step(1 / 60, 3);
    D.teleport(68040, 39400);
    setSupport(player, 'bridge');
    enemies.length = 0;
    toggleTargets();
    if (enemies.length !== 3 || !enemies.every((e) => e.practice && e.z === 120)) throw Error('target positions');
    skills[2].talents[2] = 1;
    cast(2);
    D.step(1 / 60, 120);
    if (minions.length !== 2 || !enemies.some((o) => o.received > 0 && o.hp === o.max))
      throw Error('second wolf or practice damage');
    const ids = minions.map((m) => m.id);
    state.skillCooldowns[2] = 0;
    cast(2);
    if (!minions.every((m, i) => m.id === ids[i] && m.hunt === 4 && m.life >= 40)) throw Error('pack rally');
    D.render();
    D.step(1 / 60, 250);
    if (minions.some((m) => m.hunt > 0)) throw Error('rally timeout');
    // After refunding Second Wolf, a rally can renew only one wolf. Storm of Talons keeps its own companion.
    const { summon } = await import('/src/player/minions.js');
    summon('wolf', 'talons', 1, 12, 15, 4);
    skills[2].talents[2] = 0;
    state.skillCooldowns[2] = 0;
    player.energy = 100;
    cast(2);
    D.step(1 / 60, 1);
    const pack = minions.filter((m) => m.source === 'pack');
    if (pack.length !== 1 || pack[0].id !== ids[0] || pack[0].hunt <= 0) throw Error('extra wolf renewed after refund');
    if (!minions.some((m) => m.source === 'talons' && m.life > 11 && m.life < 12)) throw Error('rally changed ultimate wolf');
    toggleTargets();
    if (enemies.length) throw Error('target cleanup');
  });
  assert.deepEqual(errors, []);
  console.log('Warrior combo, Earthshatter, Shadowstalker Edges, stealth, Recall, Death Mark and cast cues passed.');
} finally {
  await browser.close();
}
