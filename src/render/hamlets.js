// Hand-painted market cottages with stepped slate roofs, thatch, tavern signs and flower boxes.
// All coordinates are relative to a building’s front step, including the live lights.
function atelier(g) {
  const ink = '#21192c',
    honey = '#ffcd68';
  function block(x, y, w, h, c, edge = ink) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 1.35;
      g.strokeRect(x, y, w, h);
    }
  }
  function tile(c, pts, edge = ink, w = 1.7) {
    g.fillStyle = c;
    g.beginPath();
    for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
    g.closePath();
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = w;
      g.stroke();
    }
  }
  function line(c, w, ...pts) {
    g.beginPath();
    for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
  function oval(x, y, w, h, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    g.fill();
  }
  function light(x, y, r, c = '#ffab35') {
    const a = g.createRadialGradient(x, y, r * 0.1, x, y, r);
    a.addColorStop(0, c + 'ba');
    a.addColorStop(1, c + '00');
    g.fillStyle = a;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function window(x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    block(-8, -11, 16, 21, '#412533');
    block(-6, -9, 12, 16, '#ed7c2a');
    block(-5, -8, 10, 10, honey, null);
    block(-5, -8, 4, 7, '#fff1a8', null);
    block(-0.8, -10, 1.7, 18, '#6b3131', null);
    block(-7, -2, 14, 2, '#653032', null);
    block(-10, 8, 20, 3, '#956038');
    light(0, -3, 23, '#ffb034');
    g.restore();
  }
  function flowers(x, y, s = 1) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    tile('#85482a', [-15, -6, 15, -6, 12, 1, -13, 1]);
    line('#e29c58', 2, -14, -4, 14, -4);
    for (let i = -3; i <= 3; i++) {
      const v = -7 + Math.sin(i * 7) * 2;
      oval(i * 4, v, 5, 3.4, '#20483a');
      oval(i * 4 - 1, v - 2, 3.5, 2.8, '#74973c');
      oval(i * 4 - 1, v - 4, 2.1, 2.2, i % 2 ? '#ffc850' : '#f36b59');
    }
    g.restore();
  }
  return { block, tile, line, oval, light, window, flowers, ink, honey };
}

const slates = [
  ['#492935', '#842f30', '#bb4836', '#e87842', '#ffb948'],
  ['#2b273e', '#323d60', '#42658a', '#5d88a5', '#b5d4d7'],
  ['#4b2f30', '#8c4924', '#bd732b', '#e7a742', '#ffde78'],
  ['#2b202f', '#482955', '#704077', '#a7568a', '#eb9a91'],
  ['#242838', '#17444a', '#246764', '#549585', '#a7cca0'],
  ['#282337', '#423859', '#696088', '#888ab8', '#bac1e3'],
];
export function cottage(g, w, h, i, roof = 0) {
  g.save();
  g.scale(w / 128, h / 108);
  g.lineCap = g.lineJoin = 'round';
  const { block, tile, line, oval, light, window, flowers, ink, honey } = atelier(g);
  const variant = i % 4,
    [base, shade, main, lit, glint] = slates[roof % slates.length],
    b = '#5b3030';
  oval(6, -2, 77, 14, '#160e2669');
  oval(0, -4, 60, 10, '#170f28ac');
  block(-54, -51, 108, 51, '#774334');
  block(-51, -49, 86, 42, variant === 2 ? '#a56845' : '#d39860', b);
  block(-51, -38, 86, 22, variant === 2 ? '#ce8a51' : '#efc48a', null);
  for (const x of [-54, -28, 8, 33, 50]) {
    block(x, -50, 6, 45, b);
    block(x + 1, -40, 2, 32, '#a8653f', null);
  }
  for (let j = 0; j < 8; j++) {
    const x = -56 + j * 14;
    block(x, -9, 14, 10, j % 3 ? '#69555a' : '#867167');
    block(x + 2, -8, 10, 2, '#af927f', null);
  }
  block(-55, -15, 110, 5, '#864733');
  line('#ffd08a', 1.5, -54, -15, 54, -15);
  window(-39, -27, 0.89);
  window(22, -27, 0.9);
  flowers(-40, -10, 0.8);
  for (const x of [-25, 3]) {
    block(x, -40, 5, 40, b);
    line('#c58749', 1.5, x + 1, -33, x + 1, -7);
  }
  oval(-8, -23, 13, 13, ink);
  block(-21, -24, 26, 24, ink, null);
  oval(-8, -23, 10, 10, '#c06e2f');
  block(-18, -24, 20, 24, '#99532b', null);
  for (const x of [-15, -10, -5, -1]) line('#5c2d28', 1.2, x, -26, x, -2);
  for (const y of [-8, -23]) block(-19, y, 22, 3, '#402a30', null);
  oval(-2, -15, 2, 2, honey);
  tile('#987869', [-23, -3, 6, -3, 13, 5, -29, 5]);
  line('#e6c49d', 2, -24, 0, 6, 0);
  // Chimneys are paired with the moving smoke in city and emberwatch.
  const y0 = variant === 1 ? -112 : -105;
  block(24, y0, 15, 40, '#765058');
  block(25, y0 + 2, 8, 35, '#b87b58', null);
  for (let j = 0; j < 4; j++) line('#66383c', 1, 24, y0 + 6 + j * 6, 39, y0 + 6 + j * 6);
  block(21, y0 - 4, 21, 8, '#975044');
  line('#f0a56b', 2, 22, y0 - 3, 41, y0 - 3);
  tile(base, [-65, -36, -34, -97, 35, -97, 66, -37, 37, -32, -28, -36], ink, 3);
  for (let j = 5; j >= 0; j--) {
    const hz = -43 - 8 * j,
      sz = 60 - 4.6 * j,
      drop = variant === 2 ? 2 : 0;
    tile(
      j === 5 ? lit : j > 1 ? main : shade,
      [-sz, hz, -sz + 7, hz - 13, sz - 7, hz - 13, sz, hz, sz - 13, hz + drop + 3, 4, hz + 4, -sz + 11, hz + 3],
      base,
      1.35,
    );
    tile('#1d11274d', [sz * 0.52, hz - 12, sz - 7, hz - 13, sz, hz, sz * 0.6, hz + 3], null);
    for (let k = 0; k < 9; k++) {
      const x = -sz + (sz * 2 * k) / 9 + 2;
      line(k % 3 === 0 ? base : lit, 1.8, x, hz + 1, x * 0.89, hz - 8);
      if ((k + j) % 2) line(glint, 1.2, x + 2, hz - 1, x + sz * 0.15, hz - 1);
    }
    line(lit, 1.7, -sz + 1, hz - 1, -sz + 6, hz - 10, sz * 0.55, hz - 10);
  }
  for (const sign of [-1, 1]) {
    const edge = sign * 62;
    line(ink, 7, edge, -39, sign * 33, -93);
    line('#8f5033', 4, edge, -39, sign * 33, -93);
    line(honey, 1.7, edge - 1, -41, sign * 33 - 1, -94);
  }
  line(ink, 7, -38, -94, 37, -94);
  line(glint, 3, -38, -95, 37, -95);
  if (variant !== 1) {
    const x = variant === 2 ? 18 : -9,
      y = variant === 2 ? -57 : -60,
      q = variant === 2 ? 19 : 26;
    tile('#422432', [x - q, y + 12, x - q + 4, y - 3, x, y - q - 7, x + q - 3, y - 2, x + q, y + 12]);
    tile('#d89958', [x - q + 5, y + 8, x - q + 6, y - 1, x, y - q - 1, x + q - 6, y - 1, x + q - 4, y + 8]);
    line(ink, 9, x - q - 3, y + 2, x, y - q - 8, x + q + 3, y + 2);
    line(lit, 5, x - q - 3, y + 2, x, y - q - 8, x + q + 3, y + 2);
    line(glint, 1.5, x - q - 3, y, x, y - q - 10, x + q + 3, y);
    window(x, y - 3, variant === 2 ? 0.66 : 0.9);
    oval(x, y - q - 7, 3.6, 3.6, honey);
  } else {
    for (let j = 0; j < 4; j++)
      tile('#cada8744', [-49 + j * 21, -68, -41 + j * 21, -76, -32 + j * 21, -55, -38 + j * 21, -55], null);
    line(b, 4, -65, -42, 62, -42);
  }
  if (variant === 0 || variant === 3) {
    // Striped rain hood and baskets.
    for (let j = 0; j < 7; j++) {
      const x = -53 + j * 12,
        c = j % 2 ? lit : '#f9d58e';
      tile(c, [x, -44, x + 12, -44, x + 9, -34, x - 3, -34], base, 1);
      oval(x + 3, -34, 6, 3, c);
    }
    flowers(21, -4, 0.94);
  } else {
    line(ink, 3, -20, -39, 5, -39, 10, -33);
    line(honey, 1.6, -20, -40, 4, -40);
  }
  const x = 46;
  line(ink, 3, x, -38, x, -29);
  tile('#90432e', [40, -30, 52, -30, 50, -17, 42, -17]);
  block(43, -28, 6, 8, '#ffeb8c', null);
  light(x, -23, 20);
  if (variant === 2) flowers(47, 3);
  else {
    oval(45, -5, 9, 7, ink);
    block(36, -16, 17, 16, '#915132');
    oval(44, -16, 9, 3, ink);
    oval(44, -16, 7, 2, '#ba834d');
    line('#deb572', 2, 37, -11, 52, -11);
    line('#dbac6b', 2, 37, -4, 52, -4);
  }
  g.restore();
}

// Give each starting settlement its own trade and architecture. Use the actual hut width for anchor alignment.
export function hutTrade(g, hut, time) {
  const { kind, w, seed } = hut;
  g.save();
  g.scale(w / 106, w / 106);
  g.lineJoin = 'round';
  const { block, tile, line, oval, light, window, flowers, ink, honey } = atelier(g);
  const glow = { leaf: '#c5ff7a', stone: '#67dfff', tent: '#ff5827', lodge: '#ffba42', stilt: '#67f4ec' }[kind];
  if (kind === 'leaf') {
    for (const d of [-1, 1]) {
      line(ink, 4, 35 * d, -37, 29 * d, -7, 19 * d, 2);
      line('#c48c4b', 2, 35 * d, -37, 29 * d, -7, 19 * d, 2);
      for (let k = 0; k < 4; k++) oval(36 * d - k * 2 * d, -30 + k * 8, 5, 3, k % 2 ? '#80b641' : '#dd9044');
    }
    window(-22, -17, 0.64);
    flowers(31, 0, 0.86);
  } else if (kind === 'stone') {
    for (const d of [-1, 1]) {
      line(ink, 7, 50 * d, -32, 0, -92);
      line('#cd8648', 4, 50 * d, -32, 0, -92);
      line(honey, 1, 49 * d, -34, 0, -92);
    }
    tile(ink, [-12, -45, 0, -66, 12, -45, 0, -36]);
    tile(glow, [-6, -48, 0, -58, 6, -48, 0, -39]);
    window(-27, -16, 0.77);
  } else if (kind === 'tent') {
    for (const d of [-1, 1]) {
      line(ink, 6, d * 51, -4, 0, -79);
      line('#e87d36', 3, d * 51, -4, 0, -79);
    }
    tile('#f2c59b', [-15, -41, -5, -45, 0, -55, 5, -45, 15, -41, 5, -39, 0, -28, -5, -39]);
    oval(0, -41, 3, 3, '#ff6842');
  } else if (kind === 'stilt') {
    window(-26, -38, 0.55);
    for (let k = 0; k < 4; k++) line('#ab7043', 4, -12, -23 + k * 7, 12, -23 + k * 7);
  } else {
    window(-25, -23, 0.72);
    line(ink, 5, -51, -39, -30, -68, 30, -68, 51, -39);
    line('#ffcf64', 2, -51, -39, -30, -68, 30, -68, 51, -39);
  }
  const d = seed > 0.5 ? -1 : 1;
  line(ink, 3, 38 * d, -28, 51 * d, -27, 51 * d, -13);
  oval(51 * d, -14, 6, 8, ink);
  oval(51 * d, -14, 4, 6, glow);
  light(51 * d, -14, 19 + Math.sin(time * 2.5 + seed) * 3, glow);
  if (seed > 0.58) {
    for (let j = 0; j < 2; j++) {
      const x = d * (39 + j * 14);
      block(x - 7, -9, 14, 12, '#815032');
      line('#daa26a', 1.6, x - 6, -8, x + 5, 2, x + 5, -8, x - 5, 1);
    }
  }
  g.restore();
}
