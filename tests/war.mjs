// The war between the two factions: it runs by itself, pledging, orders, ranks, escorts, sieges, and the same online.
// Needs `npm run dev` and `npm run relay`.
//   node tests/war.mjs [baseUrl] [--relay ws://...] [--only solo|online]
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find(a => a.startsWith('http')) || 'http://localhost:5173/';
const ri = process.argv.indexOf('--relay'), relayQ = ri >= 0 ? `&relay=${encodeURIComponent(process.argv[ri + 1])}` : '';
const oi = process.argv.indexOf('--only'), only = oi >= 0 ? process.argv[oi + 1] : null;
const launch = () => puppeteer.launch({
  headless: 'new', defaultViewport: { width: 1280, height: 800 }, protocolTimeout: 120000,
  args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'],
});
const wait = ms => new Promise(r => setTimeout(r, ms));
const problems = [], check = (c, m) => { if (!c) problems.push(m); };
async function open(b, query) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage();
  p.on('pageerror', e => problems.push(`page error: ${e.message}`));
  await p.goto(base + query, { waitUntil: 'load' });
  await p.waitForFunction(() => !!window.__riftboundDebug, { timeout: 15000 });
  return p;
}

async function solo() {
  const b = await launch(), p = await open(b, '?seed=12345&manual');
  await p.click('[data-class="mage"]'); await startCampaign(p);
  const r = await p.evaluate(() => {
    const D = window.__riftboundDebug, P = D.peek(), me = P.player, W = P.war, dt = 1 / 60, out = {}, prog = P.slots[0].progress;
    const men = (side, role) => P.enemies.filter(e => e.kind === 'soldier' && e.hp > 0 && (!side || e.side === side) && (!role || e.role === role));
    const officer = (side, job) => P.people.find(o => o.side === side && o.job === job), put = (x, y) => { D.keys({}); D.moveTo(null); D.teleport(x, y); };
    const talk = (o, ...ops) => { put(o.x, o.y + 35); D.step(dt); for (const op of ops) D.act({ type: 'talk', npc: o.id, op }); D.step(dt); D.closeTalk(); D.step(dt); };
    me.max = me.hp = 1e6;
    out.armies = [men('sun').length, men('moon').length]; out.standing = men().filter(e => D.collides(e.x, e.y, 10)).length;
    // Nobody helps: they march, fight, fall and come back.
    const names = new Set(men()); let fell = 0; for (let i = 0; i < 90; i++) { D.step(dt, 60); fell = Math.max(fell, P.fallen.length); } out.fell = fell; out.fresh = men().filter(e => !names.has(e)).length; D.render();
    // Without a side nobody touches you, nor you them.
    const knight = men('moon', 'knight')[0]; put(knight.x + 60, knight.y); me.inv = 0; me.hp = me.max; const full = knight.hp; me.energy = 100; let friendly = true;
    for (let i = 0; i < 120; i++) { D.teleport(knight.x + 60, knight.y); me.energy = 100; D.aim(knight.x, knight.y); if (i % 20 === 0) D.cast(0); D.step(dt); friendly &&= men().every(e => e.friend); }
    out.neutral = friendly && me.hp === me.max;
    // The first E tells their cause, the second pledges the party.
    const boss = officer('sun', 'commander'); talk(boss, 'cause'); out.asked = !prog.war?.side; talk(boss, 'pledge'); out.pledged = prog.war.side === 'sun'; D.step(dt);
    out.flags = men('moon').every(e => !e.friend) && men('sun').every(e => e.friend);
    // Orders: kill five.
    talk(boss, 'orders', 'takeOrder'); out.order = prog.war.active; me.shotDamage = 5000;
    const slay = e => { for (let i = 0; i < 90 && e.hp > 0; i++) { D.teleport(e.x - 120, e.y); me.hp = me.max; me.energy = 100; D.aim(e.x, e.y); if (i % 15 === 0) D.cast(0); D.step(dt); } return e.hp <= 0; };
    const xp = me.xp + me.level * 1e4; for (let i = 0; i < 7; i++) { const e = men('moon').find(e => e.role !== 'captain'); if (e) slay(e); } out.slain = prog.war.have; out.xp = me.xp + me.level * 1e4 > xp;
    const coins = P.slots[0].lootState.coins; talk(boss, 'orders'); out.paid = prog.war.step === 1 && !prog.war.active && P.slots[0].lootState.coins >= coins + 29;
    // Enemy soldiers hurt you.
    me.hp = me.max; me.inv = 0; const foe = men('moon', 'knight')[0]; for (let i = 0; i < 400 && me.hp === me.max; i++) { D.teleport(foe.x + 40, foe.y); me.inv = 0; D.step(dt); } out.hurt = me.max - me.hp;
    // A banner.
    talk(boss, 'orders', 'takeOrder'); const i = W.banners.findIndex(q => q.owner !== 'sun'), at = [D.banners[i].x, D.banners[i].y]; for (let k = 0; k < 60 && W.banners[i].owner !== 'sun'; k++) { for (const e of men('moon')) if (Math.hypot(e.x - at[0], e.y - at[1]) < 400) slay(e); me.hp = me.max; D.teleport(...at); D.step(dt, 60); } out.banner = W.banners[i].owner === 'sun' && prog.war.have === 1;
    // Rank, gear and an escort from the stores.
    prog.war.renown = 80; P.slots[0].lootState.coins = 72; const stores = officer('sun', 'stores'), bag = P.bag.length; talk(stores, 'stores'); talk(stores, 'stores'); out.gear = P.bag.slice(bag).map(q => q.name); me.hp = me.max; { put(stores.x, stores.y + 35); D.step(dt); D.act({ type: 'talk', npc: stores.id, op: 'shop' }); D.step(dt); D.closeTalk(); D.act({ type: 'buy', index: 0 }); D.step(dt); D.closeShop(); D.step(dt); } out.escort = men('sun').filter(e => e.escort !== undefined).length; out.gold = P.slots[0].lootState.coins;
    put(stores.x + 330, stores.y); D.step(dt, 360); out.follows = men('sun').filter(e => e.escort !== undefined && Math.hypot(e.x - me.x, e.y - me.y) < 260).length; D.render();
    // All five banners: a siege; their captain falls, the war is won and starts again.
    for (const q of W.banners) { q.owner = 'sun'; q.hold = 1; } D.step(dt, 2); out.siege = W.siege?.by === 'sun'; prog.war.active = true; const cap = men('moon', 'captain')[0]; out.cap = !!cap; if (cap) slay(cap); D.step(dt, 3); out.won = W.wins.sun === 1 && !W.siege && W.banners.map(q => q.owner).join() === 'sun,sun,,moon,moon';
    out.status = document.getElementById('frontEvent').textContent;
    // The envoy ends it.
    talk(P.people.find(o => o.job === 'envoy'), 'leaveAsk', 'leave'); out.left = !prog.war.side; D.step(dt); out.peace = men().every(e => e.friend);
    return out;
  });
  await b.close();
  check(r.armies[0] === 21 && r.armies[1] === 21 && !r.standing, `armies of ${r.armies}, ${r.standing} stand inside something`);
  check(r.fell >= 3 && r.fresh >= 3, `in 90 s at most ${r.fell} fallen at once, ${r.fresh} new soldiers`);
  check(r.escort === 3 && r.follows >= 2 && r.gold === 40, `escort ${r.escort}, ${r.follows} follow, ${r.gold} gold left`);
  check(r.gear.join() === 'Emberbound Grips,Staghelm of Highcrown', `gear of rank: ${r.gear}`);
  check(r.slain === 5 && r.hurt > 0, `slain ${r.slain} for the order, hurt by ${r.hurt}`);
  for (const k of ['neutral', 'asked', 'pledged', 'flags', 'order', 'xp', 'paid', 'banner', 'siege', 'cap', 'won', 'left', 'peace']) check(r[k], `${k} failed`);
  return r;
}

async function online() {
  const [b1, b2] = [await launch(), await launch()];
  const host = await open(b1, `?mp=new&seed=12345&name=Anna${relayQ}`);
  await host.waitForFunction(() => window.__riftboundDebug.net().status === 'hosting', { timeout: 15000 });
  const room = await host.evaluate(() => window.__riftboundDebug.net().room);
  const guest = await open(b2, `?mp=${room}&name=Ben${relayQ}`);
  await guest.waitForFunction(() => window.__riftboundDebug.net().status === 'connected', { timeout: 20000 });
  for (const p of [host, guest]) await startCampaign(p);
  await wait(500);
  const put = (x, y) => host.evaluate(([x, y]) => { const g = window.__riftboundDebug.peek().slots[1].avatar; g.max = g.hp = 1e6; g.x = x; g.y = y; g.tp = (g.tp || 0) + 1; }, [x, y]);
  // The guest pledges for the party.
  const boss = await host.evaluate(() => { const o = window.__riftboundDebug.peek().people.find(o => o.side === 'moon' && o.job === 'commander'); return [o.x, o.y + 35, o.id]; });
  await put(...boss); await wait(900);
  for (const op of ['cause', 'pledge']) { await guest.evaluate(a => window.__riftboundDebug.act({ type: 'talk', ...a }), { npc: boss[2], op }); await wait(500); }
  const side = [await host.evaluate(() => window.__riftboundDebug.peek().slots[0].progress.war?.side), await guest.evaluate(() => window.__riftboundDebug.peek().war.pledge)];
  check(side.every(s => s === 'moon'), `pledge: host ${side[0]}, guest ${side[1]}`);
  // The guest sees both armies, who is an enemy, the banners; and can be hit.
  const view = { friends: 0, foes: 0, hit: false, banners: 0 };
  const at = await host.evaluate(() => { const e = window.__riftboundDebug.peek().enemies.find(e => e.kind === 'soldier' && e.side === 'sun' && e.role === 'knight' && e.squad < 2); return [e.x + 50, e.y]; });
  await put(...at);
  for (let i = 0; i < 80 && !(view.hit && view.foes); i++) {
    await wait(200);
    const v = await guest.evaluate(() => { const P = window.__riftboundDebug.peek(), men = P.enemies.filter(e => e.kind === 'soldier'); return { friends: men.filter(e => e.friend && e.side === 'moon').length, foes: men.filter(e => !e.friend && e.side === 'sun').length, wrong: men.filter(e => e.friend !== (e.side === 'moon')).length, hp: P.player.hp, banners: P.war.banners.length }; });
    view.friends = Math.max(view.friends, v.friends); view.foes = Math.max(view.foes, v.foes); view.banners = v.banners; view.hit ||= v.hp < 999990; view.wrong = v.wrong;
  }
  check(view.foes > 0 && view.hit && view.banners === 5 && !view.wrong, `guest's war: ${JSON.stringify(view)}`);
  await b1.close(); await b2.close();
  return { side, view };
}

for (const [name, fn] of Object.entries({ solo, online })) if (!only || only === name) console.log(name, JSON.stringify(await fn()));
console.log(problems.length ? 'WAR TEST FAILED\n- ' + problems.join('\n- ') : 'War test passed');
process.exit(problems.length ? 1 : 0);
