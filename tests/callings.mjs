// Stage the road stations and levels, then use actual ability resolution, interactions, saves and quest payouts for all six heroes.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
const errors = [];
try {
  const jobs = ['warrior', 'ranger', 'mage', 'shadowstalker', 'necromancer', 'hemomancer'];
  for (const [index, classId] of jobs.entries()) {
    const page = await openGame(browser, { classId, raceId: 'human', errors });
    const completed = await page.evaluate(async (index) => {
      const { callings } = await import('/src/quests/book/callings.js');
      const { callingScene, callingTarget, callingPrompt, callingHint, useCalling } = await import('/src/quests/callings.js');
      const { accept, ready, questById, available, finish, story, stepOf } = await import('/src/quests/journey.js');
      const { player: a, state, curSlot, mouseWorld } = await import('/src/core/state.js');
      const { castSlot } = await import('/src/player/spells.js');
      const { focusAlly } = await import('/src/player/abilities/hemomancer.js');
      const { interact, interactHint } = await import('/src/player/interact.js');
      const { teleportTo } = await import('/src/player/teleport.js');
      const { changeLevel } = await import('/src/player/progress.js');
      const { standing } = await import('/src/player/standing.js');
      const { campaignData } = await import('/src/save/campaign.js');
      const { decodeCampaign } = await import('/src/save/archive.js');
      const { change, keyAt, tile } = await import('/src/world/earthworks.js');
      const { collides } = await import('/src/world/collision.js');
      const D = __riftboundDebug;
      const check = (v, msg) => {
        if (!v) throw Error(a.classId + ' · ' + msg);
      };
      const go = (p, dx = 0) => teleportTo(p.x + dx, p.y);
      const tick = (n) => D.step(1 / 60, n);
      const cast = (i, target = a) => {
        Object.assign(mouseWorld, { known: true, x: target.x, y: target.y });
        a.face = Math.atan2(target.y - a.y, target.x - a.x);
        castSlot(i, null, true);
      };
      const run = callings.filter((q) => q.calling === a.classId);
      check(callings.length === 18 && run.length === 3, 'complete book');
      a.godMode = true;
      tick(2);
      for (const q of run) {
        changeLevel(q.level - 1);
        check(questById(q.id) === q && !available(q), 'chapter opens too soon');
        changeLevel(q.level);
        check(!callings.some((o) => o.calling !== a.classId && available(o)), 'wrong class available');
        check(accept(q) && !accept(q), 'accept');
        const entry = story().on[q.id];
        useCalling();
        check(entry.step === 0, 'reading from across the map');
        for (let i = 0; i < q.steps.length; i++) {
          // A pre-existing wall used to leave a passable centre but block the first Blink's landing.
          const wall = q.rank === 1 && q.steps[i].art === 'blink' ? keyAt(...q.steps[i].at) : null;
          if (wall) change(wall, { prop: 'wall' });
          const { step, aim, marks } = callingScene(q);
          check(!collides(aim.x, aim.y, 16), 'blocked anchor');
          check(step === stepOf(q) && !!callingTarget(q), 'road marker');
          const art = step.art;
          const dir = q.rank === 3 ? -1 : 1;
          const mark = art === 'send' ? marks[index % 2] : aim;
          go(mark, art === 'ram' ? -dir * 135 : art === 'quake' ? -dir * 72 : 0);
          if (art === 'open') {
            a.flying = true;
            useCalling();
            check(!callingPrompt() && callingHint(q).includes('Land') && entry.step === 0, 'reading while airborne');
            a.flying = false;
          }
          a.energy = 100;
          state.skillCooldowns.fill(0);
          const use = () => {
            check(
              callingPrompt() && interactHint().includes(callingPrompt()),
              art + ' absent or obscured (' + interactHint() + ')',
            );
            interact();
          };
          if (art === 'open' || art === 'collect' || art === 'send') use();
          else if (art === 'ram') {
            cast(4, aim);
            tick(32);
          } else if (art === 'sweep') {
            for (let j = 0; j < 3 && entry.step === i; j++) {
              state.skillCooldowns[0] = 0;
              cast(0, aim);
            }
          } else if (art === 'arrows' || art === 'graves' || art === 'quake') {
            cast(1, aim);
            tick(19);
          } else if (art === 'banner' || art === 'meteor') {
            cast(2, aim);
            tick(60);
          } else if (art === 'steal') {
            cast(1);
            use();
          } else if (art === 'ward' || art === 'parry' || art === 'chase') {
            cast(3);
            use();
          } else if (art === 'wolf' || art === 'bones') {
            cast(2);
            for (let j = 0; j < 20 && !callingPrompt(); j++) tick(6);
            use();
          } else if (art === 'shell') {
            focusAlly(0);
            cast(2);
            use();
          } else if (art === 'blink') cast(4, { x: aim.x + dir * 270, y: aim.y });
          else if (art === 'barb' || art === 'pact' || art === 'mark') cast(4, aim);
          else if (art === 'harvest' || art === 'recall') cast(3);
          else if (art === 'freeze') cast(1);
          else if (art === 'fan') cast(2);
          else if (art === 'ambush') {
            a.opener = false;
            a.stealthUntil = 0;
            cast(0, aim);
            check(entry.step === i, 'plain attack counted');
            state.skillCooldowns[0] = 0;
            cast(1);
            cast(0, aim);
          } else if (art === 'stream' || art === 'orb') {
            focusAlly(0);
            cast(art === 'stream' ? 1 : 0);
            tick(18);
          } else if (art === 'release' || art === 'overflow') {
            focusAlly(0);
            cast(4, aim);
            check(entry.step === i, 'placement counted before release');
            if (art === 'overflow') {
              cast(4, aim);
              check(entry.step === i, 'empty release counted');
              state.skillCooldowns[4] = 0;
              a.energy = 100;
              cast(4, aim);
              cast(0);
              tick(18);
            }
            cast(4, aim);
          }
          if (wall) {
            check(tile(wall)?.prop === 'wall', 'old wall removed');
            change(wall, { prop: '' });
          }
          check(entry.step === i + 1, 'failed ' + q.id + ' ' + art + ' step ' + entry.step + ' ' + interactHint());
          if (i === 1) {
            const saved = decodeCampaign(JSON.stringify(campaignData()));
            check(saved?.progress.story.on[q.id].step === 2, 'missing chapter save');
          }
        }
        const recipient = story().choices?.[q.id];
        if (q.rank === 3) check(recipient === q.steps.at(-1).routes[index % 2][1], 'wrong recipient');
        const reputation = recipient && standing(recipient).value;
        check(ready(q) && finish(q) && !finish(q), 'report/repeat');
        if (recipient) check(standing(recipient).value === reputation + 175, 'recipient standing');
        check(curSlot.progress.classSeal?.stage === q.rank, 'wrong seal cut');
      }
      const saved = decodeCampaign(JSON.stringify(campaignData()));
      check(saved && !saved.progress.story.letter, 'invalid archive or intrusive patrol letter');
      return run.filter((q) => saved.progress.story.done[q.id]).length;
    }, index);
    assert.equal(completed, 3);
    assert.deepEqual(errors, []);
    console.log(classId, completed, 'chapters passed');
    await page.close();
  }
} finally {
  await browser.close();
}
