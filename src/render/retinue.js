// Summon follow, melee and release poses, driven by the same walk and strike records on host and guest.
import { ctx as g } from './canvas.js';
import { burialFrames } from './burialFrames.js';
import { drawRelic } from './relic.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { minions } from '../core/state.js';
import { boots, motion, piece, ink, ivory, gold } from './foeRig.js';
import { oval, line } from './horses.js';
import { drawCompanionWolf } from './wildlings.js';

const green = '#6bffb8',
  pale = '#d5fff2',
  night = '#213448',
  cloth = '#326268';
// Guest snapshots replace the whole minion array. Keep pose continuity by summon id,
// not by object identity. The position here is unprojected so slopes don't add steps.
const tracks = new Map();
function petPose(m) {
  let track = tracks.get(m.id);
  if (!track || track.kind !== m.kind || m.life > track.life + 0.05) {
    if (tracks.size >= 128) tracks.delete(tracks.keys().next().value);
    track = { kind: m.kind, seed: m.id * 1.17 };
  }
  tracks.delete(m.id);
  tracks.set(m.id, track);
  track.x = m.x;
  track.y = m.y;
  track.life = m.life;
  const a = motion(track, Math.cos(m.face));
  const u = Math.min(1, Math.max(0, (m.swing || 0) / 0.22));
  // The first contact is immediate. Brace before subsequent swings and ease back into guard.
  a.wind = m.hitIn > 0 && m.hitIn < 0.17 && !u && a.walk < 0.15 && track.fought ? 1 - m.hitIn / 0.17 : 0;
  a.strike = u > 0 ? Math.sin(Math.PI * Math.sqrt(1 - u)) : 0;
  if (u) track.fought = true;
  else if (a.walk > 0.4 || !m.hitIn) track.fought = false;
  return a;
}

function skeleton(a) {
  const { walk, sway, turn, wind, strike, bob, breath } = a;
  boots(a, '#4a5362', ivory);
  g.translate(sway + 3.8 * strike - 1.5 * wind, -bob + wind);
  g.rotate(turn + 0.19 * strike - 0.13 * wind);
  g.save();
  g.translate(-4, -13);
  g.rotate(0.2 * breath + 0.5 * walk + 0.23 * strike);
  piece('M0 0Q-8 5 -17 2L-14 -1L-22 -4Q-14 -4 -6 -8Z', cloth);
  line(green, 1, [-14, 0], [-7, -1]);
  g.restore();
  // Far shoulder to elbow to hilt. The blade and guard turn about the wrist.
  const hand = [13 + 5 * strike - 5 * wind + 2 * sway, -10 + 5 * strike - 5 * wind + 2 * breath];
  const chain = [[5, -12], [9, -5 - 5 * wind], hand];
  line(ink, 6, ...chain);
  line(ivory, 3, ...chain);
  g.save();
  g.translate(...hand);
  g.rotate(0.32 + 0.17 * breath - 0.81 * wind + 1.58 * strike);
  if (strike > 0.12) {
    g.save();
    g.globalAlpha *= strike;
    piece('M-1 -9Q-4 -21 -20 -24Q-3 -26 2 -20Z', '#5cffbb8c', 0);
    piece('M2 -23Q-6 -30 -24 -24Q-7 -28 3 -17Z', pale, 0);
    g.restore();
  }
  piece('M-2 -5L-3 -17L2 -24L4 -16L2 -5Z', '#8dbcbf');
  piece('M0 -6L2 -23L3 -16L2 -5Z', pale, 0);
  line(ink, 5, [0, 5], [0, -5]);
  piece('M-6 -8L0 -6L6 -8L5 -4L1 -3L-5 -4Z', gold, 1.2);
  oval(0, 0, 3.4, 3.7, ink);
  oval(0, 0, 2.3, 2.4, ivory);
  g.restore();
  piece('M-8 -14L7 -13L5 -4L8 4L0 2L-7 5L-5 -3Z', night);
  line('#b6a998', 2, [1, -11], [1, -3]);
  for (let j = 0; j < 3; j++) line(ivory, 1.4, [-6 + j, -11 + 3 * j], [1, -9 + 3 * j], [6 - j, -11 + 3 * j]);
  piece('M-8 -4L6 -3L7 0L-7 0Z', '#884e43', 1);
  piece('M-1 -2L2 -4L5 -1L1 2Z', gold, 1);
  piece('M-10 -14L-8 -18L10 -15L6 -10L-4 -11Z', cloth);
  g.save();
  g.translate(1 + 1.3 * strike, -20 + 0.77 * breath);
  g.rotate(0.12 * breath + 0.1 * wind + 0.11 * strike - turn);
  g.save();
  g.translate(1, 4 + 1.8 * strike);
  g.rotate(0.16 * strike);
  piece('M-5 0L6 1L5 5L-3 5Z', '#c4b7a8');
  for (const i of [-1, 2]) line(ink, 1, [i, 2], [i, 4]);
  g.restore();
  piece('M-8 3Q-13 -8 -2 -10Q9 -11 9 -2L8 3L6 4L6 6L-2 6L-4 4Z', ivory);
  piece('M-8 2Q-11 -6 -4 -9Q-8 -3 -4 0L-3 4Z', '#bfb2ac', 0);
  piece('M-5 -3L1 -1Q2 5 -4 3ZM4 -1L8 -4L7 2Q4 4 4 -1ZM2 2L4 5L1 5Z', ink, 0);
  line(ink, 1, [-2, -10], [0, -7], [-3, -6], [-2, -4]);
  for (const x of [-1.5, 6]) oval(x, 0.6, 1.35 + strike * 0.55, 1.1 + strike, green);
  g.restore();
  // The buckler trails the attacking shoulder.
  const shield = [-9 - 2 * sway + 5 * wind - 3 * strike, -5 + breath - wind * 3];
  line(ink, 6, [-6, -12], [-11, -8], shield);
  line(ivory, 3, [-6, -12], [-11, -8], shield);
  g.translate(...shield);
  g.rotate(0.22 * sway + 0.2 * wind - 0.16);
  piece('M-7 -5L0 -9L7 -5L6 3L0 10L-6 3Z', '#99a1a7');
  piece('M-5 -4L0 -6L5 -4L4 2L0 7L-4 2Z', night, 1);
  piece('M0 -5L3 0L0 4L-3 0Z', green, 0);
  line(pale, 1, [-5, -5], [0, -8]);
}

function wraith(a) {
  const { tide: t, turn, walk, strike, wind } = a;
  const wave = Math.sin(t * 4);
  g.translate(6 * strike - 3 * wind, -6 + 3 * wave);
  g.rotate(turn + 0.28 * strike - 0.16 * wind);
  g.save();
  g.globalAlpha *= 0.84;
  for (let j = -2; j <= 2; j++) {
    g.save();
    g.translate(j * 4, -11);
    g.rotate(0.19 * Math.sin(t * 5 + j) + walk * 0.72 + strike * 0.4);
    g.scale(0.8, 1 + 0.21 * Math.sin(t * 6 + j * 2));
    piece('M-5 0L4 -2Q5 7 -2 10Q-6 15 -5 20Q-10 16 -8 11Q-4 4 -5 0Z', j % 2 ? '#298f89' : '#3cb9a0', 1, '#21435d');
    piece('M-5 9Q-8 12 -6 17Q-6 12 -1 8Z', green, 0);
    g.restore();
  }
  g.restore();
  piece('M-9 -15L1 -22L10 -16L8 -6L3 -3L-1 3L-5 -2L-9 -1Z', cloth);
  for (const side of [1, -1]) {
    g.save();
    g.scale(side, 1);
    const reach = side === 1 ? strike : -strike * 0.38;
    const hand = [13 + reach * 8 - wind * 4, -6 - 3 * Math.sin(t * 4 + side) - reach * 5 - 7 * wind];
    const joints = [[6, -14], [12, -13], hand];
    line(ink, 8, ...joints);
    line('#44a592', 5, ...joints);
    piece('M7 -9L4 -17L15 -20L12 -14L17 -12L13 -8Z', night);
    line(green, 1.25, [8, -15], [13, -17]);
    g.translate(...hand);
    g.rotate(-Math.PI * 0.61 * reach + 0.24 * wave);
    for (let i = -1; i <= 1; i++) {
      const bend = Math.sin(i + t * 5) * 0.9;
      const path = [
        [i * 1.5, 0],
        [i * 3, 4 + bend],
        [i * 3 + 1, 7 - i * i + bend],
      ];
      line(ink, 3.6, ...path);
      line(pale, 1.8, ...path);
    }
    oval(0, 0, 4, 3.6, '#7fface');
    g.restore();
  }
  piece('M-6 -14L1 -17L7 -14L1 -6Z', gold, 1);
  piece('M-2 -13L1 -16L4 -13L1 -9Z', green, 1);
  g.translate(1, -19 - 0.9 * wave);
  g.rotate(-turn + 0.11 * Math.sin(t * 2));
  piece('M-10 6Q-15 -14 -1 -16L13 -13L8 -11Q13 -4 9 6L0 10Z', '#317b76');
  piece('M-7 5Q-9 -4 1 -9Q10 -4 8 5L1 8Z', '#121735', 1.4, green);
  piece('M-6 -9L-3 -14L11 -13L-2 -11Z', '#69cda4', 0);
  piece('M-5 -1L0 1L-1 3L-4 2ZM3 0L7 -2L6 2L4 2Z', pale, 0);
  if (strike > 0) {
    g.globalAlpha *= strike;
    for (let j = 0; j < 3; j++) {
      g.translate(0, 3);
      piece('M9 -10Q25 -8 30 7Q23 -5 12 -6Z', pale, 0);
    }
  }
}

// The Unburied adds five skeletons to the existing army. Keep their crowns on
// the presentation side, including when the comparison key is toggled mid-fight.
const champions = new WeakSet();
export function markUnburied(pid) {
  let n = 0;
  for (let i = minions.length - 1; i >= 0 && n < 5; i--) {
    const m = minions[i];
    if (m.pid !== pid || m.kind !== 'skeleton') continue;
    champions.add(m);
    n++;
  }
}

// Three compact sheets built from this rig's original poses. Foot position, facing, contact and fades are live.
const sheets = [];
let preparing;
export function prepareSummons() {
  return (preparing ??= Promise.all(
    ['skeleton', 'champion', 'wraith'].map(async (name, i) => {
      try {
        const image = new Image();
        image.src = globalThis.__riftArt?.['east-' + name] || './assets/east-' + name + '.webp';
        await image.decode();
        // Let the browser evict the decoded copy between encounters.
        sheets[i] = image;
        return true;
      } catch {
        // The live mesh still renders the pose if its WebP is unavailable.
        return false;
      }
    }),
  ));
}
function paintMinion(m, a, champion, ghost, size, attack) {
  const idx = ghost ? 2 : champion ? 1 : 0;
  if (!preparing) prepareSummons();
  const sheet = sheets[idx];
  if (!sheet) return false;
  const cycle = (angle, steps) => ((Math.round((angle * steps) / (Math.PI * 2)) % steps) + steps) % steps;
  const col = cycle(m.face || 0, 16);
  const pose =
    attack >= 0
      ? 16 + Math.min(11, Math.round((attack * 12) / 0.65))
      : a.walk > 0.18
        ? 4 + cycle((m.walk || 0) * 0.58, 12)
        : cycle(a.tide * 2.48, 4);
  const [l, t, w, h, left, top] = burialFrames[idx][col * 28 + pose];
  const k = size / 1.5,
    hover = ghost ? 1.25 * Math.sin(a.tide * 2.7) : 0;
  g.drawImage(sheet, l, t, w, h, -left * k, 9 - top * k - hover, w * k, h * k);
  return true;
}
// One reusable pose surface per visible summon. Stagger the samples so a pack
// of nine summons never needs nine full skinning passes per display frame.
// Movement in world space and contact shadows still update every frame.
const summonFrames = new WeakMap();
function revenant(m, a, ghost) {
  const champion = champions.has(m);
  const size = champion ? 0.76 : ghost ? 0.69 : 0.62;
  const swing = Math.max(0, Math.min(1, (m.swing || 0) / 0.22));
  // Contact is immediate. Use the existing windup on subsequent attacks.
  const attack = swing > 0 ? 0.27 + 0.38 * (1 - swing) : a.wind ? 0.27 * a.wind : -1;
  if (paintMinion(m, a, champion, ghost, size, attack)) return;
  let frame = summonFrames.get(a);
  if (!frame) {
    const tile = document.createElement('canvas');
    tile.width = 228;
    tile.height = 192;
    frame = { tile, pen: tile.getContext('2d') };
    frame.pen.setTransform(1.5, 0, 0, 1.5, 114, 156);
    summonFrames.set(a, frame);
  }
  const hz = attack >= 0 ? 36 : a.walk > 0.1 ? 24 : 9;
  const beat = Math.floor(a.tide * hz);
  const contact = swing > 0;
  if (frame.beat !== beat || frame.contact !== contact || frame.champion !== champion) {
    frame.beat = beat;
    frame.contact = contact;
    frame.champion = champion;
    frame.pen.clearRect(-76, -104, 152, 128);
    drawRelic(frame.pen, 'revenant', {
      time: a.tide,
      face: m.face,
      phase: (m.walk || 0) * 0.58,
      run: a.walk,
      attack,
      champion,
      wraith: ghost,
      detail: 2,
    });
  }
  g.drawImage(frame.tile, -76 * size, 9 - 104 * size, 152 * size, 128 * size);
}

export function drawSummon(m, at) {
  const a = petPose(m);
  if (m.kind === 'wolf') return drawCompanionWolf(m, at, a);
  g.save();
  g.globalAlpha *= Math.max(0, Math.min(1, m.life * 1.2));
  g.translate(at.x, at.y);
  const ghost = m.kind === 'wraith';
  oval(0, 9, ghost ? 14 + Math.sin(a.tide * 4) : 13, 5, '#06091677');
  if (trialEnabled && (ghost || m.kind === 'skeleton')) {
    revenant(m, a, ghost);
    g.restore();
    return;
  }
  g.scale(a.facing, 1);
  g.lineJoin = g.lineCap = 'round';
  if (ghost) wraith(a);
  else skeleton(a);
  g.restore();
}
