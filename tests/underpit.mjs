// Both kinds of Underroads shafts use the same ground, jump, wing and authoritative fall checks.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1200, height: 760 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await startCampaign(p);
  await p.evaluate(async () => {
    const { player: a, state, addPlayer, curSlot } = await import('/src/core/state.js'),
      { NET } = await import('/src/core/session.js'),
      { simEvents } = await import('/src/core/events.js'),
      { chasms: pits, halls, mouths, inCave } = await import('/src/world/caves.js'),
      { chasms, inChasm } = await import('/src/world/chasms.js'),
      { collides } = await import('/src/world/collision.js'),
      { chartKey } = await import('/src/core/scout.js'),
      { groundY } = await import('/src/world/layers.js'),
      { FALL_TIME, liftOf } = await import('/src/world/air.js'),
      { netHostReceive } = await import('/src/net/host.js'),
      { chasmOutline } = await import('/src/render/chasms.js'),
      { progress } = await import('/src/player/progress.js'),
      { slip, falling } = await import('/src/player/precipice.js'),
      { respawnPlayer } = await import('/src/player/death.js'),
      D = __riftboundDebug;
    D.peek().enemies.length = 0;
    const check = (ok, reason) => {
      if (!ok) throw Error(reason);
    };
    const tick = (n) => D.step(1 / 60, n);
    // Cross each surface opening on foot. Keep the exact jump endpoint unless a lower pit blocks it.
    check(mouths.length === 10, 'missing Underroads entrances');
    for (const m of mouths) {
      D.teleport(m.x, m.y + (m.tint ? 20 : 109));
      const hp = a.hp;
      D.keys({ w: true });
      D.act({ type: 'jump' });
      tick(21);
      check(a.jumpT && !a.shaftUntil && chartKey() === 'ground', 'caught in mid-jump over ' + m.name);
      for (let i = 0; i < 30 && !a.shaftUntil; i++) tick(1);
      D.keys({});
      const lip = { x: a.x, y: a.y };
      if (!m.tint) check(a.dive?.name === m.name && !a.ropeRide && a.diveT === 1, 'jump repeated at ' + m.name);
      tick(8);
      check(a.shaftUntil && chartKey() === 'ground' && liftOf(a) < 0, 'no descent into ' + m.name);
      tick(m.tint ? 22 : 76);
      if (!m.tint) check(a.dive.depth > 500 && a.dive.depth < 800 && !a.dive.stand, 'shaft depth or centre route at ' + m.name);
      check(a.shaftUntil && chartKey() === 'deep' && liftOf(a) > 0, 'no lower approach at ' + m.name);
      tick(m.tint ? 32 : 100);
      check(!a.fallT && !a.shaftUntil && !state.dead && a.hp === hp, 'unsafe arrival at ' + m.name);
      check(!collides(a.x, a.y, a.r) && progress().depths.includes(m.name), 'blocked landing at ' + m.name);
      if (!m.tint) check(Math.hypot(a.x - lip.x, groundY(a.y) - lip.y) < 0.01, 'jump displaced at ' + m.name);
      tick(12); // Let the landing crouch finish before attempting the next jump.
    }
    const first = mouths[0];
    D.teleport(first.x, first.y + 60);
    D.keys({ w: true });
    D.act({ type: 'jump' });
    tick(41);
    D.keys({});
    check(a.y < first.y - 40 && !a.shaftUntil && chartKey() === 'ground', 'jump clear fell through');
    tick(12);
    D.teleport(first.x, first.y + 60);
    D.keys({ w: true });
    tick(14);
    D.keys({});
    check(a.dive && !a.ropeRide && liftOf(a) > 0, 'walk-in did not start the leap');
    tick(220);
    check(
      !a.dive && !a.shaftUntil && chartKey() === 'deep' && progress().depths.length === mouths.length,
      'repeat walk-in discovery',
    );
    function climb() {
      D.interact();
      tick(70);
      check(a.dive?.stand === 6 && chartKey() === 'deep', 'first ledge skipped');
      D.act({ type: 'jump' });
      tick(62);
      check(a.dive?.stand === 5, 'single jump overshot its shelf');
      D.keys({ w: true });
      const steps = new Set([a.dive.stand]);
      for (let i = 0; i < 420 && a.dive; i++) {
        tick(1);
        if (a.dive?.stand) steps.add(a.dive.stand);
      }
      D.keys({});
      tick(12);
      check(
        steps.size === 5 && chartKey() === 'ground' && !a.fallT && !a.dive,
        'climb missed a landing or returned inside the opening',
      );
    }
    climb();
    // Jumping in place at the rim targets the centre without a second takeoff.
    D.act({ type: 'jump' });
    tick(18);
    check(a.jumpT && !a.shaftUntil && a.y < first.y + 40, 'standing jump missed the opening');
    tick(22);
    check(a.dive?.name === first.name && a.diveT === 1 && !a.ropeRide, 'standing jump missed the tuck');
    tick(190);
    check(chartKey() === 'deep' && !a.shaftUntil && !a.dive && !a.fallT, 'standing jump did not land');
    climb();
    progress().skyborne = true;
    D.keys({ ' ': true });
    tick(48);
    D.teleport(first.x, first.y);
    tick(48);
    check(a.alt && !a.shaftUntil && chartKey() === 'ground', 'open wings fell through the mouth');
    D.keys({});
    tick(260);
    check(!a.alt && !a.fallT && chartKey() === 'deep', 'folded wings missed the descent');
    progress().skyborne = false;
    const { maw, cellar, tongue } = await import('/src/encounters/gravemaw.js');
    const { reaches } = await import('/src/world/shafts.js');
    const { camps } = await import('/src/world/underlands.js');
    const mill = mouths.find((m) => m.name === cellar);
    const landOn = (level) => {
      D.keys({ w: true });
      for (let i = 0; i < 150 && a.dive?.stand !== level; i++) tick(1);
      D.keys({});
      check(a.dive?.stand === level, 'failed to reach shelf ' + level + ' in ' + a.dive?.name);
    };
    const drop = () => {
      D.keys({ s: true });
      tick(212);
      D.keys({});
      check(!a.dive && !a.fallT && chartKey() === 'deep' && !collides(a.x, a.y, a.r), 'blocked floor on drop');
    };
    D.teleport(mill.x, mill.y + 71);
    D.interact();
    tick(34);
    D.keys({ d: true });
    tick(55);
    D.keys({});
    check(a.dive?.stand === 1, 'could not steer onto the first ledge');
    drop();
    const walkOut = (n) => {
      landOn(n);
      D.keys(n % 2 ? { d: true } : { a: true });
      tick(60);
      D.keys({});
    };
    const climbFromFloor = () => {
      D.teleport(mill.x, mill.y + D.DEEP);
      D.interact();
      walkOut(6);
    };
    climbFromFloor();
    check(maw.mode === 'hunt' && maw.hits === 1, 'missed the hidden encounter');
    tick(156);
    D.render();
    check(maw.target === 6, 'missing strike warning');
    tick(120);
    check(!a.dive && maw.mode === 'sleep', 'claw strike or reset failed');
    for (let round = 0; round < 2; round++) {
      climbFromFloor();
      for (const id of [5, 4, 2]) walkOut(id);
      D.render();
      check(maw.mode === 'broken' && progress().bosses.includes('gravemaw'), 'bells did not defeat the boss');
      check(curSlot.bag.filter((it) => it.name === tongue.name).length === 1, 'missing or repeated trinket');
      drop();
    }
    for (const name of reaches) {
      const q = camps.find((h) => h.name === name);
      D.teleport(q.x, q.y);
      D.interact();
      D.keys({ w: true });
      tick(360);
      D.keys({});
      check(a.dive?.stand === 1 && progress().highCaches.includes(name), 'cache or sealed roof at ' + name);
      D.render();
      drop();
    }
    const { heroData, readHero } = await import('/src/save/hero.js');
    const save = readHero(JSON.stringify(heroData()));
    check(
      save?.progress.highCaches.length === reaches.size && save.bag.some((it) => it.name === tongue.name),
      'climb rewards lost on save',
    );
    const shaft = pits.find((c) => c.shaft),
      vault = pits.find((c) => !c.shaft);
    check(shaft && vault, 'missing pit family');
    for (const p of pits) {
      check(inChasm(p.x, p.y) && collides(p.x, p.y, a.r), 'floor in pit');
      check(!collides(p.x, p.y, a.r, '', true) && inCave(p.x, p.y, a.r, true), 'air path across pit');
      check(chasmOutline(p.x, p.y) instanceof Path2D, 'no projected clipping rim');
    }
    const lake = halls.find((h) => h.kind === 'lake');
    check(collides(lake.x, lake.y, a.r, '', true) && !inChasm(lake.x, lake.y), 'jump bypassed lake');
    const setup = () => {
      D.teleport(shaft.x, shaft.y + shaft.r + 34);
      D.keys({});
      D.moveTo(null);
    };
    setup();
    D.moveTo(shaft.x, shaft.y);
    tick(75);
    check(!a.fallT && !inChasm(a.x, a.y), 'auto-walk fell');
    setup();
    D.keys({ w: true });
    tick(16);
    check(a.edgeT > 0 && !a.fallT, 'no warning at cave lip');
    tick(30);
    check(a.fallT && !a.fallLocked, 'walk did not lead to fall');
    progress().skyborne = true;
    D.keys({ ' ': true, s: true });
    tick(18);
    check(!a.fallT && a.alt > 0, 'wing catch failed');
    D.keys({});
    tick(47);
    check(!a.alt && !a.fallT, 'no safe return to shaft rim');
    setup();
    D.keys({ w: true });
    D.act({ type: 'jump' });
    tick(21);
    check(a.jumpT && inChasm(a.x, a.y) && !a.fallT, 'jump did not clear lip');
    D.keys({});
    tick(17);
    check(!a.jumpT && a.fallT, 'no fall after short jump');
    simEvents.length = 0;
    falling(FALL_TIME);
    check(state.dead && simEvents.some((e) => e.name === 'abyssFloor'), 'no shaft impact');
    respawnPlayer();
    D.teleport(vault.x, vault.y);
    progress().skyborne = true;
    Object.assign(a, { alt: 0.35, airVX: 0, airVY: 0, flying: true });
    tick(32);
    check(a.fallT && a.fallLocked && !a.alt, 'glider auto-rescued over vault pit');
    D.keys({ ' ': true });
    tick(35);
    check(a.fallT > 0.5 && !a.alt, 'flight release rescued itself');
    D.render();
    D.keys({});
    simEvents.length = 0;
    falling(FALL_TIME);
    check(state.dead && !simEvents.some((e) => e.name === 'abyssFloor'), 'vault should swallow the thud');
    respawnPlayer();
    const island = chasms.find((c) => c.coastal && !c.bridge);
    D.teleport(island.x, island.y);
    progress().skyborne = true;
    state.input.keys = { ' ': true };
    slip(a.x, a.y);
    falling(0.1);
    check(a.fallT && !a.alt, 'catch triggered while wing flight disabled in Vesperra');
    falling(FALL_TIME);
    respawnPlayer();
    const peer = addPlayer('Faller');
    NET.peers.set('pit', peer);
    const hit = { k: 'hit', label: 'Fell into the abyss', fall: true, dmg: peer.avatar.hp };
    const sample = (ft) => netHostReceive({ k: 'state', tp: peer.avatar.tp || 0, x: peer.avatar.x, y: peer.avatar.y, ft }, 'pit');
    const hp = peer.avatar.hp;
    sample(FALL_TIME);
    netHostReceive(hit, 'pit');
    check(!peer.sim.dead && peer.avatar.hp === hp, 'fall accepted on safe ground');
    Object.assign(peer.avatar, { x: vault.x, y: vault.y, godMode: true });
    peer.progress.skyborne = true;
    netHostReceive({ k: 'state', tp: peer.avatar.tp || 0, x: vault.x, y: vault.y, ft: FALL_TIME, al: 0.45 }, 'pit');
    check(!peer.sim.dead && !peer.avatar.fallT, 'glider killed above shaft');
    sample(0.11);
    check(peer.avatar.fallT === 0.11, 'missing cave fall replication');
    netHostReceive(hit, 'pit');
    check(!peer.sim.dead && peer.avatar.hp === hp, 'early hit applied');
    sample(FALL_TIME);
    sample(FALL_TIME);
    netHostReceive(hit, 'pit');
    check(
      peer.sim.dead && !peer.sim.downed && !peer.avatar.hp && peer.recap.hits.length === 1,
      'terminal sample must be lethal exactly once',
    );
    check(!state.dead && curSlot.avatar.hp > 0, 'fall affected other players');
  });
  assert.deepEqual(errors, []);
  console.log(
    'Underroads vaults, shafts, flight release, Vesperra, rim clipping, selective thuds and guest terminal fall passed.',
  );
} finally {
  await b.close();
}
