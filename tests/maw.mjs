// The Cleansing Maw: every level gets in, the choir, all four phases of Seraphel, her breath in the open and behind a pillar,
// strength by level, the reward.
// Needs `npm run dev`.   node tests/maw.mjs [baseUrl]     (two players in the raid: tests/factions.mjs --only online)
import puppeteer, { base, startCampaign } from './browser.mjs';

const problems = [],
  check = (c, m) => {
    if (!c) problems.push(m);
  };
const b = await puppeteer.launch({ headless: 'new', defaultViewport: { width: 1280, height: 800 }, protocolTimeout: 240000 });
const p = await b.newPage();
p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
await p.goto(base + '?seed=12345&manual', { waitUntil: 'load' });
await p.waitForFunction(() => !!window.__riftboundDebug?.peek, { timeout: 60000 });
await startCampaign(p);
const r = await p.evaluate(async () => {
  const { MAW_GATE, OVERWORLD_WIDTH: edge } = await import('/src/core/constants.js');
  const D = window.__riftboundDebug,
    P = D.peek(),
    me = P.player,
    m = P.maw,
    dt = 1 / 60,
    out = {};
  const level = (n) => {
    me.level = n;
    me.nextXp = 1e9;
    me.max = me.hp = 100 + 8 * n;
    me.shotDamage = 28 + 4 * n;
  };
  const enter = () => {
    D.teleport(MAW_GATE.x, MAW_GATE.y + 95);
    D.step(dt, 3);
    D.interact();
    D.step(dt, 3);
    return me.x > edge;
  };
  // Behind the nearest whole pillar, seen from Seraphel.
  const hide = () => {
    const e = m.boss,
      q = m.pillars
        .filter((q) => q.whole)
        .sort((a, c) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(c.x - me.x, c.y - me.y))[0];
    if (!q) return false;
    const d = Math.hypot(q.x - e.x, q.y - e.y);
    me.x = q.x + ((q.x - e.x) / d) * 75;
    me.y = q.y + ((q.y - e.y) / d) * 75;
    return q;
  };
  level(20);
  out.low = enter();
  level(70);
  out.inside = enter();
  // The choir: standing still hurts a lot.
  D.teleport(edge + 2350, 9300);
  let least = 1;
  for (let i = 0; i < 600; i++) {
    D.step(dt);
    least = Math.min(least, me.hp / me.max);
    me.hp = me.max;
  }
  out.choir = m.mode;
  out.blow = 1 - least;
  out.cantors = P.enemies.filter((e) => e.kind === 'mawCantor').map((e) => e.max);
  const strike = (e) => {
    D.teleport(e.x, e.y + e.r + 30);
    me.inv = 5;
    me.energy = 100;
    me.hp = me.max;
    D.aim(e.x, e.y);
    D.cast(0);
    D.step(dt);
  };
  // One alone rises again; both together stay down.
  const two = P.enemies.filter((e) => e.kind === 'mawCantor');
  two[0].hp = 1;
  for (let i = 0; i < 90 && !(two[0].asleep > 0); i++) strike(two[0]);
  out.sleeps = two[0].asleep > 0;
  for (let i = 0; i < 1500 && two[0].asleep > 0; i++) {
    me.inv = 5;
    me.hp = me.max;
    D.step(dt);
  }
  out.rises = two[0].hp > two[0].max * 0.2 && m.mode === 'choir';
  for (const e of two) {
    e.hp = 1;
    for (let i = 0; i < 90 && !(e.asleep > 0) && m.mode === 'choir'; i++) strike(e);
  }
  D.step(dt, 5);
  out.hall = m.mode;
  D.teleport(edge + 2350, 7900);
  for (let i = 0; i < 900 && m.mode !== 'fight'; i++) {
    me.hp = me.max;
    D.step(dt);
  }
  out.fight = m.mode;
  out.bossHp = m.boss?.max;
  // Her breath: deadly in the open, survived behind a pillar, which breaks. The first one meets the hero in the open, behind a
  // shield that shows how hard it is. Each share of her health belongs to one phase.
  const phases = new Set(),
    moves = new Set();
  let halos = 0;
  let breaths = 0,
    survived = 0,
    broken = 0;
  for (const share of [1, 0.69, 0.39, 0.11]) {
    m.boss.hp = Math.min(m.boss.hp, m.boss.max * share);
    for (let i = 0; i < 1800 && m.mode === 'fight'; i++) {
      phases.add(m.phase);
      for (const s of P.shapes) moves.add(s.kind);
      const halo = P.shapes.filter((s) => s.maw && s.label === 'Seraphel · halo');
      if (halo.length >= 2 && halo[0].age >= 0 && halo[0].age < dt * 2) {
        halos++;
        for (const [index, s] of halo.entries()) {
          if (index && s.age >= 0) throw Error('Halo telegraphed too early');
          if (Math.abs(s.delay - s.age + halo[0].age - 1.35 - 1.15 * index) > 1e-6) throw Error('Halo timing drift');
        }
      }
      const last = m.swallow > 0 && m.swallow <= dt, // it burns with this tick
        open = last && !breaths,
        behind = m.swallow > 0 && m.swallow < 0.6 && breaths && hide();
      if (open) {
        P.shapes.length = 0; // nothing else may touch the shield
        Object.assign(me, { x: m.boss.x, y: m.boss.y + m.boss.r + 30, barrier: 1e6, barrierUntil: 1e9 });
      }
      me.inv = open || behind ? 0 : 5;
      me.hp = me.max;
      D.step(dt);
      if (!last) continue;
      breaths++;
      if (open) {
        out.open = (1e6 - me.barrier) / me.max;
        me.barrier = 0;
      } else if (behind) {
        if (me.hp === me.max) survived++;
        if (!behind.whole) broken++;
      }
    }
  }
  if (!halos) throw Error('Missing sequential halos');
  out.phases = [...phases];
  out.moves = [...moves];
  out.behind = [breaths - 1, survived, broken];
  out.lives = m.mode === 'fight';
  out.edge = Math.round(m.edge);
  // The reward.
  for (let i = 0; i < 600 && m.mode === 'fight'; i++) {
    m.boss.hp = Math.min(m.boss.hp, 1);
    if (m.swallow > 0) hide();
    else strike(m.boss);
    me.inv = 5;
    me.hp = me.max;
    D.step(dt);
  }
  D.step(dt, 30);
  (await import('/tests/collect.mjs')).collect();
  out.dead = m.mode;
  out.relic = P.bag.some((i) => i.name === 'Halo of the Unfinished');
  out.quest = P.progress.bosses.includes('maw');
  for (let i = 0; i < 20 && me.x > edge; i++) {
    D.teleport(edge + 2350, 7300 + i * 20);
    D.step(dt);
    D.interact();
    D.step(dt, 2);
  }
  out.out = me.x < edge;
  // Strength follows the level, and no further than 75. Each try ends with the hero's death in the choir.
  const start = (n) => {
    level(n);
    enter();
    D.teleport(edge + 2350, 9300);
    D.step(dt, 20);
    const e = P.enemies.find((e) => e.kind === 'mawCantor');
    const hp = e?.max;
    me.hp = 0.01;
    me.inv = 0;
    for (let i = 0; i < 1200 && m.mode !== 'idle'; i++) {
      if (!P.slots[0].sim.dead) {
        me.hp = 0.01;
        me.inv = 0;
      }
      D.step(dt);
    }
    for (let i = 0; i < 600; i++) D.step(dt);
    return hp;
  };
  out.scale = [45, 75, 120].map(start);
  out.reset = m.mode;
  return out;
});
console.log(JSON.stringify(r));
await b.close();
check(r.low && r.inside, 'the door should let every level in (only a level is recommended)');
check(r.choir === 'choir' && r.blow > 0.35, `the choir: ${r.choir}, hardest blow ${r.blow}`);
check(r.sleeps && r.rises && r.hall === 'hall', `the two cantors: ${r.sleeps} ${r.rises} ${r.hall}`);
check(r.fight === 'fight' && r.phases.join() === '1,2,3,4' && r.moves.length >= 4, `phases ${r.phases}, attacks ${r.moves}`);
check(r.lives && r.open >= 1, `her breath in the open took ${r.open} times the hero's health`);
check(
  r.behind[0] > 0 && r.behind[1] === r.behind[0] && r.behind[2] === r.behind[0],
  `behind a pillar: ${r.behind[0]} breaths, ${r.behind[1]} survived unhurt, ${r.behind[2]} pillars broken by them`,
);
check(r.dead === 'dead' && r.relic && r.quest, `reward: ${r.dead} ${r.relic} ${r.quest}`);
check(r.out && r.reset === 'idle', `leaving or a wipe: ${r.out} ${r.reset}`);
check(r.scale[0] < r.scale[1] && r.scale[1] === r.scale[2], `strength by level: ${r.scale}`);
if (problems.length) {
  console.error('FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('MAW PASSED');
process.exit(0);
