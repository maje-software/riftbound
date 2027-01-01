// Class-specific release effects, authored in hero space. Only accepted casts carry this cue.
const { cos, sin, PI, min, max } = Math;
const sat = (t) => min(1, max(0, t));
const tau = PI * 2;
const signs = [-1, 1];
function outline(g, color, width) {
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}
function point(g, x, y, a, size, w, c, light) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  g.moveTo(-size * 0.6, 0);
  g.lineTo(0, -w);
  g.lineTo(size, 0);
  g.lineTo(size * 0.15, w);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  outline(g, '#19112a99', 0.9);
  g.beginPath();
  g.moveTo(-size * 0.43, 0);
  g.lineTo(0, -w * 0.84);
  g.lineTo(size * 0.78, -0.07);
  g.fillStyle = light;
  g.fill();
  g.restore();
}
function trace(g, x, y, u, v, x2, y2, c, w = 1.35) {
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(u, v, x2, y2);
  outline(g, c, w);
}
function grove(g, k, aim, release) {
  g.translate(0, -22);
  g.rotate(aim);
  const breeze = 1 - (1 - k) ** 2;
  for (const d of signs) {
    g.save();
    g.scale(1, d);
    g.translate(16 + breeze * (release ? 26 : 4), 0);
    trace(g, 18, 0, 23, 16 + 21 * breeze, -6, 23 + 14 * breeze, '#dffea4', 1.8);
    const count = release ? 2 : 5;
    for (let i = 0; i < count; i++) {
      const n = (i + 1) / count;
      const bend = (0.64 + k) * n;
      const x = 18 - 42 * n - 32 * k * n;
      const y = 6 + 25 * n + sin(bend * PI) * 7 + breeze * 17;
      point(g, x, y, 2.82 + k * 0.9 + n * 0.79, (release ? 5 : 12) * (1 - 0.38 * n), release ? 1.9 : 3.6, '#5aa352', '#e5ff95');
    }
    g.restore();
  }
}
function stars(g, k, s) {
  g.translate(0, -24);
  for (let i = 0; i < 6; i++) {
    const angle = (i * tau) / 6 + k * 1.6;
    const r = 28 + 18 * sin(k * PI) + 16 * k,
      x = cos(angle) * r,
      y = sin(angle) * r;
    const reach = 8 + sin(k * PI) * 5;
    trace(
      g,
      x,
      y,
      x + 14 * sin(angle),
      y - 14 * cos(angle),
      cos(angle - 0.68) * (r - 6),
      sin(angle - 0.68) * (r - 6),
      '#b1e6ffbd',
      1.6,
    );
    point(g, x, y, angle + k * 0.57, reach, 3.8, s === 1 ? '#4299dd' : '#8876fd', '#dcffff');
    point(g, x * 0.81, y * 0.81, angle, 3.8, 1.3, '#94d7f3', '#ffffff');
  }
}
function congregation(g, k) {
  // Little skulls climb with their own wake. The jaw separates from the cranium on the way up.
  for (let i = 0; i < 4; i++) {
    const v = sat((k - i * 0.066) * 1.27),
      a = i * tau * 0.25 + v * 1.4;
    g.save();
    g.globalAlpha *= sin(v * PI);
    const x = (34 + 8 * sin(v * PI)) * cos(a),
      y = sin(a) * 17 + 6 - 73 * v;
    g.translate(x, y);
    g.rotate(0.42 * sin(a * 3));
    const wake = 11 + 21 * (1 - v);
    g.beginPath();
    g.moveTo(-7, -1);
    g.quadraticCurveTo(-8, wake * 0.6, 14 * sin(a), wake);
    g.quadraticCurveTo(1, wake * 0.47, 7, -1);
    g.fillStyle = '#58e9bca5';
    g.fill();
    g.beginPath();
    g.ellipse(0, -3, 7, 7.8, 0, 0, tau);
    g.fillStyle = '#c6ffe1';
    g.fill();
    outline(g, '#164438', 1.3);
    g.fillStyle = '#0f403b';
    for (const d of signs) {
      g.beginPath();
      g.ellipse(d * 3, -1, 2, 2.5, 0.32 * d, 0, tau);
      g.fill();
    }
    g.fillStyle = '#c4ffdc';
    g.fillRect(-3.5, 4 + 2 * sin(v * PI), 7, 2.1);
    g.restore();
  }
}
function garnet(g, k, channel) {
  g.translate(0, -15);
  for (const d of signs) {
    const y = -25 * sin(k * PI),
      x = d * (31 + 16 * sin(k * PI));
    const drop = 25 * sin(PI * k) * d;
    const end = -25 - 39 * k;
    const curl = channel ? 9 * sin(k * 8 * PI) : 0;
    trace(g, 0, 23, x * 1.68, drop + curl, x, y, '#831329', 4.6);
    trace(g, 0, 22, x * 1.68, drop + curl, x, y, '#fd5263', 1.7);
    trace(g, x, y, x * 0.86, end, 0, end, '#ff274f', 2.5);
    for (let j = 0; j < 3; j++) {
      const a = j * 0.46 + k * 1.8;
      point(g, x + cos(a) * d * 8, y + sin(a) * 11 - j * 9, a * d + 1.35, 7, 3.8, '#bc083b', '#ffaca0');
    }
  }
}
function shade(g, k, aim) {
  g.translate(0, -13);
  g.rotate(aim);
  for (const d of signs) {
    g.save();
    g.scale(1, d);
    g.rotate(k * 0.63);
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 9 + 48 * k - 37;
      const r = 22 + j * 7;
      g.beginPath();
      g.moveTo(x + 16, r);
      g.quadraticCurveTo(x - 19, r + 7, x - 38, 3);
      g.quadraticCurveTo(x - 12, r + 2, x + 16, r);
      g.fillStyle = j === 1 ? '#603eaa' : '#a480ef';
      g.fill();
      point(g, x + 13, r, -0.08, 11, 3.4, '#7659bf', '#fbdeff');
    }
    g.restore();
  }
}
function standard(g, k) {
  for (const d of signs) {
    for (let n = 0; n < 4; n++) {
      const p = sat(k * 1.22 - n * 0.07),
        x = d * (22 + n * 6),
        y = 9 - 58 * p;
      point(g, x, y, -PI * 0.5, 6 + 11 * sin(p * PI), 3.4, '#f88c27', '#ffe190');
      trace(g, x, y, x + d * 3, y + 9, x - d * 3, y + 17, '#fb9c409d', 1);
    }
  }
}
export function wakeDuration(id, slot) {
  return slot === 7 ? 0.89 : slot === 0 ? 0.18 : id === 'hemomancer' && slot === 1 ? 0.87 : 0.54;
}
export function spellWake(g, hero, act, low) {
  if (!act || hero.fallT) return;
  if (act.skill) spellWake(g, hero, act.skill, low);
  const { slot, age } = act;
  const id = hero.classId,
    primary = slot === 0;
  if (primary && (id !== 'ranger' || low)) return;
  if (id === 'warrior' && slot === 4) return;
  const hold = wakeDuration(id, slot);
  const k = (age - (primary ? 0.115 : 0)) / hold;
  if (k < 0 || k >= 1) return;
  g.save();
  g.globalAlpha *= min(1, k * 9, (1 - k) * 2.7) * (primary ? 0.66 : low ? 0.65 : 0.95);
  g.lineCap = 'round';
  if (slot === 7) g.scale(1.24, 1.24);
  if (id === 'ranger') grove(g, k, slot === 1 || slot === 7 ? (cos(act.aim) < 0 ? -2.01 : -1.13) : act.aim, primary);
  else if (id === 'mage') stars(g, k, slot);
  else if (id === 'shadowstalker') shade(g, k, act.aim);
  else if (id === 'hemomancer') garnet(g, k, slot === 1);
  else if (id === 'necromancer') congregation(g, k);
  else if (id === 'warrior') standard(g, k);
  g.restore();
}
