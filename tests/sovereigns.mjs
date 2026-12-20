// Audiences, oath validation, services and settlement defence with the real host interaction path.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const page = await b.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player, slots, lootState } = await import('/src/core/state.js');
    const { palaces } = await import('/src/world/palaces.js');
    const { palaceDoor, courtSide, offices } = await import('/src/world/states.js');
    const { pocketAt } = await import('/src/core/constants.js');
    const { enemies } = await import('/src/world/map.js');
    const { provinces } = await import('/src/world/provinces.js');
    const { watch } = await import('/src/encounters/watch.js');
    const { themeAt } = await import('/src/audio/music.js');
    const { chartTarget } = await import('/src/ui/tracker.js');
    const { interact, expansionHint } = await import('/src/player/interact.js');
    const { personById, chooseInTalk } = await import('/src/quests/talk.js');
    const { envoyOp } = await import('/src/player/service.js');
    const { simEvents } = await import('/src/core/events.js');
    const { progress } = await import('/src/player/progress.js');
    const { refugeAt } = await import('/src/world/refuges.js');
    const check = (v, msg) => {
      if (!v) throw Error(msg);
    };
    const jump = (a) => {
      D.teleport(a.x, a.y);
      D.keys({});
      D.step(1 / 60, 1);
    };
    const dialogue = () => simEvents.findLast((e) => e.type === 'dialogue');
    const choose = (npc, op, id) => chooseInTalk({ type: 'talk', npc, op, id });
    const at = () => pocketAt(player.x, player.y);
    const close = () => {
      D.step(1 / 60, 1);
      D.closeTalk();
      D.step(1 / 60, 2);
    };
    const audience = [],
      exhibits = [];
    for (const side of ['sun', 'moon']) {
      const hall = palaces[side],
        door = palaceDoor(side),
        ruler = personById(side === 'sun' ? 'edda' : 'ysolde');
      jump(door);
      check(chartTarget(ruler).x === door.x, 'quest door');
      choose(ruler.id, 'pledge');
      check(!progress().war?.side, 'cannot pledge from outside');
      interact();
      check(courtSide(at()) === side && player.z === 0, 'phasing into ' + side);
      check(themeAt(player.x, player.y, false) === at(), 'court score');
      check(chartTarget(ruler) === ruler, 'throne tracking');
      for (let y = hall.spawn.y; y >= hall.throne.y; y -= 8) check(!D.collides(hall.x, y, 16), 'aisle obstruction');
      for (const o of hall.features) {
        jump(o);
        check(expansionHint().includes(o.name.toUpperCase()), o.name);
        interact();
        check(dialogue()?.pages.includes(o.text), 'exhibit prompt ' + o.name);
        exhibits.push(o.id);
        close();
      }
      jump({ x: ruler.x, y: ruler.y + 55 });
      interact();
      check(
        dialogue()?.options.some((a) => a.op === 'cause'),
        'ruler menu',
      );
      choose(ruler.id, 'cause');
      check(
        dialogue()?.options.some((a) => a.op === 'pledge'),
        'oath offered',
      );
      choose(ruler.id, 'pledge');
      check(
        slots.every((s) => s.progress.war?.side === side),
        'oath retained',
      );
      audience.push(ruler.name);
      close();
      D.render();
      jump(hall.exit);
      interact();
      check(!at(), 'exit');
      jump(palaceDoor(side === 'sun' ? 'moon' : 'sun'));
      interact();
      check(!at(), 'enemy entry');
      envoyOp();
      close();
    }
    const temple = offices.find((o) => o.kind === 'temple');
    jump(temple);
    player.hp = 15;
    interact();
    choose(dialogue().who.id, 'civic', 'rest');
    check(player.hp === player.max, 'temple rest');
    close();
    const town = provinces.find((p) => p.kind === 'town');
    jump(town.service);
    interact();
    choose(dialogue().who.id, 'civic', 'ride');
    check(Math.hypot(player.x - palaceDoor(town.side).x, player.y - palaceDoor(town.side).y) < 1100, 'post rider');
    close();
    const village = provinces.find((p) => p.kind === 'village');
    jump(village);
    const beast = {
      kind: 'prairieProwler',
      r: 16,
      x: village.x,
      y: village.y,
      homeX: village.spur.x,
      homeY: village.spur.y,
      ai: { state: 'combat', aggroRadius: 410, leashDistance: 800, combatSpeed: 1, returnSpeed: 1 },
      speed: 85,
      max: 100,
      hp: 100,
      hit: 0,
      fieldLevel: 1,
    };
    enemies.push(beast);
    D.step(1 / 60, 3);
    check(!refugeAt(beast.x, beast.y), 'inn perimeter');
    enemies.splice(enemies.indexOf(beast), 1);
    const fort = provinces.find((p) => p.kind === 'outpost');
    jump(fort);
    const gold = lootState.coins;
    let firing = 0,
      hits = 0,
      invaders = 0;
    for (let i = 0; i < 30; i++) {
      D.step(1 / 60, 30);
      firing += watch.volleys.filter((v) => !v.hit).length;
      hits += watch.volleys.filter((v) => v.hit).length;
      invaders = Math.max(invaders, enemies.filter((e) => e.raidPost === fort.id && e.hp > 0).length);
      if (i === 10) D.render();
    }
    check(invaders && hits && firing, 'raiders and guards must exchange attacks ' + [invaders, hits, firing]);
    check(lootState.coins === gold, 'watch kills cannot yield gold');
    return { audience, exhibits, invaders, hits, firing };
  });
  assert.deepEqual(errors, []);
  console.log(result);
} finally {
  await b.close();
}
