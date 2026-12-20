// Everybody one can talk to, with their places on the map. What they say about tasks: quests/book/. Their looks: render/people.js.
import { provinceCitizens } from '../world/provinces.js';
import { palaces } from '../world/palaces.js';
import { ISLANDERS } from './cast/vesperra.js';
import { DAWNHOLD } from './cast/dawnhold.js';
import { VEILSPIRE } from './cast/veilspire.js';
import { WANDERERS } from './cast/wanderers.js';
import { HOMELANDERS } from './cast/homelands.js';
import { strongholdOf } from '../world/strongholds.js';

const settle = (side, cast) =>
  cast.map((p) => ({ ...p, side, ...(p.job === 'commander' ? palaces[side].throne : strongholdOf(side).at(p.x, p.y)) }));
export const people = [
  ...settle('sun', DAWNHOLD),
  ...settle('moon', VEILSPIRE),
  ...WANDERERS,
  ...HOMELANDERS,
  ...ISLANDERS,
  ...provinceCitizens.map(({ side, ...npc }) => ({ ...npc, provinceSide: side, lines: [[npc.line]] })),
];
export const secrets = people.filter((p) => p.secret);
const byId = new Map(people.map((p) => [p.id, p]));
export const personById = (id) => byId.get(id);
// The old townspeople (world/city.js and the Keep) have a name, a role and one line.
export const townPerson = (n) =>
  byId.get('town ' + n.name) ??
  (byId.set('town ' + n.name, {
    ...n,
    id: 'town ' + n.name,
    title: n.role || '',
    small: n.role === 'Child',
    voice: n.role === 'Child' ? 'child' : ['man', 'woman', 'man-old', 'woman-low'][n.name.length % 4],
    lines: [[n.line]],
  }),
  byId.get('town ' + n.name));
