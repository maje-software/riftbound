// The patrol cart after Dry Wood. Check actual casts, misses, returning to a saved task and Hale's two letter choices.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture, wait } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  for (const classId of ['warrior', 'mage', 'hemomancer', 'necromancer']) {
    const errors = [];
    const page = await openGame(browser, { classId, raceId: 'human', errors });
    await page.evaluate(async () => {
      const D = __riftboundDebug;
      const { localSlot, bag, player, state } = await import('/src/core/state.js');
      const { questPlaces, questById, questRelic, story, available, ready, accept, finish } = await import(
        '/src/quests/journey.js'
      );
      const { PATROL } = await import('/src/quests/book/patrol.js');
      const { signalCart } = await import('/src/world/emberwatch.js');
      const { personById } = await import('/src/quests/people.js');
      const { changeLevel } = await import('/src/player/progress.js');
      const { readHero, heroData, restoreHero } = await import('/src/save/hero.js');
      const { mapFrame } = await import('/src/ui/mapFrame.js');
      const { setHudNextAt, renderHud } = await import('/src/ui/hud.js');
      const { records } = await import('/src/ui/tracker.js');
      const { dialogueFrame } = await import('/src/ui/dialogue.js');
      let t = performance.now();
      const q = questById('watch_' + player.classId);
      const cart = signalCart(),
        hale = personById('hale');
      const task = () => story().on[q.id];
      const p = () => localSlot.patrol;
      const step = (n = 2) => {
        D.step(1 / 60, n);
        for (let i = 0; i < n; i++) dialogueFrame((t += 1000 / 60));
        records(true);
        setHudNextAt(0);
        renderHud();
        mapFrame();
        D.render();
      };
      const check = (ok, msg) => {
        if (!ok)
          throw Error(
            player.classId +
              ' ' +
              msg +
              ' ' +
              JSON.stringify({ task: task(), p: p(), cd: state.skillCooldowns, time: state.time, x: player.x, y: player.y }),
          );
      };
      const go = (o, n = 35, dy = 45) => {
        D.teleport(o.x, o.y + dy);
        step(n);
      };
      const stage = (n) =>
        check(task()?.step === n && (n === 0 || n === 4 ? !p() : p()?.step === n), 'wrong stage, expected ' + n);
      const save = () => JSON.stringify(heroData());
      const restore = (data) => {
        const hero = readHero(data);
        check(hero, 'rejected save');
        restoreHero(hero);
        check(!p(), 'stale attempt after load');
      };
      const aim = (o) => D.aim(o.x, o.y - 12);
      const waitFor = (left) => step(Math.max(1, Math.ceil((p().until - state.time - left) * 60)));
      const count = () => bag.filter((i) => i.name === q.reward.relic[1]).length;
      const claimed = () => {
        check(
          count() === 1 && localSlot.progress.titles.includes(q.reward.title) && !available(q) && !finish(q) && count() === 1,
          'missing or duplicate ring/title',
        );
        const ring = bag.find((i) => i.name === q.reward.relic[1]);
        check(JSON.stringify(ring.stats) === JSON.stringify(questRelic(q).stats), 'ring differs from preview');
        check(readHero(save())?.progress.story.done[q.id], 'rejected after claim');
      };
      step(3);
      changeLevel(2);
      story().done.ember1 = 1;
      check(!PATROL.some(available), 'offered before Dry Wood');
      story().done.ember2 = 1;
      check(
        PATROL.filter(available).length === 1 && available(q) && available(questById('ember3')),
        'choice of road or own story',
      );
      if (player.classId === 'warrior') go(hale, 75);
      else {
        check(accept(q), 'accept');
        go(cart, 65);
      }
      window.route = {
        cart,
        hale,
        q,
        check,
        p,
        story,
        task,
        step,
        stage,
        go,
        aim,
        waitFor,
        player,
        state,
        save,
        restore,
        claimed,
        ready,
        questPlaces,
        finish,
      };
    });
    const step = (n = 2) => page.evaluate((n) => route.step(n), n);
    const key = async (k, n = 5) => {
      await page.keyboard.press(k);
      await step(n);
    };
    const shot = async (name) => {
      await wait(250);
      await step(2);
      await takePicture(page, 'patrol-' + name);
    };
    const choose = async (op) => {
      await wait(225);
      await page.click('#dialogue [data-op=' + op + '][data-quest=watch_' + classId + ']');
      await step(22);
    };
    const talk = async () => {
      await key('e', 18);
      await page.waitForSelector('#dialogue .answer', { visible: true, timeout: 3000 });
    };
    const stage = (n) => page.evaluate((n) => route.stage(n), n);
    console.log('Story', classId);
    if (classId === 'warrior') {
      await talk();
      await shot('menu');
      await choose('hear');
      await shot('offer');
      await choose('accept');
      await page.evaluate(() => {
        const { check, cart, q, questPlaces, go } = route;
        check(
          questPlaces().some(([x, y, job]) => job === q && x === cart.x && y === cart.y),
          'cart absent on map',
        );
        go(cart, 66);
      });
    }
    await stage(0);
    if (classId === 'necromancer') {
      // Summoning and shackle attacks are checked in patrol-pursuit. Branch from one save before the choice.
      await page.evaluate(() => {
        route.task().step = 4;
        route.letter = route.save();
      });
      for (const op of ['roll', 'finish']) {
        await page.evaluate(() => {
          route.restore(route.letter);
          route.go(route.hale, 76);
        });
        await talk();
        if (op === 'roll') await shot('letter');
        await choose(op);
        await page.evaluate((op) => {
          route.claimed();
          route.check(route.story().letter === (op === 'roll' ? 'roll' : 'father'), 'wrong recipient');
        }, op);
        await key('Escape', 20);
      }
    } else {
      await key('e');
      await stage(1);
      if (classId === 'warrior') {
        await page.evaluate(() => {
          const { go, p, waitFor, check } = route;
          go(p().actor);
          waitFor(-0.1);
          check(p().help === 'retry' && !p().parried, 'unguarded hammer');
          waitFor(1.4);
        });
        await shot('hammer');
        await key('4');
        await page.evaluate(() => {
          route.waitFor(-0.1);
          route.check(route.p().parried, 'no parry');
          route.aim(route.p().actor);
        });
        await shot('parry');
        await key('1');
        await stage(2);
        await page.evaluate(() => {
          const { restore, save, cart, go, task, check } = route;
          restore(save());
          check(task().step === 2, 'lost parry');
          go(cart);
        });
        await key('e');
        await stage(2);
        await page.evaluate(() => route.go(route.p().goal));
        await key('3', 65);
        await shot('banner');
        await step(120);
      } else if (classId === 'mage') {
        await page.evaluate(() => route.go(route.p().actor, 12));
        await key('2');
        await page.evaluate(() => {
          const { go, p, state, check, step, waitFor } = route;
          check(p().help === 'early', 'freeze outside ring');
          go(p().goal);
          step(Math.ceil(state.skillCooldowns[1] * 60) + 5);
          if (p().until - state.time < 1) waitFor(-0.1);
          waitFor(1.8);
        });
        await shot('spark');
        await key('2');
        await stage(2);
        await page.evaluate(() => route.aim(route.p().goal));
        await key('3', 10);
        await stage(2);
        await shot('kiln');
        await step(100);
      } else {
        await page.evaluate(() => {
          const { go, p, waitFor, aim, check } = route;
          go(p().actor, 50, 65);
          waitFor(-0.1);
          check(p().actor.hp === 24, 'unprotected pulse');
          aim(p().actor);
        });
        await key('3', 20);
        await shot('shell');
        await page.evaluate(() => route.waitFor(-0.1));
        await stage(2);
        await page.evaluate(() => route.aim(route.p().actor));
        await key('2', 60);
        await shot('stream');
        await step(160);
      }
      await stage(3);
      await page.evaluate(() => route.go(route.p().goal));
      await shot(classId + '-token');
      await key('e');
      await stage(4);
      await page.evaluate(() => {
        route.check(route.ready(route.q), 'cannot report');
        route.go(route.hale, 73);
      });
      await talk();
      if (classId === 'warrior') await shot('reward');
      await choose('finish');
      await page.evaluate(() => route.claimed());
      if (classId === 'warrior') {
        await key('Escape', 25);
        await talk();
        await shot('callback');
        await page.evaluate(() => route.check(document.querySelector('#spokenLine').textContent.includes('Kit'), 'no callback'));
      }
    }
    assert.deepEqual(errors, []);
    await page.browserContext().close();
  }
} finally {
  await browser.close();
}
