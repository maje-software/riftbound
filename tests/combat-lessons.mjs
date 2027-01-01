// Fresh heroes learn from their own effective attacks and class actions, including delayed hits.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  for (const classId of ['warrior', 'ranger', 'hemomancer', 'shadowstalker', 'mage', 'necromancer']) {
    const errors = [];
    const page = await openGame(browser, { classId, raceId: 'human', errors });
    const start = await page.evaluate(async () => {
      const D = window.__riftboundDebug;
      const { player, localSlot, state, damageNumbers, bag, lootState } = await import('/src/core/state.js');
      const { accept, questById, story, ready, finish } = await import('/src/quests/journey.js');
      const { enemies, easyMob } = await import('/src/world/map.js');
      const { setSupport } = await import('/src/world/elevation.js');
      const { practiceKnight } = await import('/src/world/practice.js');
      const knight = practiceKnight();
      const { guideAction } = await import('/src/player/firstFlight.js');
      const { lines } = await import('/src/ui/larkLines.js');
      const { trail } = await import('/src/render/lark.js');
      const { strike } = await import('/src/player/strike.js');
      const { setHudNextAt, renderHud } = await import('/src/ui/hud.js');
      const { classOf } = await import('/src/player/origins.js');
      const { nextSkill } = await import('/src/player/training.js');
      const { heroData, readHero } = await import('/src/save/hero.js');
      const step = (n) => D.step(1 / 60, n);
      step(5);
      const f = localSlot.progress.firstFlight;
      const check = (ok, msg) => {
        if (!ok) throw Error(player.classId + ' ' + msg);
      };
      const hud = () => {
        setHudNextAt(0);
        renderHud();
        D.render();
        return document.querySelector('#firstFlight strong').textContent;
      };
      const cast = (i) => {
        D.aim(player.x + 95, player.y);
        D.cast(i);
        step(35);
      };
      check(nextSkill() === 1, 'fresh class must begin with the basic attack');
      check(knight && !enemies.includes(knight), 'practice knight should be scenery');
      hud();
      check(trail.target?.id === 'hale', 'meet Hale before practicing');
      if (player.classId === 'warrior') {
        const { keyAt, change } = await import('/src/world/earthworks.js');
        const key = keyAt(knight.x, knight.y);
        change(key, { prop: 'wall' });
        check(practiceKnight() && practiceKnight() !== knight, 'practice overlapped a building');
        change(key, { prop: '' });
        check(practiceKnight() === knight, 'practice did not return to a clear yard');
        cast(0);
        cast(1);
        check(!f.primary && !f.power, 'casting into empty space skipped combat lessons');
        step(140);
      }
      check(accept(questById('ember1')), 'opening quest');
      hud();
      check(trail.target === knight, 'practice near the fire');
      const link = document.querySelector('#firstFlight #destinations button');
      check(link?.textContent.includes('Track the hunt'), 'hunt route must be distinct from practice');
      link.click();
      hud();
      check(trail.target && enemies.includes(trail.target), 'choosing the hunt still led to practice');
      check(!document.querySelector('#quest').getClientRects().length, 'duplicate card behind the combat lesson');
      // Resolve the next hunted creature inside one cached tracker interval.
      const { records, tracking } = await import('/src/ui/tracker.js');
      const quarry = () => records().find((r) => r.q.id === 'ember1')?.target;
      const prior = quarry(),
        health = prior.hp;
      prior.hp = 0;
      tracking.next = performance.now() + 200;
      const living = quarry();
      check(living && living !== prior && living.hp > 0, 'a defeated target hid the next pack');
      prior.hp = health;
      records(true);
      const wolf = setSupport(easyMob('stalker', player.x + 95, player.y));
      Object.assign(wolf, { hp: 2000, max: 2000, stun: 15 });
      enemies.push(wolf);
      strike(wolf, 1, 0, 'pet');
      strike(wolf, 1, 0);
      check(!f.primary && !f.power, 'companion or incidental attack counted');
      const names = classOf().names;
      check(nextSkill() === 1, 'a miss or incidental attack unlocked the technique');
      const caption = (cue) => {
        const lark = document.getElementById('larkVoice');
        check(!lark.hidden && lark.querySelector('span').textContent === lines[cue], 'wrong narration for ' + cue);
      };
      caption('hunt');
      window.exercise = () => {
        const before = wolf.hp;
        cast(0);
        check(wolf.hp < before && f.primary && !f.power, 'primary hit ' + JSON.stringify([f, wolf.hp, state.skillCooldowns]));
        check(nextSkill() === 2 && readHero(JSON.stringify(heroData())).progress.training.hit, 'personal technique not saved');
        check(hud() === names[1], 'wrong next action ' + hud());
        caption('power-' + player.classId);
      };
      window.learnPower = () => {
        cast(1);
        const saved = readHero(JSON.stringify(heroData())).progress.firstFlight;
        check(saved.primary && saved.power, 'first class ability did not register');
        check(hud() !== names[1], 'stale ability prompt');
      };
      window.practice = () => {
        // A friend finished the hunt while this player was learning. The ordinary
        // reward route remains available without counting the friend's hits.
        const q = questById('ember1');
        const task = story().on.ember1;
        task.step = q.steps.length;
        check(ready(q), 'staged hand-in');
        wolf.hp = 0;
        // Let the previous stream and its six-second shield expire, along with lingering zones.
        step(600);
        delete f.primary;
        delete f.power;
        check(hud() === q.title && trail.target?.id === 'hale', 'practice blocked turn-in');
        check(finish(q) && nextSkill() === 3, 'returning the hunt should teach the third action');
        guideAction({ op: 'skip', lesson: 'weapon' });
        const inventory = () => [player.xp, player.level, bag.length, lootState.coins, story().done.ember1].join();
        const before = inventory();
        D.moveTo(knight.x, knight.y + 82);
        step(45);
        check(hud() === names[0] && trail.target === knight, 'missing practice attack');
        strike(knight, 1, 0, 'pet');
        check(!f.primary, 'pet taught a lesson');
        if (player.classId === 'ranger') {
          D.aim(knight.x, knight.y - 145);
          D.cast(0);
          step(25);
          check(!damageNumbers.some((n) => n.drill), 'straw blocked a shot aimed past the knight');
          step(44);
        }
        D.aim(knight.x, knight.y - 12);
        D.cast(0);
        step(25);
        check(f.primary && !f.power && damageNumbers.some((n) => n.drill), 'practice hit or feedback missing');
        check(hud() === names[1] && trail.target === knight, 'missing practice power');
        if (player.classId === 'hemomancer') {
          const { shell, shellEnd } = player;
          player.shell = player.max;
          player.shellEnd = state.time + 6;
          hud();
          check(
            document.querySelector('#firstFlight p').textContent.includes('shield is full') && !f.power,
            'no recovery hint at shield cap',
          );
          caption('power-full');
          Object.assign(player, { shell, shellEnd });
        }
        check(!(state.skillCooldowns[1] > 0), 'practice power on cooldown');
        D.cast(1);
        step(40);
        check(f.power, 'practice power did not apply ' + JSON.stringify([player.shell, player.hp, state.skillCooldowns]));
        check(hud() !== names[1] && trail.target?.id === 'hale', 'handoff to Hale after practice');
        D.cast(0);
        step(15);
        check(knight.hp === 1 && damageNumbers.some((n) => n.drill), 'practice cannot be repeated');
        check(inventory() === before, 'practice awarded loot or quest credit');
      };
      return [hud(), names[0]];
    });
    assert.equal(start[0], start[1]);
    if (classId === 'warrior') await takePicture(page, 'learn-attack');
    await page.evaluate(() => exercise());
    if (classId === 'warrior' || classId === 'ranger') await takePicture(page, 'learn-' + classId);
    await page.evaluate(() => learnPower());
    await page.evaluate(() => practice());
    if (classId === 'warrior') {
      await page.evaluate(() => __riftboundDebug.render());
      await takePicture(page, 'practice-hit');
    }
    assert.deepEqual(errors, []);
    console.log(classId, 'combat lessons and save passed');
    await page.browserContext().close();
  }
} finally {
  await browser.close();
}
