// Both kinds of Underroads shafts use the same ground, jump, wing and authoritative fall checks.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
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
      { chasms: pits, halls, inCave } = await import('/src/world/caves.js'),
      { chasms, inChasm } = await import('/src/world/chasms.js'),
      { collides } = await import('/src/world/collision.js'),
      { FALL_TIME } = await import('/src/world/air.js'),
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
    const hit = { k: 'hit', label: 'Fell into the abyss', dmg: peer.avatar.hp };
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
