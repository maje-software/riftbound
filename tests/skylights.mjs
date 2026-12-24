// Surface openings, assisted jumps, basalt landings and the connected map under the mainland.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
try {
  const errors = [];
  const p = await openGame(browser, { classId: 'warrior', errors });
  const result = await p.evaluate(async () => {
    const D = __riftboundDebug;
    const { player: a, state } = await import('/src/core/state.js');
    const { chasms, inChasm, openCut } = await import('/src/world/chasms.js');
    const { fault, faultAt } = await import('/src/world/faults.js');
    const { ROPE_TIME } = await import('/src/world/air.js');
    const { descents } = await import('/src/world/crossings.js');
    const { camps, ropes, galleries } = await import('/src/world/underlands.js');
    const { mouths, inCave, halls } = await import('/src/world/caves.js');
    const { collides } = await import('/src/world/collision.js');
    const { belowDaylight } = await import('/src/world/air.js');
    const { chartKey } = await import('/src/core/scout.js');
    const { DEEP, OVERWORLD_WIDTH, world } = await import('/src/core/constants.js');
    const check = (ok, text) => {
      if (!ok) throw Error(text);
    };
    D.peek().enemies.length = 0;
    const tick = (n) => D.step(1 / 60, n);
    const jump = () => D.act({ type: 'jump' });
    const go = (p) => {
      D.keys({});
      D.teleport(p.x, p.y);
      tick(2);
    };
    const steps = chasms.filter((c) => c.steps);
    let jumps = 0;
    for (const c of steps) {
      const { name } = c.launch;
      const strike = 7.25 - Math.abs(c.seed % 8);
      const hazard = fault(c, strike);
      if (hazard) {
        check(faultAt(hazard.x, hazard.y, strike - 1)?.warning, 'missing fault warning ' + name);
        check(faultAt(hazard.x, hazard.y, strike)?.active, 'missing impact ' + name);
      }
      for (const path of [c.steps, c.steps.slice().reverse()]) {
        go(path[0]);
        for (const [i, p] of path.entries()) {
          if (!i) continue;
          const start = path[i - 1];
          const gapX = (p.x + start.x) / 2,
            gapY = (p.y + start.y) / 2;
          if (!p.shore && !start.shore)
            check(inChasm(gapX, gapY) && openCut(gapX, gapY) === c.launch, 'no open gap at ' + name + ' ' + i);
          jump();
          tick(18);
          check(a.jumpT && !a.shaftUntil && chartKey() === 'ground', 'airborne over ' + name + ' ' + i);
          tick(32);
          check(!inChasm(a.x, a.y, a.r) && !a.fallT && Math.hypot(a.x - p.x, a.y - p.y) < 2, 'missed ' + name + ' ' + i);
          jumps++;
        }
      }
      // Stepping off the side leads into the same cavern as the rope.
      go(c.steps[2]);
      D.keys({ d: true });
      jump();
      tick(38);
      D.keys({});
      tick(52);
      check(!state.dead && !a.fallT && chartKey() === 'deep', 'side jump ' + name);
    }
    const mazes = chasms.filter((c) => c.maze);
    check(mazes.length === 3, 'missing maze');
    for (const c of mazes) {
      // Walk the full main shelf, including both banks and every turn.
      const { tryMove } = await import('/src/world/collision.js');
      const path = c.shelves[0].line,
        walker = { x: path[0][0], y: path[0][1], r: 16 };
      for (const [x, y] of path.slice(1)) {
        check(
          !tryMove(walker, x, y) && Math.hypot(walker.x - x, walker.y - y) < 1,
          'blocked maze ' + c.launch.name + ' ' + x + ',' + y,
        );
      }
    }
    let shelves = 0;
    for (const c of chasms.filter((c) => c.launch)) {
      const m = c.launch;
      check(!collides(m.x, m.y, a.r) && !collides(m.x, m.y + 60, a.r), 'blocked rope approach ' + m.name);
      if (c.bridge) check(!openCut(c.x, c.y) && !inChasm(c.x, c.y, a.r), 'deck falls through ' + m.name);
      for (let i = 0; i <= c.n; i++) {
        const [x, y] = c.north[i];
        for (let j = 0; j <= 6; j++) {
          check(inCave(x, y + ((c.south[i][1] - y) * j) / 6 + DEEP, 24), 'no floor under ' + m.name + ' at ' + x + ',' + y);
          shelves++;
        }
      }
      go(m);
      jump();
      tick(18);
      check(a.jumpT && a.y < m.y - 30, 'no leap to rope ' + m.name);
      tick(29);
      check(a.shaftUntil && !state.dead, 'no fall ' + m.name);
      check(a.ropeRide === m.name && chartKey() === 'ground', 'missed braid ' + m.name);
      tick(Math.round(ROPE_TIME * 30) - 12);
      check(
        chartKey() === 'deep' && a.shaftUntil && belowDaylight(a) > 75 && belowDaylight(a) < 125,
        'no visible descent ' + m.name,
      );
      if (m === descents[0]) D.render();
      tick(Math.ceil(ROPE_TIME * 30) + 11);
      check(chartKey() === 'deep' && !a.fallT && !state.dead && belowDaylight(a) < 221, 'no upper shelf ' + m.name);
      check(Math.hypot(a.x - m.target.x, a.y - DEEP - m.target.y) < 1, 'moved landing ' + m.name);
      if (m === descents[0]) D.render();
      check(!a.ropeRide && !a.shaftUntil, 'rope did not release ' + m.name);
      D.interact();
      tick(4);
      check(chartKey() === 'deep' && a.rising && a.ropeRide === m.name, 'climb skipped ' + m.name);
      D.keys({ w: true });
      tick(65);
      D.keys({});
      tick(10);
      check(a.rising && a.rising.t > 0.4 && a.rising.t < 0.5, 'rope climb or pause ' + m.name);
      D.keys({ w: true });
      for (let i = 0; i < 100 && a.rising; i++) tick(1);
      D.keys({});
      check(chartKey() === 'ground' && !a.fallT && Math.abs(a.y - m.y - 60) < 2, 'rope failed ' + m.name);
    }
    const cell = 51,
      w = Math.ceil(OVERWORLD_WIDTH / cell),
      h = Math.ceil(world.h / cell);
    const q = new Uint32Array(w * h),
      seen = new Uint8Array(q.length);
    let n = 0,
      head = 0;
    const push = (i) => {
      if (i < 0 || i >= q.length || seen[i]) return;
      seen[i] = 1;
      if (!inCave((i % w) * cell, DEEP + Math.floor(i / w) * cell, 16)) return;
      seen[i] = 2;
      q[n++] = i;
    };
    const index = (x, y) => Math.round(x / cell) + w * Math.round((y - DEEP) / cell);
    push(index(mouths[0].x, mouths[0].y + DEEP));
    while (head < n) {
      const i = q[head++];
      push(i + w);
      push(i - w);
      if (i % w) push(i - 1);
      if (i % w !== w - 1) push(i + 1);
    }
    const reachable = ({ x, y }) => seen[index(x, y)] === 2;
    const hubs = galleries.filter((o) => o.id != null && inCave(o.x, o.y, 60));
    for (const m of mouths) check(reachable({ x: m.x, y: m.y + DEEP }), 'cut off original hall ' + m.name);
    for (const m of [...camps, ...ropes, ...hubs]) check(reachable(m), 'isolated ' + (m.name || m.id));
    check(!halls.some((h) => h.kind === 'vault' && reachable(h)), 'bypassed vault gate');
    check(n > q.length * 0.61, 'sparse underworld');
    check(new Set(hubs.map((h) => h.biome)).size === 8, 'missing cavern region');
    check(ropes.length === 27, 'missing descent');
    check(camps.length === 12 && ropes.length === descents.length && steps.length >= 3, 'missing crossings or camps');
    return { jumps, shelves, launches: descents.length, hubs: hubs.length, reach: Math.round((n / q.length) * 100) };
  });
  assert.deepEqual(errors, []);
  console.log('Skylight checks passed', result);
} finally {
  await browser.close();
}
