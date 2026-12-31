// Raid lock, waves, gates, boss cleanup, timed jumps and fatal landings on all three types of Crown platform.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on('response', (r) => {
    if (r.status() >= 400) console.error(r.status(), r.url());
  });
  await p.goto(base + '?manual&seed=12345');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    const { rooms, stairs, sea, vaults, gyreGates } = await import('/src/world/tide.js');
    const { inChasm } = await import('/src/world/chasms.js');
    const { pocketAt } = await import('/src/core/constants.js');
    const { decks } = await import('/src/world/helix.js');
    const { throne } = await import('/src/world/umbrage.js');
    const { tideFight } = await import('/src/encounters/tide.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { respawnPlayer } = await import('/src/player/death.js');
    const { shapes, tickShapes, clearShapes, shape } = await import('/src/combat/shapes.js');
    const { player, state, lootState } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { collides } = await import('/src/world/collision.js');
    const D = __riftboundDebug;
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 10;
    const tick = (n = 1) => D.step(1 / 60, n);
    const visit = (a) => {
      D.teleport(a.x, a.y);
      D.keys({});
      tick(2);
    };
    const units = () => enemies.filter((e) => e.kind === 'brine' && e.hp > 0 && e.y > 20000 && e.x > stairs.x - 880);
    const heralds = () => units().filter((e) => e.gyreGate !== undefined);
    const kill = (e) => {
      e.hp = 0;
      defeatEnemy(e);
    };
    player.godMode = true;
    visit(throne);
    tideFight.start();
    tick(2);
    check(sea.mode === 'guard', 'arrival');
    tideFight.start();
    check(near(player, throne), 'could not leave before boss');
    tick(2);
    tideFight.start();
    tick(3);
    for (const e of units()) kill(e);
    check(sea.mode === 'battle' && near(player, stairs), 'captain missing');
    D.interact();
    tick(3);
    check(near(player, stairs) && tideFight.hint().includes('SEALED'), 'combat exit not locked');
    D.render();
    kill(units()[0]);
    check(sea.stage === 1 && sea.mode === 'approach' && tideFight.hint().includes('RETURN'), 'lock outlived boss');
    visit(rooms[1]);
    // Aim between gates while counting. A stationary Ranger still deals passive weapon
    // contact damage to a herald that approaches directly into the resting weapon.
    D.aim(player.x + 100, player.y + 100);
    for (const e of units()) kill(e);
    const sister = units()[0];
    check(sister?.index === 1 && sea.crownWaveAt === state.time, 'Sister or floor cascade missing');
    check(gyreGates.length === 12 && gyreGates.every((g) => !collides(g.x, g.y, 16)), 'blocked tidegate');
    const seen = new Set(),
      circles = new Set();
    for (let i = 0; i < 42; i++) {
      tick(30);
      for (const e of heralds()) seen.add(e.gyreGate);
      for (const h of shapes) if (h.lowPulse) circles.add(h.hid);
      if (i % 8 === 5) D.render();
    }
    check(seen.size === 12 && heralds().length === 12, 'portal count ' + seen.size + ', live heralds ' + heralds().length);
    check(circles.size >= 18, 'too few circles ' + circles.size);
    check(
      heralds().some((e) => Math.hypot(e.x - e.hx, e.y - e.hy) > 450 && e.turn > 0),
      'summons failed to attack',
    );
    const gold = lootState.coins;
    let hook;
    for (let i = 0; i < 60 && !hook; i++) {
      tick(5);
      hook = shapes.find((h) => h.gyreGate !== undefined && h.age < h.delay);
    }
    check(hook?.kind === 'cone', 'herald did not telegraph a hook');
    kill(heralds().find((e) => e.gyreGate === hook.gyreGate));
    check(!shapes.includes(hook), 'a dead herald can still attack');
    tick();
    check(lootState.coins === gold && sea.stage === 1 && sea.mode === 'battle', 'herald farming or false victory');
    visit(stairs);
    tideFight.start();
    check(near(player, stairs), 'second boss allowed exit');
    visit(gyreGates[3]);
    tick(120);
    D.render();
    visit(rooms[1]);
    tick(600);
    check(heralds().length <= 12, 'summon limit exceeded');
    const interval = sea.gyreWave;
    sister.hp = 0.55 * sister.max;
    tick(218);
    check(sea.oath === 'bells' && sea.gyreWave === interval, 'gates did not pause for bell puzzle');
    const { sealSites } = await import('/src/encounters/oaths.js');
    for (const bell of sealSites()) visit(bell);
    check(sea.oath === 'exposed' && sea.gyreWave === interval, 'the bells failed to break her oath');
    tick(275);
    check(!sea.oath && sea.gyreAt > state.time, 'no warning after bells');
    sister.hp = 0.3 * sister.max;
    sister.turn = 1;
    sister.clock = 0;
    tick(1);
    check(shapes.filter((h) => h.tide === 'rift' && h.kind === 'wave').length === 2, 'low tide waves');
    kill(sister);
    tick(3);
    check(
      !units().length && !sea.gyreMask && !sea.gyreAt && !shapes.some((h) => h.tide === 'rift') && sea.stage === 2,
      'cleanup on victory',
    );
    visit(rooms[2]);
    for (const e of units()) kill(e);
    check(sea.mode === 'battle' && units()[0]?.index === 2, 'Regent missing');
    visit(stairs);
    tideFight.start();
    check(near(player, stairs), 'Regent allowed exit');
    kill(units()[0]);
    check(sea.mode === 'break', 'shatter missing');
    tideFight.start();
    check(near(player, stairs), 'escaped during shatter');
    tick(232);
    check(sea.mode === 'battle' && units()[0]?.index === 3, 'Nhal missing');
    tideFight.start();
    check(near(player, stairs), 'Nhal allowed exit');
    kill(units()[0]);
    check(sea.mode === 'clear' && tideFight.hint().includes('RETURN'), 'exit remained sealed');
    tick(2);
    check(near(player, stairs), 'thrown out by the breaking seal');
    player.godMode = false;
    player.inv = 0;
    const pulse = () =>
      shape({ kind: 'circle', x: player.x, y: player.y, damage: 12, delay: 0.01, lowPulse: true, r: 83, tide: 'rift' });
    const hp = player.hp;
    pulse();
    player.jumpT = 0.24;
    tickShapes(0.04);
    check(player.hp === hp, 'jump did not clear low pulse');
    clearShapes();
    player.jumpT = 0;
    pulse();
    tickShapes(0.04);
    check(player.hp < hp, 'red pools harmless');
    clearShapes();
    const legs = [
      { x: (rooms[0].x + rooms[1].x) / 2, y: rooms[0].y + 90 },
      { x: rooms[0].x, y: rooms[0].y + rooms[0].r - 25 },
      { x: vaults[1].x, y: vaults[1].y + vaults[1].r - 25 },
    ];
    // The southern vault and the fall beyond it used to enter the Helix pocket,
    // resetting the Crown raid. Keep the north rim of every Helix room intact too.
    for (const v of vaults)
      for (const dy of [-v.r, 0, v.r + 120]) check(pocketAt(v.x, v.y + dy) === 'rift', 'vault crossed rooms');
    for (const room of decks.flat())
      check(pocketAt(room.x, room.y - room.r) === 'helix', 'Helix crossed rooms');
    for (const start of legs) {
      sea.stage = 2;
      sea.mode = 'approach';
      visit(start);
      player.godMode = true;
      check(sea.stage === 2 && !collides(start.x, start.y, player.r), 'lost Crown floor');
      check(!inChasm(start.x, start.y) && inChasm(start.x, start.y + 60), 'invalid edge');
      D.keys({ s: true });
      tick(42);
      check(!player.fallT && !inChasm(player.x, player.y), 'walk went past rails');
      D.act({ type: 'jump' });
      tick(20);
      check(player.jumpT && inChasm(player.x, player.y), 'jump blocked on edge');
      tick(23);
      D.keys({});
      check(player.fallT > 0 && !state.dead, 'missing fall animation');
      D.render();
      tick(70);
      check(player.hp === 0 && state.dead && !state.downed, 'missed fatal fall');
      respawnPlayer();
      tick(2);
      check(player.hp > 0 && !player.fallT && !state.dead, 'respawn failed');
    }
    return { mirrors: seen.size, circles: circles.size, falls: legs.length };
  });
  assert.deepEqual(errors, []);
  console.log('Gyre and Crown passed', result);
} finally {
  await browser.close();
}
