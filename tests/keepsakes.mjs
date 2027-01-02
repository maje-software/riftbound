// Off-hand keepsakes. Stage completed tasks and the final Warren kill, then use the actual reward, gear and save paths.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
const errors = [];
try {
  const page = await openGame(browser, { classId: 'ranger', query: '?manual&seed=12345', errors });
  const count = await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { CLASS_DEFS, chooseOrigin } = await import('/src/player/origins.js');
    const { story, questById, questRelic, finish, rewardText } = await import('/src/quests/journey.js');
    const { personById } = await import('/src/quests/people.js');
    const { openDialogue, closeDialogue } = await import('/src/ui/dialogue.js');
    const { heroData, readHero, restoreHero } = await import('/src/save/hero.js');
    const { fitsPicker } = await import('/src/items/loadout.js');
    const { grantPattern, equipRelic } = await import('/src/items/gear.js');
    const { kestrelWeapon } = await import('/src/items/kestrelPlans.js');
    const { debugItems, debugGrant } = await import('/src/items/debug.js');
    const { mountDebug, refreshDebug } = await import('/src/ui/debugMenu.js');
    const { warrenRelic, warrenFight, warren } = await import('/src/encounters/warren.js');
    const { halls } = await import('/src/world/warren.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { collect } = await import('/tests/collect.mjs');
    const check = (ok, why) => {
      if (!ok) throw Error(S.player.classId + ' · ' + why);
    };
    const ids = Object.keys(CLASS_DEFS);
    const localCount = S.bag.length;
    const room = halls[2];
    const tasks = ['briar', 'glassroad'].map(questById);
    const offhand = 'offhand';
    const labels = { offhand: 'Off hand', neck: 'Neck', trinket: 'Trinket' };
    for (const id of ids) {
      const slot = S.addPlayer(id);
      S.asPlayer(slot, () => {
        chooseOrigin(id, 'human', true);
        const { gear, bag } = S;
        const handsFull = ['warrior', 'shadowstalker'].includes(id);
        const expected = [
          handsFull ? 'trinket' : offhand,
          handsFull || id === 'ranger' ? 'neck' : offhand,
          handsFull ? 'ring' : offhand,
        ];
        const preview = () => [...tasks.map(questRelic), warrenRelic()];
        const catalogue = (item) => [...debugItems().values()].filter((e) => e.item.name === item.name);
        const menu = document.createElement('div');
        if (id === 'warrior') {
          const lantern = preview()[0];
          check(lantern.equipSlot === offhand && catalogue(lantern)[0].group === offhand, 'one-handed preview');
          grantPattern(lantern, 'Rare');
          menu.hidden = true;
          document.body.append(menu);
          mountDebug(menu);
          const search = menu.querySelector('[type=search]');
          search.value = 'Storm Lantern';
          search.dispatchEvent(new Event('input', { bubbles: true }));
          check(menu.querySelector('.debugItem small')?.textContent.includes('Relic'), 'off-hand catalogue row');
        }
        const weapon = grantPattern(kestrelWeapon(id), 'Rare');
        equipRelic(bag.length - 1);
        check(gear.mainhand.id === weapon.id, 'equip class weapon');
        if (id === 'warrior') {
          refreshDebug('Equipped');
          check(menu.querySelector('[type=search]').value === 'Storm Lantern', 'lost search');
          check(menu.querySelector('.debugItem small')?.textContent.includes('Trinkets'), 'stale catalogue row');
          menu.remove();
        }
        const serial = S.state.expansionItemId;
        const prizes = preview();
        for (const [i, it] of prizes.entries()) {
          const entries = catalogue(it);
          check(it.equipSlot === expected[i] && Object.keys(it.stats).length === 3, it.name + ' recipe');
          check(entries.length === 1 && entries[0].group === it.equipSlot, it.name + ' debug preview');
          check(entries[0].id === 'offhand/' + it.name + '/Rare', 'unstable grant ID');
          if (!tasks[i]) continue;
          const q = tasks[i];
          check(rewardText(q.reward, q.id).includes(labels[it.equipSlot].toLowerCase()), it.name + ' journal');
          openDialogue({
            who: personById(q.giver),
            pages: q.intro,
            options: [{ op: 'accept', id: q.id }, { op: 'bye' }],
          });
          const row = document.querySelector('#dialogue .questWeapon');
          check(row?.textContent.includes(it.name) && row.textContent.includes(labels[it.equipSlot]), it.name + ' contract');
          closeDialogue();
        }
        check(serial === S.state.expansionItemId, 'preview minted gear');
        for (const [i, it] of prizes.entries()) {
          const before = bag.length;
          if (tasks[i]) {
            const q = tasks[i];
            story().on[q.id] = { step: q.steps.length, have: 0 };
            check(finish(q) && !finish(q), q.id + ' hand-in');
          } else {
            teleportTo(room.x, room.y);
            Object.assign(warren, { stage: 2, mode: 'battle' });
            warrenFight.kill({ x: room.x, y: room.y, hp: 0, kind: 'lanternling', role: 3 });
            collect(slot);
          }
          const got = bag[before];
          check(bag.length === before + 1 && got?.name === it.name && got.rarity === 'Rare', it.name + ' grant');
          check(got.equipSlot === expected[i] && fitsPicker(id, got, it.equipSlot, gear), it.name + ' blocked');
          equipRelic(before);
          check(Object.values(gear).some((o) => o?.id === got.id) && gear.mainhand.id === weapon.id, it.name + ' equipped');
          debugGrant({ id: catalogue(it)[0].id });
          check(bag.at(-1)?.name === it.name && bag.at(-1).equipSlot === it.equipSlot, it.name + ' debug grant');
        }
        const saved = readHero(JSON.stringify(heroData()));
        check(saved, 'save invalid');
        restoreHero(saved);
        check(S.gear.mainhand.id === weapon.id && S.gear[expected[2]].name === prizes[2].name, 'restore');
        if (id === 'warrior')
          check(
            S.bag.some((o) => o.name === prizes[0].name && o.equipSlot === offhand),
            'existing lantern changed',
          );
      });
      S.slots.pop();
    }
    check(S.bag.length === localCount && !S.localSlot.progress.bosses.includes('warren'), 'bystander rewarded');
    // At the end of Tavi's trail the nearest offer is a level 60 contract. Keep it accessible without leading with it.
    const { taskBook, browseQuest } = await import('/src/ui/tracker.js');
    const tavi = personById('tavi');
    __riftboundDebug.teleport(tavi.x, tavi.y);
    S.player.level = 13;
    story().on = {};
    for (const id of 'ember1 ember2 watch_ranger ember3 horse1 kestrel strand toll briar warren horse2 shutters glassroad foundry secondmoon'.split(
      ' ',
    ))
      story().done[id] = true;
    const book = document.createElement('div');
    book.innerHTML = taskBook();
    const offer = book.querySelector('.entries .selected').dataset.book;
    check(questById(offer).level <= 15, 'a useful contract after the Glasswing');
    const { openFrontPanel, closeFrontPanel } = await import('/src/ui/frontierPanel.js');
    const { postJourney } = await import('/src/ui/postTrail.js');
    const { callingId } = await import('/src/quests/book/callings.js');
    const lesson = callingId('ranger', 1);
    const p = S.localSlot.progress;
    const war = p.war;
    const { serviceOf } = await import('/src/player/service.js');
    for (const side of ['', 'sun', 'moon']) {
      p.war = { ...serviceOf(p), side };
      check(postJourney()?.id === lesson, 'missing class lead for ' + (side || 'neutral'));
      openFrontPanel('quests');
      const strip = document.querySelector('#frontPanel .callingPath');
      check(strip?.querySelectorAll('button:disabled').length === 2, 'both future chapters visible');
      check(strip.querySelector('button.current').dataset.book === lesson, 'level 13 class story');
      strip.querySelector('button.current').click();
      const sheet = document.querySelector('#frontPanel .parchment');
      check(sheet.textContent.includes('Gale Spindle') && sheet.textContent.includes('XP per skill'), 'class rewards visible');
      closeFrontPanel();
    }
    p.war = war;
    const later = Array.from(book.querySelectorAll('.worldLeads [data-book]')).find((b) => {
      const q = questById(b.dataset.book);
      return q.giver === 'tavi' && q.level === 60;
    });
    check(later, 'late contract remains available');
    browseQuest(later.dataset.book);
    book.innerHTML = taskBook();
    check(book.querySelector('.worldLeads[open] .selected')?.dataset.book === later.dataset.book, 'manual lead wins');
    return ids.length;
  });
  assert.equal(count, 6);
  assert.deepEqual(errors, []);
  console.log('All six classes passed quest and Warren keepsake previews, grants, equipment, catalogue and restore checks');
} finally {
  await browser.close();
}
