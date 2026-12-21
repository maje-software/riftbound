// The wind of a snowstorm: one looping noise through three filters that rise and fall with the gusts, on the weather channel.
// At the height of a gust it is some 5 dB above full rain (measured above 300 Hz), in a lull as far under it: rain at
// three times its present level was found too loud before.
const LEVEL = 0.17;
let wind = null;
// A low roar, a howl above it and a thin whistle: each a filter on the same noise, with a level of its own.
export function windVoice(ac, buffer, to) {
  const source = ac.createBufferSource(),
    out = ac.createGain();
  source.buffer = buffer;
  source.loop = true;
  const voice = (type, frequency, q, level) => {
    const filter = ac.createBiquadFilter(),
      gain = ac.createGain();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    gain.gain.value = level;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    return filter;
  };
  out.gain.value = 0;
  out.connect(to);
  const voices = {
    out,
    roar: voice('lowpass', 240, 0.7, 0.8),
    howl: voice('bandpass', 520, 5, 1),
    whistle: voice('bandpass', 1500, 10, 0.3),
  };
  source.start();
  return voices;
}
// Every frame while the sound is on: how hard it blows (0 to 1) and where the gust stands (0 in a lull, 1 at its height).
export function gale(audio, strength, gust) {
  if (!wind) {
    if (strength < 0.004) return; // built when the first storm comes
    wind = windVoice(audio.ac, audio.buffer, audio.ambience);
  }
  const now = audio.ac.currentTime;
  wind.out.gain.setTargetAtTime(strength * (0.45 + 0.55 * gust) * LEVEL, now, 0.5);
  wind.roar.frequency.setTargetAtTime(180 + 240 * gust, now, 0.6);
  wind.howl.frequency.setTargetAtTime(360 + 430 * gust, now, 0.5);
  wind.whistle.frequency.setTargetAtTime(1050 + 950 * gust * gust, now, 0.4);
}
