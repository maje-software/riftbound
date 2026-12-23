// One-shot formant cry, air rush and ground contacts. All samples are synthesised and cached locally.
const fs = 24000;
const { sin, cos, PI, exp, max, min, floor } = Math;
const tau = 2 * PI;
const cache = new Map();
const cries = new Map();

// Two-pole resonators emphasise vowel frequencies independently of the glottal pitch.
function formant(hz, width) {
  const r = exp((-PI * width) / fs);
  const a = 2 * r * cos((tau * hz) / fs),
    b = r * r;
  let prev = 0,
    last = 0;
  return (x) => {
    const f = (1 - r) * x + a * last - b * prev;
    prev = last;
    return (last = f);
  };
}
const knee = (q) => min(1, max(0, q));
export function descentPCM(key) {
  if (cache.has(key)) return cache.get(key);
  const high = key === 'alto',
    cry = high || key === 'tenor',
    rush = key === 'wind';
  const pit = key === 'abyssFloor',
    spring = key === 'springOff';
  const length = cry ? 1.3 : rush ? 1.16 : pit ? 0.71 : 0.27;
  const data = new Float32Array(floor(length * fs));
  const scale = high ? 1.14 : 1;
  const A = formant(scale * 808, 145),
    B = formant(scale * 1230, 230),
    C = formant(scale * 2640, 408);
  let seed = 526979,
    air = 0,
    mist = 0,
    phase = 0,
    tremor = 0,
    peak = 0;
  const body = formant(pit ? 108 : 207, 80);
  for (let i = 0; i < data.length; i++) {
    const t = i / fs,
      q = t / length;
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    const noise = seed / 2147483648;
    air += 0.13 * (noise - air);
    mist += 0.028 * (air - mist);
    let f = 0;
    if (cry) {
      // A caught breath, the open 'ah', then Doppler descent and reflection off the far wall.
      tremor += 0.016 * (noise - tremor);
      const onset = knee((t - 0.05) / 0.096);
      const base = (high ? 419 : 302) * (0.53 + 0.61 * onset) * exp(-1.18 * max(0, t - 0.2));
      phase += (base * (1 + tremor * 0.15 + 0.033 * sin(41 * t) + 0.008 * sin(123 * t))) / fs;
      const p = phase - floor(phase);
      const pulse = p < 0.46 ? sin((PI * p) / 0.46) ** 2 : p < 0.58 ? -1.9 * sin((PI * (p - 0.46)) / 0.12) : 0;
      const breath = noise * (0.095 + 0.12 * q);
      const airFlow = pulse * onset * (0.88 + 0.12 * sin(phase * PI)) + breath;
      f =
        (A(airFlow) + B(airFlow) * 0.86 + C(airFlow) * 0.78 + air * 0.27) *
        knee(t / 0.065) *
        (0.91 + 0.09 * sin(t * 56)) *
        exp(-3.1 * max(0, t - 0.18)) *
        knee((1.03 - t) / 0.24);
    } else if (rush) {
      f = (1.8 * mist + 0.8 * air + B(noise) * 0.37) * knee(t * 13) * (1 - q ** 1.6) * (1 + 0.3 * sin(t * 13));
    } else {
      phase += (pit ? 47 + 113 * exp(-41 * t) : spring ? 118 + t * 740 : 89 + 80 * exp(-45 * t)) / fs;
      const envelope = exp(-(pit ? 13 : 28) * t);
      f = (sin(phase * tau) * 0.64 + body(noise) * 1.2 + 0.38 * mist + 1.1 * air) * envelope;
      f += (noise + C(noise)) * 0.25 * exp(-84 * t);
      if (pit) f += (air + 0.36 * noise) * 0.64 * exp(-12 * max(0, t - 0.074)) * knee((t - 0.07) / 0.012);
      if (spring) f += B(noise) * 1.5 * sin(q * PI) ** 2;
      f *= knee(t / 0.0035);
    }
    if (cry || pit) {
      const delay = pit ? 2781 : 4087;
      if (i > delay) f += data[i - delay] * (pit ? 0.26 : 0.19);
    }
    data[i] = f * knee((length - t) * 16);
    peak = max(peak, Math.abs(data[i]));
  }
  const gain = (cry ? 0.52 : rush ? 0.26 : pit ? 0.6 : spring ? 0.135 : 0.185) / max(peak, 0.01);
  for (let i = 0; i < data.length; i++) data[i] *= gain;
  cache.set(key, data);
  return data;
}

const buffers = new Map(); // key -> the cue ready to play
function descentBuffer(ac, key) {
  let buffer = buffers.get(key);
  if (!buffer) {
    const data = descentPCM(key);
    buffer = ac.createBuffer(1, data.length, fs);
    buffer.getChannelData(0).set(data);
    buffers.set(key, buffer);
  }
  return buffer;
}

export function descentCue(audio, name, actor, pid, remote) {
  const { ac, fx, voice } = audio;
  const tenor = actor?.bodyId === 'female' ? 'alto' : 'tenor';
  if (name === 'abyssCatch' || name === 'abyssFall') {
    for (const node of cries.get(pid) || []) node.gain.setTargetAtTime(0, ac.currentTime, 0.018);
    cries.delete(pid);
    if (name === 'abyssCatch') return;
  }
  const notes = [];
  const sounds = name === 'abyssFall' ? [tenor, 'wind'] : [name];
  for (const key of sounds) {
    const source = ac.createBufferSource(),
      gain = ac.createGain();
    gain.gain.value = remote ? 0.26 : 1;
    source.buffer = descentBuffer(ac, key);
    if (key === tenor) source.playbackRate.value = actor?.raceId === 'stonekin' ? 0.88 : 1;
    source.connect(gain);
    gain.connect(key === tenor ? voice : fx);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (key === tenor && notes === cries.get(pid)) cries.delete(pid);
    };
    source.start();
    notes.push(gain);
  }
  if (name === 'abyssFall') cries.set(pid, notes);
}
