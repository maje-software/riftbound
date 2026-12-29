// Per-hero induction. The host checks movement at the lanterns and the first outward crossing of the Dawn Gate.
import { player, state } from '../core/state.js';
import { progress } from '../core/record.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { accept, BOOK } from '../quests/journey.js';
import { dawnWard, insideWard, separation } from '../world/dawnGate.js';
import { campaignHome } from '../world/homelands.js';
import { grantPattern } from '../items/gear.js';
import { engaged } from '../encounters/rules.js';
import { receiveHealing } from './healing.js';
import { gainXp } from './progress.js';

// Saved bit positions are append-only.
const lessons = [
  'wake',
  'meet',
  'hunt',
  'power',
  'heal',
  'back',
  'weapon',
  'talent',
  'errand',
  'gather',
  'home',
  'road',
  'wind',
  'dash',
  'spark',
  'jump',
  'song',
  'dance',
  'gift',
  'bell', // no longer taught: the roadside bell stays out of the starting zones
  'thief',
  'victory',
  'gate',
  'fight',
  'pack',
];
export const missed = (f, key) => !!(f.skipped & (1 << lessons.indexOf(key)));
export const invitations = ['wind', 'spark', 'song'];
const exercises = ['dash', 'jump', 'dance'];
export const lanternNames = ['West Wind', 'Leaping Spark', 'Dawnsong'];
export const keepsake = {
  name: 'Lark’s First Feather',
  equipSlot: 'neck',
  icon: '◇',
  stats: { vitality: 6, haste: 2 },
  lore: 'It weighs nothing. Hold it to your ear and you can hear the valley waking up.',
};
export function guideAction({ op, lesson }) {
  const f = progress().firstFlight;
  if (!f || f.left) return;
  if (op === 'mute') f.quiet = !f.quiet;
  if (op === 'hide') {
    f.hidden = true;
    delete player.flightTest;
  }
  if (op === 'show') {
    f.hidden = false;
    f.skipped = 0;
  }
  if (op === 'skip' && lessons.includes(lesson)) {
    f.skipped |= 1 << lessons.indexOf(lesson);
    // Skip the exercise without awarding its feather. Relighting the lantern explicitly retries it.
    const i = player.flightTest?.index;
    if (i !== undefined && exercises[i] === lesson) {
      f.skipped |= 1 << lessons.indexOf(invitations[i]);
      delete player.flightTest;
    }
  }
}
export function nearbyLantern() {
  const f = progress().firstFlight;
  if (!f || f.left || f.feathers >= 3 || player.fallT || player.alt || player.flightTest) return;
  const post = dawnWard(campaignHome())?.lanterns[f.feathers];
  if (post && separation(player, post) < 94) return post;
}
export function lightLantern(post) {
  if (nearbyLantern() !== post) return;
  progress().firstFlight.skipped &= ~(1 << lessons.indexOf(exercises[post.index]));
  player.flightTest = { index: post.index, note: 0 };
  burst(post.x, post.y, '#ffd899', 16);
  gameSfx('spiritRise');
}
// The same gold targets and danger circles on both sides of the wire. No hit point penalty for a missed lesson.
export const noteAt = (post, note = 0) => {
  const [dx, dy] = post.steps[note];
  return { x: post.x + dx, y: post.y + dy };
};
export const noteRadius = 45,
  beatRadius = 66;
function practice(f, w) {
  const trial = player.flightTest,
    post = w.lanterns[trial.index];
  if (f.feathers !== trial.index || separation(player, post) > 345 || player.alt || player.fallT || player.voyage) {
    delete player.flightTest;
    return;
  }
  if (trial.index === 2) {
    if (state.time >= trial.beat) {
      if (separation(player, trial) < beatRadius && !player.dash && !player.jumpT) {
        trial.note = Math.max(0, trial.note - 1);
        toast('MISSED A NOTE · LEAVE THE RED CIRCLE');
        gameSfx('ui');
      }
      burst(trial.x, trial.y, '#ff886d', 16);
      delete trial.beat;
      trial.next = state.time + 0.34;
    }
    if (!trial.beat && !(trial.next > state.time)) {
      trial.x = player.x;
      trial.y = player.y;
      trial.beat = state.time + 1.35;
    }
  }
  const at = noteAt(post, trial.note);
  if (separation(player, at) > noteRadius) return;
  if (trial.index === 0 && !(player.dashCd > 0.38)) return;
  if (trial.index === 1 && !(player.jumpT > 0.06)) return;
  burst(at.x, at.y, '#fff4a0', 22);
  if (++trial.note < post.steps.length) {
    // Each note leaves a warning behind. A new note always gives a fresh window to move.
    trial.x = at.x;
    trial.y = at.y;
    trial.beat = state.time + 1.35;
    gameSfx('loot');
    return;
  }
  delete player.flightTest;
  f.feathers++;
  gameSfx('victory');
  if (f.feathers === 3) {
    grantPattern(keepsake, 'Rare');
    toast('RARE NECKLACE · ' + keepsake.name.toUpperCase());
  } else toast('FEATHER RECOVERED · ' + f.feathers + ' / 3');
  gainXp(12);
}
function depart(f, w) {
  f.left = true;
  delete player.flightTest;
  const p = progress();
  if (!p.waypoints.includes('city')) p.waypoints.push('city');
  // A player who rode straight out still gets Sorrel's introduction. Earlier tasks stay available.
  const road = BOOK.find((q) => q.prologue && q.opens && (q.homeland || 'ember') === w.home);
  if (road && !p.war?.side) accept(road);
  burst(player.x, player.y, w.light, 45);
  gameSfx('spiritRise');
  toast('HEARTHMERE · WAYSTONE ATTUNED');
}
export function tickFirstFlight(dt) {
  const f = progress().firstFlight;
  if (!f || f.left) return;
  const w = dawnWard(campaignHome());
  if (!w) return;
  const g = w.gate,
    d = (player.y - g.y) * w.dir;
  const inArch = Math.abs(player.x - g.x) < 116 && Math.abs(d) < 135;
  if (inArch && d > 0 && player.inDawnGate && !player.alt) {
    delete player.inDawnGate;
    return depart(f, w);
  }
  if (inArch && d <= 0 && !player.alt) player.inDawnGate = true;
  else if (!inArch && player.inDawnGate) delete player.inDawnGate;
  if (player.flightTest) practice(f, w);
  if (player.hp < player.max && separation(player, w.fire) < 185 && !engaged()) receiveHealing(player.max * dt * 0.08);
  if (f.hidden || !insideWard(w, player)) return;
  if (!f.moved && Math.hypot(player.x - f.x, player.y - f.y) >= 34) f.moved = true;
  if (!f.primary && state.skillCooldowns[0] > 0) f.primary = true;
  if (!f.power && state.skillCooldowns.some((cd, i) => i > 0 && cd > 0)) f.power = true;
}
