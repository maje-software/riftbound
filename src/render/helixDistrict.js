// Crowded railyards, flooded arboretums and inclined terraces share one walkable floor plan.
import { cam, W, H, ctx as g } from './canvas.js';
import { state } from '../core/state.js';
import { hash2 as n } from '../core/math.js';
import { still } from './battlePaint.js';
import { box, stroke, grass } from './travertine.js';
import { light, linear } from './gradients.js';
import {
  ink,
  metal,
  edge,
  white,
  gilt,
  gold,
  ice,
  fire,
  jade,
  violet,
  tau,
  at,
  pair,
  p,
  fill,
  line,
  ray,
  dot,
  diamond,
  star,
  joint,
  dial,
} from './helixForge.js';
import { crucible, undercity } from './helixCrucible.js';

const { sin, cos, PI } = Math;
const trim = ['#f2ad51', '#67efbc', '#a8dfff'];
const floorColors = [
  ['#333246', '#565067', '#403951'],
  ['#173843', '#355459', '#23464c'],
  ['#303956', '#55647f', '#434d69'],
];
function tile(i, j) {
  const [seam, lit, face] = floorColors[i];
  const plant = i === 1;
  const unit = plant ? 120 : 160;
  for (let x = -240; x < 240; x += unit)
    for (let y = -240; y < 240; y += 120) {
      const a = n(x + j, y);
      at(x, y, 0, unit / 160, 1, () => {
        box(g, 0, 0, 160, 120, seam);
        fill(lit, 'M2 10L11 1H149L158 10V108L148 118H11L2 109Z');
        fill(face, 'M2 11L11 5H149L157 11V108L148 118H11L2 109Z');
        fill('#0505172d', 'M2 88L76 110H149L157 90V108L148 118H11L2 109Z');
        if (plant && a > 0.51) {
          line('#7899814d', 2, 'M13 1L79 67 145 1M4 94L72 118M156 94L88 118');
          diamond(80, 66, 23, 23, '#213944', '#477666', 2);
          diamond(80, 66, 11, 14, '#3c8773');
        } else if (!plant) {
          for (const dx of [11, 149]) for (const dy of [11, 108]) dot(dx, dy, 3, 3, lit, seam, 2);
          if (a < 0.11) line('#181e3166', 3, 'M32 80L67 36M44 80L79 36M56 80L91 36M68 80L103 36M80 80L115 36');
          if (a > 0.78) line(seam, 3, 'M22 1L33 17 108 17 118 1');
        }
        box(g, 0, 0, 160, 120, a < 0.38 ? '#1b132718' : '#a0e0ff04');
      });
    }
  for (let k = 0; k < 67; k++) {
    const x = n(k, j + 2) * 440 - 220,
      y = n(k, j + 77) * 440 - 220;
    if (!plant) ray(x, y, x + n(k, 1) * 18, y - 6, '#e8dbff0b', n(j, k) * 4);
    else if (k < 8) {
      dot(x, y, 19, 8, '#061f31aa');
      for (let a = -2; a <= 2; a++) grass(g, x + a * 5, y + 4 * n(a, k), 6 + n(k, j) * 8, a + k);
    }
  }
  if (j === 0 && !plant) {
    at(0, 0, 0.24, 1, 1, () => {
      line('#14152755', 3, 'M-67 -35L-54 -26 -61 -10 -21 2 -15 19 57 42M-22 3L-7 -14 8 -21');
      line('#f4edff1a', 2, 'M-56 -24L-65 -9 -23 5 -15 23');
    });
  }
}
// Low-contrast markings are painted into the deck. The clear lanes between props remain traversable.
function roadPaint(i, show) {
  for (let x = -1920; x < 2080; x += 640)
    for (let y = -1600; y < 1980; y += 640) {
      const u = x + n(x, y) * 240 - 120,
        v = y + n(y, x) * 240 - 120;
      if (!show(u, v, 360, 270)) continue;
      const j = n(x + 1, y + 2);
      if (i === 0) {
        at(u, v, j > 0.6 ? PI / 2 : 0, 1, 1, () => {
          g.globalAlpha *= 0.26;
          line('#ffcd74', 6, 'M-167 -79H-106M-167 -79V-43M167 -79H106M167 -79V-43M-167 79H-106M-167 79V43M167 79H106M167 79V43');
          for (let k = 0; k < 3; k++) at(81 - k * 32, 0, 0, 1, 1, () => fill('#f9c375', 'M0 -32L29 0 0 32 -16 32 13 0 -16 -32Z'));
          g.fillStyle = '#ffe9bc';
          g.font = '900 50px sans-serif';
          g.textAlign = 'center';
          g.fillText('0' + (1 + Math.floor(j * 7)), -69, 17);
        });
      } else if (i === 1) {
        at(u, v, j * 3, 1, 1, () => {
          light(g, 0, 0, 248, '#62ffca1f');
          g.globalAlpha *= 0.21;
          for (let k = 0; k < 8; k++) {
            g.rotate(PI / 4);
            p('#37766c', 'M0 -28Q-47 -82 0 -152Q47 -82 0 -28Z', '#99ffaf', 3);
            line('#93ffbb', 2, 'M0 -50L0 -127');
          }
          diamond(0, 0, 25, 31, jade);
        });
      } else {
        at(u, v, j * 5, 1, 1, () => {
          g.globalAlpha *= 0.09;
          diamond(0, 0, 112, 112, '#516389', white, 4);
          pair(() => {
            line(white, 6, 'M0 -87L86 0 0 89M0 -56L48 0 0 57');
            line(white, 3, 'M-18 0L20 0');
          });
        });
      }
    }
}
function reservoir(id) {
  dot(0, 20, 99, 45, '#122c39');
  dot(0, 15, 92, 36, '#305e67', ink, 4);
  dot(0, 7, 87, 33, '#183749', jade, 3);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    at(78 * cos(a), 6 + 26 * sin(a), a + PI / 2, 0.58, 0.56, () => {
      p(i % 2 ? '#34ad80' : '#348d7a', 'M0 0Q-25 -28 0 -50Q25 -23 0 0Z', ink, 2);
      line('#91ea82', 3, 'M0 -5L0 -37');
    });
  }
  for (let i = -2; i <= 2; i++) {
    at(i * 29, -7, 0, 0.7, 1, () => {
      const y = -66 - n(i, id) * 83;
      box(g, -14, y, 28, -y, metal);
      box(g, -9, y + 7, 18, -y - 15, i % 2 ? '#299696' : '#238879');
      ray(-4, y + 8, -4, -15, '#b7ffda', 3);
      dot(0, y, 15, 6, ink, gold, 3);
      diamond(0, y - 24, 10, 17, i % 2 ? '#70fff4' : '#ffb5e3', ink);
      light(g, 0, y - 24, 42, jade + '95');
    });
  }
}
function meadow() {
  for (let i = 0; i < 12; i++) {
    const x = (n(i, 2) - 0.5) * 147,
      y = (n(i, 7) - 0.5) * 45;
    dot(x, y, 27, 13, '#143e35cc');
    grass(g, x, y, n(i, 4) * 17 + 17, i);
  }
}
function surface(i, show) {
  const c = trim[i];
  g.save();
  g.beginPath();
  g.rect(-2340, -2060, 4680, 4120);
  g.clip();
  box(g, -2340, -2060, 4680, 4120, floorColors[i][0]);
  for (let u = -5; u <= 5; u++)
    for (let v = -4; v <= 4; v++) {
      const x = u * 480,
        y = v * 480;
      if (!show(x, y, 245, 245)) continue;
      const j = Math.floor(3 * n(u, v));
      at(x, y, 0, 1, 1, () => still('district slab' + i + j, 480, 480, 240, () => tile(i, j)));
    }
  for (let u = -3; u <= 3; u++)
    for (let v = -3; v <= 3; v++) {
      const x = u * 770 + 137 * sin(v * 3),
        y = v * 671 + 97 * cos(u * 4);
      if (show(x, y, 724, 688)) light(g, x, y, 720, n(u + 2, v) > 0.58 ? c + '12' : '#0a132640', 0.84);
    }
  for (let k = -2; k <= 2; k++) {
    const y = k * 932;
    if (i === 2) break;
    for (const x of [-1570, 0, 1570]) {
      if (!show(x, y, 950, 180)) continue;
      const a = x - 784,
        b = x + 784;
      ray(a, y, b, y, '#0a182c44', 57);
      ray(a, y - 23, b, y - 23, c + '34', 4);
      ray(a, y + 23, b, y + 23, c + '34', 4);
      for (let z = -6; z <= 6; z++) diamond(x + z * 120, y, 9, 6, c + '55');
      light(g, x, y, 341, c + '16');
    }
  }
  roadPaint(i, show);
  // A beveled curb. Leave the western entrance open across the full road width.
  for (const s of [-1, 1]) {
    for (const x of [-2340, 2340]) {
      const start = x < 0 ? 145 : 0;
      ray(x, start * s, x, s * 2060, ink, 45);
      ray(x, start * s, x, s * 2060, edge, 33);
      ray(x, start * s, x, s * 2060, metal, 25);
      for (let y = 240; y <= 2000; y += 254)
        if (show(x, y * s, 90, 90)) {
          ray(x, y * s, x, (y + 45) * s, c, 9);
          light(g, x, y * s, 64, c + '80');
        }
    }
    ray(-2340, 2060 * s, 2340, 2060 * s, ink, 34);
    ray(-2340, 2060 * s, 2340, 2060 * s, c, 12);
    ray(-2340, 2060 * s, 2340, 2060 * s, metal, 7);
  }
  g.restore();
}

const iron = () => linear(0, -35, 0, 42, '#9aaabc', '#414867', '#262740');
function cargo(i) {
  const tone = ['#ac4c37', '#387087', '#986132', '#574f90'][i],
    lit = ['#ff9b5e', '#6bc6cf', '#e5b85c', '#a088df'][i];
  p('#28243c', 'M-81 -16H81V35L72 43H-72L-81 35Z', ink, 3);
  fill(tone, 'M-74 -12H74V35H-74Z');
  p(tone, 'M-82 -18L-65 -47H66L82 -18V-10H-82Z');
  fill(lit, 'M-66 -44H65L71 -35H-71Z');
  line('#22233577', 3, 'M-75 -21H76M-70 -31H70');
  for (let x = -61; x <= 63; x += 14) {
    ray(x, -5, x, 29, '#221f386c', 6);
    ray(x - 3, -5, x - 3, 29, lit, 1.5);
  }
  for (const s of [-1, 1]) ray(s * 50, -42, s * 51, 38, metal, 10);
  box(g, -19, -5, 36, 33, metal);
  diamond(0, 10, 12, 12, lit);
  diamond(0, 10, 6, 6, ink);
  line('#fff3cb', 2, 'M-12 -35H-4M2 -35H18');
}
function locomotive() {
  p(metal, 'M-157 36V-28L-136 -61H91L145 -33 160 24 124 42H-150Z', ink, 4);
  p(iron(), 'M-151 -28L-132 -57H91L136 -34 143 -16 -151 -14Z');
  fill('#a43d32', 'M-151 -12H137L153 14H-151Z');
  line(gold, 4, 'M-153 11H89L113 4 148 8');
  p('#e99843', 'M54 -46L61 -80H117L135 -54 146 -15H64Z');
  p('#213554', 'M70 -65H116L126 -34H68Z');
  fill('#84eaf9', 'M72 -63H101L72 -39Z');
  fill('#b4faff', 'M110 -63H114L122 -45Z');
  for (let x = -128; x < 42; x += 42) {
    ray(x, -41, x, -4, '#293044', 8);
    ray(x + 3, -40, x + 3, -22, edge, 2);
  }
  for (const x of [-112, -63, -14, 67, 112]) joint(x, 31, 20, gold);
  ray(-112, 31, -14, 31, gilt, 6);
  line(edge, 2, 'M-90 -4H31M75 -26H115');
  dot(144, -5, 9, 9, gold, ink);
  dot(145, -6, 4, 4, white);
}
function armoredTrain() {
  p(iron(), 'M-159 -50L-140 -64H91L130 -49 155 -19 155 19 130 49 91 64H-140L-159 50Z', ink, 5);
  p('#b03f3f', 'M-148 -48L-138 -57H87L128 -39 142 -24V24L128 39 87 57H-138L-148 48Z');
  p('#dea15a', 'M47 -54H97L130 -32 137 0 130 32 97 54H47Z');
  p('#243551', 'M82 -44L117 -34 128 -11 128 11 117 34 82 44Z');
  fill('#71e7fc', 'M86 -39L111 -31 90 32H86Z');
  fill('#92efff', 'M114 -28L119 -19 107 29 97 32Z');
  line(ink, 4, 'M82 0L128 0');
  for (let y = -1; y <= 1; y += 2) {
    ray(-139, 45 * y, 26, 45 * y, ink, 11);
    ray(-139, 45 * y, 26, 45 * y, edge, 6);
    dot(137, 20 * y, 6, 6, white, ink, 2);
    joint(-128, 24 * y, 9, gold);
  }
  dot(-58, 0, 40, 40, metal, ink, 5);
  dot(-58, 0, 31, 31, ink, gold, 2);
  for (let y = -20; y <= 20; y += 8) ray(-78, y, -37, y, edge, 3);
  p(iron(), 'M-6 -34H42V34H-6Z');
  line(metal, 4, 'M7 -26V26M17 -26V26M27 -26V26');
}
function tracks(x, y, w, h, t, key) {
  const vertical = h > w;
  const len = vertical ? h : w;
  at(x + w / 2, y + h / 2, vertical ? PI / 2 : 0, 1, 1, () => {
    g.beginPath();
    g.rect(-len / 2, -115, len, 230);
    g.clip();
    box(g, -len / 2, -90, len, 180, '#16182c');
    for (let u = -len / 2; u < len / 2; u += 31) box(g, u, -84, 17, 178, '#36354b');
    for (const j of [-49, 49]) {
      ray(-len / 2, j, len / 2, j, edge, 12);
      ray(-len / 2, j + 4, len / 2, j + 4, '#414664', 6);
    }
    const offset = sin(t * 0.43 + key) * 102 - 57;
    const x0 = len / 2 - 219 + offset;
    for (let u = x0 - 258; u > -len / 2 - 93; u -= 177) {
      const i = (Math.floor((x0 - u) / 177) + key) % 4;
      at(u, 0, 0, 1, 1, () =>
        still('wagon' + i + vertical, 176, 128, 64, () => {
          if (vertical) {
            box(g, -80, -52, 160, 104, ink);
            box(g, -74, -47, 148, 94, i % 2 ? '#277687' : '#57628b');
            for (let x = -60; x <= 60; x += 20) ray(x, -42, x, 42, metal, 7);
            diamond(0, 0, 37, 37, metal, ink, 3);
            diamond(0, 0, 19, 19, i % 2 ? ice : gold);
            for (const y of [-44, 44]) ray(-70, y, 70, y, edge, 4);
          } else {
            cargo(i);
            joint(-54, 42, 13, gilt);
            joint(55, 42, 13, gilt);
          }
        }),
      );
    }
    if (vertical) {
      at(x0, 0, 0, 1, 1, () => still('armored train', 336, 160, 80, armoredTrain));
      for (const y of [-20, 20]) light(g, x0 + 141, y, 56, '#ffde8cdc');
      return;
    }
    at(x0, 0, 0, 1, 1, () => still('freight-engine', 336, 151, 90, locomotive));
    light(g, x0 + 155, -5, 82, '#ffdf9cd4');
    star(x0 + 145, -6, 8 + sin(5 * t) * 3, white);
    for (let a = 0; a < 6; a++) {
      const f = (t * 0.63 + a / 6) % 1;
      dot(x0 - 115 - 90 * f, -54 - 58 * f, 5 + 23 * f, 6 + 14 * f, '#ffedd320');
    }
  });
}
function craneStand() {
  p('#292838', 'M-54 12L-39 -42H44L57 16 29 30H-33Z', ink, 4);
  p('#db7732', 'M-34 14L-16 -193 2 -219 19 -199 33 13Z', ink, 4);
  fill('#513043', 'M-20 -12L-4 -184 7 -185 19 -12Z');
  for (let i = 0; i < 6; i++) {
    const y = -14 - i * 27,
      w = 20 - i * 2.3;
    ray(i % 2 ? w : -w, y, i % 2 ? -w : w, y - 26, gold, 5);
  }
  p('#d88936', 'M-52 -134L-39 -178H14L28 -152V-128Z', ink, 3);
  p('#193555', 'M-44 -143L-34 -168H-5V-142Z');
  fill('#8feeff', 'M-39 -147L-31 -167H-14Z');
  line(gold, 3, 'M-43 -132L14 -132');
  p('#ba6230', 'M-123 -182L-106 -208H156L176 -185V-172H-119Z', ink, 4);
  line(gold, 4, 'M-106 -204H150M-102 -182H154');
  for (let x = -100; x < 139; x += 39) stroke(g, 4, metal, x, -183, x + 17, -203, x + 35, -183);
  line(ink, 4, 'M-95 -209L0 -243 155 -209');
  diamond(0, -243, 9, 14, fire, ink);
}
function crane(x, y, t, s) {
  at(x, y, 0, s, 1, () => {
    still('helix crane', 366, 303, 265, craneStand);
    const u = 93 + sin(t * 0.62) * 45,
      h = -51 + sin(t * 1.13) * 27;
    for (const z of [-13, 13]) ray(u + z, -171, u + z, h, ink, 4);
    box(g, u - 26, -183, 52, 16, metal);
    at(u, h, 0, 0.69, 0.69, () => still('crate1', 174, 100, 50, () => cargo(1)));
    light(g, 0, -243, 24 + sin(t * 6) * 7, fire + 'df');
  });
}
function freight(x, y, w, h, t, j, show) {
  const vertical = h > w;
  const rail = j === 1 || j === 2 || j === 3 || j === 4;
  box(g, x, y, w, h, '#1e1e30');
  box(g, x + 9, y + 9, w - 18, h - 18, linear(0, y, 0, y + h, '#363341', '#584954', '#262739'));
  for (const s of [-1, 1]) {
    const a = x + w / 2 + s * (w / 2 - 31);
    ray(a, y + 21, a, y + h - 21, ink, 24);
    ray(a, y + 21, a, y + h - 21, edge, 17);
    ray(a, y + 21, a, y + h - 21, metal, 9);
    for (let b = y + 47; b < y + h; b += 123) joint(a, b, 10, gold);
  }
  if (rail)
    for (const s of [-1, 1]) {
      const v = vertical ? y + h / 2 : y + h / 2 + s * (h / 2 - 36);
      const u = vertical ? x + w / 2 + s * (w / 2 - 83) : x + w / 2;
      const length = (vertical ? h : w) / 2 - 44;
      at(u, v, vertical ? PI / 2 : 0, 1, 1, () => {
        ray(-length, 0, length, 0, ink, 20);
        ray(-length, 0, length, 0, edge, 11);
        ray(-length, 3, length, 3, metal, 5);
        for (let i = -length; i < length; i += 48) ray(i, -7, i, 7, metal, 5);
      });
    }
  for (const a of [1, -1]) {
    const b = a === 1 ? y : y + h;
    ray(x, b, x + w, b, ink, 17);
    ray(x, b, x + w, b, gilt, 9);
    for (let i = 0; i < w - 19; i += 39) ray(x + i + 5, b + 4, x + i + 17, b - 4, metal, 7);
  }
  for (const a of [x, x + w]) ray(a, y, a, y + h, ink, 11);
  if (rail) tracks(x, y, w, h, t, j);
  for (let a = x + 105; a < x + w - 62; a += 192)
    for (let b = y + 75; b < y + h - 37; b += 109) {
      if (!show(a, b, 108, 77)) continue;
      if (rail && (vertical ? Math.abs(a - x - w / 2) < 192 : Math.abs(b - y - h / 2) < 154)) continue;
      if (!rail && b > y + h - 323) continue;
      const i = Math.floor(n(a, b) * 4);
      at(a, b, 0, 1, 1, () => still('crate' + i, 174, 100, 50, () => cargo(i)));
    }
  if (!rail) {
    for (const a of [x + 91, x + w - 91])
      at(a, y + h - 98, 0, 0.94, 0.94, () => {
        dot(0, 0, 50, 50, metal, ink, 3);
        dial(47, t * 0.8, gold, 'gear');
        joint(0, 0, 17, fire);
      });
    light(g, x + w * 0.49, y + h - 137, 191, '#ffb0672e');
    crane(x + w * 0.44, y + h - 48, t + j, j % 2 ? -1 : 1);
  } else {
    for (const u of [-1, 1]) {
      const a = vertical ? x + w / 2 + u * 146 : x + u * 99 + w / 2,
        b = vertical ? y + 48 : y + h - 44;
      dot(a, b, 15, 15, metal, ink, 3);
      const c = sin(t * 2 + u) > 0 ? gold : fire;
      dot(a, b, 7, 7, c);
      light(g, a, b, 39, c + 'ad');
    }
  }
}

// Spiral copper conductors feed luminous petals. A spillway cut into each bank drains below the glass.
function blossom(c, s) {
  for (let i = 0; i < 6; i++) {
    g.rotate(tau / 6);
    p(c, 'M0 -1Q-21 -11 -3 -41L1 -51Q18 -30 12 -13Z', '#143242', 2);
    fill('#fffbe76e', 'M-2 -44L0 -12 -7 -17Z');
    line('#366064', 1.5, 'M0 -9L2 -29');
  }
  dot(0, 0, 15, 15, '#255162', ink);
  diamond(0, 0, 9, 13, s, ink);
  diamond(0, 0, 3, 7, white);
}
function machineTree(i) {
  const bloom = ['#f58bc7', '#62cfd3', '#a1e976'][i],
    petal = [gold, jade, violet][i];
  dot(0, 0, 102, 32, '#0419249e');
  dot(0, -10, 87, 28, '#284348', '#081a2c', 4);
  dot(0, -11, 75, 21, '#12343c', '#5e906f', 4);
  pair(() => {
    p('#6c6371', 'M0 -1L4 -139 37 -185 61 -192 23 -143 18 -63 34 -29 73 -8 18 4Z');
    line('#c49b67', 5, 'M7 -11L12 -112 19 -146 44 -179M19 -40L32 -22 61 -9');
    line(jade, 2, 'M27 -35L69 -21 84 -35');
    p('#547278', 'M7 -84L51 -108 78 -147 93 -152 63 -100 13 -62Z');
    line(gold, 3, 'M10 -77L55 -104 83 -145');
    joint(51, -103, 9, jade);
    for (let j = 0; j < 7; j++) {
      at(30 + j * 8, -42 + n(i, j) * 36, j * 0.6, 0.72, 0.72, () => {
        p(j % 2 ? '#387c65' : '#409587', 'M0 0Q-26 -22 6 -51Q25 -12 0 0Z', '#143343', 1.8);
        line('#76d39d', 2, 'M0 0L4 -40');
      });
    }
  });
  for (let j = 0; j < 5; j++) {
    const v = -31 - j * 19;
    stroke(g, 6, j % 2 ? jade : gilt, -10, v, 14, v - 9, 19, v - 15);
  }
  for (const [x, y, r] of [
    [-77, -138, 48],
    [62, -151, 61],
    [1, -186, 79],
  ]) {
    dot(x, y, r, r * 0.78, '#143748', ink, 4);
    for (let j = 0; j < 16; j++) {
      const a = (j * tau) / 16;
      at(x + cos(a) * r * 0.74, y + sin(a) * r * 0.5, a + PI / 2, 0.66, 0.86, () => {
        p(['#357063', '#247068', '#49977d', '#228386'][j % 4], 'M0 0L-18 -22 -6 -43 0 -56 13 -31 17 -13Z', '#122f3f', 2);
        line('#7ed6a3', 2, 'M0 -14L-2 -48');
      });
    }
    at(x, y, 0, r / 78, r / 78, () => blossom(bloom, petal));
    light(g, x, y, 50, bloom + '6e');
  }
}
function spillway(x, y, width, t) {
  const w = width * 0.5;
  at(x, y, 0, 1, 1, () => {
    box(g, -w, 0, width, 114, linear(0, 0, 0, 116, '#70d9cb', '#2a91a7', '#1a7996', '#c6ffda'));
    for (let i = 0; i < 21; i++) {
      const u = (i / 20 - 0.5) * width;
      const progress = (t * 1.42 + n(i, 12)) % 1;
      ray(u, 0, u, 114, i % 3 ? '#affff65e' : '#137588ab', 6);
      ray(u, progress * 81, u, progress * 81 + 30, '#dbfff5c9', 2);
      dot(u, 114 + sin(i + t * 5) * 3, 13, 6 + n(i, 2) * 7, '#b6ffefae');
    }
    for (let i = 0; i < 4; i++) {
      const f = (t * 0.91 + i * 0.25) % 1;
      dot(0, 117, w * (0.65 + 0.5 * f), f * 15, null, '#a6fff492', 2);
    }
    light(g, 0, 111, w * 1.58, ice + '47', 0.46);
  });
}
function garden(x, y, w, h, t, j, show) {
  const c = x + w / 2;
  box(g, x, y, w, h, ink);
  box(g, x + 4, y + 6, w - 8, h - 13, linear(0, y, 0, y + h, '#1c524f', '#133e42', '#092335'));
  box(g, x + 10, y + 7, w - 20, h - 155, '#184855');
  box(g, x + 16, y + 12, w - 32, h - 165, linear(0, y, 0, y + h, '#124352', '#277178', '#174059', '#2e8b80'));
  for (let i = 0; i < 42; i++) {
    const u = x + 18 + n(j + 7, i) * (w - 36),
      v = y + 14 + n(i, 7 + j) * (h - 161);
    if (!show(u, v, 58, 50)) continue;
    dot(u, v, 18 + sin(t * 2 + i) * 8, 4, null, '#b9ffdc3a', 1.5);
    if (i % 3 === 0) star(u + 4, v, 4 + 3 * sin(i + t), white);
  }
  const count = Math.floor(w / 245);
  for (let i = 0; i < count; i++) {
    const a = x + ((i + 0.5) * w) / count;
    for (let b = y + 300; b < y + h - 95; b += 310) {
      if (!show(a, b - 130, 210, 185)) continue;
      const idx = Math.floor(n(a, b) * 3);
      const scale = 0.62 + n(a + 1, b) * 0.33;
      const u = a + 17 * sin(b + a),
        v = b - 5 * n(a + 5, b);
      const tubes = n(a, b + 5) < 0.27;
      light(g, u, v - 40, 155, '#50ffb944');
      if (tubes) {
        at(u, v - 22, 0, 1, 1, () => still('water garden', 264, 264, 190, () => reservoir(1)));
      } else {
        at(u, v, 0, i % 2 ? -scale : scale, scale, () => still('clocktree' + idx, 364, 307, 274, () => machineTree(idx)));
        at(u, v - 186 * scale, t * 0.5, 0.54 * scale, 0.54 * scale, () => dial(64, 0, gold));
      }
      at(a - 51, v + 14, 0, 0.76, 0.76, () => still('helix marsh', 205, 106, 73, meadow));
      for (let f = 0; f < 7; f++) {
        const z = (t * 0.35 + f / 7) % 1;
        const u = a + cos(f * 2.4 + z + b) * 104,
          v = b - 253 + z * 207;
        diamond(u, v, 3, 5, f % 2 ? '#fff3b1' : '#b1ffcb');
        light(g, u, v, 13, jade + '77');
      }
    }
  }
  for (let a = x + 28; a < x + w; a += 72) {
    if (Math.abs(a - c) < w * 0.23) continue;
    const b = y + h - 135;
    ray(a, b, a, b + 103, ink, 19);
    ray(a, b, a, b + 99, '#589488', 12);
    joint(a, b + 36, 12, gold);
    for (let i = 0; i < 6; i++) {
      const u = a - 16 + n(a, i) * 36;
      const len = n(a, i) * 87;
      ray(u, b, u, b + len, '#529970', 3);
      diamond(u, b + len, 4, 9, i % 2 ? jade : '#9be092');
    }
  }
  spillway(c, y + h - 134, w * 0.36, t + j);
  for (const u of [x + 14, x + w - 14]) {
    ray(u, y + 9, u, y + h - 15, '#1c3640', 19);
    ray(u, y + 9, u, y + h - 15, '#6bafa0', 5);
  }
}

export function drawDistrict(d) {
  const { x, y, i } = d,
    t = state.time;
  const u = cam.x - x,
    v = cam.y - y;
  const show = (a, b, w, h) => a + w > u && a - w < u + W && b + h > v && b - h < v + H;
  if (!show(0, 0, 3330, 3000)) return;
  g.save();
  g.translate(x, y);
  g.lineJoin = g.lineCap = 'round';
  if (i === 2) undercity(u, v, show);
  surface(i, show);
  if (i === 2) crucible(d.blocks, show, t, u, v);
  else {
    d.blocks.forEach(([a, b, w, h], j) => {
      if (!show(a + w / 2, b + h / 2, w / 2 + 180, h / 2 + 125)) return;
      box(g, a - 11, b + 9, w + 22, h + 16, '#0707186e');
      light(g, a + w / 2, b + h, (w + 125) * 0.67, i === 1 ? '#6aeac736' : '#ed945034', 0.59);
      (i === 0 ? freight : garden)(a, b, w, h, t, j, show);
    });
  }
  g.restore();
}
