// The Helix Engine's radio script. The host emits one caption and matching voice clip for the raid party.
import { emit } from '../core/events.js';

const lines = {
  breach: ['UPLINK', 'Shoot down the shield generators. I’ll keep the channel open.'],
  shield: ['UPLINK', 'Shields down. You have a way in.'],
  enter: ['ORISON', 'I keep the sky. Who let you in?'],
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
  boss6: ['ORISON', 'This body is disposable. Is yours?'],
  phase1: ['ORISON', 'Siege frame online. Break their formation.'],
  phase2: ['ORISON', 'Seraph frame. Unfold the wings.'],
  phase3: ['ORISON', 'Three bodies. One mind. No escape.'],
  critical: ['ORISON', 'I can feel my thoughts burning.'],
  victory: ['ORISON', 'I wanted to see the ground.'],
  wipe: ['ORISON', 'I saved the moment you failed.'],
};

export function helixLine(key, to) {
  const [who, text] = lines[key];
  emit({ type: 'speech', who, text, clip: 'helix-' + key, to });
}
