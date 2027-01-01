// Two clients, real room spawns, defeats, formation clears and private replication.
// Jump the party between rooms and stage pity counters so every source pays deterministically.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const pair = await openPair({ classes: ['warrior', 'ranger'], driven: 25 });
try {
  const { host, guest } = pair;
  const result = await host.evaluate(async () => {
    const { state, slots, asPlayer, addPlayer } = await import('/src/core/state.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { enemies, arena } = await import('/src/world/map.js');
    const { dungeonTreasures: book } = await import('/src/items/dungeonTreasures.js');
    const { treasureRoll } = await import('/src/items/treasures.js');
    const { dungeonFight, dungeonEntrance, dungeonInteract, dungeonRooms } = await import('/src/encounters/dungeon.js');
    const { belfryFight } = await import('/src/encounters/belfry.js');
    const { belfryGate } = await import('/src/world/relief.js');
    const { bells } = await import('/src/world/belfry.js');
    const { warrenFight } = await import('/src/encounters/warren.js');
    const { warrenGate, halls } = await import('/src/world/warren.js');
    const { worksFight } = await import('/src/encounters/works.js');
    const { floors, switches, hatch } = await import('/src/world/works.js');
    const { refugeFight } = await import('/src/encounters/refuges.js');
    const { wayhouseList } = await import('/src/world/wayhouses.js');
    const { arenaFight, startArena } = await import('/src/encounters/arena.js');

    const check = (ok, msg) => {
      if (!ok) throw new Error(msg);
    };
    const [a, b] = slots,
      outside = addPlayer('Outside');
    outside.avatar.originLocked = true;
    const team = [a, b],
      start = { x: a.avatar.x, y: a.avatar.y };
    // Keep the host's guardian counter live for the entire run, including the summon checks.
    let seed = 1;
    while (
      Array.from({ length: 24 }, (_, i) => treasureRoll(seed, 'groveGuardians', i + 1)).some((n) => n < book.groveGuardians.odds)
    ) {
      check(++seed < 10000, 'could not stage consecutive guard misses');
    }
    const prepare = (s, ids) => {
      s.progress.hunts = { seed, counts: {}, found: {} };
      s.progress.treasure = {};
      for (const id of ids) {
        s.progress.treasure[id] = { n: book[id].pity - 1 };
        if (book[id].repeat) s.progress.bosses.push(id);
      }
    };
    const expected = Object.keys(book).filter((id) => id !== 'groveGuardians');
    prepare(a, expected);
    prepare(b, ['groveGuardians', 'thornmaw']);
    a.progress.bellRuns = 19;
    const record = (s, id) => s.progress.treasure[id];
    const won = (s, id) => check(record(s, id)?.won && record(s, id).n === book[id].pity, s.name + ' missed ' + id);
    const visit = (p, use, heroes = team) => {
      for (const s of heroes)
        asPlayer(s, () => {
          teleportTo(p.x, p.y);
          use?.();
        });
    };
    const tick = (fight, dt = 1 / 60) => {
      state.time += 1 / 60;
      fight.update(dt);
    };
    const live = (fight, n) => {
      const group = enemies.filter((e) => fight.owns(e) && e.hp > 0);
      check(group.length === n, fight.id + ' expected ' + n + ' enemies, got ' + group.length);
      return group;
    };
    const kill = (e, s = a) =>
      asPlayer(s, () => {
        e.hp = 0;
        defeatEnemy(e);
      });
    const fallen = () => {
      b.sim.dead = true;
      b.avatar.hp = 0;
    };
    const revive = () => {
      b.sim.dead = false;
      b.avatar.hp = b.avatar.max;
    };

    // An abandoned run removes living guards without granting anyone guard credit.
    visit(dungeonEntrance, dungeonInteract);
    visit(dungeonRooms[0]);
    dungeonInteract();
    live(dungeonFight, 6);
    visit(start);
    tick(dungeonFight, 2.1);
    live(dungeonFight, 0);
    check(!record(a, 'groveGuardians') && !record(b, 'groveGuardians').won, 'abandoned pack awarded credit');

    // Credited to the killer for opening guards. A fallen adventurer still shares the wing chest.
    visit(dungeonEntrance, dungeonInteract);
    const wings = ['thornmaw', 'veyra', 'verdant'];
    for (const [i, room] of dungeonRooms.entries()) {
      visit(room);
      dungeonInteract();
      const group = live(dungeonFight, 6 + i * 2);
      if (!i) {
        const first = group.shift();
        kill(first, b);
        kill(first, a);
        won(b, 'groveGuardians');
        check(!record(a, 'groveGuardians'), 'guard credited to the wrong hero or counted twice');
      }
      for (const guard of group) kill(guard);
      tick(dungeonFight);
      const [boss] = live(dungeonFight, 1);
      check(boss.dungeonBoss, 'expected a wing boss');
      if (!i) fallen();
      let survivor;
      if (i === 2) {
        Object.assign(boss, { hp: boss.max * 0.54, arrival: 0, attackIn: 0 });
        dungeonFight.updateMob(boss, 1 / 60);
        const [add, other] = live(dungeonFight, 3).filter((e) => e !== boss);
        kill(add);
        survivor = other;
      }
      kill(boss);
      won(a, wings[i]);
      if (!i) {
        won(b, 'thornmaw');
        revive();
      }
      if (survivor) {
        check(survivor.rewarded && !survivor.hp, 'Auralon cleanup');
        kill(survivor);
      }
    }
    check(record(a, 'groveGuardians')?.n === 23, 'guardian credit counted a summoned or cleaned-up add');
    dungeonFight.reset();

    for (const [fight, gate, rooms, crowds, ids] of [
      [belfryFight, belfryGate, bells, [4, 2, 1], ['ferrySteps', 'splitChime', 'belfry']],
      [warrenFight, warrenGate, halls, [1, 2, 1], ['tallow', 'twinMoths', 'warren']],
      [worksFight, hatch, floors, [1, 1], ['flint', 'mine']],
    ]) {
      visit(gate, fight.start);
      for (const [i, id] of ids.entries()) {
        if (id === 'mine') for (const lever of switches) visit(lever, fight.start, [a]);
        visit(rooms[i]);
        tick(fight);
        const group = live(fight, crowds[i]);
        for (const e of group) {
          check(!record(a, id).won && !record(b, id), id + ' paid before the last enemy');
          kill(e);
        }
        won(a, id);
        if (!book[id].repeat) check(record(b, id)?.n === 1, id + ' must count exactly once per room');
      }
      fight.reset();
    }
    check(a.progress.bellWon && a.progress.bellRuns === 20, 'hammer pity disrupted');
    for (const site of wayhouseList) {
      visit(site.gate, refugeFight.start);
      for (const device of site.devices) visit(device, refugeFight.start, [a]);
      visit(site.arena, refugeFight.start);
      kill(live(refugeFight, 1)[0]);
      won(a, site.id);
      refugeFight.reset();
    }

    // Use wave 10 to exercise Veyr with an escort. Only living fighters share a wave.
    visit(arena);
    startArena();
    tick(arenaFight, 10);
    const wave = enemies.filter((e) => arenaFight.owns(e) && e.hp > 0);
    check(wave.length > 1, 'no arena formation');
    for (const e of wave) {
      check(!record(b, 'blackCourt'), 'premature wave payout');
      kill(e);
      tick(arenaFight);
    }
    won(a, 'blackCourt');
    check(record(b, 'blackCourt')?.n === 1, 'missed shared wave');
    arena.wave = 9;
    tick(arenaFight, 10);
    const duel = enemies.filter((e) => arenaFight.owns(e) && e.hp > 0);
    check(duel.length > 1, 'no duel escort');
    fallen();
    kill(duel.find((e) => e.boss));
    tick(arenaFight);
    check(!record(a, 'veyr').won, 'duel paid before the escort fell');
    for (const escort of duel.filter((e) => !e.boss)) kill(escort);
    tick(arenaFight);
    won(a, 'veyr');
    check(!record(b, 'veyr'), 'fallen player got a duel prize');
    revive();
    arenaFight.reset();
    visit(start);
    for (const [id, row] of Object.entries(book))
      if (row.repeat) {
        check(b.progress.bosses.includes(id) && !record(b, id), id + ' first-clear accounting');
      }
    check(!Object.keys(outside.progress.treasure || {}).length, 'outside player received treasure credit');
    slots.pop();
    const has = (s, name) => s.progress.unclaimed.some((d) => d.item?.name === name);
    for (const s of team) {
      check(has(s, 'Thornmaw Carapace') && has(s, 'Veyra’s Elemental Heart'), 'missing wing relic');
      check(has(s, 'Auralon’s Elderbranch') || has(s, 'Auralon’s Bloom'), 'missing Elderbranch or Bloom');
    }
    for (const name of ['Kestrel’s Orrery', 'Heart of the Works', 'Nerez’s Last Watch', 'Ring of the First Fawn']) {
      check(has(b, name) && !has(a, name), 'first-clear reward: ' + name);
    }
    check(has(a, 'Scabbard of the First Oath') && !has(b, 'Scabbard of the First Oath'), 'Veyr rotating prize');
    check(has(a, 'Bell of the Drowned'), 'missing hammer');
    const drops = (s) =>
      s.progress.unclaimed
        .filter((d) => d.item?.treasureId)
        .map((d) => {
          check(!d.expires && d.item.name === book[d.item.treasureId].item.name, 'temporary or renamed treasure');
          return d.item.treasureId;
        })
        .sort();
    return {
      expected: expected.sort(),
      host: drops(a),
      guest: drops(b),
    };
  });
  assert.deepEqual(result.host, result.expected);
  assert(result.guest.includes('thornmaw') && result.guest.includes('groveGuardians'));
  await guest.waitForFunction(async () => (await import('/src/core/state.js')).localSlot.progress.treasure?.blackCourt?.n === 1);
  const received = await guest.evaluate(async () =>
    (await import('/src/core/state.js')).localSlot.progress.unclaimed
      .filter((d) => d.item?.treasureId)
      .map((d) => d.item.treasureId)
      .sort(),
  );
  assert.deepEqual(received, result.guest, 'guest must see only their own manual treasures');
  assert.deepEqual(pair.errors, []);
  console.log(
    'Dungeon and arena treasures passed · opening guards, reinforcements, room clears, first wins, duels and private relay',
  );
} finally {
  await pair.close();
}
