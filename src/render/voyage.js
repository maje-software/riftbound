// The Sunfin's departure bell. Sailing now runs in the shared world.
import { audio } from '../audio/audio.js';
import { frontSettings } from '../save/settings.js';
export function castOff() {
  if (frontSettings.crossings && !document.hidden) bell();
}
function bell(){
 if(!audio)return;
 const {ac,fx,ambience,buffer}=audio;
 for(const [freq,k,delay] of [[395,.066,0],[796,.034,0],[1071,.022,0],[395,.041,.35],[796,.016,.35],[1071,.015,.35],[112,.062,.57],[168,.036,.59]]){
    const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;
    o.type=freq<200?'triangle':'sine';
    o.frequency.setValueAtTime(freq*1.012,t);o.frequency.linearRampToValueAtTime(freq*.995,t+.24);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(k,t+(freq<200?.18:.008));g.gain.exponentialRampToValueAtTime(.0001,t+1.75);
    o.connect(g);g.connect(fx);o.start(t);o.stop(t+1.76);
 }
 const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain(),now=ac.currentTime;
 source.buffer=buffer;source.loop=true;filter.type='lowpass'; filter.frequency.value=540;
 source.connect(filter);filter.connect(gain);gain.connect(ambience);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.22,now+.48);gain.gain.exponentialRampToValueAtTime(.0001,now+3);source.start(now);source.stop(now+3.05);
}
