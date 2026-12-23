// One-shot recordings for the Kiln of Kings. The host sends the cues, each listener owns the buffers and playback.
import { aerie, denAt, dens } from '../world/bellCaves.js';
import { frontSettings } from '../save/settings.js';
import { clip } from './bossVoices.js';

const files = {
  awaken: 'Vaelrath-Awaken',
  breath: 'Vaelrath-Cinder-Breath',
  fan: 'Vaelrath-Followup-Fan',
  sanctum: 'Vaelrath-White-Heat',
  plunge: 'Vaelrath-Skyfall',
  tail: 'Vaelrath-Tail-Scythe',
  meteor: 'Vaelrath-Ashfall',
  wave: 'Vaelrath-Ash-Tide',
  scissor: 'Vaelrath-Rift',
  wheel: 'Vaelrath-Sunder',
  ember: 'Vaelrath-Last-Ember',
  seal: 'Vaelrath-Seal-Fall',
  rise: 'Vorrakai-Rise',
  heart: 'Vorrakai-Heart',
  anvil: 'Vorrakai-Anvil-Tell',
  crown: 'Vorrakai-Crown-Tell',
  lash: 'Vorrakai-Lash-Tell',
  maul: 'Vorrakai-Maul',
  moat: 'Vorrakai-Moat',
  fissure: 'Vorrakai-Fissure',
  spit: 'Vorrakai-Spit',
  cleaver: 'Vorrakai-Cleave',
  fang: 'Vorrakai-Fang',
  eruption: 'Vorrakai-Aftershock',
  quench: 'Vorrakai-Quench',
};
const playing = new Set();
let nearby = false;
const enabled = () => frontSettings.fx && frontSettings.master;
export function stopRaid() {
  for (const sound of playing) sound.source?.stop();
  playing.clear(); // Also invalidates pending decodes on a wipe or a new pull.
}
export function updateRaid(player, listening) {
  const den = dens[2],
    inside = denAt(player.x, player.y) === den,
    hear = listening && enabled();
  if (playing.size && (!hear || !inside || aerie.mode === 'idle' || aerie.mode === 'ready')) stopRaid();
  const near = hear && (inside || Math.hypot(player.x - den.gate.x, player.y - den.gate.y) < 1050);
  if (near && !nearby) for (const name of Object.values(files)) clip('kiln/' + name);
  nearby = near;
}
const starts = new Set(['awaken', 'ember', 'rise', 'quench']);
export function playRaid(audio, key) {
  if (!enabled() || !Object.hasOwn(files, key)) return;
  if (starts.has(key)) stopRaid();
  const { ac } = audio;
  const sound = { key, at: ac.currentTime, gain: ac.createGain() };
  playing.add(sound);
  clip('kiln/' + files[key]).then((buffer) => {
    if (!playing.has(sound)) return;
    // A late first download should still line up the impact in a combined warning and strike.
    const elapsed = ac.currentTime - sound.at;
    if (!buffer || elapsed >= buffer.duration || !enabled()) return playing.delete(sound);
    const source = (sound.source = ac.createBufferSource());
    source.buffer = buffer;
    // Several players can receive a meteor on exactly the same tick. Keep every hit without summing identical peaks.
    const together = [...playing].filter((s) => s.key === key && Math.abs(s.at - sound.at) < 0.025);
    for (const s of together) s.gain.gain.value = 0.75 / together.length;
    source.connect(sound.gain).connect(audio.fx);
    source.onended = () => {
      playing.delete(sound);
      sound.gain.disconnect();
    };
    source.start(0, elapsed);
  });
}
