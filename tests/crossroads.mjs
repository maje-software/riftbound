// Full combat ledger, one-time starter rewards, travel and both phases of the rotating road encounter.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign, takePicture } from './browser.mjs';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=warrior]');
  await p.click('[data-race=human]');
  await p.click('[data-class=warrior]');
  await startCampaign(p);
  const snap = (id) => takePicture(p, 'xr-' + id);
  const log = await p.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { state, localSlot: s, player: a, slots } = await import('/src/core/state.js');
    const { shapes, shape, incomingShape } = await import('/src/combat/shapes.js');
    const { enemies } = await import('/src/world/map.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { waypoints } = await import('/src/world/waypoints.js');
    const { inStartingZone } = await import('/src/world/dawnGate.js');
    const { attune } = await import('/src/encounters/frontier.js');
    const { cast } = await import('/src/player/spells.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const { road, roadFight: f } = await import('/src/encounters/roadwatch.js');
    const { interact, interactHint } = await import('/src/player/interact.js');
    const { closeShop, buyOffer } = await import('/src/items/shop.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { story, finish, BOOK } = await import('/src/quests/journey.js');
    const { renderRecap } = await import('/src/ui/recap.js');
    const { refreshMeter } = await import('/src/ui/meter.js');
    const { setHudNextAt } = await import('/src/ui/hud.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    function view(x, y) {
      D.teleport(x, y);
      followPlayer();
      setHudNextAt(0);
      D.step(1 / 60, 2);
      D.render();
    }
    const members = () => enemies.filter((e) => e.roadwatch && e.hp > 0);
    const kill = () => {
      for (const e of members()) {
        e.hp = 0;
        defeatEnemy(e);
      }
    };
    Object.assign(window, {
      X: {
        D,
        s,
        state,
        a,
        road,
        f,
        view,
        interact,
        interactHint,
        closeShop,
        buyOffer,
        check,
        members,
        kill,
        hurtPlayer,
        renderRecap,
      },
    });
    D.step(1 / 60, 3);
    const start = { x: a.x, y: a.y };
    shape({ ...start, kind: 'circle', warns: true, r: 58, delay: 0.65, damage: 42 });
    check(incomingShape()?.left === 0.65, 'No personal raid warning');
    view(a.x, a.y);
    shapes.length = 0;
    shape({ ...start, kind: 'donut', warns: true, r0: 80, r: 170, delay: 0.6, damage: 37 });
    check(!incomingShape(), 'Warning inside a safe centre');
    shapes.length = 0;
    const starters = BOOK.filter((q) => q.reward?.firstWeapon);
    check(starters.length === 6, 'Expected 6 starter quests');
    for (const q of starters.slice(0, 2)) {
      story().on[q.id] = { step: q.steps.length };
      check(finish(q) && !finish(q), 'Quest duplicated');
    }
    check(s.bag.filter((i) => i.name === 'Watchman’s Hew' && i.bound === 'warrior').length === 1, 'Wrong starter reward');
    for (const w of waypoints.filter((w) => !s.progress.waypoints.includes(w.id)).slice(0, 2)) {
      D.teleport(w.x, w.y);
      attune(w);
    }
    check(s.bag.filter((i) => i.name === 'Waystone Compass').length === 1, 'Waypoint bonus');
    D.teleport(start.x, start.y);
    enemies.length = 0;
    (await import('/tests/veteran.mjs')).veteranKit();
    const hp = a.hp;
    cast(3);
    hurtPlayer(40, 0, 0, 'Test blow');
    check(a.hp > hp - 15 && a.riposteUntil > state.time, 'parry');
    cast(0);
    check(a.riposteUntil > state.time, 'miss consumed riposte');
    state.skillCooldowns[0] = 0;
    enemies.push(setSupport({ x: a.x + 58, y: a.y, hp: 1e5, max: 1e5, kind: 'practice', practice: true, received: 0, r: 20 }));
    cast(0);
    check(!a.riposteUntil && s.breakdown.counter > 0 && a.combatTotal === s.breakdown.counter, 'riposte accounting');
    refreshMeter({ meter: true });
    document.querySelector('#damageMeter').click();
    refreshMeter({ meter: true });
    check(document.querySelector('#damageMeter').textContent.includes('Riposte'), 'meter drilldown');
    enemies.length = 0;
    state.time = 17;
    f.update(1 / 60);
    check(inStartingZone(a.x, a.y) && road.phase === 'waiting' && !road.turn && !members().length, 'Starter road event');
    const outside = waypoints.find((w) => w.id === 'forest');
    D.teleport(outside.x, outside.y);
    state.time = road.next + 1;
    f.update(1 / 60);
    check(road.phase === 'offer', 'First visit failed ' + JSON.stringify(road));
    check(!inStartingZone(road.x, road.y, 600), 'Bell too close to a starter ward');
    view(road.cartX, road.cartY + 57);
    return [a.classId, road.place, road.x, road.y, road.cartX, road.cartY, interactHint()];
  });
  console.log(log);
  await p.evaluate(() => {
    const { s, road, f, view, check } = X;
    // Ada’s cart is switched off (ADA_COMES in roadwatch.js), so by day the bell comes without a merchant.
    check(!road.vendor && !f.hint(), 'A merchant came by day ' + JSON.stringify(road));
    s.lootState.coins = 100;
    view(road.x, road.y + 50);
  });
  await snap('bell');
  await p.evaluate(async () => {
    const { fieldLoot, takeNearby } = await import('/src/items/field.js');
    const { D, s, state, road, f, view, interact, check, members, kill, closeShop, buyOffer } = X;
    interact();
    check(road.phase === 'live', 'Defence did not start');
    for (let n = 1; n <= 3; n++) {
      check(road.wave === n && members().length > 0, 'Missing wave ' + n);
      D.step(1 / 60, 12);
      D.render();
      kill();
      if (n < 3) {
        state.time += 4.1;
        f.update(1 / 60);
      }
    }
    check(road.phase === 'won' && s.progress.roadWins === 1, 'Defence incomplete');
    const knot = fieldLoot().find((d) => d.item?.name === 'Bellkeeper’s Knot');
    check(knot && !s.bag.some((i) => i.name === 'Bellkeeper’s Knot'), 'Missing ring drop');
    D.teleport(knot.x, knot.y);
    check(takeNearby(), 'Road prize unreachable');
    state.time = road.deadline + 1;
    f.update();
    state.time = road.next + 1;
    f.update();
    check(road.mode === 'hunt' && members()[0]?.route?.length > 1, 'Missing mounted patrol ' + JSON.stringify(road));
    view(road.cartX, road.cartY + 53);
    interact();
    check(state.shopOpen === 'nightcart', 'Night market unavailable');
    buyOffer(0);
    check(
      s.bag.some((i) => i.name === 'Lamplighter’s Buckler'),
      'Night market purchase',
    );
    closeShop();
    const rider = members()[0];
    view(rider.x, rider.y + 110);
  });
  await snap('hunt');
  const recap = await p.evaluate(async () => {
    const { D, s, a, road, f, view, check, state, kill, hurtPlayer, renderRecap } = X;
    kill();
    const { fieldLoot } = await import('/src/items/field.js');
    check(!fieldLoot().some((d) => d.item?.name === 'Bellkeeper’s Knot'), 'Duplicate dropped ring');
    check(s.progress.roadWins === 2 && s.bag.filter((i) => i.name === 'Bellkeeper’s Knot').length === 1, 'Duplicated ring');
    for (const [name, raw] of [
      ['Ash', 5],
      ['Frost', 10],
      ['Bell strike', 5000],
    ]) {
      state.time += 0.6;
      hurtPlayer(raw, 0, 0, name);
    }
    renderRecap();
    D.render();
    check(state.dead && s.recap.hits.map((h) => h.name).join('/') === 'Ash/Frost/Bell strike', 'Wrong last three hits');
    return document.querySelector('#deathRecap').innerText;
  });
  assert.match(recap, /Bell strike/);
  assert.match(recap, /Return point/i);
  await snap('death');
  assert.deepEqual(errors, []);
  console.log('Counter, damage breakdown, starter weapon, compass, trade, defence, patrol, rewards and death recap passed.');
} finally {
  await b.close();
}
