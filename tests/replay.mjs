// Golden replay test: a scripted bot plays a fixed scenario with a fixed seed and fixed time steps.
// The game state is fingerprinted every 5 simulated seconds. A refactor that keeps behaviour identical
// must reproduce exactly the same fingerprints.
//
// Needs `npm run dev`.
//   npm run test:replay              compare against tests/golden/replay.json
//   npm run test:replay -- --record  (re)record the golden file (only when behaviour is SUPPOSED to change)
//
// Full snapshots are also written to tests/golden/replay.full.json (git-ignored) so a mismatch can be
// diffed field by field against the last recorded run.
import puppeteer from 'puppeteer-core';
import crypto from 'node:crypto';
import fs from 'node:fs';

const record = process.argv.includes('--record');
const base = process.argv.find(a => a.startsWith('http')) || 'http://localhost:5173/';
const GOLDEN = new URL('./golden/replay.json', import.meta.url);
const FULL = new URL('./golden/replay.full.json', import.meta.url);
const FULL_PREV = new URL('./golden/replay.full.prev.json', import.meta.url);

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new', defaultViewport: { width: 1280, height: 800 }, protocolTimeout: 900000,
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
await page.goto(base + '?seed=12345&manual', { waitUntil: 'load' });

const t0 = Date.now();
const result = await page.evaluate(() => {
  const D = window.__riftboundDebug, P = D.peek(), dt = 1 / 60, CP = 5;
  const checkpoints = [];
  let simT = 0, nextCp = CP, label = '', deaths = 0, wasDead = false, wp = 0;
  const step = (seconds, brain) => {
    const n = Math.round(seconds / dt);
    for (let i = 0; i < n; i++) {
      if (brain) brain(i);
      D.step(dt);
      simT += dt;
      if (P.dead && !wasDead) deaths++;
      wasDead = P.dead;
      if (simT >= nextCp - 1e-9) { checkpoints.push({ label, t: +simT.toFixed(2), s: JSON.stringify(D.snapshot()) }); nextCp += CP; }
    }
  };
  const nearest = (maxD, filter = () => true) => {
    let best = null, bd = maxD;
    for (const e of P.enemies) { if (e.hp <= 0 || !filter(e)) continue; const d = Math.hypot(e.x - P.player.x, e.y - P.player.y); if (d < bd) { bd = d; best = e; } }
    if (P.boss.alive) { const d = Math.hypot(P.boss.x - P.player.x, P.boss.y - P.player.y); if (d < bd) best = P.boss; }
    return best;
  };
  // Fights the nearest enemy (aim, hold attack, rotate spells, strafe, dash); otherwise walks waypoints.
  const fighter = (waypoints, filter) => i => {
    const p = P.player, e = nearest(650, filter);
    if (e) {
      D.aim(e.x, e.y); D.hold(true);
      const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
      if (i % 20 === 0) D.moveTo(d > 160 ? e.x : p.x + (e.y - p.y) / d * 90, d > 160 ? e.y : p.y - (e.x - p.x) / d * 90);
      if (i % 45 === 0) D.cast(Math.floor(i / 45) % 5);
    } else {
      D.hold(false);
      if (waypoints) { const w = waypoints[wp % waypoints.length]; if (Math.hypot(w.x - p.x, w.y - p.y) < 40) wp++; if (i % 30 === 0) D.moveTo(w.x, w.y); }
    }
    if (i % 180 === 90) D.dash();
  };
  const buff = () => { P.player.max = 3000; P.player.hp = 3000; P.player.shotDamage = 150; };
  const sx = P.player.x, sy = P.player.y;
  const around = r => [{ x: sx + r, y: sy }, { x: sx, y: sy + r }, { x: sx - r, y: sy }, { x: sx, y: sy - r }];

  label = 'spawn area'; D.start();
  step(60, fighter(around(350)));

  label = 'blood god'; buff(); D.hold(false); D.teleport(P.startingBloodAltar.x, P.startingBloodAltar.y);
  step(8); step(75, fighter(null));

  label = 'dogmonkeys + ritual'; buff(); D.teleport(sx, sy);
  step(110, fighter(around(250)));

  label = 'arena'; buff(); D.teleport(P.arena.x, P.arena.y); D.interact();
  step(60, fighter(null, e => Math.hypot(e.x - P.arena.x, e.y - P.arena.y) < P.arena.r));
  D.teleport(P.arena.x + P.arena.r + 200, P.arena.y); step(1);

  label = 'null'; buff(); const v = P.voidEncounter; D.teleport(v.x + 170, v.y); D.hold(false);
  step(9, () => { const a = Math.atan2(P.player.y - v.y, P.player.x - v.x) + 0.3; D.moveTo(v.x + Math.cos(a) * 170, v.y + Math.sin(a) * 170); });
  step(45, fighter(null));

  label = 'chests + shop'; buff(); D.hold(false);
  for (const c of P.chests.slice(0, 4)) { D.teleport(c.x + 25, c.y); D.interact(); step(0.5); }
  D.teleport(P.merchant.x + 30, P.merchant.y); D.interact(); step(0.5); D.closeShop(); step(0.5);

  label = 'shards + rift warden'; buff();
  for (const s of P.shards) { D.teleport(s.x, s.y); D.interact(); step(0.5); }
  D.teleport(P.shrine.x + 30, P.shrine.y); D.interact();
  step(40, fighter(null));

  return {
    checkpoints, deaths,
    summary: {
      simSeconds: Math.round(simT), deaths, won: P.won, bossAlive: P.boss.alive, bloodState: P.blood.state, bloodPhase: P.blood.phase,
      ritual: P.ritual.state, ritualKills: P.ritual.kills, arenaBestWave: P.arena.best, nullVictories: P.voidEncounter.victories,
      nullState: P.voidEncounter.state, shards: P.shards.filter(s => s.got).length, level: P.player.level,
    },
  };
});
await browser.close();

const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
const current = result.checkpoints.map(c => ({ label: c.label, t: c.t, hash: hash(c.s) }));
console.log(`Simulated ${result.summary.simSeconds}s in ${((Date.now() - t0) / 1000).toFixed(1)}s real time, ${current.length} checkpoints`);
console.log('Coverage:', result.summary);
if (errors.length) { console.error('FAILED: errors during replay\n- ' + errors.join('\n- ')); process.exit(1); }

fs.mkdirSync(new URL('./golden/', import.meta.url), { recursive: true });
if (fs.existsSync(FULL)) fs.copyFileSync(FULL, FULL_PREV);
fs.writeFileSync(FULL, JSON.stringify(result.checkpoints.map(c => ({ label: c.label, t: c.t, s: JSON.parse(c.s) }))));

if (record) {
  fs.writeFileSync(GOLDEN, JSON.stringify({ seed: 12345, dt: '1/60', summary: result.summary, checkpoints: current }, null, 1) + '\n');
  console.log('Recorded golden replay to tests/golden/replay.json');
  process.exit(0);
}

const golden = JSON.parse(fs.readFileSync(GOLDEN, 'utf8'));
const firstBad = golden.checkpoints.findIndex((g, i) => !current[i] || current[i].hash !== g.hash);
if (firstBad === -1 && current.length === golden.checkpoints.length) { console.log('Replay matches golden: behaviour unchanged'); process.exit(0); }

const g = golden.checkpoints[firstBad] || {};
console.error(`FAILED: replay diverged at checkpoint ${firstBad} (${g.label}, t=${g.t}s)`);
// Field-level diff against the previous full run, if we have one.
if (fs.existsSync(FULL_PREV)) {
  const prev = JSON.parse(fs.readFileSync(FULL_PREV, 'utf8'))[firstBad]?.s;
  const now = JSON.parse(fs.readFileSync(FULL, 'utf8'))[firstBad]?.s;
  const diffs = [];
  const walk = (a, b, path) => {
    if (diffs.length >= 15) return;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) { if (a !== b) diffs.push(`${path}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`); return; }
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], path + '.' + k);
  };
  walk(prev, now, 'state');
  console.error('First differences vs previous run (previous -> now):\n  ' + diffs.join('\n  '));
}
process.exit(1);
