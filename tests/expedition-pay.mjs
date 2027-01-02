// Discovery XP is personal even when two heroes share a dungeon. Missed rooms stay available next run.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { xpToNext } = await import('/src/player/progress.js');
    // Keep the total comparable across level-ups, saved heroes and live characters.
    const xp = ({ avatar: a }) => {
      let n = a.xp;
      for (let level = 1; level < a.level; level++) n += xpToNext(level);
      return n;
    };
    const record = ({ progress: p, avatar } = S.localSlot) => ({
      xp: xp({ avatar }),
      stones: p.waypoints.filter((id) => ['salt', 'fen', 'reach'].includes(id)).sort(),
      stamps: p.claimed.filter((id) => id.startsWith('passage-')).sort(),
      clears: p.bosses.filter((id) => ['belfry', 'warren', 'mine'].includes(id)).sort(),
    });
    window.expedition = { S, record, xp };
  });
}

// Stage travel and killing blows, then exercise the normal E handlers, room unlocks, boss rewards and reset.
async function journey(first) {
  const { S, record, xp } = expedition;
  const { rooms, wings, activated } = await import('/src/world/annexes.js');
  const { waypoints } = await import('/src/world/waypoints.js');
  const { enemies } = await import('/src/world/map.js');
  const { belfryGate } = await import('/src/world/relief.js');
  const { warrenGate } = await import('/src/world/warren.js');
  const { hatch } = await import('/src/world/works.js');
  const { belfryFight } = await import('/src/encounters/belfry.js');
  const { warrenFight } = await import('/src/encounters/warren.js');
  const { worksFight } = await import('/src/encounters/works.js');
  const { teleportTo } = await import('/src/player/teleport.js');
  const { interact, interactHint } = await import('/src/player/interact.js');
  const { defeatEnemy } = await import('/src/player/combat.js');
  const { saveCampaign } = await import('/src/save/campaign.js');
  const { readSlot } = await import('/src/save/archive.js');
  const team = S.slots;
  const [host, visitor] = team;
  const check = (ok, message) => {
    if (!ok) throw Error(message);
  };
  const expect = (label, amounts, action) => {
    const before = team.map(xp);
    action();
    team.forEach((s, i) => {
      const paid = xp(s) - before[i];
      check(paid === amounts[i], label + ' seat ' + i + ': expected ' + amounts[i] + ' XP, got ' + paid);
    });
  };
  const visit = (s, point) => S.asPlayer(s, () => teleportTo(point.x, point.y));
  const use = (s) => S.asPlayer(s, () => interact());
  const start = team.map(({ avatar }) => ({ x: avatar.x, y: avatar.y }));
  for (const [id, amount] of [
    ['salt', 24],
    ['fen', 33],
    ['reach', 45],
  ]) {
    const point = waypoints.find((w) => w.id === id);
    check(point, 'Missing waystone ' + id);
    for (const s of team) {
      visit(s, point);
      expect(
        id,
        team.map((t) => (first && t === s ? amount : 0)),
        () => use(s),
      );
      expect(id + ' repeated', [0, 0], () => use(s));
      check(s.progress.waypoints.filter((k) => k === id).length === 1, 'Waystone ' + id);
    }
  }
  const bonus = { ring: 30, free: 36, vent: 40, switch: 22, rest: 0 };
  for (const [fight, gate, kills, clear] of [
    [belfryFight, belfryGate, [6, 6, 24], 80],
    [warrenFight, warrenGate, [8, 8, 28], 95],
    [worksFight, hatch, [14, 26], 115],
  ]) {
    const key = fight.id;
    const enter = (s) => {
      visit(s, gate);
      use(s);
    };
    const delayed = first && key === 'belfry';
    enter(host);
    if (!delayed) enter(visitor);
    check(fight.busy(), 'Failed to enter ' + key + ' / ' + interactHint());
    const side = (wing) => {
      const id = 'passage-' + key + '-' + wing.k;
      // On the first run, the visitor joins after the first choir and misses the second while down.
      const missed = key === 'belfry' && wing.use === 'ring' && wing.i < 2;
      const amount = bonus[wing.use];
      const actor = wing.i === 2 ? visitor : host;
      visit(actor, wing);
      if (first && missed && wing.i === 1) visitor.sim.dead = true;
      const visitorEarns = first ? !missed : missed;
      expect(id, [first ? amount : 0, visitorEarns ? amount : 0], () => use(actor));
      check(activated(wing, fight.state), 'Did not activate ' + id + ' / ' + interactHint());
      expect(id + ' repeated', [0, 0], () => use(actor));
      for (const s of team) {
        const count = s.progress.claimed.filter((k) => k === id).length;
        check(count === Number(amount > 0 && !(first && missed && s === visitor)), id + ' incorrect stamp count ' + count);
      }
      if (first && missed) {
        if (!wing.i) enter(visitor);
        else visitor.sim.dead = false;
      }
    };
    for (const room of rooms[key]) {
      const sides = wings[key].filter((w) => w.i === room.i);
      for (const wing of sides) if (wing.use !== 'switch') side(wing);
      for (const s of team) visit(s, room);
      fight.update(1 / 60);
      const group = enemies.filter((e) => fight.owns(e) && e.hp > 0);
      check(group.length, 'No enemies in ' + room.name);
      const last = room.i === kills.length - 1;
      const amount = kills[room.i] + (last && first ? clear : 0);
      expect(room.name, [amount, amount], () => {
        for (const enemy of group) {
          enemy.hp = 0;
          defeatEnemy(enemy);
        }
      });
      check(
        team.every((s) => s.progress.bosses.includes(key) === (last || !first)),
        'Wrong clear credit in ' + room.name,
      );
      for (const wing of sides) if (wing.use === 'switch') side(wing);
    }
    check(fight.state.mode === 'cleared', key + ' still active');
    team.forEach((s, i) => visit(s, start[i]));
    fight.update(1 / 60);
    check(!fight.busy(), key + ' did not reset');
  }
  check(saveCampaign(), 'Cannot save expedition');
  return { heroes: team.map(record), saved: record(readSlot()), seat: visitor.heroId };
}

const pair = await openPair({ classes: ['warrior', 'ranger'], setup, driven: 25, query: '&seed=12345&lag=25&jitter=8' });
const { host, errors } = pair;
let { guest } = pair;
const synced = async (n) => {
  await guest.waitForFunction((n) => expedition.record().stamps.length >= n, {}, n);
  return guest.evaluate(() => expedition.record());
};
try {
  await guest.waitForFunction(() => expedition.S.player.originLocked);
  const first = await host.evaluate(journey, true);
  const [owner, visitor] = first.heroes;
  assert.deepEqual(owner.stones, ['fen', 'reach', 'salt']);
  assert.deepEqual(owner.clears, ['belfry', 'mine', 'warren']);
  assert.equal(owner.stamps.length, 10);
  assert.equal(visitor.stamps.length, 8);
  assert.deepEqual(first.saved, owner);
  assert.deepEqual(await synced(8), visitor);
  await guest.close();
  await host.waitForFunction(() => expedition.S.slots.length === 1);
  guest = await pair.enter(pair.code);
  assert.deepEqual(await synced(8), visitor);
  const repeat = await host.evaluate(journey, false);
  assert.ok(first.seat && repeat.seat === first.seat);
  // Ordinary kills still reward 120 XP. Only the visitor gets the two missed choir awards.
  const returning = [
    { ...owner, xp: owner.xp + 120 },
    { ...owner, xp: visitor.xp + 120 + 60 },
  ];
  assert.deepEqual(repeat.heroes, returning);
  assert.deepEqual(repeat.saved, returning[0]);
  assert.deepEqual(await synced(10), returning[1]);
  assert.deepEqual(errors, []);
  console.log('Waystones, side chambers, dynamos, first clears, return visits and personal save records passed.');
} finally {
  await pair.close();
}
