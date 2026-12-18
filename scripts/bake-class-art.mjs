// Paints the portraits and ability icons of the Lightwarden and Ranger into public/art (heroes.webp, powers.webp).
// Run once after changing their looks, with `npm run dev` running: node scripts/bake-class-art.mjs
// The first four classes' painted art is kept as it is; the sheets only grow (heroes 2×2 → 3×2, powers 4 → 6 rows).
import { readFileSync, writeFileSync } from 'node:fs';
import puppeteer from '../tests/browser.mjs';

const b64 = (f) => 'data:image/webp;base64,' + readFileSync('public/art/' + f).toString('base64');
const browser = await puppeteer.launch({ headless: 'new' });
const page = await browser.newPage();
await page.goto('http://localhost:5173/?manual', { waitUntil: 'load' });
const out = await page.evaluate(
  async (heroesSrc, powersSrc) => {
    const { paintHero } = await import('/src/render/hero.js');
    const load = (src) => new Promise((ok) => Object.assign(new Image(), { src, onload: (e) => ok(e.target) }));
    const [heroes, powers] = await Promise.all([load(heroesSrc), load(powersSrc)]);
    const rnd = (() => {
      let s = 7;
      return () => ((s = (s * 16807) % 2147483647) / 2147483647);
    })();
    // ---------- helpers ----------
    function glow(g, x, y, r, c, a = 1) {
      const f = g.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, c);
      f.addColorStop(1, c.slice(0, 7) + '00');
      g.globalAlpha = a;
      g.fillStyle = f;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
      g.globalAlpha = 1;
    }
    function vignette(g, w, h, c = '#000000', a = 0.75) {
      const f = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75);
      f.addColorStop(0, c + '00');
      f.addColorStop(1, c);
      g.globalAlpha = a;
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
    }
    function rays(g, x, y, n, len, c, spread = Math.PI * 2, from = 0, width = 0.08) {
      for (let i = 0; i < n; i++) {
        const a = from + (i / n) * spread + (rnd() - 0.5) * 0.1,
          l = len * (0.6 + rnd() * 0.4);
        const f = g.createLinearGradient(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
        f.addColorStop(0, c);
        f.addColorStop(1, c.slice(0, 7) + '00');
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a - width) * l, y + Math.sin(a - width) * l);
        g.lineTo(x + Math.cos(a + width) * l, y + Math.sin(a + width) * l);
        g.fill();
      }
    }
    function sparks(g, w, h, n, c, size = 3) {
      for (let i = 0; i < n; i++) {
        g.globalAlpha = 0.3 + rnd() * 0.7;
        g.fillStyle = c;
        const s = size * (0.4 + rnd());
        g.beginPath();
        g.arc(rnd() * w, rnd() * h, s, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    function poly(g, pts, fill, stroke, lw = 3) {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = lw;
        g.lineJoin = 'round';
        g.stroke();
      }
    }
    function lin(g, x0, y0, x1, y1, ...cs) {
      const f = g.createLinearGradient(x0, y0, x1, y1);
      cs.forEach((c, i) => f.addColorStop(i / (cs.length - 1), c));
      return f;
    }
    const ink = '#140d0a';
    // A hammer (Hammer of Light, Judgement) at an angle.
    function hammer(g, x, y, a, s, head = '#f6e7b5') {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.scale(s, s);
      poly(g, [[-5, 10], [5, 10], [5, 120], [-5, 120]], lin(g, -5, 0, 5, 0, '#6b4524', '#b58350', '#5a3a1e'), ink, 3);
      poly(g, [[-46, -24], [46, -24], [52, 14], [-52, 14]], lin(g, 0, -24, 0, 14, '#fffbe6', head, '#b48a3a'), ink, 4);
      poly(g, [[-40, -6], [40, -6], [40, 2], [-40, 2]], '#e0a63a', null);
      poly(g, [[-8, -16], [0, -28], [8, -16], [0, 6]], '#fff', '#d38a20', 2);
      g.restore();
    }
    function arrow(g, x0, y0, x1, y1, fletch = '#b0402c', w = 5) {
      const a = Math.atan2(y1 - y0, x1 - x0),
        l = Math.hypot(x1 - x0, y1 - y0);
      g.save();
      g.translate(x0, y0);
      g.rotate(a);
      poly(g, [[0, -w / 2], [l - 18, -w / 2], [l - 18, w / 2], [0, w / 2]], '#9a6a3a', ink, 2);
      poly(g, [[l - 22, -10], [l + 4, 0], [l - 22, 10], [l - 16, 0]], lin(g, l - 22, -10, l, 10, '#ffffff', '#b8c7d8', '#56657a'), ink, 2);
      for (const s of [-1, 1]) poly(g, [[2, 0], [22, s * 2], [14, s * 14], [-6, s * 12]], fletch, ink, 2);
      g.restore();
    }
    function wolfHead(g, x, y, s, eye = '#ffe36a') {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      poly(g, [[-60, -10], [-42, -78], [-16, -36], [16, -36], [42, -78], [60, -10], [40, 40], [0, 70], [-40, 40]],
        lin(g, 0, -80, 0, 70, '#d9ccb0', '#8a7a64', '#3a3128'), ink, 4);
      poly(g, [[-36, -58], [-20, -38], [-34, -28]], '#5a2f2a', null);
      poly(g, [[36, -58], [20, -38], [34, -28]], '#5a2f2a', null);
      poly(g, [[-22, 14], [0, 8], [22, 14], [12, 52], [0, 62], [-12, 52]], lin(g, 0, 8, 0, 62, '#efe6d0', '#b8aa8c'), ink, 3);
      poly(g, [[-8, 44], [8, 44], [0, 54]], '#1b1410', null);
      for (const sx of [-1, 1]) {
        poly(g, [[sx * 34, -8], [sx * 16, -12], [sx * 18, 0], [sx * 32, 2]], ink, null);
        poly(g, [[sx * 30, -6], [sx * 19, -9], [sx * 20, -2], [sx * 29, -1]], eye, null);
      }
      g.restore();
    }
    // ---------- icons (160×160 each, like the painted sheet) ----------
    const I = 160;
    const lightIcons = [
      (g) => { // Hammer of Light
        g.fillStyle = lin(g, 0, 0, 0, I, '#6b3b10', '#c07a1c', '#2a1406'); g.fillRect(0, 0, I, I);
        rays(g, 80, 80, 24, 120, '#fff1b0cc');
        glow(g, 92, 62, 70, '#fff6d0');
        hammer(g, 60, 104, -0.75, 0.82);
        sparks(g, I, I, 26, '#fff4c0', 2.4);
      },
      (g) => { // Judgement
        g.fillStyle = lin(g, 0, 0, 0, I, '#20345e', '#5a74b8', '#0f1730'); g.fillRect(0, 0, I, I);
        glow(g, 80, 80, 80, '#fff3c0');
        rays(g, 80, 80, 16, 110, '#ffe7a0dd', Math.PI * 2, 0, 0.05);
        const star = [];
        for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; star.push([80 + Math.cos(a) * (i % 2 ? 14 : 48), 80 + Math.sin(a) * (i % 2 ? 14 : 48)]); }
        poly(g, star, lin(g, 40, 40, 120, 120, '#ffffff', '#ffe58a', '#d89a2a'), '#5a3a10', 3);
        glow(g, 80, 80, 26, '#ffffff');
      },
      (g) => { // Consecration
        g.fillStyle = lin(g, 0, 0, 0, I, '#2b1d0a', '#5a3a12', '#170e04'); g.fillRect(0, 0, I, I);
        g.save(); g.translate(80, 108); g.scale(1, 0.42);
        glow(g, 0, 0, 90, '#ffd65a');
        g.strokeStyle = '#fff2b0'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke();
        for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; poly(g, [[Math.cos(a) * 56 - 6, Math.sin(a) * 56], [Math.cos(a) * 56, Math.sin(a) * 56 - 9], [Math.cos(a) * 56 + 6, Math.sin(a) * 56], [Math.cos(a) * 56, Math.sin(a) * 56 + 9]], '#fff', null); }
        g.restore();
        for (let i = 0; i < 9; i++) { const x = 26 + i * 13.5, h = 40 + rnd() * 60; g.fillStyle = lin(g, 0, 108 - h, 0, 108, '#fff7d000', '#fff7d0cc'); g.fillRect(x - 3, 108 - h, 6, h); }
        sparks(g, I, 110, 30, '#fff0a0', 2);
      },
      (g) => { // Holy Light
        g.fillStyle = lin(g, 0, 0, 0, I, '#fff3c8', '#e8b85a', '#5a3a12'); g.fillRect(0, 0, I, I);
        g.fillStyle = lin(g, 0, 0, 0, I, '#ffffff', '#ffffff00'); g.fillRect(48, 0, 64, I);
        glow(g, 80, 70, 75, '#ffffff');
        // a raised open hand of light
        poly(g, [[56, 150], [52, 92], [46, 62], [54, 58], [62, 84], [62, 46], [72, 44], [74, 80], [78, 40], [88, 40], [88, 80], [94, 48], [104, 50], [100, 88], [110, 70], [118, 74], [106, 112], [100, 150]],
          lin(g, 0, 40, 0, 150, '#fffdf0', '#ffe3a0', '#c99a4a'), '#7a5420', 3);
        sparks(g, I, I, 30, '#ffffff', 2.5);
      },
      (g) => { // Radiant Step
        g.fillStyle = lin(g, 0, 0, I, I, '#3b2a10', '#a8762a', '#1a1206'); g.fillRect(0, 0, I, I);
        for (let i = 0; i < 4; i++) { g.globalAlpha = 0.18 + i * 0.12; poly(g, [[20 + i * 22, 120], [44 + i * 22, 40], [62 + i * 22, 40], [44 + i * 22, 120]], '#ffe9a0', null); }
        g.globalAlpha = 1;
        g.save(); g.translate(112, 80);
        poly(g, [[-30, -40], [0, -52], [30, -40], [26, 18], [0, 50], [-26, 18]], lin(g, 0, -52, 0, 50, '#fffbe6', '#f0c860', '#9a6a20'), '#4a2e08', 4);
        poly(g, [[-6, -32], [6, -32], [6, -8], [22, -8], [22, 4], [6, 4], [6, 32], [-6, 32], [-6, 4], [-22, 4], [-22, -8], [-6, -8]], '#fff6d0', '#b07a20', 2);
        g.restore();
        sparks(g, I, I, 20, '#fff4c0', 2);
      },
    ];
    const rangerIcons = [
      (g) => { // Aimed Shot
        g.fillStyle = lin(g, 0, 0, I, I, '#1d3a20', '#4f8a3a', '#0d1a0e'); g.fillRect(0, 0, I, I);
        g.strokeStyle = '#ffffff55'; g.lineWidth = 2;
        for (const r of [52, 34, 16]) { g.beginPath(); g.arc(96, 64, r, 0, 7); g.stroke(); }
        for (let i = 0; i < 6; i++) { g.fillStyle = '#e8ffd055'; g.fillRect(10 + i * 8, 126 - i * 10, 30, 2); }
        arrow(g, 22, 140, 104, 58);
        glow(g, 104, 58, 30, '#fffbd0');
      },
      (g) => { // Rain of Arrows
        g.fillStyle = lin(g, 0, 0, 0, I, '#334a5a', '#5f7a62', '#1a2418'); g.fillRect(0, 0, I, I);
        for (let i = 0; i < 9; i++) { const x = 14 + (i % 5) * 32 + (i > 4 ? 16 : 0), y = i > 4 ? 30 : 76; arrow(g, x - 14, y - 70, x, y + 28, '#c8d8a0', 4); }
        g.fillStyle = '#2a3a20'; g.fillRect(0, 132, I, 28);
        for (let i = 0; i < 6; i++) arrow(g, 18 + i * 26, 116, 24 + i * 26, 144, '#b0402c', 3);
      },
      (g) => { // Call Wolf
        g.fillStyle = lin(g, 0, 0, 0, I, '#141e30', '#2d4a5e', '#0a0f18'); g.fillRect(0, 0, I, I);
        glow(g, 112, 34, 40, '#eef4ff'); g.fillStyle = '#f4f8ff'; g.beginPath(); g.arc(112, 34, 18, 0, 7); g.fill();
        wolfHead(g, 76, 92, 0.95);
        sparks(g, I, 60, 18, '#ffffff', 1.2);
      },
      (g) => { // Survival Instinct
        g.fillStyle = lin(g, 0, 0, 0, I, '#18361e', '#3f7a3a', '#0c1a0e'); g.fillRect(0, 0, I, I);
        glow(g, 80, 80, 70, '#b8ff9a');
        // a leaf over a heart of green light
        poly(g, [[80, 22], [124, 60], [118, 108], [80, 140], [42, 108], [36, 60]], lin(g, 0, 22, 0, 140, '#e8ffc8', '#7fd04a', '#2f6a20'), '#163a10', 4);
        g.strokeStyle = '#1f4a14'; g.lineWidth = 4; g.beginPath(); g.moveTo(80, 30); g.lineTo(80, 134); g.stroke();
        for (let i = 0; i < 4; i++) { g.lineWidth = 2.5; g.beginPath(); g.moveTo(80, 50 + i * 20); g.lineTo(80 - 28, 36 + i * 20); g.moveTo(80, 50 + i * 20); g.lineTo(80 + 28, 36 + i * 20); g.stroke(); }
        sparks(g, I, I, 26, '#eaffc0', 2.2);
      },
      (g) => { // Tumble Shot
        g.fillStyle = lin(g, 0, 0, I, 0, '#1a2a14', '#4a6a2a', '#1a2a14'); g.fillRect(0, 0, I, I);
        g.strokeStyle = '#d8f0b088'; g.lineWidth = 6; g.beginPath(); g.arc(56, 96, 34, 0.6, 5.4); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.arc(56, 96, 22, 1.2, 5.6); g.stroke();
        for (const a of [-0.45, -0.22, 0, 0.22, 0.45]) arrow(g, 70, 84, 70 + Math.cos(a - 0.35) * 86, 84 + Math.sin(a - 0.35) * 86, '#b0402c', 4);
      },
    ];
    function iconSheet() {
      const c = Object.assign(document.createElement('canvas'), { width: 800, height: 960 }),
        g = c.getContext('2d');
      g.drawImage(powers, 0, 0);
      [lightIcons, rangerIcons].forEach((row, r) =>
        row.forEach((paint, i) => {
          const t = Object.assign(document.createElement('canvas'), { width: I, height: I }),
            tg = t.getContext('2d');
          paint(tg);
          vignette(tg, I, I, '#000000', 0.6);
          g.drawImage(t, i * I, 640 + r * I);
        }),
      );
      return c.toDataURL('image/webp', 0.9);
    }
    // ---------- portraits (400×400): the game's own hero model, large, in a painted setting ----------
    function portrait(id, raceId, paintBack) {
      const c = Object.assign(document.createElement('canvas'), { width: 400, height: 400 }),
        g = c.getContext('2d');
      paintBack(g);
      g.save();
      g.translate(200, 400);
      g.scale(1, 0.22);
      glow(g, 0, 0, 150, '#00000099');
      g.restore();
      g.save();
      g.translate(200, 318);
      g.scale(4.4, 4.4);
      paintHero(g, { classId: id, raceId, face: 0.45, look: { mainhand: { id: 'gear_origin_' + id, name: id, weapon: id === 'ranger' ? 'bow' : 'hammer' } } }, 1.2, -1.2);
      g.restore();
      vignette(g, 400, 400, '#000000', 0.65);
      return c;
    }
    const lightBack = (g) => {
      g.fillStyle = lin(g, 0, 0, 0, 400, '#fff4cc', '#e0a850', '#5a3410'); g.fillRect(0, 0, 400, 400);
      rays(g, 200, 120, 40, 420, '#ffffffaa');
      glow(g, 200, 110, 190, '#ffffff');
      sparks(g, 400, 400, 70, '#fff8d8', 3);
    };
    const rangerBack = (g) => {
      g.fillStyle = lin(g, 0, 0, 0, 400, '#a8c8a0', '#3f6a3a', '#10200e'); g.fillRect(0, 0, 400, 400);
      glow(g, 300, 90, 150, '#fff6d0');
      for (let i = 0; i < 14; i++) {
        const x = rnd() * 400, w = 14 + rnd() * 24, d = 0.4 + rnd() * 0.5;
        g.globalAlpha = d; g.fillStyle = '#1a2c16'; g.fillRect(x, 0, w, 400);
        poly(g, [[x - 60, 120 + rnd() * 120], [x + w / 2, rnd() * 60], [x + w + 60, 120 + rnd() * 120]], '#20381a', null);
      }
      g.globalAlpha = 1;
      sparks(g, 400, 400, 40, '#fff6c0', 2);
    };
    function heroSheet() {
      const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 800 }),
        g = c.getContext('2d');
      // old 2×2: warrior, necromancer / mage, shadowstalker → new 3×2: warrior, necromancer, lightwarden / mage, shadowstalker, ranger
      g.drawImage(heroes, 0, 0, 800, 400, 0, 0, 800, 400);
      g.drawImage(heroes, 0, 400, 800, 400, 0, 400, 800, 400);
      g.drawImage(portrait('lightwarden', 'human', lightBack), 800, 0);
      g.drawImage(portrait('ranger', 'sylvan', rangerBack), 800, 400);
      return c.toDataURL('image/webp', 0.9);
    }
    return { powers: iconSheet(), heroes: heroSheet() };
  },
  b64('heroes.webp'),
  b64('powers.webp'),
);
for (const [name, url] of Object.entries(out)) writeFileSync('public/art/' + name + '.webp', Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
console.log('Wrote public/art/heroes.webp and public/art/powers.webp');
