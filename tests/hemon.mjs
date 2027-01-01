// Exercise court progress and falls. Combat balance uses real inputs in hemon-play.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (err) => {
    console.error(err.stack);
    errors.push(err.message);
  });
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('#acceptOrigin', { visible: true });
  await startCampaign(p);
  const r = await p.evaluate(async () => {
    const D = window.__riftboundDebug,
      P = D.peek(),
      { defeatEnemy } = await import('/src/player/combat.js');

    const { citadel } = await import('/src/world/citadel.js');
    const {
      ascent,
      hallAt,
      courtWall,
      court,
      ruby,
      atCourt,
      crown: c,
      servants,
      throne,
    } = await import('/src/world/bloodCourt.js');
    const { hemonFight } = await import('/src/encounters/hemon.js');
    const { archiveHall } = await import('/src/world/archive.js');
    const { startTitan } = await import('/src/encounters/titan.js');
    const { returnStone, respawnPlayer } = await import('/src/player/death.js');
    const { heroData } = await import('/src/save/hero.js');
    const { openLip } = await import('/src/world/brinks.js');
    const { state, lootState } = await import('/src/core/state.js');
    const { newHunts } = await import('/src/items/heirlooms.js');
    const a = P.player,
      pr = P.progress;
    const check = (yes, msg) => {
      if (!yes) throw Error(msg + ' ' + [a.x, a.y, a.fallT, c.mode, c.phase, hemonFight.hint()]);
    };
    // The hero can drop only from open floor. Visit every battle plan, then restore its state.
    const { archive, archivePoint } = await import('/src/world/archive.js');
    const { aerie, dens } = await import('/src/world/bellCaves.js');
    const { mawState, MAW_ARENA } = await import('/src/world/sanctuary.js');
    const { sea, rooms: crownRooms } = await import('/src/world/tide.js');
    const { rooms } = await import('/src/world/annexes.js');
    const { belfry } = await import('/src/world/belfry.js');
    const { warren } = await import('/src/world/warren.js');
    const { works } = await import('/src/world/works.js');
    const lip = (q) => openLip(q.x, q.y);
    function edge(s, fields, q) {
      const old = { ...s };
      Object.assign(s, fields);
      check(!lip(q) && lip({ x: q.x + q.r + 9, y: q.y + 71 }), 'No open lip at ' + q.name);
      Object.assign(s, old);
    }
    edge(aerie, { mode: 'hunt', den: 2 }, dens[2]);
    edge(aerie, { mode: 'hydra', den: 2, below: true }, dens[2]);
    edge(mawState, { mode: 'fight', vigil: -1 }, MAW_ARENA);
    edge(sea, { mode: 'battle', stage: 2 }, crownRooms[2]);
    edge(works, { mode: 'battle', power: 3 }, rooms.mine[1]);
    edge(warren, { mode: 'battle', stage: 2 }, rooms.warren[2]);
    edge(belfry, { mode: 'battle', stage: 2 }, rooms.belfry[2]);
    const prevMode = archive.mode;
    archive.mode = 'fight';
    check(lip(archivePoint(1115, 0)) && !lip(archivePoint(694, 258)) && !lip(archivePoint(0, 788)), 'Archive rim and solids');
    archive.mode = prevMode;
    const tick = (n) => D.step(1 / 60, n);
    const warp = (q) => {
      D.teleport(q.x, q.y);
      tick(2);
    };
    const go = (q) => {
      warp(q);
      D.interact();
      tick(4);
    };
    for (const q of [archiveHall, court]) check(!startTitan(q.x, q.y), 'Orun spawned');
    // Fixed personal stream. The first two eligible Hemon rolls are a miss and a hit.
    (pr.hunts ??= newHunts()).seed = 3;
    pr.brands = 7;
    go(citadel);
    check(pr.blackwake && !atCourt(a), 'Shroud first');
    go(citadel);
    check(atCourt(a), 'No entry');
    for (const room of ascent) {
      check(hallAt(a) === room && !c.cleared && !c.alert, 'Wrong landing');
      const guards = () => P.enemies.filter((e) => e.hp > 0 && hallAt(e) === room);
      check(guards().length >= 3 && courtWall(room.stairs.x, room.stairs.y, 14), 'Sealed stair');
      warp(room);
      tick(66);
      D.zoomNow();
      D.render();
      check(c.alert && c.marks.length && !hemonFight.hint(), 'No pressure');
      for (const e of guards()) {
        e.hp = 0;
        defeatEnemy(e);
      }
      check(c.cleared && !courtWall(room.stairs.x, room.stairs.y, 14) && !c.marks.length, 'Room clear');
      check(heroData().progress.courtSteps === room.index + 1, 'Missing checkpoint');
      warp({ x: room.x, y: room.y - 465 });
      D.keys({ w: true });
      tick(44);
      D.keys({});
      check(hemonFight.hint().includes('ASCEND'), 'Cannot walk up stair');
      D.interact();
      tick(4);
    }
    check(!hallAt(a) && c.mode === 'ready', 'No bridge');
    go(court);
    check(c.mode === 'fight' && c.phase === 1, 'No first phase');
    check(!openLip(court.x + court.r - 1, court.y) && openLip(court.x + court.r + 3, court.y), 'Lip placement');
    warp(ruby(court.r - 23, 0));
    D.keys({ d: true });
    tick(30);
    check(a.fallT > 0 && a.fallLocked, 'Walk off the dais');
    D.keys({});
    D.render();
    tick(72);
    check(state.dead, 'No fatal fall');
    respawnPlayer();
    tick(4);
    check(!state.dead && !atCourt(a) && Math.hypot(a.x - citadel.x, a.y - citadel.y) < 120, 'Retry outside');
    go(citadel);
    go(court);
    warp(ruby(366, 0));
    a.inv = 0;
    c.marks.push({ type: 'shove', x: court.x, y: court.y, age: 0, wait: 0.04, life: 0.24, r: 0, damage: 4 });
    tick(33);
    check(a.fallT > 0, 'Push over lip');
    tick(71);
    check(state.dead, 'Forced fall');
    respawnPlayer();
    tick(3);
    go(citadel);
    go(court);
    a.inv = 0;
    c.marks.push({ type: 'seal', x: a.x, y: a.y, age: 0, wait: 0.04, life: 0.21, r: 84, damage: 10, stun: 0.55 });
    const old = a.x;
    tick(6);
    D.keys({ a: true });
    tick(10);
    D.keys({});
    check(a.bloodDaze > state.time && old === a.x, 'Stun');
    const enemy = (kind) => P.enemies.find((e) => e.hp > 0 && e.kind === kind);
    const kill = (kind) => {
      const e = enemy(kind);
      check(e, 'No ' + kind);
      e.hp = 0;
      defeatEnemy(e);
    };
    for (let i = 1; i <= 3; i++) {
      check(c.phase === i, 'Wrong heart');
      if (i > 1) {
        const before = enemy('hemon').takes;
        if (i === 3) {
          kill('heartAbbess');
          check(enemy('hemon').takes === before, 'Shield broken too early');
        }
        kill('redMarshal');
        check(enemy('hemon').takes > before * 5, 'Armour unchanged');
      }
      D.zoomNow();
      D.render();
      kill('hemon');
      if (i === 1) {
        tick(73);
        D.render();
        check(c.clock > 0 && !enemy('hemon'), 'No vortex');
        tick(99);
      } else tick(111);
    }
    check(c.mode === 'coronation' && !c.marks.length, 'Coronation');
    tick(115);
    check(c.mode === 'ready' && pr.bosses.includes('hemon') && pr.titles.includes('Sovereign of Blackwake'), 'No throne');
    check(pr.unclaimed.filter((d) => d.item?.name === 'The Vein of Office').length === 1, 'No drop');
    D.render();
    go(throne);
    check(heroData().progress.bloodHome, 'Throne');
    a.hp = 10;
    a.energy = 0;
    go(servants[0]);
    check(a.hp === a.max && a.energy >= 99, 'Veyra');
    a.ultReady = state.time + 32;
    go(servants[1]);
    check(a.ultReady <= state.time, 'Corvin');
    go(servants[2]);
    check(!atCourt(a) && atCourt(returnStone()), 'Hearth');
    D.act({ type: 'recallCourt' });
    tick(4);
    check(atCourt(a), 'Home recall');
    go(court);
    check(!enemy('hemon') && !openLip(court.x + court.r + 5, court.y), 'King returned');
    const { mirror, bridgeEnd } = await import('/src/world/bloodCourt.js');
    const originals = [...pr.unclaimed],
      gold = lootState.coins;
    const echo = () => {
      go(mirror);
      check(c.mode === 'fight' && enemy('hemon'), 'Echo challenge');
      for (let phase = 1; phase <= 3; phase++) {
        kill('hemon');
        tick(phase === 1 ? 170 : phase === 2 ? 110 : 210);
      }
      check(pr.bosses.filter((k) => k === 'hemon').length === 1 && gold === lootState.coins, 'Duplicate Hemon clear or gold');
      check(
        originals.every((d) => pr.unclaimed.includes(d)),
        'Replaced earlier spoils',
      );
    };
    check(!pr.treasure?.hemon, 'First victory consumed a replay roll');
    echo();
    check(pr.unclaimed.length === originals.length && pr.treasure.hemon.n === 1 && !pr.treasure.hemon.won, 'Duplicate reward');
    echo();
    const writ = pr.unclaimed.find((d) => d.item?.treasureId === 'hemon');
    check(writ?.item.name === 'Writ of Return' && pr.treasure.hemon.won && pr.treasure.hemon.n === 2, 'Missing echo reward');
    echo();
    check(
      pr.unclaimed.length === originals.length + 1 && pr.unclaimed.includes(writ) && pr.treasure.hemon.n === 2,
      'Repeated echo reward',
    );
    warp(bridgeEnd);
    check(!atCourt(a), 'The bridge leads out without a key');
    go(citadel);
    check(hallAt(a) === ascent[0] && pr.courtSteps === 3, 'Sovereign replay gate');
    return 'Epitaph, trial, lethal walk and knockback, two retries, daze, adds, coronation, servants, home, Orun exclusion';
  });
  console.log(r);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
