// Shared envelopes for live effects and the seekable Helix cues rendered on the same noise bed.
export function synthTone(audio, ended, freq, end, dur, vol, type = 'sine', bus = 'fx', when = 0, attack = 0.025) {
  const { ac } = audio,
    t = ac.currentTime + when,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, freq), t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(attack, dur * 0.35));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(audio[bus]);
  o.onended = () => {
    o.disconnect();
    g.disconnect();
    ended?.();
  };
  o.start(t);
  o.stop(t + dur + 0.02);
}
export function synthNoise(audio, ended, dur, vol, cutoff = 500, when = 0, bus = 'fx') {
  const { ac } = audio,
    t = ac.currentTime + when,
    b = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  b.buffer = audio.buffer;
  b.loop = true;
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.025);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  b.connect(f);
  f.connect(g);
  g.connect(audio[bus]);
  b.onended = () => {
    b.disconnect();
    f.disconnect();
    g.disconnect();
    ended?.();
  };
  b.start(t);
  b.stop(t + dur + 0.01);
}
