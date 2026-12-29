// Short layered effects on the existing, voice-limited FX bus. No buffers or listeners per fight.
export function accent(k, tone, noise) {
  const hit = (from, to, seconds, level, delay = 0, type = 'sine', attack = 0.005) =>
    tone(from, to, seconds, level, type, 'fx', delay, attack);
  const variation = k.startsWith('rend-') ? 0.9 + Math.random() * 0.23 : 1;
  switch (k) {
    case 'rend-flesh':
      noise(0.088, 0.17, 2900);
      noise(0.245, 0.24, 485, 0.021);
      hit(139 * variation, 31, 0.21, 0.21);
      hit(472 * variation, 72, 0.11, 0.061, 0.053, 'triangle');
      break;
    case 'rend-bone':
      for (let j = 0; j < 3; j++) hit((766 - j * 151) * variation, 261, 0.102, 0.083 - j * 0.015, j * 0.043, 'triangle');
      noise(0.135, 0.17, 3700);
      noise(0.17, 0.11, 1450, 0.105);
      break;
    case 'rend-shard':
      noise(0.18, 0.1, 7300);
      for (const j of [0, 1, 2, 3]) hit((2380 + j * 401) * variation, 1110 + j * 301, 0.36, 0.038, j * 0.039);
      break;
    case 'rend-ichor':
      noise(0.47, 0.17, 840);
      hit(98, 37, 0.26, 0.18);
      for (let i = 0; i < 3; i++) hit(212 * variation, 566 - i * 124, 0.084, 0.048, 0.031 + i * 0.044);
      break;
    case 'ruin-cast':
      noise(1.1, 0.23, 755);
      hit(48, 126, 1.4, 0.23, 0, 'triangle', 0.23);
      hit(303, 671, 1.24, 0.061, 0.021, 'triangle', 0.19);
      hit(315, 701, 1.3, 0.051, 0.052, 'triangle', 0.2);
      hit(2176, 1500, 0.46, 0.057, 0.09);
      break;
    case 'ruin-hit':
      noise(0.24, 0.32, 3400);
      noise(1.32, 0.35, 270, 0.074);
      hit(179, 32, 0.94, 0.31);
      hit(95, 36, 1.22, 0.16, 0.097, 'triangle');
      hit(631, 74, 0.53, 0.1, 0.019, 'triangle');
      break;
    case 'rush-awake':
      noise(0.31, 0.105, 3500);
      hit(296, 976, 0.35, 0.108, 0, 'triangle', 0.025);
      hit(1082, 1072, 0.84, 0.07, 0.1);
      hit(1641, 1623, 0.71, 0.114, 0.11);
      break;
    case 'rush-spent':
      noise(0.39, 0.16, 2100);
      hit(1172, 131, 0.39, 0.085);
      hit(205, 45, 0.35, 0.2, 0.034);
      break;
    case 'folio':
      noise(0.14, 0.058, 2800);
      noise(0.17, 0.058, 1300, 0.069);
      hit(240, 93, 0.103, 0.058, 0.123, 'triangle');
      break;
    case 'clasp':
      hit(1730, 930, 0.052, 0.037);
      hit(396, 131, 0.115, 0.072, 0.019, 'triangle');
      noise(0.1, 0.061, 1640, 0.027);
      break;
    default:
      return false;
  }
  return true;
}
