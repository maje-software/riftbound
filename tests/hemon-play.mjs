// End-to-end balance check. Warp to the chalice before the pull, then normal input at 10 decisions per second.
// Run with --matrix for the six classes and a stationary control, or --classes=mage,warrior for some of them.
// No invulnerability or direct damage.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
// What each scenario must do. No class wins with this simple play: the ranger has to break the first heart within 45 seconds
// and to live until the king has risen again. The five others are printed for reading the balance.
const scenarios = {
  ranger: 'first heart',
  warrior: 'any',
  mage: 'any',
  shadowstalker: 'any',
  necromancer: 'any',
  hemomancer: 'any',
  stationary: 'die',
};
const asked = process.argv
  .find((v) => v.startsWith('--classes='))
  ?.slice(10)
  .split(',');
const cases = asked || (process.argv.includes('--matrix') ? Object.keys(scenarios) : ['ranger']);
for (const name of cases) assert(scenarios[name], `No scenario "${name}". There are: ${Object.keys(scenarios).join(', ')}`);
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

      const { equipmentBases, equipRelic, addRelic, grantPattern } = await import('/src/items/gear.js');
      const { moonGear, moonArms, masterworks } = await import('/src/items/reach.js');
      const { pattern, patternSlots } = await import('/src/items/regalia.js');
      const { state } = await import('/src/core/state.js');
      const { TICK } = await import('/src/core/constants.js');
      const cls = a.classId,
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
      if (!still)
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

      const { citadel } = await import('/src/world/citadel.js');
      const { court: r, crown: w } = await import('/src/world/bloodCourt.js');
      const { touches, tempo } = await import('/src/encounters/hemon.js');
      const { hypot, abs, cos, sin, PI } = Math;
      const dist = (p, q = a) => hypot(p.x - q.x, p.y - q.y);
      const move = (p) => {
        const x = p.x - a.x,
          y = p.y - a.y;
        D.keys({ w: y < -10, a: x < -10, s: y > 10, d: x > 10 });
      };
      const nearest = (pts) => pts.sort((p, q) => dist(p) - dist(q))[0];
      const polar = (p, angle, d) => ({ x: p.x + d * cos(angle), y: p.y + d * sin(angle) });
      const go = (p) => {
        D.teleport(p.x, p.y);
        step(3);
        D.interact();
        step(4);
      };

      s.progress.blackwake = true;
      s.progress.courtSteps = 3; // Isolate the king at the final checkpoint.
      go(citadel);
      go(r);
      if (w.mode !== 'fight') throw Error('Failed to start: ' + w.mode);
      if (a.z !== 0) throw Error('Player is not standing on the court floor');
      const n = tickRate / 10;
      let ult = false,
        sig = false,
        timeout = 0,
        lastHP = a.hp,
        prev = '',
        phase = 0,
        seconds = 0;
      const trace = [],
        broke = {}, // phase -> when the king entered it, in seconds
        casts = new Set(),
        phases = new Set(),
        used = {};
      while (!s.sim.dead && w.mode === 'fight' && timeout++ < 2300) {
        const e =
          P.enemies.find((v) => v.hp > 0 && ['redMarshal', 'heartAbbess'].includes(v.kind)) ||
          P.enemies.find((v) => v.kind === 'hemon' && v.hp > 0);
        seconds = +w.elapsed.toFixed(2);
        if (!e) {
          D.keys({});
          D.hold(false);
          step(n);
          continue;
        }
        phases.add(w.phase);
        casts.add(e.cast);
        broke[w.phase] ??= seconds;
        if (a.hp < lastHP || prev !== e.cast || phase !== e.phase) {
          trace.push(
            [
              seconds,
              e.phase,
              e.cast,
              Math.round((e.hp / e.max) * 100),
              Math.round((100 * a.hp) / a.max),
              Math.round(a.x - r.x),
              Math.round(a.y - r.y),
              Math.round(a.z),
            ].join(' '),
          );
        }
        lastHP = a.hp;
        prev = e.cast;
        phase = e.phase;
        const range = dist(e);
        s.live.aimWorld = { x: e.x, y: e.y };
        D.aim(e.x, e.y);
        D.hold(true);
        {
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
              (melee && j === 4 && (range < 200 || w.marks.length)) ||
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

        // Read the visible warnings, choose a reachable position, jump only the blast or the surge.
        const warns = w.marks.filter((h) => h.age > 0.12 && h.wait - h.age < 1.38 / tempo);
        let target = a,
          best = Infinity;
        for (let k = 0; k < 49; k++) {
          const p = k ? polar(a, (k * PI) / 8, 45 + Math.floor((k - 1) / 16) * 65) : a;
          if (dist(p, r) > 490) continue;
          let cost = dist(p) * 0.4 + abs(dist(p, e) - (melee ? 65 : 212)) * 0.3 + dist(p, r) * 0.08;
          for (const h of warns) {
            const t = h.wait - h.age;
            if (h.type === 'wave' || h.type === 'shove') continue;
            if (h.type === 'draw') {
              cost += Math.max(0, 295 - dist(p, h)) * 4;
              continue;
            }
            if (h.type === 'writ') {
              cost += Math.max(0, dist(p, h) - 59) * (t < 0.45 ? 6 : 0.9);
            } else if (touches(h, p, 0)) cost += 1200 / (1 + Math.max(-0.1, t));
          }
          if (cost < best) {
            target = p;
            best = cost;
          }
        }
        if (
          !still &&
          warns.some((h) => {
            const t = h.wait - h.age + (h.type === 'wave' ? dist(h) / (tempo * h.speed) : 0);
            return ['wave', 'shove'].includes(h.type) && t > 0 && t < 0.27;
          }) &&
          !a.jumpT
        )
          D.act({ type: 'jump' });
        move(still ? a : target);
        step(n);
      }
      return {
        seconds,
        tempo,
        won: w.mode === 'coronation',
        dead: s.sim.dead,
        godMode: !!a.godMode,
        health: a.hp,
        trace: trace.slice(-10),
        casts: [...casts],
        phases: [...phases],
        broke,
        reward: s.progress.bosses.includes('hemon'),
      };
    }, still);
    console.log(scenario, run);
    assert.deepEqual(faults, []);
    assert(!run.godMode && (run.dead || run.won));
    if (scenarios[scenario] === 'first heart') {
      assert(run.tempo >= 1.5);
      assert(run.broke[2] < 45, `The ranger does too little: ${JSON.stringify(run)}`);
      for (const cast of ['draw', 'shove', 'writ', 'rings', 'echo', 'blade']) assert(run.casts.includes(cast), cast);
    }
    if (run.won) assert(run.reward && run.phases.length === 3 && !run.dead);
    if (scenarios[scenario] === 'die') assert(run.dead && !run.won, 'Standing still should be deadly');
    await p.close();
  }
} finally {
  await browser.close();
}
