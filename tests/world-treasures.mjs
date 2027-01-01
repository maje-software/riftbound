// Stage guaranteed personal draws. Exercise the regular chest, naval, boarding, diving and raid
// callbacks and their existing currencies. No direct awards or assumptions about rolled stats.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true });
const errors = [];
try {
  const page = await openGame(browser, { classId: 'warrior', raceId: 'human', errors });
  const sources = await page.evaluate(async () => {
    const { state, localSlot: host, player, bag, lootState, addPlayer } = await import('/src/core/state.js');
    const { BAG_LIMIT } = await import('/src/core/validation.js');
    const { saveCampaign } = await import('/src/save/campaign.js');
    const { readSlot } = await import('/src/save/archive.js');
    const { heroData, readHero, restoreHero } = await import('/src/save/hero.js');
    const { tendDrops } = await import('/src/items/field.js');
    const { worldTreasures: book } = await import('/src/items/worldTreasures.js');
    const { chests, chestGuardCount, openChest } = await import('/src/world/chests.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { enemies } = await import('/src/world/map.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { strike } = await import('/src/player/strike.js');
    const { navalFight, starlessFight, tideFight } = await import('/src/encounters/tide.js');
    const { boardingFight } = await import('/src/encounters/boarding.js');
    const { mercyFight, shoreAction } = await import('/src/quests/shipwreck.js');
    const { anchorage, decks, rooms, ship, sea, crownBounds } = await import('/src/world/tide.js');
    const { throne } = await import('/src/world/umbrage.js');
    const { berths, CHEST } = await import('/src/world/corsairDeck.js');
    const { fleet, boardable, fitShip } = await import('/src/world/privateers.js');
    const { depart, plunge } = await import('/src/world/navigation.js');
    const { address, trench, hulk } = await import('/src/world/soundings.js');
    const { abyss, sovereign } = await import('/src/world/hadal.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const warp = (p) => teleportTo(p.x, p.y);
    const tick = (fight, dt = 1 / 60) => {
      state.time += dt;
      fight.update(dt);
    };
    const kill = (e) => {
      e.hp = 0;
      defeatEnemy(e);
    };
    const stage = (id, s = host) => {
      s.progress.hunts ??= { seed: 1, counts: {}, found: {} };
      (s.progress.treasure ??= {})[id] = { n: book[id].pity - 1 };
    };
    const history = (id, s = host) => s.progress.treasure?.[id];
    const won = new Set();
    const verify = (id, s = host) => {
      const row = book[id],
        record = history(id, s);
      check(record?.won && record.n === row.pity, s.name + ' did not win ' + id);
      const direct = s.bag.filter((it) => it.treasureId === id);
      const drops = (s.progress.unclaimed || []).filter((d) => d.item?.treasureId === id);
      check(direct.length === +!!row.direct && drops.length === +!row.direct && !drops[0]?.expires, 'wrong delivery ' + id);
      check((direct[0] || drops[0].item).name === row.item.name, 'wrong signature ' + id);
      if (s === host) won.add(id);
    };

    // A rare seal must still deliver its regular equipment before the bonus. Restore the actual
    // stored campaign while every bag slot is occupied, then free one place at a time.
    const chest = (rarity) => chests.find((c) => !c.opened && c.rarity === rarity && !c.outpost);
    const reach = (c) => {
      warp(c);
      for (const e of enemies) if (e.guardId === c.legacyId) e.hp = 0;
      check(!chestGuardCount(c), 'guards still active');
    };
    const rare = chest('Rare');
    host.progress.hunts = { seed: 1, counts: {}, found: {} };
    stage('rareChest');
    reach(rare);
    const initial = bag.length;
    while (bag.length < BAG_LIMIT) bag.push({ id: 'supply' + bag.length, name: 'Supply' });
    const before = lootState.coins;
    openChest(rare);
    const paid = lootState.coins;
    openChest(rare);
    check(rare.opened && paid > before && lootState.coins === paid, 'cache gold or second claim');
    const [base, bonus] = host.progress.pendingItems;
    check(
      host.progress.pendingItems.length === 2 && base.rarity === 'Rare' && !base.treasureId && bonus.treasureId === 'rareChest',
      'queued chest rewards',
    );
    check(saveCampaign(), 'campaign write');
    const saved = readSlot();
    check(saved?.chests.includes(rare.legacyId), 'missing chest lid');
    bag.length = 0;
    delete host.progress.pendingItems;
    restoreHero(readHero(JSON.stringify(saved)));
    tendDrops();
    check(bag.length === BAG_LIMIT && host.progress.pendingItems?.length === 2, 'restore bypassed bag capacity');
    for (const item of [base, bonus]) {
      bag.splice(initial, 1);
      tendDrops();
      check(JSON.stringify(bag.at(-1)) === JSON.stringify(item), 'wrong restored item ' + item.name);
    }
    tendDrops();
    check(!host.progress.pendingItems && bag.length === BAG_LIMIT, 'pending reward duplication');
    bag.splice(initial, BAG_LIMIT - initial - 2);
    verify('rareChest');
    const common = chest('Common');
    reach(common);
    stage('commonChest');
    openChest(common);
    check(lootState.coins > paid, 'common chest gold');
    verify('commonChest');

    // Board the first disabled patrol. One nearby contributor stays afloat beside a non-contributor.
    const ally = addPlayer('Gunner'),
      watcher = addPlayer('Lookout');
    const crew = [host, ally, watcher];
    for (const s of crew) {
      depart(s.avatar, address({ x: -2510, y: 10300 }), true);
      fitShip(s.avatar.voyage, s.progress);
    }
    stage('privateer');
    stage('privateer', ally);
    tick(navalFight);
    const shipwreck = fleet.ships.find((e) => e.index === 0);
    check(shipwreck, 'missing patrol');
    for (let turn = 0; turn < 4 && shipwreck.hp; turn++) {
      player.voyage.fire = ally.avatar.voyage.fire = true;
      tick(navalFight);
      tick(navalFight, 1);
    }
    check(!shipwreck.hp && shipwreck.crew.length === 2 && !history('privateer').won, 'ship disable credited incorrectly');
    Object.assign(player, address({ x: shipwreck.x + 260, y: shipwreck.y }));
    check(boardable(player) === shipwreck, 'grapple range');
    tideFight.start();
    tick(boardingFight);
    const pirates = enemies.filter((e) => e.pack === 'corsairs' + shipwreck.id);
    check(pirates.length === 6, 'deck crew');
    for (const e of pirates) strike(e, 1e6, 0);
    check(!shipwreck.hands.length && !history('privateer').won, 'crew clearance');
    const berth = berths[shipwreck.berth];
    Object.assign(player, { x: berth.x + CHEST.x + 45, y: berth.y + CHEST.y });
    const purses = crew.map((s) => s.lootState.coins);
    boardingFight.start();
    boardingFight.start();
    verify('privateer');
    verify('privateer', ally);
    for (const [i, s] of crew.entries()) check(s.lootState.coins - purses[i] === (i === 2 ? 0 : 260), 'strongbox gold ' + s.name);
    check(!history('privateer', watcher), 'uncredited lookout won a box');
    tick(boardingFight, 2);
    boardingFight.start();
    tick(boardingFight);
    check(!player.boarding && shipwreck.sunk, 'plundered ship cleanup');

    // Lances from another depth miss. All three roaming species only reward the finishing diver.
    const dive = (s, at, m) => {
      depart(s.avatar, address(at), true);
      plunge(s.avatar);
      s.avatar.voyage.metres = m;
    };
    const finds = { shark: 'deepShark', eel: 'deepEel', bell: 'deepBell' };
    dive(host, hulk, 60);
    dive(ally, hulk, 60);
    ally.avatar.voyage.huntAt = state.time + 60;
    for (let n = 0; n < 3; n++) {
      tick(starlessFight, 7);
      const e = abyss.pack.find((e) => e.hp > 0);
      check(e && finds[e.kind], 'missing deep predator');
      const id = finds[e.kind];
      stage(id);
      const coins = lootState.coins;
      e.hp = 1;
      Object.assign(player.voyage, { fire: true, metres: 35 });
      tick(starlessFight);
      check(e.hp && lootState.coins === coins, 'wrong-depth lance');
      Object.assign(player.voyage, { fire: true, metres: 60 });
      tick(starlessFight);
      check(!e.hp && lootState.coins === coins + 18 && !history(id, ally), 'diver credit ' + id);
      verify(id);
    }
    check(
      Object.values(finds).every((id) => won.has(id)),
      'species coverage',
    );

    // A shallow observer gets no kill. The second and later victories use the normal repeat path.
    dive(host, trench, 206);
    dive(ally, trench, 155);
    dive(watcher, trench, 154);
    for (let n = 0; n < 3; n++) {
      if (n === 1) stage('vhoruun');
      // Advance past respawn, without simulating 91 seconds of depth tracking in one frame.
      if (n) state.time = abyss.rest;
      tick(starlessFight);
      const boss = sovereign();
      check(boss, 'missing trench boss');
      boss.hp = 1;
      const coins = crew.map((s) => s.lootState.coins);
      player.voyage.fire = true;
      tick(starlessFight);
      check(!sovereign() && abyss.rest > state.time, 'Vhoruun kill ' + n + ' at ' + boss.m + ' m');
      for (const [i, s] of crew.entries()) {
        check(s.lootState.coins - coins[i] === (i === 2 ? 0 : n ? 120 : 1100), 'trench payout ' + s.name);
        check(
          s.bag.filter((it) => it.name === 'Vhoruun’s Black Sun').length === (i === 2 ? 0 : 1),
          'first victory trophy ' + s.name,
        );
      }
      if (!n) check(!history('vhoruun'), 'trench first kill bonus');
      else verify('vhoruun');
    }
    check(!history('vhoruun', watcher), 'shallow diver bonus');
    starlessFight.reset();
    for (const s of crew) s.avatar.voyage = null;

    // The Stranded Mercy uses personal first-win notes and a party reward after all three decks.
    for (let run = 0; run < 2; run++) {
      if (run) stage('mercy');
      warp(anchorage);
      shoreAction();
      for (const deck of decks) {
        warp(deck);
        tick(mercyFight);
        const hands = enemies.filter((e) => e.mercy && e.hp);
        check(hands.length, 'Mercy wave missing');
        for (const e of hands) strike(e, 1e6, 0);
        const coins = lootState.coins;
        tick(mercyFight);
        tick(mercyFight);
        if (run && deck === decks[2]) check(lootState.coins === coins + 24, 'extra or absent repeat gold');
      }
      check(ship.crossing === 'clear' && bag.filter((it) => it.name === 'Roan’s Compass').length === 1, 'Mercy first clear');
      if (!run) check(!history('mercy'), 'extra first crossing reward');
      else verify('mercy');
      shoreAction();
      tick(mercyFight);
    }

    // Cross the Sunken Crown twice. The bonus guard draw excludes summoned heralds.
    const crownUnits = () => enemies.filter((e) => tideFight.owns(e) && e.hp > 0 && crownBounds(e.x, e.y));
    const ids = ['crown0', 'crown1', 'crown2', 'nhal'];
    for (let run = 0; run < 2; run++) {
      warp(throne);
      tideFight.start();
      for (const [i, id] of ids.entries()) {
        if (run) stage(id);
        if (i < 3) {
          warp(rooms[i]);
          tick(tideFight);
          const guards = crownUnits();
          check(guards.length === 4 + i, 'Crown guard pack ' + i);
          if (i === 2 && !run) stage('brineWatch');
          for (const e of guards) kill(e);
          if (i === 2 || run) verify('brineWatch');
        } else tick(tideFight, 4);
        const boss = crownUnits()[0];
        check(boss?.index === i, 'Crown boss ' + i);
        if (i === 1) {
          tick(tideFight, 2);
          const heralds = crownUnits().filter((e) => e.gyreGate !== undefined);
          check(heralds.length === 2, 'missing Gyre summons');
          const coins = lootState.coins;
          kill(heralds[0]);
          check(lootState.coins === coins, 'summon paid guard gold');
          if (!run) check(history('brineWatch').n === 9 && !history('brineWatch').won, 'Gyre summon counted as a tenth guard');
        }
        const coins = lootState.coins;
        kill(boss);
        check(lootState.coins === coins + (i === 3 && run ? 34 : 14), 'Crown boss currency ' + id);
        if (run) verify(id);
        else check(!history(id), 'first-clear bonus ' + id);
      }
      check(sea.mode === 'clear' && !crownUnits().length, 'Crown cleanup');
      for (const name of ['Keelguard', 'Gyre Signet', 'Coral Oath', 'The Hollow Pearl'])
        check(host.progress.unclaimed.filter((d) => d.item?.name === name).length === 1, 'base relic ' + name);
      tideFight.start();
      tick(tideFight);
    }
    const checkSave = readHero(JSON.stringify(heroData()));
    check(checkSave && [...won].every((id) => checkSave.progress.treasure[id].won), 'saved treasure history');
    return [...won].sort();
  });
  assert.equal(sources.length, 13);
  assert.deepEqual(errors, []);
  console.log('Treasure payouts passed', sources.join(', '));
} finally {
  await browser.close();
}
