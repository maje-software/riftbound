// A mounted guest encounters a forest ambush and a pack. Stop the host between warnings to inspect both clients.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

const { host, guest, errors, close } = await openPair({ classes: ['mage', 'ranger'], driven: 40 });
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked));
  await guest.waitForFunction(() => __riftboundDebug.peek().player.originLocked);
  const setup = await host.evaluate(async () => {
    window.pauseStep = true;
    const { netFrame } = await import('/src/net/replication.js');
    const { slots, asPlayer } = await import('/src/core/state.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { enemies, respawnPoint, easyMob, mobAt } = await import('/src/world/map.js');
    const { comeBack, putHome } = await import('/src/enemies/mobs.js');
    const { nearestFoe, strike } = await import('/src/player/strike.js');
    const remote = slots.find((s) => s.remote);
    const a = remote.avatar,
      local = slots[0].avatar;
    const crew = enemies.filter((e) => e.kind === 'bandit'),
      [scout] = crew;
    const send = () => netFrame(0.08);
    const step = (n) => __riftboundDebug.step(1 / 60, n);
    const move = (p, x, y) => {
      Object.assign(p, { x, y, tp: (p.tp || 0) + 1 });
      setSupport(p);
    };
    window.hunt = {
      crew,
      scout,
      a,
      local,
      send,
      step,
      move,
      enemies,
      respawnPoint,
      comeBack,
      putHome,
      wound: (e) => asPlayer(remote, () => strike(e, 1, 0)),
    };
    move(a, scout.x - 203, scout.y + 5);
    Object.assign(a, { mount: 'courser', hp: a.max, inv: 0 });
    step(2);
    const locked = asPlayer(remote, () => nearestFoe(scout.x, scout.y, 16));
    send();
    return [
      crew.length,
      crew.filter((e) => e.hidden).length,
      crew.filter((e) => e.cutthroat).length,
      crew.every((e) => e.max === (e.sami ? 1050 : 150)),
      crew.filter((e) => e.sami).length,
      crew.filter((e) => e.roadside && e.ambusher).length,
      crew.filter((e) => e.patrol).length,
      easyMob('stalker', 0, 0).max,
      mobAt('brute', 0, 0, 130).max,
      !!locked,
    ];
  });
  assert.deepEqual(setup, [80, 25, 31, true, 1, 8, 16, 93, 130, false], 'crew makeup, scaling or automatic targeting');
  await guest.waitForFunction(() => {
    const { enemies, player } = __riftboundDebug.peek();
    return player.mount === 'courser' && enemies.some((e) => e.kind === 'bandit' && e.hidden) && enemies.some((e) => e.cutthroat);
  });
  const warned = await host.evaluate(() => {
    const { step, scout, send, a } = hunt;
    for (let i = 0; i < 150 && !scout.blow; i++) step(1);
    send();
    return [!!scout.blow, scout.hidden, a.hp === a.max];
  });
  assert.deepEqual(warned, [true, false, true], 'ambush hit without a visible warning');
  await guest.waitForFunction(() =>
    __riftboundDebug.peek().enemies.some((e) => e.ambusher && !e.hidden && e.blow && !e.ai.swingPid),
  );
  await guest.evaluate(() => __riftboundDebug.render());
  const hits = await host.evaluate(() => {
    const { a, local, move, step, send, scout, respawnPoint } = hunt;
    // Crossing the arc during the windup must not redirect the attack.
    move(local, scout.x - 15, scout.y);
    const before = local.hp;
    step(23);
    const after = a.hp;
    move(local, respawnPoint.x, respawnPoint.y);
    step(74);
    send();
    return [a.mount, after < a.max, a.hp < after, local.hp === before];
  });
  assert.deepEqual(hits, ['courser', true, true, true], 'strike cadence, target lock or dismount');
  await guest.waitForFunction(() => {
    const { player } = __riftboundDebug.peek();
    return player.mount === 'courser' && player.hp < player.max;
  });
  const help = await host.evaluate(() => {
    const { a, crew, scout, step, wound, send } = hunt;
    const dist = () => Math.hypot(scout.x - a.x, scout.y - a.y);
    const before = dist();
    scout.hp = scout.max * 0.25;
    wound(scout);
    step(12);
    const running = scout.fleeing && !scout.blow && dist() > before && crew[1].ai.state === 'idle';
    step(66);
    send();
    return [
      running,
      scout.alarmAt > 0,
      ...crew.slice(1, 3).map((e) => e.ai.state),
      crew.slice(3).every((e) => e.ai.state === 'idle'),
    ];
  });
  assert.deepEqual(help, [true, true, 'combat', 'combat', true], 'retreat or local alarm');
  await guest.waitForFunction(() => {
    const { enemies } = __riftboundDebug.peek();
    return enemies.some((e) => e.ambusher && e.fleeing && e.alarmAt > 0) && enemies.some((e) => e.cutthroat && e.alarmAt > 0);
  });
  const pack = await host.evaluate(() => {
    const { a, local, move, scout, step, send, enemies, respawnPoint: p, comeBack, putHome } = hunt;
    // A respawn can never stack another health bonus, swing or flee flag.
    scout.hp = 0;
    scout.respawn = 0.01;
    comeBack(scout, 0.02);
    const reset = scout.hp === 150 && scout.hidden && !scout.alarmAt && !scout.fleeing && !scout.blow;
    const wolves = enemies.filter((e) => e.kind === 'stalker' && Math.hypot(e.homeX - p.x, e.homeY - p.y) < 760);
    for (const e of wolves) {
      putHome(e);
      e.hp = e.max;
    }
    move(a, p.x - 460, p.y + 246);
    move(local, p.x, p.y);
    a.hp = a.max;
    a.inv = 0;
    const attackers = new Set();
    let circled = false;
    for (let n = 0; n < 145; n++) {
      step(1);
      const hunting = wolves.filter((e) => e.hp > 0 && e.ai.state === 'combat');
      for (const e of hunting) if (e.blow) attackers.add(e);
      const angles = hunting.map((e) => Math.atan2(e.y - a.y, e.x - a.x)).sort((x, y) => x - y);
      if (angles.length >= 3 && angles.every((angle, i) => (angles[i + 1] ?? angles[0] + Math.PI * 2) - angle < Math.PI))
        circled = true;
    }
    send();
    return [reset, wolves.length, circled, attackers.size >= 2, a.hp < a.max, a.mount];
  });
  assert.deepEqual(pack, [true, 8, true, true, true, 'courser'], 'pack angles, alternating lunges or mounted damage');
  await guest.waitForFunction(
    () => __riftboundDebug.peek().enemies.filter((e) => e.kind === 'stalker' && e.ai.state === 'combat').length >= 2,
  );
  // Let the snapshot place the rider before measuring the climb. The driven guest
  // clock must not consume part of Ragebait while the modules are loading.
  await guest.evaluate(() => {
    window.pauseStep = true;
    __riftboundDebug.render();
  });
  await host.evaluate(() => {
    const { a, crew, move, step, send } = hunt;
    const boss = crew.find((e) => e.sami);
    move(a, boss.x, boss.y + 190);
    a.inv = 5;
    step(2);
    send();
  });
  await guest.waitForFunction(() => __riftboundDebug.peek().player.rageUntil > 0);
  const climb = await guest.evaluate(async () => {
    const { player, state } = await import('/src/core/state.js');
    const { updateLocalPlayer } = await import('/src/player/movement.js');
    const boss = __riftboundDebug.peek().enemies.find((e) => e.sami);
    const start = player.y;
    for (let i = 0; i < 65; i++) updateLocalPlayer(1 / 60);
    __riftboundDebug.render();
    window.pauseStep = false;
    return [
      Math.abs(start - boss.y - 190) < 1,
      boss.rageUntil === player.rageUntil,
      start - player.y > 100,
      Math.abs(boss.z - player.z) < 2,
    ];
  });
  assert.deepEqual(climb, [true, true, true, true], 'guest Ragebait climbs the stairs');
  const exposure = await host.evaluate(async () => {
    const { a, local, crew, move, respawnPoint } = hunt;
    const { tickStench } = await import('/src/enemies/stench.js');
    const boss = crew.find((e) => e.sami);
    const tick = (n) => {
      for (let i = 0; i < n; i++) tickStench(boss, 1 / 60);
    };
    for (const p of [a, local]) {
      move(p, boss.x, boss.y + 40);
      p.hp = p.max;
      p.inv = 0;
    }
    tick(29);
    const safe = a.hp === a.max && local.hp === local.max;
    tick(1);
    const both = a.hp < a.max && local.hp < local.max;
    const first = a.hp,
      home = local.hp;
    move(local, respawnPoint.x, respawnPoint.y);
    tick(60);
    const repeat = a.hp < first && local.hp === home;
    const last = a.hp;
    tickStench({ ...boss, hp: 0 }, 1);
    return [safe, both, repeat, a.hp === last];
  });
  assert.deepEqual(exposure, [true, true, true, true], 'cloud entry, repeat, exit and death on both slots');
  const dodge = await host.evaluate(async () => {
    const { a, crew, move, step, wound } = hunt;
    const ambusher = crew[3];
    for (const other of crew.slice(4, 6)) other.stun = 4;
    move(a, ambusher.x - 41, ambusher.y);
    a.hp = a.max;
    a.inv = 0;
    // An aimed hit breaks concealment immediately. Sidestep behind the hood before impact.
    wound(ambusher);
    const revealed = !ambusher.hidden;
    step(1);
    const committed = !!ambusher.blow;
    move(a, ambusher.x + 41, ambusher.y);
    step(38);
    const missed = a.hp === a.max && !ambusher.blow;
    for (let i = 0; i < 100 && !ambusher.blow; i++) step(1);
    const retry = !!ambusher.blow;
    ambusher.stun = 0.12;
    step(24);
    const interrupted = !ambusher.blow && a.hp === a.max;
    const { asPlayer, slots } = await import('/src/core/state.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const rider = slots.find((s) => s.remote);
    asPlayer(rider, () => hurtPlayer(a.max * 10, 0.5, 0));
    return [revealed, committed, missed, retry, interrupted, rider.sim.downed && !a.mount];
  });
  assert.deepEqual(dodge, [true, true, true, true, true, true], 'reveal, sidestep, stun or downed rider');
  assert.deepEqual(errors, []);
  console.log('Mounted damage, bandit ambush, alarm and pack attacks passed on host and guest');
} finally {
  await close();
}
