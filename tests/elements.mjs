// Combat integration: weather, surface rules, cross-player status ownership and bounded elemental chains.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=mage]');
  await p.click('[data-class=mage]');
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    (await import('/tests/veteran.mjs')).veteranKit();
    const D = window.__riftboundDebug;
    const { state, player, asPlayer, slots, frostNovaFx, projectiles, stormZones } = await import('/src/core/state.js');
    const { enemies, cows } = await import('/src/world/map.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { bridges, rivers } = await import('/src/world/rivers.js');
    const { regionAt } = await import('/src/world/regions.js');
    const { elementHit, soak, conductive } = await import('/src/combat/elements.js');
    const { groundPoint } = await import('/src/combat/altitude.js');
    const { pruneEnt } = await import('/src/net/replication.js');
    const { mage } = await import('/src/player/abilities/mage.js');
    const { ranger } = await import('/src/player/abilities/ranger.js');
    const { warrior } = await import('/src/player/abilities/warrior.js');
    const { updateZones } = await import('/src/player/zones.js');
    const { updateProjectile } = await import('/src/player/spells.js');
    const { updateAfflictions } = await import('/src/player/strike.js');
    const { statTotals } = await import('/src/player/progress.js');
    const check = (ok, label) => {
      if (!ok) throw new Error(label);
    };
    D.step(1 / 60, 7);
    D.addPlayer('Stormrider');
    cows.length = 0;
    const origin = groundPoint(player.x, player.y, player);
    const make = (dx, dy = 0) => ({
      ...groundPoint(origin.x + dx, origin.y + dy, origin),
      hp: 500,
      max: 500,
      practice: true,
      received: 0,
      r: 14,
    });
    const a = make(65),
      b = make(65, 85),
      c = make(65, -92),
      d = make(182),
      dry = make(65, 71),
      friend = { ...make(85), friend: true };
    enemies.splice(0, enemies.length, a, b, c, d, dry, friend);
    const args = { tal: [0, 0, 0], power: 1, at: a };
    const count = (style) => frostNovaFx.filter((f) => f.style === style).length;
    // The caster can prepare a target another party member finishes.
    mage[1](args);
    check(a.rimeUntil === state.time + 4 && !friend.rimeUntil, 'Deep Freeze failed to prime hostile targets only');
    check(pruneEnt(a).rimeUntil > state.time, 'Rime missing from peer snapshot');
    const localDamage = player.combatTotal;
    asPlayer(slots[1], () => {
      Object.assign(slots[1].avatar, origin);
      warrior[1]({ ...args, dx: 1, dy: 0 });
    });
    updateZones(0.1);
    check(!a.rimeUntil && count('shatter') === 1, 'Earthshatter failed to consume Rime once');
    check(
      player.combatTotal === localDamage && slots[1].avatar.combatTotal >= 40.5,
      'shatter credited to the wrong party member',
    );
    stormZones.length = 0;
    mage[1](args);
    mage[2](args);
    updateZones(0.9);
    check(count('steam') > 0 && !a.rimeUntil && !a.emberUntil && conductive(a), 'Meteor did not melt Rime into steam');
    stormZones.length = 0;
    state.time += 5;
    check(!conductive(a), 'expired Steam still conducts');
    elementHit(a, 1, 0, 'fire');
    check(a.emberUntil > state.time, 'fire failed to prime target');
    elementHit(a, 1, 0, 'frost');
    check(!a.emberUntil && conductive(a) && conductive(b), 'reverse thermal combination failed');
    state.time += 5;
    ranger[1](args);
    updateZones(0.1);
    check(conductive(a) && conductive(b) && !friend.soakedUntil, 'Rain of Arrows failed to soak its targets');
    stormZones.length = 0;
    soak(a, 10);
    soak(a, 1);
    check(a.soakedUntil === state.time + 10 && pruneEnt(a).soakedUntil > state.time, 'storm duration shortened or missing');
    dry.soakedUntil = 0;
    const initial = enemies.map((e) => e.received);
    player.face = 0;
    mage[0](args);
    const shot = projectiles.at(-1);
    updateProjectile(shot, 0.1);
    check(shot.life <= 0 && count('conduction') === 2, 'Arcane Bolt should conduct exactly twice');
    const delta = enemies.map((e, i) => e.received - initial[i]);
    const validDamage = (actual, amount) => {
      const ratio = actual / (amount * (1 + statTotals().damage / 100));
      return Math.abs(ratio - 1) < 0.0001 || Math.abs(ratio - 1.6) < 0.0001;
    };
    check(validDamage(delta[0], shot.damage * 1.15), 'incorrect primary damage ' + delta);
    for (const n of [1, 2]) check(validDamage(delta[n], shot.damage * 0.45), 'incorrect chain damage ' + delta);
    check(
      delta.slice(3).every((v) => v === 0),
      'chain hit extra targets ' + delta,
    );
    const cast = {};
    for (const e of [a, b, c, d]) elementHit(e, 12, 0, 'lightning', 'ult', cast);
    check(count('conduction') === 4, 'an AoE recursively triggered extra lightning');
    elementHit(b, 1, 0, 'frost');
    elementHit(c, 1, 0, 'fire');
    for (const f of frostNovaFx) f.age = f.duration * 0.4;
    D.render();
    const water = rivers[1].points.find(conductive);
    check(!!water, 'no conducting river water');
    check(!bridges.some(conductive), 'bridge conducts');
    const lava = rivers[0].points.find((p) => regionAt(p.x, p.y).id === 'cinder');
    check(lava && !conductive(lava), 'lava conducts');
    b.hp = 0;
    updateAfflictions(0.01);
    check(!b.rimeUntil && !b.soakedUntil, 'dead enemy retained a status');
    // Two soaking wet targets at the same map coordinate, separated by a solid bridge deck.
    const upper = setSupport({ ...make(0), x: 68057, y: 39388 }, 'bridge');
    const lower = setSupport({ ...make(0), x: 68057, y: 39388 }, 'strand');
    enemies.splice(0, enemies.length, upper, lower);
    soak(upper);
    soak(lower);
    elementHit(upper, 100, 0, 'lightning');
    check(upper.received > 0 && !lower.received, 'chain crossed the deck');
    lower.soakedUntil = 0;
    elementHit(upper, 1, 0, 'frost');
    elementHit(upper, 1, 0, 'fire');
    check(!lower.soakedUntil, 'steam crossed the deck');
    // Cold Snap reaches past an upgraded Deep Freeze. The outer band stuns without dealing bonus damage.
    const { skills } = await import('/src/core/state.js');
    const { cast: castSkill } = await import('/src/player/spells.js');
    D.teleport(68040, 39400);
    setSupport(player, 'bridge');
    const [inner, outer, far] = [213, 261, 302].map((dx) => setSupport({ ...make(0), x: player.x + dx, y: player.y }, 'bridge'));
    enemies.splice(0, enemies.length, inner, outer, far, lower);
    skills[1].talents = [3, 0, 0];
    skills[1].path = 1;
    castSkill(1);
    check(inner.received > 0 && inner.stun === 2.4, 'Cold Snap did not hold the whole upgraded radius');
    check(!outer.received && outer.stun === 2.4 && !far.stun && !lower.stun, 'Cold Snap outer band or deck clearance');
    return { arcs: count('conduction'), steam: count('steam'), shatters: count('shatter') };
  });
  assert.deepEqual(errors, []);
  console.log('Elemental combat OK', result);
} finally {
  await browser.close();
}
