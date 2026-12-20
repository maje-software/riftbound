// The two royal residences. Furniture, visitors and the city map all use the same room plans.
import { OVERWORLD_WIDTH } from '../core/constants.js';

// The central avenue can carry a party abreast all the way from the entrance to the sovereign.
// Prop widths and depths are half-extents at the base. The painted sprite can extend above them.
function residence(side) {
  const sun = side === 'sun',
    x = OVERWORLD_WIDTH + 2400,
    y = sun ? 27000 : 31800,
    width = sun ? 1160 : 1120,
    height = sun ? 664 : 728,
    point = (u, v) => ({ x: x + u, y: y + v }),
    rooms = [],
    features = [],
    props = [],
    court = [];
  function chamber(name, u, v) {
    rooms.push({ name, ...point(u, v) });
  }
  function prop(kind, u, v, w, d, variant = 0) {
    props.push({ kind, ...point(u, v), w, d, variant });
  }
  function exhibit(id, name, u, v, text) {
    features.push({ id, name, ...point(u, v), text });
  }
  function citizen(job, u, v, style = 0) {
    court.push({ job, ...point(u, v), style, index: court.length });
  }
  const seat = -height + 196;
  const exit = point(0, height - 59);
  prop('throne', 0, seat - 93, 82, 34);
  for (const s of [-1, 1]) {
    prop('banner', 223 * s, -height + 80, 35, 19, s);
    prop('brazier', 166 * s, seat + 17, 23, 16);
    prop('brazier', 171 * s, height - 88, 23, 16);
    citizen('sentinel', 124 * s, seat + 117);
    citizen('sentinel', 122 * s, height - 157);
    citizen('courtier', s * (sun ? 239 : 158), seat + 226, s + 2);
    citizen('courtier', s * (sun ? 211 : 123), seat + 247, s + 3);
  }
  if (sun) {
    chamber('The Stag Stair', 0, seat);
    chamber('Processional Hall', 0, 243);
    chamber('War Cabinet', -830, -231);
    chamber('The Winter Table', -830, 287);
    chamber('The Granary Chapel', 830, -286);
    chamber('Hall of Harvests', 830, 382);
    for (const s of [-1, 1]) {
      for (const v of [-436, -142, 168, 469]) {
        prop('column', 344 * s, v, 45, 27, s);
        prop('lamp', 408 * s, v + 3, 15, 12);
      }
      for (const v of [-605, -124, 53, 517]) prop('orange', 1083 * s, v, 30, 24, v > 0 ? 1 : 0);
      for (const v of [-535, 554]) prop('orange', 480 * s, v, 30, 24, 1);
      prop('screen', s * 908, 0, 201, 26, s);
      prop('armour', s * 676, -2, 19, 16, s);
      prop('armour', s * 599, -2, 19, 16, s);
      prop('shelf', s * 892, -624, 134, 30, s);
      prop('shelf', s * 604, -624, 117, 30, -s);
      prop('settee', s * 657, 580, 87, 20);
      prop('settee', s * 924, 580, 87, 20);
      prop('lamp', s * 792, 586, 15, 13);
      citizen('sentinel', s * 521, -329);
      citizen('courtier', s * 267, 334, s + 1);
      citizen('courtier', s * 233, 352, s + 2);
    }
    prop('chart', -807, -351, 149, 67);
    prop('chest', -970, -186, 50, 22);
    prop('chest', -636, -186, 50, 22);
    citizen('clerk', -884, -250);
    citizen('officer', -1017, -326, 1);
    citizen('officer', -597, -353);
    exhibit(
      'levy',
      'The barley levy',
      -807,
      -234,
      'Each brass sheaf stands for a cartload of grain. Someone has pushed three of them back across the border. Beneath the map, in Edda’s hand, it says, “Those farms lost their roofs. Leave them the seed.”',
    );
    for (const v of [188, 386]) prop('feast', -804, v, 204, 43, v === 188 ? 1 : 0);
    citizen('courtier', -919, 277, 4);
    citizen('courtier', -850, 273, 1);
    citizen('server', -1072, 344);
    citizen('server', -546, 218, 2);
    exhibit(
      'feast',
      'Two empty places',
      -778,
      470,
      'The silver at the head of the table is set for two children. The handles are scratched with tiny pictures of horses. The steward polishes them every night.',
    );
    prop('reliquary', 811, -414, 102, 38);
    for (const u of [635, 987]) prop('lamp', u, -392, 15, 13);
    for (const v of [-238, -134]) for (const u of [654, 967]) prop('pew', u, v, 78, 23);
    citizen('clerk', 984, -293, 1);
    exhibit(
      'grain',
      'The first harvest',
      811,
      -326,
      'A handful of blackened barley rests in a golden case. The plaque names each family who helped bring the harvest in after the field split.',
    );
    prop('harp', 817, 295, 65, 33);
    prop('orange', 612, 168, 30, 24, 1);
    prop('orange', 1018, 321, 30, 24);
    citizen('musician', 731, 349);
    citizen('courtier', 566, 421, 3);
    citizen('courtier', 629, 422, 4);
    exhibit(
      'strings',
      'The queen’s harp',
      831,
      373,
      'One of the strings is fishing line. A note tucked behind the soundboard reads, “It held for the coronation. I’m leaving it.”',
    );
  } else {
    chamber('The Pearl Canopy', 0, seat);
    chamber('Moonwater Gallery', 0, 296);
    chamber('The Letter Room', -770, -272);
    chamber('The Star Chamber', 759, -217);
    chamber('Orchid Court', -770, 479);
    chamber('The Listening Room', 759, 381);
    for (const s of [-1, 1]) {
      for (const v of [-564, -252, 253, 575]) {
        prop('spire', 386 * s, v, 36, 24, s);
        if (Math.abs(v) > 500) prop('lotus', 474 * s, v + 4, 27, 20, 1);
        else prop('lamp', 471 * s, v + 8, 15, 12);
      }
      for (const v of [-377, 377]) {
        prop('rill', 257 * s, v, 51, 193, s);
        for (const end of [-1, 1]) prop('lotus', 257 * s, v + end * 214, 28, 21, Math.sign(v) === end ? 2 : 0);
      }
      for (const v of [-629, -54, 68, 598]) prop('lotus', 1040 * s, v, 32, 24, v < 0 ? 0 : 1);
      prop('screen', s * 852, 0, 206, 26, s);
      prop('lamp', s * 594, 2, 15, 12);
      prop('shelf', s * 875, -685, 120, 28, s);
      prop('shelf', s * 599, -685, 117, 28, -s);
      prop('settee', s * 693, 622, 86, 21);
      prop('settee', s * 907, 622, 86, 21);
      citizen('sentinel', s * 507, -418);
      citizen('courtier', s * 277, 41, s + 1);
      citizen('courtier', s * 311, 58, s + 2);
    }
    prop('mail', -765, -390, 144, 54);
    prop('chest', -967, -188, 49, 22);
    prop('chest', -795, -188, 49, 22);
    prop('chest', -620, -188, 49, 22);
    citizen('clerk', -941, -340);
    citizen('clerk', -677, -300, 2);
    citizen('server', -530, -212, 1);
    exhibit(
      'wax',
      'The unsent letters',
      -765,
      -284,
      'Small envelopes fill the pigeonholes, all addressed to the same woman. Her son brings one every winter. He still hasn’t decided which of her two married names she’d prefer.',
    );
    prop('orrery', 767, -345, 98, 67);
    for (const u of [584, 941]) prop('lamp', u, -226, 15, 12);
    citizen('clerk', 624, -412, 1);
    citizen('courtier', 960, -347, 2);
    exhibit(
      'orrery',
      'The wandering moon',
      767,
      -227,
      'The blue pearl takes a month to circle the brass earth. Tonight it passes over a little silver house. Its roof opens and a moth climbs out.',
    );
    prop('fountain', -783, 330, 142, 95);
    for (const v of [178, 484]) for (const u of [-963, -595]) prop('lotus', u, v, 29, 22, v > 200 ? 1 : 0);
    citizen('courtier', -997, 334, 4);
    citizen('courtier', -521, 411, 1);
    exhibit(
      'pool',
      'The wishing pool',
      -783,
      475,
      'Hundreds of folded paper boats drift between the lilies. Each bears a name on the underside. One has reached the rim and a gardener gently pushes it back into the current.',
    );
    prop('harp', 769, 291, 65, 33);
    for (const u of [575, 963]) {
      prop('lamp', u, 223, 15, 12);
      prop('settee', u, 449, 85, 22);
    }
    citizen('musician', 685, 350);
    citizen('courtier', 873, 359, 3);
    citizen('courtier', 928, 359, 1);
    exhibit(
      'music',
      'The silent string',
      772,
      371,
      'A scrap of violet ribbon is tied around the lowest string. When the harpist lifts it away, the sound travels under the floor and stirs the water in the next room.',
    );
  }
  return {
    side,
    x,
    y,
    width,
    height,
    bounds: { left: x - width, right: x + width, top: y - height, bottom: y + height },
    spawn: point(0, height - 180),
    exit,
    throne: point(0, seat),
    rooms,
    features,
    props,
    court,
  };
}
export const palaces = { sun: residence('sun'), moon: residence('moon') };
export function palaceSolid(side, x, y, r = 14) {
  const { bounds: b, props } = palaces[side];
  if (x - r < b.left || x + r > b.right || y - r < b.top || y + r > b.bottom) return true;
  for (const p of props) if (Math.abs(x - p.x) < p.w + r && Math.abs(y - p.y) < p.d + r) return true;
  return false;
}
