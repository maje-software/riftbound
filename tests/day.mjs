// Clock upgrades, save/resume, host-only nights, cave isolation, roosts and lunar road events in real game code.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign, takePicture } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-race=human]');
  await p.click('[data-race=human]');
  await p.click('[data-class=warrior]');
  await startCampaign(p);
  await p.evaluate(async () => {
    window.sun = await import('/src/world/day.js');
    window.D = window.__riftboundDebug;
    const { openFrontPanel } = await import('/src/ui/frontierPanel.js');
    D.step(1 / 60, 3);
    openFrontPanel('settings');
    D.step(1 / 60, 1);
  });
  assert.equal(await p.$eval('[data-day]', (e) => e.value), '60');
  await p.select('[data-day]', '15');
  await p.select('[data-hour]', '22');
  await takePicture(p, 'day-settings');
  assert.deepEqual(await p.evaluate(() => [sun.hour(), sun.cycleLength(), sun.isNight()]), [22, 15, true]);
  await p.evaluate(async () => {
    const check = (ok, msg) => {
      if (!ok) throw new Error(msg);
    };
    D.step(1 / 60, 5);
    check(sun.hour() === 22, 'Paused time advanced');
    const { closeFrontPanel } = await import('/src/ui/frontierPanel.js');
    closeFrontPanel();
    D.step(1 / 60, 60);
    check(Math.abs(sun.hour() - (22 + 24 / 900)) < 0.001, 'Wrong cycle speed');
    const { saveCampaign } = await import('/src/save/campaign.js');
    check(saveCampaign(), 'Could not save clock');
    sun.tickDay(900);
    check(Math.abs(sun.hour() - (22 + 24 / 900)) < 0.001, 'Day did not wrap');
    sun.readDay([Infinity, -4]);
    check(sun.isNight() && sun.cycleLength() === 15, 'Malformed clock affected time');
  });
  await p.goto(base + '?manual&resume=1');
  await startCampaign(p, { resume: true });
  const result = await p.evaluate(async () => {
    const check = (ok, msg) => {
      if (!ok) throw new Error(msg);
    };
    const day = await import('/src/world/day.js');
    const { player, state } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { road, roadFight: f } = await import('/src/encounters/roadwatch.js');
    const { inStartingZone } = await import('/src/world/dawnGate.js');
    const { waypoints } = await import('/src/world/waypoints.js');
    const { updateMob } = await import('/src/enemies/mobs.js');
    const { weather, updateWeather } = await import('/src/render/weather.js');
    const { updateAudio, audio } = await import('/src/audio/audio.js');
    const { applyResolution } = await import('/src/render/canvas.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { MATRIARCH_DEN } = await import('/src/core/constants.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const D = window.__riftboundDebug;
    D.step(1 / 60, 3);
    check(Math.abs(day.hour() - (22 + 24 / 900)) < 0.01 && day.cycleLength() === 15, 'Clock not restored');
    for (const h of [0, 5.9, 7.2, 9, 12, 16.5, 18.5, 19.3, 21, 23.9]) {
      day.setHour(h);
      updateWeather(3);
      if (h === 5.9) check(weather.mist > 0.7, 'No morning mist');
      if (h === 12) check(weather.mist < 0.05, 'Noon fog');
      D.render();
    }
    if (audio) {
      audio.score.checkAt = 0;
      updateAudio();
      check(audio.score.dark === 1, 'Night audio did not follow the clock');
    }
    const start = { x: player.x, y: player.y };
    const mob = enemies.find(
      (e) => e.kind === 'prairieProwler' && e.homeX && !e.guardId && !e.patrol && !e.quest && !e.cacheGuard,
    );
    check(mob, 'No candidate for roost');
    D.teleport(mob.x + 190, mob.y);
    setSupport(player);
    updateMob(mob, 1 / 60);
    check(mob.roost && mob.ai.state === 'idle', 'Predator should be sleeping');
    D.teleport(mob.x + 42, mob.y);
    setSupport(player);
    updateMob(mob, 1 / 60);
    check(!mob.roost && mob.ai.state === 'combat', 'Predator did not wake up');
    D.teleport(MATRIARCH_DEN.x, MATRIARCH_DEN.y);
    D.render();
    applyResolution('low');
    D.render();
    applyResolution('auto');
    D.teleport(start.x, start.y);
    state.time = 17;
    f.update(1 / 60);
    check(inStartingZone(player.x, player.y) && road.phase === 'waiting' && !road.turn, 'Night event inside a starter ward');
    const outside = waypoints.find((w) => w.id === 'forest');
    D.teleport(outside.x, outside.y);
    state.time = road.next + 1;
    f.update(1 / 60);
    check(road.phase === 'offer' && road.vendor === 'nightcart' && road.moon, 'Night cart missing');
    check(!inStartingZone(road.cartX, road.cartY, 600), 'Night cart too close to a starter ward');
    f.reset();
    state.time = road.next + 1;
    f.update(1 / 60);
    const boss = enemies.find((e) => e.type === 'nightglass' && e.roadwatch);
    check(road.mode === 'hunt' && boss?.rare, 'Night hunt missing');
    check(!inStartingZone(boss.x, boss.y, 600), 'Night hunt too close to a starter ward');
    D.teleport(boss.x + 166, boss.y + 66);
    followPlayer();
    D.render();
    day.setHour(9);
    f.update(1 / 60);
    check(enemies.includes(boss) && road.moon, 'Dawn cancelled an active hunt');
    day.setHour(23);
    D.render();
    return [day.dial(), day.cycleLength(), boss.type, road.vendor];
  });
  await takePicture(p, 'day-hunt');
  assert.deepEqual(errors, []);
  console.log('Living World passed', result);
} finally {
  await browser.close();
}
