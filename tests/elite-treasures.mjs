// Cover every elite spawn context, then stage last hits in the real host simulation with two bystanders.
import assert from 'node:assert/strict';
import { ROSTER } from '../src/enemies/roster.js';
import { eliteExclusion, eliteSource, eliteTreasures } from '../src/items/eliteTreasures.js';
import puppeteer, { openGame } from './browser.mjs';

const elite = (type, props) => ({ kind: 'elite', type, ...props });
const covered = new Set();
const keys = new Set();
function included(type, props) {
  const e = elite(type, props);
  const id = eliteSource(e);
  assert.equal(eliteExclusion(e), undefined, type);
  assert.ok(Object.hasOwn(eliteTreasures, id), type);
  covered.add(type);
  keys.add(id);
  return id;
}
function excluded(type, props, why) {
  const e = elite(type, props);
  assert.equal(eliteSource(e), undefined, type);
  assert.match(eliteExclusion(e), why);
  covered.add(type);
}
const horrors = ['ravelWidow', 'choirOfTeeth', 'cradlebreaker', 'paleWitness'];
for (const type of horrors) {
  const wild = included(type, { horror: true });
  for (const voidAnchor of ['Hunger', 'Silence', 'Memory']) {
    const id = included(type, { horror: true, voidAnchor });
    assert.notEqual(wild, id);
    assert.equal(eliteTreasures[id].name, 'Warden of ' + voidAnchor);
  }
}
for (const type of ['glassmoth', 'shardling']) included(type);
for (const type of ['sunguard', 'sunmarshal', 'moonguard', 'moonmarshal']) {
  const side = type.startsWith('sun') ? 'sun' : 'moon';
  included(type, { side });
  excluded(type, { side, friend: true }, /Allied/);
}
for (const type of ['deadknight', 'deadlancer', 'gravehound', 'bonechanter']) included(type, { march: true });
for (const type of ['corsair', 'corsairGunner', 'corsairCaptain']) {
  included(type, { pack: 'corsairs7' });
  excluded(type, { pack: 'unrelated' }, /spawn/);
}
for (const type of ['nightglass', 'glim', 'cinderHound', 'bellThief', 'hushKnight', 'tollkeeper'])
  excluded(type, { roadwatch: true, rare: type === 'nightglass' }, /Roadwatch/);
excluded('nightKite', { boss: true }, /First Flight/);
for (const type of ['scuttler', 'wakeflame', 'captainRoan']) excluded(type, { mercy: true, quest: 'wrecker' }, /Mercy/);
for (const type of ['scuttler', 'wakeflame', 'swarm', 'skate', 'urchin', 'squall']) {
  excluded(type, { coaster: true, quest: 'coast' }, /repopulate/);
  excluded(type, { coaster: true, quest: 'coast', pilotCamp: 0 }, /patrol/);
}
for (const flag of ['summoned', 'practice', 'raidPost']) excluded('goldhorn', { rare: true, [flag]: true }, /Practice/);
assert.equal(included('bonewyrm', { rare: true }), included('bonewyrm', { quest: 'ride3' }));

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const errors = [];
  const page = await openGame(browser, { classId: 'warrior', raceId: 'human', errors });
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { localSlot: host, slots } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { eliteSource, eliteTreasures } = await import('/src/items/eliteTreasures.js');
    const { treasureRoll } = await import('/src/items/treasures.js');
    const { BOOK, story, accept, ready, questById, killCounts } = await import('/src/quests/journey.js');
    const { rareTypes } = await import('/src/enemies/rares.js');
    const { BAG_LIMIT } = await import('/src/core/validation.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    D.step(1 / 30, 43 * 30); // Let Goldhorn appear on its usual schedule.
    D.addPlayer('Witness');
    D.addPlayer('Distant');
    const [, witness, distant] = slots;
    const mover = (s, x, y) => {
      D.use(s.id);
      D.teleport(x, y);
      D.use(null);
    };
    const prizes = (s, id) => (s.progress.unclaimed || []).filter((d) => d.item?.treasureId === id);
    const legacy = (s) => (s.progress.unclaimed || []).filter((d) => d.item?.equipSlot && !d.item.treasureId).length;
    const snapshots = () =>
      JSON.stringify(slots.map((s) => [s.progress.treasure, s.progress.unclaimed, s.lootState.coins, s.avatar.xp]));
    const defeat = (type, gold, quest = false) => {
      const e = enemies.find((e) => e.type === type && e.hp > 0 && e.kind === 'elite');
      check(e, 'No spawned ' + type);
      const id = eliteSource(e);
      const table = eliteTreasures[id];
      check(table, 'No registered table for ' + type);
      mover(host, e.x - 57, e.y);
      mover(witness, e.x + 106, e.y);
      const sums = slots.map((s) => s.lootState.coins),
        prior = slots.map(legacy);
      if (!quest) {
        // Force a host guarantee and an ordinary first miss for the other participant.
        let seed = 0;
        while (treasureRoll(seed, id, 1) < table.odds) seed++;
        witness.progress.hunts = { seed, counts: {}, found: {} };
        (host.progress.treasure ??= {})[id] = { n: table.pity - 1 };
      }
      D.step(1 / 60, 4);
      e.hp = 1;
      for (let i = 0; i < 10 && e.hp > 0; i++) {
        D.aim(e.x, e.y);
        D.hold(true);
        D.step(1 / 60, 9);
      }
      D.hold(false);
      check(e.rewarded && e.hp === 0, 'Warrior did not finish ' + type);
      const found = prizes(host, id);
      check(host.progress.treasure?.[id]?.won && host.progress.treasure[id].n === table.pity, 'No host award ' + id);
      check(found.length === 1 && !found[0].expires && found[0].item.name === table.item.name, 'Unique permanent loot ' + id);
      check(!prizes(witness, id).length && !prizes(distant, id).length && !distant.progress.treasure?.[id], 'Leaked prize ' + id);
      check(quest ? !witness.progress.treasure?.[id] : witness.progress.treasure?.[id]?.n === 1, 'Wrong witness progress ' + id);
      const deltas = slots.map((s, i) => s.lootState.coins - sums[i]);
      check(deltas.join() === [gold, gold, 0].join(), 'Wrong bounty ' + type + ' ' + deltas);
      if (type !== 'glassmoth')
        check(legacy(host) === prior[0] + 1 && legacy(witness) === prior[1] + 1, 'Guaranteed gear lost ' + type);
      const earned = snapshots();
      defeatEnemy(e);
      check(earned === snapshots(), 'A duplicate defeat paid twice ' + type);
      return { type, id, prize: found[0].item.name, deltas };
    };
    const wins = [defeat('glassmoth', 2), defeat('goldhorn', 60)];
    check(host.progress.rares.goldhorn === 1 && witness.progress.rares.goldhorn === 1, 'Rare hunt credit');
    // The normal quest spawner calls Orris. The witness is close enough for his existing drop, but is not on this step.
    const q = questById('secondmoon');
    story().done.glassroad = 1;
    check(accept(q), 'Could not stage the observatory task');
    mover(host, ...q.steps[0].at);
    D.step(1 / 60, 25);
    while (host.bag.length < BAG_LIMIT) host.bag.push({ ...host.gear.mainhand, id: 'filler' + host.bag.length });
    wins.push(defeat('lenskeeper', 88, true));
    check(ready(q), 'Orris did not clear the slay step');
    const restored = readHero(JSON.stringify(heroData()));
    check(restored, 'A full bag and earned elite drops must save');
    for (const { id } of wins)
      check(
        restored.progress.treasure[id]?.won && restored.earnedDrops.filter((d) => d.treasureId === id).length === 1,
        'Lost history or drop ' + id,
      );
    const slays = [];
    for (const q of BOOK)
      for (const s of q.steps) {
        if (s.type !== 'slay') continue;
        slays.push([q.id, s.foe, s.localHunt]);
        if (!s.localHunt) continue;
        // Even at the same coordinates, a wild sighting does not complete a local bounty.
        check(accept(q), 'Cannot take bounty ' + q.id);
        const wild = { kind: 'elite', type: s.foe, rare: true, x: s.at[0], y: s.at[1] };
        killCounts(wild);
        check(!ready(q), 'Wild kill counted for ' + q.id);
        killCounts({ ...wild, rare: false, quest: q.id });
        check(ready(q), 'Local kill missed ' + q.id);
      }
    return { wins, rareTypes, slays };
  });
  for (const type of result.rareTypes) included(type, { rare: true });
  const bounties = [];
  for (const [quest, type, localHunt] of result.slays) {
    if (localHunt) {
      // These pay a guaranteed relic at hand-in (factions.mjs). They must never roll a wild keepsake as well.
      assert.equal(localHunt, quest);
      bounties.push(type);
      excluded(type, { quest }, /spawn/);
      excluded(type, { quest, rare: true }, /spawn/);
      assert.ok(eliteTreasures[included(type, { rare: true })].odds < 1);
    } else assert.equal(eliteTreasures[included(type, { quest })].odds, 1);
  }
  assert.deepEqual(bounties.sort(), ['lanternjaw', 'oldspore', 'snowblind', 'twinflame']);
  assert.deepEqual(covered, new Set(Object.keys(ROSTER)));
  assert.deepEqual(keys, new Set(Object.keys(eliteTreasures)));
  assert.equal(new Set(Object.values(eliteTreasures).map((t) => t.item.name)).size, keys.size);
  assert.deepEqual(errors, []);
  console.log('Elite treasures', JSON.stringify({ types: covered.size, tables: keys.size, wins: result.wins }));
} finally {
  await browser.close();
}
