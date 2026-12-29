// The three blows beneath the Helix. Process the existing hammer sound once, before playback.
// The stone answers with a progressively lower, breathier resonance that almost forms a vowel.
export const blows = ['knock', 'knock2', 'knock3'];

export function underSeal(buffer, index) {
  const data = buffer.getChannelData(0);
  const rate = buffer.sampleRate;
  const tau = 2 * Math.PI;
  const { sin, exp } = Math;
  let deep = 0,
    throat = 0,
    rasp = 0,
    seed = 1973 + index;
  // Inharmonic modes in the door, excited by the crack and then by the breath behind it.
  function resonator(hz, width) {
    const r = exp((-Math.PI * width) / rate);
    const feedback = 2 * r * Math.cos((tau * hz) / rate);
    let prev = 0,
      old = 0;
    return (x) => {
      const y = (1 - r) * x + feedback * prev - r * r * old;
      old = prev;
      prev = y;
      return y;
    };
  }
  const cavern = resonator(318 - index * 43, 42);
  const mouth = resonator(773 - index * 98, 63);
  const scrape = resonator(1840 + index * 81, 170);
  const growl = [0.09, 0.16, 0.24][index];
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      u = i / data.length;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const air = seed / 2147483648 - 1;
    const strike = (1 - exp(-620 * t)) * exp(-7.2 * t);
    const swell = (1 - exp(-12 * t)) * (1 - u) ** 1.45;
    const flutter = 1 + 0.23 * sin(107 * t + 3 * sin(14 * t)) + 0.11 * sin(169 * t);
    deep += (tau / rate) * (45 - 5 * index + 87 * exp(-32 * t));
    throat += (tau / rate) * (65 - 8 * index - 19 * u + 4 * sin(22 * t) + 2 * sin(83 * t));
    rasp += (tau / rate) * (1190 - 321 * u + 17 * sin(39 * t));
    const body = 0.39 * sin(deep) + 0.16 * sin(2.06 * deep) + 0.085 * sin(3.17 * deep);
    const pulse = Math.tanh(5 * sin(throat + 0.8 * sin(0.49 * throat)));
    const breath = pulse * flutter + 1.4 * air;
    const shudder = cavern(breath) * 3 + mouth(breath) * 2 + scrape(air) * 1.2;
    const shriek = sin(rasp + 2 * sin(62 * t)) + sin(1.024 * rasp);
    const crack = 0.28 * air * exp(-90 * t) * (1 - exp(-2400 * t));
    const voice = growl * swell * (shudder + 0.38 * pulse + 0.09 * shriek);
    const mix = data[i] * 0.89 + strike * body + crack + voice;
    data[i] = 0.9 * Math.tanh(1.55 * mix) * Math.min(1, (1 - u) * 24);
  }
  return buffer;
}
