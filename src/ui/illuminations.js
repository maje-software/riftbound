// Hand-drawn miniatures shared by class seals, specialisations, gear, and character creation.
const ink = '#120f20',
  light = '#fff8d6',
  pale = '#c4fbff',
  gold = '#ffc363',
  white = '#fff';
const p = (d, c = 'url(#lit)', edge = ink, w = 2.1) =>
  '<path d="' + d + '" fill="' + c + '" fill-rule="evenodd" stroke="' + edge + '" stroke-width="' + w + '"/>';
const shade = (d, c) => p(d, c, 'none', 0);
const line = (d, c = light, w = 2) => p(d, 'none', c, w);
const orb = (x, y, r, c = 'url(#lit)', edge = 'none', w = 2) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" stroke="' + edge + '" stroke-width="' + w + '"/>';
const at = (x, y, k, art, angle = 0) =>
  '<g transform="translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + k + ') translate(-32 -32)">' + art + '</g>';
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const pair = (art) => art + '<g transform="translate(64 0) scale(-1 1)">' + art + '</g>';
const stars = shade('M16 11L18 17L23 19L18 21L16 26L14 21L9 19L14 17ZM43 45L44 49L48 50L44 52L43 55L41 52L38 50L41 49Z', light);
const spark = shade('M32 4L38 24L59 32L38 38L32 58L26 39L5 32L26 26Z', light);
const jewel =
  p('M32 9L50 30L32 57L14 30Z') +
  shade('M32 10L27 30L32 55L15 30Z', pale) +
  shade('M49 30L28 30L32 55Z', '#30165480') +
  line('M20 29L31 16M29 30H39');
const drop =
  p('M34 5C29 19 11 31 13 43C18 68 55 60 52 37C50 27 37 18 34 5Z') +
  shade('M19 44C38 59 49 37 39 22C65 51 26 69 19 44Z', '#870b45') +
  line('M21 39Q21 33 29 26', white, 4);
const heart =
  p('M32 57Q2 36 6 22C10 8 23 6 32 20C44 4 61 13 58 27Q54 43 32 57Z') +
  shade('M32 54Q46 34 53 19Q61 31 32 54Z', '#790d44') +
  line('M13 25Q15 15 22 18', light, 4);
const blade =
  p('M5 55L22 37L27 42L10 60Z', '#774038') +
  p('M20 36L44 8L59 5L57 20L29 45Z', 'url(#steel)') +
  shade('M58 7L26 39L29 44L56 19Z', '#65769f') +
  p('M10 32L19 33L32 45L33 55L24 49L14 42Z', gold) +
  orb(22, 42, 4, 'url(#lit)', ink, 1.4) +
  line('M28 34L49 12');
const shield =
  p('M32 5L56 13Q58 43 32 59Q6 43 8 13Z', gold) +
  p('M32 12L50 18Q50 40 32 51Q14 39 14 18Z') +
  shade('M32 13L49 18Q49 37 32 50Z', '#180d4266') +
  line('M19 25L19 20L29 16');
const skull =
  p('M15 41C-10 -4 74 -7 49 41L43 45L41 56L23 56L21 45Z', '#f3e3bd') +
  shade('M12 25L25 35L22 44L17 39ZM52 20L39 35L44 44L48 40Z', '#afa788') +
  pair(p('M12 25L28 32Q23 45 13 36Z', ink) + orb(20, 33, 3, 'url(#lit)')) +
  shade('M28 43L32 35L36 43ZM26 56L28 46L29 56ZM34 56L36 46L38 56Z', ink) +
  line('M17 20Q21 13 30 13', white, 4);
const bolt = p('M40 3L12 34L27 34L20 60L53 24L37 24Z') + shade('M38 6L18 31L31 31L25 50L39 26L31 26Z', light);
const arrow =
  p('M4 60L9 46L18 42L48 12L52 16L21 46L17 56Z', gold) +
  p('M57 6L52 31L43 21L32 14Z', 'url(#steel)') +
  shade('M55 8L43 21L51 28Z', '#64799c') +
  p('M9 42L21 38L23 47L17 57L15 49L4 50Z') +
  line('M18 46L44 20', light, 2.4);
const knives = pair(at(31, 32, 0.83, blade, 8));
const wolf =
  pair(p('M32 17L21 18L7 5L10 33L6 40L15 40L32 59Z')) +
  shade('M32 19L38 40L32 53L26 39Z', '#eaf7d9') +
  pair(p('M13 25L29 32L25 39L17 36Z', ink) + line('M17 30L23 33', '#e7ffa3', 2.7)) +
  p('M24 45H40L32 53Z', ink);
const leaf =
  p('M10 52Q5 18 33 15L55 5Q62 51 19 52L6 60Z') +
  shade('M15 48L52 11Q58 43 15 48Z', '#13575a') +
  line('M10 54L46 18M22 42V31M30 34L44 32', light, 2.8);
const blast =
  shade('M3 53L17 33L8 20L25 27L32 6L38 27L55 16L47 35L62 53L33 46Z', 'url(#lit)') +
  shade('M14 49L24 37L18 29L28 34L34 18L36 34L49 29L41 37L51 48L32 43Z', white);
const flames =
  p('M34 3Q34 21 46 25L47 13C75 54 29 69 15 51Q5 39 13 26L21 34Q19 19 34 3Z') +
  shade('M30 55Q14 50 26 35L28 41L35 24Q53 53 30 55Z', light);
const wave =
  p('M2 40Q21 5 41 9Q62 12 56 35Q50 20 38 27Q25 40 45 44L60 40Q46 67 9 50L34 52Z') +
  line('M15 34Q35 6 50 20M18 42Q25 33 26 32', light, 3);
const scroll =
  p('M11 14L17 5H56L50 14L46 51L40 59H6L12 47Z', '#f1d7a0') + line('M12 14H50M12 47H45', '#713d21', 3) + at(30, 30, 0.55, bolt);
const hammer =
  p('M6 55L34 24L41 30L12 61Z', '#89472a') +
  p('M13 19L27 4L58 32L45 47Z', 'url(#steel)') +
  p('M14 11L20 5L49 31L43 37Z', gold) +
  at(36, 24, 0.52, jewel);
const boltOrb =
  orb(38, 25, 21, 'url(#lit)', ink) +
  orb(39, 24, 11, white) +
  line('M19 24Q-3 53 26 47Q53 40 59 18', pale, 3) +
  line('M28 29L5 56M35 32L16 59', light, 3) +
  at(54, 10, 0.28, spark);
const snowflake =
  repeat(3, (i) =>
    at(
      32,
      32,
      1,
      p('M32 3L37 18L36 44L32 61L27 44L27 19Z') + line('M32 9V55M22 14L32 22L42 14M22 50L32 42L42 50', pale, 2.6),
      60 * i,
    ),
  ) + at(32, 32, 0.6, jewel);
const comet =
  shade('M4 36L49 4L39 20L62 6L35 52L14 58Z', 'url(#lit)') +
  orb(21, 42, 17, 'url(#lit)', ink) +
  shade('M8 40L16 30L33 35L28 48L18 53Z', '#7c3424') +
  line('M9 42L17 35L28 39L39 27M18 45L14 51', gold, 3) +
  at(43, 16, 0.3, spark);
const moon =
  p('M42 4Q23 23 39 36Q48 44 60 35Q42 71 14 49Q-5 17 42 4Z') + line('M25 15Q10 30 23 42', white, 3) + at(45, 21, 0.45, spark);
const eye =
  p('M3 31Q30 0 61 31Q32 65 3 31Z', '#ebe8e1') +
  orb(32, 31, 15, 'url(#lit)', ink) +
  p('M32 18L37 32L32 44L27 32Z', ink) +
  orb(25, 26, 3, white);
const claws = repeat(3, (i) =>
  at(
    15 + i * 16,
    i === 1 ? 32 : 30,
    i === 1 ? 1 : 0.8,
    p('M19 60Q29 35 31 13L45 3Q39 41 19 60Z') + line('M23 54Q33 32 35 16', light),
  ),
);
const cross = shade('M26 15H38V26H49V38H38V49H26V38H15V26H26Z', light);
const chain =
  repeat(2, (i) =>
    at(24 + 17 * i, 40 - i * 17, 0.95, p('M15 29L30 14Q50 7 50 32L33 49Q9 55 15 29ZM23 31L34 21Q45 18 41 29L30 41Q18 45 23 31Z')),
  ) + line('M25 39L40 24', white, 3);
const crown = p('M8 14L23 26L32 7L41 26L56 14L50 47H14Z', gold) + p('M14 44L50 44V53H14Z', '#f8d984') + at(32, 36, 0.58, jewel);
const flag =
  p('M10 60L16 6L22 7L17 60Z', gold) +
  p('M20 9Q37 18 58 9L51 22L55 36Q41 45 18 36Z') +
  line('M23 33Q35 39 49 34', gold) +
  at(35, 25, 0.44, spark) +
  orb(19, 6, 4, white, ink, 1);
const vortex = repeat(3, (i) => at(32, 32, 0.99, p('M32 32Q9 11 55 11Q18 -6 23 27Z'), i * 120)) + orb(32, 32, 10, white, ink);
const daggerStar =
  repeat(5, (i) => at(32 + 14 * Math.cos(i * 1.2566), 32 + 14 * Math.sin(i * 1.2566), 0.45, blade, 45 + i * 72)) +
  orb(32, 32, 6, gold, ink);
const tomb = p('M9 56L12 19Q30 -1 50 19L54 56Z', 'url(#steel)') + p('M5 50H58V58H5Z', '#696f8a') + at(30, 30, 0.69, skull);
const hood =
  p('M5 56Q6 12 32 5Q54 13 59 56L43 48L32 57L20 48Z') +
  p('M14 35L31 18L50 35L32 53Z', ink) +
  pair(line('M20 34L27 37', white, 3));
const wings = pair(p('M32 52L15 45L23 44L6 33L16 32L3 11L23 22L32 36Z', 'url(#steel)') + line('M7 15L26 34', white, 2));
const eclipse =
  pair(p('M16 9L22 20L7 15L12 34L4 47L25 45Z')) +
  orb(32, 32, 26, 'url(#lit)', ink) +
  orb(34, 28, 20, ink) +
  line('M12 41Q24 62 47 49', white, 3) +
  at(19, 15, 0.41, spark);
const tornado = repeat(3, (i) =>
  at(32, 17 + i * 14, 1 - i * 0.19, p('M4 18Q17 37 60 18L45 36Q13 47 4 18Z') + line('M10 25Q23 36 50 26', light, 2)),
);
const rain = repeat(3, (i) => at(14 + i * 17, 29 + 5 * (i % 2), 0.59, arrow, 163));
const fan = repeat(3, (i) => at(32 + (i - 1) * 12, 32, 0.74, arrow, (i - 1) * 34 - 45));
const chalice =
  p('M10 8H54Q51 33 37 37V47L49 54V58H15V54L27 47V37Q13 34 10 8Z', gold) +
  p('M15 16H49Q44 33 32 33Q18 30 15 16Z') +
  line('M12 10H51', light, 2);
const starburst = repeat(3, (i) => at(32, 32, 0.94, line('M9 49Q-4 34 40 17Q68 13 49 40Q22 64 9 49', pale, 2), 60 * i)) + spark;
const plague = at(22, 18, 0.56, skull) + at(41, 42, 0.87, wave);
const soul =
  shade('M3 60L10 29L16 37L22 8L32 18L54 3L60 38Z', 'url(#lit)') +
  at(36, 26, 0.73, skull) +
  line('M28 44L7 56M25 52L15 59', light);
const shell = shield + at(32, 30, 0.54, drop);
const reservoir = pair(at(16, 20, 0.48, drop)) + at(32, 36, 0.85, chalice);
const stream = wave + at(15, 22, 0.48, drop) + at(49, 48, 0.35, drop);
const arc = at(32, 33, 1, wave, 25) + at(34, 30, 0.76, blade);
const frenzy = heart + at(33, 32, 0.89, bolt);
const giant = pair(at(17, 29, 0.63, skull)) + at(32, 36, 0.78, hood);
const vanish = at(29, 32, 0.85, hood) + at(42, 39, 0.81, wave);
const nest = pair(at(17, 30, 0.63, wolf)) + at(32, 37, 0.72, wolf);
const briar = pair(at(19, 33, 0.72, leaf, -34)) + at(32, 25, 0.75, arrow, -45);
const talons = at(31, 31, 1.04, wings) + at(32, 26, 0.67, claws, 20) + at(32, 13, 0.58, bolt);
// Each plate reads as an action, even at hotbar scale. Metallic edges catch the spell's backlight.
const flare = (x, y, k) => at(x, y, k, spark);
const cut = shade('M-5 52Q44 54 65 -2Q66 54 -5 61Z', 'url(#lit)') + shade('M-5 53Q41 54 64 4Q49 52 -5 57Z', light);
const streaks = shade(
  'M0 36L38 32L0 16L24 26L2 4L40 26L30 0L47 24L60 1L51 27L68 18L56 36L64 45L44 42L10 66L25 45L0 49Z',
  'url(#lit)',
);
const cliff =
  shade('M0 46L15 39L26 48L34 34L47 46L59 38L64 44V64H0Z', '#150f24') +
  line('M2 48L15 41L25 49L20 54L27 65M56 64L41 53L45 48L36 40', gold, 2.4);
const crash = streaks + cliff + at(31, 26, 0.94, hammer, 164) + flare(35, 39, 0.6);
const pennant =
  p('M11 63L14 15L8 14L18 0L25 13H21L17 63Z', gold) +
  p('M19 12Q30 9 40 14T63 10L55 29L61 41Q47 48 38 43T17 42Z', '#b71b2a') +
  shade('M19 13Q33 10 44 17L38 32L40 16ZM49 17L56 15L51 40L46 42Z', '#fc5834') +
  line('M20 37Q30 35 42 40T56 39', '#ffbe4f', 2) +
  shade('M23 20L33 23L38 15L41 25L51 21L38 36Z', light) +
  line('M14 21L13 48', light);
const bastion =
  shade('M0 10L46 21L3 24L44 31L-4 40L27 42L7 58L61 39L53 18Z', 'url(#lit)') +
  line('M-2 17L37 24M1 35L29 33M-4 55L38 42', pale, 3) +
  at(41, 30, 0.94, shield, 16) +
  at(42, 31, 0.63, bolt, 9);
const warblade =
  p('M20 45L23 10L32 -3L41 10L44 45Z', 'url(#steel)') +
  shade('M32 1L38 12L40 41L32 40Z', '#485485') +
  line('M26 29L29 10', white, 2.8) +
  p('M9 34L22 36L32 31L44 36L55 34L45 47L22 47Z', gold) +
  at(32, 40, 0.42, jewel);
const arrowhead =
  p('M-6 56L32 26L23 22L63 3L48 45L41 35L5 67Z', 'url(#steel)') +
  shade('M62 5L39 30L48 39Z', '#435479') +
  line('M0 61L54 12', light, 2.6) +
  p('M8 40L27 35L33 43L23 57L22 46Z', gold) +
  flare(43, 17, 0.33);
const beast =
  pair(
    p('M32 17L24 15L6 3L10 24L2 36L11 35L6 45L20 42L32 59Z', '#564361') +
      shade('M8 7L14 23L20 18ZM8 39L20 27L31 38L22 46L19 39Z', '#cca989') +
      shade('M14 25L30 31L26 39L16 34Z', ink) +
      line('M17 30L25 34', '#ffea79', 2.5),
  ) +
  shade('M30 25L40 42L35 52L29 52L22 43Z', light) +
  p('M25 42L39 42L32 50Z', ink);
const blizzard =
  repeat(7, (i) =>
    at(32, 32, 1, p('M27 17L32 0L36 16L32 30Z', 'url(#steel)', ink, 1) + shade('M32 5L32 25L35 16Z', '#2379cc'), (i * 360) / 7),
  ) +
  at(32, 32, 0.61, jewel) +
  flare(32, 32, 0.45);
const portal =
  repeat(4, (i) =>
    at(
      32,
      32,
      1,
      shade('M10 44Q-4 8 42 6Q13 15 20 36L26 14Q19 32 29 42Z', 'url(#lit)') + line('M12 31Q13 12 36 8', pale),
      90 * i,
    ),
  ) +
  orb(32, 32, 10, ink) +
  flare(32, 32, 0.44);
const reaper =
  p('M0 55Q8 24 6 4L18 16Q31 -1 46 15L56 5L54 35L64 60Z', ink) +
  line('M6 41L11 13L19 23Q32 5 45 19L52 13L58 55', 'url(#lit)', 4) +
  at(32, 33, 0.71, skull) +
  at(32, 13, 0.52, crown);
const night = orb(34, 29, 23, '#130d26', gold, 1.6) + at(31, 32, 0.91, moon) + at(34, 34, 0.82, knives) + flare(22, 23, 0.3);
const starshield =
  pair(p('M30 10L5 4L11 22L3 20L12 36L6 36L23 51Z', 'url(#steel)')) + at(32, 33, 0.95, shield) + flare(32, 31, 0.55);
const hunt =
  p('M8 4L23 15L32 3L40 14L55 4L47 30L33 41L17 33Z', gold) +
  at(32, 37, 0.86, skull) +
  pair(line('M13 29L27 36', '#ff352f', 3.6)) +
  flare(33, 17, 0.34);
const spirit =
  pair(p('M29 58L9 40L15 37L2 21L16 24L9 5L26 16L30 31Z', 'url(#lit)')) +
  at(32, 31, 0.74, hood) +
  line('M24 34L29 37M36 37L41 34', '#af65ff', 3);
const swirl = at(32, 32, 1, cut, 175) + cut;
const set = {
  warrior: [
    at(32, 30, 1.11, blade, -5) + cut + flare(44, 37, 0.44),
    crash,
    pennant,
    wings + at(32, 36, 0.76, heart) + flare(32, 33, 0.46),
    bastion,
    streaks + cliff + at(32, 26, 1, warblade, 180) + flare(32, 49, 0.6),
    shield,
  ],
  ranger: [
    arrowhead,
    at(33, 32, 1.2, rain) + flare(32, 44, 0.34),
    beast,
    at(30, 30, 0.95, leaf, -8) + cut + at(38, 29, 0.74, cross),
    at(32, 33, 1.12, fan) + flare(31, 13, 0.42),
    talons,
    eye,
  ],
  shadowstalker: [
    at(32, 32, 1.15, knives) + flare(32, 31, 0.53),
    vanish,
    at(32, 32, 1.12, daggerStar) + flare(32, 32, 0.38),
    frenzy + at(32, 32, 0.87, cut, 21),
    hunt,
    night,
    hood,
  ],
  mage: [
    at(33, 30, 1.1, boltOrb) + flare(39, 24, 0.72),
    blizzard,
    comet + flare(24, 37, 0.43),
    starshield,
    portal,
    swirl + starburst,
    scroll,
  ],
  necromancer: [soul, at(32, 31, 0.93, tomb) + cliff, giant, plague + cut, spirit, reaper, skull],
  hemomancer: [
    swirl + at(32, 32, 0.9, drop) + flare(26, 34, 0.37),
    stream + flare(47, 14, 0.48),
    shell,
    pair(at(15, 22, 0.58, heart)) + at(32, 38, 0.82, chain, -45),
    reservoir + flare(31, 23, 0.45),
    eclipse + at(38, 27, 0.54, drop),
    heart,
  ],
};
function actionScene(art, i, c, trim) {
  const ultimate = i === 5;
  const rays = repeat(17, (j) =>
    at(32, 35, 1, shade('M29 26L' + (21 + (j % 3) * 6) + ' -14L36 -8Z', j % 3 ? '#07061a57' : '#fff7d338'), j * 137.51),
  );
  const flecks = repeat(22, (j) =>
    orb(1 + ((j * 29) % 63), 1 + ((j * j * 11) % 63), j % 4 ? 0.67 : 1.2, j % 3 ? '#fff7c7bd' : c),
  );
  const corners = pair(shade('M0 53L1 63L12 64L5 60ZM3 56L10 61L5 56Z', ultimate ? gold : trim));
  return (
    '<rect width="64" height="64" fill="url(#rim)"/>' +
    rays +
    orb(32, 32, 23, 'none', '#ffffed38', 1.5) +
    flecks +
    at(32, 34, 1.02, art) +
    shade('M0 0H64L0 19Z', '#fffbd21c') +
    line('M1 61V1H61', '#fff8d25c', 1.5) +
    corners +
    flare(9, 13, 0.21)
  );
}
// Trade goods use the same lit enamel, outlines and race-specific trim as equipment.
function flask(mark, style = 0) {
  const glass = [
    'M25 12V23C2 35 6 59 32 59C58 59 62 35 39 23V12Z',
    'M23 12V22L10 33V50L22 59H42L54 50V33L41 22V12Z',
    'M24 12V22L6 49L14 58H50L58 49L40 22V12Z',
  ][style];
  return (
    p(glass, 'url(#steel)') +
    p(
      [
        'M14 38Q21 31 34 36Q43 39 50 35C65 59 7 63 14 38Z',
        'M14 36Q24 33 34 36T50 36V48L41 55H23L14 48Z',
        'M22 33Q28 30 43 34L53 48L48 54H16L11 49Z',
      ][style],
    ) +
    p('M23 5H41L39 14H25Z', '#a75630') +
    p('M20 11H44V18H20Z', gold) +
    line('M24 14H31M28 21V25L21 30') +
    at(32, 44, 0.4, mark)
  );
}
const tome = (mark) =>
  at(
    32,
    32,
    0.95,
    p('M12 8H51V56H17Q10 56 10 49Z', '#542e38') +
      p('M15 44H49V53H14Q9 49 15 44Z', '#ffdf9c') +
      p('M10 15Q10 6 18 6H54V44H16Q12 44 10 49Z') +
      line('M18 10V40M22 11H49V39H22', gold, 1.7) +
      line('M11 16H17M11 35H17', gold, 4) +
      p('M37 47H45V60L41 57L37 60Z', '#d91d41') +
      at(35, 25, 0.47, mark),
    -14,
  );
const die =
  p('M13 8H51Q56 8 56 14V51Q56 56 50 56H14Q8 56 8 50V14Q8 8 13 8Z', '#ffedc4') +
  shade('M11 47L52 12V52H12Z', '#d7a16f73') +
  pair(orb(21, 20, 4.5, ink) + orb(21, 44, 4.5, ink)) +
  orb(32, 32, 4.5, '#bb1a39');
const gemKite =
  p('M32 4L57 28L32 61L7 28Z') +
  shade('M32 6L21 28L32 59L9 28Z', pale) +
  shade('M32 6L43 28L32 59L55 28Z', '#27174a99') +
  line('M10 28H54M21 28L32 18L43 28L32 46Z', '#fffbc6c9', 2);
const gemStep =
  p('M19 6H45L55 17V47L45 58H19L9 47V17Z') +
  shade('M11 18L20 24V41L11 46ZM20 8L24 16H42L44 8Z', pale) +
  shade('M42 17L53 18V46L45 55H18L26 45H40Z', '#27174a99') +
  line('M11 17L21 23L24 16H40L45 23L53 17M20 24V41L25 47H39L44 40V23', light, 1.6);
const gemRose =
  p('M32 4L55 15L59 40L39 58H22L6 40L10 15Z') +
  shade('M31 6L12 16L9 37L23 28ZM31 6L53 16L38 19Z', pale) +
  shade('M10 40L23 34L41 39L55 22L57 39L39 56L23 56Z', '#27174a8a') +
  line('M32 6L23 18L17 35L30 46L45 38L47 22L32 6M9 39L17 35L45 38L56 40M21 19H46L53 15M30 46V56', '#fffee3ab', 1.8);
const goods = {
  gemKite,
  gemStep,
  gemRose,
  gemEye: at(32, 32, 1, eye) + at(32, 32, 0.51, jewel),
  gemPear: drop + at(30, 39, 0.47, spark),
  gemStar: gemKite + at(32, 29, 0.55, spark),
  flask_heal: flask(cross),
  flask_bigheal: flask(cross, 1) + at(46, 23, 0.49, spark),
  flask_fury: flask(flames, 2),
  flask_wisdom: flask(spark),
  flask_swift: flask(bolt, 2),
  flask_stone: flask(shield, 1),
  flask_milk:
    p('M22 11H42V23L50 31V55Q34 62 14 55V31L22 23Z', 'url(#steel)') +
    p('M19 6H45V15H19Z', '#d03f35') +
    p('M15 31H49V50H15Z') +
    at(32, 40, 0.31, drop),
  flask_apple:
    p('M32 20Q27 9 37 4L40 8Z', '#653222') +
    p('M32 16Q18 19 15 5Q32 4 32 16Z', '#9ed728') +
    p('M32 21C14 7 1 24 12 45Q20 62 32 55Q47 63 55 39C61 19 47 10 32 21Z', '#df2341') +
    shade('M13 38Q34 57 53 25Q57 33 47 49Q40 58 32 52Q21 59 13 38', '#852041') +
    line('M16 33Q15 24 24 24', light, 4),
  escort: pair(at(15, 26, 0.5, shield)) + at(31, 20, 0.6, flag) + at(32, 38, 0.76, shield) + at(32, 36, 0.44, spark),
  satchel:
    line('M20 21V12Q32 4 44 12V21', ink, 8) +
    line('M20 21V12Q32 4 44 12V21', gold, 3) +
    p('M7 20H57L59 54H5Z', '#894529') +
    p('M6 19H58V35L32 44L6 35Z', '#bc7547') +
    orb(32, 36, 14, '#af1b2c', gold) +
    at(32, 36, 0.62, cross) +
    pair(p('M9 20H15V52H9Z', gold)),
  riftbook: tome(moon),
  sunbook: tome(starburst),
  dice: at(21, 23, 0.68, die, -24) + at(40, 38, 0.78, die, 16),
  parcel:
    p('M7 21L29 11L57 21V48L35 58L7 48Z', '#d08946') +
    p('M7 21L35 30V58L7 48Z', '#8e482a') +
    p('M7 21L29 11L57 21L35 30Z', '#ffd17f') +
    p('M17 17L25 14L49 24V51L43 54V27Z') +
    p('M18 25L40 14L47 17L25 27V54L18 52Z') +
    pair(p('M32 20C0 17 17 -8 32 20Z')),
  coffer:
    p('M6 29Q6 14 18 13H46Q58 14 58 29L54 53H10Z', '#6f3631') +
    p('M7 27H57V36H7Z', gold) +
    pair(p('M12 17H18V52H12Z', gold)) +
    line('M10 30H54', pale, 4) +
    at(32, 36, 0.58, jewel) +
    at(42, 14, 0.42, spark),
  horseshoes:
    p('M8 51Q-3 5 32 6Q66 6 56 51L43 55Q53 18 32 18Q12 18 21 55Z', 'url(#steel)') +
    pair(orb(15, 24, 2, ink) + orb(13, 33, 2, ink) + orb(14, 43, 2, ink)) +
    at(32, 37, 0.35, spark),
  boar:
    pair(p('M32 13L7 8L12 24L7 32L16 31L12 40L32 53Z', '#794332')) +
    pair(p('M13 20L24 26L14 28Z', gold) + p('M19 50Q3 48 5 30Q12 41 27 39Z', '#fff9d9')) +
    p('M20 37Q32 31 44 37L47 50Q32 61 17 50Z', '#dc8268') +
    pair(orb(26, 45, 3.1, ink)) +
    line('M32 17V31', '#b57648', 5),
  lynx:
    pair(
      p('M32 16L24 17L7 3L12 25L5 41L12 40L16 50L32 56Z', '#8f96c9') +
        p('M12 11L20 17L14 23ZM13 27L27 31L24 36L18 35Z', '#74fbf8') +
        shade('M10 39L26 42L31 56L20 50ZM17 24L29 17L26 27Z', pale),
    ) +
    p('M26 40H38L32 46Z', ink) +
    at(32, 17, 0.36, jewel),
  cowMask:
    pair(p('M32 14L15 15L9 3Q2 19 14 22Q-5 17 11 34L15 32L17 46L32 53Z', light) + orb(23, 30, 4, ink)) +
    p('M17 39Q32 33 47 39L49 50Q34 64 15 50Z', '#ef9f96') +
    pair(orb(24, 46, 2.5, ink)) +
    p('M31 14L43 15L47 26Q44 41 34 29Z', '#373240') +
    orb(40, 26, 1.7, light),
  cowl: hood,
  diadem: crown,
  darkHeart: heart + at(32, 32, 0.48, jewel),
  tooth: at(33, 33, 0.96, blade) + at(21, 42, 0.5, claws),
  lamp:
    p('M9 23L32 7L55 23L48 50L32 59L16 50Z', gold) +
    p('M17 26H47L42 47H22Z') +
    at(32, 37, 0.48, spark) +
    orb(32, 10, 6, 'none', ink),
  talons,
  boot:
    p('M11 9H40L36 32L58 45L57 54L12 55L14 30Z', '#85402e') +
    p('M9 8H43L40 20L10 23Z') +
    p('M11 50L59 48V56H13Z', 'url(#steel)') +
    p('M14 30L37 23L38 29L13 36Z', gold) +
    orb(21, 31, 5, 'url(#lit)', ink) +
    line('M18 12H36'),
  cloak:
    p('M19 11Q32 19 46 10L59 53L45 48Q32 61 6 52Z') +
    p('M17 12L29 8L28 28L15 44L5 46Z', 'url(#steel)') +
    line('M41 14L52 46M34 26L31 50', gold, 2.5) +
    at(32, 18, 0.47, leaf),
  tidalBlade: blade + at(28, 42, 0.8, wave),
  horns:
    pair(p('M24 25Q7 25 7 4Q-2 20 14 31Z', gold)) +
    p('M11 27L32 10L53 27L55 51L44 55L41 38L32 48L22 38L19 55L9 51Z', 'url(#steel)') +
    line('M16 31L25 34M39 34L48 31', ink, 4) +
    at(32, 22, 0.5, jewel),
};
const special = {
  ...goods,
  cloak_tower: goods.cloak + p('M20 29L28 33L32 21L36 33L46 29L42 43L32 48L22 43Z', gold) + orb(32, 38, 4, '#ccaaff', ink),
  cloak_wyrm:
    goods.cloak + p('M15 18L32 29L49 18L43 35L48 37L32 50L16 37L21 35Z', gold) + p('M23 32L31 35L26 39M41 32L33 35L38 39', ink),
  cloak_star: goods.cloak + at(32, 36, 0.53, spark),
  cloak_halo: goods.cloak + orb(32, 35, 9, 'none', light, 4),
  arms: arc,
  fury: flames,
  guardian: shield + at(32, 30, 0.45, crown),
  death: plague,
  legion: pair(at(18, 32, 0.68, hood)),
  blood: at(31, 33, 0.87, drop) + at(48, 16, 0.43, skull),
  arcane: chain + at(30, 34, 0.66, spark),
  fire: comet + at(33, 33, 0.44, spark),
  frost: at(32, 32, 1.04, jewel) + at(32, 34, 0.65, snowflake),
  assassination: at(32, 32, 0.87, blade) + at(22, 20, 0.51, drop),
  subtlety: moon + at(37, 30, 0.6, eye),
  duelist: knives + at(32, 14, 0.5, spark),
  pulse: heart + cross,
  aegis: wings + at(32, 30, 0.7, shield),
  covenant: heart + at(32, 31, 0.57, jewel),
  marksmanship: orb(32, 32, 21, 'none', light, 3) + arrow,
  beastmastery: nest,
  survival: briar,
  crit: eye,
  critDmg: daggerStar,
  haste: bolt,
  defense: shield,
  hp: heart,
  dmg: blade,
  leech: drop,
  bleed: claws,
  heal: heart + cross,
  taken: shield + cross,
  lowTaken: shield + at(32, 32, 0.42, heart),
  move: wings,
  regen: tornado,
  minion: skull,
  poison: at(32, 32, 0.7, drop) + at(36, 38, 0.39, skull),
  cdAll: vortex,
  costAll: scroll,
  stunned: spark,
  sword: blade,
  hammer,
  knives,
  bow: arrow,
  gun:
    p('M3 48L22 27L36 31L28 39L21 39L12 59Z', '#bc6034') +
    p('M17 29L49 5L58 16L28 40Z', 'url(#steel)') +
    p('M43 8L51 2L62 14L55 21Z', gold) +
    line('M23 29L47 11', light, 3) +
    orb(24, 34, 5, gold, ink, 2),
  bulletRain: repeat(3, (i) =>
    at(14 + i * 16, 28 + 6 * (i % 2), 0.78, p('M-5 -16L5 -16L4 12L0 21L-4 12Z', gold) + line('M0 -23V5', light, 3), 30),
  ),
  boltRain: repeat(
    3,
    (i) =>
      at(12 + i * 18, 29 + 6 * (i % 2), 0.56, arrow, 160) +
      at(15 + i * 18, 20 + 6 * (i % 2), 0.5, p('M-11 -8L12 -8L0 8Z', pale), 30),
  ),
  crossbow:
    line('M6 25L19 45L40 58', pale, 2) +
    p('M4 54L43 15L50 22L12 61Z', gold) +
    p('M4 29L6 18L27 11L50 15L55 35L47 59L37 60L45 38L41 23L26 19Z', 'url(#steel)') +
    at(36, 28, 0.84, arrow),
  staff: at(32, 36, 0.74, blade) + at(46, 18, 0.61, jewel),
  skull,
  chalice,
  axe:
    p('M5 55L47 10L53 17L12 59Z', gold) +
    p('M14 14L30 6L36 15L52 28L59 32L50 49L32 45L35 34L26 23L18 29Z', 'url(#steel)') +
    at(36, 23, 0.38, jewel),
  head:
    p('M7 50L11 17L33 6L54 18L57 50L42 56L45 39L36 35L32 55L27 35L20 39L22 56Z', 'url(#steel)') +
    p('M11 19L31 24L52 19L36 33L26 33Z') +
    line('M15 29L23 32M41 32L49 29', ink, 4),
  hands:
    p('M22 10L16 23Q5 14 8 30L17 42L15 56L45 58L49 43L57 19L48 17L46 11L38 12L33 7L27 10Z', 'url(#steel)') +
    p('M14 44L51 40L46 58L12 56Z') +
    line('M26 11L25 25M38 13L35 26M47 19L44 29', ink),
  offhand: shield,
  neck: line('M6 9L32 33L58 9', gold, 5) + at(32, 40, 0.79, jewel),
  ring: orb(32, 36, 19, 'none', gold, 9) + orb(32, 36, 17, 'none', light, 2) + at(32, 16, 0.63, jewel),
  shoulders: pair(p('M8 42L4 23L12 29L22 11L29 22L32 41L22 38L20 48Z') + p('M6 38L24 43L26 51L10 48Z', gold)),
  trinket: crown + at(32, 35, 0.62, jewel),
  chest:
    p('M20 9L8 14L2 31L14 35L18 29L15 55H48L46 29L50 36L62 29L54 15L43 9Q32 28 20 9Z') +
    p('M17 33Q32 40 47 33L48 44H16Z', gold) +
    at(32, 32, 0.52, jewel),
  legs: p('M14 8H50L55 55H37L32 29L26 55H9Z') + p('M12 8H52V18H12Z', gold) + pair(p('M10 35L28 40L25 55H8Z', 'url(#steel)')),
  tonic:
    p('M24 7H40V22Q64 39 48 53Q32 63 15 53Q-1 39 24 22Z', 'url(#steel)') +
    p('M14 35H50Q55 56 32 56Q9 56 14 35Z') +
    p('M21 7H43V15H21Z', gold) +
    at(32, 45, 0.42, cross),
};
const accents = {
  mage: ['#a464ff', '#31d3ff', '#ff6435', '#3187ff', '#904cff', '#fcd466'],
  warrior: ['#ff6b38', '#ff922e', '#f63437', '#3fdb78', '#489dda', '#ff5b19'],
  shadowstalker: ['#aa58ff', '#735fe0', '#7ce867', '#ee2460', '#e7963d', '#993fff'],
  ranger: ['#73ca51', '#2abfb4', '#dc9446', '#28d168', '#a4dc33', '#6bb1fc'],
  necromancer: ['#4cd68c', '#867cf7', '#41b5a4', '#aec937', '#9b5ce1', '#5fda59'],
  hemomancer: ['#e92954', '#ff6876', '#ed4960', '#c853ce', '#e7853d', '#b62864'],
};
export function miniature(i, id, tint, trim, body, badge) {
  const art = special[i] || set[id]?.[i] || shield;
  const action =
    !badge &&
    (typeof i === 'number' ||
      [
        'gun',
        'crossbow',
        'bulletRain',
        'boltRain',
        'arms',
        'fury',
        'guardian',
        'death',
        'legion',
        'blood',
        'arcane',
        'fire',
        'frost',
        'assassination',
        'subtlety',
        'duelist',
        'pulse',
        'aegis',
        'covenant',
        'marksmanship',
        'beastmastery',
        'survival',
      ].includes(i));
  const c = tint || accents[id]?.[i] || '#b686dd';
  const gem = body === 'female' ? 'M7 2L13 8L7 16L2 8Z' : 'M1 2H14L13 11L7 15L2 11Z';
  const shine = repeat(7, (j) => shade('M0 50L' + (j * 10 - 1) + ' 0H' + (j * 10 + 6) + 'Z', j % 2 ? '#fff9ed17' : '#180f271f'));
  const inventory = badge === 'merchandise';
  const corners = inventory && repeat(4, (j) => at(32, 32, 1, shade('M2 2H9L4 4L2 9ZM5 6L6 5L7 6L6 7Z', '#ffde9e'), j * 90));
  const trimMark = badge
    ? orb(11, 12, 10, trim, ink) + at(11, 12, 0.31, badge === 'faction' ? cross : set[badge]?.[0] || spark)
    : p(gem, trim, ink, 1.4) + shade('M4 7L8 4L6 9Z', white);
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke-linecap="round" stroke-linejoin="round"><defs><radialGradient id="rim" cx=".57" cy=".37" r=".7"><stop stop-color="' +
    c +
    '"/><stop offset="1" stop-color="#0e0c1a"/></radialGradient><linearGradient id="lit" x1=".1" x2=".86" y2=".89"><stop stop-color="' +
    light +
    '"/><stop offset=".52" stop-color="' +
    c +
    '"/><stop offset="1" stop-color="#5c2444"/></linearGradient><linearGradient id="steel" x2=".21" y2="1"><stop stop-color="' +
    white +
    '"/><stop offset=".55" stop-color="' +
    pale +
    '"/><stop offset="1" stop-color="#445278"/></linearGradient></defs>' +
    (action
      ? actionScene(art, i, c, trim)
      : '<rect width="64" height="64" fill="url(#rim)"/>' +
        (inventory
          ? shade('M0 0H64V64H0Z', '#0c0a1b44') +
            repeat(16, (j) => orb(32 + Math.cos(j * 2.4) * 26, 32 + Math.sin(j * 2.4) * 26, j % 3 ? 0.46 : 0.85, '#fff8df96'))
          : shine + stars) +
        at(32, 32, inventory ? 0.89 : 0.94, art) +
        line('M1 61V2H61', '#fff8d25c', 1.5) +
        line('M1 63H63V1', '#110d2090', 2) +
        (inventory ? line('M2 2H62V62H2Z', c, 0.8) + corners : trimMark)) +
    '</svg>'
  );
}
