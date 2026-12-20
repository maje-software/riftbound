// A high-resolution contact sheet from the campaign's own model turntable. Pass an output path to save a copy.
import puppeteer from '../tests/browser.mjs';
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
const v = await createServer({ server: { port: 0, host: '127.0.0.1', watch: null, hmr: false } });
await v.listen();
let b;
try {
  b = await puppeteer.launch({ headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage();
  await p.goto(v.resolvedUrls.local[0] + '?manual&seed=12345');
  await p.waitForSelector('#acceptOrigin');
  const data = await p.evaluate(async () => {
    const { specimens, stagePose } = await import('/src/ui/specimens.js');
    const { sculpt } = await import('/src/render/sovereignMesh.js');
    await Promise.all([document.fonts.load('700 28px Cinzel'), document.fonts.load('700 27px Barlow')]);
    const c = document.createElement('canvas');
    const count = 6,
      cw = 420,
      ch = 374,
      x0 = 78,
      y0 = 306;
    c.width = cw * count + x0 * 2;
    c.height = y0 + Math.ceil(specimens.length / count) * ch + 110;
    const g = c.getContext('2d'),
      w = c.width,
      h = c.height;
    const bg = g.createLinearGradient(0, 0, 250, h);
    bg.addColorStop(0, '#0c1523');
    bg.addColorStop(0.4, '#16202d');
    bg.addColorStop(1, '#09121c');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const label = (s, x, y, f, ink, maxw = 2 * cw) => {
      g.fillStyle = ink;
      g.font = '700 ' + f;
      g.textAlign = 'center';
      g.fillText(s, x, y, maxw);
    };
    const rule = (x, y, len, ink) => {
      g.fillStyle = ink;
      g.fillRect(x, y, len, 2);
    };
    const gem = (x, y, size, ink) => {
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      g.fillStyle = ink;
      g.fillRect(-size / 2, -size / 2, size, size);
      g.restore();
    };
    for (const [inset, col] of [
      [26, '#b58f52'],
      [36, '#695233'],
    ]) {
      g.lineWidth = 2;
      g.strokeStyle = col;
      g.strokeRect(inset, inset, w - 2 * inset, h - 2 * inset);
    }
    g.letterSpacing = '9px';
    label('RIFTBOUND    /    ASCENDANT', w / 2, 114, '30px Barlow', '#d6b982');
    g.letterSpacing = '2px';
    label('The Bestiary', w / 2, 214, '90px Cinzel', '#fff0ce', w);
    g.letterSpacing = '0px';
    rule(x0, 262, w / 2 - x0 - 30, '#946d3e');
    rule(w / 2 + 30, 262, w / 2 - x0 - 30, '#946d3e');
    gem(w / 2, 262, 17, '#f7d599');
    for (let i = 0; i < specimens.length; i++) {
      const item = specimens[i],
        ox = x0 + (i % count) * cw,
        oy = y0 + Math.floor(i / count) * ch;
      g.save();
      g.translate(ox + cw / 2, oy);
      const aura = g.createRadialGradient(0, 148, 20, 0, 148, 182);
      aura.addColorStop(0, item.colour + '30');
      aura.addColorStop(1, item.colour + '00');
      g.fillStyle = aura;
      g.fillRect(-cw / 2, -15, cw, ch);
      const pose = stagePose(item, 1.54, 'cast', item.id === 'rimeMother' ? 0 : -0.24);
      pose.detail = 5;
      sculpt(pose, (canvas, x, y, width, height) => {
        const k = Math.min(378 / width, 249 / height);
        g.save();
        g.translate(0, 248);
        g.scale(1, 0.14);
        const fall = g.createRadialGradient(0, 0, 0, 0, 0, 163);
        fall.addColorStop(0, '#02060bca');
        fall.addColorStop(1, '#02060b00');
        g.fillStyle = fall;
        g.fillRect(-163, -163, 326, 326);
        g.restore();
        g.imageSmoothingQuality = 'high';
        g.drawImage(canvas, x, y, width, height, (-width * k) / 2, 131 - height * k * 0.5, width * k, height * k);
      });
      label(item.name, 0, 305, '28px Cinzel', '#ffedcc', cw - 20);
      g.letterSpacing = '1.6px';
      label(item.zone.toUpperCase(), 0, 340, '22px Barlow', item.colour, cw - 20);
      g.restore();
    }
    const lx = x0 + 5.5 * cw,
      ly = y0 + 7 * ch + 171;
    gem(lx, ly - 43, 30, '#d4ac72');
    gem(lx, ly - 43, 22, '#0a1521');
    label('H   /   Guide', lx, ly + 31, '30px Cinzel', '#f7d794');
    label('OPEN THE BESTIARY', lx, ly + 72, '23px Barlow', '#adbac9');
    rule(x0, h - 84, w - 2 * x0, '#8f6e45');
    return c.toDataURL('image/jpeg', 0.968).split(',')[1];
  });
  writeFileSync(process.argv[2] || 'Riftbound-Bestiary.jpg', Buffer.from(data, 'base64'));
} finally {
  await b?.close();
  await v.close();
}
