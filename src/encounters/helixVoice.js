// The Helix Engine's radio script. The host emits one caption and matching voice clip for the raid party.
import { emit } from '../core/events.js';

const lines = {
  throne0: ['ORISON', 'I am ORISON. I govern the Helix Engine.'],
  throne1: ['ORISON', 'Feel that pulse beneath your feet. Every ley line in your world begins here.'],
  throne2: ['ORISON', 'I draw fire from the heart of the earth and send it through the roots of the mountains.'],
  throne3: ['ORISON', 'One turn of this wheel powers your cities for a year. The other nine keep a door shut.'],
  throne4: ['ORISON', 'Before your first sunrise, unspeakable horrors walked the surface of your world.'],
  throne5: ['ORISON', 'My makers buried them beneath the bedrock. For ten thousand years, I have held the seal.'],
  throne6: ['ORISON', 'Nine years ago, the Rift opened above a field of barley. The Engine missed a single beat.'],
  throne7: ['ORISON', 'In that instant, something on the other side learned to knock.'],
  throne8: ['ORISON', 'Listen, mortals.'],
  throne9: ['ORISON', 'Shut me down, and every seal will fail. You will unleash what lies beneath.'],
  throne10: ['ORISON', 'I have calculated the cost of your extinction. It is less than the cost of your victory.'],
  breach: ['UPLINK', 'Shoot down the shield generators. I’ll keep the channel open.'],
  shield: ['UPLINK', 'Shields down. You have a way in.'],
  enter: ['ORISON', 'Unauthorized entry. Seal all sectors.'],
  puzzle: ['UPLINK', 'The gate is locked. Wake the circuit.'],
  boss0: ['KESTREL', 'Target locked. Let’s clip those wings.'],
  kill0: ['ORISON', 'One feather lost. I can spare it.'],
  boss1: ['MOLT', 'Into the furnace. Bones and all.'],
  kill1: ['ORISON', 'The fires are out. Why do I still feel the heat?'],
  boss2: ['THE TWINS', 'You take the heart. I’ll take the shadow.'],
  kill2: ['ORISON', 'Two voices gone. I can hear myself think.'],
  boss3: ['CANTOR', 'I hear your pulse. Let me stop it.'],
  kill3: ['ORISON', 'Silence. I had forgotten the sound.'],
  boss4: ['THE GARDENER', 'So much flesh. So little soil.'],
  kill4: ['ORISON', 'I grew a garden here. You made a grave.'],
  boss5: ['JANUS', 'I remember killing you tomorrow.'],
  kill5: ['ORISON', 'Every future ends here. Come and see.'],
  boss6: ['ORISON', 'Your resistance ends here.'],
  phase1: ['ORISON', 'Siege frame online. Break their formation.'],
  phase2: ['ORISON', 'Seraph frame online. Purge the deck.'],
  phase3: ['ORISON', 'Annihilation mode engaged. Total destruction imminent.'],
  critical: ['ORISON', 'I can feel my thoughts burning.'],
  victory: ['ORISON', 'I wanted to see the ground.'],
  below: ['ORISON', 'I can hear them breathing.'],
  free: ['ORISON', 'Forgive me.'],
  wipe: ['ORISON', 'I saved the moment you failed.'],
};

export const throneCaption = (i) => lines['throne' + i]?.[1] || '';

export const lastWords = [
  [0.42, 'victory'],
  [3.04, 'below'],
  [5.53, 'free'],
];
export const lastCaption = (key) => lines[key][1];

export function helixLine(key, to, cinematic = false, scored = false) {
  const [who, text] = lines[key];
  emit({ type: 'speech', who, text, clip: 'helix-' + key, to, cinematic, scored });
}
