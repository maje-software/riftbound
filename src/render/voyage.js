// The Sunfin at sea. A local cutaway starts on the traveller's confirmed arrival, independent of host timing.
import {packet} from './packet.js';
import {liveCanvas, onSurface} from './canvas.js';
import {audio} from '../audio/audio.js';
import {hash2 as hash,clamp} from '../core/math.js';
import {player,state} from '../core/state.js';
import {hour,isNight} from '../world/day.js';
import {frontSettings} from '../ui/frontierPanel.js';
const {sin,cos,PI}=Math, tau=2*PI, sea=421;
const mod=(u,w)=>u-w*Math.floor(u/w);
function oval(g,x,y,w,h,c){
 g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
}
function strip(g,y0,y1,colours){
 const f=g.createLinearGradient(0,y0,0,y1);
 colours.forEach((v,j)=>f.addColorStop(j/(colours.length-1),v));
 return f;
}
function stroke(g,c,w,...coords){
 g.strokeStyle=c;g.lineWidth=w;g.beginPath();
 for(let n=0;n<coords.length;n+=2)g.lineTo(coords[n],coords[n+1]);
 g.stroke();
}
function beacon(g,x,y,s,night,t){
 g.save();g.translate(x,y);g.scale(s,s);
 const shape=(col,...v)=>{
  g.fillStyle=col;g.beginPath();for(let n=0;n<v.length;n+=2)g.lineTo(v[n],v[n+1]);g.closePath();g.fill();
 };
 const stone=night?'#24385b':'#69536a',shade=night?'#0d1930':'#333354';
 for(let j=-9;j<=9;j++){
   const a=hash(j,12),x=j*11,h=(10-Math.abs(j))*(4+5*a);
   shape(shade,x-12,0,x-7,-h,x,-h-6,x+13,-h+7,x+20,0);
   shape(stone,x-12,0,x-7,-h,x,-h-6,x-1,-h*.4);
 }
 for(let j=0;j<4;j++){
   let x=-53+j*32;g.fillStyle=stone;g.fillRect(x,-67,25,35);
   shape(shade,x-6,-64,x+12,-87,x+32,-64);
   for(let k=0;k<2;k++){g.fillStyle='#ffd77e';g.fillRect(x+3+k*12,-59,5,7)}
 }
 shape(shade,-27,-47,-15,-173,14,-173,28,-47);
 shape(night?'#587390':'#f4bb8a',-27,-47,-15,-173,3,-173,1,-47);
 for(let i=0;i<3;i++)stroke(g,'#9f4050',12,-17-i*2,-145+i*32,13+i*2,-151+i*32);
 g.fillStyle=shade;g.fillRect(-24,-183,48,14);g.fillRect(-16,-209,32,27);
 g.fillStyle='#ffd373';g.fillRect(-11,-206,22,21);
 shape(shade,-22,-209,0,-235,22,-209);
 stroke(g,shade,3,0,-235,0,-251);oval(g,0,-251,4,4,'#fac36d');
 const beam=sin(t*1.6)*320;
 shape('#fff3b036',0,-202,beam,-254,beam,-182,0,-190);
 const o=g.createRadialGradient(0,-196,4,0,-196,45);o.addColorStop(0,'#fffadd');o.addColorStop(1,'#ffac4600');
 oval(g,0,-196,45,45,o);g.restore();
}
function sunset(g,night,t,progress){
 const cool=night||hour()>14, sky=night?['#0b0e2a','#2b3562','#816180','#e89f86']:cool?['#282450','#875577','#fa9161','#ffe0a1']:['#173665','#4d8eae','#f3c184','#ffe5ac'];
 g.fillStyle=strip(g,0,sea,sky);g.fillRect(0,0,1280,sea+1);
 if(night)for(let i=0;i<88;i++)oval(g,hash(i,1)*1280,hash(i,3)*333,1.2,1.2,'#ffe8bddd');
 const u=945-44*progress,v=night?158:267;
 const glow=g.createRadialGradient(u,v,35,u,v,279);
 glow.addColorStop(0,night?'#b7c9feaa':'#ffefabdf');glow.addColorStop(1,'#f5b05300');
 oval(g,u,v,280,280,glow);oval(g,u,v,night?42:62,night?42:62,night?'#eaeaf8':'#fff8c7');
 if(night)oval(g,u+14,v-10,36,36,'#343863');
 for(let i=0;i<14;i++){
  const x=mod(i*437-20*t,1770)-270,y=100+hash(i,47)*243;
  const light=night?'#ffcbb82a':'#ffe6a763';
  g.fillStyle=light;g.beginPath();g.moveTo(x-141,y);g.bezierCurveTo(x-95,y-6,x-66,y-5,x-48,y-20);
  g.bezierCurveTo(x-16,y-54,x+12,y-15,x+29,y-20);g.bezierCurveTo(x+68,y-22,x+39,y-6,x+164,y);
  g.quadraticCurveTo(x+30,y+3,x-141,y);g.fill();
 }
 for(let k=0;k<3;k++){
   const shift=progress*(43+k*60),step=23;
   g.beginPath();g.moveTo(-8,sea);
   for(let j=0;j<=74;j++){
    const x=j*step-shift;
    const m=1-.74*Math.exp(-(((x-850)/220)**2));
    const y=sea-(156-44*k)*(.24+.41*hash(j,k+16)+.3*sin(j/4+k)+.28*sin(j/2.34))*m;
    g.lineTo(x,Math.min(sea,y));
   }
   g.lineTo(1300,sea);g.fillStyle=[night?'#363257':'#79485594',night?'#222741':'#514264be',night?'#151f39':'#353656'][k];g.fill();
 }
 beacon(g,246-562*progress,sea,.97,night,t);
 beacon(g,1640-536*progress,sea,.72,night,t+3);
 for(let j=0;j<6;j++){
   const a=240+148*j-t*86,b=160+sin(j*7.1)*58+18*sin(j+t),s=6+hash(j,84)*11;
   const flap=Math.cos(t*4+j*2);
   g.beginPath();g.moveTo(a-s,b-s*.49*flap);g.quadraticCurveTo(a-s*.35,b-s*.45,a,b);
   g.quadraticCurveTo(a+s*.35,b-s*.45,a+s,b-s*.49*flap);g.strokeStyle='#241e36';g.lineWidth=2;g.stroke();
 }
 g.fillStyle=strip(g,sea,720,night?['#495275','#1f415f','#0b253f','#061023']:['#627895','#226184','#124260','#061527']);g.fillRect(0,sea,1280,720-sea);
 for(let j=0;j<64;j++){
  const q=hash(j,1),y=sea+270*q*q;
  oval(g,u+(15+q*111)*sin(j*9+t),y,hash(j,7)*61+2,1+q,night?'#d4d7ed61':'#ffce7b8a');
 }
 for(let j=0;j<190;j++){
  const d=hash(j,31),x=mod(hash(j,33)*1480-t*(14+210*d),1480)-100,y=sea+297*d*d+sin(j+t)*d*3;
  oval(g,x,y,4+62*hash(j,24),.8+2*d,j%3?'#14183840':'#bce4ea64');
 }
}
function waves(g,t,x,y,w,night){
 for(let k=0;k<5;k++){
  const q=20+k*16+(k>2?80:0);
  g.beginPath();g.moveTo(-1,721);
  for(let i=0;i<=1300;i+=8){
    const phi=i*.019+t*(2+k*.4)+k*k;
    const ht=q+(4+k*1.7)*(sin(phi)+.45*cos(3.1*phi+k*.6)+sin(phi*.38+k));
    g.lineTo(i,y+ht);
  }
  g.lineTo(1280,722);g.fillStyle=['#44979f81','#2258729b','#103652b8','#183c5beb','#122642'][k];g.fill();
  g.lineWidth=2.5;g.strokeStyle=night?'#7fa1c066':'#92d2ce80';g.stroke();
 }
 for(let i=0;i<88;i++){
  const life=mod(i*.491+t*(.62+hash(i,33)),1),bow=i<42;
  const u=x+w*((bow?202:-163)-life*(bow?130:340)+hash(i,13)*22);
  const h=y+w*(4+hash(i,21)*12+17*life-4*(bow?45:16)*life*(1-life)*hash(i,17));
  g.globalAlpha=.82*(1-life);oval(g,u,h,(1+hash(i,18)*5)*(life*(bow?2:4)+.7),1.7+hash(i,21)*2.3,'#d3f3ee');
 }
 g.globalAlpha=1;
}
let ship;
export function drawPassage(g,westbound,p,night=isNight()){
 const t=p*4.8;
 g.save();g.setTransform(g.canvas.width/1280,0,0,g.canvas.height/720,0,0);
 // The packet sprite faces right. Mirror the ship, wake and headlands en route to the western isles.
 if(westbound){g.translate(1280,0);g.scale(-1,1)}
 sunset(g,night,t,p);
 if (!ship) ship = liveCanvas(1260, 820);
 const b=ship.getContext('2d');b.setTransform(2,0,0,2,630,708);b.clearRect(-315,-354,630,410);
 onSurface(b,()=>packet(true,true,t*1.58));
 const x=364+p*528,y=517+sin(t*2.48)*9,w=.99+.12*sin(PI*p);
 g.save();g.translate(x,y);g.rotate(sin(t*2.48-.68)*.038);g.scale(w,w);
 g.save();g.globalAlpha=.22;g.translate(0,23);g.scale(1,-.51);
 g.drawImage(ship,-315,-354,630,410);g.restore();
 g.drawImage(ship,-315,-354,630,410);g.restore();
 waves(g,t,x,y,w,night);
 g.restore();
}
let end;
export function castOff(westbound){
 end?.();
 if(!frontSettings.crossings||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const panel=document.createElement('div');panel.id='seaPassage';
 panel.innerHTML='<canvas width="1280" height="720"></canvas><div><small>ABOARD THE SUNFIN</small><b>'+ (westbound?'Saltwind to Vesperra':'Vesperra to Saltwind')+'</b></div><button type="button">Skip crossing</button>';
 document.body.append(panel);
 const g=panel.firstChild.getContext('2d',{alpha:false}), start=performance.now(),hp=player.hp,x=player.x,y=player.y;
 let request;
 const stop=()=>{panel.remove();cancelAnimationFrame(request);window.removeEventListener('keydown',press,true);end=undefined};
 const press=e=>{if(e.repeat)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation()}stop()};
 const next=now=>{
   const v=clamp((now-start)/4800,0,1);
   if(v>=1||player.hp<hp||state.dead||Math.hypot(x-player.x,y-player.y)>22)return stop();
   panel.style.opacity=Math.min(1,v*18,(1-v)*10);
   drawPassage(g,westbound,v);request=requestAnimationFrame(next);
 };
 panel.addEventListener('pointerdown',stop);window.addEventListener('keydown',press,true);end=stop;
 next(start);
 bell();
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
