// Walk both post roads, rescue the copper bird with normal attacks and open a letter after a save and return.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } }),
  errors = [];
try {
  const page = await openGame(browser, { classId: 'ranger', raceId: 'human', query: '?manual&seed=12345', errors });
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js'),
      { player: p } = S;
    const { cranePost: post, savePost, restorePost } = await import('/src/world/cranePost.js');
    const { postLeads } = await import('/src/encounters/cranePost.js');
    const { enemies } = await import('/src/world/map.js');
    const { changeLevel } = await import('/src/player/progress.js');
    const { interactHint } = await import('/src/player/interact.js');
    const { dialogueFrame } = await import('/src/ui/dialogue.js');
    const { setHudNextAt, renderHud, updateSkillHud, toastFrame } = await import('/src/ui/hud.js');
    const { setHour } = await import('/src/world/day.js');
    const { saveCampaign, restoreSavedCampaign } = await import('/src/save/campaign.js');
    const { readSlot } = await import('/src/save/archive.js');
    const { voidEncounter } = await import('/src/encounters/null.js');
    const D = __riftboundDebug;
    let now = performance.now();
    const d = (e) => Math.hypot(e.x - p.x, e.y - p.y);
    const threats = () =>
      enemies
        .filter((e) => e.hp > 0 && !e.friend && d(e) < 450 && (e.postHunter || e.ai?.state === 'combat'))
        .sort((a, b) => d(a) - d(b));
    function advance(n) {
      D.step(1 / 60, n);
      toastFrame(n / 60);
      for (let i = 0; i < n; i++) dialogueFrame((now += 1000 / 60));
      setHudNextAt(0);
      renderHud();
      updateSkillHud();
    }
    window.road = {
      act(type, x, y, n) {
        if (type === 'tp') D.teleport(x, y);
        if (type === 'walk') D.moveTo(x, y);
        if (type === 'close') D.closeTalk();
        advance(n);
        D.render();
        if (S.state.dead) throw Error('Ranger died');
        return {
          hint: interactHint(),
          paid: S.lootState.coins,
          left: post.left,
          snow: post.snow,
          cargo: post.cargo,
          pins: postLeads()?.pins.map((p) => p.name),
          letters: S.localSlot.progress.claimed.filter((k) => k === 'post-fold').length,
          title: S.localSlot.progress.titles?.filter((k) => k === 'Keeper of Letters').length,
          panel: document.querySelector('#quest').offsetHeight > 0,
          pale: !document.querySelector('#paleHud').hidden,
          objective: document.querySelector('#quest').innerText,
        };
      },
      fight() {
        for (let i = 0; i < 200; i++) {
          const target = threats()[0];
          if (!target || S.state.dead) break;
          D.aim(target.x, target.y);
          D.hold(true);
          advance(5);
        }
        D.hold(false);
        return post.ash;
      },
      resume() {
        if (!saveCampaign()) throw Error('Could not save the post');
        const before = readSlot().cranePost;
        restorePost();
        if (!restoreSavedCampaign(true)) throw Error('Could not load the post');
        return [before, savePost()];
      },
      readDispatch: () => S.localSlot.progress.claimed.includes('post-dispatch'),
      altar: voidEncounter,
    };
    setHour(11);
    advance(5);
    changeLevel(13);
  });
  const act = (t, n, x, y) => page.evaluate((...args) => road.act(...args), t, x, y, n);
  const walk = (x, y, n) => act('walk', n, x, y);
  const use = async (n = 8) => {
    await page.keyboard.press('e');
    return act('use', n);
  };
  async function resume() {
    const [saved, result] = await page.evaluate(() => road.resume());
    assert.deepEqual(saved, result);
    return result;
  }
  // Only the interregional legs and the returns from checkpoints are staged.
  const first = await act('tp', 70, 21661, 26351);
  assert.match((await walk(21661, 25994, 110)).hint, /DISPATCH/);
  await use();
  assert.ok(await page.evaluate(() => road.readDispatch()));
  await walk(21738, 25825, 58);
  assert.match((await walk(21573, 25824, 58)).hint, /SHEARS/);
  await use(6);
  assert.match((await walk(21815, 25586, 94)).hint, /TWO HOUNDS/);
  assert.equal((await use(31)).left, 2);
  assert.ok(await page.evaluate(() => road.fight()));
  assert.match((await walk(21722, 25939, 158)).hint, /POSTAGE/);
  assert.equal((await use()).paid, first.paid + 34);

  await act('tp', 90, 36950, 11280);
  await walk(37365, 11267, 114);
  await walk(37395, 11005, 76);
  assert.match((await walk(37321, 10962, 48)).hint, /NEST/);
  const clue = await use(26);
  assert.ok(clue.panel && !clue.pale);
  assert.match(clue.objective, /Moon.*Sun.*Wing/);
  assert.match((await walk(37267, 10963, 31)).hint, /SUN/);
  assert.equal((await use(18)).snow, 0);
  await walk(37404, 10843, 68);
  assert.equal((await use(19)).snow, 1);
  await walk(37267, 10962, 56);
  assert.equal((await use(10)).snow, 2);
  assert.equal((await resume()).snow, 2);
  await act('tp', 4, 37267, 10962);
  assert.match((await walk(37435, 11012, 59)).hint, /WING/);
  assert.equal((await use(40)).snow, 3);
  assert.match((await walk(37367, 11194, 110)).hint, /POSTAGE/);
  const pay = await use();
  assert.equal(pay.paid, first.paid + 68);
  assert.deepEqual(pay.pins, ['Venn · Ashguard', 'Irsa · Sleetwatch']);
  await walk(36950, 11276, 135);
  await walk(36950, 11820, 169);
  assert.match((await walk(36872, 11827, 43)).hint, /IRSA/);
  await use(95);
  await page.click('[data-op=post][data-quest=home]');
  assert.equal((await act('talk', 100)).cargo, 'home');
  await act('close', 12);
  assert.equal((await resume()).cargo, 'home');
  await act('tp', 90, 5323, 10227);
  // Blade contact can earn a separate defence bounty on the walk through the gate.
  const arrived = await walk(5393, 10066, 58);
  assert.match(arrived.hint, /PAPER CRANE/);
  assert.equal(arrived.letters, 0);
  assert.deepEqual(arrived.pins, ['Barleycross fork']);
  const treasure = await use(96);
  assert.equal(treasure.paid, arrived.paid + 68);
  assert.equal(treasure.letters, 1);
  assert.equal(treasure.title, 1);
  assert.match(await page.$eval('#spokenLine', (n) => n.textContent), /Your brother, Irsa/);
  await act('close', 12);
  await resume();
  assert.match((await act('tp', 10, 5393, 10066)).hint, /LETTER/);
  const again = await use();
  assert.equal(again.paid, treasure.paid);
  assert.equal(again.title, 1);
  assert.equal(again.pins, undefined);
  assert.equal(again.letters, 1);
  await act('close', 12);
  const [x, y] = await page.evaluate(() => [road.altar.x, road.altar.y]);
  assert.ok((await act('tp', 6, x + 176, y)).pale, 'The altar lost its own instructions');
  assert.deepEqual(errors, []);
  console.log('Both crane roads, the chime checkpoint and Meg’s letter passed.');
} finally {
  await browser.close();
}
