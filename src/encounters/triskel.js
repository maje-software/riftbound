// Schedule overlapping head attacks only when each participant has an escape route.
import { spawnHazard } from '../combat/hazards.js';
import { PLAYER_WALK_SPEED } from '../core/constants.js';
import { fightSfx, quake } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { aerie, dens } from '../world/bellCaves.js';

const kiln=dens[2];
const {sin,cos,hypot,abs,PI,min,max}=Math;
const tells={maul:`Anvil · Leave the impact`,moat:`Anvil · Inside the ring or out`,fissure:`Crown · Between the faults`,cleaver:`Lash · Sidestep the sweep`,spit:`Crown · Run out of the blast`,fang:`Lash · Dodge the bite`};
const warnings = ['kiln:anvil', 'kiln:crown', 'kiln:lash'];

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
// The three heads contest different parts of the room. The faults rotate
// around the heart, the hammer alternates the two banks, and the blade
// shears a chord across a flank. Only direct bites and spit lock a player.
function volley(head,target,order,roll) {
  const final=aerie.phase===3, advanced=aerie.phase>=2;
  const orbit = (aerie.count * PI) / 7 + (order * PI) / 3;
  const a = orbit + (Math.floor(simRng() * 4) * PI) / 2;
  const wait = (final ? 0.545 : advanced ? 0.63 : 0.745) + simRng() * 0.085 + order * 0.128;
  const mark = { head, x: kiln.x, y: kiln.y, wait, life: 0.283, age: 0, hit: false, a, wide: 0 };
  const radial = (radius, angle = a) => ({ x: kiln.x + radius * cos(angle), y: kiln.y + radius * sin(angle) });
  const lock = { x: target.x, y: target.y };
  if(head===0) {
    if (advanced && roll < 0.52) {
      // A refuge in the eye, or retreat to the outer rim.
      const inner = aerie.count % 2 ? 102 : 221;
      return { ...mark, ...radial(52), type: 'moat', wide: inner, r: inner + 137, dmg: 84, wait: wait + 0.14 };
    }
    const bank = hypot(target.x - kiln.x, target.y - kiln.y) > 215 ? 285 : 95;
    return {
      ...mark,
      ...radial(bank, (Math.round((Math.atan2(target.y - kiln.y, target.x - kiln.x) * 4) / PI) * PI) / 4),
      type: 'maul',
      r: final ? 120 : 137,
      dmg: 89,
      wait: wait + 0.16,
    };
  }
  if(head===1){
    if (roll < 0.25) return { ...mark, ...lock, type: 'spit', r: 82, dmg: 69 };
    return { ...mark, ...radial(order ? 118 : 0), type: 'fissure', r: final ? 48 : 42, dmg: 78, wait: wait + 0.075 };
  }
  if (roll < 0.32) return { ...mark, ...lock, type: 'fang', r: 79, dmg: 74, wait: wait - 0.052 };
  // Lanes through the centre alternate with cuts across the two outer thirds.
  const lane = Math.round(((target.y - kiln.y) * cos(a) - (target.x - kiln.x) * sin(a)) / 225);
  return { ...mark, ...radial(225 * max(-1, min(1, lane)), a + PI / 2), type: 'cleaver', r: final ? 65 : 58, dmg: 88 };
}
function aftershock(mark) {
  const final = aerie.phase === 3;
  const a = mark.a + ((aerie.count % 2 ? 1 : -1) * PI) / 2;
  // Faults burst on an arm of the cross. Rings split from the inside.
  // A bite leaves its own footprint burning instead of chasing the runner.
  const step = mark.type === 'fissure' ? 255 : mark.type === 'moat' ? mark.wide * 0.58 : mark.type === 'cleaver' ? 134 : 0;
  let x = mark.x + cos(a) * step,
    y = mark.y + sin(a) * step;
  const d = hypot(x - kiln.x, y - kiln.y);
  if (d > kiln.r - 42) {
    const scale = (kiln.r - 42) / d;
    x = kiln.x + (x - kiln.x) * scale;
    y = kiln.y + (y - kiln.y) * scale;
  }
  return {
    type: 'eruption',
    echo: true,
    head: mark.head,
    x,
    y,
    r: final ? 107 : 96,
    a,
    wide: 0,
    wait: mark.wait + (final ? 0.32 : 0.4) + 0.093 * simRng(),
    life: 0.243,
    age: 0,
    hit: false,
    dmg: final ? 76 : 66,
  };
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
      const mark = volley(head, target, i, simRng()),
        echo = aftershock(mark);
      const overlap=[...pending,...chosen,mark,echo];
      if(players.every(p=>reachable(p,overlap))){
        chosen.push(mark,echo);
        break;
      }
    }
  }
  if(!chosen.length)return;
  aerie.count++;
  aerie.marks.push(...chosen.map(m=>spawnHazard(m)));
  if(combo){
    aerie.step=3+Math.floor(simRng()*4);
    quake(3);
  }else aerie.step--;
  const hits=chosen.filter(m=>!m.echo);
  for (const hit of hits) fightSfx(warnings[hit.head]);
  aerie.text=hits.length===1?tells[hits[0].type]:(hits.length===3?'Triple strike':'Twin strike')+' · '+hits.map(m=>m.type).join(' + ');
  aerie.clock=(final?.236:aerie.phase===2?.304:.445)+.102*simRng()+(combo?.072:0);
}
