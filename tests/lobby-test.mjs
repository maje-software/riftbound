// Lobby test: host and guest use the title-screen lobby (name, colour, Host, Join with a typed code).
// Needs `npm run dev` and `npm run relay`.   node tests/lobby-test.mjs [baseUrl] [--relay ws://...]
import puppeteer, { acceptOrigin, base, relayQuery, startCampaign, wait } from './browser.mjs';

const launch = () =>
  puppeteer.launch({
    skipPrologue: false, // First-time multiplayer hosts and guests go straight to the world.
    headless: 'new',
    defaultViewport: { width: 1280, height: 800 },
  });
const problems = [],
  check = (c, m) => {
    if (!c) problems.push(m);
  };
const bs = [await launch(), await launch()];
const page = async (b) => {
  const p = await b.newPage();
  p.on('pageerror', (e) => problems.push('page error: ' + e.message));
  return p;
};
try {
  const host = await page(bs[0]);
  await host.goto(base + relayQuery.replace('&', '?'), { waitUntil: 'load' });
  // Host from appearance editing and join from the origin picker. Both paths reload the lobby.
  await host.click('[data-class=ranger]');
  await acceptOrigin(host);
  check((await host.$eval('#start', (b) => b.textContent)) === 'PLAY SOLO', 'main menu start button should say PLAY SOLO');
  await host.click('#playerName', { clickCount: 3 });
  await host.type('#playerName', 'Casper');
  await host.click('.swatch[data-color="1"]');
  const sound0 = await host.$eval('#soundToggle', (b) => b.textContent);
  await Promise.all([host.waitForNavigation({ waitUntil: 'load' }), host.click('#hostBtn')]);
  check(
    sound0 === (await host.$eval('#soundToggle', (b) => b.textContent)),
    'typing in the name field toggled the sound (m key)',
  );
  await host.waitForSelector('#roomInfo .code', { timeout: 8000 });
  check(
    await host.$eval('[data-class=ranger]', (b) => b.getAttribute('aria-pressed') === 'true'),
    'host lost class on navigation',
  );
  const code = await host.$eval('#roomInfo .code', (e) => e.textContent);
  check(/^[A-Z]{5}$/.test(code), 'host card shows no room code');
  check(await host.$eval('#copyInvite', () => true).catch(() => false), 'host card has no invite button');

  const guest = await page(bs[1]);
  await guest.goto(base + relayQuery.replace('&', '?'), { waitUntil: 'load' });
  await guest.click('[data-race=sylvan]');
  await guest.click('#playerName', { clickCount: 3 });
  await guest.type('#playerName', 'Freja');
  await guest.click('.swatch[data-color="1"]'); // same colour as the host: must get a different one
  await guest.type('#joinCode', 'ab1');
  await guest.click('#joinBtn');
  await wait(150);
  check((await guest.$eval('#lobbyError', (e) => e.textContent)).includes('5 letters'), 'bad room code gives no hint');
  await guest.$eval('#joinCode', (e) => {
    e.value = '';
  });
  await guest.type('#joinCode', code.toLowerCase());
  await Promise.all([guest.waitForNavigation({ waitUntil: 'load' }), guest.click('#joinBtn')]);
  await guest.waitForFunction(() => window.__riftboundDebug?.net().status === 'connected', { timeout: 10000 });
  check(
    await guest.$eval('[data-race=sylvan]', (b) => b.getAttribute('aria-pressed') === 'true'),
    'guest lost race on navigation',
  );
  await startCampaign(guest);
  check(await guest.$eval('#start', (b) => b.textContent.includes('WAITING FOR HOST')), 'guest should wait for the world');
  await guest.click('#start');
  check(await guest.$eval('#start', (b) => b.textContent === 'ENTER EMBERWATCH'), 'guest can cancel and keep editing');
  await guest.click('#start');
  check(await guest.$eval('#start', (b) => b.textContent.includes('WAITING FOR HOST')), 'guest can ready up again');
  await startCampaign(host);
  await guest.waitForFunction(() => document.getElementById('overlay').style.display === 'none');
  await host.waitForFunction(() => __riftboundDebug.peek().slots[1]?.progress.firstFlight?.camp === 'ember');
  for (const p of [host, guest])
    await p.waitForFunction(() => window.__riftboundDebug.net().players.length === 2, { timeout: 20000 });
  for (const p of [host, guest]) check(!(await p.$('#prologue[open]')), 'a cinematic blocked multiplayer');
  const views = await Promise.all(
    [host, guest].map((p) => p.evaluate(() => window.__riftboundDebug.peek().slots.map((s) => [s.name, s.color]))),
  );
  const names = (v) =>
    v
      .map((x) => x[0])
      .sort()
      .join(',');
  check(names(views[0]) === 'Casper,Freja' && names(views[1]) === 'Casper,Freja', `names wrong: ${JSON.stringify(views)}`);
  const colours = new Set(views[0].map((x) => x[1]));
  check(colours.size === 2, 'two players got the same colour');
  check(views[0].find((x) => x[0] === 'Casper')[1] === '#5ab4ff', 'host did not get its chosen colour');
  console.log(JSON.stringify({ code, host: views[0], guest: views[1] }));
} catch (e) {
  problems.push('test crashed: ' + e.message);
}
for (const b of bs) await b.close();
if (problems.length) {
  console.error('LOBBY TEST FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Lobby test passed');
