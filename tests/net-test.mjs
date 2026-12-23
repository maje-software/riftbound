// Network test: a host and a guest in two separate headless browsers, talking through the relay with
// simulated lag. Needs `npm run dev` and `npm run relay`.
//   node tests/net-test.mjs [baseUrl] [--lag 25] [--jitter 5] [--relay ws://localhost:8787]
import puppeteer, { base, startCampaign, wait } from './browser.mjs';

const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i >= 0 ? process.argv[i + 1] : d;
};
const lag = arg('--lag', '25'),
  jitter = arg('--jitter', '5'),
  relay = arg('--relay', '');
const relayQ = relay ? `&relay=${encodeURIComponent(relay)}` : '';
const launch = () =>
  puppeteer.launch({
    headless: 'new',
    defaultViewport: { width: 1280, height: 800 },
  });
const problems = [],
  results = {};
const check = (cond, msg) => {
  if (!cond) problems.push(msg);
};
const only = arg('--only', ''); // 'play' (parts 1-7) or 'hidden' (part 8); default both
const browsers = only === 'hidden' ? [] : [await launch(), await launch()];
async function open(b, query) {
  const p = await b.newPage();
  p.on('pageerror', (e) => problems.push(`${query.slice(0, 20)} page error: ${e.message}`));
  p.on('console', (m) => {
    if (m.type() === 'error') problems.push(`${query.slice(0, 20)} console error: ${m.text()}`);
  });
  await p.goto(base + query, { waitUntil: 'load' });
  return p;
}
const net = (p) => p.evaluate(() => window.__riftboundDebug.net());
// Polls fn in the page; errors count as 'not yet' (a joining guest's game only exists once it has the host's seed).
const until = async (p, fn, ms = 8000, arg) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    try {
      if (await p.evaluate(fn, arg)) return true;
    } catch (_) {}
    await wait(100);
  }
  return false;
};

if (only !== 'hidden')
  try {
    // 1. Host creates a room; guest joins with a different seed and must adopt the host's.
    const host = await open(browsers[0], `?mp=new&name=Hosty&seed=777&lag=${lag}&jitter=${jitter}${relayQ}`);
    await startCampaign(host);
    check(await until(host, () => !!window.__riftboundDebug.net().room), 'host got no room code');
    const room = (await net(host)).room;
    const guest = await open(browsers[1], `?mp=${room}&name=Guesty&seed=1&lag=${lag}&jitter=${jitter}${relayQ}`);
    check(await until(guest, () => window.__riftboundDebug.net().status === 'connected', 30000), 'guest did not connect');
    results.guestSeedAfterJoin = await guest.evaluate(() => window.__riftboundDebug.worldSeed);
    check(results.guestSeedAfterJoin === 777, `guest did not adopt the host seed (has ${results.guestSeedAfterJoin})`);
    await startCampaign(guest);
    // Waits, as everything below, for what it checks (a slow CI machine takes seconds), never a fixed time: here until both
    // list both players, so the host has made the guest's character.
    for (const p of [host, guest]) await until(p, () => window.__riftboundDebug.net().players.length === 2, 20000);
    const hn = await net(host),
      gn = await net(guest);
    results.playersOnHost = hn.players.map((p) => p.name);
    results.playersOnGuest = gn.players.map((p) => p.name);
    check(hn.players.length === 2 && gn.players.length === 2, 'both should see two players');
    const sameWorld = await Promise.all([host, guest].map((p) => p.evaluate(() => window.__riftboundDebug.worldHash())));
    check(sameWorld[0] === sameWorld[1], 'host and guest built different maps');

    // 2. Guest walks right: the host sees it. Host walks down: the guest sees it.
    const gid = gn.myId;
    const posOnHost = async (id) => (await net(host)).players.find((p) => p.id === id);
    // Holds the key until the other side has seen 150 px of walking: under a second on a fast machine, longer on a slow CI
    // machine that loses frames. What is tested is the connection, not the machine's speed.
    const walk = async (walker, key, seer, id, axis) => {
      const from = (await net(seer)).players.find((p) => p.id === id)?.[axis];
      await walker.keyboard.down(key);
      await until(
        seer,
        ([id, axis, from]) => window.__riftboundDebug.net().players.find((p) => p.id === id)?.[axis] - from > 150,
        15000,
        [id, axis, from],
      );
      await walker.keyboard.up(key);
      return Math.round((await net(seer)).players.find((p) => p.id === id)?.[axis] - from) || 0;
    };
    results.guestMovedOnHost = await walk(guest, 'd', host, gid, 'x');
    check(results.guestMovedOnHost > 150, `host did not see the guest move (${results.guestMovedOnHost}px)`);
    results.hostMovedOnGuest = await walk(host, 's', guest, 1, 'y');
    check(results.hostMovedOnGuest > 150, `guest did not see the host move (${results.hostMovedOnGuest}px)`);

    // 3. The guest sees the world and fights: aim at the nearest enemy, cast Ember Slash a few times.
    const target = await guest.evaluate(() => {
      const P = window.__riftboundDebug.peek(),
        me = P.slots.find((s) => !s.remote).avatar;
      let best = null,
        bd = 1e9;
      for (const e of P.enemies) {
        const d = Math.hypot(e.x - me.x, e.y - me.y);
        if (e.hp > 0 && !e.friend && d < bd) {
          bd = d;
          best = e;
        }
      }
      return best && { eid: best.eid, x: best.x, y: best.y, d: Math.round(bd), n: P.enemies.length, cows: P.cows.length };
    });
    results.guestSeesEnemies = target && { enemies: target.n, cows: target.cows };
    check(target && target.n > 0, 'guest sees no enemies');
    if (target) {
      // Walk the guest next to the target on the host side, so the fight happens near it.
      // The host owns teleports: move the guest there and bump its teleport counter (the guest accepts it).
      await host.evaluate(
        ([t, id]) => {
          const P = window.__riftboundDebug.peek(),
            a = P.slots.find((s) => s.id === id).avatar;
          a.x = t.x - 140;
          a.y = t.y;
          a.tp = (a.tp || 0) + 1;
        },
        [target, gid],
      );
      await until(guest, (x) => Math.abs(window.__riftboundDebug.peek().player.x - x) < 60, 8000, target.x - 140);
      const hpOnHost = () =>
        host.evaluate((eid) => window.__riftboundDebug.peek().enemies.find((e) => e.eid === eid)?.hp ?? 0, target.eid);
      const hp0 = await hpOnHost();
      let hp1 = hp0;
      // Aims and casts until the host has taken health off: a slash can miss somebody who walks.
      for (let i = 0; i < 12 && hp1 >= hp0; i++) {
        const sp = await guest.evaluate((eid) => {
          const D = window.__riftboundDebug,
            e = D.peek().enemies.find((e) => e.eid === eid),
            c = D.cam();
          return e && { x: e.x - c.x, y: e.y - (e.z || 0) - c.y };
        }, target.eid);
        if (!sp) break;
        await guest.mouse.move(sp.x, sp.y);
        await guest.keyboard.press('1');
        await until(host, ([eid, hp]) => !(window.__riftboundDebug.peek().enemies.find((e) => e.eid === eid)?.hp >= hp), 700, [
          target.eid,
          hp0,
        ]);
        hp1 = await hpOnHost();
      }
      results.guestAttack = { enemyHpOnHost: [hp0, hp1] };
      check(hp1 < hp0, 'guest spells did not damage anything on the host');
    }

    // 3b. A bogus jump reported by the guest is refused and the guest is sent back.
    const before = await posOnHost(gid);
    await guest.evaluate(() => {
      const me = window.__riftboundDebug.peek().slots.find((s) => !s.remote).avatar;
      me.x += 2000;
    });
    // The host's answer takes a snapshot to arrive: wait for it (slow CI machines need far more than 800 ms), not a fixed time.
    await until(
      guest,
      (x) => Math.abs(window.__riftboundDebug.peek().slots.find((s) => !s.remote).avatar.x - x) < 300,
      8000,
      before.x,
    );
    const afterHost = await posOnHost(gid),
      afterGuest = (await net(guest)).players.find((p) => p.id === gid);
    results.bogusJump = { hostX: [Math.round(before.x), Math.round(afterHost.x)], guestBackAt: Math.round(afterGuest.x) };
    check(Math.abs(afterHost.x - before.x) < 300, 'host accepted a 2000 px jump');
    check(Math.abs(afterGuest.x - afterHost.x) < 300, 'guest was not sent back after a refused jump');

    // 4. A bullet appears on the guest: the guest decides it was hit, the host lowers its HP.
    const gHp0 = (await posOnHost(gid)).hp;
    await host.evaluate((id) => {
      const D = window.__riftboundDebug,
        s = D.peek().slots.find((s) => s.id === id);
      s.avatar.inv = 0;
      D.spawnShot(s.avatar.x, s.avatar.y, 17);
    }, gid);
    await until(host, ([id, hp]) => window.__riftboundDebug.net().players.find((p) => p.id === id)?.hp < hp, 8000, [gid, gHp0]);
    const gHp1 = (await posOnHost(gid)).hp;
    results.bulletHit = { guestHpOnHost: [gHp0, gHp1] };
    check(gHp1 < gHp0, 'guest did not report the bullet hit to the host');

    // 5. Guest goes down; the host walks over and revives it.
    await host.evaluate((id) => {
      const D = window.__riftboundDebug,
        s = D.peek().slots.find((s) => s.id === id);
      s.avatar.hp = 1;
      s.avatar.inv = 0;
      D.spawnShot(s.avatar.x, s.avatar.y, 50);
    }, gid);
    check(
      await until(guest, () => window.__riftboundDebug.net().players.find((p) => !p.remote).downed, 4000),
      'guest never went down',
    );
    results.guestDownedOnBoth = [(await posOnHost(gid)).downed, (await net(guest)).players.find((p) => p.id === gid).downed];
    await host.evaluate((id) => {
      const D = window.__riftboundDebug,
        P = D.peek(),
        g = P.slots.find((s) => s.id === id);
      P.slots[0].avatar.x = g.avatar.x + 20;
      P.slots[0].avatar.y = g.avatar.y;
    }, gid);
    check(
      await until(
        guest,
        () => {
          const me = window.__riftboundDebug.net().players.find((p) => !p.remote);
          return !me.downed && !me.dead && me.hp > 0;
        },
        6000,
      ),
      'guest was not revived by the host',
    );
    results.revivedHp = (await posOnHost(gid)).hp;

    // 6. Bandwidth (guest download) over 3 s of normal play.
    const b0 = (await net(guest)).received;
    await wait(3000);
    const b1 = (await net(guest)).received;
    results.guestDownloadKBs = Math.round(((b1 - b0) / 3 / 1024) * 10) / 10;
    results.ping = { host: Math.round((await net(host)).rtt), guest: Math.round((await net(guest)).rtt) };

    // 7. Guest leaves: the host drops the player.
    await guest.close();
    await until(host, () => window.__riftboundDebug.net().players.length === 1, 15000);
    results.playersOnHostAfterLeave = (await net(host)).players.length;
    check(results.playersOnHostAfterLeave === 1, 'host still lists the guest after it left');
  } catch (e) {
    problems.push('test crashed: ' + e.message);
  }
if (only !== 'play')
  try {
    // 8. Host window hidden behind the guest: the world must keep running and streaming, or the guest sees a frozen game.
    //    Puppeteer starts every browser with three switches against slowing hidden windows down. A player's browser has none
    //    of them, so this one is started without.
    const plain = await puppeteer.launch({
      ignoreDefaultArgs: [
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
      ],
      headless: 'new',
      defaultViewport: { width: 1280, height: 800 },
    });
    browsers.push(plain);
    const h2 = await plain.newPage();
    h2.on('pageerror', (e) => problems.push('hidden host page error: ' + e.message));
    await h2.goto(base + `?mp=new&name=Hidden${relayQ}`, { waitUntil: 'load' });
    await startCampaign(h2);
    check(await until(h2, () => !!window.__riftboundDebug.net().room), 'hidden-host test: no room');
    const room2 = (await net(h2)).room;
    const g2 = await plain.newPage();
    await g2.goto(base + `?mp=${room2}&name=Front${relayQ}`, { waitUntil: 'load' });
    await g2.bringToFront();
    check(
      await until(g2, () => window.__riftboundDebug.net().status === 'connected', 30000),
      'hidden-host test: guest did not connect',
    );
    await until(g2, () => window.__riftboundDebug.net().players.length === 2, 20000);
    const r0 = (await net(g2)).received;
    await wait(2000);
    const r1 = (await net(g2)).received;
    results.hiddenHost = {
      hostHidden: await h2.evaluate(() => document.hidden),
      guestDownloadKBs: Math.round((r1 - r0) / 2 / 102.4) / 10,
      playersOnGuest: (await net(g2)).players.length,
    };
    check(results.hiddenHost.hostHidden, 'the host window was not hidden, so this part shows nothing');
    check(
      results.hiddenHost.guestDownloadKBs > 3 && results.hiddenHost.playersOnGuest === 2,
      'world froze while the host window was hidden',
    );
  } catch (e) {
    problems.push('test crashed: ' + e.message);
  }

for (const b of browsers) await b.close();
console.log(JSON.stringify(results, null, 1));
if (problems.length) {
  console.error('NETWORK TEST FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Network test passed');
