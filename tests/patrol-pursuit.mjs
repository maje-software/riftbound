// Field stories with a moving quarry, a hidden approach or a pair of companions.
// Stage only the preceding quests and the trip to the cart. Move, interact and cast in the live game from there.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  for (const route of ['ranger', 'necromancer', 'shadowstalker', 'alarm']) {
    const errors = [];
    const classId = route === 'alarm' ? 'shadowstalker' : route;
    const page = await openGame(browser, { classId, raceId: 'human', errors });
    async function tick(n = 1) {
      await page.evaluate((n) => pursuit.step(n), n);
    }
    async function key(button, frames = 2) {
      await page.keyboard.press(button);
      await tick(frames);
    }
    async function shot(name) {
      await page.evaluate(() => pursuit.draw());
      await takePicture(page, 'patrol-' + name);
    }
    async function stage(n) {
      await page.evaluate((n) => pursuit.stage(n), n);
    }
    async function walk(target) {
      await page.evaluate((target) => pursuit.walk(target), target);
    }
    async function pursue(name) {
      await key('1');
      await page.evaluate(() => {
        const { scene, check, step } = pursuit;
        for (let i = 0; i < 60 && !scene().marked; i++) step(1);
        check(scene().marked && !scene().caught, 'a real mark must precede companion contact');
      });
      await stage(2);
      await shot(name);
      await tick(120);
      await page.evaluate(() => pursuit.check(pursuit.scene().caught, 'missing companion contact'));
    }
    await page.evaluate(async () => {
      const D = window.__riftboundDebug;
      const { localSlot, minions, player, bag, state, lootState } = await import('/src/core/state.js');
      const { story, accept, questById, ready, finish } = await import('/src/quests/journey.js');
      const { guideAction } = await import('/src/player/firstFlight.js');
      const { changeLevel } = await import('/src/player/progress.js');
      const { signalCart } = await import('/src/world/emberwatch.js');
      const { enemies, npcs, traders } = await import('/src/world/map.js');
      const { people } = await import('/src/quests/people.js');
      const { mapFrame } = await import('/src/ui/mapFrame.js');
      const { setHudNextAt, renderHud } = await import('/src/ui/hud.js');
      const step = (n) => D.step(1 / 60, n);
      const check = (ok, why) => {
        if (!ok) throw Error(player.classId + ' ' + why);
      };
      step(5);
      changeLevel(4);
      Object.assign(story().done, { ember1: 1, ember2: 1 });
      guideAction({ op: 'hide' });
      const q = questById('watch_' + player.classId);
      check(accept(q), 'could not start the quest');
      const task = story().on[q.id];
      const cart = signalCart();
      D.teleport(cart.x, cart.y + 30);
      step(45);
      const scene = () => localSlot.patrol;
      const inventory = () => [player.xp, player.level, bag.length, lootState.coins].join();
      const before = inventory();
      const stage = (n) => {
        const p = scene();
        if (n === 1 && p) {
          const residents = [...people, ...npcs, ...traders];
          for (const at of [p.lane.start, p.lane.end, ...(p.lamps || [])]) {
            check(!D.collides(at.x, at.y, 20), 'route placed inside an obstacle');
            const conflict = residents.find((o) => Math.hypot(o.x - at.x, o.y - at.y) < 48);
            check(!conflict, 'route overlaps ' + conflict?.name);
          }
        }
        check(
          task.step === n && (n === 4 ? !p : p?.step === n && !enemies.includes(p.actor)),
          'expected objective ' +
            n +
            ', got ' +
            JSON.stringify([task, p?.step, p?.help, p?.marked, p?.caught, state.skillCooldowns]),
        );
      };
      window.pursuit = {
        step,
        stage,
        scene,
        check,
        player,
        task,
        state,
        draw() {
          setHudNextAt(0);
          renderHud();
          mapFrame();
          D.render();
        },
        walk(where) {
          const target = scene()[where];
          const x = target.x,
            y = target.y;
          D.moveTo(x, y);
          step(80);
          check(Math.hypot(player.x - x, player.y - y) < 35, 'could not walk to ' + where);
        },
        aim(miss) {
          const a = scene().actor;
          D.aim(a.x, a.y + (miss ? 148 : 0));
        },
        pets(source) {
          return minions.filter((m) => m.pid === localSlot.id && m.life > 0 && m.source === source);
        },
        finish() {
          stage(4);
          check(before === inventory(), 'echo granted inventory or XP ' + JSON.stringify([before, inventory()]));
          check(ready(q) && finish(q), 'handoff did not finish');
          const after = inventory();
          check(story().done[q.id] && localSlot.progress.titles.includes(q.reward.title), 'missing title');
          check(bag.filter((i) => i.name === q.reward.relic[1]).length === 1, 'missing or duplicate class ring');
          check(!finish(q) && after === inventory(), 'duplicate claim');
          return q.reward.relic[1];
        },
      };
    });
    await key('e');
    await stage(1);
    if (classId === 'ranger') {
      await walk('goal');
      await key('e');
      await stage(2);
      await walk('cart');
      await page.evaluate(() => pursuit.aim());
      await key('1', 48);
      await page.evaluate(() => pursuit.check(!pursuit.scene().marked, 'no wolf to follow a mark'));
      await key('3', 24);
      await page.evaluate(() => {
        pursuit.check(pursuit.pets('pack').length === 1, 'no wolf');
        pursuit.aim();
      });
      await pursue('wolf');
    } else if (classId === 'necromancer') {
      await walk('goal');
      await key('3', 12);
      await stage(2);
      await page.evaluate(() => {
        pursuit.check(pursuit.pets('dead').length === 2, 'missing skeletons');
        pursuit.aim(true);
      });
      await key('1', 55);
      await page.evaluate(() => {
        pursuit.check(!pursuit.scene().marked, 'a miss marked the shackle');
        pursuit.aim();
      });
      await pursue('shackle');
    } else if (route === 'alarm') {
      await page.evaluate(() => {
        const { lane } = pursuit.scene();
        const f = 0.46;
        const x = lane.start.x + (lane.end.x - lane.start.x) * f;
        const y = lane.start.y + (lane.end.y - lane.start.y) * f;
        __riftboundDebug.moveTo(x, y);
        for (let i = 0; i < 235 && !pursuit.task.alarm; i++) pursuit.step(1);
      });
      await stage(2);
      await page.evaluate(() => pursuit.check(pursuit.task.alarm, 'no alarm after walking into the light'));
      await shot('runner');
      await walk('actor');
      await key('3', 25);
    } else {
      await shot('lamps');
      await key('2');
      await walk('goal');
      await stage(1);
      await page.evaluate(() => pursuit.check(pursuit.player.stealthUntil > pursuit.state.time, 'not in smoke'));
      await key('e');
      await stage(2);
      await page.evaluate(() => pursuit.check(!pursuit.task.alarm, 'detected in smoke'));
      await key('3', 9);
      await shot('clapper');
    }
    await stage(3);
    await walk('goal');
    await key('e');
    const reward = await page.evaluate(() => pursuit.finish());
    assert.deepEqual(errors, []);
    console.log('Patrol', route, reward);
    await page.browserContext().close();
  }
} finally {
  await browser.close();
}
