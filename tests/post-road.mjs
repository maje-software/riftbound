// The seven non-combat deliveries use E in the world. Saved steps, choices and rewards must be personal and resumable.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
const errors = [];
try {
  const page = await openGame(browser, { classId: 'warrior', raceId: 'human', errors });
  const jobs = await page.evaluate(async () => {
    const { player, state, lootState, curSlot } = await import('/src/core/state.js');
    const { applyActions } = await import('/src/core/actions.js');
    const { changeLevel, progress, xpToNext } = await import('/src/player/progress.js');
    const { standing } = await import('/src/player/standing.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { interactHint, interact } = await import('/src/player/interact.js');
    const { personById } = await import('/src/quests/people.js');
    const { chooseInTalk } = await import('/src/quests/talk.js');
    const { postalScene, postPrompt, usePostWork } = await import('/src/quests/postWork.js');
    const { deadLetters } = await import('/src/quests/book/deadLetters.js');
    const { postHunts } = await import('/src/quests/book/postHunts.js');
    const { callings } = await import('/src/quests/book/callings.js');
    const { ALLY_REP, available, accept, finish, questById, ready, story } = await import('/src/quests/journey.js');
    const { serviceOf } = await import('/src/player/service.js');
    const { postSuggestions } = await import('/src/ui/postTrail.js');
    const { records } = await import('/src/ui/tracker.js');
    const { postId } = await import('/src/world/postRoad.js');
    const { collides } = await import('/src/world/collision.js');
    const { nearChasm } = await import('/src/world/chasms.js');
    const { inWater } = await import('/src/world/rivers.js');
    const { decodeCampaign } = await import('/src/save/archive.js');
    const { heroData, readHero, restoreHero } = await import('/src/save/hero.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const save = () => JSON.stringify(heroData());
    const before = save();
    // Exercise the shared campaign/visitor decoder against each new quest's own step bounds.
    const probe = (q, at, change = () => {}) => {
      const d = JSON.parse(before),
        p = d.progress;
      const log = (p.story = { on: { [q.id]: at }, done: {} });
      if (q.calling) {
        d.avatar.classId = q.calling;
        for (const prev of callings) if (prev.calling === q.calling && prev.rank < q.rank) log.done[prev.id] = 1;
        if (q.rank > 1) p.classSeal = { stage: q.rank - 1, cut: 0 };
      }
      change(log, p, d);
      return decodeCampaign(JSON.stringify(d));
    };
    for (const q of [...deadLetters, ...postHunts, ...callings]) {
      const initial = { step: 0, have: 0 };
      check(questById(q.id) === q && probe(q, initial), q.id + ' invalid initial record');
      for (const bad of [
        { step: 0 },
        { step: 0, have: -1 },
        { step: 0, have: 0.5 },
        { step: 0, have: '0' },
        { step: 0, have: q.steps[0].count || 1 },
        { step: q.steps.length + 1, have: 0 },
        { step: q.steps.length, have: 1 },
        { ...initial, got: [0] },
        { ...initial, got: 'text' },
      ]) {
        check(!probe(q, bad), q.id + ' accepted ' + JSON.stringify(bad));
      }
      check(!probe(q, initial, (s) => (s.done[q.id] = 1)), q.id + ' active after payment');
      check(
        !probe(q, initial, (s) => {
          delete s.on[q.id];
          s.done[q.id] = 2;
        }),
        q.id + ' bad completion',
      );
      check(!probe(q, initial, (s) => (s.choices = { [q.id]: 'wardens' })), q.id + ' premature standing');
      check(!probe(q, initial, (s) => (s.choices = 'not a choice log')), q.id + ' malformed choices');
      const report = { step: q.steps.length, have: 0, got: [] };
      const routes = q.id === 'blankLetter' ? ['wardens', 'circle'] : q.steps.at(-1).routes?.map((r) => r[1]);
      if (routes) {
        check(!probe(q, report), q.id + ' missing courier');
        check(!probe(q, report, (s) => (s.choices = { [q.id]: 'invalid' })), q.id + ' unknown courier');
        for (const route of routes)
          check(
            probe(q, report, (s) => (s.choices = { [q.id]: route })),
            q.id + ' valid courier ' + route,
          );
      } else check(probe(q, report), q.id + ' awaiting report');
      if (q.calling) {
        check(
          !probe(q, initial, (_s, _p, d) => (d.avatar.classId = q.calling === 'mage' ? 'warrior' : 'mage')),
          q.id + ' wrong class',
        );
        if (q.rank > 1) {
          check(!probe(q, initial, (s) => (s.done = {})), q.id + ' missing chapter');
          check(!probe(q, initial, (_s, p) => delete p.classSeal), q.id + ' missing previous seal');
        }
      }
    }
    check(readHero(before) && save() === before, 'old hero or invalid data touched live progress');

    const work = deadLetters.filter((q) => q.steps[0].type === 'fieldwork');
    const keys = { lens: [1, 0, 2, 0, 2, 1], brew: [2, 1, 0, 1, 0, 2], press: [2, 0, 1] };
    const go = (p) => teleportTo(p.x, p.y);
    const say = (q, op) => chooseInTalk({ npc: q.giver, id: q.id, op });
    const xp = () => {
      let total = player.xp;
      for (let i = 1; i < player.level; i++) total += xpToNext(i);
      return total;
    };
    const reseat = (q, raw = save()) => {
      const d = readHero(raw);
      check(d, q.id + ' active save rejected');
      restoreHero(d);
    };
    const track = (q) => records(true).find((r) => r.q === q)?.target;
    const same = (a, b) => a?.x === b.x && a?.y === b.y;
    // Advance only the station clock to a visibly different timing window.
    function windowFor(q, want) {
      for (let i = 0; i < 100; i++) {
        const scene = postalScene(q);
        if (scene.ready === want) return scene;
        state.time += 0.08;
      }
      throw Error(q.id + ' missing timing window ' + want);
    }
    function report(q, route) {
      const person = personById(q.giver),
        coin = lootState.coins,
        total = xp();
      const gain = Math.min(q.reward.xp, Math.round(player.nextXp * 0.25));
      const support = route && standing(route).value;
      check(ready(q) && same(track(q), person), q.id + ' no return marker');
      teleportTo(person.x + 330, person.y);
      say(q, 'finish');
      check(ready(q), q.id + ' delivered remotely');
      go(person);
      say(q, 'finish');
      check(story().done[q.id] === 1 && !available(q) && !finish(q), q.id + ' one turn-in');
      check(xp() === total + gain && lootState.coins === coin + q.reward.coin, q.id + ' turn-in reward');
      if (q.nextPost) check(progress().waypoints.filter((id) => id === postId(q.nextPost)).length === 1, q.id + ' next stop');
      if (route) {
        check(
          standing(route).value === support + ALLY_REP && progress().titles.includes(q.reward.title),
          q.id + ' courier bonus',
        );
      }
      reseat(q);
      if (route) {
        const backup = story().done;
        story().done = { ...backup, secondmoon: 1 };
        for (const x of [...deadLetters, ...callings]) story().done[x.id] = 1;
        const replies = postSuggestions().map((q) => q.id);
        story().done = backup;
        check(replies.join(' ') === (route === 'circle' ? 'reedbed rite' : 'rite reedbed'), 'missing reply for ' + route);
      }
      check(story().done[q.id] === 1 && !accept(q), q.id + ' reopened after restore');
    }
    let stamp, beforeChoice;
    window.delivery = {
      begin(id) {
        const q = questById(id);
        changeLevel(q.level);
        for (const side of ['sun', 'moon']) {
          serviceOf(progress()).side = side;
          check(available(q), q.id + ' faction gate ' + side);
        }
        // The villagers carry civilian mail even when their government opposes the hero.
        serviceOf(progress()).side = personById(q.giver).provinceSide === 'moon' ? 'sun' : 'moon';
        go(postalScene(q).aim);
        check(!postPrompt(), q.id + ' visible before contract');
        say(q, 'accept');
        check(!story().on[id], q.id + ' remote acceptance');
        go(personById(q.giver));
        say(q, 'accept');
        check(story().on[id]?.step === 0 && !finish(q) && !accept(q), q.id + ' eligible at giver');
      },
      aim(id, i) {
        const q = questById(id),
          s = q.steps[0],
          at = story().on[id],
          current = xp();
        const unchanged = (why) => check(at.step === 0 && at.have === i && xp() === current, id + ' ' + why);
        const [x, y] = s.at;
        teleportTo(x, y + 400);
        usePostWork();
        unchanged('out of range');
        let scene = postalScene(q);
        if (scene.row && !scene.end) {
          const j = keys[s.work][i];
          check(scene.row[scene.index] === j, id + ' incorrect board order');
          for (const m of scene.marks)
            if (m.j !== j) {
              go(m);
              interact();
              unchanged('wrong symbol ' + m.name);
            }
        } else if (!scene.end && !scene.last) {
          player.walkBlend = 1;
          scene = windowFor(q, false);
          go(scene.aim);
          check(postPrompt()?.match(/WAIT|STAND/), id + ' missing wait prompt');
          interact();
          unchanged('early attempt');
          player.walkBlend = 0;
          scene = windowFor(q, true);
        }
        if (scene.end) beforeChoice = save();
        const target = scene.end ? scene.marks[0] : scene.row ? scene.marks[keys[s.work][i]] : scene.aim;
        for (const m of scene.marks) {
          check(
            !collides(m.x, m.y, 14) && !inWater(m.x, m.y, 14) && !nearChasm(m.x, m.y, 20),
            id + ' blocked at ' + m.x + ', ' + m.y,
          );
        }
        go(target);
        for (const prop of ['flying', 'fallT', 'alt']) {
          player[prop] = 1;
          check(!postPrompt(), id + ' airborne prompt');
          usePostWork();
          unchanged(prop);
          player[prop] = 0;
        }
        check(same(track(q), scene.aim), id + ' wrong tracking position');
        check(
          postPrompt()?.includes(target.name.toUpperCase()) && interactHint().includes(postPrompt()),
          id + ' obscured E prompt ' + interactHint(),
        );
        stamp = Math.min(s.xp, Math.round(player.nextXp * 0.33));
        this.start = current;
      },
      verify(id, i) {
        const q = questById(id),
          s = q.steps[0];
        check(
          curSlot.actions.some((a) => a.type === 'interact'),
          id + ' E did not queue interaction',
        );
        applyActions();
        check(xp() === this.start + stamp, id + ' stamp XP');
        reseat(q);
        const entry = story().on[id];
        if (i + 1 < s.count) {
          check(entry.have === i + 1 && entry.step === 0, id + ' stamp ' + (i + 1) + ' did not persist');
          return;
        }
        check(!postPrompt() && entry.have === 0 && ready(q), id + ' did not finish');
        const route = story().choices?.[id];
        if (s.work === 'press') check(route === 'wardens', 'west courier');
        report(q, route);
        if (s.work === 'press') {
          reseat(q, beforeChoice);
          const east = postalScene(q).marks[1];
          go(east);
          interact();
          check(story().choices?.[id] === 'circle', 'east courier');
          report(q, 'circle');
        }
      },
    };
    return work.map((q) => [q.id, q.steps[0].count]);
  });
  assert.equal(jobs.length, 7);
  for (const [id, count] of jobs) {
    await page.evaluate((id) => delivery.begin(id), id);
    for (let i = 0; i < count; i++) {
      await page.evaluate((id, i) => delivery.aim(id, i), id, i);
      await page.keyboard.press('e');
      await page.evaluate((id, i) => delivery.verify(id, i), id, i);
    }
  }
  assert.deepEqual(errors, []);
  console.log('Seven post contracts, both final couriers and save boundaries across all road quests passed');
} finally {
  await browser.close();
}
