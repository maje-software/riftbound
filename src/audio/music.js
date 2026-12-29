// Music that changes zone by zone: each biome, city, layer and instance has its own theme (scale, chords, instruments,
// drums, tempo). The theme of the place you stand in leads once you are well inside it (musicTheme()); a new place takes
// over at the end of a musical phrase.
import { aerie, denAt } from '../world/bellCaves.js';
import { archive } from '../world/archive.js';
import { helix, uplink } from '../world/helix.js';
import { pocketAt } from '../core/constants.js';
import { inCity } from '../world/city.js';
import { layerOf, groundY } from '../world/layers.js';
import { regionWeights, regions } from '../world/regions.js';
import { districtAt } from '../world/relief.js';
import { strongholdAt } from '../world/strongholds.js';

// Scales as semitones above the key.
const MODES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  hijaz: [0, 1, 4, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9, 12, 14],
};
// key: MIDI note of the bass key · prog: the chord (scale degree) of each of the 4 bars · step: seconds per eighth note ·
// lead / pad / bass: instruments below · drums: 16 steps, k kick, s snare or hand drum, h shaker, . rest ·
// density: how many of the melody's places get a note · high: the melody's octave above the key.
const THEMES = {
  plains: {
    key: 38,
    mode: 'major',
    prog: [0, 4, 5, 3],
    step: 0.24,
    lead: 'lute',
    pad: 'warm',
    bass: 'soft',
    drums: 'k..h..s.k.h.s..h',
    density: 0.62,
    high: 24,
  },
  forest: {
    key: 45,
    mode: 'dorian',
    prog: [0, 6, 3, 4],
    step: 0.3,
    lead: 'flute',
    pad: 'mist',
    bass: 'soft',
    drums: '',
    density: 0.45,
    high: 12,
  },
  abyss: {
    key: 40,
    mode: 'phrygian',
    prog: [0, 1, 0, 6],
    step: 0.38,
    lead: 'choir',
    pad: 'dark',
    bass: 'drone',
    drums: 'k.......k..k....',
    density: 0.35,
    high: 12,
  },
  shadow: {
    key: 38,
    mode: 'hijaz',
    prog: [0, 1, 6, 0],
    step: 0.32,
    lead: 'bell',
    pad: 'dark',
    bass: 'drone',
    drums: 'k...s...k.k.s...',
    density: 0.42,
    high: 24,
  },
  pale: {
    key: 42,
    mode: 'minor',
    prog: [0, 5, 2, 6],
    step: 0.34,
    lead: 'celesta',
    pad: 'ice',
    bass: 'soft',
    drums: '',
    density: 0.4,
    high: 24,
  },
  spore: {
    key: 36,
    mode: 'lydian',
    prog: [0, 1, 0, 4],
    step: 0.22,
    lead: 'glass',
    pad: 'mist',
    bass: 'soft',
    drums: '..h...h...h..h.h',
    density: 0.7,
    high: 24,
  },
  glass: {
    key: 46,
    mode: 'lydian',
    prog: [0, 4, 1, 5],
    step: 0.26,
    lead: 'harp',
    pad: 'ice',
    bass: 'soft',
    drums: 'k.....h.k...h...',
    density: 0.55,
    high: 12,
  },
  cinder: {
    key: 40,
    mode: 'hijaz',
    prog: [0, 1, 0, 5],
    step: 0.28,
    lead: 'horn',
    pad: 'dark',
    bass: 'war',
    drums: 'k.k.s..kk.k.s.s.',
    density: 0.5,
    high: 12,
  },
  march: {
    key: 38,
    mode: 'harmonic',
    prog: [0, 5, 4, 0],
    step: 0.36,
    lead: 'choir',
    pad: 'dark',
    bass: 'drone',
    drums: 'k...k...k...k.s.',
    density: 0.38,
    high: 12,
  },
  salt: {
    key: 43,
    mode: 'mixolydian',
    prog: [0, 6, 3, 0],
    step: 0.27,
    lead: 'flute',
    pad: 'warm',
    bass: 'soft',
    drums: 'k..s..k.h..s....',
    density: 0.55,
    high: 12,
  },
  // Emberwatch, the starting area: a warm folk tune by the fire.
  ember: {
    key: 45,
    mode: 'major',
    prog: [0, 4, 5, 3],
    step: 0.3,
    lead: 'harp',
    pad: 'warm',
    bass: 'soft',
    drums: 'k.....s.k.....s.',
    density: 0.5,
    high: 12,
  },
  // The homelands where the other races begin (world/homelands.js): gentle tunes, each in its own colour.
  glade: {
    key: 48,
    mode: 'lydian',
    prog: [0, 1, 5, 4],
    step: 0.31,
    lead: 'flute',
    pad: 'mist',
    bass: 'soft',
    drums: '....k.......s...',
    density: 0.48,
    high: 24,
  },
  cairn: {
    key: 38,
    mode: 'dorian',
    prog: [0, 6, 3, 4],
    step: 0.34,
    lead: 'horn',
    pad: 'warm',
    bass: 'soft',
    drums: 'k.......k...s...',
    density: 0.4,
    high: 12,
  },
  ashfall: {
    key: 40,
    mode: 'harmonic',
    prog: [0, 5, 4, 0],
    step: 0.3,
    lead: 'lute',
    pad: 'dark',
    bass: 'soft',
    drums: 'k...s...k.k.s...',
    density: 0.5,
    high: 12,
  },
  isle: {
    key: 47,
    mode: 'mixolydian',
    prog: [0, 4, 6, 0],
    step: 0.28,
    lead: 'celesta',
    pad: 'warm',
    bass: 'soft',
    drums: 'k..h..s.k..h..s.',
    density: 0.52,
    high: 24,
  },
  claw: {
    key: 44,
    mode: 'dorian',
    prog: [0, 3, 4, 6],
    step: 0.29,
    lead: 'lute',
    pad: 'mist',
    bass: 'soft',
    drums: 'k.....s...k...s.',
    density: 0.5,
    high: 12,
  },
  reach: {
    key: 46,
    mode: 'dorian',
    prog: [0, 5, 3, 6],
    step: 0.37,
    lead: 'harp',
    pad: 'mist',
    bass: 'soft',
    drums: '....s...k.......',
    density: 0.42,
    high: 24,
  },
  fen: {
    key: 41,
    mode: 'dorian',
    prog: [0, 3, 6, 4],
    step: 0.29,
    lead: 'harp',
    pad: 'mist',
    bass: 'soft',
    drums: '....s.......s...',
    density: 0.5,
    high: 24,
  },
  hearthmere: {
    key: 43,
    mode: 'major',
    prog: [0, 3, 4, 0],
    step: 0.27,
    lead: 'lute',
    pad: 'warm',
    bass: 'soft',
    drums: 'k..h.hs.k..h.hs.',
    density: 0.66,
    high: 24,
  },
  highcourt: {
    key: 38, mode:'major', prog:[0,5,3,4],step:.355,
    lead:'lute',pad:'warm',bass:'soft',drums:'................',density:.41,high:24,
  },
  mooncourt: {
    key: 41,mode:'lydian',prog:[0,1,4,2],step:.395,
    lead:'harp',pad:'ice',bass:'drone',drums:'................',density:.49,high:24,
  },
  bellwake: {
    key: 38,mode:'dorian',prog:[0,3,0,6],step:.206,
    lead:'horn',pad:'warm',bass:'war',drums:'k..hs.k.k.h.s.ks',density:.48,high:12,
  },
  weir: {
    key: 35,mode:'harmonic',prog:[0,5,3,4],step:.228,
    lead:'flute',pad:'ice',bass:'war',drums:'k..h.k..s.hk..s.',density:.52,high:24,
  },
  sun: {
    key: 36,
    mode: 'mixolydian',
    prog: [0, 3, 6, 4],
    step: 0.25,
    lead: 'horn',
    pad: 'warm',
    bass: 'war',
    drums: 'k.s.k.s.k.s.kss.',
    density: 0.55,
    high: 12,
  },
  moon: {
    key: 47,
    mode: 'minor',
    prog: [0, 5, 3, 6],
    step: 0.3,
    lead: 'harp',
    pad: 'ice',
    bass: 'drone',
    drums: 'k.......s.......',
    density: 0.5,
    high: 12,
  },
  sky: {
    key: 40,
    mode: 'lydian',
    prog: [0, 1, 4, 0],
    step: 0.28,
    lead: 'flute',
    pad: 'ice',
    bass: 'soft',
    drums: '',
    density: 0.5,
    high: 24,
  },
  deep: {
    key: 37,
    mode: 'minor',
    prog: [0, 6, 5, 6],
    step: 0.4,
    lead: 'drip',
    pad: 'dark',
    bass: 'drone',
    drums: 'k...............',
    density: 0.3,
    high: 24,
  },
  verdant: {
    key: 45,
    mode: 'dorian',
    prog: [0, 3, 0, 4],
    step: 0.27,
    lead: 'harp',
    pad: 'mist',
    bass: 'war',
    drums: 'k..sk.s.k..sk.ss',
    density: 0.55,
    high: 12,
  },
  mine: {
    key: 43,
    mode: 'dorian',
    prog: [0, 3, 4, 0],
    step: 0.28,
    lead: 'harp',
    pad: 'mist',
    bass: 'drone',
    drums: 'k...s.k.k...s...',
    density: 0.5,
    high: 12,
  },
  belfry: {
    key: 39,
    mode: 'phrygian',
    prog: [0, 1, 5, 0],
    step: 0.33,
    lead: 'bell',
    pad: 'dark',
    bass: 'drone',
    drums: 'k.......k...s...',
    density: 0.4,
    high: 12,
  },
  maw: {
    key: 38,
    mode: 'harmonic',
    prog: [0, 5, 1, 4],
    step: 0.3,
    lead: 'choir',
    pad: 'ice',
    bass: 'war',
    drums: 'k..sk.s.k.ks.kss',
    density: 0.5,
    high: 12,
  },
  archive: {
    key: 38, mode: 'harmonic', prog: [0, 5, 3, 4], step: 0.36,
    lead: 'celesta', pad: 'ice', bass: 'drone', drums: 'k...............', density: 0.28, high: 24,
  },
  witness: {
    key: 38, mode: 'harmonic', prog: [0, 1, 5, 4], step: 0.225,
    lead: 'choir', pad: 'dark', bass: 'war', drums: 'k..sk.s.k.k.s.ks', density: 0.52, high: 12,
  },
  battle: {
    key: 40,
    mode: 'harmonic',
    prog: [0, 5, 6, 4],
    step: 0.19,
    lead: 'horn',
    pad: 'dark',
    bass: 'war',
    drums: 'k.skk.s.k.skk.ss',
    density: 0.6,
    high: 12,
  },
};
THEMES.warren = THEMES.mine;

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const degree = (theme, d) => {
  const m = MODES[theme.mode],
    oct = Math.floor(d / m.length);
  return theme.key + m[((d % m.length) + m.length) % m.length] + 12 * oct;
};

// ---- Instruments ------------------------------------------------------------------------------------------------------------
let voices = 0,
  send = null;
// One synthesised note. waves: [type, frequency ratio, level, detune cents] · filter: low-pass cutoff (ratio of f or Hz) ·
// a / d / s / r: envelope (seconds, sustain level) · vib: vibrato depth in cents · wet: how much goes to the echo.
function note(
  audio,
  f,
  when,
  dur,
  vol,
  { waves, cut = 0, cutHz = 0, q = 0.7, a = 0.01, d = 0.2, s = 0.5, r = 0.3, vib = 0, wet = 0.3 },
) {
  if (voices > 46) return;
  const { ac } = audio,
    t = ac.currentTime + when,
    g = ac.createGain(),
    end = t + dur + r;
  let out = g;
  if (cut || cutHz) {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutHz || f * cut;
    lp.Q.value = q;
    lp.connect(g);
    out = lp;
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.linearRampToValueAtTime(vol * s + 0.0001, t + a + d);
  g.gain.setValueAtTime(vol * s + 0.0001, t + Math.max(a + d, dur));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  g.connect(audio.music);
  if (send && wet) {
    const w = ac.createGain();
    w.gain.value = wet;
    g.connect(w).connect(send);
  }
  let lfo = null;
  if (vib) {
    lfo = ac.createOscillator();
    lfo.frequency.value = 5.2;
    const depth = ac.createGain();
    depth.gain.value = vib;
    lfo.connect(depth);
    lfo.start(t);
    lfo.stop(end + 0.05);
    lfo._depth = depth;
  }
  const oscs = waves.map(([type, ratio, level, cents = 0]) => {
    const o = ac.createOscillator(),
      lv = ac.createGain();
    o.type = type;
    o.frequency.value = f * ratio;
    o.detune.value = cents;
    if (lfo) lfo._depth.connect(o.detune);
    lv.gain.value = level;
    o.connect(lv).connect(out);
    o.start(t);
    o.stop(end + 0.05);
    return o;
  });
  voices++;
  oscs[0].onended = () => {
    voices--;
    g.disconnect();
  };
}
const LEADS = {
  lute: {
    waves: [
      ['triangle', 1, 1],
      ['sine', 2, 0.35],
    ],
    a: 0.005,
    d: 0.25,
    s: 0.12,
    r: 0.35,
    cut: 6,
  },
  harp: {
    waves: [
      ['triangle', 1, 1],
      ['sine', 3, 0.12],
    ],
    a: 0.004,
    d: 0.5,
    s: 0.15,
    r: 0.8,
    cut: 8,
    wet: 0.45,
  },
  flute: {
    waves: [
      ['sine', 1, 1],
      ['triangle', 2, 0.08],
    ],
    a: 0.07,
    d: 0.1,
    s: 0.8,
    r: 0.25,
    vib: 9,
    wet: 0.4,
  },
  bell: {
    waves: [
      ['sine', 1, 1],
      ['sine', 2.76, 0.32],
      ['sine', 5.4, 0.12],
    ],
    a: 0.003,
    d: 0.6,
    s: 0.08,
    r: 1.4,
    wet: 0.5,
  },
  celesta: {
    waves: [
      ['sine', 1, 1],
      ['sine', 4, 0.2],
    ],
    a: 0.003,
    d: 0.35,
    s: 0.1,
    r: 0.9,
    wet: 0.55,
  },
  glass: {
    waves: [
      ['sine', 1, 1],
      ['sine', 3.01, 0.25],
      ['triangle', 0.5, 0.2],
    ],
    a: 0.004,
    d: 0.3,
    s: 0.2,
    r: 0.7,
    wet: 0.6,
  },
  choir: {
    waves: [
      ['sawtooth', 1, 0.5, -7],
      ['sawtooth', 1, 0.5, 7],
      ['triangle', 0.5, 0.4],
    ],
    cut: 3,
    a: 0.18,
    d: 0.2,
    s: 0.75,
    r: 0.6,
    vib: 6,
    wet: 0.55,
  },
  horn: {
    waves: [
      ['sawtooth', 1, 0.7],
      ['square', 0.5, 0.2],
    ],
    cut: 2.6,
    q: 2,
    a: 0.05,
    d: 0.2,
    s: 0.7,
    r: 0.25,
    wet: 0.3,
  },
  drip: {
    waves: [
      ['sine', 1, 1],
      ['sine', 2.4, 0.3],
    ],
    a: 0.002,
    d: 0.12,
    s: 0.05,
    r: 1.2,
    wet: 0.8,
  },
};
const PADS = {
  warm: {
    waves: [
      ['triangle', 1, 0.6, -6],
      ['triangle', 1, 0.6, 6],
      ['sine', 2, 0.2],
    ],
    cut: 4,
    a: 1,
    d: 0.5,
    s: 0.8,
    r: 1.2,
    wet: 0.35,
  },
  mist: {
    waves: [
      ['sine', 1, 0.7, -4],
      ['sine', 1.5, 0.3, 4],
      ['triangle', 2, 0.15],
    ],
    a: 1.4,
    d: 0.5,
    s: 0.85,
    r: 1.6,
    wet: 0.5,
  },
  dark: {
    waves: [
      ['sawtooth', 1, 0.35, -9],
      ['sawtooth', 1, 0.35, 9],
    ],
    cutHz: 420,
    a: 1.2,
    d: 0.6,
    s: 0.8,
    r: 1.4,
    wet: 0.4,
  },
  ice: {
    waves: [
      ['sine', 1, 0.6],
      ['sine', 2.003, 0.35],
      ['sine', 3.01, 0.12],
    ],
    a: 1.2,
    d: 0.5,
    s: 0.8,
    r: 1.8,
    wet: 0.6,
  },
};
const BASSES = {
  soft: {
    waves: [
      ['sine', 1, 1],
      ['triangle', 2, 0.15],
    ],
    a: 0.02,
    d: 0.3,
    s: 0.6,
    r: 0.3,
    wet: 0,
  },
  drone: {
    waves: [
      ['sine', 1, 1],
      ['sawtooth', 1, 0.08],
    ],
    cutHz: 300,
    a: 0.5,
    d: 0.5,
    s: 0.9,
    r: 0.8,
    wet: 0.1,
  },
  war: {
    waves: [
      ['sawtooth', 1, 0.5],
      ['sine', 1, 0.8],
    ],
    cutHz: 380,
    q: 3,
    a: 0.01,
    d: 0.18,
    s: 0.4,
    r: 0.15,
    wet: 0,
  },
};
function drum(audio, kind, when, vol) {
  const { ac } = audio,
    t = ac.currentTime + when;
  if (kind === 'k') {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(audio.music);
    o.start(t);
    o.stop(t + 0.3);
    return;
  }
  const b = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain(),
    len = kind === 's' ? 0.16 : 0.05;
  b.buffer = audio.buffer;
  f.type = kind === 's' ? 'bandpass' : 'highpass';
  f.frequency.value = kind === 's' ? 900 : 5200;
  g.gain.setValueAtTime(vol * (kind === 's' ? 0.9 : 0.35), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  b.connect(f).connect(g).connect(audio.music);
  b.start(t, Math.random());
  b.stop(t + len + 0.02);
}
// A soft echo shared by all the music: makes the synthesised instruments sound like they are played in a space.
function ensureEcho(audio) {
  if (send) return;
  const { ac } = audio,
    delay = ac.createDelay(1),
    fb = ac.createGain(),
    tone = ac.createBiquadFilter();
  delay.delayTime.value = 0.37;
  fb.gain.value = 0.38;
  tone.type = 'lowpass';
  tone.frequency.value = 2200;
  send = ac.createGain();
  send.gain.value = 0.5;
  send.connect(delay);
  delay.connect(tone).connect(fb).connect(delay);
  tone.connect(audio.music);
}

// ---- Where you are: which theme ---------------------------------------------------------------------------------------------
export function themeAt(x, y, intense) {
  const pocket = pocketAt(x, y);
  if (pocket === 'helix') {
    if (helix.mode === 'trial') return 'helixPulse';
    if (helix.mode === 'fall') return 'helixFall';
    if (helix.mode === 'throne') return 'helixSeal';
    if (helix.mode !== 'battle') return 'helixAscent';
    if (helix.step !== 20) return 'helixGuardians';
    return helix.phase === 3 ? 'helixAnnihilation' : 'helixOrison';
  }
  if (pocket === 'beacon') return intense ? 'battle' : 'bellwake';
  if (pocket === 'briar') return intense ? 'battle' : 'verdant';
  if (pocket === 'isle') return 'bellwake';
  if (pocket === 'tide') return 'salt';
  if (pocket === 'corsair') return intense ? 'battle' : 'salt';
  if (pocket === 'rift') return 'maw';
  if (pocket === 'archive') return archive.mode === 'fight' || archive.mode === 'turn' ? 'witness' : 'archive';
  if (pocket === 'aerie') {
    if (aerie.mode === 'hunt' && denAt(x, y)?.index === 2) return 'vaelrath';
    return intense ? 'battle' : 'deep';
  }
  if (pocket === 'hemon') return intense ? 'battle' : 'maw';
  if (pocket) {
    if (!(pocket in THEMES) && import.meta.env?.DEV) console.warn('No music for ' + pocket);
    return pocket in THEMES ? pocket : 'verdant';
  }
  // A flyer approaching the shields hears the approach even if the party inside is already fighting.
  if (Math.abs(y - uplink.y) < 1350 && Math.hypot(x - uplink.x, y - uplink.y) < 1350) return 'helixAscent';
  if (intense) return 'battle';
  const layer = layerOf(y);
  if (layer === 'sky') return 'sky';
  if (layer === 'deep') return 'deep';
  const hold = strongholdAt(x, y, 200);
  if (hold) return hold.side;
  if (inCity(x, y, 150)) return 'hearthmere';
  const district = districtAt(x, groundY(y));
  if (district && district.id in THEMES) return district.id;
  const w = regionWeights(x, y);
  return regions[w.indexOf(Math.max(...w))].id;
}

// ---- What the music follows: a place has to be yours before its music plays ----------------------------------------------------
// Over a border, the music waits until you are SETTLE_DIST into the new place or have stayed there SETTLE_TIME seconds; step
// back before that and it plays on, so walking back and forth along an edge never flips it. A jump (a waystone, a gate, the
// sky, a cave, a respawn: more than JUMP in one frame, above any ability's move) and a fight starting or ending change it at once.
const SETTLE_DIST = 400,
  SETTLE_TIME = 6,
  JUMP = 600;
const follow = { theme: null, intense: false, x: 0, y: 0, next: null, nx: 0, ny: 0, since: 0 };
// Once a frame (audio.js); now: seconds on any steady clock.
export function musicTheme(x, y, intense, now) {
  const here = themeAt(x, y, intense),
    jumped = Math.hypot(x - follow.x, y - follow.y) > JUMP;
  follow.x = x;
  follow.y = y;
  const raidChange =
    (here === 'vaelrath') !== (follow.theme === 'vaelrath') || (here !== follow.theme && here.startsWith('helix'));
  if (!follow.theme || jumped || intense !== follow.intense || raidChange || here === 'archive' || here === 'witness')
    Object.assign(follow, { theme: here, intense, next: null });
  else if (here === follow.theme) follow.next = null;
  else if (here !== follow.next) Object.assign(follow, { next: here, nx: x, ny: y, since: now });
  else if (Math.hypot(x - follow.nx, y - follow.ny) > SETTLE_DIST || now - follow.since > SETTLE_TIME)
    Object.assign(follow, { theme: here, next: null });
  return follow.theme;
}
export const followedTheme = () => follow.theme;

// ---- The player ----------------------------------------------------------------------------------------------------------------
const music = { theme: null, step: 0, motif: [] };

// After a pause it starts anew with the theme of the place, instead of finishing a phrase of somewhere else.
export const forgetTheme = () => (music.theme = null);

// A melody of 16 eighth notes for one bar: steps up and down the scale, mostly landing on the chord.
function makeMotif(theme) {
  const out = [];
  let d = 0;
  for (let i = 0; i < 16; i++) {
    const strong = i % 4 === 0,
      play = strong ? Math.random() < 0.85 : Math.random() < theme.density * (i % 2 ? 0.55 : 1);
    if (!play) {
      out.push(null);
      continue;
    }
    d += strong ? [0, 2, -2, 4][(Math.random() * 4) | 0] : [1, -1, 2, -2, 1, -1][(Math.random() * 6) | 0];
    d = Math.max(-3, Math.min(9, d));
    const hold = strong && Math.random() < 0.5 ? 2 : 1;
    out.push({ d, hold });
  }
  return out;
}

// Called by audio.js when the next eighth note is due, with the theme the music follows (musicTheme()). Returns the seconds
// until the one after.
const immediateThemes = new Set(['highcourt', 'mooncourt', 'bellwake', 'weir', 'archive', 'witness']);
export function playMusicStep(audio, when, want, intense) {
  if (want === 'vaelrath') want = 'battle'; // Synthesised fallback if the recording is unavailable.
  if (want.startsWith('helix')) want = intense ? 'battle' : 'archive';
  ensureEcho(audio);
  // A new place (or a fight starting) changes the theme at the next bar: fights may cut in, places wait for the phrase.
  // Crossing a palace threshold or disembarking is an abrupt change of acoustic space.
  const passage = immediateThemes.has(want) || immediateThemes.has(music.theme);
  if (!music.theme || (want !== music.theme && (passage || (music.step % 16 === 0 && (want === 'battle' || music.step % 64 === 0)))))
    Object.assign(music, { theme: want, step: 0, motif: [] });
  const theme = THEMES[music.theme],
    s = music.step % 16,
    bar = Math.floor(music.step / 16) % 4,
    chord = theme.prog[bar];
  // Bars 1 and 3 play the phrase's motif, 2 and 4 a variation of it.
  if (s === 0 && bar === 0) music.motif = [makeMotif(theme), makeMotif(theme)];
  if (s === 0) {
    const root = degree(theme, chord);
    note(audio, hz(root - 12), when, theme.step * 15, 0.13, BASSES[theme.bass]);
    for (const k of [0, 2, 4]) note(audio, hz(degree(theme, chord + k) + 12), when, theme.step * 16, 0.035, PADS[theme.pad]);
  }
  if (theme.bass === 'war' && s % 4 === 2) note(audio, hz(degree(theme, chord) - 12), when, theme.step, 0.08, BASSES.war);
  const m = music.motif[bar % 2]?.[s];
  if (m) {
    const variation = bar >= 2 && s >= 8 ? [0, 1, -1, 2][(bar + s) % 4] : 0;
    note(audio, hz(degree(theme, chord + m.d + variation) + theme.high), when, theme.step * m.hold, 0.07, LEADS[theme.lead]);
  }
  // In outdoor night arrangements a descending celesta answers each phrase, while the drums draw back.
  const moon = intense ? 0 : audio.score?.dark || 0;
  if (moon > 0.04 && (s === 3 || s === 10 || s === 13)) {
    const answer = degree(theme, chord + (s === 3 ? 6 : s === 10 ? 4 : 2));
    note(audio, hz(answer+12), when, theme.step*2.8, moon*0.038, LEADS.celesta);
  }
  // The water clock answers the choir. The same descending bells tick twice as fast in the last chapter.
  if (music.theme === 'archive' || music.theme === 'witness') {
    const interval = music.theme === 'archive' ? 8 : archive.phase === 3 ? 2 : 4;
    if (s % interval === 0) {
      const step = [7, 4, 2, 0][((16 * bar + s) / interval) % 4];
      note(audio, hz(degree(theme, chord + step) + 24), when, theme.step * 3, 0.038, LEADS.bell);
    }
  }
  const hit = theme.drums[s];
  if (hit && hit !== '.') drum(audio, hit, when, intense ? 0.26 : 0.18 * (1-0.52*moon));
  music.step++;
  return theme.step * (1 + 0.095 * moon);
}
