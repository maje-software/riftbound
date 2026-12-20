// Contoured hilltops, stepped valleys and broad climbing shoulders shared by terrain physics and scenery.
import { DEEP, SKY, far } from '../core/constants.js';
import { terrainSmooth as smooth } from '../core/math.js';
import { west } from './tide.js';

// The first two radii describe the flat interior, not the entire hill. The last
// two angles are the rotation and the bearing of the gentle approach in degrees.
// Later contours cut into earlier ones, leaving several levels of ground between them.
export const terraces = [];
function bench(name, x, y, rx, ry, level, rotation, approach, width = 330) {
  const angle = (rotation * Math.PI) / 180;
  terraces.push({
    name,
    x,
    y,
    rx,
    ry,
    level,
    width,
    angle,
    ramp: (approach * Math.PI) / 180 - angle,
    cos: Math.cos(angle),
    sin: Math.sin(angle),
    seed: 0.0131 * x + 0.0073 * y,
    layer: y >= DEEP ? 2 : y >= SKY ? 1 : 0,
    kind: level < 43 ? 'basin' : level >= 112 ? 'summit' : 'shelf',
    radius: Math.max(rx, ry) * 1.22 + width * 2.15,
  });
}

// A seven-eighths circle of steeper apron, easing to a fan-shaped incline on one side.
// Keep the waviness identical on the inner and outer edge so the slope never doubles back.
function lip(t, a) {
  const u = Math.cos(a) / t.rx,
    v = Math.sin(a) / t.ry;
  return (
    (1 + 0.098 * Math.sin(3 * a + t.seed) + 0.059 * Math.cos(5 * a - t.seed) + 0.035 * Math.sin(8 * a + 2 * t.seed)) /
    Math.hypot(u, v)
  );
}
function apron(t, a) {
  const access = Math.max(0, Math.cos(a - t.ramp));
  return t.width * (1 + 0.14 * Math.cos(4 * a + t.seed) + access ** 10);
}
// a is measured in local radians. f=0 is the level lip, f=1 is the toe.
export function terracePoint(t, a, f = 0.5) {
  const r = lip(t, a) + f * apron(t, a),
    theta = a + t.angle;
  return { x: t.x + r * Math.cos(theta), y: t.y + r * Math.sin(theta) };
}
export function terraceWeight(t, x, y) {
  const dx = x - t.x,
    dy = y - t.y,
    d = Math.hypot(dx, dy);
  if (d >= t.radius) return 0;
  if (d <= 0.8 * Math.min(t.rx, t.ry)) return 1;
  const a = Math.atan2(dy * t.cos - dx * t.sin, dx * t.cos + dy * t.sin);
  return 1 - smooth(0, apron(t, a), d - lip(t, a));
}

// Salt marsh, the forests above Emberwatch and the terraces north of Hearthmere.
// The starter camp stands partway up the western slope, looking across a lower meadow.
bench('Saltmarsh', 2900, 6780, 1075, 622, 17, -23, 2);
bench('Barley Lea', 6120, 10700, 1655, 966, 87, -12, 155);
bench('The Lambing Fields', 6080, 12560, 1117, 613, 24, 30, 5);
bench('Orchard Hill', 4600, 21500, 1562, 916, 96, -8, -12);
bench('Hollowroot Vale', 6440, 7720, 1646, 848, 20, 24, 66);
bench('Sunward Pastures', 7620, 5700, 1747, 848, 83, -14, 114);
bench('Briar Heights', 11200, 7400, 2268, 1680, 99, -8, 158);
bench('Oakheart', 12060, 6420, 1033, 684, 144, -25, 178, 259);
bench('The Amber Hollow', 13080, 12100, 3024, 1226, 24, -16, 180, 410);
bench('The Heron Bank', 9500, 17480, 1932, 734, 92, 18, -40);
bench('Moonglass Downs', 17720, 14480, 3060, 1860, 102, 15, 154);
bench('The Crystal Bowl', 16920, 14440, 1116, 701, 38, -24, -125, 269);
bench('East Tor', 18720, 14060, 622, 517, 144, 15, 55, 240);
bench('Frostfire Shelf', 11120, 3300, 3511, 1277, 98, 2, 17);
bench('Cold Forge', 10200, 2920, 1361, 706, 148, -9, 25, 256);
bench('The Thaw', 15400, 7060, 806, 2150, 24, 22, 95);

// Crater rims above the Cinder Sea. The narrow western valley empties towards the inlet.
bench('Furnace Table', 8440, 24200, 2621, 1546, 112, -6, 167);
bench('The Sluice', 8560, 24000, 643, 1243, 42, 32, 106);
bench('Black Crucible', 12860, 29540, 3528, 2218, 105, -21, 35, 420);
bench('Caldera', 12000, 29960, 1524, 1176, 21, -34, -14, 467);
bench('Kiln Crown', 15340, 28460, 840, 1428, 148, -20, 165, 264);
bench('Obsidian Ridge', 18120, 27660, 1907, 1368, 114, 16, -36);

// Two very different sides of the Gloamspine. The valley below Nightgate splits around
// a black island of high ground. There is still a continuous path to each wardstone.
bench('Gloam Crown', 31100, 4660, 1714, 1075, 138, -22, 113);
bench('The Jousting Field', far(7750), far(2550), 640, 600, 83, -16, 143);
bench('Violet Fells', 26120, 15360, 2050, 1949, 106, 22, 161);
bench('Mourning Hill', 26800, 14480, 828, 991, 145, 20, 30, 255);
bench('The March Road', 29220, 18860, 1294, 2436, 24, 18, -58);
bench('Twilit Tor', 33040, 20160, 1613, 1320, 132, 18, 39);
bench('Drowned Court', 28200, 27500, 1999, 2839, 31, -11, 50);
bench('The Widow’s Stair', 30940, 25500, 1361, 1566, 116, 17, 93);
bench('Throne Rock', 28760, 28440, 848, 650, 102, -34, 63, 333);

// The glacial tongue narrows between two high snowfields.
bench('North Icefall', 39860, 5760, 1882, 3192, 103, 23, 170);
bench('Frostspire Shoulder', 40620, 10460, 2117, 1747, 139, -21, 160);
bench('White Furrow', 38680, 16740, 2016, 1218, 17, -20, 47, 450);
bench('The Long Glacier', 40500, 21080, 1966, 2184, 121, -26, -100, 440);
bench('Blue Shelf', 37400, 26940, 2990, 1781, 88, 23, 12);
bench('Snowblind Hollow', 37980, 27120, 1260, 739, 20, 20, 145);
bench('Crown of Rime', 40140, 30180, 1831, 1184, 146, -23, 185, 460);

// The Luminous Mycelium. Low wet ground between raised root mats.
bench('The Luminous Fan', 49000, 12860, 2705, 2134, 101, -12, 90);
bench('The Puffball', 50040, 12360, 1100, 790, 141, 21, 174, 252);
bench('The Fen', 48060, 18400, 2436, 1042, 13, -14, 56);
bench('The Old Root', 48880, 23160, 3511, 1747, 98, -20, 16);
bench('The Blue Pool', 50520, 22600, 1243, 895, 18, -17, 30);
bench('Fungal Knoll', 47580, 23260, 867, 875, 142, 41, 111, 293);
bench('Lower Dell', 46660, 29100, 1352, 2453, 22, -14, 55);
bench('Wisp Heights', 51020, 30480, 1823, 2671, 117, -21, -28);

// Inland salt pans, sandstone tables and the chalk peninsulas.
bench('Shard Table', 56900, 9760, 2974, 2503, 109, 14, 166);
bench('Sun Lens', 57200, 9060, 2220, 857, 148, -42, 130, 267);
bench('Salt Mirrors', 55700, 16440, 3024, 1525, 14, -21, 117, 423);
bench('Ochre Rise', 56660, 21980, 2923, 2688, 97, 7, 188);
bench('The Split Mesa', 58240, 22840, 1140, 1080, 147, -17, 112, 275);
bench('Sunken Well', 55700, 21800, 910, 2090, 31, 22, -60, 264);
bench('The Last March', 67080, 12660, 2402, 1638, 97, -23, 62);
bench('The Grave Flats', 69480, 15180, 1650, 1201, 19, -28, -153);
bench('Ossuary Terrace', 65240, 20500, 1189, 995, 111, -31, 48);
bench('Ivory Plain', 65500, 25660, 2772, 1243, 28, 15, -48);
bench('The White Fang', 69460, 29120, 1361, 1949, 135, -25, 87, 465);

// The five southern homelands. The narrow Crooked Claw flattens at its causeway.
bench('Gullrest Bluff', 6060, 40700, 1898, 996, 97, -7, 11);
bench('Ashfall Heights', 16060, 35080, 2503, 1663, 113, -16, 133);
bench('Red Quarry', 13880, 40800, 1142, 1546, 17, 23, 45);
bench('The Cinder Banks', 15880, 44180, 1714, 907, 114, -17, 160);
bench('Lower Cairns', 24800, 37700, 1179, 3108, 27, 29, -50);
bench('Winter Stair', 29340, 36580, 2688, 1932, 110, -18, 163);
bench('The High Tomb', 28280, 35500, 1107, 739, 148, 6, 46, 271);
bench('Thornwater', 39540, 34560, 2453, 1530, 105, -9, 153);
bench('The Green Hollow', 38640, 40360, 1949, 2436, 16, -20, 78);
bench('The Old Grove', 40920, 44180, 2335, 1042, 100, -5, -59);
bench('Claw Ridge', 52000, 42480, 1495, 558, 103, 25, 4, 280);

// Vesperra. Rocky headlands give way to a low, winding strait through Saltpine Vale.
bench('The Honeycomb Heights', west + 5880, 11100, 1655, 1156, 95, -10, 161);
bench('The Kites', west + 8640, 9080, 827, 969, 138, 23, 162, 264);
bench('Low Saltpine', west + 8840, 14300, 1369, 998, 13, -37, 133);
bench('The Coral Steps', west + 12220, 11880, 1371, 916, 113, -14, -21);
bench('Ember Bowl', west + 13080, 12500, 576, 474, 35, 42, 122, 267);
bench('The Greyhook', west + 16460, 10760, 825, 966, 102, -17, -159, 263);

// Low saddles and outlying knobs flank the broader old terraces. Keep the newer
// steps at walking scale, so a high shelf can still be climbed in one short run.
bench('Curlew Hill', 2120, 12950, 524, 705, 122, 16, 36);
bench('The Bent Sickle', 4580, 12320, 584, 981, 131, 8, 160);
bench('The Rooftree', 10900, 11780, 680, 794, 126, -30, 72);
bench('Hammer Vale', 15120, 3660, 605, 664, 19, -33, 140);
bench('The Moonlit Stair', 18420, 18280, 847, 610, 133, 23, -154);
bench('The Heron’s Nest', 11410, 18120, 753, 625, 139, -48, 20);
bench('Crucible Spit', 5610, 29320, 772, 620, 122, 20, 73);
bench('The Lower Kilns', 17660, 31020, 1140, 850, 20, -31, 73);
bench('Scorched Landing', 11900, 25980, 840, 680, 139, 20, -120);
bench('Tower of Ash', 17950, 37310, 850, 752, 129, 15, 147);
bench('Redpine Bowl', 15400, 45620, 590, 920, 22, 11, 164);
bench('Crow Step', 25620, 21250, 520, 680, 141, 13, 155);
bench('The Hanging Vale', 31050, 8680, 710, 1060, 28, -49, -90);
bench('The Mourner', 30410, 27900, 639, 963, 145, -20, -113);
bench('Veil of Sleet', 40940, 13570, 882, 641, 24, 18, -108);
bench('Pale Stair', 37560, 12100, 680, 813, 144, -29, 4);
bench('Blue Cairns', 40960, 27090, 638, 971, 141, 24, 196);
bench('Sleepy Moss', 46520, 16330, 901, 778, 134, -15, 42);
bench('Pore Lake', 52150, 13780, 707, 980, 12, -8, 168);
bench('Orange Bracket', 48750, 32020, 677, 943, 144, 23, 28);
bench('Mirror Falls', 56000, 11710, 483, 876, 22, -21, 32);
// In the standalone trial, keep the Mirror court level and its encircling ledge just to the north.
bench('Sundown Perch', 58100, 17400, 886, 540, 137, 8, -154);
bench('Salt Chalice', 57450, 29310, 687, 543, 125, 20, 74);
bench('The Graven Peak', 63520, 13290, 663, 1050, 135, -25, 40);
bench('Dusty Shoulder', 67600, 26340, 613, 993, 141, -36, 176);
bench('Foam Spire', 4400, 40570, 539, 641, 140, -17, -84);
bench('High Moor', 24360, 44670, 644, 1180, 135, 25, -68);
bench('Twin Tombs', 33160, 36640, 812, 1004, 147, 34, -140);
bench('Briar Crack', 43250, 36380, 627, 957, 21, -19, 50);
bench('The Stag', 39910, 39630, 614, 682, 140, 10, 18);
bench('Russet Hill', 55180, 45400, 530, 396, 137, -27, -120);
bench('The Gull’s Nest', west + 5000, 10700, 521, 485, 145, -26, 4);
bench('Brine Bluff', west + 9500, 15120, 659, 481, 138, -13, -160);
bench('The Scarred Cheek', west + 14420, 11420, 620, 505, 147, 23, 135);

// Only charted halls get fixed profiles. The other islands and grottoes move with each seed.
bench('Aeris Terrace', far(10550) - 145, SKY + far(4550) - 57, 161, 175, 122, 0, 0, 225);
bench('Copper Landing', far(4800) - 170, DEEP + far(4200) - 112, 247, 208, 115, -17, 12, 240);
bench('Reservoir Floor', far(6500), DEEP + far(3750), 403, 320, 8, -24, -154, 217);
bench('High Altar', far(9250) + 147, DEEP + far(4050) - 99, 305, 206, 118, 11, 95, 245);
bench('The Sunless Bowl', far(6300), DEEP + far(6100), 291, 212, 16, 30, 36, 267);
bench('The Crystal Choir', far(15500), DEEP + far(6000) - 115, 319, 176, 110, -15, 125, 205);
