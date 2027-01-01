// All five races enter Emberwatch. Load pre-consolidation heroes to exercise the original settlements, walls and exits.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  for (const [raceId, zone] of Object.entries({
    human: 'plains',
    sylvan: 'glade',
    dreadborn: 'ashfall',
    stonekin: 'cairn',
    tidekin: 'isle',
  })) {
    const errors = [];
    const page = await openGame(browser, { classId: 'warrior', raceId, errors });
    const result = await page.evaluate(async (zone) => {
      const D = window.__riftboundDebug;
      D.step(1 / 60, 6);
      const { player, slots } = D.peek();
      const { dawnWard, insideWard, beyondCamp } = await import('/src/world/dawnGate.js');
      const { campaignHome } = await import('/src/world/homelands.js');
      const { regionAt, regionWeights } = await import('/src/world/regions.js');
      const { road } = await import('/src/encounters/roadwatch.js');
      const { breach } = await import('/src/encounters/breach.js');
      const { trees } = await import('/src/world/map.js');
      const { waypoints } = await import('/src/world/waypoints.js');
      const { segmentHitsCircle } = await import('/src/core/math.js');
      const { spentTotal } = await import('/src/player/talents.js');
      const { campaignLead } = await import('/src/ui/tracker.js');
      const { heroData, readHero, restoreHero, restoreCheckpoint } = await import('/src/save/hero.js');
      const { personById } = await import('/src/quests/people.js');
      const { markOf } = await import('/src/quests/talk.js');
      if (markOf(personById('hale')) !== '!' || markOf(personById('nels'))) throw Error('Competing first quest markers');
      slots[0].progress.firstFlight.hidden = true;
      if (markOf(personById('nels')) !== '!') throw Error('Skipping the guide should restore side quests');
      slots[0].progress.firstFlight.hidden = false;
      const opening = JSON.stringify(heroData());
      const verifyStart = () => {
        if (campaignHome() !== 'ember' || !insideWard(dawnWard('ember'), player) || beyondCamp(slots[0]))
          throw Error('Wrong starting area for ' + player.raceId);
        if (campaignLead()?.id !== 'ember1' || slots[0].progress.waypoints.join() !== 'home')
          throw Error('Wrong opening quest or distant waystone');
      };
      verifyStart();
      const stone = waypoints.find((w) => w.id === 'home');
      if (Math.hypot(player.x - stone.x, player.y - stone.y) < 60) throw Error('Hero obscures the waystone');
      const fresh = readHero(opening);
      if (fresh.checkpoint !== 'home' || fresh.progress.firstFlight.camp !== 'ember') throw Error('Missing shared checkpoint');
      restoreHero(fresh);
      restoreCheckpoint(fresh.checkpoint);
      verifyStart();
      // Give each non-human a second, legacy record lacking a camp, with their previous waypoint and partial progress.
      if (zone !== 'plains') {
        const old = readHero(opening);
        delete old.progress.firstFlight.camp;
        old.progress.firstFlight.feathers = 1;
        old.progress.waypoints.push(zone);
        old.progress.visited = [zone];
        old.checkpoint = zone;
        const legacy = readHero(JSON.stringify(old));
        restoreHero(legacy);
        restoreCheckpoint(legacy.checkpoint);
        const lead = { glade: 'glade1', ashfall: 'ash1', cairn: 'cairn1', isle: 'isle1' }[zone];
        if (campaignHome() !== zone || campaignLead()?.id !== lead || slots[0].progress.firstFlight.feathers !== 1)
          throw Error('Lost the original route for ' + player.raceId);
      }
      const ward = dawnWard(campaignHome());
      if (!insideWard(ward, player) || beyondCamp(slots[0])) throw Error('Spawn unprotected');
      let count = 0;
      for (let x = ward.x - ward.width; x <= ward.x + ward.width; x += 50)
        for (let y = ward.y - ward.north; y <= ward.y + ward.south; y += 50) {
          if (!insideWard(ward, { x, y })) continue;
          if (regionAt(x, y).id !== zone || (zone === 'plains' && regionWeights(x, y)[1] > 0.01))
            throw Error('Mixed homeland at ' + [x, y]);
          count++;
        }
      for (const s of ward.sections) {
        if (trees.some((o) => segmentHitsCircle(s.x, s.y, s.x2, s.y2, o.x, o.y, s.r + o.r))) throw Error('Tree in wall');
      }
      window.advance = () => {
        D.step(1 / 60, 3);
        D.render();
        return spentTotal();
      };
      window.departure = () => {
        D.step(1 / 60, 4900);
        if (road.phase !== 'waiting' || breach.mode !== 'idle' || slots[0].progress.firstFlight.left)
          throw Error('Early event or exit');
        D.teleport(ward.gate.x, ward.gate.y - 139 * ward.dir);
        D.keys(ward.dir > 0 ? { s: true } : { w: true });
        D.step(1 / 60, 93);
        const left = slots[0].progress.firstFlight.left && beyondCamp(slots[0]);
        D.keys({});
        if (zone === 'plains') {
          // The first southbound quest click used to strand the hero on the north bank.
          D.teleport(3392, 14695);
          D.moveTo(3330, 17510);
          D.step(1 / 60, 200);
          if (player.y < 15000) throw Error('Stuck at the bridge to Sorrel ' + [player.x, player.y]);
        }
        return left;
      };
      D.render();
      return count;
    }, zone);
    assert.ok(result > 2000);
    await page.keyboard.press('t');
    await page.evaluate(() => advance());
    await page.click('[data-learn]:not([disabled])');
    assert.equal(await page.evaluate(() => advance()), 1);
    await page.click('#resetTalents');
    assert.equal(await page.evaluate(() => advance()), 0);
    await page.keyboard.press('t');
    assert.ok(await page.evaluate(() => departure()), 'Gate exit for ' + raceId);
    assert.deepEqual(errors, []);
    console.log(raceId, 'Emberwatch +', zone, result, 'samples, quiet start, reset and exit passed');
    await page.browserContext().close();
  }
} finally {
  await browser.close();
}
