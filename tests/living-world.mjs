// The Narrows, arch deck cover and deliberate failures near an abyss with and without wings.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      { state, player, curSlot } = await import('/src/core/state.js'),
      { spans } = await import('/src/world/spans.js'),
      { tryMove, collides } = await import('/src/world/collision.js'),
      { setSupport } = await import('/src/world/elevation.js'),
      { heightOf, canReach, traceShot } = await import('/src/combat/altitude.js'),
      { ferries } = await import('/src/world/homelands.js'),
      { chasms, inChasm } = await import('/src/world/chasms.js'),
      { progress } = await import('/src/player/progress.js'),
      { fault } = await import('/src/world/faults.js'),
      { pickGround } = await import('/src/core/projection.js');
    const failures = [],
      check = (pass, why) => {
        if (!pass) failures.push(why);
      };
    D.peek().enemies.length = 0;
    check(ferries.length === 6 && ferries.every((p) => p.to.to === p && !collides(p.x, p.y, 16)), 'ferry landing');
    check(spans.length === 4, 'span count ' + spans.map((s) => s.district).join(','));
    const { onRoad } = await import('/src/world/city.js');
    for (const s of spans) {
      check(onRoad(s.cx - s.len, s.cy, 16) && onRoad(s.cx + s.len, s.cy, 16), 'disconnected bridge ' + s.name);
      for (let dx = -s.len - 96; dx <= s.len + 96; dx += 24) check(!collides(s.cx + dx, s.cy, 16), 'blocked bridge ' + s.name);
    }
    for (const s of spans) {
      const { cx: x, cy: y, len } = s,
        p = setSupport({ x: x - len - 25, y, r: 15 }),
        q = setSupport({ x, y: y - 112, r: 15 });
      check(!tryMove(p, x, y) && p.surfaceId === s.id, s.name + ' ascent');
      check(!tryMove(q, x, y) && !q.surfaceId, s.name + ' underpass');
      check(Math.abs(p.z - q.z - s.rise) < 0.01, s.name + ' height');
      check(
        !canReach(q, p, 'melee') && !canReach(q, p, 'area') && !canReach(p, q) && traceShot(p, q.x, q.y, q.z),
        s.name + ' cover',
      );
      check(Math.abs(pickGround(x, y - p.z, p).y - y) < 0.1, s.name + ' top aim');
      check(!tryMove(p, x + len + 25, y) && !p.surfaceId && !tryMove(q, x, y + 112), s.name + ' exit');
    }
    const c = chasms[0],
      x = c.x + 200;
    let y = c.y - c.ry - 50;
    while (!inChasm(x, y)) y++;
    const tick = (n = 1) => D.step(1 / 60, n);
    D.teleport(x, y - 32);
    D.moveTo(x, y + 100);
    tick(60);
    D.moveTo(null);
    check(!player.fallT && !inChasm(player.x, player.y), 'automatic movement avoids pits');
    progress().skyborne = true;
    D.keys({ s: true });
    D.dash();
    tick(10);
    D.render();
    check(player.fallT > 0 && heightOf(player) < player.z, 'dash over edge');
    D.keys({ ' ': true });
    tick(65);
    check(!player.fallT && player.alt > 0.4 && player.hp > 0, 'rescue');
    D.keys({ ' ': true, w: true });
    tick(22); // Return to shore before letting go. Releasing over a chasm no longer auto-rescues.
    D.keys({});
    tick(200);
    check(!player.alt && !player.fallT && !state.dead && !collides(player.x, player.y, player.r), 'dry landing');
    progress().skyborne = false;
    D.teleport(x, y - 32);
    D.keys({ s: true });
    tick(60);
    check(player.fallT > 0, 'continued walking over edge');
    D.keys({});
    tick(60);
    check(state.dead && curSlot.recap?.hits.at(-1)?.name === 'Fell into the abyss', 'environment recap');
    tick(460);
    check(!state.dead && !player.fallT && player.hp > 0 && !inChasm(player.x, player.y), 'safe respawn');
    const b = chasms.find((v) => v.x === 15630);
    check(
      fault(b, 23 - (b.seed % 29)).warning && fault(b, 27 - (b.seed % 29)).active && !fault(b, 30 - (b.seed % 29)).active,
      'plank collapse',
    );
    state.time += (((26.1 - (b.seed % 29) - state.time) % 29) + 29) % 29;
    D.teleport(b.x, b.y - 78);
    D.moveTo(b.x, b.y + 90);
    tick(40);
    check(!player.fallT && !state.moveTarget && player.y < b.y - 46, 'click stops at missing planks');
    D.keys({ s: true });
    tick(19);
    check(player.fallT > 0, 'deliberate walk onto missing planks');
    progress().skyborne = true;
    D.keys({ ' ': true, w: true });
    tick(18);
    D.keys({});
    tick(72);
    check(!player.alt && !player.fallT && Math.abs(player.y - b.y) >= 47, 'rescue lands off missing planks');
    progress().skyborne = false;
    for (const kind of ['lava', 'curse', 'stone']) {
      const v = chasms.find((o) => fault(o, 0)?.kind === kind);
      const at = 7.1 - Math.abs(v.seed % 8),
        f = fault(v, at);
      check(f.active && fault(v, at - 1).warning, kind + ' warning');
      state.time += (((at - state.time) % 9) + 9) % 9;
      player.inv = 0;
      player.faultUntil = 0;
      player.hp = player.max;
      D.teleport(f.x, f.y);
      tick(2);
      D.render();
      check(player.hp < player.max, kind + ' damage');
    }
    return failures;
  });
  assert.deepEqual([...result, ...errors], []);
  console.log('16 layered crossings, six jetties, collapse timing, hazard damage, death, rescue and respawn passed.');
} finally {
  await browser.close();
}
