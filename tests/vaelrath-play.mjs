// End-to-end balance check. One jump to the entrance, then normal input at 10 decisions per second.
// Run with --matrix for the six classes and a stationary control. No invulnerability or direct damage.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const matrix = process.argv.includes('--matrix');
const cases = matrix ? ['ranger', 'warrior', 'mage', 'shadowstalker', 'necromancer', 'hemomancer', 'stationary'] : ['ranger'];
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1200, height: 800 } });
try {
  for (const scenario of cases) {
    const p = await browser.newPage(),
      faults = [];
    p.on('pageerror', (e) => faults.push(e.message));
    await p.goto(base + '?manual&seed=12345');
    const still = scenario === 'stationary';
    const selector = '[data-class=' + (still ? 'ranger' : scenario) + ']';
    await p.waitForSelector(selector);
    await p.click(selector);
    await startCampaign(p);
    const run = await p.evaluate(async (still) => {
      const D = __riftboundDebug,
        P = D.peek(),
        a = P.player,
        s = P.slots[0];
      const { gainXp } = await import('/src/player/progress.js');
      const { learnTalent, myTrees, blockedBy, unspent } = await import('/src/player/talents.js');
      const { dens, aerie: w, shelter } = await import('/src/world/bellCaves.js');
      const { equipmentBases, equipRelic, addRelic, grantPattern } = await import('/src/items/gear.js');
      const { moonGear, moonArms, masterworks } = await import('/src/items/reach.js');
      const { pattern, patternSlots } = await import('/src/items/regalia.js');
      const { state } = await import('/src/core/state.js');
      const { TICK } = await import('/src/core/constants.js');
      const d = dens[2],
        cls = a.classId,
        melee = cls === 'warrior';
      const weapon = {
        ranger: 'bow',
        mage: 'staff',
        warrior: 'axe',
        shadowstalker: 'knives',
        necromancer: 'skull',
        hemomancer: 'chalice',
      }[cls];
      // Use the ordinary XP, talent and equipment calculations. Start the fight with real cooldowns and health.
      while (a.level < 60) gainXp(a.nextXp - a.xp);
      for (const tr of myTrees()) for (const tal of tr.talents) while (!blockedBy(tal)) learnTalent(tal.id);
      if (a.godMode || unspent()) throw Error('Invalid hero setup');
      const wear = () => equipRelic(s.bag.length - 1);
      for (const item of equipmentBases.filter((t) => ['shoulders', 'neck', 'ring', 'trinket', 'cloak'].includes(t.equipSlot))) {
        addRelic(item, 'Rare');
        wear();
      }
      for (const slot of patternSlots) {
        const i = pattern(cls, slot);
        grantPattern(i, i.rarity);
        wear();
      }
      const offhand = melee
        ? 'Watchkeeper Buckler'
        : cls === 'ranger' || cls === 'shadowstalker'
          ? 'Glasswing Quiver'
          : 'Dewweaver Lens';
      addRelic(
        moonGear.find((i) => i.name === offhand),
        'Rare',
      );
      wear();
      if (cls === 'ranger' && !still)
        grantPattern(
          masterworks.find((i) => i.weapon === weapon),
          'Legendary',
        );
      else
        addRelic(
          moonArms.find((i) => i.weapon === weapon),
          'Rare',
        );
      wear();
      const step = (n) => D.step(TICK, n),
        tickRate = Math.round(1 / TICK);
      D.teleport(d.gate.x, d.gate.y + 51);
      step(2);
      D.interact();
      step(4);
      if (w.mode !== 'ready') throw Error('Failed to enter the Kiln');
      const { PI, atan2, sin, cos, hypot } = Math;
      const dist = (u, v = a) => hypot(u.x - v.x, u.y - v.y);
      const at = (p, angle, r) => ({ x: p.x + r * cos(angle), y: p.y + r * sin(angle) });
      const dir = (p, v = a) => atan2(v.y - p.y, v.x - p.x);
      const nearest = (pts) => pts.sort((p, q) => dist(p) - dist(q))[0];
      let e,
        t = 0,
        sig = false,
        ult = false,
        sunder = false,
        used = {},
        timeout = 0,
        was = { x: a.x, y: a.y }; // at the last decision
      const casts = new Set(),
        phases = new Set();
      const closestExit = (h, r, n = 24) => {
        const best = Array.from({ length: n }, (_, j) => at(h, (j * 2 * PI) / n, r)).filter((p) => dist(p, d) < 425);
        return nearest(best);
      };
      const moveTo = (p) => {
        const x = p.x - a.x,
          y = p.y - a.y;
        D.keys({ w: y < -15, a: x < -15, s: y > 15, d: x > 15 });
      };
      while (!s.sim.dead && w.mode !== 'dead' && w.mode !== 'clear' && timeout++ < 2100) {
        if (!e) {
          moveTo(d);
          step(tickRate / 10);
          e = P.enemies.find((v) => v.kind === 'hearthwyrm');
          continue;
        }
        const here = dir(e),
          range = dist(e);
        s.live.aimWorld = { x: e.x, y: e.y };
        D.aim(e.x, e.y);
        // A geared Ranger can now finish before Sunder. Defend through the last
        // phase's opening rotation and resume fire once the wheel actually lands.
        if (w.marks.some((h) => h.type === 'wheel' && h.hit)) sunder = true;
        const defend = cls === 'ranger' && !still && w.phase === 3 && !sunder;
        D.hold(!defend);
        if (defend) {
          if (a.hp < 0.73 * a.max) D.cast(3);
        } else {
          if ((!melee || range < 145) && (!ult || a.ultReady <= state.time)) {
            D.act({ type: 'ultimate' });
            ult = true;
          }
          if ((!melee || range < 145) && (!sig || (a.sigReady <= state.time && a.energy >= 48))) {
            D.act({ type: 'signature' });
            sig = true;
          }
          for (const j of melee ? [4, 2, 3, 1] : cls === 'shadowstalker' ? [4, 1, 2] : [2, 3, 1]) {
            if (
              (melee && j === 4 && (range < 200 || w.marks.some((h) => !h.hit))) ||
              (melee && j !== 4 && range > 145) ||
              s.sim.skillCooldowns[j] > 0 ||
              a.energy < s.skills[j].cost + 15 ||
              (j === 3 && a.hp > 0.73 * a.max) ||
              (j === 2 && cls === 'ranger' && used[2])
            )
              continue;
            D.cast(j);
            used[j] = (used[j] || 0) + 1;
            break;
          }
        }
        let target = at(e, here, melee ? 71 : 280);
        // Jump every ring that is about to arrive: the tides and the one from his landing. It takes longer to catch a runner.
        const arrives = (h) => (dist(h) - 23 - 35 - (h.age - h.wait) * 360) / (360 + 10 * (dist(h, was) - dist(h)));
        if (!still && w.marks.some((h) => h.type === 'wave' && arrives(h) > 0.07 && arrives(h) < 0.3)) D.act({ type: 'jump' });
        was = { x: a.x, y: a.y };
        // React to the first other warning after a short delay. Stay inside the arena.
        const pending = w.marks
          .filter((h) => !h.hit && h.age > 0.18 && h.type !== 'wave')
          .sort((p, q) => p.wait - p.age - (q.wait - q.age));
        const h = pending[0];
        if (still) target = a;
        else if (h) {
          if (h.type === 'sanctum') target = nearest([0, 1, 2].map((i) => shelter(h, h.a, i)));
          if (h.type === 'fan') {
            const mult = pending.filter((m) => m.type === 'fan').length;
            const other = pending[1],
              sign = mult > 1 ? Math.sign(h.a - other.a) : Math.sign(sin(here - h.a)) || 1;
            // The nearer side, unless the wall is in the way there: along it one ends up in the flames.
            const sides = [sign, -sign].map((v) => at(h, h.a + v * (mult > 1 ? 1.22 : 0.95), melee ? 70 : 200));
            target = sides.find((v) => dist(v, d) <= d.r - 86) || sides[0];
          }
          if (h.type === 'tail') target = nearest([at(h, here, 61), closestExit(h, 401)]);
          if (h.type === 'plunge') target = closestExit(h, 222);
          if (h.type === 'meteor') target = at(d, dir(d) + 0.86, 230);
          if (h.type === 'cross' || h.type === 'wheel') {
            const n = h.type === 'cross' ? 4 : 6;
            target = nearest(
              Array.from({ length: n }, (_, j) => at(h, h.a + ((j + 0.5) * PI * 2) / n, 179)).filter((v) => dist(v, d) < 452),
            );
          }
        }
        if (!still && dist(target, d) > d.r - 86) target = at(d, dir(d, target), d.r - 86);
        moveTo(target);
        if (
          h &&
          !still &&
          dist(a, d) < d.r - 220 &&
          dist(target) > 149 &&
          h.wait - h.age < 0.83 &&
          h.wait - h.age > 0.24 &&
          a.energy >= 19 &&
          !a.dashCd &&
          h.type !== 'meteor'
        )
          D.dash();
        phases.add(w.phase);
        casts.add(e.cast);
        step(tickRate / 10);
        t = w.total || t;
      }
      D.hold(false);
      D.keys({});
      return {
        hero: cls,
        dead: s.sim.dead,
        won: w.mode === 'dead' || w.mode === 'clear',
        seconds: +t.toFixed(2),
        phases: [...phases],
        casts: [...casts],
        sunder,
        mantle: s.progress.unclaimed?.some((d) => d.item?.name === 'Wyrmheart Mantle'),
      };
    }, still);
    console.log(scenario, run);
    assert.deepEqual(faults, []);
    if (still) assert(run.dead && !run.won, 'A stationary player should die');
    else {
      assert(run.won && !run.dead && run.mantle, 'Expected victory and first-clear loot');
      assert.deepEqual(run.phases, [1, 2, 3]);
      assert(run.seconds > 30 && run.seconds < 176, 'Fight should last through multiple attacks but be winnable before fury');
      assert(run.casts.includes('breath') && run.casts.includes('sanctum') && run.casts.includes('wheel'));
      if (run.hero === 'ranger') assert(run.sunder, 'Sunder should resolve while the Ranger is alive');
    }
    await p.close();
  }
} finally {
  await browser.close();
}
