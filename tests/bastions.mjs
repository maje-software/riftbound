// Breakable contact, grounded jumps and faction ownership on the shared simulation.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player, state, slots, lootState } = await import('/src/core/state.js');
    const { disputes } = await import('/src/world/disputes.js');
    const { strongholds, WALL_UP } = await import('/src/world/strongholds.js');
    const { tryMove, collides } = await import('/src/world/collision.js');
    const { jump, advanceJump } = await import('/src/player/jump.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { musterFight: f, muster, safeStride } = await import('/src/encounters/muster.js');
    const { people } = await import('/src/quests/people.js');
    const { makeElite, updateElite } = await import('/src/enemies/elites.js');
    const { provinces } = await import('/src/world/provinces.js');
    const { serviceOf } = await import('/src/player/service.js');
    const { enemies } = await import('/src/world/map.js');
    const { strike } = await import('/src/player/strike.js');
    const { canHit } = await import('/src/player/combat.js');
    const { chasms } = await import('/src/world/chasms.js');
    const { onIsle, peakRuns } = await import('/src/world/relief.js');
    const { planRanges } = await import('/src/render/ridgePlan.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    check(!chasms.some((c) => onIsle(c.x, c.y)?.skerry), 'pit on beach');
    check(!planRanges(peakRuns).some((r) => r.stone === 'rime'), 'frost chain');
    for (const keep of strongholds) {
      const wall = keep.walls.find((w) => Math.abs(w.x2 - w.x) > Math.abs(w.y2 - w.y));
      const x = (wall.x + wall.x2) / 2,
        y = (wall.y + wall.y2) / 2;
      check(WALL_UP === 222 && collides(x, y, 13), 'wall footing ' + keep.side);
      check(tryMove({ x, y: y - 90, jumpT: 0.22, r: 13 }, x, y + 90), 'vaulted high wall');
      for (const gate of keep.gates) check(!collides(gate.x, gate.y, 13), 'blocked gate ' + keep.side);
    }
    for (const o of disputes.isle.obstacles.filter((o) => o.low)) {
      for (const [dx, dy] of [
        [-94, 0],
        [94, 0],
        [0, 68],
        [0, -68],
      ]) {
        Object.assign(player, { x: o.x + dx, y: o.y + dy, jumpT: 0, landT: 0, alt: 0, fallT: 0 });
        setSupport(player);
        check(tryMove(player, o.x, o.y), 'walked on drum');
        jump();
        advanceJump(0.28);
        const up = tryMove(player, o.x, o.y);
        check(!up, 'onto drum ' + up + ' ' + [dx, dy]);
        advanceJump(0.32);
        advanceJump(0.21);
        check(player.z === 45 && !tryMove(player, o.x - dx * 0.1, o.y - dy * 0.1), 'drum deck ' + player.z);
        jump();
        advanceJump(0.28);
        const down = tryMove(player, o.x - dx, o.y - dy);
        check(!down, 'off drum ' + down + ' ' + [dx, dy]);
        advanceJump(0.32);
        check(!player.jumpT && !player.z && !collides(player.x, player.y, player.r), 'grounded');
      }
    }
    // Take the ordinary keyboard movement path all the way across the southern tower.
    const south = disputes.isle.obstacles.find((o) => o.low);
    D.teleport(south.x - 92, south.y);
    D.step(1 / 60, 15);
    D.keys({ d: true });
    jump();
    D.step(1 / 60, 36);
    D.keys({});
    check(player.z === 45 && !player.jumpT, 'keyboard landing on deck ' + [player.x - south.x, player.z]);
    D.step(1 / 60, 13);
    jump();
    D.keys({ d: true });
    D.step(1 / 60, 40);
    D.keys({});
    check(player.x > south.x + 81 && player.z === 0, 'keyboard descent ' + [player.x - south.x, player.z]);
    const brannic = people.find((n) => n.id === 'brannic');
    D.teleport(brannic.x, brannic.y);
    D.step(0.03, 6);
    const get = (role) => enemies.find((e) => e.kind === 'resident' && e.role === role && e.hp > 0);
    check(
      enemies.some((e) => e.civic === 'brannic' && e.hp > 0 && e.friend),
      'quartermaster',
    );
    check(!safeStride({ x: brannic.x + 50, y: brannic.y }, brannic.x + 36, brannic.y), 'walked through Brannic');
    const g = get('guard');
    check(g, 'missing real patrol');
    const imp = { x: g.x + 59, y: g.y, kind: 'demon', hp: 100, max: 100, r: 12, ai: { state: 'idle' } };
    setSupport(imp);
    enemies.push(imp);
    state.time += 0.2;
    f.update(0.2);
    check(imp.hp < 100 && muster.shots.length, 'ignored intruder');
    enemies.splice(enemies.indexOf(imp), 1);
    const war = serviceOf(slots[0].progress);
    const { answerBreach } = await import('/src/encounters/muster.js');
    const { keepPeace } = await import('/src/world/refuges.js');
    const gate = strongholds[0].gates[1];
    const demon = { x: gate.x, y: gate.y - 100, kind: 'demon', hp: 90, max: 90, r: 16, ai: { state: 'combat' } };
    setSupport(demon);
    state.time += 0.9;
    keepPeace(demon, gate.x, gate.y + 120, answerBreach);
    check(demon.hp < 90 && (!demon.hp || demon.y > gate.y), 'demon walked past Highcrown watch');
    for (const p of provinces) {
      D.teleport(p.x, p.y);
      state.time += 0.23;
      f.update(0.23);
      const patrol = enemies.filter((e) => e.post === p.id && e.hp > 0);
      check(patrol.some((e) => e.role === 'captain') && patrol.some((e) => e.role === 'citizen'), 'settlement ' + p.id);
      check(!patrol.some((e) => e.role !== 'sentry' && e.defender && collides(e.x, e.y, e.r)), 'garrison stuck at ' + p.id);
      check(
        patrol.every((e) => !canHit(e)),
        'neutral attack at ' + p.id,
      );
    }
    war.side = 'sun';
    const post = provinces.find((p) => p.kind === 'village' && p.side === 'moon');
    D.teleport(post.x, post.y);
    state.time += 0.3;
    f.update(0.2);
    const units = () => enemies.filter((e) => e.post === post.id && e.hp > 0);
    const defenders = units().filter((e) => e.defender);
    const civilian = units().find((e) => e.role === 'citizen');
    check(
      ['captain', 'knight', 'archer', 'sentry'].every((r) => defenders.some((e) => e.role === r)),
      'town roster ' + defenders.map((e) => e.role),
    );
    check(canHit(civilian) && defenders.every(canHit), 'enemy protection');
    war.side = 'moon';
    state.time += 0.25;
    f.update(0.2);
    check(!canHit(civilian) && !defenders.some(canHit), 'friendly fire');
    war.side = 'sun';
    state.time += 0.25;
    f.update(0.2);
    const { elementHit } = await import('/src/combat/elements.js');
    const gold = lootState.coins;
    elementHit(civilian, 1e5, 0, 'fire');
    check(!civilian.hp && muster.fallen.some((e) => e.fire) && gold === lootState.coins, 'civilian kill');
    for (const e of defenders) strike(e, 1e5, 0);
    f.update(2.9);
    check(lootState.coins === gold && f.marks()[0]?.[0] === post.x, 'early claim');
    f.update(0.2);
    check(
      lootState.coins === gold + 48 && slots[0].progress.claimed.includes('liberated-' + post.id),
      'capture payout ' + [lootState.coins, gold, JSON.stringify(muster.campaigns)],
    );
    const { fieldLoot, takeNearby } = await import('/src/items/field.js');
    const ring = fieldLoot().find((d) => d.item?.name === post.name + ' Signet');
    check(ring?.item.rarity === 'Rare' && takeNearby(), 'first raid signet not claimable');
    f.update(4);
    check(lootState.coins === gold + 48, 'double reward');
    D.render();
    Object.assign(player, { inv: 0, hp: player.max, godMode: false });
    const reaver = makeElite('moonguard', player.x + 48, player.y, { friend: false });
    updateElite(reaver, 0.41);
    check(reaver.act === 'jab', 'no melee jab ' + reaver.act);
    updateElite(reaver, 0.26);
    check(player.hp < player.max, 'jab hit');
    const prior = player.hp;
    player.inv = 0;
    state.time += 1.25;
    reaver.cool = 2;
    updateElite(reaver, 0.3);
    check(reaver.act === 'jab', 'no second jab');
    player.x -= 130;
    updateElite(reaver, 0.28);
    check(player.hp === prior, 'jab followed retreat');
    D.teleport(post.x, post.y);
    state.time += 301;
    f.update(0.2);
    f.update(0.2);
    const relief = units().filter((e) => e.defender);
    check(
      relief.some((e) => e.role === 'captain'),
      'watch never returned',
    );
    for (const e of relief) strike(e, 1e5, 0);
    f.update(3.1);
    check(
      lootState.coins === gold + 96 && !fieldLoot().some((d) => d.item?.name === post.name + ' Signet'),
      'repeat capture reward',
    );
    return { defenders: defenders.length, post: post.name };
  });
  assert.deepEqual(errors, []);
  console.log(result);
} finally {
  await browser.close();
}
