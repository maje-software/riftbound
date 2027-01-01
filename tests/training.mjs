// Personal training in a new campaign, a skipped guide and a returning level-one save.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const errors = [];
  const page = await openGame(browser, { classId: 'mage', raceId: 'human', errors });
  await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player, state, localSlot } = await import('/src/core/state.js');
    const { queueAction, applyActions } = await import('/src/core/actions.js');
    const { heroData, readHero, restoreHero } = await import('/src/save/hero.js');
    const { guideAction } = await import('/src/player/firstFlight.js');
    const { gainXp } = await import('/src/player/progress.js');
    const { story, questById, accept, finish, rewardText } = await import('/src/quests/journey.js');
    const { nextSkill, learned, requirement, canPerform } = await import('/src/player/training.js');
    const { cast, castSlot } = await import('/src/player/spells.js');
    const { ultimate } = await import('/src/player/ultimates.js');
    const { renderHud, setHudNextAt, updateSkillHud } = await import('/src/ui/hud.js');
    const { talentWindow } = await import('/src/ui/icons.js');
    const { practiceKnight } = await import('/src/world/practice.js');
    const check = (ok, why) => {
      if (!ok) throw Error(why);
    };
    const hud = (next) => {
      updateSkillHud();
      setHudNextAt(0);
      renderHud();
      D.render();
      check(nextSkill() === next, 'unexpected unlock at level ' + player.level + ' · ' + nextSkill());
      const buttons = [...document.querySelectorAll('.skill-slot'), document.getElementById('ultimate')];
      check(buttons.length === 6, 'missing buttons');
      buttons.forEach((b, i) => {
        const active = next < 0 || i < next;
        check(learned(i) === active && Boolean(b.getClientRects().length) === active, 'wrong skill visibility ' + i);
      });
      const preview = document.getElementById('nextSkill');
      check(next === -1 ? preview.hidden : !preview.hidden && preview.innerText.includes(requirement(next)), 'wrong next skill');
    };
    const step = (n = 3) => D.step(1 / 60, n);
    step();
    const save = () => JSON.stringify(heroData());
    const fresh = save();
    check(readHero(fresh).progress.training.v === 1, 'missing training record');
    for (const training of [null, [], {}, { v: 0 }, { v: 1, hit: 'false' }]) {
      const bad = JSON.parse(fresh);
      bad.progress.training = training;
      check(!readHero(JSON.stringify(bad)), 'accepted malformed training');
    }
    for (const slot of [5, 6, -1, 1.5, '0', null, undefined, [], { toString: 1 }])
      check(!canPerform({ type: 'cast', slot }), 'invalid cast index');
    for (const type of ['signature', 'weapon', 'helm', 'attack', 'jump', 'interact'])
      check(canPerform({ type }), 'unrelated action blocked');
    hud(1);
    check(talentWindow().includes('Applies when you learn Meteor.'), 'talent hid its prerequisite');
    player.energy = 47;
    player.rushUntil = state.time + 6;
    const combat = () =>
      JSON.stringify([
        player.x,
        player.y,
        player.face,
        state.selectedSkill,
        player.energy,
        state.skillCooldowns,
        player.rushUntil,
        player.ultReady,
        player.foughtAt,
      ]);
    const before = combat();
    window.route = {
      locked() {
        check(
          localSlot.actions.some((a) => a.type === 'cast'),
          'test missed the keyboard cast path',
        );
        applyActions();
        for (const i of [1, 2, 3, 4, 5]) {
          castSlot(i);
          cast(i);
        }
        ultimate();
        check(combat() === before, 'rejected action changed combat state');
        player.rushUntil = 0;
        player.energy = 100;
        step(5);
        hud(1);
      },
      handIn() {
        const hunt = questById('ember1');
        check(accept(hunt), 'accept hunt');
        guideAction({ op: 'skip', lesson: 'hunt' });
        hud(1);
        check(!document.querySelector('#firstFlight strong').textContent.includes('Deep Freeze'), 'skip prompted a locked cast');
        guideAction({ op: 'hide' });
        check(
          rewardText(hunt.reward, hunt.id).includes('Learn Meteor (Requires a basic hit or level 2)'),
          'reward missing prerequisite',
        );
        // A hunting partner finished this step before we ever attacked.
        story().on.ember1.step = hunt.steps.length;
        check(finish(hunt), 'claim hunt');
        step();
        hud(1);
        const knight = practiceKnight();
        D.moveTo(knight.x, knight.y + 85);
        D.aim(knight.x, knight.y);
        D.cast(0);
        step(45);
        check(localSlot.progress.firstFlight.hidden && localSlot.progress.training.hit, 'hidden guide stopped training');
        hud(3);
        const wood = questById('ember2');
        check(rewardText(wood.reward, wood.id).includes('Learn Arcane Ward'), 'missing skill reward');
        check(accept(wood), 'accept Dry Wood');
        story().on.ember2.step = wood.steps.length;
        check(finish(wood), 'claim Dry Wood');
        step();
        hud(4);
        const earned = save();
        restoreHero(readHero(fresh));
        hud(1);
        restoreHero(readHero(earned));
        hud(4);
        check(!rewardText(wood.reward, wood.id).includes('Arcane Ward'), 'promised a duplicate skill');
      },
      levels() {
        restoreHero(readHero(fresh));
        guideAction({ op: 'hide' });
        localSlot.progress.firstFlight.left = true;
        for (const next of [2, 3, 4, 4, 5, 5, -1]) {
          gainXp(player.nextXp - player.xp);
          step();
          hud(next);
        }
        check(!talentWindow().includes('Applies when you learn'), 'full kit still labelled locked');
        check(!localSlot.progress.training.hit && !story().done.ember1, 'level path faked a lesson or quest');
        D.aim(player.x + 40, player.y);
        queueAction({ type: 'ultimate' });
        step();
        check(player.ultReady > state.time, 'earned ultimate did not fire');
        hud(-1);
      },
      legacy() {
        const legacy = JSON.parse(fresh);
        delete legacy.progress.training;
        restoreHero(readHero(JSON.stringify(legacy)));
        check(player.level === 1, 'legacy level changed');
        hud(-1);
        D.cast(3);
        step();
        check(state.skillCooldowns[3] > 0 && player.energy < 100, 'legacy skill unavailable');
        check(!readHero(save()).progress.training, 'save silently opted the veteran into training');
      },
    };
  });
  for (const key of ['2', '3', '4', '5', 'u']) await page.keyboard.press(key);
  await page.evaluate(() => route.locked());
  await takePicture(page, 'training-locked');
  await page.evaluate(() => route.handIn());
  await takePicture(page, 'training-hale');
  await page.evaluate(() => route.levels());
  await takePicture(page, 'training-ultimate');
  await page.evaluate(() => route.legacy());
  assert.deepEqual(errors, []);
  await page.browserContext().close();
  const healer = await openGame(browser, { classId: 'hemomancer', raceId: 'human', errors });
  await healer.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player, state, localSlot } = await import('/src/core/state.js');
    const { nextSkill } = await import('/src/player/training.js');
    const { guideAction } = await import('/src/player/firstFlight.js');
    D.step(1 / 60, 5);
    guideAction({ op: 'hide' });
    const orb = () => {
      D.aim(player.x, player.y);
      D.cast(0);
      D.step(1 / 60, 45);
    };
    orb();
    if (nextSkill() !== 1 || !(player.shell > 0)) throw Error('overheal alone should never unlock the technique');
    D.step(1 / 60, Math.ceil(state.skillCooldowns[0] * 60) + 2);
    player.hp -= 50;
    const before = player.hp;
    orb();
    if (player.hp <= before || !localSlot.progress.training.hit || nextSkill() !== 2) throw Error('effective healing must count');
  });
  assert.deepEqual(errors, []);
  console.log('Training passed · locks, personal credit, returns, levels, legacy, healing');
} finally {
  await browser.close();
}
