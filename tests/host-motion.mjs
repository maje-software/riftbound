// Exercise accepted guest packets and the host's actual drawing pass on a deterministic 60 Hz clock.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
import { recordGuestMotion, guestMotionAt } from '../src/net/sync.js';

// Jitter bunches updates on either side of a reversal. Keep moving between arrivals and
// stop at the last known point even if the next message never comes.
const actor = { x: 0, y: 0, tp: 0, hp: 100, walkCycle: 0, walkBlend: 1, alt: 0, jumpT: 0, surfaceId: '' };
const arrivals = new Set([0, 3, 5, 10, 13, 14, 18, 22, 24, 27, 30, 34, 35, 40, 43, 45, 47, 50, 54]);
let last = 0,
  movingFrames = 0;
for (let frame = 0; frame <= 60; frame++) {
  const t = (frame * 1000) / 60;
  if (arrivals.has(frame)) {
    actor.x += frame === 0 ? 0 : frame <= 27 ? 10 : -10;
    actor.walkCycle += 1.4;
    recordGuestMotion(actor, t, 50);
  }
  const view = guestMotionAt(actor, t);
  const d = view.x - last;
  if (Math.abs(d) > 0.05) movingFrames++;
  assert(Math.abs(d) < 6 && (frame < 30 ? d >= 0 : d <= 0), 'stutter on turn');
  last = view.x;
}
assert(movingFrames >= 50 && last === actor.x);
actor.surfaceId = 'bridge';
assert.equal(guestMotionAt(actor, 1010), null);

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1024, height: 720 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await startCampaign(page);
  const trace = await page.evaluate(async () => {
    const { NET } = await import('/src/core/session.js');
    const { addPlayer, player, asPlayer } = await import('/src/core/state.js');
    const { drawInterpolated } = await import('/src/core/loop.js');
    const { ctx } = await import('/src/render/canvas.js');
    const { netHostReceive } = await import('/src/net/host.js');
    const { supportHeight } = await import('/src/core/projection.js');
    const { chooseOrigin } = await import('/src/player/origins.js');
    __riftboundDebug.step(1 / 60, 5);
    const guest = addPlayer('Walker'),
      a = guest.avatar;
    asPlayer(guest, () => chooseOrigin('ranger', 'human', true));
    const x = player.x + 35,
      y = player.y + 25;
    Object.assign(a, { x, y, tp: 0 });
    guest.remote = true;
    NET.peers.set('walker', guest);
    NET.role = 'host';
    const check = (ok, msg) => {
      if (!ok) throw new Error(msg);
    };
    let t = 1000,
      shown;
    Object.defineProperty(performance, 'now', { configurable: true, value: () => t });
    const send = (u, extra = {}) =>
      netHostReceive({ k: 'state', x: x + u, y, face: 0, wc: u * 0.14, wb: u ? 1 : 0, tp: a.tp, ...extra }, 'walker');
    const pose = () => [a.x, a.y, a.z, a.walkCycle, a.walkBlend, a.jumpT, a.alt, a.surfaceId, a.swordSwing];
    const save = ctx.save;
    ctx.save = function (...args) {
      if (!shown) {
        shown = pose();
        check(Math.abs(a.z - supportHeight(a)) < 0.001, 'display height drift');
      }
      return save.apply(this, args);
    };
    const render = () => {
      shown = null;
      const before = pose();
      drawInterpolated(0.5);
      check(shown && before.every((v, i) => v === pose()[i]), 'display leaked into simulation');
      return shown[0] - x;
    };
    send(0);
    render();
    const trace = [];
    for (let frame = 1; frame <= 17; frame++) {
      t += 1000 / 60;
      if (frame % 3 === 0) send((frame * 10) / 3);
      const u = render();
      check(Math.abs(a.x - x - Math.floor(frame / 3) * 10) < 0.001, 'host did not accept packet immediately');
      check(u <= a.x - x + 0.001, 'prediction overshot');
      check(Math.abs(shown[3] - u * 0.14) < 0.001, 'foot motion out of phase');
      if (frame >= 3) trace.push(u);
    }
    // A rejected correction increments tp and must immediately cancel all old easing.
    t += 8;
    send(60);
    check(render() < 60, 'missing interpolation');
    const before = a.tp;
    send(900);
    check(a.tp === before + 1 && render() === 60, 'stale pose after correction');
    t += 50;
    send(65);
    render();
    t += 50;
    send(78);
    render();
    t += 5;
    a.x += 3;
    a.z = supportHeight(a);
    check(render() === 81, 'moved by host');
    t += 55;
    send(88);
    render();
    t += 55;
    send(102);
    render();
    t += 220;
    check(render() === 102, 'motion during silence');
    t += 50;
    send(104);
    render();
    t += 50;
    send(117);
    NET.role = 'guest';
    check(render() === 117, 'guest view filtered twice');
    return trace;
  });
  const steps = trace.slice(1).map((x, i) => x - trace[i]);
  assert(
    steps.every((d) => d > 1 && d < 5),
    JSON.stringify(trace),
  );
  assert.deepEqual(errors, []);
  console.log('Host motion passed, 10 unit packets, frame steps', Math.min(...steps).toFixed(2), Math.max(...steps).toFixed(2));
} finally {
  await browser.close();
}
