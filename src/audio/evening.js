// Real-time changes in the score's timbre, plus occasional calls from wildlife on the existing ambience bus.
import { palaces } from '../world/palaces.js';
import { courtSide } from '../world/states.js';
import { hour, sunlight } from '../world/day.js';
import { layerOf } from '../world/layers.js';
import { pocketAt } from '../core/constants.js';
import { regionAt } from '../world/regions.js';

// The bright end and the echo of the music, and when the sounds of the evening are due (evening()).
export function nightScore(ac, music, master) {
  const colour = ac.createBiquadFilter(),
    echo = ac.createDelay(),
    wet = ac.createGain();
  colour.type = 'highshelf';
  colour.frequency.value = 1750;
  colour.gain.value = 0;
  music.connect(colour);
  colour.connect(master);
  echo.delayTime.value = 0.317;
  wet.gain.value = 0;
  colour.connect(echo);
  echo.connect(wet);
  wet.connect(master);
  return { colour, wet, checkAt: 0, callAt: 1.9, courtAt: 0, dark: 0 };
}
export function evening(audio, player, tone, noise, intense) {
  const { ac, score } = audio;
  const now = ac.currentTime;
  if (now < score.checkAt) return;
  score.checkAt = now + 0.35;
  const pocket = pocketAt(player.x, player.y),
    layer = layerOf(player.y);
  const outdoors = (!pocket || pocket === 'tide') && layer !== 'deep' && !intense;
  const dark = outdoors ? 1 - sunlight() : 0;
  score.dark = dark;
  // This path is shared by recorded and live tracks. No playhead jumps when the light changes.
  score.colour.gain.setTargetAtTime(-5.1 * dark, now, 1.5);
  const side=courtSide(pocket);
  score.wet.gain.setTargetAtTime(side ? .146 : .113 * dark, now, 1.5);
  if(side&&now>=score.courtAt){
    const hall=palaces[side],warm=side==='sun';
    const feature=hall.features.find(o=>Math.hypot(player.x-o.x,player.y-o.y)<320);
    score.courtAt=now+2.5+Math.random()*1.1;
    // Water chimes and logs settling echo down the two galleries, louder in the side rooms.
    noise(3.6,warm?.019:.025,warm?360:1050,0,'ambience');
    for(let j=0;j<3;j++){
      const delay=Math.random()*2.7;
      if(warm)noise(.07,(feature?.016:.009),900+Math.random()*860,delay,'ambience');
      else{
        const hz=[523,659,784][j];
        tone(hz,hz*1.015,.77,feature?.014:.006,'sine','ambience',delay,.009);
      }
    }
  }
  if (!outdoors || pocket || layer !== 'ground' || now < score.callAt) return;
  const region = regionAt(player.x, player.y).id;
  const bright = 1 - dark;
  const chance = Math.random();
  const h = hour(),
    morning = Math.max(0, 1 - Math.abs(h - 7.5) * 0.36);
  score.callAt = now + 5.4 + Math.random() * 7.2 - 2 * morning;
  if (['shadow', 'march', 'abyss'].includes(region)) {
    noise(2.9, 0.035, 420, 0, 'ambience');
    if (dark > 0.18) {
      tone(301, 196, 2.4, 0.018 * dark, 'sine', 'ambience', 0.37, 0.59);
      tone(305, 193, 2.9, 0.014 * dark, 'sine', 'ambience', 0.42, 0.6);
    }
  } else if (['pale', 'cairn'].includes(region)) {
    noise(3.1, 0.041, 540, 0, 'ambience');
    if (chance < dark * 0.72) {
      tone(571, 552, 2.7, 0.012 * dark, 'sine', 'ambience', 0.31, 0.51);
      tone(841, 829, 2.85, 0.008 * dark, 'sine', 'ambience', 0.68, 0.72);
    }
  } else if (region === 'ashfall' || region === 'cinder') {
    noise(3.4, 0.07, 163, 0, 'ambience');
    if (chance < 0.33) noise(1.2, 0.038, 1060, 0.6, 'ambience');
  } else {
    if (bright > 0.16) {
      const pitch = 1440 + 420 * Math.random();
      const k = (0.012 + 0.007 * morning) * bright;
      tone(pitch, pitch * 1.41, 0.19, k, 'sine', 'ambience');
      tone(1.32 * pitch, pitch * 0.83, 0.26, k * 0.9, 'sine', 'ambience', 0.17);
      if (chance < 0.6) tone(pitch * 1.08, pitch * 1.32, 0.21, k * 0.85, 'sine', 'ambience', 0.48);
    }
    if (dark < 0.16) return;
    if (chance < 0.42) {
      // A two-note owl, with the reed of its second call just audible.
      const p = 324 + Math.random() * 48;
      tone(p * 1.13, p, 0.58, 0.025 * dark, 'sine', 'ambience', 0, 0.13);
      tone(p, p * 0.92, 1.18, 0.022 * dark, 'sine', 'ambience', 0.61, 0.19);
      tone(p * 2, p * 1.84, 0.96, 0.005 * dark, 'sine', 'ambience', 0.65, 0.17);
    } else {
      const base = 3190 + Math.random() * 330;
      for (let i = 0; i < 5; i++) tone(base, base + 84, 0.067, 0.005 * dark, 'sine', 'ambience', i * 0.084, 0.015);
    }
  }
}
