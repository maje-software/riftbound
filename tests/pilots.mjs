// Test the western campaign branch, real interaction order, patrols, final rescue and cable return.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((s) => s.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await b.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      P = D.peek();
    const J = await import('/src/quests/journey.js');
    const { actions, lifts, lineHouse, patrols } = await import('/src/world/pilots.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { pilotHint } = await import('/src/quests/pilots.js');
    const { records } = await import('/src/ui/tracker.js');
    const go = (h) => {
      D.teleport(h.x, h.y);
      P.player.inv = 10;
      D.step(1 / 60, 3);
      D.render();
    };
    const interact = (h) => {
      go(h);
      if (!pilotHint()) throw Error('Missing interaction ' + h.name);
      D.interact();
      D.step(1 / 60, 2);
      D.render();
    };
    const blocked = [...actions.flatMap((s) => s.points), ...lifts, lineHouse, ...patrols]
      .filter((h) => D.collides(h.x, h.y, 16))
      .map((h) => [h.name, h.type, h.x, h.y]);
    const foes = [];
    go(lineHouse);
    const watchers = P.enemies.filter((e) => e.coaster && e.route).length;
    if (J.available(J.questById('pilotshutters'))) throw Error('Final branch opened too early');
    for (const a of actions) {
      const q = J.questById(a.quest);
      if (!J.accept(q)) throw Error('Cannot accept ' + q.id);
      for (const s of q.steps) {
        const step = J.stepOf(q);
        if (step !== s) throw Error('Missing step ' + q.id + ' ' + s.text);
        if (s.type === 'slay') {
          const [x, y] = s.at;
          go({ x, y });
          const e = P.enemies.find((e) => e.type === s.foe && e.hp > 0);
          if (!e) throw Error('Missing named foe ' + s.foe);
          foes.push(e.type);
          e.hp = 0;
          defeatEnemy(e);
          D.step(1 / 60, 2);
        } else if (s.type === 'talk') {
          J.talked(q);
        } else {
          if (a.order.length > 1) {
            interact(a.points[a.order[1]]);
            if (J.story().on[q.id]?.pulled) throw Error('Accepted wrong order');
          }
          for (const k of a.order) {
            const h = a.points[k],
              target = records(true).find((r) => r.q.id === q.id)?.target;
            if (!target || Math.hypot(target.x - h.x, target.y - h.y) > 1) throw Error('Map targeting ' + h.name);
            interact(h);
          }
        }
      }
      if (!J.ready(q) || !P.slots[0].progress.bosses.includes(a.id)) throw Error('No hand-in ' + q.id);
      J.finish(q);
      if (a.i === 0) {
        interact(lifts[0]);
        if (Math.hypot(P.player.x - lineHouse.x, P.player.y - lineHouse.y) > 5) throw Error('Cable to port failed');
        interact(lineHouse);
        if (Math.hypot(P.player.x - lifts[0].x, P.player.y - lifts[0].y) > 5) throw Error('Cable from port failed');
      }
    }
    const log = P.slots[0].progress;
    for (const camp of patrols) {
      interact(camp);
      if (log.bosses.includes('pennant' + camp.id)) throw Error('Stole a guarded pennant');
      const patrol = P.enemies.find((e) => e.pilotCamp === camp.id && e.hp > 0);
      if (!patrol) throw Error('Missing patrol ' + camp.name);
      patrol.hp = 0;
      defeatEnemy(patrol);
      interact(camp);
      if (!log.bosses.includes('pennant' + camp.id) || pilotHint()) throw Error('Missing or repeated flag at ' + camp.name);
    }
    return {
      flags: log.titles.includes('of the Eight Pennants'),
      blocked,
      foes,
      watchers,
      crew: P.slots[0].progress.titles.includes('Pilot of the Strait'),
    };
  });
  console.log('Vesperra cable road', result);
  assert.equal(result.watchers, 8);
  assert.equal(result.foes.length, 4);
  assert.ok(result.crew);
  assert.ok(result.flags);
  assert.deepEqual(result.blocked, []);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
