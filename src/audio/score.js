// Original prologue score. Cut and reschedule at each scene, pause, browser hide or skip.
const chords = [
  [48, 55, 60, 64, 67, 74],
  [38, 45, 53, 60, 63, 69],
  [45, 52, 60, 64, 71, 76],
  [41, 48, 53, 60, 65, 69],
  [45, 52, 57, 64, 67, 71],
  [36, 43, 52, 55, 60, 62],
];
const motif = [
  [3, 4, 2, 5, 4, 2],
  [2, 1, 4, 2],
  [5, 4, 3, 2, 4],
  [3, 2, 3, 5, 4, 5, 3],
  [4, 5, 2, 3, 5, 4],
  [3, 4, 5, 3, 4, 2],
];
export function score(level, fxLevel) {
  let ac, bus, noise;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC && (level || fxLevel)) {
      ac = new AC();
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
  } catch {
    ac = null;
  }
  function fade() {
    if (!ac || !bus) return;
    const old = bus;
    old.gain.setTargetAtTime(0, ac.currentTime, 0.035);
    setTimeout(() => old.disconnect(), 280);
    bus = null;
  }
  function play(scene, offset, muted) {
    if (!ac) return;
    fade();
    if (muted) {
      ac.suspend().catch(() => {});
      return;
    }
    ac.resume().catch(() => {});
    bus = ac.createGain();
    bus.connect(ac.destination);
    const now = ac.currentTime + 0.025;
    function voice(note, when, len, amp, attack, wave = 'sine', slide = 0) {
      const dt = when - offset,
        end = now + dt + len;
      if (dt + len < 0.08 || !amp) return;
      const start = now + Math.max(0, dt),
        o = ac.createOscillator(),
        v = ac.createGain();
      o.type = wave;
      o.frequency.value = 440 * 2 ** ((note - 69) / 12);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, end);
      v.gain.setValueAtTime(0.0001, start);
      v.gain.linearRampToValueAtTime(amp, start + Math.min(attack, (end - start) * 0.4));
      v.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(v);
      v.connect(bus);
      o.start(start);
      o.stop(end);
    }
    function wash(freq, amp, len) {
      if (!fxLevel) return;
      const b = ac.createBufferSource(),
        filter = ac.createBiquadFilter(),
        v = ac.createGain();
      b.buffer = noise;
      b.loop = true;
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      v.gain.setValueAtTime(0, now);
      v.gain.linearRampToValueAtTime(amp * fxLevel, now + 0.38);
      v.gain.linearRampToValueAtTime(0, now + len);
      b.connect(filter);
      filter.connect(v);
      v.connect(bus);
      b.start(now);
      b.stop(now + len);
    }
    const chord = chords[scene];
    for (let i = 0; i < 5; i++) {
      voice(chord[i], 0.1 * i, 11, 0.086 * level, 0.92, 'triangle');
      voice(chord[i] + 0.075, i * 0.18, 10, 0.068 * level, 1.27);
    }
    for (const [i, n] of motif[scene].entries()) {
      const at = 0.23 + i * (scene === 3 ? 0.85 : 1.03),
        key = chord[n];
      voice(key, at, 2.8, 0.12 * level, 0.02);
      voice(key + 12, at, 1.65, 0.026 * level, 0.009);
      voice(key, at + 0.32, 2.1, 0.033 * level, 0.04);
      voice(key + (scene === 3 ? -12 : 7), at + 0.32, 1.35, 0.033 * level, 0.15, 'triangle');
    }
    if (scene === 1) {
      voice(42, 0, 4, 0.34 * fxLevel, 0.035, 'triangle', 25);
      wash(320, 1, 3);
      wash(1580, 0.25, 1.22);
    } else if (scene === 2) wash(3200, 0.067, 7.3);
    else if (scene === 3 || scene === 5)
      for (const beat of [0, 2.5, 4.24]) voice(43, beat, 0.74, 0.22 * fxLevel, 0.03, 'sine', 29);
    else wash(720, 0.113, 7.3);
  }
  return {
    play,
    stop() {
      fade();
      if (ac) setTimeout(() => ac.close().catch(() => {}), 250);
    },
  };
}
