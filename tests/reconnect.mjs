// Bad connections with four players: a host and three guests, each behind its own little proxy that can make the line
// hang (everything arrives at once afterwards), cut it, or let it die silently. Everybody must keep seeing everybody move,
// and whoever lost the connection comes back as the same character. Starts its own relay; needs `npm run dev`.
//   node tests/reconnect.mjs [baseUrl]
import net from 'node:net';
import { spawn } from 'node:child_process';
import puppeteer, { base, freePort, startCampaign, wait } from './browser.mjs';

const problems = [],
  results = {};
const check = (cond, msg) => {
  if (!cond) problems.push(msg);
};

const RELAY = await freePort();
const relay = spawn(process.execPath, ['server/relay.js'], { env: { ...process.env, PORT: String(RELAY) }, stdio: 'ignore' });
// One proxy per player between its browser and the relay.
async function proxy() {
  const P = { pairs: [], stalled: false, dead: false, port: await freePort() };
  net
    .createServer((c) => {
      if (P.dead) return c.destroy();
      const u = net.connect(RELAY, '127.0.0.1');
      for (const [a, b] of [
        [c, u],
        [u, c],
      ]) {
        a.on('data', (d) => !P.dead && b.write(d));
        a.on('close', () => !P.dead && b.destroy());
        a.on('error', () => {});
      }
      P.pairs.push([c, u]);
      if (P.stalled) for (const s of [c, u]) s.pause();
    })
    .listen(P.port);
  P.stall = async (ms) => {
    P.stalled = true;
    for (const p of P.pairs) for (const s of p) s.pause();
    await wait(ms);
    P.stalled = false;
    for (const p of P.pairs) for (const s of p) s.resume();
  };
  P.cut = () => {
    for (const p of P.pairs) for (const s of p) s.destroy();
    P.pairs = [];
  };
  return P;
}
const lines = [await proxy(), await proxy(), await proxy(), await proxy()];
await wait(500);

const browsers = [];
async function open(i, query) {
  browsers[i] ??= await puppeteer.launch({
    headless: 'new',
    defaultViewport: { width: 1280, height: 800 },
    protocolTimeout: 120000,
  });
  const p = await browsers[i].newPage();
  p.on('pageerror', (e) => problems.push(`player ${i} page error: ${e.message}`));
  await p.goto(`${base}${query}&relay=ws://localhost:${lines[i].port}`, { waitUntil: 'load' });
  return p;
}
const info = (p) => p.evaluate(() => window.__riftboundDebug.net());
const until = async (p, fn, ms = 15000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    try {
      if (await p.evaluate(fn)) return true;
    } catch (_) {}
    await wait(100);
  }
  return false;
};

try {
  const host = await open(0, '?mp=new&seed=777&name=Host');
  await startCampaign(host);
  check(await until(host, () => !!window.__riftboundDebug.net().room), 'host got no room');
  const room = (await info(host)).room;
  const guests = [];
  for (let i = 1; i < 4; i++) {
    const g = await open(i, `?mp=${room}&name=Guest${i}`);
    check(await until(g, () => window.__riftboundDebug.net().status === 'connected', 45000), `guest ${i} did not connect`);
    await startCampaign(g);
    guests.push(g);
  }
  // Until the host has made all three guests' characters (a slow CI machine takes seconds), not a fixed time.
  check(await until(host, () => window.__riftboundDebug.net().players.length === 4, 30000), 'the host did not list all four');
  const ids = [];
  for (const g of guests) ids.push((await info(g)).myId);
  const onHost = async (id) => (await info(host)).players.find((o) => o.id === id);
  // Each guest walks left and back: how far did the host see it go?
  async function moving(label) {
    const seen = [];
    for (let i = 0; i < guests.length; i++) {
      const g = guests[i];
      // Hold the key until this guest has walked 160 px on its own screen (a slow CI machine needs longer than a fast
      // one), then give the host time to hear of it. What is tested is the connection, not the machine's speed.
      const walk = async (key) => {
        const from = await g.evaluate(() => window.__riftboundDebug.peek().player.x);
        await g.keyboard.down(key);
        const t = Date.now();
        await wait(600);
        while (Date.now() - t < 4000 && Math.abs((await g.evaluate(() => window.__riftboundDebug.peek().player.x)) - from) < 160)
          await wait(50);
        await g.keyboard.up(key);
        await wait(400);
      };
      const a = await onHost(ids[i]);
      await walk('a');
      const b = await onHost(ids[i]);
      await walk('d');
      const c = await onHost(ids[i]);
      seen.push(a && b && c ? Math.round(Math.abs(b.x - a.x) + Math.abs(c.x - b.x)) : 0);
    }
    results[label] = seen;
    check(
      seen.every((d) => d > 150),
      `${label}: the host did not see every guest move (${seen.join(', ')} px)`,
    );
    const counts = await Promise.all([host, ...guests].map(async (p) => (await info(p)).players.length));
    check(
      counts.every((n) => n === 4),
      `${label}: not everybody sees four players (${counts.join(', ')})`,
    );
  }
  await moving('at the start');

  // 1. The host's line hangs for a moment while it moves everybody (a respawn, the dungeon door).
  for (const ms of [1500, 4000]) {
    const hang = lines[0].stall(ms);
    await wait(ms - 300);
    await host.evaluate(() => {
      for (const s of window.__riftboundDebug.peek().slots)
        if (s.remote) {
          s.avatar.x += 60;
          s.avatar.tp = (s.avatar.tp || 0) + 1;
        }
    });
    await hang;
    await wait(3000);
    await moving(`after the host's line hung ${ms} ms`);
  }

  // 2. One guest's line hangs for six seconds.
  await lines[1].stall(6000);
  await wait(3000);
  await moving("after a guest's line hung 6 s");

  // 3. A guest's line is cut: it says so, comes back by itself, as the same player.
  await host.evaluate(async (id) => {
    const { asPlayer, slotById } = await import('/src/core/state.js');
    const { openShop } = await import('/src/items/shop.js');
    const s = slotById(id);
    s.progress.reconnectMark = 42;
    asPlayer(s, () => openShop());
  }, ids[1]);
  check(
    await until(guests[1], () => document.getElementById('merchantPanel').style.display === 'grid'),
    'the guest could not open the merchant before the cut',
  );
  await wait(500);
  // Model the guest missing the host's final deletion of a lantern exercise. The next full
  // packet has no delta history and must still clear both owner and onlooker copies.
  await guests[1].evaluate(() => {
    for (const s of __riftboundDebug.peek().slots) s.avatar.flightTest = { index: 0, note: 0 };
  });
  lines[2].cut();
  check(await until(guests[1], () => !!window.__riftboundDebug.net().lost, 3000), 'a guest whose line was cut was not told so');
  check(
    await until(guests[1], () => window.__riftboundDebug.net().status === 'connected' && !window.__riftboundDebug.net().lost),
    'a guest whose line was cut did not come back by itself',
  );
  results.cutGuestBackAs = (await info(guests[1])).myId;
  check(results.cutGuestBackAs === ids[1], `the guest came back as player ${results.cutGuestBackAs}, not ${ids[1]}`);
  await wait(1000);
  check(
    await guests[1].evaluate(() => __riftboundDebug.peek().slots.every((s) => !s.avatar.flightTest)),
    'the full snapshot left stale lantern exercises on a returning guest',
  );
  check(
    await guests[1].evaluate(() => document.getElementById('merchantPanel').style.display === 'none'),
    'a stale merchant panel blocked the guest after reconnecting',
  );
  await moving("after a guest's line was cut");

  // 4. A guest's line dies without a sound and the player reloads the page: same character, same progress.
  lines[3].dead = true;
  await wait(2500);
  await guests[2].close();
  lines[3].dead = false;
  lines[3].pairs = [];
  guests[2] = await open(3, `?mp=${room}&name=Guest3`);
  check(
    await until(guests[2], () => window.__riftboundDebug.net().status === 'connected', 20000),
    'the reloaded guest could not join again',
  );
  await startCampaign(guests[2]);
  await wait(1500);
  results.reloadedGuestBackAs = (await info(guests[2])).myId;
  check(
    results.reloadedGuestBackAs === ids[2],
    `the reloaded guest came back as player ${results.reloadedGuestBackAs}, not ${ids[2]}`,
  );
  await moving('after a guest reloaded the page');
  results.markKept = await guests[1].evaluate(
    () => window.__riftboundDebug.peek().slots.find((s) => !s.remote).progress.reconnectMark,
  );
  check(results.markKept === 42, 'the guest who came back lost its progress');

  // 5. The host's line is cut: it comes back, the room waits for it, everybody goes on.
  lines[0].cut();
  check(await until(host, () => !!window.__riftboundDebug.net().lost, 3000), 'the host was not told its line was cut');
  check(await until(host, () => !window.__riftboundDebug.net().lost), 'the host did not come back by itself');
  await wait(3000);
  await moving("after the host's line was cut");
} catch (e) {
  problems.push('test crashed: ' + e.message);
}

for (const b of browsers) await b?.close();
relay.kill();
console.log(JSON.stringify(results, null, 1));
if (problems.length) {
  console.error('RECONNECT TEST FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Reconnect test passed');
process.exit(0);
