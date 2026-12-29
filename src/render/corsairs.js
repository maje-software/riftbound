// The crew of a pirate ship: deckhands with a cutlass, gunners with a long pistol, and their captain. Drawn by elites.js.
import { state } from '../core/state.js';
import { ctx as g } from './canvas.js';
import { art } from './battlePaint.js';
import { box, gem, spot, stroke } from './travertine.js';

const ink = '#100f24',
  cream = '#fff0ca',
  gold = '#ffcd67';
const COATS = { corsair: '#303852', corsairGunner: '#2c5552', corsairCaptain: '#76233c' };
function hat(type) {
  if (type === 'corsairCaptain') {
    art('M-31 -71Q-19 -61 -9 -80L12 -80Q26 -60 32 -71L24 -55H-24Z', ink, gold, 2);
    spot(g, 2, -68, 6, 6, cream);
    spot(g, 4, -68, 2, 2, ink);
  } else if (type === 'corsairGunner') {
    art('M-24 -56Q-21 -78 2 -78Q24 -77 26 -57L34 -53H-20Z', '#2b2440', ink, 3);
    stroke(g, 4, gold, -21, -58, 26, -58);
  } else {
    art('M-22 -55Q-17 -82 15 -67L24 -57Z', '#b42037', ink, 3);
    art('M-20 -57L-38 -50L-34 -63Z', '#b42037', ink, 2);
  }
}
function weapon(type) {
  if (type === 'corsairGunner') {
    stroke(g, 11, ink, -2, 0, 40, -6);
    stroke(g, 6, '#8a5333', -2, 0, 16, -3);
    stroke(g, 5, '#9fb0bd', 14, -3, 39, -6);
    spot(g, 41, -6, 5, 6, gold);
    spot(g, 42, -6, 2, 3, ink);
  } else {
    art('M5 -5L40 -6 54 -16Q48 7 8 4Z', '#cce4ee', ink, 2);
    stroke(g, 4, gold, 7, -10, 6, 9);
  }
  spot(g, 0, 0, 7, 7, '#b9764e');
}
// motion: see monsterPose() in colossi.js. The feet stand at y = 15, like those of every elite.
export function paintCorsair(style, t, hit, act, { step, lift, wind, strike, flinch }, type) {
  g.translate(-flinch * 4, 15);
  for (const k of [-1, 1]) {
    const swing = k * step * 9,
      up = Math.max(0, k * lift) * 6;
    stroke(g, 12, ink, k * 7, -18, k * 9 + swing, -2 - up, k * 9 + swing + 6, -3 - up);
  }
  g.translate(0, Math.sin(t * 3) - Math.abs(step) * 2);
  g.rotate((strike - wind) * 0.12);
  art('M-20 -7L-14 -39 16 -41 21 -8 6 -13 0 -6Z', COATS[type], ink, 3);
  stroke(g, 2, gold, 2, -38, 3, -14);
  stroke(g, 6, '#d23e36', -16, -19, 18, -24);
  gem(g, 7, -22, 5, 6, gold);
  spot(g, 2, -51, 21, 20, ink);
  spot(g, 3, -50, 18, 17, '#cc8252');
  box(g, -12, -53, 28, 4, ink);
  spot(g, 14, -51, 3, 3, cream);
  art('M-17 -46L20 -47 12 -32 -12 -35 -23 -43 -40 -34 -30 -49Z', '#dd3242', ink, 2);
  hat(type);
  g.save();
  if (type === 'corsairGunner') {
    g.translate(17 - strike * 9, -30);
    g.rotate(-0.1 - wind * 0.22 - strike * 0.5);
  } else {
    g.translate(17 + strike * 9, -29);
    g.rotate(-0.24 - wind * 1.15 + strike * 1.1);
  }
  weapon(type);
  g.restore();
  if (hit) {
    g.globalAlpha = 0.45 + 0.1 * Math.sin(state.time * 40);
    art('M-22 -6L-16 -40 -21 -56 -10 -72 14 -72 25 -55 18 -40 22 -7Z', '#fff3d6');
    g.globalAlpha = 1;
  }
}
