// Run against any two live Vite versions via "node tests/living-bench.mjs http://localhost:.../ ...".
import puppeteer, { startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, fullGround: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const urls = process.argv.slice(2);
  if (!urls.length) urls.push('http://localhost:5173/');
  for (const base of urls) {
    const context = await browser.createBrowserContext(),
      p = await context.newPage(),
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(base + '?manual=1&seed=12345');
    await p.waitForSelector('[data-class=ranger]', { timeout: 60000 });
    await p.click('[data-class=ranger]');
    await p.click('[data-race=sylvan]');
    await startCampaign(p);
    const result = await p.evaluate(async () => {
      const D = window.__riftboundDebug;
      const { canvas, setZoom } = await import('/src/render/canvas.js'),
        { player } = await import('/src/core/state.js'),
        { setSupport } = await import('/src/world/elevation.js'),
        { followPlayer } = await import('/src/core/camera.js');
      const enemies = D.peek().enemies,
        ctx = canvas.getContext('2d');
      player.godMode = true;
      const out = {};
      for (const [key, x, y] of [
        ['Emberwatch', 5996, 6814],
        ['Highcrown', 15980, 22050],
        ['Shadow coast', 37301, 1942],
        ['Sunbell', 3840, 13300],
        ['Battle', 6100, 7200],
      ]) {
        D.teleport(x, y);
        setZoom(1);
        followPlayer();
        if (key === 'Battle') {
          let i = 0;
          for (const e of enemies) {
            if (e.boss || e.quest || e.dungeonBoss || !(e.hp > 0) || e.y < 0 || e.y > 44000 || e.x > 65000) continue;
            const a = (i * Math.PI) / 10,
              r = i < 20 ? 164 : 245;
            e.homeX = e.x = x + r * Math.cos(a);
            e.homeY = e.y = y + r * Math.sin(a);
            e.hp = e.max = 9000;
            e.aggro = true;
            setSupport(e, '');
            if (++i === 40) break;
          }
          if (i !== 40) throw Error('not enough enemies');
          D.aim(x + 165, y);
          D.hold(true);
        }
        const times = [];
        for (let i = 0; i < 30; i++) {
          const t = performance.now();
          D.step(1 / 60);
          D.render();
          ctx.getImageData(640, 360, 1, 1);
          if (i >= 6) times.push(performance.now() - t);
        }
        times.sort((a, b) => a - b);
        out[key] = {
          median: +((times[11] + times[12]) / 2).toFixed(2),
          p90: +times[21].toFixed(2),
          near: enemies.filter((e) => Math.hypot(e.x - x, e.y - y) < 350).length,
        };
      }
      return out;
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(base, JSON.stringify(result));
    await context.close();
  }
} finally {
  await browser.close();
}
