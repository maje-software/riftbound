// Schedule overlapping head attacks only when each participant has an escape route.
import { spawnHazard } from '../combat/hazards.js';
import { PLAYER_WALK_SPEED } from '../core/constants.js';
import { fightSfx, quake } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { ahead } from './predict.js';
import { aerie, dens } from '../world/bellCaves.js';

const kiln=dens[2];
const {sin,cos,hypot,abs,PI,min,max}=Math;
const tells={maul:`Anvil · Leave the impact`,moat:`Anvil · Inside the ring or out`,fissure:`Crown · Between the faults`,cleaver:`Lash · Sidestep the sweep`,spit:`Crown · Run out of the blast`,fang:`Lash · Dodge the bite`};
export const strikeSounds={meteor:"starImpact",cross:"kilnCut",wheel:"kilnCut",wave:"ashTide",eruption:`lash`,maul:`rockBreak`,moat:`rockBreak`,fissure:`wyrmFire`,cleaver:`lash`,spit:`slam`,fang:`lash`};

// Negative values are inside the actual mark. The renderer uses the same axes and radii.
export function clearance(mark,x,y) {
  const dx=x-mark.x,dy=y-mark.y;
  if (mark.type==='moat'){
    const distance=hypot(dx,dy);
    return max(mark.wide-distance,distance-mark.r);
  }
  if (mark.type==='cleaver'||mark.type==='fissure'){
    const c=cos(mark.a),s=sin(mark.a),offset=abs(dy*c-dx*s);
    return (mark.type==='fissure'?min(offset,abs(dx*c+dy*s)):offset)-mark.r;
  }
  return hypot(dx,dy)-mark.r;
}
// Keep a reaction allowance and test positions at each impact along a single straight escape.
export function reachable(player,marks){
  const radius=max(0,max(...marks.map(m=>m.wait-m.age))-.085)*PLAYER_WALK_SPEED;
  for(let i=-1;i<72;i++){
    const angle=(i%24)*PI/12, length=i<0?0:radius*(1-Math.floor(i/24)*.31);
    const dx=cos(angle)*length,dy=sin(angle)*length;
    if(hypot(player.x+dx-kiln.x,player.y+dy-kiln.y)>kiln.r-player.r-2)continue;
    if(marks.every(m=>{
      const fraction=min(1,max(0,(m.wait-m.age-.085)*PLAYER_WALK_SPEED)/(length||1));
      return clearance(m,player.x+dx*fraction,player.y+dy*fraction)>7;
    }))return {x:player.x+dx,y:player.y+dy};
  }
  return null;
}
function volley(head,target,order,roll) {
  const final=aerie.phase===3, advanced=aerie.phase>=2;
  const p=ahead(target,.16+simRng()*(advanced?.29:.18),kiln);
  const a=simRng()*2*PI;
  const wait=(final?.523:advanced?.598:.68)+simRng()*.089+.082*order;
  const mark={head,x:p.x,y:p.y,wait,life:.283,age:0,hit:false,a,wide:0};
  if(head===0) {
    if(advanced&&roll<.35)return {...mark,type:'moat',wide:109,r:240,x:target.x+165*cos(a),y:target.y+165*sin(a),dmg:84};
    return {...mark,type:'maul',r:final?88:101,dmg:89};
  }
  if(head===1){
    if(roll<.23)return {...mark,type:'spit',r:82,dmg:69};
    return {...mark,type:'fissure',r:final?47:40,dmg:78,wait:wait+.075};
  }
  if(roll<.29)return {...mark,type:'fang',r:79,dmg:74,wait:wait-.052};
  return {...mark,type:'cleaver',r:final?58:51,dmg:88,a:Math.atan2(p.y-kiln.y+190,p.x-kiln.x-186)+.6*(simRng()-.5)};
}
function aftershock(mark,target){
  const final=aerie.phase===3,a=simRng()*2*PI,aim=ahead(target,.3+.26*simRng(),kiln);
  let x=aim.x+cos(a)*104,y=aim.y+sin(a)*104;
  const d=hypot(x-kiln.x,y-kiln.y);
  if(d>kiln.r-42){
    const scale=(kiln.r-42)/d;
    x=kiln.x+(x-kiln.x)*scale;y=kiln.y+(y-kiln.y)*scale;
  }
  return {type:'eruption',echo:true,head:mark.head,x,y,r:final?91:80,a,wide:0,wait:mark.wait+(final?.245:.3)+.093*simRng(),life:.243,age:0,hit:false,dmg:final?76:66};
}
export function triskel(dt,team){
  const final=aerie.phase===3;
  if ((aerie.clock-=dt)>0) return;
  const pending=aerie.marks.filter(m=>m.age<m.wait);
  const free=[0,1,2].filter(id=>!aerie.marks.some(m=>!m.echo&&m.head===id));
  aerie.clock=.046;
  if (!free.length)return;
  const combo=aerie.phase>1&&aerie.step<=0;
  if(combo&&free.length!==3)return;
  const count=combo?(final?3:2):1, chosen=[], players=team.map(s=>s.avatar);
  const first=Math.floor(simRng()*players.length);
  for(let i=0;i<count;i++){
    const head=free.splice(Math.floor(simRng()*free.length),1)[0];
    for(let attempt=0;attempt<13;attempt++){
      const target=players[(first+i)%players.length];
      const mark=volley(head,target,i,simRng()),echo=aftershock(mark,target);
      const overlap=[...pending,...chosen,mark,echo];
      if(players.every(p=>reachable(p,overlap))){
        chosen.push(mark,echo);
        break;
      }
    }
  }
  if(!chosen.length)return;
  aerie.marks.push(...chosen.map(m=>spawnHazard(m)));
  if(combo){
    aerie.step=3+Math.floor(simRng()*4);
    fightSfx('threeThroats');
    quake(3);
  }else aerie.step--;
  const hits=chosen.filter(m=>!m.echo);
  aerie.text=hits.length===1?tells[hits[0].type]:(hits.length===3?'Triple strike':'Twin strike')+' · '+hits.map(m=>m.type).join(' + ');
  aerie.clock=(final?.236:aerie.phase===2?.304:.445)+.102*simRng()+(combo?.072:0);
}
