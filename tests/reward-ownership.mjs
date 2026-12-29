// Deterministic host ticks across a guest departure, seat recovery and a last-second Matriarch kill.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await startCampaign(page);
  const failures = await page.evaluate(async () => {
    const { NET } = await import('/src/core/session.js');
    const state = await import('/src/core/state.js');
    const { state: clock, asPlayer, slots, pickups, projectiles, stormZones } = state;
    const { forEachParticipant, ownerOf } = await import('/src/core/party.js');
    const { DUNGEON_BOUNDS } = await import('/src/core/constants.js');
    const { netHostReceive, netHostPeerLeft } = await import('/src/net/host.js');
    const { worldRevision } = await import('/src/net/joinSeed.js');
    const { chasms, overChasm } = await import('/src/world/chasms.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { mage } = await import('/src/player/abilities/mage.js');
    const { poison, strike } = await import('/src/player/strike.js');
    const { rawCooldown, statTotals } = await import('/src/player/progress.js');
    const { endScreen } = await import('/src/player/death.js');
    const { openDen } = await import('/src/encounters/den.js');
    const { beginFarewell, ancient, ancientFight, SCENE } = await import('/src/encounters/ancient.js');
    const D = window.__riftboundDebug, { enemies } = D.peek(), { x, y } = D.den, host = slots[0];
    const problems = [];
    function check(ok, message) {
      if (!ok) problems.push(message);
    }
    const participants = (center) => {
      const ids = [];
      forEachParticipant(center, () => ids.push(state.curSlot.id));
      return ids;
    };
    const step = (ticks) => D.step(1 / 60, ticks);
    D.teleport(5996, 6814);
    check(ownerOf({}) === host, 'untagged solo ownership');
    check(participants(host.avatar).includes(host.id), 'solo participation');

    // Only the transport is stubbed. Join and reconnect through the same host handlers as the relay.
    NET.role = 'host';
    NET.conn = { send() {} };
    const join = (peer) => netHostReceive({
      k: 'hello', key: 'guest-seat', seed: D.worldSeed, revision: worldRevision(), classId: 'mage', raceId: 'human',
    }, peer);
    join(2);
    const guest = NET.peers.get(2);
    guest.avatar.originLocked = true;
    const moveGuest = (gx, gy) => {
      D.use(guest.id);
      D.teleport(gx, gy);
      D.use(null);
    };
    moveGuest(x, y);
    const model = enemies.find((e) => e.kind === 'stalker' && e.hp > 0 && !e.guardId);
    function target(tx, ty) {
      const t = { ...model, x: tx, y: ty, homeX: tx, homeY: ty, hp: 1, stun: 3, ai: { ...model.ai, state: 'idle' } };
      setSupport(t);
      enemies.push(t);
      return t;
    }
    const bolt = target(x + 200, y), venom = target(x - 200, y), meteor = target(x, y + 240);
    const cast = () => asPlayer(guest, () => {
      guest.avatar.face = 0;
      const tal = [0, 0, 0];
      mage[0]({ tal });
      mage[2]({ tal, power: 1, at: meteor });
      poison(venom, 10, 3);
    });
    cast();
    const effects = [projectiles.at(-1), stormZones.at(-1), venom.poison];
    check(effects.every((effect) => effect.pid === guest.id), 'guest attack setup');
    const coin = { x: host.avatar.x, y: host.avatar.y, z: host.avatar.z, pid: guest.id, type: 'coin', gold: 7, life: 18, bob: 0 };
    const expiring = { ...coin, life: 0.1 };
    pickups.push(coin, expiring);
    const hostGold = host.lootState.coins, guestGold = guest.lootState.coins, hostXp = host.avatar.xp;
    netHostPeerLeft(2);
    check(NET.away.get(guest.key) === guest && slots.length === 1, 'seat retained');
    check(!participants(D.den).length, 'distant host after disconnect');
    step(66);
    check([bolt, venom, meteor].every((e) => e.hp === 1), 'orphaned attacks damaged targets');
    check(!projectiles.includes(effects[0]) && !stormZones.includes(effects[1]) && !venom.poison, 'orphaned effects linger');
    check(host.avatar.xp === hostXp && host.lootState.coins === hostGold, 'host inherited XP or gold');
    check(pickups.includes(coin) && coin.life < 18 && !pickups.includes(expiring), 'reservation or expiry');

    join(3);
    check(NET.peers.get(3) === guest, 'wrong character restored');
    moveGuest(coin.x, coin.y);
    step(2);
    check(!pickups.includes(coin) && guest.lootState.coins === guestGold + 7, 'guest must collect once after reconnect');
    moveGuest(x, y);
    const xp = guest.avatar.xp;
    cast();
    step(66);
    check([bolt, venom, meteor].every((e) => e.hp === 0) && guest.avatar.xp > xp, 'connected attacks must still work');

    // Three different delayed kills belong to the reconnected mage. Send casts through the host action queue.
    const hero = guest.avatar,
      waits = guest.sim.skillCooldowns,
      until = hero.rushUntil;
    const request = (slot) => {
      netHostReceive({ k: 'act', a: { type: 'cast', slot } }, 3);
      step(1);
    };
    check(until > clock.time && !host.avatar.rushUntil && !host.avatar.embers, 'guest kills credited to the wrong player');
    waits[3] = 1;
    request(3);
    request(99);
    check(hero.rushUntil === until && !hero.barrier, 'blocked or invalid cast consumed Ember Rush');
    hero.energy = 0;
    request(4);
    check(hero.rushUntil === until && !waits[4], 'guest Blink without a predicted endpoint consumed Ember Rush');
    const expected = asPlayer(guest, () => rawCooldown(1) / 2 - (1 + statTotals().haste / 100) / 60);
    hero.energy = 0;
    request(1);
    check(!hero.rushUntil && Math.abs(waits[1] - expected) < 1e-6, 'zero-Ember cast did not halve recovery');
    hero.energy = 0;
    request(2);
    check(!waits[2], 'Ember Rush gave a second free cast');

    // Nearby in coordinates but across the wall between the Covenant and the Maw.
    const gate = { x: DUNGEON_BOUNDS.left + 400, y: DUNGEON_BOUNDS.bottom - 10 };
    moveGuest(gate.x, gate.y + 220);
    check(!participants(gate).length, 'participation across instances');
    moveGuest(5996, 6814);
    check(!chasms.some((c) => overChasm(c, x, y, D.den.r)), 'a ravine cuts through the Matriarch encounter');
    D.teleport(x, y + 120);
    openDen();
    beginFarewell({ x, y, face: 0 }, []);
    ancient.t = SCENE.end - 0.01;
    step(2);
    const spirit = enemies.find((e) => e.kind === 'ancientOne' && e.hp > 0);
    spirit.hp = 1;
    poison(spirit, 10, 3);
    endScreen();
    check(host.sim.downed && !guest.sim.dead, 'last survivor setup');
    moveGuest(x, y + 250);
    check(participants(spirit).includes(guest.id), 'nearby last survivor excluded');
    moveGuest(5996, 6814);
    const balance = () => [guest.avatar.xp, guest.avatar.level, guest.lootState.coins];
    const before = balance();
    step(74);
    check(spirit.hp === 0, 'delayed final hit did not land');
    check(!guest.progress.skyborne && !guest.progress.bosses.includes('matriarch'), 'distant guest gained wings or boss credit');
    check(!guest.progress.unclaimed?.some((d) => d.item?.name === 'Rimeplate of the Matriarch'), 'distant guest gained relic');
    check(balance().every((v, i) => v === before[i]), 'distant XP or gold');
    check(ancient.state === 'waiting', 'no surviving fighter in range should leave the encounter retryable');
    if (ancient.state === 'waiting') {
      moveGuest(x, y + 150);
      asPlayer(guest, () => ancientFight.start());
      const retry = enemies.find((e) => e.kind === 'ancientOne' && e.hp > 0);
      retry.hp = 1;
      asPlayer(guest, () => poison(retry, 10, 3));
      step(74);
      check(guest.progress.skyborne && guest.progress.bosses.includes('matriarch'), 'nearby survivor missed victory');
      check(!host.progress.skyborne && !host.progress.bosses.includes('matriarch'), 'downed fighter gained victory');
    }

    // Let the reward expire in simulated time after the time-sensitive last-survivor scenario.
    asPlayer(guest, () => {
      for (let i = 0; i < 3; i++) strike(target(x + 90, y + i * 30), 10, 0);
    });
    check(Math.abs(hero.rushUntil - clock.time - 6) < 1e-6, 'second chain did not grant six seconds');
    step(361);
    hero.energy = 0;
    request(1);
    check(!waits[1], 'expired Ember Rush still granted a free cast');
    hero.energy = 100;
    request(1);
    check(waits[1] > expected && hero.energy < 100, 'normal cost and recovery did not resume after expiry');
    return problems;
  });
  assert.deepEqual([...errors, ...failures], []);
} finally {
  await browser.close();
}
