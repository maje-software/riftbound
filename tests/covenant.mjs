// Verdant Covenant: classes and races, guarded chests, the dungeon (solo and online) and campaign saves.
// The bot fights with real attacks; nothing is killed by the test except where a comment says so.
// Needs `npm run dev` and `npm run relay`.
//   node tests/covenant.mjs [baseUrl] [--relay ws://...] [--only classes|uniqueAbilities|worldRules|soloDungeonAndSave|onlineDungeon]
import puppeteer, { openGame, relayQuery, runParts, startCampaign, wait } from './browser.mjs';

const launch = () =>
  puppeteer.launch({
    headless: 'new',
    defaultViewport: { width: 1280, height: 800 },
    protocolTimeout: 300000,
  });
const problems = [],
  check = (c, m) => {
    if (!c) problems.push(m);
  };
const browser = await launch();
const open = (b, query) => openGame(b, { query, errors: problems });
const pick = async (p, cls, race) => {
  await p.click(`[data-class="${cls}"]`);
  await p.click(`[data-race="${race}"]`);
};

async function classes() {
  const seen = {};
  for (const [cls, race] of [
    ['warrior', 'human'],
    ['necromancer', 'sylvan'],
    ['mage', 'dreadborn'],
    ['shadowstalker', 'stonekin'],
    ['hemomancer', 'stonekin'],
    ['ranger', 'sylvan'],
  ]) {
    const p = await open(browser, '?seed=12345&manual');
    await pick(p, cls, race);
    await startCampaign(p);
    const r = await p.evaluate(async () => {
      (await import('/tests/veteran.mjs')).veteranKit();
      const D = window.__riftboundDebug,
        P = D.peek(),
        me = P.player,
        start = { hp: me.max, atk: me.shotDamage };
      D.step(1 / 60);
      const damage = [];
      // The Pale Exile: no Dogmonkeys that run between the player and the dummy. Clear the spot first.
      for (const e of P.enemies)
        if (Math.hypot(e.x - 18880, e.y - 11085) < 1200) {
          e.hp = 0;
          e.respawn = 999;
        }
      for (let slot = 0; slot < 5; slot++) {
        const e = P.enemies.find((e) => e.kind === 'stalker');
        me.max = me.hp = 5000;
        me.energy = 100;
        me.inv = 99;
        P.projectiles.length = 0;
        P.stormZones.length = 0;
        Object.assign(e, { x: 18880, y: 11085, hp: 50000, max: 50000, slow: 99, stun: 0, poison: null }); // a sturdy training dummy
        D.teleport(e.x - 90, e.y);
        D.aim(e.x, e.y);
        D.cast(slot);
        for (let i = 0; i < 90; i++) D.step(1 / 60);
        damage.push(Math.round(50000 - e.hp));
        for (let i = 0; i < 420; i++) D.step(1 / 60); // let every cooldown run out
        e.hp = 42;
        e.max = 42;
      }
      // The fifth ability last: where does it take the player, and what does it leave behind?
      D.render();
      return { ...start, classId: me.classId, raceId: me.raceId, names: P.slots[0].skills.map((s) => s.name), damage };
    });
    check(r.classId === cls && r.raceId === race, `picked ${cls}/${race}, got ${r.classId}/${r.raceId}`);
    for (const i of cls === 'hemomancer' ? [0] : [0, 1, 2])
      check(r.damage[i] > 0, `${cls}: ability ${i + 1} (${r.names[i]}) did no damage`);
    seen[cls] = r;
    await p.browserContext().close();
  }
  check(new Set(Object.values(seen).map((r) => r.names.join())).size === 6, 'classes share the same ability names');
  check(seen.warrior.hp > seen.mage.hp, 'the warrior should start with more health than the mage');
  return Object.fromEntries(
    Object.entries(seen).map(([k, r]) => [k, `hp ${r.hp}, attack ${r.atk}, damage ${r.damage.join('/')}`]),
  );
}

// What makes each class play differently, checked by effect rather than by name.
async function uniqueAbilities() {
  const out = {};
  for (const cls of ['warrior', 'necromancer', 'mage', 'shadowstalker', 'hemomancer', 'ranger']) {
    const p = await open(browser, '?seed=12345&manual');
    await pick(p, cls, 'human');
    await startCampaign(p);
    out[cls] = await p.evaluate(async () => {
      (await import('/tests/veteran.mjs')).veteranKit();
      const D = window.__riftboundDebug,
        P = D.peek(),
        me = P.player,
        dt = 1 / 60,
        r = {};
      me.max = me.hp = 5000;
      D.teleport(18790, 11085);
      D.step(dt, 5);
      for (const e of P.enemies)
        if (Math.hypot(e.x - 18880, e.y - 11085) < 1200) {
          e.hp = 0;
          e.respawn = 999;
        }
      const foe = P.enemies.find((e) => e.kind === 'stalker');
      const reset = () => {
        Object.assign(foe, { x: 18880, y: 11085, hp: 50000, max: 50000, speed: 0, stun: 0, slow: 0, poison: null });
        me.energy = 100;
        me.inv = 0;
        D.teleport(18790, 11085);
        D.aim(foe.x, foe.y);
        D.step(dt, 480);
        foe.x = 18880;
        foe.y = 11085;
        foe.hp = 50000;
        D.teleport(18790, 11085);
        D.aim(foe.x, foe.y);
        me.energy = 100;
      };
      reset();
      D.cast(1);
      D.step(dt, 30);
      r.stunned = foe.stun > 0;
      r.hidden = me.stealthUntil > P.time;
      reset();
      D.cast(2);
      D.step(dt, 3);
      r.banner = me.bannerUntil > P.time;
      r.skeletons = P.minions.filter((m) => m.kind === 'skeleton').length;
      r.wolves = P.minions.filter((m) => m.kind === 'wolf').length;
      r.shell = [me, ...(P.slots[0].crimson?.allies || [])].some((p) => p.shell > 0);
      const hp = foe.hp;
      D.step(dt, 150);
      r.poisoned = !!foe.poison;
      r.minionDamage = r.skeletons || r.wolves ? Math.round(hp - foe.hp) : 0;
      reset();
      me.hp = 1000;
      D.cast(3);
      D.step(dt, 2);
      r.barrier = Math.round(me.barrier || 0);
      r.bond = !!P.slots[0].crimson?.bond;
      r.healed = Math.round(me.hp - 1000);
      r.instinct = me.instinctUntil > P.time;
      reset();
      D.cast(4);
      D.step(dt, 2);
      r.movedBehind = me.x > foe.x;
      r.wraiths = P.minions.filter((m) => m.kind === 'wraith').length;
      r.bank = !!P.slots[0].crimson?.bank;
      r.pin = foe.stun > 0 && foe.slow > 0;
      r.mark = me.stealthUntil > P.time && foe.hp < 50000;
      return r;
    });
    await p.browserContext().close();
  }
  const { warrior: w, necromancer: n, mage: m, shadowstalker: s, hemomancer: l, ranger: g } = out;
  check(l.shell && l.bond && l.bank, 'Hemomancer must shield a target, bind allies and create a reservoir');
  check(g.wolves === 1 && g.minionDamage > 0, `ranger: wolves ${g.wolves}, damage ${g.minionDamage}`);
  check(g.instinct && g.healed > 0 && g.pin, 'Ranger must heal, speed up, stun and slow');
  check(w.stunned && w.banner, 'warrior: Earthshatter should stun and the War Banner should buff');
  check(n.skeletons === 2 && n.minionDamage > 0, `necromancer: skeletons ${n.skeletons}, damage ${n.minionDamage}`);
  check(n.wraiths === 1, 'necromancer: Grave Pact should leave a wraith');
  check(m.stunned && m.barrier > 0, 'mage: Deep Freeze should freeze and Arcane Ward should shield');
  check(s.hidden && s.poisoned && s.mark, `shadowstalker: hidden ${s.hidden}, poison ${s.poisoned}, mark ${s.mark}`);
  return out;
}

// Weather follows the biome; every kill gives XP; the dungeon entrance is the same in every world.
async function worldRules() {
  const gates = [];
  let xp, weather;
  for (const seed of [12345, 7, 99]) {
    const p = await open(browser, `?seed=${seed}&manual`);
    gates.push(
      await p.evaluate(() => {
        const D = window.__riftboundDebug,
          g = D.dungeonDetails().entrance;
        return {
          at: [g.x, g.y],
          ...D.sceneryNear(g.x, g.y, 470),
          guards: D.peek().enemies.filter((e) => e.kind === 'covenantGuard').length,
        };
      }),
    );
    if (seed === 12345) {
      await pick(p, 'mage', 'human');
      await startCampaign(p);
      [xp, weather] = await p.evaluate(async () => {
        const { xpToNext } = await import('/src/player/progress.js');
        const D = window.__riftboundDebug,
          P = D.peek(),
          me = P.player,
          dt = 1 / 60,
          total = () => {
            let t = me.xp;
            for (let l = 1; l < me.level; l++) t += xpToNext(l);
            return t;
          };
        const kills = [];
        me.max = me.hp = 9e5;
        me.shotDamage = 9999;
        for (const kind of ['stalker', 'boneguard', 'archer', 'prairieProwler', 'demon', 'covenantGuard'])
          for (const e of P.enemies.filter((e) => e.kind === kind).slice(0, 3)) {
            const before = total();
            D.teleport(e.x - 60, e.y);
            me.energy = 100;
            D.aim(e.x, e.y);
            D.cast(0);
            // A novice mage now recovers in 42 ticks. Check every target after a full primary cycle.
            D.step(dt, 60);
            if (e.hp <= 0) kills.push([kind, total() - before]);
          }
        // A livestock kill still pays XP and respawns, but never doubles as a healing potion.
        const { simEvents } = await import('/src/core/events.js');
        const { cows } = await import('/src/world/map.js');
        const { damageCow } = await import('/src/enemies/cows.js');
        const cow = cows.find((c) => c.kind !== 'rabbit' && c.hp > 0);
        const start = simEvents.length;
        me.hp = 50;
        me.xp = 0;
        damageCow(cow, cow.hp * 2);
        const paid = me.xp;
        damageCow(cow, 1);
        if (me.hp !== 50 || simEvents.slice(start).some((event) => /vitality/i.test(event.text || event.n?.text)))
          throw Error('Cow paid vitality');
        if (!paid || me.xp !== paid || cow.hp || cow.respawn !== cow.respawnDelay) throw Error('Cow XP or respawn');
        me.hp = me.max;
        const sky = {};
        for (const [name, x, y] of [
          ['plains', D.far(700), D.far(3000)],
          ['forest', D.far(4300), D.far(3300)],
          ['snow', D.far(11500), D.far(4300)],
        ]) {
          D.teleport(x, y);
          D.step(dt, 480);
          sky[name] = D.weather();
        }
        return [{ kills, inLoot: P.pickups.filter((q) => q.type === 'xp').length }, sky];
      });
    }
    await p.browserContext().close();
  }
  check(
    gates.every((g) => JSON.stringify(g) === JSON.stringify(gates[0])),
    'the dungeon entrance differs between worlds',
  );
  check(gates[0].random.length === 0, `random scenery next to the dungeon entrance: ${gates[0].random.length}`);
  check(
    gates[0].trees.length === 12 && gates[0].guards === 4,
    `entrance: ${gates[0].trees.length} trees, ${gates[0].guards} guards`,
  );
  check(
    xp.kills.length >= 12 && xp.kills.every((k) => k[1] > 0) && xp.inLoot === 0,
    `every kill must give XP: ${JSON.stringify(xp)}`,
  );
  check(weather.plains.sun > 0.8 && weather.plains.rain < 0.1, 'no sun on the plains');
  check(weather.forest.rain > 0.8 && weather.forest.thunder > 0.8 && weather.forest.snow < 0.1, 'no thunderstorm in the forest');
  check(weather.snow.snow > 0.8 && weather.snow.rain < 0.1, 'no snow in the winter zone');
  return { entrance: gates[0].at, kills: xp.kills.length };
}

// Runs the whole dungeon with a bot; used in the page.
const dungeonRun = async () => {
  const D = window.__riftboundDebug,
    P = D.peek(),
    me = P.player,
    dt = 1 / 60,
    info = () => D.dungeonDetails(),
    out = { wings: [] };
  const gate = info().entrance,
    inside = () => me.x > D.worldDetails().width;
  me.level = 1;
  D.teleport(gate.x, gate.y);
  D.interact();
  D.step(dt);
  out.enteredLow = inside(); /* no level is required */
  me.level = 25;
  me.xp = 0;
  me.max = me.hp = 4000;
  me.shotDamage = 160; // health so the bot survives; damage is that of a geared level 25-30
  const bag0 = P.bag.length;
  for (let w = 0; w < 3; w++) {
    const room = info().rooms[w],
      wing = { trash: 0, bossHp: 0, phases: [], hurt: 0, seconds: 0 };
    D.hold(false);
    D.teleport(room.x, room.y);
    D.interact();
    D.step(dt);
    wing.trash = P.enemies.filter((e) => e.dungeonMob && e.hp > 0).length;
    for (let i = 0; i < 60 * 240 && info().state.stage === w && !['complete', 'ready'].includes(info().state.mode); i++) {
      const foes = P.enemies.filter((e) => e.dungeonMob && e.hp > 0),
        boss = foes.find((e) => e.dungeonBoss);
      if (boss) {
        wing.bossHp = boss.max;
        if (!wing.phases.includes(boss.phase)) wing.phases.push(boss.phase);
      }
      const e = foes.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
      if (e) {
        D.aim(e.x, e.y);
        D.hold(true);
        const d = Math.hypot(e.x - me.x, e.y - me.y) || 1;
        if (i % 20 === 0)
          D.moveTo(d > 200 ? e.x : me.x + ((e.y - me.y) / d) * 90, d > 200 ? e.y : me.y - ((e.x - me.x) / d) * 90);
        if (i % 45 === 0) D.cast(Math.floor(i / 45) % 4);
      }
      const hp = me.hp,
        shield = me.barrier || 0;
      D.step(dt);
      if (me.hp < hp || me.barrier < shield) wing.hurt++;
      wing.seconds = Math.round(i / 60);
      me.hp = Math.max(me.hp, 2000);
    }
    D.render();
    out.wings.push(wing);
  }
  D.hold(false);
  D.moveTo(null);
  out.mode = info().state.mode;
  out.leftovers = P.enemies.filter((e) => e.dungeonMob && e.hp > 0).length;
  (await import('/tests/collect.mjs')).collect();
  out.relics = P.bag.map((i) => i.name).filter((n) => /Thornmaw|Veyra|Auralon/.test(n));
  out.bagGrew = P.bag.length > bag0;
  out.questBoss = P.slots[0].progress.bosses.includes('verdant');
  const last = info().rooms[2];
  D.teleport(last.x, last.y);
  D.interact();
  D.step(dt);
  out.leftDungeon = !inside();
  out.modeAfterLeaving = info().state.mode;
  return out;
};

async function soloDungeonAndSave() {
  const p = await open(browser, '?seed=12345&manual');
  await pick(p, 'mage', 'stonekin');
  await startCampaign(p);
  // A guarded chest stays shut until its guards are dead (killed directly here: only the lock is under test).
  const chest = await p.evaluate(() => {
    const D = window.__riftboundDebug,
      P = D.peek(),
      c = P.chests.find((c) => P.enemies.some((e) => e.guardId === c.legacyId)),
      done = () => P.slots[0].progress.chests;
    const guards = P.enemies.filter((e) => e.guardId === c.legacyId);
    P.player.inv = 99;
    D.teleport(c.x + 25, c.y);
    D.interact();
    D.step(1 / 60);
    const locked = done();
    for (const g of guards) g.hp = 0;
    P.player.inv = 0;
    D.interact();
    D.step(1 / 60);
    const opened = done();
    D.interact();
    D.step(1 / 60);
    return { guards: guards.length, locked, opened, again: done() };
  });
  check(chest.guards > 0 && chest.locked === 0, 'a guarded chest opened while its guards were alive');
  check(chest.opened === 1 && chest.again === 1, 'a chest should open exactly once after its guards die');

  const d = await p.evaluate(dungeonRun);
  check(d.enteredLow, 'the dungeon should let any level in (25 is only recommended)');
  check(d.wings.map((w) => w.trash).join() === '6,8,10', `guardians per wing: ${d.wings.map((w) => w.trash)}`);
  check(d.wings.map((w) => w.bossHp).join() === '2350,3350,5400', `boss health: ${d.wings.map((w) => w.bossHp)}`);
  // Bosses only re-check their phase when they attack, so a strong player can skip one: require at least two.
  for (const [i, w] of d.wings.entries()) {
    check(w.phases.length >= 2, `wing ${i + 1} boss never changed phase (${w.phases})`);
  }
  check(
    d.wings.some((w) => w.hurt > 0),
    'nothing in the whole dungeon ever hurt the player',
  );
  check(d.mode === 'complete', `dungeon not completed (mode ${d.mode})`);
  check(d.leftovers === 0, `${d.leftovers} dungeon enemies left alive after the clear`);
  check(d.relics.length === 3 && d.questBoss, `dungeon rewards missing: ${d.relics}, quest ${d.questBoss}`);
  check(d.leftDungeon && d.modeAfterLeaving === 'idle', 'leaving the finished dungeon did not return the player and reset it');

  // Saving, through the settings panel (O): save, then reload the saved campaign. Autosave is off in ?manual mode.
  const state = () =>
    p.evaluate(() => {
      const D = window.__riftboundDebug,
        P = D.peek(),
        s = P.slots[0];
      return {
        seed: D.worldSeed,
        classId: P.player.classId,
        raceId: P.player.raceId,
        level: P.player.level,
        attack: P.player.shotDamage,
        max: P.player.max,
        coins: s.lootState.coins,
        bag: P.bag.map((i) => i.name).sort(),
        abilities: s.skills.map((k) => k.name),
        chests: s.progress.chests,
        bosses: s.progress.bosses,
      };
    });
  const before = await state();
  await p.keyboard.press('o');
  await p.waitForSelector('[data-save]', { visible: true, timeout: 5000 });
  await p.click('[data-save]');
  await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.click('[data-resume]')]);
  await p.waitForFunction(() => !!window.__riftboundDebug);
  const after = await state();
  for (const k of Object.keys(before))
    check(
      JSON.stringify(before[k]) === JSON.stringify(after[k]),
      `save lost "${k}": ${JSON.stringify(before[k])} -> ${JSON.stringify(after[k])}`,
    );
  await p.browserContext().close();
  return {
    chest,
    wings: d.wings,
    relics: d.relics,
    saveKept: `${after.classId} level ${after.level}, ${after.bag.length} items`,
  };
}

async function onlineDungeon() {
  const host = await open(browser, `?mp=new&name=Host&seed=12345&lag=25${relayQuery}`);
  await pick(host, 'warrior', 'human');
  await host.waitForSelector('#roomInfo .code', { timeout: 10000 });
  const room = await host.$eval('#roomInfo .code', (e) => e.textContent);
  const second = await launch();
  const guest = await open(second, `?mp=${room}&name=Guest&lag=25${relayQuery}`);
  await guest.waitForFunction(() => window.__riftboundDebug.net().status === 'connected', { timeout: 15000 });
  await pick(guest, 'necromancer', 'sylvan');
  await startCampaign(host);
  await startCampaign(guest);
  const id = await guest.evaluate(() => window.__riftboundDebug.net().myId);
  // Opening the lobby assigns a provisional class. Wait for the actual character action
  // before checking its exact class and ancestry or placing the party at the gate.
  await host.waitForFunction(
    (id) => window.__riftboundDebug.peek().slots.find((s) => s.id === id)?.avatar.originLocked,
    { timeout: 10000 },
    id,
  );
  const origin = await host.evaluate((id) => {
    const a = window.__riftboundDebug.peek().slots.find((s) => s.id === id).avatar;
    return a.classId + '/' + a.raceId;
  }, id);
  check(origin === 'necromancer/sylvan', `host sees the guest as ${origin}`);

  // Every step waits for what it checks: how long a snapshot takes to arrive depends on the machine.
  const until = (p, fn, arg, timeout = 15000) =>
    p.waitForFunction(fn, { timeout }, arg).then(
      () => true,
      () => false,
    );
  const guestAt = (at) =>
    until(
      guest,
      ({ x, y }) => {
        const a = window.__riftboundDebug.peek().player;
        return Math.hypot(a.x - x, a.y - y) < 60;
      },
      at,
    );
  const inside = (p, names) =>
    until(
      p,
      (names) => {
        const D = window.__riftboundDebug,
          edge = D.worldDetails().width;
        return D.net().players.every((q) => q.x > edge === names.includes(q.name));
      },
      names,
    );

  // The host places both players at the portal at level 27; the guest enters first, with its own key press.
  const gate = await host.evaluate(() => {
    const D = window.__riftboundDebug,
      g = D.dungeonDetails().entrance;
    for (const s of D.peek().slots)
      Object.assign(s.avatar, { level: 27, max: 4000, hp: 4000, shotDamage: 400, x: g.x, y: g.y, tp: (s.avatar.tp || 0) + 1 });
    return { x: g.x, y: g.y };
  });
  await guestAt(gate);
  await guest.keyboard.press('e');
  check(await inside(host, ['Guest']), 'only the guest should be inside');
  await host.keyboard.press('e');
  check(await inside(guest, ['Guest', 'Host']), 'guest does not see both players inside the dungeon');

  // The guest raises skeletons: both players see them.
  await guest.keyboard.press('3');
  for (const p of [host, guest])
    check(
      await until(p, () => window.__riftboundDebug.peek().minions.length === 2),
      `two skeletons were not seen by the ${p === host ? 'host' : 'guest'}`,
    );

  // Warning circles: the guest's own screen decides whether it was hit. Make host and guest disagree about where
  // the guest stands (its position reports are held back while it steps 300 px aside) and drop a circle on each spot.
  await guest.evaluate(() => {
    const me = window.__riftboundDebug.peek().slots.find((s) => !s.remote).avatar;
    const send = WebSocket.prototype.send,
      x = me.x;
    // Pin movement only. Dropping the snapshot acknowledgements as well stalls replication after 2.5 seconds.
    WebSocket.prototype.send = function (d) {
      if (String(d).includes('"k":"state"')) {
        const packet = JSON.parse(d);
        packet.d.x = x;
        d = JSON.stringify(packet);
      }
      return send.call(this, d);
    };
    window.__resumePositions = () => {
      WebSocket.prototype.send = send;
    };
    me.x += 300;
  });
  const circleOn = async (spot) => {
    const hp = () => host.evaluate((id) => window.__riftboundDebug.peek().slots.find((s) => s.id === id).avatar.hp, id);
    const pos = await (spot === 'host' ? host : guest).evaluate((id) => {
      const a = window.__riftboundDebug.peek().slots.find((s) => s.id === id).avatar;
      return { x: a.x, y: a.y };
    }, id);
    for (const p of [host, guest])
      await p.evaluate((id) => {
        window.__riftboundDebug.peek().slots.find((s) => s.id === id).avatar.inv = 0;
      }, id);
    const before = await hp();
    await host.evaluate((q) => window.__riftboundDebug.spawnDungeonMark(q.x, q.y), pos);
    // Until both have seen it burst. A blow then still has to travel from the guest to the host.
    for (const p of [guest, host]) await until(p, () => !window.__riftboundDebug.dungeonDetails().state.hazards.length);
    await until(
      host,
      ({ id, before }) => window.__riftboundDebug.peek().slots.find((s) => s.id === id).avatar.hp < before,
      { id, before },
      1000,
    );
    return Math.round(before - (await hp()));
  };
  const circles = { dodgedOnOwnScreen: await circleOn('host'), standingInItOnOwnScreen: await circleOn('guest') };
  check(
    circles.dodgedOnOwnScreen === 0,
    `the guest dodged a dungeon circle on its own screen but lost ${circles.dodgedOnOwnScreen} health`,
  );
  check(circles.standingInItOnOwnScreen > 0, 'the guest stood in a dungeon circle on its own screen and was not hurt');
  await guest.evaluate(() => window.__resumePositions());

  // First wing: the guest starts it and fights with its own mouse; the host only stands by.
  const room1 = await host.evaluate(() => {
    const D = window.__riftboundDebug,
      r = D.dungeonDetails().rooms[0];
    for (const s of D.peek().slots) Object.assign(s.avatar, { x: r.x + s.id * 20, y: r.y, tp: (s.avatar.tp || 0) + 1 });
    return { x: r.x, y: r.y };
  });
  await guestAt(room1);
  await guest.keyboard.press('e');
  for (const p of [host, guest])
    await until(p, () => window.__riftboundDebug.peek().enemies.some((e) => e.dungeonMob && e.hp > 0));
  const foes = (p) => p.evaluate(() => window.__riftboundDebug.peek().enemies.filter((e) => e.dungeonMob && e.hp > 0).length);
  const started = [await foes(host), await foes(guest)];
  check(started[0] > 0 && started[0] === started[1], `guardians on host/guest: ${started}`);
  let bossMax = 0,
    cleared = false;
  for (const end = Date.now() + 90000; Date.now() < end && !cleared;) {
    const t = await guest.evaluate(() => {
      const D = window.__riftboundDebug,
        P = D.peek(),
        c = D.cam(),
        me = P.slots.find((s) => !s.remote).avatar,
        e = P.enemies
          .filter((e) => e.dungeonMob && e.hp > 0)
          .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
      return {
        stage: D.dungeonDetails().state.stage,
        boss: P.enemies.find((e) => e.dungeonBoss)?.max || 0,
        at: e && D.elevationProbe.worldToScreen(e.x, e.y, e.z || 0, c, D.elevationProbe.zoom),
      };
    });
    bossMax = Math.max(bossMax, t.boss);
    cleared = t.stage === 1;
    if (t.at) {
      const x = Math.max(5, Math.min(1275, t.at.x)),
        y = Math.max(5, Math.min(640, t.at.y));
      await guest.mouse.move(x, y);
      await guest.mouse.down();
      await guest.keyboard.press('3');
      await wait(250);
      await guest.mouse.up();
      if (Math.hypot(x - 640, y - 400) > 250) await guest.mouse.click(x, y, { button: 'right' });
    }
    await host.evaluate(() => {
      for (const s of window.__riftboundDebug.peek().slots) if (s.avatar.hp > 0) s.avatar.hp = 4000;
    });
  }
  check(cleared, 'the two players could not clear the first wing online');
  check(bossMax === Math.round(2350 * 1.64), `Thornmaw health for two players: ${bossMax}`);
  await until(guest, () =>
    window.__riftboundDebug
      .peek()
      .slots.find((s) => !s.remote)
      .progress.unclaimed?.some((d) => /Thornmaw/.test(d.item?.name)),
  );
  // Have only the guest take the relic. The host still owns its copy on the floor.
  const relic = await guest.evaluate(() => {
    const slot = window.__riftboundDebug.peek().slots.find((s) => !s.remote);
    return slot.progress.unclaimed?.find((d) => /Thornmaw/.test(d.item?.name));
  });
  check(relic, 'no guest drop for Thornmaw');
  await host.evaluate(
    ({ id, x, y }) => {
      const p = window.__riftboundDebug.peek().slots.find((s) => s.id === id).avatar;
      Object.assign(p, { x, y, tp: (p.tp || 0) + 1 });
    },
    { id, x: relic.x, y: relic.y },
  );
  await guest.waitForFunction(
    ({ x, y }) => {
      const p = window.__riftboundDebug.peek().player;
      return Math.hypot(p.x - x, p.y - y) < 10;
    },
    { timeout: 8000 },
    { x: relic.x, y: relic.y },
  );
  await guest.keyboard.press('e');
  await guest.waitForFunction(
    () => {
      const slot = window.__riftboundDebug.peek().slots.find((s) => !s.remote);
      return (
        slot.bag.some((i) => /Thornmaw/.test(i.name)) && !slot.progress.unclaimed?.some((d) => /Thornmaw/.test(d.item?.name))
      );
    },
    { timeout: 8000 },
  );
  const personal = await host.evaluate((id) => {
    const slots = window.__riftboundDebug.peek().slots;
    const mine = slots.find((s) => s.id !== id),
      visitor = slots.find((s) => s.id === id);
    return (
      mine.progress.unclaimed?.some((d) => /Thornmaw/.test(d.item?.name)) &&
      visitor.bag.filter((i) => /Thornmaw/.test(i.name)).length === 1
    );
  }, id);
  check(personal, 'guest pickup duplicated or consumed the host drop');
  await second.close();
  return { guestOrigin: origin, circleDamage: circles, guardiansOnBoth: started, thornmawHp: bossMax, guestGotRelic: personal };
}

const results = {};
await runParts({ classes, uniqueAbilities, worldRules, soloDungeonAndSave, onlineDungeon }, async (name, part) => {
  try {
    results[name] = await part();
  } catch (e) {
    problems.push(`${name} crashed: ${e.message}`);
  }
});
await browser.close();
console.log(JSON.stringify(results, null, 1));
if (problems.length) {
  console.error('COVENANT TEST FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Covenant test passed');
