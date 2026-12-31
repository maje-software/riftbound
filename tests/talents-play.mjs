// Talents in a running game: one point per level, tiers open with points, what talents give (stats, health, cheaper and
// faster abilities, upgrades, final branches), the free reset outside combat, and saving. Needs `npm run dev`.
//   node tests/talents-play.mjs [baseUrl]
import puppeteer, { base, startCampaign } from './browser.mjs';

const problems = [],
  check = (c, m) => {
    if (!c) problems.push(m);
  };
const b = await puppeteer.launch({ headless: 'new', defaultViewport: { width: 1280, height: 800 } });
const p = await b.newPage();
p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
await p.goto(base + '?seed=12345&manual', { waitUntil: 'load' });
await p.waitForFunction(() => !!window.__riftboundDebug, { timeout: 15000 });
await p.click('[data-class="warrior"]');
await startCampaign(p);
const r = await p.evaluate(() => {
  const D = window.__riftboundDebug,
    P = D.peek(),
    me = P.player,
    sk = P.slots[0].skills,
    dt = 1 / 60,
    out = {};
  const learn = (name, n = 1) => {
    for (let i = 0; i < n; i++) D.act({ type: 'talent', id: 'warrior.' + name });
    D.step(dt);
  };
  const spent = () => Object.values(me.talentRanks || {}).reduce((a, b) => a + b, 0);
  learn('arms.honed-edge', 2);
  out.levelOne = spent(); // only one rank fits at level 1
  me.level = 30;
  D.step(dt);
  learn('arms.deep-wounds');
  out.tierShut = spent(); // tier 2 needs 5 points in Arms
  const crit0 = D.stats().crit,
    max0 = me.max;
  learn('arms.honed-edge', 3);
  learn('arms.weapon-mastery', 5);
  learn('guardian.iron-body', 3);
  out.upgrade = sk[0].talents[0];
  out.dmg = D.talentGives('dmg');
  out.health = [max0, me.max, me.talentHp];
  learn('arms.deep-wounds', 3);
  learn('arms.rolling-wave', 2);
  learn('arms.precision', 3);
  learn('arms.shattering-blows', 3);
  out.crit = D.stats().crit - crit0;
  learn('arms.second-edge', 3);
  learn('arms.impale', 3);
  learn('arms.forked-edge'); // 26 points in Arms: tier 6 is open
  out.branch = sk[0].path;
  learn('arms.sweeping-strikes', 2); // only one rank fits: 30 points at level 30, Cleave 8 % faster
  me.energy = 100;
  P.slots[0].sim.skillCooldowns[0] = 0;
  D.cast(0);
  D.step(dt); // the tick also counts it down a little
  const untalented = sk[0].cd / 1.29; // Level 30 grants 29% primary speed before talents.
  out.cooldown = +((P.slots[0].sim.skillCooldowns[0] + dt * (1 + D.stats().haste / 100)) / untalented).toFixed(2);
  out.spentBeforeLimit = spent();
  learn('guardian.toughness', 5);
  out.limit = spent(); // no more
  // A fight blocks the reset; out of it, every point comes back and health returns to what it was.
  me.foughtAt = 1e9;
  D.act({ type: 'resetTalents' });
  D.step(dt);
  out.inFight = spent();
  me.foughtAt = -99;
  D.act({ type: 'resetTalents' });
  D.step(dt);
  out.reset = [spent(), me.max === max0, sk[0].talents.join(), sk[0].path];
  // One final branch per ability. The tier of the second one is open here and points are left, so only that rule can refuse it.
  me.level = 45;
  D.step(dt);
  learn('arms.honed-edge', 5);
  learn('arms.weapon-mastery', 5);
  learn('arms.deep-wounds', 3);
  learn('arms.rolling-wave', 2);
  learn('arms.precision', 3);
  learn('arms.shattering-blows', 2);
  learn('arms.second-edge', 3);
  learn('arms.impale', 3);
  learn('arms.forked-edge');
  learn('fury.battle-trance', 5);
  learn('fury.banner-of-war', 3);
  learn('fury.long-march', 2);
  const before = spent();
  learn('fury.kindling');
  out.secondBranch = [before, spent(), sk[0].path];
  learn('fury.flurry'); // the same tier takes a point
  out.sameTier = spent() - before;
  return out;
});
check(r.levelOne === 1, `a level 1 player has one point (${r.levelOne} spent)`);
check(r.tierShut === 1, `the second tier must wait for 5 points (${r.tierShut} spent)`);
check(r.upgrade === 3, `Honed Edge feeds Cleave's upgrade (${r.upgrade})`);
check(r.dmg === 10, `Weapon Mastery 5/5 gives +10% damage (${r.dmg})`);
check(
  r.health[1] - r.health[0] === r.health[2] && r.health[2] === Math.round(r.health[0] * 0.06),
  `Iron Body 3/5: +6% health ${r.health}`,
);
check(r.crit === 6, `Precision 3/3 gives +6 crit (${r.crit})`);
check(r.branch === 1, `Forked Edge is Cleave's first branch (${r.branch})`);
check(
  r.secondBranch[0] === r.secondBranch[1] && r.secondBranch[2] === 1 && r.sameTier === 1,
  `one final branch per ability (points before and after ${r.secondBranch}, another talent of the tier took ${r.sameTier})`,
);
check(r.cooldown === 0.92, `Sweeping Strikes 1/2: Cleave cooldown x0.92 (${r.cooldown})`);
check(r.spentBeforeLimit === 30 && r.limit === 30, `no more points than levels (${r.spentBeforeLimit} -> ${r.limit})`);
check(r.inFight === 30, `no reset during a fight (${r.inFight})`);
check(r.reset[0] === 0 && r.reset[1] && r.reset[2] === '0,0,0' && r.reset[3] === 0, `reset gives everything back ${r.reset}`);
const fallen = await p.evaluate(async () => {
  const { player, state } = await import('/src/core/state.js');
  const { applyTalents } = await import('/src/player/talents.js');
  const { gainXp } = await import('/src/player/progress.js');
  player.talentRanks = { 'warrior.guardian.iron-body': 5 };
  applyTalents();
  const { max, talentHp, level } = player;
  state.dead = state.downed = true;
  player.hp = 0;
  // Two levels guarantee that the rounded share of health from Iron Body changes.
  for (let i = 0; i < 2; i++) gainXp(player.nextXp - player.xp);
  return player.level === level + 2 && player.max > max && player.talentHp > talentHp && player.hp === 0;
});
check(fallen, 'a fallen hero should gain max health and stay down after earning shared XP');
console.log(JSON.stringify(r));
await b.close();
if (problems.length) {
  console.log('TALENTS FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('TALENTS PASSED');
