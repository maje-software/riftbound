// Host event schedule, accessible lanes, contribution, wipe, pinning, rewards and weather.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
const errors = [];
try {
  const p = await browser.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=ranger]');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  await p.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { breach: b, breachFight: f, readSeal, writeSeal } = await import('/src/encounters/breach.js');
    const { campaignData } = await import('/src/save/campaign.js');
    const { titan: t } = await import('/src/encounters/titan.js');
    const { state, player } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { refugeAt } = await import('/src/world/refuges.js');
    const { waypoints } = await import('/src/world/waypoints.js');
    const { inStartingZone } = await import('/src/world/dawnGate.js');
    const { pin } = await import('/src/render/minimap.js');
    const { updateSignal } = await import('/src/ui/signal.js');
    const { fieldLoot } = await import('/src/items/field.js');
    const { dealSpellDamage, defeatEnemy } = await import('/src/player/combat.js');
    const card = document.querySelector('#breachCard');
    const check = (ok, what) => {
      if (!ok) throw Error(what + ' ' + JSON.stringify(b).slice(0, 550));
    };
    const step = (n = 1) => D.step(1 / 30, n);
    const next = (type) => {
      check(b.mode === 'idle', 'expected idle');
      for (let i = 0; i < 15 && b.mode === 'idle'; i++) {
        b.next = state.time;
        step();
      }
      check(b.mode === 'warning' && b.type === type, 'no event ' + type);
      check(!inStartingZone(b.x, b.y, 700), 'crisis too near a starter ward');
      check(!D.collides(b.x, b.y, 55) && !refugeAt(b.x, b.y, 330), 'dangerous location');
      check(
        b.nodes.every((n) => !D.collides(n.x, n.y, 30) && !refugeAt(n.x, n.y, 74)),
        'blocked objective',
      );
      D.teleport(b.x, b.y + 35);
      player.inv = 100;
      step(8);
      D.zoomNow();
      b.remaining = 0.01;
      step(4);
      D.render();
      check(b.mode === 'active', 'activation');
    };
    step(2);
    check(card.hidden, 'card before warning');
    // The Broken Seal rests for 45 minutes of play, also at the start of a new world. Its turn stays empty.
    state.time = 50;
    step();
    const home = { x: player.x, y: player.y };
    check(inStartingZone(home.x, home.y) && b.mode === 'idle' && b.serial === 0, 'starter ward consumed an event');
    const outside = waypoints.find((w) => w.id === 'forest');
    D.teleport(outside.x, outside.y);
    state.time = b.next;
    step();
    check(b.mode === 'idle' && b.serial === 1 && b.next > state.time + 120, 'the Broken Seal opened a new world');
    for (const junk of [undefined, null, -1, '0', 1e9]) {
      readSeal(junk);
      check(writeSeal() === 45 * 60, 'no full rest after ' + junk);
    }
    readSeal(0);
    Object.assign(b, { serial: 0, next: state.time });
    for (let i = 0; i < 12 && b.mode === 'idle'; i++) {
      step();
      state.time += 3;
    }
    check(b.mode === 'warning' && b.nodes.length === 3 && b.type === 'rift', 'first event');
    check(campaignData().seal === 45 * 60, 'the save does not know about the Broken Seal');
    step(2);
    D.render();
    updateSignal();
    check(!card.hidden && card.offsetWidth > 100 && f.marks().length === 1, 'missing UI');
    card.click();
    check(pin.at?.signal === 1, 'failed to pin');
    const start = { x: player.x, y: player.y };
    D.teleport(home.x, home.y);
    updateSignal();
    card.click();
    check(!pin.at && card.hidden && !f.marks().length, 'signal leaked inside starter ward');
    D.teleport(start.x, start.y);
    updateSignal();
    card.click();
    check(!card.hidden && pin.at?.signal === 1, 'signal did not return outside the ward');
    D.teleport(start.x, start.y + D.DEEP);
    updateSignal();
    check(!pin.at && card.hidden && !f.marks().length, 'signal leaked underground');
    D.teleport(b.x, b.y + 45);
    player.inv = 120;
    b.remaining = 0.01;
    player.bladeTick = 120; // Observe an untouched wave without a passive melee swing.
    step(44);
    D.zoomNow();
    D.render();
    (await import('/src/ui/mapFrame.js')).mapFrame();
    const wave = () => enemies.filter((e) => f.owns(e) && e.hp > 0);
    check(wave().length === 3 && b.marks.length, 'no wave or pulse');
    Object.assign(window, {
      scenario: {
        b,
        t,
        f,
        D,
        wave,
        fieldLoot,
        card,
        check,
        step,
        next,
        start,
        player,
        enemies,
        state,
        pin,
        updateSignal,
        dealSpellDamage,
        defeatEnemy,
        readSeal,
      },
    });
  });
  if (process.env.SHATTER_SHOT) await p.screenshot({ path: process.env.SHATTER_SHOT });
  const summary = await p.evaluate(() => {
    const {
      b,
      t,
      f,
      D,
      wave,
      fieldLoot,
      card,
      check,
      step,
      next,
      start,
      player,
      enemies,
      state,
      pin,
      updateSignal,
      dealSpellDamage,
      defeatEnemy,
      readSeal,
    } = scenario;
    const kill = () => {
      for (const e of wave()) {
        dealSpellDamage(e, 10000, 0);
        defeatEnemy(e);
      }
    };
    const dropped = () => fieldLoot().filter((d) => ['Last Keeper’s Signet', 'Cinderwake Bell'].includes(d.item?.name)).length;
    // Permit the first wave through, defend the rest, and check one personal floor item.
    for (let i = 0; i < 120 && b.mode === 'active'; i++) {
      if (b.wave > 1) kill();
      f.update(0.5);
      for (const e of wave()) f.updateMob(e, 0.5);
    }
    check(b.mode === 'won' && b.nodes.every((n) => n.charge === 0.75 && n.sealed) && dropped() === 1, 'rift result');
    f.update(10);
    D.teleport(start.x, start.y);
    next('fire');
    player.alt = 1;
    D.teleport(b.nodes[0].x, b.nodes[0].y);
    f.update(0.2);
    check(b.nodes[0].charge === 0, 'flying sealed a vent');
    player.alt = 0;
    for (const n of b.nodes) {
      D.teleport(n.x, n.y);
      step(32);
      D.teleport(b.x, b.y);
      step(4);
      check(n.charge > 0.25 && !n.sealed, 'partial progress reset');
      D.teleport(n.x, n.y);
      step(65);
      check(n.sealed, 'no quench');
    }
    check(b.mode === 'won' && dropped() === 2 && !wave().length && !b.marks.length, 'fire result');
    f.update(10);
    D.teleport(start.x, start.y);
    next('storm');
    card.click();
    step(54);
    updateSignal();
    check(t.mode === 'hunt' && pin.at?.x === t.x && pin.at?.y === t.y, 'roaming pin');
    const boss = enemies.find((e) => e.kind === 'riftTitan');
    check(boss.soakedUntil > state.time, 'storm does not drench');
    b.remaining = 0.01;
    step();
    check(b.mode === 'active', 'despawn during combat');
    dealSpellDamage(boss, 1e6, 0);
    defeatEnemy(boss);
    step();
    updateSignal();
    check(b.mode === 'won' && !pin.at && fieldLoot().some((d) => d.item?.name === "Stormbreaker's Coil"), 'titan result');
    f.update(10);
    D.teleport(start.x, start.y);
    const turn = b.serial;
    b.next = state.time;
    step();
    check(b.mode === 'idle' && b.serial === turn + 1, 'the Broken Seal came again within its rest');
    b.serial = turn;
    readSeal(0);
    next('rift');
    for (let i = 0; i < 120 && b.mode === 'active'; i++) {
      f.update(0.5);
      for (const e of wave()) f.updateMob(e, 0.5);
    }
    check(b.mode === 'lost' && !wave().length && !b.marks.length && dropped() === 2, 'unattended event reward or leak');
    f.update(10);
    next('fire');
    f.reset();
    check(b.mode === 'lost' && !wave().length && !b.marks.length, 'wipe cleanup');
    return { serial: b.serial, prizes: dropped() };
  });
  assert.deepEqual(errors, []);
  console.log('Shattering passed', summary);
} finally {
  await browser.close();
}
