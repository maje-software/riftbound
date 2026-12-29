// The Lantern Warren: the burrow mouth is on land, E takes you down, each hall wakes its bosses, their warnings hurt
// whoever stands in them and not those outside, tunnels open one by one, the reward comes once, E takes you back up,
// and leaving resets it. Needs `npm run dev`.   node tests/warren.mjs [baseUrl]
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
await startCampaign(p);
const r = await p.evaluate(async () => {
  const D = window.__riftboundDebug,
    P = D.peek(),
    me = P.player,
    dt = 1 / 60,
    out = { halls: [] };
  const gate = P.warrenGate;
  out.gateDry = !D.atSea(gate.x, gate.y) && D.districtAt(gate.x, gate.y)?.id === 'fen';
  me.level = 10;
  D.teleport(gate.x, gate.y + 40);
  D.step(dt, 2);
  D.interact();
  D.step(dt, 5);
  D.closeTalk();
  out.inside = P.warren.mode === 'ready' && Math.hypot(me.x - P.burrowStairs.x, me.y - P.burrowStairs.y) < 20;
  // The way east is shut until the first hall is won.
  D.teleport(P.warrenHalls[0].x + P.warrenHalls[0].r + 80, P.warrenHalls[0].y);
  out.tunnelShut =
    Math.hypot(me.x - P.warrenHalls[0].x, me.y - P.warrenHalls[0].y) < P.warrenHalls[0].r + 40 || D.collides?.(me.x, me.y, 18);
  for (let i = 0; i < 3; i++) {
    const h = P.warrenHalls[i];
    D.teleport(h.x - 150, h.y);
    D.step(dt, 3);
    const bosses = () => P.enemies.filter((e) => e.kind === 'lanternling' && e.hp > 0);
    const woke = bosses().length;
    // Stand still: a warning must come, and standing in it must hurt.
    me.max = me.hp = 1e6;
    const hp0 = me.hp;
    let warned = 0;
    for (let k = 0; k < 600 && me.hp === hp0; k++) {
      D.step(dt);
      warned = Math.max(warned, P.shapes?.filter((s) => s.warren).length || 0);
    }
    out.halls.push({ woke, warned, hurt: me.hp < hp0, stage: P.warren.stage });
    // Two enrage casts on a wounded boss. Keep the stationary observer alive
    // during this extra sequence, then restore the ordinary damage rules.
    if (i === 0) {
      const boss = bosses()[0],
        inv = me.inv;
      boss.hp = Math.floor(boss.max * 0.28);
      me.inv = 16;
      out.casts = [];
      let last;
      for (let frame = 0; frame < 720 && out.casts.length < 2; frame++) {
        D.step(dt);
        const mark = P.shapes.find((s) => s.reckoning && s.owner === boss.eid);
        if (!mark || last === mark.label) continue;
        last = mark.label;
        out.casts.push({ name: last, warning: !!(mark.hid && mark.warns && mark.age < mark.delay) });
      }
      me.inv = inv;
    }
    for (const e of bosses()) e.hp = 1;
    for (const e of bosses()) {
      D.teleport(e.x - 40, e.y);
      for (let k = 0; k < 60 && e.hp > 0; k++) {
        D.aim(e.x, e.y);
        D.hold(true);
        D.step(dt);
      }
      D.hold(false);
    }
    D.step(dt, 5);
    if (i === 0) out.cleared = !P.shapes.some((s) => s.reckoning);
    out.halls[i].after = [P.warren.stage, P.warren.mode];
  }
  (await import('/tests/collect.mjs')).collect();
  out.bag = P.bag.some((it) => it.name === 'Kestrel’s Orrery');
  out.boss = P.progress?.bosses?.includes('warren') ?? D.peek().progress.bosses.includes('warren');
  const h = P.warrenHalls[2];
  D.teleport(h.x, h.y);
  D.step(dt, 2);
  D.interact();
  D.step(dt, 5);
  out.out = Math.hypot(me.x - gate.x, me.y - gate.y) < 120;
  D.step(dt, 5);
  out.reset = P.warren.mode;
  return out;
});
console.log(JSON.stringify(r));
check(r.gateDry, 'the burrow mouth is not on dry land in Briarfall');
check(r.inside, 'E at the burrow did not take the player down');
check(r.tunnelShut, 'the tunnel east was open before the first hall was won');
r.halls.forEach((h, i) => {
  check(h.woke === [1, 2, 1][i], `hall ${i + 1}: ${h.woke} bosses woke`);
  check(h.warned > 0, `hall ${i + 1}: no warning on the ground`);
  check(h.hurt, `hall ${i + 1}: standing in the warnings did not hurt`);
  check(h.after[0] === i + 1, `hall ${i + 1}: not won (${h.after})`);
});
check(r.casts?.length === 2 && r.casts.every((c) => c.name && c.warning), 'expected two distinct, warned boss patterns');
check(r.cleared, 'boss traps survived the end of the first hall');
check(r.bag, 'no Kestrel’s Orrery after the last hall');
check(r.boss, 'the Warren is not counted as beaten');
check(r.out, 'E in the last hall did not take the player back up');
check(r.reset === 'idle', 'the Warren did not reset after everyone left: ' + r.reset);
await b.close();
if (problems.length) {
  console.log('FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('WARREN PASSED');
