// How the two mythic bosses, Hemon and Orryx, are fitted to the party that calls them.

import { CLASS_DEFS, validClass } from '../player/classes.js';

// health at level 55, perLevel for up to 30 levels more, perFriend for each further hero. power: how much of it a hero brings to
// bear in such a fight, by duty (whoever fights up close runs back from shelter, a healer strikes softly); the armour allows for
// the average of the party. Taken once, at the pull: a friend who falls must never soften it.
export function fitted(team, { health, perLevel, perFriend, power }) {
  const level = Math.max(55, ...team.map((s) => s.avatar.level)),
    average = team.reduce((sum, s) => sum + power[CLASS_DEFS[validClass(s.avatar.classId)].duty], 0) / team.length;
  return {
    hp: Math.round((health + Math.min(30, level - 55) * perLevel) * (1 + perFriend * (team.length - 1))),
    armour: 1 / (1 + Math.sqrt(Math.min(69, level - 10)) * average),
  };
}
