// Three animated silhouettes for the reef, beacon woods and haunted ship.
import { ctx as g } from './canvas.js';
import { oval as o, shape as p, line as l } from './horses.js';
import { glow } from './landscape.js';
const ink = '#1a1427',
  foam = '#93ffe5';
export function crabber(style, t, hit, act) {
  const gold = style === 'bull',
    c = hit ? '#fff' : gold ? '#ffc450' : '#f66446',
    b = gold ? '#b7592e' : '#9a3140';
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = s * (24 + j * 3),
        y = 10 - j * 9,
        f = Math.sin(t * 6 + j + s) * 3;
      l(ink, 7, [s * 12, 0], [x, y - 6], [x + 6 * s, y + 7 + f]);
      l(b, 4, [s * 12, 0], [x, y - 6], [x + 6 * s, y + 7 + f]);
    }
  g.translate(0, Math.sin(t * 4) * 1.8);
  o(0, -5, 24, 19, ink);
  o(0, -5, 21, 16, b);
  o(-2, -9, 18, 12, c);
  for (const s of [-1, 1]) {
    const x = s * 27,
      y = -20 + (act ? -8 : Math.sin(t * 5 + s) * 3);
    l(ink, 6, [s * 14, 0], [s * 26, -11], [x, y]);
    o(x, y, 12, 12, ink);
    o(x, y, 10, 10, c);
    p(ink, [x + s * 11, y], [x + s * 7, y - 19], [x, y - 7], [x - s * 5, y - 16], [x - s * 10, y]);
    p(c, [x + s * 8, y], [x + s * 6, y - 12], [x, y - 3], [x - s * 6, y - 10], [x - s * 7, y]);
    l(ink, 6, [s * 8, -11], [s * 10, -22]);
    o(s * 10, -23, 7, 7, ink);
    o(s * 10, -23, 5, 5, '#ffeaaf');
    o(s * 10 + 2, -23, 3, 4, ink);
  }
  p('#ffdfaa', [-8, -6], [0, -2], [9, -7], [6, 1], [-5, 2]);
}
export function lantern(style, t, hit, act) {
  const c = hit ? '#fff' : style === 'spore' ? foam : '#ddbaff';
  g.translate(0, Math.sin(t * 2) * 6 - 21);
  g.rotate(Math.cos(t * 3) * 0.16);
  glow(0, 0, act ? 79 : 53, c, 0.7);
  for (let i = -1; i <= 1; i++) {
    const x = i * 8;
    l(c, 3, [x, 11], [x + 7 * Math.sin(t * 2 + i), 23], [x + 11 * Math.cos(t * 3 + i), 33]);
  }
  o(0, -23, 9, 9, ink);
  o(0, -23, 5, 5, c);
  p(ink, [-21, -9], [0, -28], [21, -9], [13, 16], [0, 21], [-13, 16]);
  p('#6b4f66', [-16, -12], [0, -23], [16, -12]);
  p(c, [-14, -8], [14, -8], [9, 12], [-9, 12]);
  l('#fff', 3, [-6, 5], [0, -3], [3, 5]);
  for (const s of [-1, 1]) {
    o(s * 6, -3, 2, 4, ink, s * 0.4);
    const y = Math.sin(t * 6) * 7;
    p('#abc3edcc', [s * 18, 2], [s * 27, -8], [s * 40, y - 9], [s * 31, y + 3], [s * 34, y + 8], [s * 18, 9]);
  }
}
export function helmsman(style, t, hit, act, motion = {}) {
  const c = hit ? '#fff' : foam;
  const y = Math.sin(t * 2) * 5;
  glow(0, -21, 67, c, 0.6);
  const {wind=0, strike=0, lift=0} = motion;
  g.translate(0, y-wind*6+strike*8+lift*2);
  // Roan carries the last pieces of his ship. The rotten wheel spins faster through a wind-up.
  g.save();g.translate(-4,-31);g.rotate(t*.5+wind*1.2);
  for(let i=0;i<10;i++){
    g.rotate(Math.PI/5);
    l(ink,6,[0,-22],[0,-50]);
    l('#be7952',3,[0,-22],[0,-50]);
    o(0,-49,3,4,'#f6c178');
  }
  for(const [s,w] of [[ink,8],['#e8a864',4]]){g.beginPath();g.arc(0,0,38,0,Math.PI*2);g.strokeStyle=s;g.lineWidth=w;g.stroke()}
  g.restore();
  for(const side of [-1,1]){
   p(ink,[side*7,-36],[side*30,-50],[side*46,18],[side*20,4],[side*8,10]);
   p('#752e42',[side*8,-31],[side*28,-46],[side*40,11],[side*21,-3],[side*11,6]);
   l('#ffc46b',3,[side*24,-43],[side*37,4]);
  }
  g.save();g.translate(-26,-11-wind*18);g.rotate(-.71+wind*.85-strike*1.12);
  l(ink,8,[0,11],[0,-62]);l('#db9956',4,[0,11],[0,-62]);
  p(ink,[-18,-53],[0,-83],[18,-53],[4,-61],[0,-46],[-6,-62]);
  p(c,[-13,-58],[0,-78],[13,-58],[4,-65],[0,-54],[-3,-67]);glow(0,-61,30,c,.27+.54*wind);g.restore();
  for (let j = -2; j <= 2; j++) l('#77eee39f', 4, [j * 5, -4], [j * 6, 11], [j * 6 - 6 + Math.sin(t * 5 + j) * 5, 24]);
  p(ink, [-24, -39], [25, -39], [16, -13], [22, 10], [1, 1], [-22, 13], [-17, -14]);
  p('#296587', [-20, -35], [20, -35], [12, -16], [16, 5], [0, -1], [-16, 6], [-13, -13]);
  for (const s of [-1, 1]) {
    l('#ffd885', 3, [s * 14, -35], [s * 3, -23], [s * 5, -10], [s * 15, 2]);
    o(s * 17, -32, 9, 6, '#fbb35d');
    for (let i = 0; i < 3; i++) o(s * 8, i * 6 - 24, 1.6, 1.6, '#fff3a1');
  }
  o(0, -45, 16, 16, ink);
  o(1, -43, 12, 11, c);
  o(5, -44, 4, 4, ink);
  l(ink, 3, [-13, -48], [5, -42]);
  l(ink, 2, [-6, -38], [6, -38]);
  p(ink, [-22, -43], [-33, -66], [-13, -59], [0, -74], [14, -59], [34, -67], [22, -43]);
  l('#f9cc70', 3, [-26, -61], [-13, -55], [0, -67], [13, -55], [26, -62]);
  o(0, -54, 4, 4, c);
  const q = act ? -16 : Math.sin(t * 3) * 4;
  l(ink, 6, [18, -4], [36, -25 + q], [43, -45 + q]);
  l(c, 3, [19, -5], [36, -25 + q], [43, -45 + q]);
  o(25, -11, 5, 5, '#ffbf72');
}
