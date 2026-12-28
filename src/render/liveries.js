// Three bits per swatch. The save, shipwright and every viewing client share this order.
export const schemes = [
  [
    'Hull',
    ['Heartwood', '#95472b', '#44212c'],
    ['Black iron', '#414966', '#15172c'],
    ['Malachite', '#178575', '#073648'],
    ['Pearl', '#faf1cc', '#927764'],
    ['Oxblood', '#a3243f', '#401a37'],
    ['Dragonglass', '#7041a0', '#30184e'],
    ['Tide steel', '#4f90bc', '#10305a'],
    ['Gilded', '#fbbd41', '#954225'],
  ],
  [
    'Canvas',
    ['Sunfin', '#ef4633', '#ffd68c', '#9e2136'],
    ['Lagoon', '#15b8ba', '#dcfbbb', '#126084'],
    ['Nightfall', '#34315d', '#9196c6', '#160f2c'],
    ['Vesper', '#8744e8', '#f8a2db', '#512578'],
    ['Inferno', '#e64918', '#ffc337', '#9b1312'],
    ['Frost', '#d5ffff', '#7dd5fb', '#4185b5'],
    ['Thorn', '#558731', '#c6ee73', '#185144'],
    ['Black flag', '#231e32', '#c52d4c', '#0d101e'],
  ],
  [
    'Crest',
    ['Star', '#ffe999'],
    ['Corsair', '#fff7d5'],
    ['Crescent', '#f4ffba'],
    ['Kraken', '#6ffff2'],
    ['Crown', '#ffca2c'],
    ['Tempest', '#cefdff'],
    ['Trident', '#ffefd0'],
    ['Serpent', '#9aff9a'],
  ],
  [
    'Wake',
    ['Sea glass', '#befff4'],
    ['Volcanic', '#ff6b3c'],
    ['Faerie', '#86ff76'],
    ['Arcane', '#c684ff'],
    ['Glacial', '#59ceff'],
    ['Rose', '#ff699f'],
    ['Treasure', '#ffd155'],
    ['Moonlight', '#f4f5ff'],
  ],
];
export const swatch = (id, i) => (id >> (i * 3)) & 7;
export const colour = (id, i) => schemes[i][swatch(id, i) + 1];
export const badges = ['✦', '☠', '☾', '♆', '♛', 'ϟ', 'Ψ', '❧'];
