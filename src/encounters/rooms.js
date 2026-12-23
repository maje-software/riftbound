// What the three small dungeons share (belfry, warren, works): who is inside, the way in and out, how a larger party makes its
// enemies tougher, and the boss bar. The bosses and their blows stand in the files of the dungeons.
import { pocketAt } from '../core/constants.js';
import { toast } from '../core/events.js';
import { count } from '../core/math.js';
import { asPlayer, player, slots } from '../core/state.js';
import { teleportTo } from '../player/teleport.js';
import { encounterActive, fightBusyToast } from './rules.js';

export const near = (o, d, p = player) => Math.hypot(p.x - o.x, p.y - o.y) < d;
// What the body of boss e does during an attack, for the one who paints it (render/vaultMotion.js), also on guests.
// fresh: the warnings that the attack put down; beats.hits are the seconds until each of them lands.
// how: { lock } it stands still so long, { flight } it is in the air so long (dive: head first), or { delay } it walks on and
// attacks again after so long. beam: its blow goes on until the lock ends.
export function setBeats(e, fresh, how) {
  e.beats = { ...how, hits: [...new Set(fresh.map((h) => h.wait ?? h.delay))].sort((a, b) => a - b) };
}
// id: the pocket (core/constants.js) and the fight's own id. run: its state ({ mode, level, scale }). reset(): back to 'idle'.
export function dungeonOf(id, run, reset) {
  const inside = (p = player) => pocketAt(p.x, p.y) === id,
    party = () => slots.filter((s) => inside(s.avatar) && !s.sim.dead),
    empty = () => !slots.some((s) => inside(s.avatar));
  return {
    inside,
    party, // the living ones
    empty,
    each(fn) {
      for (const s of party()) asPlayer(s, fn);
    },
    // The current player goes in. The first one starts the run in mode `first`.
    enter(at, first, text) {
      if (run.mode === 'cleared') return toast('WAIT FOR THE PARTY TO LEAVE');
      if (encounterActive(id)) return fightBusyToast();
      if (run.mode === 'idle') {
        reset();
        run.mode = first;
      }
      teleportTo(at.x, at.y);
      toast(text);
    },
    leave(x, y) {
      teleportTo(x, y);
      if (empty()) reset();
    },
    // Its level is the average of those who fight, up to `top`.
    measure(group, top) {
      run.level = Math.min(top, Math.round(group.reduce((sum, s) => sum + s.avatar.level, 0) / group.length));
      run.scale = 1 + 0.64 * (group.length - 1);
    },
    // One bar for all who fight in a room: `list` of the `many` that were there at the start.
    bar(title, room, list, many) {
      const hp = list.reduce((sum, e) => sum + e.hp, 0);
      return { title, status: `${room} · ${count(hp)} HP`, share: hp / (list[0].max * many) };
    },
  };
}
