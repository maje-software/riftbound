// The Verdant Covenant's three blessings and the Maw's four optional vigils. Test site access, party effects and resets.
import puppeteer, { startCampaign } from './browser.mjs';
import assert from 'node:assert/strict';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1344, height: 756 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual=1&seed=12345');
  await p.waitForSelector('[data-class=ranger]');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    const D = window.__riftboundDebug,
      { player, enemies, shapes } = D.peek();
    const d = await import('/src/encounters/dungeon.js'),
      m = await import('/src/encounters/maw.js');
    const { MAW_ARENA: A, MAW_START: S, MAW_CHOIR: C, MAW_CHAPELS: Q, raidWall } = await import('/src/world/sanctuary.js');
    const { MAW_GATE, DUNGEON_BOUNDS: B, pocketAt } = await import('/src/core/constants.js');
    const { collides } = await import('/src/world/collision.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const check = (test, reason) => {
      if (!test) throw Error(reason);
    };
    const dt = 1 / 60;
    const land = (q, w = 0) => {
      check(!collides(q.x, q.y + w, player.r), 'blocked at ' + q.x + ',' + q.y);
      D.teleport(q.x, q.y + w);
      D.step(dt, 3);
      followPlayer();
      D.render();
    };
    const press = () => {
      D.interact();
      D.step(dt, 2);
    };
    D.act({ type: 'godMode' });
    D.step(dt, 5);
    check((B.right - B.left) * (B.bottom - B.top) > 17e6, 'Covenant bounds');
    land(d.dungeonEntrance);
    press();
    check(pocketAt(player.x, player.y) === 'verdant', 'not in dungeon');
    for (const [i, q] of d.dungeonShrines.entries()) {
      land(q);
      check(d.dungeonHint().includes(q.name.toUpperCase()), 'offer ' + i);
      press();
      press();
      check(d.dungeon.seeds === (2 << i) - 1, 'duplicate shrine ' + i);
    }
    d.dungeonMark(player.x, player.y, 58, 100, 'root');
    check(Math.abs(d.dungeon.hazards.at(-1).damage - 70) < 0.001, 'reduced damage');
    for (let i = 0; i < 3; i++) {
      const q = d.dungeonRooms[i];
      Object.assign(d.dungeon, { stage: i, mode: 'trash' });
      land(q, 50);
      const boss = enemies.find((e) => e.dungeonMob && e.hp > 0 && e.dungeonBoss);
      check(boss?.wing === i, 'boss ' + i);
      for (let k = 0; k < 3; k++) {
        boss.arrival = 0;
        boss.attackIn = 0.01;
        boss.hp = boss.max * (1 - k * 0.35);
        D.step(dt, 3);
        D.render();
        check(d.dungeon.hazards.length > 0, 'missing warning ' + i);
      }
      for (const e of enemies) if (e.dungeonMob) e.hp = 0;
    }
    d.dungeonReset();
    check(!d.dungeon.seeds, 'stale shrine');
    land(MAW_GATE);
    press();
    check(pocketAt(player.x, player.y) === 'maw', 'not in raid');
    land(S);
    press();
    check(!pocketAt(player.x, player.y), 'no exit');
    land(MAW_GATE);
    press();
    for (let y = S.y; y > A.y; y -= 7) check(!raidWall(S.x, y, player.r), 'disconnected nave ' + y);
    const patterns = [];
    for (const [i, q] of Q.entries()) {
      if (i === 2) {
        // The same two-boss choir gate as the main run.
        land(C);
        check(m.maw.mode === 'choir', 'choir gate');
        for (const c of enemies.filter((e) => e.kind === 'mawCantor')) m.mawFight.kill(c);
        check(m.maw.mode === 'hall', 'choir must open');
      }
      const row = i < 2 ? 10570 : 8600;
      for (let j = 0; j < 121; j++)
        check(!raidWall(S.x + ((q.x - S.x) * j) / 120, row, player.r), 'disconnected chapel ' + q.name);
      land(q);
      press();
      const knight = enemies.find((e) => e.kind === 'mawKnight' && e.variant === i);
      check(knight && m.maw.vigil === i, 'challenge ' + i);
      D.step(dt, 90);
      D.render();
      patterns.push(shapes.find((s) => s.maw)?.kind);
      knight.hp = 0;
      knight.rewarded = true;
      m.mawFight.kill(knight);
      check(m.maw.seals === (2 << i) - 1 && m.maw.vigil === -1, 'seal ' + i);
      check(!shapes.some((s) => s.maw), 'orphan warnings');
      press();
      check(m.maw.vigil === -1, 'repeatable reward');
    }
    land(A, 30);
    check(m.maw.pillars.length === 7, 'all four seals should add two pillars');
    m.maw.wake = 0.01;
    D.step(dt, 3);
    D.render();
    for (let stage = 1; stage <= 4; stage++) {
      m.maw.phase = stage;
      D.render();
    }
    m.mawFight.reset();
    check(!m.maw.seals && m.maw.vigil === -1, 'stale vigils');
    return { patterns };
  });
  assert.deepEqual(result.patterns, ['line', 'wave', 'pool', 'beam']);
  assert.deepEqual(errors, []);
  console.log('Three grove blessings, three wing bosses, four vigils and two extra pillars passed', result);
} finally {
  await b.close();
}
