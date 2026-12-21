// Real guest talent choice and weapon art, shared Belfry doors, encounter scaling and loot.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const i = process.argv.indexOf('--relay'),
  relay = i < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[i + 1]);
const startBrowser = () =>
  puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1280, height: 800 },
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
const errors = [];
const hostBrowser = await startBrowser(),
  guestBrowser = await startBrowser();
async function enter(b, mp) {
  const p = await b.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?mp=' + mp + '&seed=12345' + relay);
  await p.waitForSelector('#roomInfo .code');
  await startCampaign(p);
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  return p;
}
try {
  const host = await enter(hostBrowser, 'new');
  const guest = await enter(guestBrowser, await host.$eval('#roomInfo .code', (e) => e.textContent));
  await host.waitForFunction(() => __riftboundDebug.peek().slots.length === 2);
  await guest.waitForFunction(
    () => __riftboundDebug.net().players.length === 2 && document.querySelector('#potionCount').textContent === '1',
  );
  await host.evaluate(() => {
    const P = __riftboundDebug.peek();
    const guest = P.slots.find((s) => s.remote);
    guest.avatar.level=25; // One point per level, including the first.
  });
  await guest.waitForFunction(() => document.getElementById('unspent').textContent === '25');
  await guest.keyboard.press('t');
  await guest.waitForSelector('.specTree .node', { visible: true });
  // The guest fills the first four tiers of its first tree (20 points open the fifth), then learns the fifth tier's final
  // branch for one of its abilities.
  await guest.evaluate(() => {
    const D = __riftboundDebug,
      tiers = [...document.querySelectorAll('.specTree:first-child .tier')];
    let spent = 0;
    for (const tier of tiers.slice(0, 4))
      for (const b of tier.querySelectorAll('.node')) {
        const max = Number(b.querySelector('em').textContent.split('/')[1]);
        for (let r = 0; r < max && spent < 20; r++, spent++) D.act({ type: 'talent', id: b.dataset.learn });
      }
    D.act({ type: 'talent', id: tiers[4].querySelector('.node.final').dataset.learn });
  });
  await guest.waitForSelector('.specTree:first-child .node.final.lit');
  assert.ok(
    await host.evaluate(() => {
      const s = __riftboundDebug.peek().slots.find((s) => s.remote),
        spent = Object.values(s.avatar.talentRanks || {}).reduce((a, b) => a + b, 0);
      return spent === 21 && s.skills.some((sk) => sk.path > 0);
    }),
    'the guest learned 21 points of talents, including a final branch',
  );
  await guest.keyboard.press('Escape');
  await guest.waitForFunction(() => document.getElementById('talents').style.display === 'none');
  await guest.keyboard.press('x');
  assert.ok(await guest.$eval('#weaponArt',b=>b.hidden));
  await host.evaluate(()=>{for(const s of __riftboundDebug.peek().slots)s.progress.bellRuns=19});
  await host.evaluate(() => {
    const P = __riftboundDebug.peek();
    for (const s of P.slots)
      Object.assign(s.avatar, {
        ...P.belfryGate,
        tp: (s.avatar.tp || 0) + 1,
        hp: 9000,
        max: 9000,
        shotDamage: 20000,
        bladeTick: 10000,
      });
  });
  await guest.waitForFunction(() => Math.abs(__riftboundDebug.peek().player.x - __riftboundDebug.peek().belfryGate.x) < 10);
  await Promise.all([host, guest].map((p) => p.keyboard.press('e')));
  await Promise.all([host, guest].map((p) => p.waitForFunction(() => __riftboundDebug.peek().player.x > 37000)));
  for (let i = 0; i < 3; i++) {
    await host.evaluate((i) => {
      const P = __riftboundDebug.peek(),
        b = P.bells[i];
      for (const s of P.slots) Object.assign(s.avatar, { x: b.x - 190, y: b.y + 60, tp: (s.avatar.tp || 0) + 1 });
    }, i);
    await guest.waitForFunction(
      (i) => {
        const P = __riftboundDebug.peek();
        return P.belfry.mode === 'battle' && P.belfry.stage === i && P.belfry.hazards.length > 0;
      },
      { timeout: 30000 },
      i,
    );
    const n = await host.evaluate(() => {
      const P = __riftboundDebug.peek(),
        a = P.player,
        guards = P.enemies.filter((e) => e.kind === 'bellguard' && e.hp > 0);
      for (const e of guards) {
        e.x = a.x + 27;
        e.y = a.y;
        e.stun = 4;
      }
      a.face = 0;
      a.energy = 100;
      a.bladeTick = 10000;
      __riftboundDebug.aim(a.x + 50, a.y);
      __riftboundDebug.cast(0);
      return [guards.length, P.belfry.scale];
    });
    assert.equal(n[0], [4, 2, 1][i]);
    assert.ok(Math.abs(n[1] - 1.64) < 0.01);
    await guest.waitForFunction((i) => __riftboundDebug.peek().belfry.stage === i + 1, {}, i);
  }
  // Personal drops land at the keeper's feet. Confirm each player has to claim the hammer.
  for(const page of [host,guest]){
    await page.waitForFunction(()=>__riftboundDebug.peek().progress.unclaimed?.some(d=>d.item?.weapon==='hammer'));
    await page.keyboard.press('e');
  }
  await Promise.all(
    [host, guest].map((p) => p.waitForFunction(() => __riftboundDebug.peek().bag.some((o) => o.weapon === 'hammer'))),
  );
  await guest.evaluate(() => {
    const D = __riftboundDebug;
    D.act({ type: 'equip', index: D.peek().bag.findIndex((o) => o.weapon === 'hammer') });
  });
  await guest.waitForFunction(() => document.getElementById('weaponArt').dataset.name === 'Death knell');
  assert.ok(await host.evaluate(()=>!__riftboundDebug.peek().slots.find(s=>s.remote).avatar.artReady));
  await guest.keyboard.press('x');
  await host.waitForFunction(()=>__riftboundDebug.peek().slots.find(s=>s.remote).avatar.artReady>0);
  await Promise.all([host,guest].map(p=>p.keyboard.press('e')));
  await host.waitForFunction(()=>__riftboundDebug.peek().belfry.mode==='idle');
  assert.deepEqual(errors, []);
  console.log('Talent prerequisites, guest weapon art, three rooms, shared clear and individual rewards passed.');
} finally {
  await Promise.all([guestBrowser.close(), hostBrowser.close()]);
}
