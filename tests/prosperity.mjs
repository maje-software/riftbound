// Supply eligibility, defence, capital sieges, local services, expiry and campaign round trips.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  // Warriors and Rangers can both earn incidental gold through passive blade contact.
  // Use a non-melee class so the zero gold check isolates the convoy reward.
  await p.click('[data-class=mage]');
  await startCampaign(p);
  const left = await p.evaluate(async () => {
    const d = window.__riftboundDebug;
    const { player, slots, state, lootState } = await import('/src/core/state.js');
    const { disputes, disputeState: ds } = await import('/src/world/disputes.js');
    const { disputeFight } = await import('/src/encounters/disputes.js');
    const { FACTIONS } = await import('/src/world/front.js');
    const { soldierFell, war } = await import('/src/encounters/war.js');
    const { serviceOf } = await import('/src/player/service.js');
    const { provinces } = await import('/src/world/provinces.js');
    const { civicAnswer, civicHere } = await import('/src/player/civic.js');
    const { simEvents } = await import('/src/core/events.js');
    const { marketDiscount, prosperityLevel, restoreRoutes, routeSeconds, saveRoutes, supplyDuration } =
      await import('/src/world/prosperity.js');
    const { saveCampaign } = await import('/src/save/campaign.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const step = (n = 1) => d.step(1 / 60, n);
    const visit = (at) => {
      d.teleport(at.x, at.y);
      step(2);
    };
    const oath = serviceOf(slots[0].progress);
    const origin = { x: player.x, y: player.y };
    player.godMode = true;
    oath.side = 'sun';
    step(2);
    Object.assign(ds.isle, { owner: null, meter: 0.999, planted: 'sun', plantUntil: state.time + 5 });
    step(65);
    check(ds.isle.owner === 'sun' && !prosperityLevel('sun'), 'NPC capture credited');
    visit(disputes.isle);
    Object.assign(ds.isle, { owner: 'sun', meter: 1, plantUntil: 0 });
    const gold = lootState.coins;
    check(disputeFight.hint().includes('convoy'), 'no defence route');
    d.interact();
    step(60);
    check(ds.isle.escortUntil > state.time, 'convoy did not start');
    visit(disputes.isle.landings.sun);
    check(!ds.isle.escortUntil && !marketDiscount('sun'), 'abandoned convoy');
    visit(disputes.isle);
    Object.assign(ds.isle, { owner: 'sun', meter: 1, plantUntil: 0 });
    d.interact();
    step(605);
    check(marketDiscount('sun') === 10 && marketDiscount('moon') === 0, 'defence delivery');
    check(lootState.coins === gold, 'defensive gold farming ');
    check(!disputeFight.hint().includes('convoy'), 'defence refreshed too early');
    visit(disputes.weir);
    Object.assign(ds.weir, { owner: null, meter: 0.999, planted: 'sun', plantUntil: state.time + 5 });
    step(10);
    check(marketDiscount('sun') === 15 && prosperityLevel('sun') === 2, 'mixed cargo');
    check(lootState.coins === gold + 16, 'capture credit ');
    visit(origin);
    ds.isle.owner = 'moon';
    check(marketDiscount('sun') === 15 && !marketDiscount('moon'), 'lost cargo on counterattack');
    const inn = provinces.find((o) => o.kind === 'village' && o.side === 'sun').service;
    const post = provinces.find((o) => o.kind === 'town' && o.side === 'sun').service;
    const rest = () => civicAnswer({ id: 'rest', npc: 'civic-' + inn.id });
    player.hp = 8;
    rest();
    check(!player.emberRegenBuff && player.hp === 8, 'remote inn');
    visit(inn);
    check(civicHere()?.id === inn.id, 'inn unavailable');
    rest();
    check(player.hp === player.max && player.emberRegenBuff === 60 && player.energy === 100, 'hot supper');
    visit(post);
    civicAnswer({ id: 'reports', npc: 'civic-' + post.id });
    check(simEvents.findLast((e) => e.type === 'dialogue')?.pages[0].includes('15% off'), 'missing report');
    const siege = () => {
      war.siege = { by: 'sun', left: 99 };
      soldierFell({ side: 'moon', role: 'captain', n: 0, squad: 0 });
    };
    const remaining = routeSeconds('isle', 'sun');
    siege();
    check(routeSeconds('isle', 'sun') === remaining, 'remote siege');
    visit(FACTIONS.moon.hold);
    siege();
    check(Math.abs(routeSeconds('isle', 'sun') - supplyDuration) < 0.01, 'siege renewal');
    visit(inn);
    const active = saveRoutes();
    restoreRoutes();
    check(!marketDiscount('sun'), 'old saves must start ordinary');
    player.emberRegenBuff = 0;
    player.hp = 4;
    rest();
    check(!player.emberRegenBuff && player.hp === player.max, 'ordinary inn recovery');
    restoreRoutes({ isle: { sun: 1e12, moon: '1' }, weir: { sun: -1, moon: Infinity } });
    check(
      routeSeconds('isle', 'sun') <= supplyDuration && marketDiscount('sun') === 10 && marketDiscount('moon') === 0,
      'import limits',
    );
    restoreRoutes(active);
    step(123);
    check(saveCampaign(), 'save failed');
    return saveRoutes();
  });
  await p.goto(base + '?manual&resume=1');
  await startCampaign(p, { resume: true });
  const answer = await p.evaluate(async (left) => {
    const { saveRoutes, marketDiscount } = await import('/src/world/prosperity.js');
    const { state } = await import('/src/core/state.js');
    const { disputeState } = await import('/src/world/disputes.js');
    const { openFrontPanel, frontierFrame } = await import('/src/ui/frontierPanel.js');
    const { setGuidePage } = await import('/src/ui/guide.js');
    const d = __riftboundDebug;
    d.step(1 / 60, 3);
    for (const id of ['isle', 'weir']) {
      if (Math.abs(saveRoutes()[id].sun - left[id].sun) > 0.25) throw Error('restart changed stock ' + id);
    }
    setGuidePage('factions');
    openFrontPanel('guide');
    d.step(1 / 60, 3);
    const el = document.querySelector('[data-realm="sun"]');
    if (!el?.textContent.includes('15% off')) throw Error('guide omitted supplies');
    if (el.scrollWidth > el.clientWidth + 1) throw Error('overflow');
    disputeState.isle.supplies.sun = state.time;
    frontierFrame(1000);
    const partial = document.querySelector('[data-realm="sun"]').textContent.includes('5% off');
    const weir = marketDiscount('sun');
    state.time += 721;
    frontierFrame(1000);
    return [partial, weir, marketDiscount('sun'), document.querySelectorAll('.consignment.stocked').length];
  }, left);
  assert.deepEqual(answer, [true, 5, 0, 0]);
  assert.deepEqual(errors, []);
  console.log('Passed shipments, counterattack, defence, local services, siege, guide, save and expiry.');
} finally {
  await b.close();
}
