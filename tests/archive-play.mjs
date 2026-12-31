// End-to-end balance check. Warp between books before the pull, then normal input at 10 decisions per second.
// Run with --matrix for the six classes and a stationary control, or --classes=mage,warrior for some of them.
// No invulnerability or direct damage.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
// What each scenario must do. The five other classes are printed for reading the balance; whether they win is not required.
const scenarios = {
  ranger: 'win',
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
      const { archiveDoor, archiveSeals, archivePoint: pt, archiveWall, archiveHall: r } = await import('/src/world/archive.js');
      const { archive: w, sheltered, strikes } = await import('/src/encounters/archive.js');
      const { shapes, touches, shapeLife, AFTERGLOW } = await import('/src/combat/shapes.js');
      const { hypot, abs, cos, sin, PI, atan2 } = Math;
      const dist = (p, q = a) => hypot(p.x - q.x, p.y - q.y);
      const pillars = r.pillars.map(([x, y]) => pt(x, y));
      function blocked(from, to, obstacle, clearance = 90) {
        const dx = to.x - from.x,
          dy = to.y - from.y;
        const u = Math.min(1, Math.max(0, ((obstacle.x - from.x) * dx + (obstacle.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
        return dist(obstacle, { x: from.x + u * dx, y: from.y + u * dy }) < clearance;
      }
      const move = (p) => {
        for (const q of pillars) {
          if (!blocked(a, p, q) || dist(a, p) < 12) continue;
          let best = Infinity,
            way;
          for (let i = 0; i < 24; i++) {
            const v = polar(q, (i * PI) / 12, 137);
            if (blocked(a, v, q, Math.min(90, dist(a, q) - 0.1))) continue;
            const score = dist(a, v) + dist(v, p) + (blocked(v, p, q) ? 168 : 0);
            if (score < best) {
              best = score;
              way = v;
            }
          }
          if (way) p = way;
        }

        const x = p.x - a.x,
          y = p.y - a.y;
        D.keys({ w: y < -10, a: x < -10, s: y > 10, d: x > 10 });
      };
      const nearest = (pts) => pts.sort((p, q) => dist(p) - dist(q))[0];
      const polar = (p, angle, d) => ({ x: p.x + d * cos(angle), y: p.y + d * sin(angle) });
      // The encounter now layers rotating beams, blades and mirrored faults on top of the book.
      // Read only visible tells. Try the eight movement directions against the next second
      // of the pattern, preferring the normal chapter strategy when the route is clear.
      function sidestep(goal) {
        const threats = shapes.filter((h) => h.reckoning && h.age >= 0 && h.age < shapeLife(h) - AFTERGLOW);
        if (!threats.length || w.marks.some((m) => m.type === 'eye')) return goal;
        let best = Infinity, choice = goal;
        for (const p of [goal, a, ...Array.from({ length: 8 }, (_, i) => polar(a, i * PI / 4, 240))]) {
          let cost = 0;
          for (let i = 1; i <= 10; i++) {
            const t = i / 10, u = Math.min(1, (240 * t) / (dist(p) || 1));
            const q = { x: a.x + u * (p.x - a.x), y: a.y + u * (p.y - a.y) };
            if (archiveWall(q.x, q.y, a.r)) {
              cost += 1000;
              break;
            }
            cost += dist(q, goal) / 240;
            for (const h of threats) {
              const age = h.age + t;
              if (age >= h.delay && age <= shapeLife(h) - AFTERGLOW && touches(h, q.x, q.y, a.r + 10, age))
                cost += 100 / i;
            }
            for (const m of w.marks) {
              const when = m.age + t - m.wait;
              if (when >= 0 && when < m.life && strikes(m, q, when)) cost += (m.type === 'ward' ? 2500 : 85) / i;
            }
          }
          if (cost < best) {
            best = cost;
            choice = p;
          }
        }
        return choice;
      }
      const go = (p) => {
        D.teleport(p.x, p.y);
        step(3);
        D.interact();
        step(4);
      };
      go(archiveDoor);
      go(archiveSeals[0]);
      go(archiveSeals[1]);
      go(r);
      if (w.mode !== 'fight') throw Error('Failed to start: ' + w.mode);
      if (a.z !== 0) throw Error('Player is not standing on the Archive floor');
      const n = tickRate / 10;
      let ult = false,
        sig = false,
        timeout = 0,
        lastHP = a.hp,
        prev = '',
        phase = 0,
        seconds = 0;
      const wards = new Set(),
        trace = [],
        casts = new Set(),
        phases = new Set(),
        used = {};
      while (!s.sim.dead && w.mode !== 'fall' && w.mode !== 'cleared' && timeout++ < 2300) {
        const e = P.enemies.find((v) => v.kind === 'orryx' && v.hp > 0);
        seconds = +w.elapsed.toFixed(2);
        if (!e) {
          D.keys({});
          D.hold(false);
          step(n);
          continue;
        }
        phases.add(w.phase);
        casts.add(e.cast);
        for (const m of w.marks) if (m.type === 'ward') wards.add(m.index);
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
        // Current weapon cadence can end chapter three before the wards. Stop
        // dealing burst damage and resume when the numbered wards appear.
        const focusWards = cls === 'ranger' && !still && w.phase === 3 && e.hp < 0.18 * e.max &&
          !casts.has('rewrite');
        D.hold(!focusWards);
        if (focusWards) {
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

        const h = w.marks.find(
          (h) =>
            h.age > 0.12 &&
            (h.type === 'wave'
              ? (h.age - h.wait) * h.speed < dist(h) + 34
              : h.type === 'ward' || h.type === 'eye'
                ? h.age < h.wait
                : h.age < h.wait + h.life),
        );
        const angle = atan2(a.y - e.y, a.x - e.x);
        let target = polar(e, angle, melee ? 65 : 157);
        if (h) {
          const remain = h.wait - h.age;
          if (h.type === 'eye') {
            target = nearest(r.pillars.map(([x, y]) => pt(x * 1.19, y * 1.19 + 22)));
            if (sheltered(h, a)) target = a;
            else if (dist(target) > 290 && a.dash <= 0 && remain < dist(target) / 210 + 0.65) {
              move(target);
              D.dash();
            }
          }
          if (h.type === 'ward')
            target =
              nearest(
                w.marks
                  .filter((m) => m.type === 'ward' && m.age < m.wait)
                  .sort((x, y) => x.wait - y.wait)
                  .slice(0, 1),
              ) || a;
          if (h.type === 'hands' || h.type === 'blades') target = e;
          if (h.type === 'hands' && dist(e) > 290 && remain > 0 && remain < 1.5) {
            move(target);
            D.dash();
          }
          if (h.type === 'stroke') {
            const d = angle - h.angle;
            target = polar(e, h.angle + (cos(d) > 0 ? 0 : PI) + (sin(d) > 0 ? 1 : -1) * (cos(d) > 0 ? 1 : -1) * 0.45, 162);
          }
          if (h.type === 'ink' || h.type === 'impact') {
            const d = h.type === 'ink' ? 180 : 266;
            const mark = w.marks.filter((m) => m.type === h.type);
            target =
              nearest(
                Array.from({ length: 24 }, (_, i) => polar(h, (i * PI) / 12, d)).filter(
                  (p) => !archiveWall(p.x, p.y, 30) && mark.every((q) => dist(p, q) > q.r + 27) && dist(p, r) < 660,
                ),
              ) || r;
          }
          if (h.type === 'wave') {
            target = a;
            if (remain + dist(h) / h.speed < 0.34 && !a.jumpT) D.act({ type: 'jump' });
          }
          if (h.type === 'tiles') {
            const ink=w.marks.filter(q=>q.type==='ink');
            const x=Math.floor((a.x-r.x)/120),y=Math.floor((a.y-r.y)/80);
            const safe=[];
            for(let i=x-2;i<=x+2;i++)for(let j=y-3;j<=y+3;j++){
              if((i+j+h.parity)%2===0)continue;
              const q=pt(120*i+60,80*j+40);
              if(ink.every(v=>dist(q,v)>v.r+35)&&!archiveWall(q.x,q.y,30))safe.push(q);
            }
            target=nearest(safe)||a;
          }
          if(h.type==='hands'){
            const spin=h.angle+h.spin*Math.max(0,h.age-h.wait+.12);
            const poses=Array.from({length:4},(_,i)=>polar(h,spin+PI/4+i*PI/2,201));
            target=nearest(poses.filter(p=>!archiveWall(p.x,p.y,34)))||e;
            if(dist(h)<184)target=polar(h,atan2(a.y-h.y,a.x-h.x)+.2*Math.sign(h.spin),231);
            if(dist(target)>270&&remain>.8&&!a.dashCd){move(target);D.dash();}
          }
          const margin=w.marks.find(m=>m.type==='margin'&&m.age<m.wait+m.life);
          if(margin)target=margin.vertical?{x:margin.x,y:a.y}:{x:a.x,y:margin.y};
          if(w.marks.some(m=>m.type==='wave'&&Math.abs(m.wait-m.age+dist(m)/m.speed-.18)<.13)&&!a.jumpT)D.act({type:'jump'});
        }
        move(still ? a : sidestep(target));
        step(n);
      }
      return {
        hits:s.lastHits?.map(h=>h.name),
        seconds,
        won: w.mode === 'fall' || w.mode === 'cleared',
        dead: s.sim.dead,
        godMode: !!a.godMode,
        health: a.hp,
        trace: trace.slice(-18),
        wards: [...wards],
        casts: [...casts],
        phases: [...phases],
        reward: s.progress.unclaimed?.some(({ item: i }) => i?.name === 'The Thirteenth Hour'),
      };
    }, still);
    console.log(scenario, run);
    assert.deepEqual(faults, []);
    if (scenarios[scenario] === 'win') {
      assert(run.won && run.reward && !run.dead && !run.godMode, 'Ranger should clear all chapters with live damage');
      assert.deepEqual(run.phases, [1, 2, 3]);
      assert.deepEqual(run.wards, [1, 2, 3]);
      assert(run.seconds > 60 && run.seconds < 210);
      for (const cast of ['tiles', 'eye', 'hands', 'wave', 'rewrite']) assert(run.casts.includes(cast), cast);
    }
    if (scenarios[scenario] === 'die') assert(run.dead && !run.won, 'Standing still should be deadly');
    await p.close();
  }
} finally {
  await browser.close();
}
