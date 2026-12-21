// A seeded garrison uses the real hit pipeline, line-of-sight, cast interrupts and guest snapshots.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const { outposts } = await import('/src/world/outposts.js');
    const { player, state, enemyShots, asPlayer, slots } = await import('/src/core/state.js');
    const { updateMob } = await import('/src/enemies/mobs.js');
    const { rally, updateGarrisons } = await import('/src/enemies/garrisons.js');
    const { resetDuty, defendSquad } = await import('/src/enemies/tactics.js');
    const { pruneEnt } = await import('/src/net/replication.js');
    const { strike } = await import('/src/player/strike.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const d = window.__riftboundDebug;
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const fort = outposts.find((s) => s.fort && s.chest && s.tier === 0);
    d.teleport(fort.x, fort.y + 80);
    d.step(1 / 60);
    const [guard, bow, medic, patient] = fort.squad;
    check(guard.duty === 'guard' && bow.duty === 'flank' && medic.duty === 'mender', 'missing roles');
    const place = (e, x, y) => {
      e.x = fort.x + x;
      e.y = fort.y + y;
      setSupport(e);
    };
    // Position the squad on the clear yard and make two players attack from opposite sides.
    d.addPlayer('Crossfire');
    const ally = slots[1].avatar;
    d.use(null);
    place(ally, -75, 0);
    place(player, 75, 0);
    place(guard, 28, 18);
    place(medic, 0, 0);
    place(patient, -40, 25);
    place(bow, 0, -35);
    for (const e of fort.squad) {
      e.hp = e.max;
      resetDuty(e);
    }
    rally(fort.id);
    const act = (e) => updateMob(e, 1 / 60);
    act(guard);
    check(guard.order && guard.x > fort.x + 28, 'guard did not move to shield medic');
    const initial = guard.order.left;
    d.render();
    asPlayer(slots[1], () => check(defendSquad(medic, 10, 0) === 10 && guard.order.left === initial, 'rear incorrectly covered'));
    check(defendSquad(medic, 10, 0) < 5 && guard.order.left < initial, 'frontal hit ignored guard');
    check(defendSquad(medic, 1e4, 0) === 1e4 - (initial - 5.5) && !guard.order, 'guard failed to exhaust finite shield');
    patient.hp = Math.floor(patient.max * 0.5);
    const baseHp = patient.hp;
    act(medic);
    check(medic.order?.x === patient.x, 'wrong healing target');
    act(bow);
    check(bow.y < fort.y - 35 || bow.x < fort.x, 'no defensive sidestep');
    bow.shotCd = 0;
    act(bow);
    const lock = bow.order;
    check(lock && lock.x === player.x && lock.y === player.y, 'no aim wind-up');
    const snapshot = pruneEnt(medic);
    check(snapshot.order.until > state.time && !('partner' in snapshot.ai), 'guest order missing or leaked AI');
    d.render();
    strike(medic, 1, 2, 'dot');
    check(medic.order, 'passive tick broke cast');
    strike(medic, 1, 0);
    check(!medic.order && medic.cutUntil > state.time, 'direct hit failed to interrupt');
    place(player, 0, 80);
    const n = enemyShots.length;
    state.time += 0.65;
    act(bow);
    const p = enemyShots.at(-1);
    check(
      enemyShots.length === n + 1 && Math.abs(p.vx * (lock.y - p.y) - p.vy * (lock.x - p.x)) < 1e-4,
      'arrow retargeted after dodge',
    );
    state.time += 1;
    act(medic);
    check(patient.hp === baseHp && !medic.order, 'interrupted heal landed or recast early');
    state.time += 3;
    act(medic);
    check(medic.order, 'recovery cast absent');
    state.time += 1.5;
    act(medic);
    check(patient.hp === Math.min(patient.max, baseHp + Math.ceil(patient.max * 0.27)), 'heal did not land');
    state.time += 5.1;
    patient.hp = baseHp;
    act(medic);
    check(medic.order, 'expected another heal');
    medic.stun = 0.21;
    updateGarrisons();
    check(!medic.order, 'stun failed to cancel');
    medic.stun = 0;
    state.time += 5;
    act(medic);
    check(medic.order, 'no cast before leash');
    place(player, 790, 0);
    act(medic);
    check(!medic.order && medic.ai.state === 'return', 'leash did not clear cast');
    return { fort: fort.id, shield: initial, patient: patient.kind };
  });
  assert.deepEqual(errors, []);
  console.log('Squad tactics passed', result);
} finally {
  await browser.close();
}
