import {createRng,deriveSeed,seedFromUrl,hashString} from './rng.js';
import {connectRelay} from './net/transport.js';
import {compact,DeltaEncoder,Interp} from './net/sync.js';
import {fetchHostSeed,worldRevision} from './net/joinSeed.js';
// A network guest (?mp=CODE) asks the host for its world seed before anything is built, so the map matches.
const JOIN_ROOM=(()=>{const mp=new URLSearchParams(location.search).get('mp');return mp&&mp!=='new'?mp.toUpperCase():null;})();
const HOST_SEED=JOIN_ROOM?await fetchHostSeed(JOIN_ROOM,new URLSearchParams(location.search)):null;
(()=>{
// Game state shared by the simulation (Phase 2). See MULTIPLAYER_PLAN.md.
const state={};
// Simulation -> presentation events. Game logic never touches the DOM, audio, particles or screen shake
// directly: it emits events and the client applies them in flushEvents(). In multiplayer the host sends these to guests.
// Player slots (Phase 3), declared early because emit() and the event code use them. See "Players" below.
const slots=[];
let curSlot=null,localSlot=null;
// Networking state (Phase 4); see "Networking" near the end of the file.
let emitMuted=false;
const NET_PARAMS=new URLSearchParams(location.search);
const NET={role:'solo',conn:null,status:'',room:null,myId:null,peers:new Map(),outEvents:[],sendAcc:0,SEND_HZ:20,INTERP_MS:100,ents:new Map(),interps:new Map(),badge:null};
const simEvents=[];
function emit(e){if(emitMuted)return;if(curSlot&&e.pid===undefined)e.pid=curSlot.id;simEvents.push(e);}
function setShake(v){emit({type:'shake',v,mode:'set'});}
function shakeAtLeast(v){emit({type:'shake',v,mode:'atLeast'});}
function uiChanged(what){if(what==='gear'&&curSlot)refreshAppearance();emit({type:'ui',what});}
function addDamageNumber(n){emit({type:'damageNumber',n});}
// Player input. The client keeps the live input; each tick the simulation works on a copy (state.input).
// One-off actions (cast, dash, interact, buy...) are queued by input handlers and applied at the start
// of the next tick, before any pause/death checks, so menus can still be closed while the game is paused.
const input={keys:{},holdAttack:false,aimX:0,aimY:0};
state.input={keys:{},holdAttack:false,aimX:0,aimY:0};
// queueAction() adds to a player's own queue (default: the local player); applyActions() runs the current player's.
function queueAction(a,slot=localSlot){slot.actions.push(a);}
function applyActions(){for(const a of curSlot.actions.splice(0))applyAction(a);}
function applyAction(a){switch(a.type){
 case 'character':chooseOrigin(a.classId,a.raceId,true);break;
 case 'cast':castSlot(a.slot);break;
 case 'attack':if(a.aim)player.face=Math.atan2(a.aim.y-player.y,a.aim.x-player.x);cast();break;
 case 'dash':dash(a.allowSkip!==false);break;
 case 'interact':interact();break;
 case 'moveTo':state.moveTarget=a.x==null?null:{x:a.x,y:a.y};break;
 case 'equip':if(!state.dead&&!state.won)equipRelic(a.index);break;
 case 'buy':buyOffer(a.index);break;
 case 'talent':spendTalent(a.tree,a.node);break;
 case 'openTalents':openTalents();break;
 case 'closeTalents':closeTalents();break;
 case 'closeShop':if(state.shopOpen)closeShop();break;
 case 'usePotion':usePotion(a.index);break;
 case 'frontAction':frontAction(a);break;
 case 'menuPause':state.talentsPaused=!!a.open;clearControls();break;
}}
function clearInput(slot=localSlot){slot.live.keys={};slot.live.holdAttack=false;}
// ---- Hazards: everything that can hit a player -----------------------------------------------------------
// Every hazard is created through spawnHazard(), which gives it an id (hid) and spawn time (born).
// Its later state is a pure function of that spawn data and time, so in multiplayer the host sends
// each hazard ONCE (Phase 4 hooks in here) and every client simulates it locally:
//   enemyShots      straight line: x = x0 + vx*t, removed when life runs out or when its fight ends
//                   (tags: horror / blood / arenaShot)
//   ritual.marks,   fixed circle, explodes when 'left' reaches 0 (left = total - t)
//   blood.marks
//   voidEncounter.holes  fixed position, pulls and damages by age
//   voidEncounter.rings  expanding ring from a fixed origin; radius and gap angle are functions of age
//   blood.special   Blood Eclipse: fixed origin, rings and gaps are functions of age
// Exception, sent as continuous state instead: blood.beam is anchored to the moving Amathis and its
// turn rate depends on the current phase.
// Per-player in multiplayer: 'hit' flags meaning "already hit the player" (rings, eclipse).
let nextHazardId=1;
function spawnHazard(h){h.hid=nextHazardId++;h.born=state.time;return h;}
// Every hit on the player goes through here: HP, invulnerability frames, feedback, death.
// (Split authority, Phase 3/4: each player's own client runs the "did something hit me" checks that call this.)
function hurtPlayer(dmg,inv,shake,label=null,sfx=true,shakeMode='set'){
 // Network guest: my own client decided I was hit; tell the host (it owns my HP) and show the feedback now.
 if(NET.role==='guest'&&curSlot===localSlot){player.inv=inv;NET.conn.send({k:'hit',dmg,inv},'host');const m=emitMuted;emitMuted=false;try{if(shakeMode==='atLeast')shakeAtLeast(shake);else setShake(shake);if(label)toast(label);if(sfx)gameSfx('hurt');}finally{emitMuted=m;}return;}
 player.hp=Math.max(0,player.hp-reduceIncoming(dmg));player.inv=inv;
 if(shakeMode==='atLeast')shakeAtLeast(shake);else setShake(shake);
 if(label)toast(label);if(sfx)gameSfx('hurt');
 if(player.hp<=0){state.dead=true;endScreen(false);}
}
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d',{alpha:false});
let W=innerWidth,H=innerHeight,DPR=1,renderQuality=1;
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,1,Math.sqrt(1050000/(W*H)))*renderQuality;canvas.width=Math.max(1,Math.round(W*DPR));canvas.height=Math.max(1,Math.round(H*DPR));canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='low';}
addEventListener('resize',resize);resize();
const NORTH_EXPANSION=1200,ORIGINAL_WORLD_H=3600;
const world={w:18100,h:9600}; // 72.7% larger; legacy coordinates retained where practical
// Deterministic world: the same seed builds the same map on every machine (see src/rng.js).
const worldSeed=HOST_SEED??resumeSeed()??seedFromUrl();
const rockRng=createRng(deriveSeed(worldSeed,'rocks')),treeRng=createRng(deriveSeed(worldSeed,'trees')),chestRng=createRng(deriveSeed(worldSeed,'chests'));
const simRng=createRng(deriveSeed(worldSeed,'sim'));
const shadowBorder=7000,whiteBorder=10000,sporeBorder=12900,glassBorder=15500,southBorder=6200;
const TRANSITION=850,ABYSS_BORDER=1500;
// One world-anchored boundary function drives terrain, ambience and region discovery.
function regionWarp(x,y){return 240*Math.sin(y/770)+110*Math.sin(y/290+x/1600);}
function regionWeights(x,y){const xx=x+regionWarp(x,y),yy=y+150*Math.sin(x/860);const a=terrainSmooth(shadowBorder-TRANSITION,shadowBorder+TRANSITION,xx),b=terrainSmooth(whiteBorder-TRANSITION,whiteBorder+TRANSITION,xx),c=terrainSmooth(sporeBorder-TRANSITION,sporeBorder+TRANSITION,xx),d=terrainSmooth(glassBorder-TRANSITION,glassBorder+TRANSITION,xx),south=terrainSmooth(southBorder-650,southBorder+650,yy),north=1-terrainSmooth(ABYSS_BORDER-480,ABYSS_BORDER+480,yy),forest=terrainSmooth(950,2300,xx);return [(1-a)*(1-south)*(1-north)*(1-forest),(1-a)*(1-south)*(1-north)*forest,(1-a)*(1-south)*north,a*(1-b),b*(1-c),c*(1-d),d,(1-a)*south];}
// Legacy chest ordering is retained so old campaign index-based unlocks still work.
function legacyRegion(x,y){return y>=4800&&x<6800?'cinder':x>=12900?'glass':x>=11000?'spore':x>=8900?'pale':x>=6800?'shadow':y<1200?'abyss':x<1700?'plains':'forest';}
function migrateChest(c){const id=legacyRegion(c.x,c.y);const spans={shadow:[6800,8900,shadowBorder,whiteBorder],pale:[8900,11000,whiteBorder,sporeBorder],spore:[11000,12900,sporeBorder,glassBorder],glass:[12900,14800,glassBorder,world.w]};if(spans[id]){const [a,b,d,e]=spans[id];c.x=d+(c.x-a)/(b-a)*(e-d);c.y=c.y/6800*world.h;}else if(id==='cinder')c.y=southBorder+(c.y-4800)/2000*(world.h-southBorder);return c;}

const regions=[{id:'plains',name:'Sunlit Plains',color:'#a9b979',roots:[65.4,73.4,55,82.4],beat:.86},{id:'forest',name:'Drowned Hollow',color:'#7b9ba3',roots:[55,49,58.27,41.2],beat:.72},{id:'abyss',name:'Crimson-Frost Abyss',color:'#e06486',roots:[41.2,46.25,43.65,36.7],beat:.48},{id:'shadow',name:'Shadow Wastes',color:'#a98adf',roots:[43.65,51.91,38.89,46.25],beat:.65},{id:'pale',name:'Pale Exile',color:'#d8d6e5',roots:[82.4,73.4,65.4,92.5],beat:1.0},{id:'spore',name:'Luminous Mycelium',color:'#6fe4b9',roots:[55,82.4,65.4,73.4],beat:.62},{id:'glass',name:'Shattered Meridian',color:'#eab56d',roots:[55,58.27,73.4,46.25],beat:.57},{id:'cinder',name:'Cinder Sea',color:'#ff7950',roots:[41.2,38.89,49,36.7],beat:.49}];
function regionAt(x,y){return y>=southBorder&&x<shadowBorder?regions[7]:x>=glassBorder?regions[6]:x>=sporeBorder?regions[5]:x>=whiteBorder?regions[4]:x>=shadowBorder?regions[3]:y<ABYSS_BORDER?regions[2]:x<1700?regions[0]:regions[1];}

// ---- Origins & The Verdant Covenant (room-scoped dungeon) ----
const CLASS_DEFS={warrior:{name:'Warrior',color:'#f59a51',hp:30,atk:5,def:10,haste:0,crit:0,move:1,melee:1,desc:'Frontline fighter · heavy armour, cleaving greatblade, ground quake.',names:['Cleave','Earthshatter','Warquake','Second Wind','Charge'],labels:['Iron cleave','Earthshatter','Warquake','Second Wind','Charge'],cost:[6.5,10,11,12.5,9],cd:[.39,2.1,6.5,5.5,3]},necromancer:{name:'Necromancer',color:'#83e9a1',hp:0,atk:1,def:0,haste:4,crit:0,move:1,melee:0,desc:'Soul caster · death bolts, chilling curse and three pursuing spirit familiars.',names:['Soulbolt','Gravebind','Raise Dead','Siphon','Soulwalk'],labels:['Soulbolt','Gravebind','Raise Dead','Siphon','Soulwalk'],cost:[5.5,10,12,12,9],cd:[.43,2.1,7.5,5.5,3]},mage:{name:'Mage',color:'#74d7ff',hp:-8,atk:5,def:0,haste:8,crit:4,move:1,melee:0,desc:'Elemental artillery · arcane missiles, expansive frost and meteor storms.',names:['Arcane','Frost','Meteor','Renewal','Blink'],labels:['Arcane bolt','Frost nova','Meteor storm','Renewal','Blink'],cost:[6,9,13,12.5,8],cd:[.36,1.8,6,5.5,3]},shadowstalker:{name:'Shadowstalker',color:'#c59aff',hp:-2,atk:3,def:0,haste:5,crit:10,move:1.13,melee:.8,desc:'Agile assassin · throwing blades, shadow burst, ambush and rapid evasion.',names:['Nightblade','Smoke','Ambush','Leech','Shadowstep'],labels:['Nightblade','Smoke burst','Ambush','Leech','Shadowstep'],cost:[5,9,11,12.5,7],cd:[.29,1.8,6,5.5,2.5]}};
const RACE_DEFS={human:{name:'Human',skin:'#e3ae83',hp:5,atk:0,def:0,crit:2,desc:'Adaptable · +5 vitality, +2 critical chance'},sylvan:{name:'Sylvan',skin:'#a4c99c',hp:0,atk:0,def:0,crit:4,desc:'Forest-born · +4 critical chance'},dreadborn:{name:'Dreadborn',skin:'#d16c6c',hp:10,atk:1,def:0,crit:0,desc:'Horned exile · +10 vitality, +1 attack'},stonekin:{name:'Stonekin',skin:'#a8a6b0',hp:15,atk:0,def:5,crit:0,desc:'Living stone · +15 vitality, +5 defense'}};
function classOf(a=player){return CLASS_DEFS[a.classId]||CLASS_DEFS.warrior;}
function raceOf(a=player){return RACE_DEFS[a.raceId]||RACE_DEFS.human;}
function validClass(v){return Object.hasOwn(CLASS_DEFS,v)?v:'warrior';}
function validRace(v){return Object.hasOwn(RACE_DEFS,v)?v:'human';}
function refreshAppearance(){player.look={};for(const [k,v] of Object.entries(gear))if(v)player.look[k]={id:v.id,name:v.name,rarity:v.rarity||'Common',enchant:v.enchant||0};}
function chooseOrigin(c,r,lock=false){if(player.originLocked)return false;c=validClass(c);r=validRace(r);const old=player.classId?classOf():{hp:0,atk:0},oldRace=player.raceId?raceOf():{hp:0,atk:0};player.classId=c;player.raceId=r;const d=classOf(),race=raceOf(),dh=d.hp+race.hp-old.hp-oldRace.hp;player.max=Math.max(1,player.max+dh);player.hp=clamp(player.hp+dh,1,player.max);player.shotDamage=Math.max(1,player.shotDamage+d.atk+race.atk-old.atk-oldRace.atk);skills.forEach((s,i)=>Object.assign(s,{name:d.names[i],label:d.labels[i],cost:d.cost[i],cd:d.cd[i]}));if(lock)player.originLocked=true;if(gear.mainhand?.id==='gear_ice_katana_001'||gear.mainhand?.id?.startsWith('gear_origin_')){const name={warrior:'Azure Hellfrost',necromancer:'Gravecaller Scepter',mage:'Astral Focus',shadowstalker:'Nightglass Blade'}[c];gear.mainhand={...gear.mainhand,id:'gear_origin_'+c,name,description:d.desc,lore:'The weapon of your chosen origin.',icon:c==='warrior'?'⚔':c==='necromancer'?'☠':c==='mage'?'✦':'✧'};}refreshAppearance();uiChanged('skills');uiChanged('gear');return true;}
function classPortrait(id){const d=CLASS_DEFS[id],c=d.color,weapon=id==='mage'?'<path d="M47 64L61 21" stroke="#9c8b7b" stroke-width="4"/><circle cx="62" cy="20" r="7" fill="'+c+'"/>':id==='necromancer'?'<path d="M47 64L61 20" stroke="#77695b" stroke-width="4"/><path d="M54 23L61 10L68 23L61 29Z" fill="'+c+'"/>':'<path d="M47 62L69 19L65 14L43 54Z" fill="'+c+'" stroke="#f0eef2"/><path d="M40 51L52 58" stroke="#e0c49b" stroke-width="3"/>';return `<svg viewBox="0 0 80 82" class="originPortrait"><ellipse cx="39" cy="73" rx="23" ry="6" fill="#080d15"/><path d="M24 37L15 69L32 62L39 75L47 63L56 69L53 38Z" fill="#293041" stroke="${c}"/><path d="M26 34L14 42L24 54L39 59L54 54L64 42L52 34Z" fill="#283541" stroke="${c}" stroke-width="2"/><path d="M28 34L25 22L39 ${id==='mage'?4:id==='necromancer'?12:16}L53 22L50 34L39 42Z" fill="#192330" stroke="${c}" stroke-width="2"/><path d="M31 29L36 31M42 31L47 29" stroke="${c}" stroke-width="3"/>${weapon}</svg>`;}
function syncClassHud(){const d=classOf();for(let i=0;i<5;i++){const b=skillUI[i].b;if(b.dataset.origin===player.classId)continue;b.dataset.origin=player.classId||'legacy';b.querySelector('b').textContent=(i+1)+' · '+d.names[i].toUpperCase();b.querySelector(':scope > span:not(.skill-art)').textContent=d.labels[i];b.querySelector('.skill-art').style.setProperty('--spell-color',d.color);const sv=b.querySelector('svg'),mark=[{warrior:'⚔',necromancer:'☠',mage:'✦',shadowstalker:'✧'}, {warrior:'◆',necromancer:'✣',mage:'❄',shadowstalker:'☁'}, {warrior:'◉',necromancer:'♟',mage:'☄',shadowstalker:'☾'}, {warrior:'✚',necromancer:'♥',mage:'✚',shadowstalker:'✚'}, {warrior:'➤',necromancer:'◈',mage:'◇',shadowstalker:'➟'}][i][player.classId||'warrior'];sv.innerHTML=`<circle cx="20" cy="20" r="15" fill="${d.color}22" stroke="${d.color}" stroke-opacity=".7"/><path d="M20 3L37 20L20 37L3 20Z" stroke="${d.color}55" fill="none"/><text x="20" y="22" dominant-baseline="middle" text-anchor="middle" font-size="27" fill="${d.color}">${mark}</text>`;b.title=d.labels[i]+' · '+skills[i].cost+' Ember';} }
function originColor(slot,fallback){const it=player.look?.[slot];if(!it||it.id?.startsWith('gear_'))return fallback;const h=hashString(it.name||it.id)%360,rar=it.rarity==='Legendary'?42:it.rarity==='Epic'?280:it.rarity==='Rare'?195:h;return `hsl(${(rar+h%24)%360} ${it.rarity==='Common'?28:63}% ${it.enchant?55:39}%)`;}
function originPoly(pts,fill,stroke='#130e1a',width=1.3){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function drawOrigin(){const a=player,d=classOf(),race=raceOf(),id=a.classId||'warrior',t=state.time,death=state.downed?.55:state.deathSequence?clamp(state.deathAge/DEATH_DURATION,0,1):0,fall=clamp((death-.08)/.35,0,1),walk=a.walkBlend||0,step=Math.sin(a.walkCycle||0)*3.5*walk,bob=Math.abs(step)*.5,armor=originColor('chest',id==='warrior'?'#9e2838':id==='necro'?'#274d3f':id==='necromancer'?'#284d3d':id==='mage'?'#314e82':'#332448'),helm=originColor('head',armor),boots=originColor('legs','#242436'),glove=originColor('hands',armor),wcolor=a.bloodWeapon?'#ff466e':originColor('mainhand',id==='warrior'?'#c48aff':d.color);ctx.save();ctx.translate(a.x,a.y);ctx.fillStyle='#05070db0';ctx.beginPath();ctx.ellipse(0,10,19,8,0,0,6.283);ctx.fill();if(a.guardUntil>t){ctx.strokeStyle='#e8cc8d88';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-3,26,23,0,0,6.283);ctx.stroke();}if(a.emberRegenBuff>0){ctx.strokeStyle='#8effad';ctx.beginPath();ctx.ellipse(0,8,22+Math.sin(t*5)*2,9,0,0,6.283);ctx.stroke();}ctx.save();ctx.translate(0,-bob-state.rockHop+fall*8);ctx.rotate(fall*1.45);ctx.globalAlpha=(1-clamp((death-.65)/.35,0,1))*(a.inv>0&&!state.dead&&Math.floor(t*18)%2===0?.52:1);ctx.scale(Math.cos(a.face)<0?-1:1,1);
 // Cloth, boots and distinct plate silhouettes.
 originPoly([[-10,-5],[-17,18],[-4,13],[0,20],[13,16],[15,-4]],armor);originPoly([[-10,7],[-2,7],[-3,18+step],[-12,19+step]],boots);originPoly([[2,7],[9,7],[13,19-step],[3,18-step]],boots);
 const broad=(id==='warrior'?19:id==='shadowstalker'?12:15)+(a.raceId==='stonekin'?3:0);originPoly([[-broad,-13],[-10,-18],[10,-18],[broad,-13],[11,7],[0,12],[-11,7]],armor);originPoly([[-9,-10],[9,-10],[7,4],[0,8],[-7,4]],'#161e2d',d.color,.8);for(let s of [-1,1]){originPoly([[s*9,-16],[s*broad,-20],[s*(broad+3),-10],[s*13,-5]],glove,d.color,1);originPoly([[s*12,-8],[s*17,-7],[s*18,5],[s*13,8]],glove);}
 if(id==='warrior'){for(let i=0;i<3;i++)originPoly([[-9,-5+i*4],[9,-5+i*4],[7,-2+i*4],[-7,-2+i*4]],armor,d.color,.5);}
 // Faces and race features stay visible beneath class-specific helmets.
 ctx.fillStyle=race.skin;ctx.beginPath();ctx.ellipse(0,-23,10,11,0,0,6.283);ctx.fill();if(a.raceId==='sylvan')for(const s of [-1,1])originPoly([[s*8,-23],[s*18,-31],[s*12,-17]],race.skin);if(a.raceId==='dreadborn')for(const s of [-1,1])originPoly([[s*8,-29],[s*17,-41],[s*15,-22]],'#c5a2a3');if(a.raceId==='stonekin'){ctx.strokeStyle='#5e5868';ctx.beginPath();ctx.moveTo(-5,-33);ctx.lineTo(-2,-24);ctx.lineTo(-7,-17);ctx.stroke();}
 if(id==='mage')originPoly([[-15,-26],[-5,-38],[2,-46],[9,-30],[15,-25]],helm,d.color);else if(id==='necromancer')originPoly([[-13,-18],[-14,-32],[0,-39],[14,-32],[13,-18],[8,-28],[-8,-28]],helm,d.color);else if(id==='warrior')originPoly([[-13,-22],[-10,-34],[0,-37],[10,-34],[13,-22],[7,-20],[-7,-20]],helm,d.color);else originPoly([[-12,-22],[-9,-33],[0,-35],[11,-31],[13,-19],[7,-15],[-7,-15]],helm);ctx.fillStyle=d.color;ctx.fillRect(-6,-24,4,2);ctx.fillRect(2,-24,4,2);if(a.look?.offhand){ctx.fillStyle=originColor('offhand',d.color);ctx.strokeStyle=d.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-20,-8);ctx.lineTo(-29,-1);ctx.lineTo(-25,13);ctx.lineTo(-14,7);ctx.lineTo(-13,-3);ctx.closePath();ctx.fill();ctx.stroke();}if(a.look?.chest?.rarity==='Legendary'){ctx.strokeStyle='#f4d18c';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-11,-15);ctx.lineTo(0,-6);ctx.lineTo(11,-15);ctx.stroke();}ctx.restore();
 // The attack animation follows the same blade pose used by the hit test.
 if(!state.dead){const angle=bladePose().angle;ctx.save();ctx.translate(0,-bob-state.rockHop-4);ctx.rotate(angle);ctx.lineCap='round';if(id==='mage'||id==='necromancer'){ctx.strokeStyle='#211c24';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(8,1);ctx.lineTo(35,-7);ctx.stroke();ctx.strokeStyle=wcolor;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=wcolor;ctx.beginPath();ctx.arc(38,-8,6+Math.sin(t*6)*1.5,0,6.283);ctx.fill();for(let i=0;i<3;i++){const b=t*4+i*2.094;ctx.strokeStyle=wcolor;ctx.beginPath();ctx.ellipse(38,-8,12,5,b,0,4);ctx.stroke();}}else{ctx.fillStyle='#161421';ctx.fillRect(9,-3,13,6);originPoly([[19,-7],[24,-7],[24,7],[19,7]],wcolor);originPoly([[23,-5],[53,-13],[44,1],[23,4]],wcolor,'#f9d9ff',1.2);for(let i=0;i<5;i++){const x=25+i*5,y=-i*1.7,f=5+Math.sin(t*12+i*2)*4;originPoly([[x-3,y],[x+2,y-f-5],[x+5,y]],id==='warrior'?'#ac4cffaa':wcolor,null);}}if(a.swordSwing>0){ctx.strokeStyle=wcolor;ctx.globalAlpha=a.swordSwing/.24*.55;ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,46,-.8,.75);ctx.stroke();}ctx.restore();}
 if(id==='necromancer'&&a.minionUntil>t){for(let i=0;i<3;i++){const q=t*2+i*2.094,x=Math.cos(q)*52,y=Math.sin(q)*40-9;ctx.fillStyle='#6af4a5aa';ctx.beginPath();ctx.ellipse(x,y,7,10,0,0,6.283);ctx.fill();ctx.fillStyle='#172c26';ctx.fillRect(x-3,y-2,2,2);ctx.fillRect(x+2,y-2,2,2);}}
 if(death>0){ctx.globalAlpha=1-death;ctx.strokeStyle=d.color;ctx.beginPath();ctx.ellipse(0,7,15+death*45,7+death*20,0,0,6.283);ctx.stroke();for(let i=0;i<15;i++){const q=i*2.4;ctx.fillStyle=d.color;ctx.fillRect(Math.cos(q)*death*55,Math.sin(q)*death*38-death*24,3,3);}}ctx.restore();}
function setupOrigins(){const root=document.getElementById('originPicker');if(!root)return;function render(){root.innerHTML=`<div class="originHeading">CHOOSE YOUR ORIGIN <small>CLASS & RACE</small></div><div class="originClasses">${Object.entries(CLASS_DEFS).map(([id,d])=>`<button type="button" class="originChoice ${profile.classId===id?'chosen':''}" data-class="${id}" style="--origin:${d.color}">${classPortrait(id)}<b>${d.name}</b><small>${d.desc}</small></button>`).join('')}</div><div class="originRaces">${Object.entries(RACE_DEFS).map(([id,d])=>`<button type="button" class="raceChoice ${profile.raceId===id?'chosen':''}" data-race="${id}" title="${d.desc}"><i style="background:${d.skin}"></i>${d.name}</button>`).join('')}</div><p class="originDetail">${RACE_DEFS[profile.raceId].desc} · Left click basic attack, 1–5 class powers.</p>`;}root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.dataset.class)profile.classId=validClass(b.dataset.class);if(b.dataset.race)profile.raceId=validRace(b.dataset.race);saveProfile();render();});render();}
// All players in a room share one dungeon run. Pocket coordinates never overlap the overworld.
const OVERWORLD_WIDTH=18100,DUNGEON_BOUNDS={left:18600,right:22300,top:2000,bottom:5200};
function cameraRight(){return dungeonInside(player.x,player.y)?DUNGEON_BOUNDS.right:OVERWORLD_WIDTH;}
function dungeonInside(x,y){const b=DUNGEON_BOUNDS;return x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom;}
const dungeonEntrance={x:5500,y:4550},dungeonStart={x:19020,y:4650},dungeonRooms=[{x:19300,y:3650,name:'The Rootbound Gate',boss:'Thornmaw',title:'Thornmaw · The Living Bulwark',color:'#8cc875',hp:2350,damage:34},{x:20420,y:3000,name:'The Elemental Confluence',boss:'Veyra',title:'Veyra · Heart of the Tempest',color:'#7adfff',hp:3350,damage:42},{x:21550,y:3650,name:'The Elderheart',boss:'Auralon',title:'Auralon · The Antlered Warden',color:'#e4c66b',hp:5400,damage:48}];
const dungeon={active:false,run:0,stage:0,mode:'idle',hazards:[],empty:0,scale:1,subtitle:'',subtitleUntil:0,cleared:0};
function dungeonParty(){return slots.filter(s=>dungeonInside(s.avatar.x,s.avatar.y));}
function dungeonLiving(){return dungeonParty().filter(s=>!s.sim.dead);}
function dungeonPortalNear(){return Math.hypot(player.x-dungeonEntrance.x,player.y-dungeonEntrance.y)<100;}
function dungeonTeleport(x,y){clearControls();for(const arr of [projectiles,stormZones])for(let i=arr.length-1;i>=0;i--)if(arr[i].pid===curSlot.id)arr.splice(i,1);player.minionUntil=0;player.x=x;player.y=y;player.tp=(player.tp||0)+1;player.dash=0;player.inv=Math.max(player.inv,2);if(curSlot===localSlot){cam.x=clamp(x-W/2,0,cameraRight()-W);cam.y=clamp(y-H/2,0,world.h-H);}}
function dungeonReset(){for(let i=enemies.length-1;i>=0;i--)if(enemies[i].dungeonMob)enemies.splice(i,1);for(const arr of [projectiles,enemyShots,stormZones,pickups])for(let i=arr.length-1;i>=0;i--)if(dungeonInside(arr[i].x,arr[i].y))arr.splice(i,1);Object.assign(dungeon,{active:false,stage:0,mode:'idle',hazards:[],empty:0,subtitle:'',subtitleUntil:0});}
function dungeonInteract(){if(!dungeonInside(player.x,player.y)&&!dungeonPortalNear())return false;if(!dungeonInside(player.x,player.y)){if(player.level<25){toast('VERDANT COVENANT · LEVEL 25 REQUIRED (RECOMMENDED 25–30)');return true;}if(!dungeon.active&&encounterActive()){toast('FINISH THE ACTIVE WORLD ENCOUNTER FIRST');return true;}if(!dungeon.active){dungeonReset();dungeon.active=true;dungeon.run++;dungeon.mode='ready';}if(dungeon.mode==='complete'){toast('THIS RUN IS COMPLETE · WAIT UNTIL EVERYONE EXITS');return true;}dungeonTeleport(dungeonStart.x,dungeonStart.y);progress().waypoints.includes('verdant')||progress().waypoints.push('verdant');toast('THE VERDANT COVENANT · ENTERED INSTANCE');return true;}
 if(Math.hypot(player.x-dungeonStart.x,player.y-dungeonStart.y)<100||dungeon.mode==='complete'&&Math.hypot(player.x-dungeonRooms[2].x,player.y-dungeonRooms[2].y)<180){const wp=waypoints.find(w=>w.id==='verdant');dungeonTeleport(wp.x,wp.y);toast('RETURNED TO THE HOLLOW');if(!dungeonParty().length)dungeonReset();return true;}
 const r=dungeonRooms[dungeon.stage];if(dungeon.mode==='ready'&&r&&Math.hypot(player.x-r.x,player.y-r.y)<180){startDungeonWing();return true;}return false;}
function dungeonHint(){if(dungeonPortalNear()&&!dungeonInside(player.x,player.y))return 'E · VERDANT COVENANT · LEVEL 25–30';if(!dungeonInside(player.x,player.y))return '';if(Math.hypot(player.x-dungeonStart.x,player.y-dungeonStart.y)<100)return 'E · LEAVE DUNGEON';if(dungeon.mode==='complete')return 'E · RETURN VIA ELDERHEART OR ENTRANCE';const r=dungeonRooms[dungeon.stage];return dungeon.mode==='ready'&&r&&Math.hypot(player.x-r.x,player.y-r.y)<180?'E · AWAKEN '+r.name.toUpperCase():'';}
function dungeonMob(x,y,type,room,boss=false){const scale=dungeon.scale, hp=Math.round((boss?room.hp:type===1?260:330)*scale);return {kind:boss?'covenantBoss':'covenantTrash',dungeonMob:true,dungeonBoss:boss,wing:dungeon.stage,variant:type,x,y,homeX:x,homeY:y,hp,max:hp,r:boss?65:type===1?19:24,speed:boss?75:105,hit:0,slow:0,arrival:1.2,attackIn:2+simRng(),phase:1,seed:simRng()*6.28,ai:{state:'combat'}};}
function startDungeonWing(){const r=dungeonRooms[dungeon.stage];dungeon.scale=1+.64*Math.max(0,dungeonLiving().length-1);dungeon.mode='trash';dungeon.hazards=[];for(let i=0;i<6+dungeon.stage*2;i++){const a=i*2.39996;enemies.push(dungeonMob(r.x+Math.cos(a)*(180+i*9),r.y+Math.sin(a)*(180+i*9),i%3,r));}dungeonBroadcast('THE '+r.name.toUpperCase()+' · CLEAR THE GUARDIANS');}
const natureLines=['You tread upon the bones of the first forest. Kneel before the Elderheart.','The roots remember. Rise, children of earth and storm.','I am the storm in the branches, the fire within the seed. Nature will not yield!','The forest... shall dream again.'];
function dungeonBroadcast(text,voice=-1){dungeon.subtitle=voice>=0?'Auralon: '+natureLines[voice]:text;dungeon.subtitleUntil=state.time+(voice>=0?9:5);for(const s of dungeonParty())asPlayer(s,()=>{toast(text);if(voice>=0)emit({type:'natureVoice',i:voice});});}
function dungeonMark(x,y,r,damage,kind){if(dungeon.hazards.length>=30)return;dungeon.hazards.push(spawnHazard({x,y,r,damage,kind,age:0,hit:false}));}
function dungeonShot(e,a,v,damage){if(enemyShots.length<180)enemyShots.push(spawnHazard({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:2.4,r:9,damage,natureShot:true,wing:e.wing}));}
function updateDungeonMob(e,dt){const party=dungeonLiving();if(!party.length||e.hp<=0)return;const threat=s=>Math.hypot(s.avatar.x-e.x,s.avatar.y-e.y)*(s.avatar.classId==='warrior'?.78:1);const s=party.reduce((a,b)=>threat(a)<threat(b)?a:b);asPlayer(s,()=>{const r=dungeonRooms[e.wing],dx=player.x-e.x,dy=player.y-e.y,dd=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx),ranged=!e.dungeonBoss&&e.variant===1;e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);e.arrival=Math.max(0,e.arrival-dt);if(e.arrival>0)return;const speed=e.speed*(e.slow>0?.55:1),target=ranged?240:e.dungeonBoss?100:38;if(dd>target)moveEntity(e,dx/dd*speed*dt,dy/dd*speed*dt);if(dd<e.r+player.r+8&&player.inv<=0)hurtPlayer(e.dungeonBoss?r.damage:18+e.wing*4,.65,8,'VERDANT ASSAULT');e.attackIn-=dt;if(e.attackIn>0)return;if(!e.dungeonBoss){e.attackIn=2.8+simRng();if(ranged&&dd<550)dungeonShot(e,a,250,18+e.wing*5);else if(e.variant===2&&dd<260)dungeonMark(player.x,player.y,53,24+e.wing*4,'root');return;}const phase=e.hp/e.max<.35?3:e.hp/e.max<.7?2:1;if(phase!==e.phase){e.phase=phase;dungeonBroadcast(r.boss.toUpperCase()+' · NATURE AWAKENS',e.wing===2?phase-1:-1);if(e.wing===2){for(let k=0;k<phase;k++){const a=k*2.4;enemies.push(dungeonMob(e.x+Math.cos(a)*115,e.y+Math.sin(a)*115,k%3,r));}}}e.attackIn=3.7-phase*.45;const px=clamp(player.x+Math.cos(player.face)*player.walkBlend*72,DUNGEON_BOUNDS.left+30,DUNGEON_BOUNDS.right-30),py=clamp(player.y+Math.sin(player.face)*player.walkBlend*72,DUNGEON_BOUNDS.top+30,DUNGEON_BOUNDS.bottom-30);e.pattern=(e.pattern||0)+1;if(e.wing===0){for(let k=0;k<3+phase;k++)dungeonMark(px+Math.cos(k*2.4)*k*34,py+Math.sin(k*2.4)*k*34,52+phase*8,r.damage,'root');}else if(e.wing===1){for(let k=0;k<8+phase*3;k++)dungeonShot(e,a+k*6.283/(8+phase*3),240+phase*35,r.damage*.72);for(let k=0;k<phase;k++)dungeonMark(px+k*72-50,py,68,r.damage,'storm');}else{for(let k=0;k<4+phase;k++){const a2=k*2.39996+e.pattern;dungeonMark(px+Math.cos(a2)*k*43,py+Math.sin(a2)*k*43,66,r.damage,'bloom');}if(e.pattern%2===0)for(let k=0;k<10+phase*2;k++)dungeonShot(e,a+k*6.283/(10+phase*2),270,r.damage*.64);}});}
function dungeonKill(e){e.respawn=0;if(!e.dungeonBoss){gainXp(5+e.wing*3);spawnLoot(e);return;}for(const s of dungeonParty())asPlayer(s,()=>{if(state.dead||Math.hypot(player.x-e.x,player.y-e.y)>1400)return;gainXp(30+e.wing*15);grantCurrency('coin',12+e.wing*6);grantCurrency('hide',4+e.wing);const base={equipSlot:['chest','offhand','mainhand'][e.wing],name:['Thornmaw Carapace','Veyra’s Elemental Heart','Auralon’s Elderbranch'][e.wing],icon:['⬟','◆','⚔'][e.wing],stats:[{vitality:35,defense:10},{attack:15,haste:8},{attack:28,crit:8}][e.wing]};addRelic(base,e.wing===2?'Legendary':'Epic');uiChanged('bag');});dungeon.hazards=[];for(const m of enemies)if(m.dungeonMob&&!m.dungeonBoss&&m.hp>0){m.hp=0;m.rewarded=true;}for(let i=enemyShots.length-1;i>=0;i--)if(enemyShots[i].natureShot)enemyShots.splice(i,1);if(e.wing===2){dungeon.mode='complete';dungeon.cleared++;for(const s of dungeonParty())asPlayer(s,()=>{if(Math.hypot(player.x-e.x,player.y-e.y)<1400&&!state.dead&&!progress().bosses.includes('verdant'))progress().bosses.push('verdant');});dungeonBroadcast('AURALON FALLS · THE COVENANT IS RESTORED',3);}else{dungeon.stage++;dungeon.mode='ready';dungeonBroadcast('THE PATH OPENS · PROCEED TO '+dungeonRooms[dungeon.stage].name.toUpperCase());}}
function updateDungeon(dt){if(!dungeon.active)return;if(!dungeonParty().length){dungeon.empty+=dt;if(dungeon.empty>2)dungeonReset();return;}dungeon.empty=0;if(!dungeonLiving().length)return;if(dungeon.mode==='trash'&&!enemies.some(e=>e.dungeonMob&&e.hp>0)){const r=dungeonRooms[dungeon.stage];dungeon.mode='boss';enemies.push(dungeonMob(r.x,r.y,0,r,true));dungeonBroadcast(r.title.toUpperCase(),dungeon.stage===2?0:-1);}tickDungeonHazards(dt);}
// Warning circles: sent to guests once (spawnHazard); each player's own client decides whether it was hit.
function tickDungeonHazards(dt){for(let i=dungeon.hazards.length-1;i>=0;i--){const h=dungeon.hazards[i];h.age+=dt;if(h.age>=1.15&&!h.hit){h.hit=true;forEachHittable(()=>{if(player.inv<=0&&Math.hypot(player.x-h.x,player.y-h.y)<h.r+player.r)hurtPlayer(h.damage,.7,12,'NATURE · '+h.kind.toUpperCase());});}if(h.age>1.75)dungeon.hazards.splice(i,1);}}
let natureVoiceAudio=null;function playNatureVoice(i){if(audioMuted)return;try{if(natureVoiceAudio)natureVoiceAudio.pause();natureVoiceAudio=new Audio((import.meta.env?.BASE_URL||'./')+'assets/nature-voice-'+i+'.mp3');natureVoiceAudio.volume=Math.min(.85,frontSettings.fx);natureVoiceAudio.play().catch(()=>{});}catch(_){} }
function initCovenantWorld(){// Preserve original chest identifiers for migration; retain only three per biome.
 chests.forEach((c,i)=>c.legacyId=i);const kept=[];for(const reg of regions){const pool=chests.filter(c=>regionAt(c.x,c.y).id===reg.id&&!collides(c.x,c.y,20)&&Math.hypot(c.x-respawnPoint.x,c.y-respawnPoint.y)>650);for(let n=0;n<3&&pool.length;n++){const q=pool.splice(Math.floor(hash2(n+9,worldSeed+reg.name.length)*pool.length),1)[0];if(n===2&&q.rarity==='Common')q.rarity='Rare';kept.push(q);}}kept.sort((a,b)=>a.legacyId-b.legacyId);chests.splice(0,chests.length,...kept);
 for(let k=0;k<chests.length;k++){const c=chests[k],reg=regions.indexOf(regionAt(c.x,c.y)),n=3+(reg>3?1:0);for(let i=0;i<n;i++){let p=null;for(let j=0;j<20;j++){const a=i*6.283/n+j*.39,r=85+j*8,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;if(!collides(x,y,20)){p={x,y};break;}}if(!p)continue;const kind=['prairieProwler','stalker','demon','boneguard','rareBrute','stalker','skeletonArcher','brute'][reg],hp=55+reg*25+i*8;enemies.push({kind,...p,homeX:p.x,homeY:p.y,hp,max:hp,r:18,speed:80+reg*5,hit:0,slow:0,guardId:c.legacyId,respawn:0,respawnDelay:90,homePatrolIndex:0,ai:{state:'idle',returnX:null,returnY:null,aggroRadius:340,leashDistance:480,combatSpeed:1.2,returnSpeed:1.55}});}}
 for(const o of discoveries.filter(o=>o.kind==='cache')){const ri=regions.findIndex(r=>r.id===o.region);for(let i=0;i<2;i++){let p=null;for(let j=0;j<20;j++){const a=i*Math.PI+j*.5,x=o.x+Math.cos(a)*(90+j*5),y=o.y+Math.sin(a)*(90+j*5);if(!collides(x,y,20)){p={x,y};break;}}if(!p)continue;const hp=70+ri*25;enemies.push({kind:ri===2?'demon':ri>=3?'boneguard':'stalker',...p,homeX:p.x,homeY:p.y,hp,max:hp,r:18,speed:82+ri*4,hit:0,slow:0,cacheGuard:o.id,respawn:0,respawnDelay:90,homePatrolIndex:0,ai:{state:'idle',returnX:null,returnY:null,aggroRadius:340,leashDistance:480,combatSpeed:1.2,returnSpeed:1.55}});}}
 for(let i=0;i<150;i++){const a=i*2.39996,r=Math.sqrt(i)*22,x=5500+Math.cos(a)*r,y=4550+Math.sin(a)*r;if(worldClear(x,y,160)){Object.assign(dungeonEntrance,{x,y});break;}}
 const wp={id:'verdant',name:'Verdant Covenant entrance',x:dungeonEntrance.x-130,y:dungeonEntrance.y};for(let i=0;i<24;i++){const a=i*2.39996,x=dungeonEntrance.x+Math.cos(a)*135,y=dungeonEntrance.y+Math.sin(a)*135;if(!collides(x,y,30)){wp.x=x;wp.y=y;break;}}waypoints.push(wp);world.w=22600;
}
function chestGuardCount(c){return enemies.filter(e=>e.guardId===c.legacyId&&e.hp>0).length;}
function drawPortal(x,y,exit=false){ctx.save();ctx.translate(x,y);ctx.fillStyle='#061d14';ctx.beginPath();ctx.ellipse(0,8,47,24,0,0,6.283);ctx.fill();ctx.strokeStyle='#7edbb0';ctx.lineWidth=3;ctx.stroke();for(let i=0;i<8;i++){const a=i*6.283/8+state.time*.2;ctx.strokeStyle='#39563b';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(Math.cos(a)*47,Math.sin(a)*23);ctx.quadraticCurveTo(Math.cos(a)*55,-25,Math.cos(a)*26,-72+Math.sin(a)*9);ctx.stroke();}ctx.fillStyle='#b8f5a2';ctx.globalAlpha=.6+.2*Math.sin(state.time*3);ctx.beginPath();ctx.ellipse(0,-29,22,40,0,0,6.283);ctx.fill();ctx.globalAlpha=1;ctx.font='bold 11px Georgia';ctx.textAlign='center';ctx.fillText(exit?'RETURN PORTAL':'THE VERDANT COVENANT',0,40);ctx.restore();}
let dungeonArt=null;function getDungeonArt(){if(dungeonArt)return dungeonArt;const b=DUNGEON_BOUNDS,c=terrainCanvas(925,800),g=c.getContext('2d');const rng=createRng(89431);g.fillStyle='#162c24';g.fillRect(0,0,c.width,c.height);const data=g.getImageData(0,0,c.width,c.height);for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4,n=terrainHash(x,y,71219),v=Math.sin(x*.036+Math.sin(y*.025)*3)*5+Math.cos(y*.055+x*.013)*4+8*n;data.data[i]=21+v;data.data[i+1]=39+v*1.6;data.data[i+2]=31+v*.85;}g.putImageData(data,0,0);for(let i=0;i<9000;i++){const x=rng()*925,y=rng()*800,r=2+rng()*8;g.fillStyle=['#25463222','#39573a44','#53683b38','#0a1f1b55','#7b8b4b22'][i%5];g.beginPath();g.ellipse(x,y,r,r*.65,0,0,6.283);g.fill();}function pos(x,y){return [(x-b.left)/4,(y-b.top)/4];}const path=[dungeonStart,...dungeonRooms];const [vx,vy]=pos(dungeonRooms[1].x,dungeonRooms[1].y);g.lineCap='round';for(const w of [37,27,19]){g.strokeStyle=w===37?'#102f33':w===27?'#326e70':'#5e9690';g.lineWidth=w;g.beginPath();g.moveTo(20,125);g.bezierCurveTo(195,70,260,390,vx-95,vy-80);g.bezierCurveTo(vx+120,vy-160,vx+190,vy+70,910,130);g.stroke();}g.fillStyle='#83b8a344';for(let i=0;i<45;i++){const x=90+rng()*740,y=130+Math.sin(x*.015)*30;g.fillRect(x,y,6,1);}g.lineCap='round';g.lineJoin='round';for(const w of [67,49,32]){g.strokeStyle=w===67?'#19392b':w===49?'#446343':'#607454';g.lineWidth=w;g.beginPath();path.forEach((p,i)=>{const [x,y]=pos(p.x,p.y);if(i)g.lineTo(x,y);else g.moveTo(x,y);});g.stroke();}for(let i=0;i<3;i++){const [x,y]=pos(dungeonRooms[i].x,dungeonRooms[i].y);g.fillStyle=['#42613a','#375c60','#5f6c43'][i];g.beginPath();g.arc(x,y,100,0,6.283);g.fill();g.strokeStyle=['#89bb72','#79b8d0','#dbc17b'][i];g.lineWidth=2;g.stroke();for(let j=0;j<12;j++){const a=j*Math.PI/6;g.beginPath();g.arc(x+Math.cos(a)*89,y+Math.sin(a)*89,4,0,6.283);g.fillStyle=g.strokeStyle;g.fill();}g.strokeStyle='#acba7b77';g.lineWidth=1;g.beginPath();g.arc(x,y,76,0,6.283);g.stroke();}for(let i=0;i<180;i++){const x=15+rng()*895,y=15+rng()*770;if(path.some(p=>{const [xx,yy]=pos(p.x,p.y);return Math.hypot(xx-x,yy-y)<110;}))continue;const r=5+rng()*12;g.fillStyle='#071e17aa';g.beginPath();g.ellipse(x+3,y+3,r*1.3,r*.6,0,0,6.283);g.fill();g.strokeStyle='#604632';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-3,y-9,x+2,y-r*1.8);g.stroke();g.fillStyle=i%3?'#3b7651':'#719f62';g.beginPath();g.ellipse(x,y-r*1.4,r,r*1.25,0,0,6.283);g.fill();g.fillStyle='#a5d595';g.beginPath();g.arc(x-2,y-r*1.9,1.3,0,6.283);g.fill();}return dungeonArt=c;}
function drawNatureMob(e){const r=e.r,t=state.time+e.seed,room=dungeonRooms[e.wing],c=room.color;ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=e.arrival>0?.5:1;ctx.fillStyle='#091c17aa';ctx.beginPath();ctx.ellipse(0,8,r*1.2,r*.46,0,0,6.283);ctx.fill();ctx.translate(0,-6-Math.sin(t*3)*3);if(e.dungeonBoss&&e.wing===2){ // Original antlered forest demigod, stag body and humanoid torso.
 ctx.scale(1.17,1.17);const ph=e.hp/e.max<.34?3:e.hp/e.max<.67?2:1,leaf=ph===3?'#ffc475':ph===2?'#9ae8fa':'#a7d881';ctx.fillStyle='#294937';ctx.beginPath();ctx.ellipse(0,16,71,32,0,0,6.283);ctx.fill();const fur=ctx.createLinearGradient(0,-12,0,42);fur.addColorStop(0,'#a4a776');fur.addColorStop(.4,'#586e43');fur.addColorStop(1,'#243b2b');ctx.fillStyle=fur;ctx.beginPath();ctx.ellipse(0,16,65,28,0,0,6.283);ctx.fill();for(let j=0;j<25;j++){const a=j*2.39996,x=Math.cos(a)*53*(.4+hash2(j,45)*.6),y=14+Math.sin(a)*21;ctx.strokeStyle='#d5cf9333';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3,y+6);ctx.stroke();}for(let j=0;j<7;j++){const a=j*6.283/7+t*.42,x=Math.cos(a)*85,y=Math.sin(a)*25-16;ctx.fillStyle=leaf+'99';ctx.beginPath();ctx.ellipse(x,y,6,2.4,a,0,6.283);ctx.fill();}for(let s of [-1,1])for(let j=0;j<2;j++){ctx.strokeStyle='#332f24';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(s*(20+j*26),22);ctx.lineTo(s*(25+j*28)+Math.sin(t*2+j)*4,60);ctx.stroke();}originPoly([[-27,18],[-35,-32],[-16,-60],[18,-60],[35,-32],[27,18]],'#64774a',c,3);ctx.fillStyle='#b4a57b';ctx.beginPath();ctx.ellipse(0,-72,20,23,0,0,6.283);ctx.fill();for(let s of [-1,1]){ctx.strokeStyle='#ddc99a';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(s*12,-87);ctx.bezierCurveTo(s*50,-110,s*30,-139,s*65,-150);ctx.moveTo(s*39,-117);ctx.lineTo(s*66,-120);ctx.moveTo(s*27,-106);ctx.lineTo(s*12,-130);ctx.stroke();ctx.strokeStyle='#62734b';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(s*26,-42);ctx.quadraticCurveTo(s*61,-34,s*55,0+Math.sin(t*2)*8);ctx.stroke();}ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-26,14+Math.sin(t*3)*3,0,6.283);ctx.stroke();for(const side of [-1,1]){for(let j=0;j<4;j++){const x=side*(27+j*10),y=-110-j*10;ctx.strokeStyle='#c7b78a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+side*10,y-12);ctx.lineTo(x+side*7,y-23);ctx.stroke();ctx.fillStyle=leaf;ctx.beginPath();ctx.ellipse(x+side*11,y-13,5,2,-side*.6,0,6.283);ctx.fill();}originPoly([[side*22,-58],[side*46,-63],[side*59,-42],[side*42,-27],[side*22,-37]],'#403d29','#aaab6b',2);for(let j=0;j<4;j++){const x=side*(27+j*5);ctx.strokeStyle=leaf+'bb';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,-49);ctx.quadraticCurveTo(x+side*9,-26,x+Math.sin(t*2+j)*6,-8+j*4);ctx.stroke();}}ctx.strokeStyle=leaf;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,-47);ctx.lineTo(9,-32);ctx.lineTo(0,-16);ctx.lineTo(-9,-32);ctx.closePath();ctx.stroke();ctx.fillStyle=leaf;ctx.fillRect(-10,-77,6,3);ctx.fillRect(4,-77,6,3);
 }else if(e.dungeonBoss&&e.wing===1){for(let i=0;i<8;i++){const a=i*.785+t*.7;ctx.strokeStyle=i%2?'#9cf8df':'#8cb9ff';ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(Math.cos(a)*45,Math.sin(a)*55-30,24,10,a,0,4.7);ctx.stroke();}ctx.fillStyle='#21576b';ctx.beginPath();ctx.ellipse(0,-25,36,51,0,0,6.283);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,-35,15,0,6.283);ctx.fill();}else{const size=e.dungeonBoss?1.8:1;ctx.scale(size,size);originPoly([[-19,10],[-24,-12],[-14,-36],[0,-25],[17,-40],[24,-9],[17,14]],e.variant===1?'#345d59':'#536b3c',c,2);for(let j=0;j<4;j++){const a=j*1.57+t*.7;ctx.strokeStyle='#7e9960';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,-8);ctx.quadraticCurveTo(Math.cos(a)*20,-15,Math.cos(a)*34,Math.sin(a)*25-8);ctx.stroke();}ctx.fillStyle=c;ctx.fillRect(-10,-15,5,4);ctx.fillRect(5,-15,5,4);}
 ctx.restore();ctx.fillStyle='#132119';ctx.fillRect(e.x-r,e.y-r-15,r*2,5);ctx.fillStyle=c;ctx.fillRect(e.x-r,e.y-r-15,r*2*e.hp/e.max,5);if(e.dungeonBoss){ctx.fillStyle='#f0e9ca';ctx.textAlign='center';ctx.font='bold 12px Georgia';ctx.fillText(room.boss,e.x,e.y-r-22);}}
const dungeonDecor=Array.from({length:190},(_,i)=>{const a=i*2.39996,r=420+hash2(i,12)*300,p=dungeonRooms[i%3];return {x:clamp(p.x+Math.cos(a)*r,DUNGEON_BOUNDS.left+100,DUNGEON_BOUNDS.right-100),y:clamp(p.y+Math.sin(a)*r,DUNGEON_BOUNDS.top+100,DUNGEON_BOUNDS.bottom-100),v:i%4,kind:i%3===0?'spore':'forest',scale:.7+hash2(i,51)*.65};});
function drawDungeonScene(){const b=DUNGEON_BOUNDS;ctx.fillStyle='#091913';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(-cam.x,-cam.y);ctx.drawImage(getDungeonArt(),b.left,b.top,b.right-b.left,b.bottom-b.top);ctx.strokeStyle='#1f392b';ctx.lineWidth=20;ctx.strokeRect(b.left,b.top,b.right-b.left,b.bottom-b.top);for(const o of dungeonDecor){if(Math.abs(o.x-player.x)>W*.6+200||Math.abs(o.y-player.y)>H*.6+250)continue;const q=o.scale,img=deepSprites[o.kind]?.[o.v];if(img)ctx.drawImage(img,o.x-105*q,o.y-235*q,210*q,280*q);}drawPortal(dungeonStart.x,dungeonStart.y,true);for(let i=0;i<3;i++){const r=dungeonRooms[i];ctx.textAlign='center';ctx.font='bold 19px Georgia';ctx.fillStyle=i===dungeon.stage?'#f5edbd':'#a0b49b';ctx.fillText(r.name.toUpperCase(),r.x,r.y-220);for(let j=0;j<5;j++){const a=j*6.283/5+state.time*.25,x=r.x+Math.cos(a)*290,y=r.y+Math.sin(a)*290;ctx.strokeStyle=r.color+'77';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,13,7,a,0,6.283);ctx.stroke();ctx.fillStyle=r.color;ctx.beginPath();ctx.arc(x,y-8-Math.sin(state.time*2+j)*4,3,0,6.283);ctx.fill();}if(i===2&&dungeon.mode==='complete')drawPortal(r.x,r.y,true);}
 for(const h of dungeon.hazards){const q=clamp(h.age/1.15,0,1);ctx.fillStyle=h.hit?'#b8e59599':'#63a05d55';ctx.strokeStyle=h.kind==='storm'?'#9ce5ff':'#e5e9a1';ctx.lineWidth=3;ctx.beginPath();ctx.arc(h.x,h.y,h.r,0,6.283);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(h.x,h.y,h.r*q,0,6.283);ctx.stroke();if(h.hit)for(let k=0;k<8;k++){const a=k*.785;originPoly([[h.x+Math.cos(a)*h.r*.6,h.y+Math.sin(a)*h.r*.6],[h.x+Math.cos(a)*h.r*.8,h.y+Math.sin(a)*h.r*.8-25],[h.x+Math.cos(a)*h.r,h.y+Math.sin(a)*h.r]],'#b8cf7d');}}
 for(const e of enemies)if(e.dungeonMob&&e.hp>0&&Math.abs(e.x-player.x)<W+300&&Math.abs(e.y-player.y)<H+300)drawNatureMob(e);for(const s of slots)if(dungeonInside(s.avatar.x,s.avatar.y))asPlayer(s,()=>{drawOrigin();drawPlayerOverlay(s);});for(const z of stormZones)if(dungeonInside(z.x,z.y))drawStorm(z);for(const f of frostNovaFx)if(dungeonInside(f.x,f.y)){const q=f.age/f.duration;ctx.save();ctx.globalAlpha=1-q;ctx.strokeStyle=CLASS_DEFS[f.style]?.color||'#8cdfff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(f.x,f.y,Math.max(6,f.radius*q),0,6.283);ctx.stroke();ctx.restore();}for(const p of projectiles)if(dungeonInside(p.x,p.y))drawClassShot(p);for(const p of enemyShots)if(dungeonInside(p.x,p.y)){ctx.fillStyle=p.natureShot?'#b1e6a1':'#d7c9e8';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();}for(const it of pickups)if(dungeonInside(it.x,it.y)&&it.pid===localSlot.id){ctx.fillStyle=lootItems[it.type]?.color||'#e3cb88';ctx.beginPath();ctx.arc(it.x,it.y,6,0,6.283);ctx.fill();}for(const p of particles){if(!dungeonInside(p.x,p.y))continue;ctx.fillStyle=p.color;ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();ctx.globalAlpha=1;}for(const n of damageNumbers){if(!dungeonInside(n.x,n.y))continue;ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffdb98';ctx.globalAlpha=clamp(n.life/n.max,0,1);ctx.fillText(n.text,n.x,n.y);ctx.globalAlpha=1;}ctx.restore();ctx.save();ctx.fillStyle='#c9eeb0';for(let i=0;i<65;i++){const x=(i*163+state.time*(8+i%6))%W,y=(i*239+Math.sin(state.time+i)*25)%H;ctx.globalAlpha=.15+.25*(.5+.5*Math.sin(state.time*2+i));ctx.fillRect(x,y,2,2);}ctx.restore();const r=dungeonRooms[dungeon.stage],mx=W-155,my=H-125;ctx.save();ctx.fillStyle='#092018dd';ctx.fillRect(mx,my,135,105);ctx.strokeStyle='#77b48e';ctx.strokeRect(mx,my,135,105);const mark=(x,y,c,n=3)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(mx+(x-b.left)/(b.right-b.left)*135,my+(y-b.top)/(b.bottom-b.top)*105,n,0,6.283);ctx.fill();};for(let i=0;i<3;i++)mark(dungeonRooms[i].x,dungeonRooms[i].y,i===dungeon.stage?'#f5d686':'#789883',4);mark(dungeonStart.x,dungeonStart.y,'#7cf0ad');for(const s of dungeonParty())mark(s.avatar.x,s.avatar.y,s===localSlot?'#fff':s.color);ctx.restore();}
function drawClassShot(p){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));const id=p.origin||'warrior',c=p.bloodBlade?'#ff466e':id==='warrior'?'#c48aff':CLASS_DEFS[id]?.color||'#c48aff';ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineWidth=2;if(id==='mage'||id==='necromancer'){ctx.globalAlpha=.4;ctx.beginPath();ctx.ellipse(-10,0,23,10,0,0,6.283);ctx.fill();ctx.globalAlpha=1;ctx.beginPath();ctx.ellipse(0,0,11,7,0,0,6.283);ctx.fill();ctx.fillStyle='#edf8e8';ctx.beginPath();ctx.arc(3,0,3.5,0,6.283);ctx.fill();}else{ctx.beginPath();ctx.moveTo(-20,-17);ctx.quadraticCurveTo(25,-12,23,0);ctx.quadraticCurveTo(25,12,-20,17);ctx.quadraticCurveTo(7,0,-20,-17);ctx.fill();ctx.strokeStyle='#ffeafa';ctx.beginPath();ctx.moveTo(-16,-15);ctx.quadraticCurveTo(32,0,-16,15);ctx.stroke();}ctx.restore();}
function updateDungeonHud(){const el=document.getElementById('dungeonHud'),inside=dungeonInside(player.x,player.y);el.style.display=inside?'block':'none';if(!inside)return;const r=dungeonRooms[dungeon.stage],e=enemies.find(e=>e.dungeonBoss&&e.hp>0);el.querySelector('b').textContent=dungeon.mode==='complete'?'THE COVENANT RESTORED':r.name.toUpperCase();el.querySelector('small').textContent=e?r.title+' · '+Math.ceil(e.hp)+' / '+e.max+' HP':dungeon.mode==='trash'?'Guardians remaining: '+enemies.filter(e=>e.dungeonMob&&e.hp>0).length:dungeon.mode==='complete'?'Return through the portal':'Approach the marked circle and press E';el.querySelector('.fill').style.width=e?100*e.hp/e.max+'%':'0%';el.querySelector('em').textContent=dungeon.subtitleUntil>state.time?dungeon.subtitle:'';}

const PLAYER_WALK_SPEED=220;
const PLAYER_DASH_SPEED=610*1.25,PLAYER_DASH_DURATION=.17;
let player={x:280,y:810,r:13,hp:100,max:100,energy:100,face:0,inv:0,dash:0,dashCd:0,attackCd:0,level:1,xp:0,nextXp:3,shotDamage:25,bloodWeapon:false,emberRegenBuff:0,walkCycle:0,walkBlend:0,swordSwing:0,swordAim:0,swingSide:1,bladeTick:0,bladeDrill:0};
let skills=[
{name:"Ember",label:"Ember Slash",xp:0,level:1,next:8,points:0,talents:[0,0,0],cost:6.5,cd:.34},
{name:"Frost",label:"Frost Nova",xp:0,level:1,next:8,points:0,talents:[0,0,0],cost:10,cd:1.8},
{name:"Storm",label:"Storm Chain",xp:0,level:1,next:8,points:0,talents:[0,0,0],cost:11,cd:6.5},
{name:"Life",label:"Verdant Mend",xp:0,level:1,next:8,points:0,talents:[0,0,0],cost:12.5,cd:5.5},
{name:"Void",label:"Riftstep",xp:0,level:1,next:8,points:0,talents:[0,0,0],cost:9,cd:3.0}
];
state.selectedSkill=0;state.skillCooldowns=[0,0,0,0,0];
const baseStats={vitality:100,attack:10,defense:0,haste:0,crit:5};
let gear={
 head:{id:'gear_hood_001',name:'Wayfarer Hood',description:'A simple cloth hood, worn soft by long journeys.',lore:'A road-worn hood favoured by travellers who prefer the quiet edges of the realm.',stats:{defense:2,vitality:3}},
 chest:{id:'gear_tunic_001',name:'Emberwoven Tunic',description:'A basic shirt reinforced with ember-thread.',lore:'Its faint warmth remains even after the fire has gone cold.',stats:{defense:4,vitality:8}},
 hands:{id:'gear_gloves_001',name:'Scout Gloves',description:'Simple leather gloves for grip and protection.',lore:'The fingertips are stained with charcoal and old map ink.',stats:{attack:1,crit:1}},
 legs:{id:'gear_boots_001',name:'Trail Boots',description:'Basic boots made for rough ground.',lore:'Their soles carry the dust of roads that no longer appear on maps.',stats:{defense:2,haste:1}},
 mainhand:{id:'gear_ice_katana_001',name:'Azure Hellfrost',description:'A violet hellfire katana that releases crescent slashes and drills enemies touching its blade. Contact damage is shared, with +20% total damage per additional target.',lore:'Forged in a flame so cold it freezes the soul.',stats:{attack:5,crit:2}},
 offhand:null
};
let bag=[
 {id:'item_potion_001',name:'Minor Healing Potion',type:'Consumable',description:'A small vial that restores a little vitality.',lore:'Brewed by village healers from bitterroot and emberleaf.',stats:{vitality:10}},
 {id:'item_shard_001',name:'Dull Ember Shard',type:'Quest Item',description:'A dull fragment of crystallised ember.',lore:'It pulses faintly when brought near an ancient shrine.',stats:{attack:1}},
 {id:'item_scrap_001',name:'Iron Scrap',type:'Material',description:'A piece of ordinary iron scrap. Useful for simple crafting.',lore:'No maker’s mark remains.',stats:{defense:1}}
];
const rarityColors={Common:'#c0c9ce',Rare:'#72b9ff',Epic:'#cb8dff',Legendary:'#ffce62'};
let activePanel=null;
function togglePanel(which){
 const el=document.getElementById(which);
 if(state.started&&!state.dead&&!state.shopOpen&&!frontTab){queueAction({type:'menuPause',open:activePanel!==which});clearInput();}
 if(activePanel===which){el.style.display='none';activePanel=null;itemHoverTip.style.display='none';return}
 ['characterPanel','bagPanel'].forEach(id=>document.getElementById(id).style.display='none');itemHoverTip.style.display='none';
 activePanel=which;el.style.display='grid';
}
function statTotals(){
 const total={...baseStats};if(player.classId){const c=classOf(),r=raceOf();total.defense+=c.def+r.def;total.haste+=c.haste;total.crit+=c.crit+r.crit;}
 for(const item of Object.values(gear))if(item&&item.stats)for(const [k,v] of Object.entries(item.stats))total[k]=(total[k]||0)+v;
 const setCount=Object.values(gear).filter(i=>i?.set==='Covenant of the Abyss').length;if(setCount>=2)total.defense+=10;if(setCount>=4)total.haste+=12;
 total.vitality=player.max;
 total.attack=player.shotDamage;
 return total;
}
function statLine(stats){
 const labels={vitality:'Vitality',attack:'Attack',defense:'Defense',haste:'Haste',crit:'Critical chance'};
 return Object.entries(stats||{}).filter(([,v])=>v).map(([k,v])=>`${labels[k]||k}: +${v}`).join(' · ')||'No stat bonuses';
}
function itemTooltip(it,slotLabel=''){
 if(!it)return `${slotLabel}: Empty`;
 const lore=it.lore||'No known lore. Just a simple, ordinary item.';
 const old=it.equipSlot?gear[it.equipSlot]:null,comparison=it.equipSlot&&!slotLabel?'\n\nCompared with '+(old?.name||'empty slot')+'\n'+['vitality','attack','defense','haste','crit'].map(k=>{const a=old?.stats?.[k]||0,b=it.stats?.[k]||0;return a===b?null:k+': '+a+' → '+b+' ('+(b>a?'+':'')+(b-a)+')';}).filter(Boolean).join('\n'):'';
 return `${it.name}\n${it.description||'A basic item.'}\n${lore}\n${statLine(it.stats)}${it.qty>1?"\nQuantity: "+it.qty:""}${comparison}\nID: ${it.id}`;
}
const itemHoverTip=document.getElementById('itemHoverTip');
function showItemTooltip(el,x,y){
 const detail=el?.dataset?.tooltip;
 if(!detail){itemHoverTip.style.display='none';return}
 itemHoverTip.textContent=detail;
 itemHoverTip.style.display='block';
 const pad=12,w=itemHoverTip.offsetWidth,h=itemHoverTip.offsetHeight;
 let left=x+16,top=y+16;
 if(left+w>innerWidth-pad)left=x-w-16;
 if(top+h>innerHeight-pad)top=y-h-16;
 itemHoverTip.style.left=Math.max(pad,Math.min(innerWidth-w-pad,left))+'px';
 itemHoverTip.style.top=Math.max(pad,Math.min(innerHeight-h-pad,top))+'px';
}
document.addEventListener('pointerover',e=>{
 const el=e.target.closest?.('[data-tooltip]');
 if(el)showItemTooltip(el,e.clientX,e.clientY);
});
document.addEventListener('pointermove',e=>{
 const el=e.target.closest?.('[data-tooltip]');
 if(el&&itemHoverTip.style.display==='block')showItemTooltip(el,e.clientX,e.clientY);
});
document.addEventListener('pointerout',e=>{
 const el=e.target.closest?.('[data-tooltip]');
 if(el&&!el.contains(e.relatedTarget))itemHoverTip.style.display='none';
});
let bagFilter='All';
function renderBag(){
 const indices=bag.map((it,i)=>({it,i})).filter(({it})=>bagFilter==='All'||(bagFilter==='Gear'?!!it.equipSlot:bagFilter==='Materials'?['Material','Currency'].includes(it.type):!it.equipSlot&&!['Material','Currency'].includes(it.type))).sort((a,b)=>(['Legendary','Epic','Rare','Common'].indexOf(a.it.rarity||'Common')-['Legendary','Epic','Rare','Common'].indexOf(b.it.rarity||'Common')));
 document.getElementById('bagWallet').textContent=`◈ ${lootState.coins} Ashen Coins · ${lootState.materials} materials`;
 const slots=Array.from({length:Math.max(8,indices.length)},(_,j)=>indices[j]||null);
 document.getElementById('bagItems').innerHTML=slots.map((entry,j)=>{const it=entry?.it,i=entry?.i??j;return it
  ? `<div class="bag-item" ${it.equipSlot?`data-equip="${i}" style="--rarity:${rarityColors[it.rarity]||'#bcb1e6'}"`:''} ${it.id==='item_potion_001'?`data-use="${i}"`:``} data-tooltip="${itemTooltip(it).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/\n/g,'&#10;')}" aria-label="${it.name}"><span class="slot-number">${i+1}</span><span class="item-icon">${it.icon||({item_potion_001:'🧪',item_shard_001:'🔶',item_scrap_001:'⚙️'})[it.id]||'📦'}</span><b>${it.name}${it.qty>1?` ×${it.qty}`:``}</b>${it.id==='item_potion_001'?`<small>CLICK TO HEAL</small>`:``}${it.equipSlot?`<small>${it.rarity||'Common'} · EQUIP</small>`:``}</div>`
  : `<div class="bag-item empty" aria-label="Empty bag slot"><span class="slot-number">${i+1}</span><span class="item-icon">＋</span><small>Empty</small></div>`
 }).join('');
}
function renderGear(){
 const label=document.getElementById('originSummary');if(label)label.textContent=player.classId?raceOf().name+' · '+classOf().name:'Legacy wanderer';
 const icons={head:'🪖',chest:'🛡️',hands:'🧤',legs:'🥾',mainhand:'⚔️',offhand:'🔰'};
 const labels={head:'Head',chest:'Chest',hands:'Hands',legs:'Legs',mainhand:'Main hand',offhand:'Off hand'};
 document.querySelectorAll('.gear-slot[data-slot]').forEach(el=>{
  const slot=el.dataset.slot,it=gear[slot];
  const detail=itemTooltip(it,labels[slot]);
  el.classList.toggle('empty',!it);
  el.dataset.tooltip=detail;
  el.setAttribute('aria-label',detail.replace(/\n/g,' '));
  el.innerHTML=`<span class="item-icon">${it?(it.icon||icons[slot]):'＋'}</span>`;el.style.borderColor=it?.rarity?rarityColors[it.rarity]:'';
 });
 const totals=statTotals();
 document.getElementById('characterStats').innerHTML=Object.entries(totals).map(([k,v])=>`<div class="char-stat"><span>${({vitality:'Vitality',attack:'Attack',defense:'Defense',haste:'Haste',crit:'Critical'})[k]||k}</span><b>${v}${k==='crit'||k==='haste'?'%':''}</b></div>`).join('');
}


state.started=false;state.won=false;state.dead=false;let shake=0;state.time=0;let toastTimer=0;let near=null;state.moveTarget=null;
state.talentsPaused=false;state.rockHop=0;state.rockHopPhase=0;
let lightningFlash=0,lightningTimer=2.8+Math.random()*3.5,lightningForkSeed=Math.random()*9999;
const shards=[{x:560,y:330,got:false},{x:1510,y:420,got:false},{x:1710,y:1220,got:false}];
const shrine={x:1080,y:810,active:false};
const boss={x:1830,y:800,hp:180,max:180,phase:0,hit:0,alive:false};
const enemies=[
 {x:730,y:550,hp:42,max:42,r:15,speed:70,kind:'stalker',hit:0},
 {x:870,y:1140,hp:44,max:44,r:15,speed:76,kind:'prairieProwler',hit:0,aggroRadius:360,leashDistance:560},
 {x:1080,y:1450,hp:44,max:44,r:15,speed:74,kind:'prairieProwler',hit:0,aggroRadius:360,leashDistance:560},
 {x:1130,y:370,hp:55,max:55,r:17,speed:55,kind:'brute',hit:0},
 {x:1400,y:1030,hp:42,max:42,r:15,speed:72,kind:'stalker',hit:0},
 {x:620,y:1190,hp:55,max:55,r:17,speed:55,kind:'brute',hit:0},
 {x:1640,y:650,hp:42,max:42,r:15,speed:75,kind:'stalker',hit:0},
 {x:1580,y:250,hp:38,max:38,r:14,speed:42,kind:'archer',range:275,shotCd:1.6,hit:0},
 {x:1810,y:470,hp:48,max:48,r:15,speed:40,kind:'skeletonArcher',range:310,shotCd:1.9,hit:0},
 {x:1920,y:1110,hp:68,max:68,r:18,speed:58,kind:'boneguard',hit:0},
 {x:760,y:2050,hp:82,max:82,r:19,speed:48,kind:'rareBrute',rare:true,hit:0,rareRespawn:45},
 {x:4080,y:2860,hp:62,max:62,r:16,speed:62,kind:'rareStalker',rare:true,hit:0,rareRespawn:45},
 {x:1840,y:570,hp:76,max:76,r:17,speed:58,kind:'cityPatrol',patrol:[{x:1840,y:570},{x:1940,y:640},{x:1880,y:760},{x:1780,y:690}],patrolIndex:0,hit:0}
];
enemies.push(
 {x:3740,y:560,hp:48,max:48,r:15,speed:70,kind:'stalker',hit:0},
 {x:4010,y:720,hp:44,max:44,r:14,speed:42,kind:'archer',range:290,shotCd:1.8,hit:0},
 {x:3810,y:1850,hp:72,max:72,r:18,speed:52,kind:'boneguard',hit:0},
 {x:3970,y:1740,hp:48,max:48,r:15,speed:75,kind:'stalker',hit:0},
 {x:870,y:2670,hp:46,max:46,r:15,speed:68,kind:'stalker',hit:0},
 {x:1030,y:2590,hp:42,max:42,r:14,speed:42,kind:'skeletonArcher',range:310,shotCd:1.9,hit:0},
 {x:4360,y:2440,hp:70,max:70,r:18,speed:54,kind:'boneguard',hit:0},
 {x:4200,y:2300,hp:50,max:50,r:15,speed:72,kind:'stalker',hit:0}
);
enemies.forEach(e=>{
 e.homeX=e.x;e.homeY=e.y;e.respawn=0;e.respawnDelay=e.rare?(e.rareRespawn||45):9;
 e.ai={state:'idle',returnX:null,returnY:null,aggroRadius:e.aggroRadius||430,leashDistance:e.leashDistance||620,combatSpeed:e.combatSpeed||1.35,returnSpeed:e.returnSpeed||1.55};
 e.homePatrolIndex=e.patrolIndex||0;
});
const structures=[
 // Emberfall: broad eastern city quarter with generous streets and plazas.
 {x:2020,y:180,w:138,h:96,type:'house'},
 {x:2310,y:190,w:154,h:108,type:'hall'},
 {x:2630,y:190,w:132,h:96,type:'house'},
 {x:1900,y:440,w:126,h:92,type:'house'},
 {x:2220,y:455,w:150,h:104,type:'house'},
 {x:2550,y:455,w:140,h:100,type:'house'},
 {x:2860,y:440,w:126,h:92,type:'house'},
 {x:2050,y:740,w:150,h:104,type:'house'},
 {x:2390,y:755,w:174,h:118,type:'hall'},
 {x:2760,y:735,w:142,h:100,type:'house'},
 {x:2200,y:1010,w:130,h:92,type:'house'},
 {x:2630,y:1015,w:150,h:104,type:'house'},
 // The Ashen Keep: large curtain wall, gatehouse and central keep.
 {x:2380,y:1390,w:1120,h:34,type:'wall'},
 {x:2380,y:1390,w:34,h:1010,type:'wall'},
 {x:3466,y:1390,w:34,h:1010,type:'wall'},
 {x:2380,y:2366,w:410,h:34,type:'wall'},
 {x:3100,y:2366,w:400,h:34,type:'wall'},
 {x:2790,y:1590,w:280,h:220,type:'keep'},
 {x:2790,y:2366,w:310,h:34,type:'gate'}
];
// Flying monuments have no invisible ground collision; the keep walls stay solid.
const buildingSolids=structures.filter(b=>b.type==='wall');
const npcs=[
 {x:2600,y:1690,name:'Captain Elira',role:'Keep Guard',line:'The walls are strong, but the roads beyond them are not.'},
 {x:3220,y:1710,name:'Quartermaster Bram',role:'Quartermaster',line:'A good pack is worth more than a sharp blade.'},
 {x:3000,y:2020,name:'Scribe Oren',role:'Royal Scribe',line:'The old maps show lands far beyond Emberfall.'},
 {x:2580,y:2180,name:'Mira',role:'Healer',line:'Rest here, traveller. The Hollow takes its toll.'}
];

const obstacles=[];
const distantLandmarks=[
 {x:3910,y:620,label:'THE SUNKEN OBSERVATORY'},
 {x:900,y:3150,label:'ASHEN WILDS'},
 {x:4250,y:3200,label:'THE FORGOTTEN SHRINE'},
 {x:3900,y:1760,label:'THE BLACKSTONE CAMP'},
 {x:900,y:2650,label:'CINDERWATCH RUINS'},
 {x:4380,y:2380,label:'THE SHATTERED CAUSEWAY'}
];
const frontierCamps=[
 {x:3900,y:1760,r:155,label:'Blackstone Camp'},
 {x:900,y:2650,r:130,label:'Cinderwatch Ruins'},
 {x:4380,y:2380,r:145,label:'Shattered Causeway'}
];
function rock(x,y,r){obstacles.push({x,y,r,type:'rock'})}
for(let i=0;i<520;i++){let x=80+rockRng()*(4800-160),y=70+rockRng()*(ORIGINAL_WORLD_H-140);if(Math.hypot(x-280,y-810)>170&&Math.hypot(x-1080,y-810)>120&&Math.hypot(x-1830,y-800)>150&&!(x>1800&&x<3050&&y>100&&y<1200)&&!(x>2450&&x<3050&&y>1400&&y<1880))rock(x,y,10+rockRng()*19)}
// Thin the original random rock population by exactly half before baking terrain.
for(let i=obstacles.length-1;i>=0;i--)if(i%2===1)obstacles.splice(i,1);
// Deliberate clear paths between the start, shrine and shard sites.
const cows=[
 {x:190,y:340,phase:0},{x:430,y:520,phase:1.4},{x:760,y:330,phase:2.5},
 {x:1040,y:720,phase:3.3},{x:360,y:1120,phase:4.1},{x:690,y:1510,phase:5.2},
 {x:1120,y:1780,phase:2.1},{x:180,y:1960,phase:0.8}
].map((c,i)=>({...c,homeX:c.x,homeY:c.y,goalX:c.x,goalY:c.y,roamTimer:1+(i%4)*.7,walkPhase:0,speed:18+(i%3)*5}));
const trees=[];for(let i=0;i<760;i++){let x=40+treeRng()*(4800-80),y=40+treeRng()*(ORIGINAL_WORLD_H-80);if(Math.hypot(x-280,y-810)>150&&Math.hypot(x-1080,y-810)>120&&Math.hypot(x-560,y-330)>110&&Math.hypot(x-1510,y-420)>110&&Math.hypot(x-1710,y-1220)>120&&!(x>1800&&x<3050&&y>100&&y<1200)&&!(x>2300&&x<3550&&y>1300&&y<2500)&&Math.hypot(x-3910,y-620)>130&&Math.hypot(x-4250,y-3200)>130)trees.push({x,y,r:15+treeRng()*13})}
// Expand west without moving the original region relative to itself.
const WEST_EXPANSION=1500;
for(const obj of [player,...shards,shrine,boss,...enemies,...structures,...npcs,...obstacles,...distantLandmarks,...frontierCamps,...cows,...trees]){
 if(obj&&Number.isFinite(obj.x))obj.x+=WEST_EXPANSION;
}
player.x+=0; // original spawn is now safely inside the expanded map
// New plains wildlife and creatures occupy the added land, not the former starting area.
[
 {x:210,y:380,phase:.2},{x:480,y:720,phase:1.1},{x:830,y:460,phase:2.4},
 {x:1120,y:980,phase:3.2},{x:330,y:1510,phase:4.3},{x:760,y:2140,phase:5.1},
 {x:1260,y:2860,phase:2.8},{x:390,y:3220,phase:1.8},
 {x:620,y:1120,phase:5.7},{x:1040,y:1900,phase:1.9},{x:180,y:2570,phase:3.8}
].forEach((c,i)=>cows.push({...c,homeX:c.x,homeY:c.y,goalX:c.x,goalY:c.y,roamTimer:.5+(i%5)*.8,walkPhase:0,speed:19+(i%4)*4}));
for(const cow of cows){
 cow.r=13;
 cow.hp= cow.hp ?? 38; cow.max= cow.max ?? 38; cow.respawn=0; cow.respawnDelay=18;
 cow.ai={state:'neutral',returnX:null,returnY:null,aggroRadius:0,leashDistance:300,combatSpeed:1.15};
 cow.homeX=cow.homeX??cow.x; cow.homeY=cow.homeY??cow.y;
 cow.goalX=cow.goalX??cow.x; cow.goalY=cow.goalY??cow.y;
 cow.roamRadius=120;
 cow.roamTimer=cow.roamTimer??1;
 cow.walkPhase=cow.walkPhase??0;
 cow.speed=cow.speed??22;
 cow.facing=cow.facing??0;
 cow.hit=0;cow.interactPulse=0;
}
for(const [x,y] of [[980,1320],[1260,2460],[430,2650]]){
 const mob={x,y,hp:52,max:52,r:16,speed:78,kind:'prairieProwler',hit:0,aggroRadius:380,leashDistance:590,
  ai:{state:'idle',returnX:null,returnY:null,aggroRadius:380,leashDistance:590,combatSpeed:1.42,returnSpeed:1.55},homeX:x,homeY:y,homePatrolIndex:0,respawn:0,respawnDelay:9};
 enemies.push(mob);
}

const plainsPlants=[];
for(let i=0;i<520;i++){
 const x=35+(i*137)%1410,y=35+(i*251)%3530;
 plainsPlants.push({x,y,type:i%5,scale:.65+((i*17)%45)/100,phase:(i%11)*.4});
}
// Move every existing world object south, making room for the new northern biome.
for(const obj of [player,...shards,shrine,boss,...enemies,...structures,...npcs,...obstacles,...distantLandmarks,...frontierCamps,...cows,...trees]){
 if(!obj)continue;
 for(const key of ['y','homeY','goalY','returnY'])if(Number.isFinite(obj[key]))obj[key]+=NORTH_EXPANSION;
 if(Array.isArray(obj.patrol))for(const point of obj.patrol)if(Number.isFinite(point.y))point.y+=NORTH_EXPANSION;
 if(obj.ai&&Number.isFinite(obj.ai.returnY))obj.ai.returnY+=NORTH_EXPANSION;
}
const demonSpawns=[
 [1850,260,'demon'],[2250,790,'demon'],[2780,390,'demonArcher'],
 [3240,880,'demon'],[3710,260,'demon'],[4100,700,'demonArcher'],
 [4620,360,'demon'],[5050,850,'demon'],[5520,260,'demonArcher'],
 [5900,720,'demon'],[1450,780,'demon'],[3500,560,'demonArcher']
];
for(const [x,y,kind] of demonSpawns){
 const ranged=kind==='demonArcher',hp=ranged?78:105;
 enemies.push({x,y,hp,max:hp,r:ranged?18:21,speed:ranged?47:66,kind,
  range:ranged?340:undefined,shotCd:ranged?1.4:0,hit:0,aggroRadius:470,leashDistance:700,
  homeX:x,homeY:y,homePatrolIndex:0,respawn:0,respawnDelay:14,
  ai:{state:'idle',returnX:null,returnY:null,aggroRadius:470,leashDistance:700,combatSpeed:1.38,returnSpeed:1.55}});
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function hash2(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453123;return s-Math.floor(s)}
function segmentHitsCircle(x1,y1,x2,y2,cx,cy,r){
 const dx=x2-x1,dy=y2-y1,len2=dx*dx+dy*dy;
 const t=len2?clamp(((cx-x1)*dx+(cy-y1)*dy)/len2,0,1):0;
 return Math.hypot(x1+dx*t-cx,y1+dy*t-cy)<=r;
}
function toast(text){emit({type:'toast',text});}
function showToast(t){const el=document.getElementById('toast');el.textContent=t;el.classList.add('show');toastTimer=2.1}
function burst(x,y,color,n=8){emit({type:'burst',x,y,color,n});}
function spawnBurst(x,y,color,n=8){n=Math.min(n,Math.max(0,180-particles.length));for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=35+Math.random()*180;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.35+Math.random()*.45,max:.8,color,r:2+Math.random()*3})}}
function gainXp(amount){player.xp+=amount;while(player.xp>=player.nextXp){player.xp-=player.nextXp;player.level++;player.nextXp+=2;player.max+=8;player.hp=Math.min(player.max,player.hp+28);player.shotDamage+=4;player.energy=100;toast(`LEVEL ${player.level} · EMBER BOLTS GROW STRONGER`);burst(player.x,player.y,"#ffe08a",24)}}
function count(){return shards.filter(s=>s.got).length}
function sayQuest(){let n=count();if(n<3){document.getElementById('qtitle').textContent=`Find the Ember Shards · ${n}/3`;document.getElementById('qdesc').textContent='Search the glowing ruins. The shards are guarded by creatures of the Hollow.'}else if(!boss.alive&&!boss.hp){document.getElementById('qtitle').textContent='The Hollow is safe';document.getElementById('qdesc').textContent='The rift has been sealed. The Ember remembers.'}else{document.getElementById('qtitle').textContent='Defeat the Rift Warden';document.getElementById('qdesc').textContent='The shrine has opened the rift. Destroy its guardian.'}}
function screen(p){return{x:p.x-cam.x,y:p.y-cam.y}}
let cam={x:0,y:0};
// The Blood God altar is visible in the starting clearing, east-northeast of spawn.
const respawnPoint={x:player.x,y:player.y};
const startingBloodAltar={x:player.x+110,y:player.y-65};
const merchant={x:player.x-125,y:player.y+75};
const arena={x:7750,y:2550,r:535,state:'idle',wave:0,best:0,wait:0,run:0};
for(let i=trees.length-1;i>=0;i--)if(Math.hypot(trees[i].x-merchant.x,trees[i].y-merchant.y)<110)trees.splice(i,1);
for(let i=obstacles.length-1;i>=0;i--)if(Math.hypot(obstacles[i].x-merchant.x,obstacles[i].y-merchant.y)<65)obstacles.splice(i,1);
for(let i=trees.length-1;i>=0;i--)if(Math.hypot(trees[i].x-startingBloodAltar.x,trees[i].y-startingBloodAltar.y)<155)trees.splice(i,1);
for(let i=obstacles.length-1;i>=0;i--)if(Math.hypot(obstacles[i].x-startingBloodAltar.x,obstacles[i].y-startingBloodAltar.y)<62)obstacles.splice(i,1);
// Static spatial index: nearby obstacle tests only, including cow path probes.
const collisionCell=128,collisionGrid=new Map();
function indexSolid(o,minX,minY,maxX,maxY){
 for(let cy=Math.floor(minY/collisionCell);cy<=Math.floor(maxY/collisionCell);cy++)for(let cx=Math.floor(minX/collisionCell);cx<=Math.floor(maxX/collisionCell);cx++){
  const key=cy*128+cx;let bucket=collisionGrid.get(key);if(!bucket)collisionGrid.set(key,bucket=[]);bucket.push(o);
 }
}
// Rocks are soft terrain, never solid blockers. Index by center for inexpensive player probes.
const rockGrid=new Map();
for(const o of obstacles){const key=Math.floor(o.y/collisionCell)*128+Math.floor(o.x/collisionCell);let bucket=rockGrid.get(key);if(!bucket)rockGrid.set(key,bucket=[]);bucket.push(o);}
function onRock(x,y,r=player.r){const cx=Math.floor(x/collisionCell),cy=Math.floor(y/collisionCell);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const b=rockGrid.get((cy+j)*128+cx+i);if(!b)continue;for(const o of b){const dx=x-o.x,dy=y-o.y,rr=o.r+r*.55;if(dx*dx+dy*dy<rr*rr)return true;}}return false;}
for(const t of trees){const r=t.r*.55;indexSolid({x:t.x,y:t.y,r},t.x-r,t.y-r,t.x+r,t.y+r)}
for(const b of buildingSolids)indexSolid(b,b.x,b.y,b.x+b.w,b.y+b.h);
function collides(x,y,r){
 if(x<r||y<r||x>world.w-r||y>world.h-r)return true; if(x+r>OVERWORLD_WIDTH){const b=DUNGEON_BOUNDS;return x-r<b.left||x+r>b.right||y-r<b.top||y+r>b.bottom;}
 for(let cy=Math.floor((y-r)/collisionCell);cy<=Math.floor((y+r)/collisionCell);cy++)for(let cx=Math.floor((x-r)/collisionCell);cx<=Math.floor((x+r)/collisionCell);cx++){
  const bucket=collisionGrid.get(cy*128+cx);if(!bucket)continue;
  for(const o of bucket){if(o.w!==undefined){if(x+r>o.x&&x-r<o.x+o.w&&y+r>o.y&&y-r<o.y+o.h)return true;}else{const dx=x-o.x,dy=y-o.y,rr=r+o.r;if(dx*dx+dy*dy<rr*rr)return true;}}
 }return false;
}
function moveEntity(e,dx,dy){if(!collides(e.x+dx,e.y,e.r||12))e.x+=dx;if(!collides(e.x,e.y+dy,e.r||12))e.y+=dy}
function interact(){
 if(state.talentsPaused||!state.started||state.dead||state.won||blood.state==='summoning'||voidEncounter.state==='summoning')return;
 if(dungeonInteract()||dungeonInside(player.x,player.y)||frontierInteract()||tryExpansionInteract())return;
 // Cows are peaceful world characters: E always works at close range and gives feedback.
 let cow=null,cowDist=Infinity;
 for(const c of cows){if(c.hp<=0)continue;const d=Math.hypot(player.x-c.x,player.y-c.y);if(d<cowDist){cow=c;cowDist=d}}
 if(cow&&cowDist<82){
  cow.interactPulse=.7;cow.roamTimer=0;
  toast('MOO! · THE COW NUDGES YOUR HAND');
  burst(cow.x,cow.y-12,'#f4e5c7',5);
  return;
 }
 let shard=shards.find(q=>!q.got&&Math.hypot(player.x-q.x,player.y-q.y)<55);
 if(shard){shard.got=true;player.hp=Math.min(player.max,player.hp+15);toast('EMBER SHARD CLAIMED · +15 VITALITY');return}
 const npc=npcs.find(n=>Math.hypot(player.x-n.x,player.y-n.y)<62);
 if(npc){toast(`${npc.name} · ${npc.line}`);return}
 if(Math.hypot(player.x-shrine.x,player.y-shrine.y)<68){
  if(dungeon.active){toast('FINISH THE VERDANT COVENANT FIRST');return;}if(count()===3){if(!boss.alive&&boss.hp===0){toast("THE BEACON IS RESTORED · EXPLORE THE FRONTIERS")}else if(!boss.alive){boss.max=Math.round(180*partyScale(shrine));boss.hp=boss.max;boss.alive=true;toast('THE RIFT WARDEN HAS AWAKENED');}}
  else toast(`THE SHRINE NEEDS ${3-count()} MORE SHARD${count()===2?'':'S'}`);
 }
}
function gainSkillXp(index,amount=2){const sk=skills[index];sk.xp+=amount;while(sk.xp>=sk.next){sk.xp-=sk.next;sk.level++;sk.next+=5;sk.points++;toast(`${sk.name.toUpperCase()} MASTERY ${sk.level} · TALENT POINT +1`);burst(player.x,player.y,"#ffe08a",15)}uiChanged('skills')}
let lootState={coins:0,materials:0,counts:{}};
const lootItems={
 xp:{name:"Ember Essence",icon:"✦",color:"#c99aff",kind:"xp",message:"+1 XP"},
 ember:{name:"Ember Mote",icon:"✧",color:"#74fff0",kind:"ember",message:"Vitality & charge restored"},
 potion:{name:"Minor Healing Draught",icon:"♥",color:"#ff718d",kind:"potion",message:"Restored 30 vitality"},
 coin:{name:"Ashen Coin",icon:"◈",color:"#f5ce70",kind:"coin",message:"+1 coin"},
 bone:{name:"Demon Bone",icon:"♢",color:"#e3d8c6",kind:"material",message:"+1 material"},
 hide:{name:"Beast Hide",icon:"◇",color:"#c89b68",kind:"material",message:"+1 material"},
 demonCore:{name:"Demon Core",icon:"✹",color:"#ff536e",kind:"core",message:"+2 XP and ember charge"},
 frostCrystal:{name:"Frostbound Crystal",icon:"❄",color:"#79dfff",kind:"material",message:"+1 material"},
 bloodChainWeapon:{name:"Hemorrhage Scepter",icon:"⚚",color:"#ff4a66",kind:"weapon",message:"Unlocked Bloodchain · Ember bolts now arc crimson lightning between foes"}
};
const commonLootTable=[
 {item:"xp",weight:35},{item:"ember",weight:24},{item:"coin",weight:24},
 {item:"potion",weight:9},{item:"bone",weight:8}
];
const mobLootTables={
 dogmonkey:[{item:"demonCore",weight:30},{item:"hide",weight:35},{item:"coin",weight:25},{item:"potion",weight:10}],
 stalker:[{item:"hide",weight:35},{item:"xp",weight:30},{item:"coin",weight:25},{item:"potion",weight:10}],
 prairieProwler:[{item:"hide",weight:55},{item:"xp",weight:25},{item:"coin",weight:20}],
 brute:[{item:"bone",weight:40},{item:"coin",weight:30},{item:"xp",weight:20},{item:"potion",weight:10}],
 archer:[{item:"bone",weight:35},{item:"xp",weight:35},{item:"coin",weight:20},{item:"ember",weight:10}],
 skeletonArcher:[{item:"bone",weight:45},{item:"xp",weight:30},{item:"coin",weight:15},{item:"potion",weight:10}],
 boneguard:[{item:"bone",weight:55},{item:"ember",weight:20},{item:"coin",weight:15},{item:"potion",weight:10}],
 rareBrute:[{item:"potion",weight:20},{item:"demonCore",weight:20},{item:"coin",weight:30},{item:"bone",weight:30}],
 rareStalker:[{item:"demonCore",weight:20},{item:"potion",weight:20},{item:"coin",weight:30},{item:"hide",weight:30}],
 demon:[{item:"demonCore",weight:35},{item:"bone",weight:25},{item:"coin",weight:20},{item:"ember",weight:20}],
 demonArcher:[{item:"frostCrystal",weight:35},{item:"demonCore",weight:25},{item:"coin",weight:20},{item:"potion",weight:20}],
 cityPatrol:[{item:"coin",weight:40},{item:"xp",weight:30},{item:"potion",weight:15},{item:"bone",weight:15}]
};
function rollLoot(mob){
 const table=mobLootTables[mob.kind]||commonLootTable;
 const chance=mob.rare?.96:(mob.kind==="demon"||mob.kind==="demonArcher"?.78:.58);
 if(simRng()>chance)return [];
 const total=table.reduce((sum,entry)=>sum+entry.weight,0);
 let roll=simRng()*total;
 for(const entry of table){roll-=entry.weight;if(roll<0)return [entry.item]}
 return [table[table.length-1].item];
}
function spawnLoot(mob){
 const drops=rollLoot(mob);
 for(const id of drops){
  const angle=simRng()*Math.PI*2,dist=8+simRng()*13;
  pickups.push({pid:curSlot.id,x:mob.x+Math.cos(angle)*dist,y:mob.y+Math.sin(angle)*dist,type:id,life:18,bob:simRng()*6});
 }
 if(drops.length)toast(drops.length>1?"LOOT DROPPED":"REWARD DROPPED");
}
state.nextLootItemId=1;
function addLootToBag(data,lootType,refresh=true){
 if(['xp','ember','potion','core'].includes(data.kind))return;
 const stackable=['coin','material'].includes(data.kind);const existing=stackable&&bag.find(it=>it.lootType===lootType);if(existing){existing.qty=(existing.qty||1)+1;if(refresh)uiChanged('bag');return;}
 const category=data.kind==="coin"?"Currency":data.kind==="material"?"Material":data.kind==="potion"?"Consumable":data.kind==="weapon"?"Weapon":data.kind==="xp"||data.kind==="core"?"Essence":"Loot";
 bag.push({
  id:`loot_${lootType}_${state.nextLootItemId++}`,
  name:data.name,
  lootType,qty:1,
  type:category,
  icon:data.icon,
  description:data.message,
  lore:"Recovered from a defeated creature in the Hollow. Each drop is kept as its own item.",
  stats:{}
 });
 // Keep the visible bag in sync immediately, including when it is already open.
 if(refresh)uiChanged('bag');
}
function collectLoot(item){
 gameSfx('loot');
 const data=lootItems[item.type]||lootItems.xp;
 // Every collected drop is recorded as an individual bag item as well as
 // applying its gameplay effect. The bag has no hidden fixed-size cap.
 addLootToBag(data,item.type);
 if(data.kind==="xp")gainXp(1);
 else if(data.kind==="ember"){player.energy=Math.min(100,player.energy+28);player.hp=Math.min(player.max,player.hp+8)}
 else if(data.kind==="potion")player.hp=Math.min(player.max,player.hp+30);
 else if(data.kind==="coin")lootState.coins++;
 else if(data.kind==="material"){lootState.materials++;lootState.counts[item.type]=(lootState.counts[item.type]||0)+1}
 else if(data.kind==="core"){gainXp(2);player.energy=Math.min(100,player.energy+20)}
 else if(data.kind==="weapon"&&!player.bloodWeapon){player.bloodWeapon=true;player.shotDamage+=8;player.energy=Math.min(100,player.energy+22)}
 toast(`${data.name.toUpperCase()} · ${data.message}`);
 burst(item.x,item.y,data.color,9);
} 
function defeatEnemy(en){if(en.hp<=0&&!en.rewarded){en.hp=0;en.rewarded=true;if(en.dungeonMob){dungeonKill(en);return;}en.respawn=['dogmonkey','horrorGod'].includes(en.kind)?0:(en.respawnDelay||9);if(en.frontierMob){en.respawn=0;frontierKill(en);return}if(en.kind==='voidEntity'){en.respawn=0;finishVoid(en);return}if(en.arenaMob){en.respawn=0;arenaKill(en);return}if(en.kind==='horrorGod'){finishHorror(en);return}if(isBlood(en)){en.respawn=0;finishBlood(en);return}spawnLoot(en);burst(en.x,en.y,"#a8fff0",12);toast("HOLLOW CREATURE DISPELLED");gameSfx('kill');if(en.kind==='dogmonkey')recordMonkeyKill()}}
// Contact melee is separate from ranged casting and needs no Ember.
const BLADE_HIT_INTERVAL=.50;
function bladePose(){
 const swing=player.swordSwing/.24,progress=1-swing;
 const angle=swing>0?player.swordAim+player.swingSide*(-1.05+2.1*progress):player.face-.48;
 const bob=Math.abs(Math.sin(player.walkCycle))*1.4*player.walkBlend;
 return {angle,y:-state.rockHop-bob-4};
}
function bladeContactDamage(count){const t=skills[0].talents;return count>0?(player.shotDamage+t[0]*7+t[2]*5)*(1+.20*(count-1))/count:0;}
function updateBladeContact(dt){
 if(!classOf().melee)return;
 player.bladeTick=Math.max(0,player.bladeTick-dt);player.bladeDrill=Math.max(0,player.bladeDrill-dt);
 if(player.bladeTick>0||state.dead||state.won||!state.started||state.talentsPaused||blood.state==='summoning'||ritual.state==='summoning')return;
 const pose=bladePose(),c=Math.cos(pose.angle),sn=Math.sin(pose.angle),x=player.x,y=player.y+pose.y;
 const ax=x+22*c+5*sn,ay=y+22*sn-5*c,bx=x+53*c+13*sn,by=y+53*sn-13*c;
 const hits=[];
 function check(e){if(e.hp<=0||Math.abs(e.x-x)>150||Math.abs(e.y-y)>150)return;if(segmentHitsCircle(ax,ay,bx,by,e.x,e.y,(e.r||25)+5))hits.push(e);}
 for(const e of enemies)check(e);for(const cow of cows)check(cow);if(boss.alive)check(boss);
 if(!hits.length){player.bladeTick=.055;return;}
 player.bladeTick=BLADE_HIT_INTERVAL;player.bladeDrill=.23;
 const damage=bladeContactDamage(hits.length)*classOf().melee;gameSfx('icegrind');
 for(const e of hits){
  if(e.hp<=0)continue;
  if(cows.includes(e))damageCow(e,damage,0);
  else if(e===boss){const dealt=Math.min(e.hp,damage);e.hp-=dealt;e.hit=.16;addDamageNumber({x:e.x,y:e.y-(e.r||25)-5,text:String(Math.round(dealt)),life:.62,max:.62,vy:-42,flash:.12});gainSkillXp(0,2);if(e.hp<=0){finishWarden();}}
  else{dealSpellDamage(e,damage,0);if(e.hp<=0)defeatEnemy(e);}
  burst(e.x,e.y,player.bloodWeapon?'#ff5274':'#cb8aff',3);
 }
}
// Direct ability hotkeys use the current cursor rather than the movement direction.
// Riftstep's blink (also run by a network guest for its own player).
function riftstepMove(dx,dy){const tal=skills[4].talents,distance=(145+tal[0]*35)*(player.classId==='shadowstalker'?1.3:player.classId==='warrior'?1.12:1),tx=clamp(player.x+dx*distance,player.r,world.w-player.r),ty=clamp(player.y+dy*distance,player.r,world.h-player.r),startX=player.x,startY=player.y;for(let n=1;n<=8;n++){const f=n/8,nx=startX+(tx-startX)*f,ny=startY+(ty-startY)*f;if(!collides(nx,ny,player.r)){player.x=nx;player.y=ny}else break}player.inv=Math.max(player.inv,.35+tal[1]*.15);}
function castSlot(index){
 if(!Number.isInteger(index)||index<0||index>=skills.length)return;
 if(!state.started||state.dead||state.won||state.talentsPaused||blood.state==='summoning')return;
 state.selectedSkill=index;
 if(state.input.aimWorld){mouseWorld.x=state.input.aimWorld.x;mouseWorld.y=state.input.aimWorld.y;mouseWorld.known=true;player.face=Math.atan2(mouseWorld.y-player.y,mouseWorld.x-player.x);}
 else if(mouseWorld.known){
  mouseWorld.x=state.input.aimX+cam.x;mouseWorld.y=state.input.aimY+cam.y;
  player.face=Math.atan2(mouseWorld.y-player.y,mouseWorld.x-player.x);
 }
 cast(index);uiChanged('skills');
}
function cast(index=0){
 if(state.talentsPaused||!state.started||state.dead||state.won||blood.state==='summoning'||voidEncounter.state==='summoning')return;
 const i=index,sk=skills[i],tal=sk.talents,origin=player.classId||'warrior',power=Math.max(1,Math.pow(player.shotDamage/35,.65));if(!player.originLocked&&curSlot.remote)player.originLocked=true;
 if(state.skillCooldowns[i]>0||player.energy<sk.cost)return;
 state.selectedSkill=i;state.skillCooldowns[i]=sk.cd;player.energy-=sk.cost;gameSfx(['iceslash','frost','storm','heal','void'][i]);
 const dx=Math.cos(player.face),dy=Math.sin(player.face);
 if(i===0){player.swordSwing=.24;player.swordAim=player.face;player.swingSide*=-1;projectiles.push(spawnHazard({pid:curSlot.id,x:player.x+dx*18,y:player.y+dy*18,vx:dx*(520+tal[1]*45)*(origin==='shadowstalker'?1.22:1),vy:dy*(520+tal[1]*45)*(origin==='shadowstalker'?1.22:1),life:origin==='shadowstalker'?.95:1.35,r:origin==='warrior'?14:10,damage:(player.shotDamage+tal[0]*7+tal[2]*5)*(origin==='mage'?1.18:origin==='warrior'?1.05:1),skill:0,origin,bloodBlade:player.bloodWeapon}));}
 if(i===1){if(origin==='shadowstalker')player.inv=Math.max(player.inv,.55);const radius=(115+tal[0]*25)*(origin==='mage'?1.3:origin==='warrior'?1.12:1);if(boss.alive&&Math.hypot(boss.x-player.x,boss.y-player.y)<radius)hitWarden((16+tal[1]*8)*power*(origin==='warrior'?1.3:origin==='mage'?1.25:1),1);frostNovaFx.push({x:player.x,y:player.y,age:0,duration:.82/1.5,radius,style:origin});burst(player.x,player.y,classOf().color,24);for(const en of enemies)if(en.hp>0&&Math.hypot(en.x-player.x,en.y-player.y)<radius){dealSpellDamage(en,(16+tal[1]*8)*power*(origin==='warrior'?1.3:origin==='mage'?1.25:1),i);en.slow=Math.max(en.slow||0,1.8+tal[2]*.5);if(en.hp<=0)defeatEnemy(en)}for(const cow of cows)if(cow.hp>0&&Math.hypot(cow.x-player.x,cow.y-player.y)<radius)damageCow(cow,(16+tal[1]*8)*power*(origin==='warrior'?1.3:origin==='mage'?1.25:1),i);}
 if(i===2){let sx=mouseWorld.known?mouseWorld.x:player.x+dx*180,sy=mouseWorld.known?mouseWorld.y:player.y+dy*180;if(dungeonInside(sx,sy)!==dungeonInside(player.x,player.y)||Math.hypot(sx-player.x,sy-player.y)>700){sx=player.x+dx*160;sy=player.y+dy*160;}if(origin==='necromancer'||origin==='warrior'){sx=player.x;sy=player.y;}if(origin==='necromancer')player.minionUntil=state.time+5+tal[0];if(origin==='warrior')player.guardUntil=state.time+3;stormZones.push({pid:curSlot.id,style:origin,x:clamp(sx,0,world.w),y:clamp(sy,0,world.h),age:0,duration:5+tal[0],radius:(160+tal[2]*18)*(origin==='mage'?1.28:origin==='necromancer'?1.35:1),tickIn:0,tickDamage:(12+tal[1]*5)*power*(origin==='mage'?1.5:origin==='necromancer'?1.35:origin==='warrior'?1.25:1),boltPulse:.01,boltSeed:Math.random()*10000});burst(sx,sy,"#b7d9ff",18);toast(classOf().labels[2].toUpperCase());}
 if(i===3){const heal=((24+tal[0]*12)*(1+tal[2]*.2)+5)*(origin==='warrior'?1.2:1)*Math.max(1,Math.pow(player.max/130,.35));if(origin==='shadowstalker')player.inv=Math.max(player.inv,.8);if(origin==='warrior')player.guardUntil=state.time+5;if(origin==='necromancer'||origin==='shadowstalker')player.leechUntil=state.time+5;const restored=Math.min(heal,Math.max(0,player.max-player.hp));player.hp=Math.min(player.max,player.hp+heal);player.emberRegenBuff=8;if(restored>0)gainSkillXp(3,2);player.energy=Math.min(100,player.energy+tal[1]*5);burst(player.x,player.y,"#8bffbd",22);toast(`VERDANT MEND · +${Math.round(restored)} HP · +20% EMBER REGEN FOR 8s`)}
 if(i===4){if(!curSlot.remote)riftstepMove(dx,dy);else player.inv=Math.max(player.inv,.35+tal[1]*.15);/* a network player moves itself */if(boss.alive&&Math.hypot(boss.x-player.x,boss.y-player.y)<55+tal[2]*15)hitWarden((14+tal[2]*8)*power*(origin==='shadowstalker'?1.55:1),4);burst(player.x,player.y,"#d69aff",20);for(const en of enemies)if(en.hp>0&&Math.hypot(en.x-player.x,en.y-player.y)<55+tal[2]*15){dealSpellDamage(en,(14+tal[2]*8)*power*(origin==='shadowstalker'?1.55:1),i);if(en.hp<=0)defeatEnemy(en)}for(const cow of cows)if(cow.hp>0&&Math.hypot(cow.x-player.x,cow.y-player.y)<55+tal[2]*15)damageCow(cow,(14+tal[2]*8)*power*(origin==='shadowstalker'?1.55:1),i);}
 uiChanged('skills');
}
const skillUI=Array.from(document.querySelectorAll('.skill-slot'),(b,i)=>({b,number:b.querySelector('.cooldown-number'),shade:b.querySelector('.cooldown-shade'),xp:document.getElementById('skillxp'+i),state:'',lastNumber:'',lastShade:'',lastXp:'',flashUntil:0}));
function updateSkillHud(){syncClassHud();skills.forEach((sk,i)=>{const u=skillUI[i],cd=state.skillCooldowns[i],slotState=cd>0?'cooling':player.energy<sk.cost?'no-energy':'ready';if(slotState!==u.state){const flash=u.state!==''&&slotState==='ready';u.b.classList.remove('cooling','no-energy','ready','ready-flash');u.b.classList.add(slotState);u.state=slotState;if(flash){u.flashUntil=state.time+.68;u.b.classList.add('ready-flash');}else u.flashUntil=0;}if(u.flashUntil&&state.time>=u.flashUntil){u.b.classList.remove('ready-flash');u.flashUntil=0;}const num=cd>0?(Math.ceil(cd*10)/10).toFixed(1):slotState==='no-energy'?'LOW':'';if(num!==u.lastNumber){u.number.textContent=num;u.lastNumber=num;}const shade=cd>0?`scaleY(${Math.ceil(cd/sk.cd*20)/20})`:'scaleY(0)';if(shade!==u.lastShade){u.shade.style.transform=shade;u.lastShade=shade;}const xp=`Lv ${sk.level} · ${sk.xp}/${sk.next}`;if(xp!==u.lastXp){u.xp.textContent=xp;u.lastXp=xp;}u.b.classList.toggle('active',i===state.selectedSkill);});}
function renderTalents(){const labels=[["Basic damage +7","Projectile speed +45","Basic damage +5"],["Nova radius +25","Nova damage +8","Slow lasts longer"],["Power duration +1s","Power damage +5","Power radius +18"],["Healing +12","Restore +5 energy","Healing +20%"],["Riftstep distance +35","Extra invulnerability","Rift burst damage +8"]];document.getElementById("talentgrid").innerHTML=skills.map((sk,i)=>`<section class="talent-branch"><h3>${sk.name} · LEVEL ${sk.level}</h3><p>${sk.xp}/${sk.next} category XP · ${sk.points} talent point(s)</p>${labels[i].map((label,j)=>`<button data-talent="${i}" data-node="${j}" ${sk.points<=0||sk.talents[j]>=3?"disabled":""}>${label} · RANK ${sk.talents[j]}/3</button>`).join("")}</section>`).join("");document.getElementById("talentpoints").textContent="Talent points are earned separately in each spell category."}
// Simulation-side: clears this tick's input copy and the move target, and tells the client to drop its live input.
function clearControls(){state.input.keys={};state.input.holdAttack=false;state.moveTarget=null;emit({type:'clearInput'});}
function openTalents(){if(state.shopOpen||!state.started||state.dead||state.won||blood.state==='summoning')return;state.talentsPaused=true;clearControls();uiChanged('openTalents');}
function closeTalents(){state.talentsPaused=false;clearControls();uiChanged('closeTalents');}
function spendTalent(i,j){if(!Number.isInteger(i)||!Number.isInteger(j)||j<0||j>2)return;const sk=skills[i];if(sk&&sk.points>0&&sk.talents[j]<3){sk.points--;sk.talents[j]++;uiChanged('talents');toast(`${sk.name} talent upgraded`)}}
const projectiles=[],enemyShots=[],pickups=[],particles=[],damageNumbers=[],frostNovaFx=[],stormZones=[],bloodArcFx=[];
let mouseWorld={x:0,y:0,known:false};
function aggroMobOnDamage(target){
 // Being hit overrides idle or return behaviour: the attacker becomes the mob's target.
 if(!target||!target.ai||target.hp<=0)return;
 const ai=target.ai;
 if(ai.state!=='combat'){
  ai.state='combat';ai.returnX=target.x;ai.returnY=target.y;
  ai.returnPatrolIndex=target.patrolIndex??target.homePatrolIndex??0;
 }
}
function dealSpellDamage(target,amount,skillIndex){
 amount=criticalDamage(amount);const dealt=Math.max(0,Math.min(amount,target.hp));
 if(dealt<=0)return 0;
 gameSfx('hit');aggroMobOnDamage(target);
 target.hp-=dealt;target.hit=.16;if(player.leechUntil>state.time)player.hp=Math.min(player.max,player.hp+Math.min(10,dealt*.09));
 addDamageNumber({x:target.x,y:target.y-(target.r||18)-5,text:String(Math.round(dealt)),life:.62,max:.62,vy:-42,flash:.12});
 gainSkillXp(skillIndex,2);
 return dealt;
}
function damageCow(cow,amount,skillIndex=0){
 if(cow.hp<=0)return;amount=criticalDamage(amount);
 const dealt=Math.max(0,Math.min(cow.hp,amount));
 cow.hp=Math.max(0,cow.hp-amount);cow.hit=.18;
 // Cows are neutral until directly harmed; then they defend themselves.
 if(cow.ai.state==='neutral'){
  cow.ai.state='combat';cow.ai.returnX=cow.x;cow.ai.returnY=cow.y;
 }
 cow.roamTimer=0;cow.goalX=cow.x;cow.goalY=cow.y;
 if(dealt>0){
  addDamageNumber({x:cow.x,y:cow.y-31,text:String(Math.round(dealt)),life:.62,max:.62,vy:-42,flash:.12});
  if(Number.isFinite(skillIndex))gainSkillXp(skillIndex,1);
 }
 burst(cow.x,cow.y-8,'#f1dfbd',5);
 if(cow.hp<=0){
  cow.hp=0;if(!cow.rewarded){cow.rewarded=true;spawnLoot({kind:"prairieProwler",x:cow.x,y:cow.y});player.hp=Math.min(player.max,player.hp+5);burst(player.x,player.y,"#8bffbd",7);}
  cow.respawn=cow.respawnDelay;cow.ai.state='neutral';
  cow.ai.returnX=null;cow.ai.returnY=null;
  toast('COW DOWN · +5 VITALITY (UP TO MAX)');
 }
}

function dash(allowSkip=true){if(state.talentsPaused||!state.started||state.dead||state.won||voidEncounter.state==='summoning')return;if(blood.state==='summoning'){if(allowSkip){completeBloodSummon(true);clearControls();}return;}if(player.dashCd>0||player.energy<12)return;player.energy-=12;gameSfx('dash');player.dash=PLAYER_DASH_DURATION;player.dashCd=.75;player.inv=.24;
 let dx=(state.input.keys.d||state.input.keys.arrowright?1:0)-(state.input.keys.a||state.input.keys.arrowleft?1:0),dy=(state.input.keys.s||state.input.keys.arrowdown?1:0)-(state.input.keys.w||state.input.keys.arrowup?1:0);
 if(!dx&&!dy&&state.moveTarget){dx=state.moveTarget.x-player.x;dy=state.moveTarget.y-player.y;}
 if(!dx&&!dy){dx=Math.cos(player.face);dy=Math.sin(player.face);}
 const length=Math.hypot(dx,dy)||1;player.dashX=dx/length;player.dashY=dy/length;}
const DEATH_DURATION=2.4;state.deathAge=0;state.deathSequence=false;state.ritualRetryAt=0;
// A player's death sequence finished. Team wipe (nobody alive): the world resets and everyone respawns.
// Otherwise (a downed co-op player whose time ran out) only this player respawns.
function respawnPlayer(){
 if(!state.dead)return;
 if(!everyoneDown()){resetPlayerAtSpawn();return;}
 resetWorldAfterWipe();
 const me=curSlot;resetPlayerAtSpawn();for(const s of slots)if(s!==me&&s.sim.dead)asPlayer(s,resetPlayerAtSpawn);
}
function resetWorldAfterWipe(){
 dungeonReset();
 resetFrontierEvent();
 if(voidBusy())resetVoidFight();else resetVoidOrbit();
 if(arena.state!=='idle'){clearArena();arena.state='idle';arena.wave=0;}
 if(blood.state==='summoning'||blood.state==='fighting'){blood.state='hidden';blood.entity=null;blood.phase=1;blood.age=0;blood.marks.length=0;blood.beam=null;blood.special=null;blood.flash=0;blood.after=0;blood.voiceTime=0;emit({type:'voiceStop'});}
 if(ritual.state==='summoning'||ritual.state==='fighting'){ritual.state='hunting';ritual.entity=null;ritual.marks.length=0;ritual.age=0;ritual.flash=0;ritual.after=0;state.ritualRetryAt=state.time+25;}
 if(boss.alive){boss.alive=false;boss.hp=boss.max;boss.x=3330;boss.y=2000;boss.phase=0;}
 for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.kind==='dogmonkey'||e.kind==='horrorGod'||isBlood(e)||e.kind==='voidEntity'||e.arenaMob){enemies.splice(i,1);continue;}if(e.hp>0){e.ai.state='idle';e.ai.returnX=null;e.ai.returnY=null;e.hit=0;}}
 for(const c of cows)if(c.hp>0){c.ai.state='neutral';c.ai.returnX=null;c.ai.returnY=null;c.roamTimer=0;}
 if(ritual.state!=='defeated')state.dogmonkeyWaveIn=12;
 for(const a of [projectiles,enemyShots,frostNovaFx,stormZones])a.length=0;
}
function resetPlayerAtSpawn(){
 if(curSlot.remote)player.tp=(player.tp||0)+1; // tells a network guest to accept this teleport
 state.downed=false;state.downedAge=0;state.reviveProgress=0;
 clearControls();state.dead=false;state.deathSequence=false;state.deathAge=0;player.x=respawnPoint.x;player.y=respawnPoint.y;player.hp=player.max;player.energy=100;player.inv=3;player.dash=0;player.dashCd=0;player.emberRegenBuff=0;player.guardUntil=0;player.minionUntil=0;player.leechUntil=0;player.swordSwing=0;player.bladeDrill=0;player.bladeTick=0;player.walkBlend=0;state.skillCooldowns.fill(0);setShake(0);state.rockHop=0;state.talentsPaused=false;state.shopOpen=false;if(curSlot===localSlot){cam.x=clamp(player.x-W/2,0,Math.max(0,cameraRight()-W));cam.y=clamp(player.y-H/2,0,Math.max(0,world.h-H));}emit({type:'respawn'});toast('REBORN · ALL PROGRESSION RETAINED');uiChanged('skills');
}
// Co-op revive: a living teammate standing next to a downed player for REVIVE_TIME brings them back.
const DOWNED_DURATION=15,REVIVE_TIME=2,REVIVE_RANGE=70;
function updateDowned(dt){
 state.downedAge+=dt;
 const helper=alivePlayers().some(s=>Math.hypot(s.avatar.x-player.x,s.avatar.y-player.y)<REVIVE_RANGE);
 state.reviveProgress=helper?state.reviveProgress+dt:Math.max(0,state.reviveProgress-dt);
 if(state.reviveProgress>=REVIVE_TIME){state.dead=false;state.downed=false;state.deathSequence=false;state.deathAge=0;state.reviveProgress=0;player.hp=Math.round(player.max*.3);player.inv=2;toast('REVIVED');burst(player.x,player.y,'#8bffbd',18);return;}
 if(state.downedAge>=DOWNED_DURATION)resetPlayerAtSpawn();
}function endScreen(win){if(win){emit({type:'victory'});return;}if(state.deathSequence)return;state.deathSequence=true;state.dead=true;player.hp=0;player.dash=0;clearControls();state.deathAge=0;setShake(10);
 // Co-op: while a teammate is alive you are only down and can be revived.
 if(alivePlayers().length>0){state.downed=true;state.downedAge=0;state.reviveProgress=0;toast('YOU ARE DOWN · A TEAMMATE CAN REVIVE YOU');return;}
 emit({type:'death'});}
function showEndScreen(win){document.getElementById('overlay').style.display='grid';document.getElementById('card').innerHTML=win?`<div class="eyebrow">THE EMBER BURNS AGAIN</div><h1>YOU ARE <span>RIFTBOUND</span></h1><p>You restored the beacon and sealed the Hollow. Every shard found its way home because you did.</p><button onclick="location.reload()">PLAY AGAIN</button><div id="sub">THE END · FOR NOW</div>`:`<div class="eyebrow">THE HOLLOW CLAIMS ANOTHER</div><h1>LIGHT <span>FADED</span></h1><p>The rift was stronger this time. The Hollow is still waiting.</p><button onclick="location.reload()">TRY AGAIN</button><div id="sub">LEARN THE PATTERNS · KEEP MOVING</div>`}
const start=()=>{
 const opening=document.getElementById('overlay');
 if(NET.role==='guest'&&NET.myId==null)return; // not joined yet
 // A network guest may already be "started" by the host; the title screen still has to close.
 if(state.started&&opening.style.display==='none')return;
 if(!player.originLocked){if(NET.role==='guest')queueAction({type:'character',classId:profile.classId,raceId:profile.raceId});else chooseOrigin(profile.classId,profile.raceId,true);}
 state.started=true;initAudio();
 opening.style.display='none';
 opening.setAttribute('aria-hidden','true');
 toast('THE HOLLOW AWAITS');
};
const startButton=document.getElementById('start');
startButton.addEventListener('click',start);
startButton.addEventListener('pointerup',e=>{e.preventDefault();start();});
document.getElementById('overlay').addEventListener('click',e=>{
 if(e.target===startButton||startButton.contains(e.target))start();
});
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;let k=logicalKey(e.key);if(k==='m'&&!e.repeat){toggleGameAudio();return}if(state.dead||state.won)return;if(state.shopOpen){if(k==='escape'||k==='e'){if(!e.repeat)queueAction({type:'closeShop'});}return;}if(k==='t'){if(!e.repeat)queueAction({type:state.talentsPaused?'closeTalents':'openTalents'});return;}if(state.talentsPaused){if(k==='escape'){e.preventDefault();queueAction({type:'closeTalents'});}return;}if(!state.started&&(k==='enter'||k===' ')){e.preventDefault();start();return;}if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();input.keys[k]=true;if(k===' '||k==='shift'){if(!e.repeat)queueAction({type:'dash',allowSkip:k===' '});}if(k>='1'&&k<='5'){e.preventDefault();if(!e.repeat)queueAction({type:'cast',slot:Number(k)-1});return;}if(k==='j'||k==='k')queueAction({type:'attack'});if((k==='e'||k==='enter')&&!e.repeat)queueAction({type:'interact'});if(!e.repeat&&k==='c'){renderGear();togglePanel('characterPanel')}if(!e.repeat&&k==='b'){renderBag();togglePanel('bagPanel')}if(k==='escape'&&state.started){clearInput();queueAction({type:'moveTo',x:null});if(slots.length===1)state.started=false;document.getElementById('overlay').style.display='grid';document.getElementById('card').innerHTML='<div class="eyebrow">PAUSED</div><h1>RIFT<span>BOUND</span></h1><p>The Hollow can wait.</p><button id="resume">RETURN TO THE HOLLOW</button>'+(NET.role!=='solo'?'<div style="margin-top:12px"><button id="leaveGame" class="secondary" type="button">LEAVE GAME</button></div>':'');const lv=document.getElementById('leaveGame');if(lv)lv.onclick=()=>{location.href=location.pathname;};document.getElementById('resume').onclick=()=>{state.started=true;initAudio();document.getElementById('overlay').style.display='none'}}});
addEventListener('keyup',e=>input.keys[logicalKey(e.key)]=false);
document.querySelectorAll('.skill-slot').forEach(b=>{b.addEventListener('click',()=>{queueAction({type:'cast',slot:Number(b.dataset.skill)});b.blur();});});
document.getElementById('closeTalents').addEventListener('click',()=>queueAction({type:'closeTalents'}));
document.getElementById('closeCharacter').addEventListener('click',()=>togglePanel('characterPanel'));
document.getElementById('closeBag').addEventListener('click',()=>togglePanel('bagPanel'));
document.getElementById('characterPanel').addEventListener('click',e=>{if(e.target.id==='characterPanel')togglePanel('characterPanel')});
document.getElementById('bagPanel').addEventListener('click',e=>{if(e.target.id==='bagPanel')togglePanel('bagPanel')});
renderGear();renderBag();
document.getElementById('talents').addEventListener('click',e=>{if(e.target.id==='talents')queueAction({type:'closeTalents'});const b=e.target.closest('[data-talent]');if(!b)return;queueAction({type:'talent',tree:Number(b.dataset.talent),node:Number(b.dataset.node)});});

document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();input.keys[k]=true;if(k==='j')queueAction({type:'attack'});if(k===' ')queueAction({type:'dash'})});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>input.keys[k]=false))});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function updateAim(e){input.aimX=e.clientX;input.aimY=e.clientY;mouseWorld.x=input.aimX+cam.x;mouseWorld.y=input.aimY+cam.y;mouseWorld.known=true;}
canvas.addEventListener('pointermove',e=>{updateAim(e);if(input.holdAttack&&!(e.buttons&1))input.holdAttack=false;});
addEventListener('pointerup',e=>{if(e.button===0)input.holdAttack=false;});
addEventListener('pointercancel',()=>input.holdAttack=false);canvas.addEventListener('pointerleave',()=>input.holdAttack=false);
const dropInput=()=>{clearInput();queueAction({type:'moveTo',x:null});};addEventListener('blur',dropInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)dropInput();});
canvas.addEventListener('pointerdown',e=>{
 if(!state.started||state.talentsPaused||state.dead||state.won||blood.state==='summoning')return;
 updateAim(e);const sx=mouseWorld.x,sy=mouseWorld.y;
 if(e.button===2){
  queueAction({type:'moveTo',x:clamp(sx,player.r,world.w-player.r),y:clamp(sy,player.r,world.h-player.r)});
 }else if(e.button===0){
  input.holdAttack=true;
  queueAction({type:'attack',aim:{x:sx,y:sy}});
 }
});
// One-time optional world boss; never overwrites the original Rift Warden.
const ritual={kills:0,state:'hunting',age:0,x:0,y:0,entity:null,marks:[],flash:0,after:0};
const ritualCount=document.getElementById('ritualCount'),horrorBar=document.getElementById('horrorbar'),horrorFill=document.getElementById('horrorfill'),horrorPhase=document.getElementById('horrorphase');
function recordMonkeyKill(increment=true){
 if(increment)ritual.kills++;if(ritual.state!=='hunting')return;
 
 if(ritual.kills<10||frontierEncounter.active||voidBusy()||player.x>=whiteBorder||state.time<state.ritualRetryAt||arena.state!=='idle'||blood.state==='summoning'||blood.state==='fighting')return;
 ritual.state='summoning';ritual.age=0;ritual.flash=.6;
 const a=player.face;ritual.x=clamp(player.x+Math.cos(a)*180,90,world.w-90);ritual.y=clamp(player.y+Math.sin(a)*180,90,world.h-90);
 forEachParticipant(ritual,()=>{player.inv=Math.max(player.inv,4.6);player.energy=100;player.hp=Math.min(player.max,player.hp+35);});
 toast('TEN SOULS · THE GOD BENEATH AWAKENS');gameSfx('summon');
}
function updateRitual(dt){
 ritual.flash=Math.max(0,ritual.flash-dt*1.5);ritual.after=Math.max(0,ritual.after-dt);
 if(ritual.state==='summoning'){
  const before=ritual.age;ritual.age+=dt;player.inv=Math.max(player.inv,.25);shakeAtLeast(8+ritual.age*7);
  if(before<2.3&&ritual.age>=2.3){ritual.flash=.75;gameSfx('summonRise')}
  if(ritual.age>=4){
   const hp=Math.round(Math.max(640,Math.round(player.shotDamage*19))*partyScale(ritual));const e={kind:'horrorGod',x:ritual.x,y:ritual.y,hp,max:hp,r:52,hit:0,slow:0,phase:1,attackIn:1.6,pattern:0,ai:{state:'combat',returnX:ritual.x,returnY:ritual.y}};
   ritual.entity=e;ritual.state='fighting';enemies.push(e);ritual.flash=.95;setShake(35);player.inv=Math.max(player.inv,1.2);burst(e.x,e.y,'#e758c9',32);toast('N’ZHALOTH · THE GOD BENEATH');gameSfx('roar');
  }
 }
 tickRitualMarks(dt);
}
function updateHorror(e,dt){
 e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);
 const phase=e.hp/e.max<=.3?3:e.hp/e.max<=.65?2:1;
 if(phase!==e.phase){e.phase=phase;ritual.flash=.6;setShake(25);e.attackIn=.9;gameSfx('roar');toast(phase===2?'THE THOUSAND EYES OPEN':'REALITY IS UNRAVELLING')}
 const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,speed=(75+phase*20)*(e.slow>0?.55:1);
 if(d>175){e.x=clamp(e.x+dx/d*speed*dt,52,world.w-52);e.y=clamp(e.y+dy/d*speed*dt,52,world.h-52)}
 e.attackIn-=dt;
 if(e.attackIn<=0){e.pattern++;e.attackIn=[0,2.8,2.25,1.8][phase];
  if(e.pattern%2===1){const n=phase===1?1:phase===2?3:5;for(let i=0;i<n;i++){const a=i*2.399+e.pattern;const rad=i?95+25*(i%2):0;ritual.marks.push(spawnHazard({x:clamp(player.x+Math.cos(a)*rad,0,world.w),y:clamp(player.y+Math.sin(a)*rad,0,world.h),r:i?44:68,left:1.12,total:1.12,damage:15+phase*2,hit:false}))}gameSfx('warning')}
  else {const n=8+phase*4,a=Math.atan2(dy,dx);for(let i=0;i<n;i++){const ang=a+i*Math.PI*2/n;enemyShots.push(spawnHazard({x:e.x,y:e.y,vx:Math.cos(ang)*(150+phase*23),vy:Math.sin(ang)*(150+phase*23),life:3.4,r:8,damage:10+phase*2,horror:true}))}gameSfx('void')}
 }
 if(d<e.r+player.r&&player.inv<=0){hurtPlayer(16,.75,12);}
 
}
function finishHorror(e){ritual.state='defeated';ritual.marks.length=0;ritual.after=3;ritual.flash=.7;setShake(30);for(let i=enemyShots.length-1;i>=0;i--)if(enemyShots[i].horror)enemyShots.splice(i,1);forEachParticipant(e,()=>{bossRelic('horror');for(let i=0;i<8;i++){let a=i*Math.PI/4;pickups.push({pid:curSlot.id,x:e.x+Math.cos(a)*45,y:e.y+Math.sin(a)*45,type:i<4?'demonCore':i<6?'frostCrystal':'coin',life:40,bob:i})}gainXp(5);});burst(e.x,e.y,'#f2a1ff',36);toast('N’ZHALOTH BANISHED · THE WORLD REMEMBERS');gameSfx('victory');state.dogmonkeyWaveIn=Infinity;for(const m of enemies)if(m.kind==='dogmonkey'&&m.hp>0){m.hp=0;m.rewarded=true;burst(m.x,m.y,'#8b3856',5)}}
function drawRitualGround(){
 if(ritual.state==='summoning'){
  const a=ritual.age,x=ritual.x,y=ritual.y,r=65+a*35;ctx.save();ctx.translate(x,y);ctx.fillStyle='rgba(80,0,62,.35)';ctx.beginPath();ctx.ellipse(0,0,r,r*.62,0,0,Math.PI*2);ctx.fill();
  for(let j=0;j<3;j++){ctx.strokeStyle=j===1?'#f878c5':'#a03b8b';ctx.lineWidth=j===1?3:2;ctx.beginPath();ctx.ellipse(0,0,r*(.55+j*.24),r*(.34+j*.15),0,a*(j%2?1:-1),a*(j%2?1:-1)+Math.PI*1.85);ctx.stroke()}
  ctx.strokeStyle='#e675bc';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<13;i++){let ang=i*Math.PI*10/6+a*.4,px=Math.cos(ang)*r*.8,py=Math.sin(ang)*r*.47;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.stroke();
  ctx.strokeStyle='rgba(255,110,197,.65)';ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<9;i++){const ang=i*2.4+a*.9,px=Math.cos(ang)*r*.7,py=Math.sin(ang)*r*.42;ctx.moveTo(px,py);ctx.lineTo(px*.4,py-60-a*24);ctx.lineTo(px*.6,py-100-a*30)}ctx.stroke();ctx.restore();
 }
 for(const m of ritual.marks){ctx.save();const p=clamp(1-m.left/m.total,0,1);ctx.fillStyle=m.hit?'rgba(255,115,202,.48)':'rgba(133,14,73,.35)';ctx.strokeStyle=m.hit?'#ffe0f3':'#ff6ca1';ctx.lineWidth=3;ctx.beginPath();ctx.arc(m.x,m.y,m.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(m.x,m.y,m.r*p,0,Math.PI*2);ctx.stroke();if(m.hit){ctx.beginPath();ctx.moveTo(m.x-12,m.y-120);ctx.lineTo(m.x+9,m.y-67);ctx.lineTo(m.x-7,m.y-32);ctx.lineTo(m.x,m.y);ctx.stroke()}ctx.restore()}
}
function drawHorror(e){
 const t=state.time,bob=Math.sin(t*1.9)*6;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='rgba(3,0,10,.58)';ctx.beginPath();ctx.ellipse(0,8,83,33,0,0,Math.PI*2);ctx.fill();ctx.translate(0,-35-bob);ctx.globalAlpha=e.hit>0?.8:1;
 // An impossible, many-eyed silhouette with branching, animated tendrils.
 for(let i=0;i<12;i++){const a=i*Math.PI/6,dir=Math.cos(a),dy=Math.sin(a),w=Math.sin(t*2.4+i*1.9),ex=dir*(93+e.phase*8)+w*14,ey=dy*65+Math.cos(t*2+i)*14;ctx.lineCap='round';ctx.strokeStyle='#100c1e';ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(dir*30,dy*24);ctx.bezierCurveTo(dir*63,dy*45+w*25,ex-dir*15,ey+w*29,ex,ey);ctx.stroke();ctx.strokeStyle=i%2?'#7d2a67':'#39477a';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#d86ba3';ctx.beginPath();ctx.arc(ex,ey,2.8,0,Math.PI*2);ctx.fill()}
 const g=ctx.createRadialGradient(-15,-19,3,0,0,58);g.addColorStop(0,e.phase===3?'#ac365a':'#5b396f');g.addColorStop(.55,'#271b40');g.addColorStop(1,'#100c20');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,49,55,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#95619f';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='#100917';ctx.beginPath();ctx.moveTo(-37,-35);ctx.lineTo(-57,-81);ctx.lineTo(-13,-49);ctx.lineTo(0,-76);ctx.lineTo(13,-49);ctx.lineTo(57,-81);ctx.lineTo(37,-35);ctx.closePath();ctx.fill();ctx.strokeStyle='#81547e';ctx.stroke();
 for(let i=0;i<7+e.phase*2;i++){const a=i*2.39996,rad=i?Math.sqrt(i/13)*37:0,x=Math.cos(a)*rad,y=Math.sin(a)*rad;const r=i===0?12:5+((i*3)%4);ctx.fillStyle='#140c23';ctx.beginPath();ctx.ellipse(x,y,r*1.45,r*.86,a*.2,0,Math.PI*2);ctx.fill();ctx.fillStyle=e.phase===3?'#ff708e':'#a8f8e8';ctx.beginPath();ctx.ellipse(x,y,r,r*.55,a*.2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#220e2b';ctx.fillRect(x-1.5,y-r*.45,3,r*.9)}
 ctx.fillStyle='#0b0815';ctx.beginPath();ctx.ellipse(0,34,18,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9b5cb';for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*6-2,28);ctx.lineTo(i*6+3,28);ctx.lineTo(i*6,36);ctx.fill()}
 ctx.restore();
}
function drawRitualScreen(){
 const active=ritual.state==='summoning',fighting=ritual.state==='fighting';if(!active&&!fighting&&!ritual.after&&!ritual.flash)return;
 ctx.save();if(active||fighting){ctx.fillStyle=active?`rgba(88,0,56,${.13+ritual.age*.035})`:'rgba(66,0,59,.10)';ctx.fillRect(0,0,W,H)}
 if(ritual.flash>0){ctx.fillStyle=`rgba(232,120,209,${ritual.flash*.26})`;ctx.fillRect(0,0,W,H)}
 if(active){const a=ritual.age;ctx.fillStyle='rgba(7,0,15,.7)';ctx.fillRect(0,0,W,Math.min(75,H*.12));ctx.fillRect(0,H-Math.min(75,H*.12),W,Math.min(75,H*.12));ctx.textAlign='center';ctx.fillStyle='#ffd2e9';ctx.font=`bold ${Math.min(39,W*.065)}px Georgia`;ctx.fillText(a<2.3?'THE SEAL IS BROKEN':'N’ZHALOTH',W/2,H*.22);ctx.font='bold 13px Georgia';ctx.fillText(a<2.3?'TEN SOULS HAVE FED THE ABYSS':'THE GOD BENEATH',W/2,H*.22+28)}ctx.restore();
}
// Blood God Amathis: a separate, optional altar encounter.
const blood={state:'hidden',altar:null,age:0,phase:1,entity:null,marks:[],splitIn:0,attackIn:0,pattern:0,flash:0,voice:'',voiceTime:0,after:0,beam:null,beamIn:8,special:null,specialIn:25,vx:0,vy:0,transform:0,deathX:0,deathY:0};
const bloodBar=document.getElementById('bloodbar'),bloodFill=document.getElementById('bloodfill'),bloodPhase=document.getElementById('bloodphase');
const isBlood=e=>e.kind==='amathis'||e.kind==='bloodMirror';
function findBloodAltar(){return {...startingBloodAltar};}
function bloodVoice(n){const lines=['VRAKTHÛR... ZHÂL MORVEK.','KRAZH VEL... NARÛM AKH.','THRÂK ZHUR... VEKH AMATHIS.','DRAKHÛM... VOR ZHAL KETH.','MORVAK... KHAL ZHÛR NATH.'];blood.voice=lines[n];blood.voiceTime=3.5;playBloodVoice(n);}
function bloodScreech(){emit({type:'sfx',name:'bloodScreech'});}
function playBloodScreech(){playBloodVoiceNow(5);noise(1.4,.14,950);tone(58,29,1.5,.18,'sine');}
function bloodHurt(dmg,label){if(player.inv>0||state.dead)return;hurtPlayer(dmg,.64,16,label,true,'atLeast');}
function bloodEntity(x,y,mirror=false){const hp=mirror?Math.round((180+blood.phase*55)*partyScale(blood.altar)):Math.round(Math.max(4200,player.shotDamage*65)*.8*partyScale(blood.altar));return {kind:mirror?'bloodMirror':'amathis',x,y,hp,max:hp,r:mirror?32:60,grace:mirror?2:0,hit:0,slow:0,attackIn:1.1+simRng(),seed:simRng()*6.28,ai:{state:'combat',returnX:x,returnY:y}};}
function splitBlood(silent=false){const e=blood.entity;if(!e||e.hp<=0)return;const live=enemies.filter(e=>e.kind==='bloodMirror'&&e.hp>0).length,n=Math.min(2+blood.phase,12-live);if(n<=0)return;const sources=[e,...enemies.filter(e=>e.kind==='bloodMirror'&&e.hp>0)];for(let i=0;i<n;i++){const s=sources[i%sources.length],a=i*2.39996+blood.pattern,x=clamp(s.x+Math.cos(a)*(170+i*28),45,world.w-45),y=clamp(s.y+Math.sin(a)*(170+i*28),45,world.h-45);const m=bloodEntity(x,y,true);const used=new Set(enemies.filter(q=>q.kind==='bloodMirror'&&q.hp>0).map(q=>q.orbitSlot));let slot=0;while(used.has(slot))slot++;m.orbitSlot=slot;enemies.push(m);burst(x,y,'#ff3265',7);}blood.flash=.42;shakeAtLeast(15);if(!silent)gameSfx('void');}
function bloodMark(x,y,r,delay,damage){if(blood.marks.length>=32)return;blood.marks.push(spawnHazard({x:clamp(x,0,world.w),y:clamp(y,0,world.h),r,left:delay,total:delay,damage,hit:false}));}
function bloodVolley(e,n,speed,damage,aim=0,spread=Math.PI*2){if(e.grace>0)return;const available=Math.max(0,155-enemyShots.length);n=Math.min(n,available);for(let i=0;i<n;i++){const a=aim+(n===1?0:(i/(spread===Math.PI*2?n:Math.max(1,n-1))-.5)*spread);enemyShots.push(spawnHazard({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:2.7,r:7,damage,blood:true}));}}

function bloodPredict(t){const dx=blood.vx*t,dy=blood.vy*t;return {x:clamp(player.x+dx,20,world.w-20),y:clamp(player.y+dy,20,world.h-20)};}
function spawnBloodArc(x1,y1,x2,y2,power=1){emit({type:'bloodArc',fx:{x1,y1,x2,y2,life:.22,max:.22,power}});}
function bloodchainStrike(origin,target,damage,skillIndex=0){
 if(!player.bloodWeapon||!target)return;
 const taken=new Set([target]);
 let from={x:target.x,y:target.y},dmg=damage*.72,current=null;
 for(let hop=0;hop<4;hop++){
  let best=null,bestD=235;
  const candidates=[...enemies.filter(e=>e.hp>0&&!taken.has(e)), ...(boss.alive&&!taken.has(boss)?[boss]:[])];
  for(const c of candidates){const dd=Math.hypot(c.x-from.x,c.y-from.y);if(dd<bestD){bestD=dd;best=c;}}
  current=best;if(!current)break;
  taken.add(current);spawnBloodArc(from.x,from.y,current.x,current.y,1-hop*.12);
  if(current===boss){const dealt=Math.max(0,Math.min(Math.round(dmg),boss.hp));boss.hp-=dealt;if(dealt>0){addDamageNumber({x:boss.x,y:boss.y-(boss.r||24)-5,text:String(Math.round(dealt)),life:.62,max:.62,vy:-42,flash:.12});gainSkillXp(skillIndex,1);}if(boss.hp<=0){finishWarden();}}
  else{dealSpellDamage(current,Math.round(dmg),skillIndex);current.hit=.16;if(current.hp<=0)defeatEnemy(current);}
  burst(current.x,current.y,'#ff4767',5);
  from={x:current.x,y:current.y};dmg*=.76;
 }
}
function beamSegments(b){const e=blood.entity,a=b.angle,x=e.x,y=e.y,jx=x+Math.cos(a)*145,jy=y+Math.sin(a)*145,segments=[[x,y,jx,jy]];for(const off of [-.46,0,.46])segments.push([jx,jy,jx+Math.cos(a+off)*850,jy+Math.sin(a+off)*850]);if(blood.phase===4)segments.push([x,y,x-Math.cos(a)*850,y-Math.sin(a)*850]);return segments;}
function updateBloodMechanics(dt){const e=blood.entity;
 if(blood.beam){const b=blood.beam;b.age+=dt;if(b.age>=1.35){if(!b.fired){b.fired=true;gameSfx('storm');shakeAtLeast(14);}b.angle+=b.dir*(.56+blood.phase*.085)*dt;beamHitCheck(b);}if(b.age>6.35){blood.beam=null;blood.beamIn=7+simRng()*4;}}
 else if(!blood.special&&(blood.beamIn-=dt)<=0){const p=bloodPredict(.65);blood.beam=spawnHazard({age:0,angle:Math.atan2(p.y-e.y,p.x-e.x),dir:simRng()<.5?-1:1,fired:false});toast('FRACTURED RAY · MOVE AROUND THE GOD');gameSfx('warning');}
 blood.specialIn-=dt;
 if(!blood.special&&blood.specialIn<=0){const p=bloodPredict(.8);blood.special=spawnHazard({x:p.x,y:p.y,age:0,seed:simRng()*6.28,hit:false});blood.specialIn=15+simRng()*30;blood.beam=null;blood.beamIn=6;blood.flash=.7;setShake(28);playBloodVoice(2);toast('BLOOD ECLIPSE · FIND THE GAPS');}
 tickEclipse(dt);
}
function eclipseRadius(q,k){return 95+k*112+Math.max(0,q.age-2)*48;}
function eclipseGap(q,k){return q.seed+k*1.2+(k%2?-1:1)*Math.max(0,q.age-2)*.72;}
function drawBloodMechanics(){ctx.save();if(blood.beam){const b=blood.beam,active=b.age>=1.35,segments=beamSegments(b);ctx.lineCap='round';for(const [x,y,xx,yy] of segments){const dx=xx-x,dy=yy-y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);if(active){ctx.strokeStyle='rgba(58,0,10,.42)';ctx.lineWidth=56;ctx.stroke();ctx.strokeStyle='rgba(125,0,26,.72)';ctx.lineWidth=34;ctx.stroke();ctx.strokeStyle='rgba(238,22,65,.86)';ctx.lineWidth=16;ctx.stroke();ctx.strokeStyle='rgba(255,173,147,.95)';ctx.lineWidth=4;ctx.stroke();for(let t=.14;t<1;t+=.14){const px=x+dx*t,py=y+dy*t,slump=10+8*Math.sin(state.time*9+t*8+(b.jitter||0));ctx.strokeStyle='rgba(164,0,34,.58)';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(px+nx*8,py+ny*8);ctx.quadraticCurveTo(px+nx*4,py+ny*4+slump*.55,px,py+slump);ctx.stroke();ctx.fillStyle='rgba(255,76,102,.82)';ctx.beginPath();ctx.ellipse(px,py+slump+4,3.4,5.8,0,0,6.283);ctx.fill();}}else{ctx.setLineDash([14,12]);ctx.lineDashOffset=-state.time*42;ctx.strokeStyle='rgba(255,84,110,.9)';ctx.lineWidth=5;ctx.stroke();ctx.setLineDash([]);}}}
 if(blood.special){const q=blood.special,active=q.age>=2;ctx.translate(q.x,q.y);ctx.fillStyle='rgba(32,0,8,.52)';ctx.beginPath();ctx.arc(0,0,65,0,6.283);ctx.fill();for(let k=0;k<3;k++){const r=eclipseRadius(q,k),a=eclipseGap(q,k);ctx.beginPath();ctx.arc(0,0,r,a+.55,a+Math.PI-.55);ctx.moveTo(Math.cos(a+Math.PI+.55)*r,Math.sin(a+Math.PI+.55)*r);ctx.arc(0,0,r,a+Math.PI+.55,a+Math.PI*2-.55);ctx.strokeStyle=active?'rgba(130,0,30,.58)':'rgba(255,94,122,.42)';ctx.lineWidth=active?48:12;ctx.stroke();ctx.strokeStyle=active?'#ff486c':'#ffc2cc';ctx.lineWidth=active?8:2.6;ctx.stroke();for(let i=0;i<6;i++){const aa=a+.75+i*(Math.PI/3),sx=Math.cos(aa)*r,sy=Math.sin(aa)*r,dr=active?16:9;ctx.strokeStyle=active?'rgba(155,0,33,.65)':'rgba(255,111,139,.48)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(sx*1.02,sy+dr*.35,sx*.98,sy+dr);ctx.stroke();}}ctx.strokeStyle='#ff5f77';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,58+Math.sin(state.time*4)*7,0,6.283);ctx.stroke();ctx.fillStyle='#ffd5d8';ctx.font='bold 13px Georgia';ctx.textAlign='center';ctx.fillText(active?'BLOOD ECLIPSE':'BLOOD ECLIPSE · '+Math.max(0,2-q.age).toFixed(1),0,5);}ctx.restore();}

function completeBloodSummon(skip=false){if(blood.state!=='summoning')return false;if(skip)emit({type:'voiceStop'});const a=blood.altar,e=bloodEntity(clamp(a.x+150,70,world.w-70),clamp(a.y-100,70,world.h-70));blood.entity=e;enemies.push(e);blood.state='fighting';blood.splitIn=3;blood.attackIn=2;blood.beamIn=7;blood.specialIn=15+simRng()*30;blood.flash=.8;setShake(35);player.inv=1.8;splitBlood(true);blood.age=6.2;return true;}
function updateBlood(dt){
 if(!blood.altar)blood.altar=findBloodAltar();blood.flash=Math.max(0,blood.flash-dt*1.7);blood.voiceTime=Math.max(0,blood.voiceTime-dt);blood.after=Math.max(0,blood.after-dt);
 if(blood.state==='hidden'&&(voidBusy()||boss.alive||ritual.state==='summoning'||ritual.state==='fighting')&&Math.hypot(player.x-blood.altar.x,player.y-blood.altar.y)<35)fightBusyToast();
 if(blood.state==='hidden'&&!frontierEncounter.active&&arena.state==='idle'&&!voidBusy()&&!boss.alive&&ritual.state!=='summoning'&&ritual.state!=='fighting'&&Math.hypot(player.x-blood.altar.x,player.y-blood.altar.y)<35){blood.state='summoning';blood.age=0;forEachParticipant(blood.altar,()=>{state.moveTarget=null;player.inv=8;player.hp=player.max;player.energy=100;});playBloodVoice(7);toast('THE BLOOD ALTAR HAS BEEN DESECRATED');}
 if(blood.state==='summoning'){const old=blood.age;blood.age+=dt;forEachParticipant(blood.altar,()=>{player.inv=Math.max(player.inv,.3);});if(old<3.25&&blood.age>=3.25){blood.flash=.9;setShake(40);}if(blood.age>=6.2)completeBloodSummon();return;}
 if(blood.state!=='fighting')return;
 const e=blood.entity;if(!e||e.hp<=0)return;
 const ph=e.hp/e.max<=.20?4:e.hp/e.max<=.45?3:e.hp/e.max<=.75?2:1;
 if(ph!==blood.phase){blood.phase=ph;bloodVoice(Math.min(4,ph));blood.flash=.75;setShake(32);splitBlood();blood.attackIn=.9;if(ph===4){blood.transform=3;e.r=82;blood.beam=null;blood.beamIn=3;bloodScreech();toast("AMATHIS · THE TRUE FORM UNFOLDS");}}
 blood.transform=Math.max(0,blood.transform-dt);updateBloodMechanics(dt);if(state.dead)return;blood.splitIn-=dt;if(blood.splitIn<=0){blood.splitIn=[0,12,10,8,6][ph];splitBlood();}
 blood.attackIn-=dt;if(blood.attackIn<=0){blood.attackIn=[0,2.8,2.4,2.05,1.65][ph];blood.pattern++;const p=blood.pattern%4,aim=bloodPredict(.72),ang=Math.atan2(aim.y-e.y,aim.x-e.x);if(p===0){for(let i=0;i<3+ph*2;i++){const a=i*2.39996+blood.pattern,r=i?85+45*(i%3):0;bloodMark(aim.x+Math.cos(a)*r,aim.y+Math.sin(a)*r,i?45:76,.95+i*.035,22+ph*4);}gameSfx('warning');}else if(p===1){bloodVolley(e,12+ph*5,180+ph*30,14+ph*3,ang);gameSfx('void');}else if(p===2){for(let i=-3;i<=3;i++){bloodMark(aim.x+Math.cos(ang)*i*78,aim.y+Math.sin(ang)*i*78,48,1.05,24+ph*3);bloodMark(aim.x-Math.sin(ang)*i*78,aim.y+Math.cos(ang)*i*78,48,1.05,24+ph*3);}gameSfx('warning');}else{bloodVolley(e,7+ph*2,290+ph*22,20+ph*2,ang,1.45);const mirrors=enemies.filter(e=>e.kind==='bloodMirror'&&e.hp>0);for(const m of mirrors.filter(m=>m.grace<=0).slice(0,4))bloodVolley(m,3,220,12,Math.atan2(aim.y-m.y,aim.x-m.x),.5);gameSfx('storm');}}
 tickBloodMarks(dt);
 
}
function updateBloodEntity(e,dt){e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);const mirror=e.kind==='bloodMirror',dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,ph=blood.phase;e.grace=Math.max(0,(e.grace||0)-dt);const speed=(mirror?(155+ph*23)*.9:115+ph*24)*.95*(e.slow>0?.55:1);if(mirror){const slot=e.orbitSlot||0,a=slot*2.399963+state.time*.13,lunging=e.grace<=0&&((state.time+slot*.83)%6)<1.35,reach=lunging?30:112+(slot%3)*34,tx=player.x+Math.cos(a)*reach,ty=player.y+Math.sin(a)*reach;let vx=tx-e.x,vy=ty-e.y;for(const m of enemies){if(m===e||m.kind!=='bloodMirror'||m.hp<=0)continue;const sx=e.x-m.x,sy=e.y-m.y,sd=Math.hypot(sx,sy);if(sd>0&&sd<88){const f=(88-sd)*1.3/sd;vx+=sx*f;vy+=sy*f;}}const dist=Math.hypot(vx,vy);if(dist>3){const step=Math.min(speed*dt,dist);e.x=clamp(e.x+vx/dist*step,35,world.w-35);e.y=clamp(e.y+vy/dist*step,35,world.h-35);}}else if(d>Math.max(70,e.r+12)){e.x=clamp(e.x+dx/d*speed*dt,35,world.w-35);e.y=clamp(e.y+dy/d*speed*dt,35,world.h-35);}if(e.grace<=0&&d<e.r+player.r+9)bloodHurt(mirror?13+ph*2:30+ph*4,'AMATHIS · BLOOD DRAIN');if(mirror&&e.grace<=0){e.attackIn-=dt;if(e.attackIn<=0){e.attackIn=3.6-ph*.28+e.seed*.12;if(d<600)bloodVolley(e,1,200+ph*20,10+ph,Math.atan2(bloodPredict(.38).y-e.y,bloodPredict(.38).x-e.x));}}}
function finishBlood(e){if(e.kind==='bloodMirror'){burst(e.x,e.y,'#ff395f',10);const god=blood.entity;if(blood.state==='fighting'&&god&&god.hp>0&&!god.rewarded){const loss=Math.min(god.hp,god.max*.03);god.hp=Math.max(0,god.hp-loss);god.hit=.16;addDamageNumber({x:god.x,y:god.y-god.r-20,text:'−'+Math.round(loss)+' · 3%',life:.9,max:.9,vy:-30,flash:.15});spawnBloodArc(e.x,e.y,god.x,god.y,1.3);blood.flash=Math.max(blood.flash,.28);if(god.hp<=0)defeatEnemy(god);else toast('MIRROR SHATTERED · AMATHIS LOSES 3% MAX HP');}return;}blood.state='defeated';blood.after=6;blood.deathX=e.x;blood.deathY=e.y;blood.flash=.9;blood.marks.length=0;blood.beam=null;blood.special=null;playBloodVoice(6);for(const m of enemies)if(m.kind==='bloodMirror'){m.hp=0;m.rewarded=true;}for(let i=enemyShots.length-1;i>=0;i--)if(enemyShots[i].blood)enemyShots.splice(i,1);forEachParticipant(e,()=>{bossRelic('blood');for(let i=0;i<14;i++){const a=i*2.39996;pickups.push({pid:curSlot.id,x:e.x+Math.cos(a)*55,y:e.y+Math.sin(a)*55,type:i<8?'demonCore':i<12?'frostCrystal':'coin',life:55,bob:i});}pickups.push({pid:curSlot.id,x:e.x,y:e.y-12,type:'bloodChainWeapon',life:90,bob:0});gainXp(12);});setShake(35);toast('AMATHIS SHATTERED · THE BLOOD MOON FADES');}
function drawBloodGround(){const a=blood.altar;if(a&&Math.abs(a.x-cam.x-W/2)<W/2+100&&Math.abs(a.y-cam.y-H/2)<H/2+100){ctx.save();ctx.translate(a.x,a.y);ctx.fillStyle='#150a13';ctx.strokeStyle='#643044';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,39,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle=blood.state==='hidden'?'#a43e52':'#f34d66';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<=8;i++){const p=i*Math.PI*3/4;const x=Math.cos(p)*29,y=Math.sin(p)*29;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();for(let i=0;i<8;i++){const p=i*Math.PI/4;ctx.fillStyle='#512333';ctx.fillRect(Math.cos(p)*43-4,Math.sin(p)*43-4,8,8);}ctx.fillStyle='#e06a78';ctx.beginPath();ctx.arc(0,0,4+Math.sin(state.time*2)*1.5,0,Math.PI*2);ctx.fill();if(blood.state==='hidden'){ctx.strokeStyle='#f55b6a99';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,35,0,6.283);ctx.stroke();ctx.textAlign='center';ctx.font='bold 11px Georgia';ctx.fillStyle='#ff9a9e';ctx.fillText('BLOOD ALTAR',0,-53);ctx.font='10px system-ui';ctx.fillStyle='#d8a1aa';ctx.fillText('Step onto the seal',0,59);}ctx.restore();}
 for(const m of blood.marks){if(m.x+m.r<cam.x||m.x-m.r>cam.x+W||m.y+m.r<cam.y||m.y-m.r>cam.y+H)continue;const prog=clamp(1-m.left/m.total,0,1);ctx.save();ctx.translate(m.x,m.y);const g=ctx.createRadialGradient(-m.r*.2,-m.r*.24,4,0,0,m.r);g.addColorStop(0,m.hit?'#ff9aab':'#80142f');g.addColorStop(.58,m.hit?'#cf143f':'#4b0618');g.addColorStop(1,'rgba(20,0,6,.18)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,m.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle=m.hit?'#ffd3d8':'#ff476b';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(0,0,Math.max(8,m.r*prog),0,Math.PI*2);ctx.strokeStyle=m.hit?'#ffe7eb':'#ff9fb0';ctx.lineWidth=2;ctx.stroke();for(let d=0;d<4;d++){const a=d*1.57+Math.sin(state.time*2+d+m.r)*.4,len=(m.r*.26)+(prog*8)+(d%2?6:0),drop=10+prog*16+d*3;ctx.strokeStyle=m.hit?'rgba(255,200,205,.55)':'rgba(180,12,46,.78)';ctx.lineWidth=2.2-d*.25;ctx.beginPath();ctx.moveTo(Math.cos(a)*len,Math.sin(a)*len*.65);ctx.quadraticCurveTo(Math.cos(a)*len*.85,Math.sin(a)*len*.9+drop*.45,Math.cos(a)*len*.72,Math.sin(a)*len+drop);ctx.stroke();}ctx.restore();}}
let bloodSprite=null,moonSprite=null,paleMoonSprite=null;
function getBloodSprite(){if(bloodSprite)return bloodSprite;const c=terrainCanvas(280,300),g=c.getContext('2d');g.translate(140,155);g.lineJoin='round';g.fillStyle='#130811';g.strokeStyle='#8e203d';g.lineWidth=2;for(let side of [-1,1]){g.beginPath();g.moveTo(side*20,-40);g.bezierCurveTo(side*90,-130,side*130,-110,side*124,20);g.lineTo(side*86,-13);g.lineTo(side*104,60);g.lineTo(side*50,24);g.lineTo(side*28,70);g.closePath();g.fill();g.stroke();}const gr=g.createLinearGradient(-45,-70,50,90);gr.addColorStop(0,'#c24d67');gr.addColorStop(.42,'#52152e');gr.addColorStop(1,'#140812');g.fillStyle=gr;g.beginPath();g.moveTo(-43,-60);g.lineTo(-65,0);g.lineTo(-38,58);g.lineTo(0,104);g.lineTo(38,58);g.lineTo(65,0);g.lineTo(43,-60);g.closePath();g.fill();g.stroke();g.fillStyle='#180913';g.beginPath();g.moveTo(-44,-48);g.lineTo(-62,-112);g.lineTo(-20,-78);g.lineTo(0,-121);g.lineTo(20,-78);g.lineTo(62,-112);g.lineTo(44,-48);g.lineTo(0,-17);g.closePath();g.fill();g.stroke();g.fillStyle='#ffb1b3';for(let i=-1;i<=1;i++){g.beginPath();g.ellipse(i*22,-57+Math.abs(i)*7,9,4,0,0,6.29);g.fill();}g.fillStyle='#f72c57';g.beginPath();g.moveTo(0,-20);g.lineTo(16,3);g.lineTo(0,24);g.lineTo(-16,3);g.closePath();g.fill();g.strokeStyle='#e46d81';g.lineWidth=1.5;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(i*12,23);g.lineTo(i*19,50);g.lineTo(i*7,70);g.stroke();}return bloodSprite=c;}

let trueBloodSprite=null;
function getTrueBloodSprite(){if(trueBloodSprite)return trueBloodSprite;const c=terrainCanvas(560,600),g=c.getContext('2d');g.translate(280,285);g.lineCap='round';g.lineJoin='round';
 // Fragmented wings and branching, hooked chitin surround an asymmetric heart.
 for(let i=0;i<9;i++){const a=i*2.39996,ex=Math.cos(a)*205,ey=Math.sin(a)*205;g.beginPath();g.moveTo(Math.cos(a)*37,Math.sin(a)*40);g.bezierCurveTo(ex*.95-ey*.35,ey*.65+ex*.15,ex*.65,ey*.95,ex,ey);g.bezierCurveTo(ex*.62,ey*.62,ex*.44+ey*.28,ey*.36-ex*.22,Math.cos(a)*30,Math.sin(a)*35);g.closePath();const gr=g.createLinearGradient(0,0,ex,ey);gr.addColorStop(0,'#5c152c');gr.addColorStop(.58,'#200b20');gr.addColorStop(1,'#ae4359');g.fillStyle=gr;g.fill();g.strokeStyle='#d47b885f';g.lineWidth=2;g.stroke();}
 for(let i=0;i<19;i++){const a=i*2.39996,ex=Math.cos(a)*(135+i%4*23),ey=Math.sin(a)*(170+i%3*20);g.beginPath();g.moveTo(Math.cos(a)*40,Math.sin(a)*50);g.bezierCurveTo(ex*.6+ey*.6,ey*.45-ex*.5,ex*.9-ey*.25,ey*.9+ex*.35,ex,ey);g.lineWidth=8+i%4*2;g.strokeStyle='#210b1a';g.stroke();g.lineWidth=2;g.strokeStyle='#913344';g.stroke();}
 const body=g.createRadialGradient(-24,-36,6,0,5,120);body.addColorStop(0,'#a65b59');body.addColorStop(.32,'#631d34');body.addColorStop(.72,'#2d1324');body.addColorStop(1,'#100916');g.fillStyle=body;g.strokeStyle='#af5261';g.lineWidth=2;g.beginPath();g.moveTo(-62,-95);g.bezierCurveTo(-114,-65,-112,7,-64,52);g.bezierCurveTo(-38,101,29,125,56,65);g.bezierCurveTo(101,18,102,-68,38,-92);g.bezierCurveTo(5,-122,-39,-117,-62,-95);g.closePath();g.fill();g.stroke();
 for(let i=0;i<64;i++){const a=i*2.39996,r=24+hash2(i,9)*57,x=Math.cos(a)*r,y=Math.sin(a)*r*1.2;g.strokeStyle=i%3?'#d36c7955':'#180913aa';g.lineWidth=1+hash2(i,3)*3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.sin(a)*15,y+12,x*.8,y+25);g.stroke();}
 for(let i=0;i<8;i++){const a=i*2.39996,r=44+hash2(i,8)*34,x=Math.cos(a)*r,y=Math.sin(a)*r*1.1;g.fillStyle='#120713';g.beginPath();g.ellipse(x,y,10,6,a,0,6.283);g.fill();g.fillStyle='#ff927b';g.beginPath();g.ellipse(x,y,5.5,2.4,a,0,6.283);g.fill();}
 const eye=g.createRadialGradient(0,-8,3,0,-8,45);eye.addColorStop(0,'#fff6cc');eye.addColorStop(.19,'#ffac72');eye.addColorStop(.43,'#ff304f');eye.addColorStop(1,'#5c092d00');g.fillStyle=eye;g.fillRect(-45,-53,90,90);g.fillStyle='#190511';g.beginPath();g.ellipse(0,-8,7,20,-.25,0,6.283);g.fill();return trueBloodSprite=c;}
function drawTrueBlood(e){const b=Math.sin(state.time*1.8)*9;ctx.save();ctx.translate(e.x,e.y);ctx.drawImage(shadowSprite,-125,-43,250,90);ctx.translate(0,-90-b);const q=1.05+Math.sin(state.time*.9)*.025;ctx.scale(q,q);ctx.lineCap='round';for(let i=0;i<12;i++){const a=i*2.39996,ex=Math.cos(a+Math.sin(state.time*.8+i)*.14)*(170+i%3*29),ey=Math.sin(a)*(135+i%4*23)+55;ctx.beginPath();ctx.moveTo(Math.cos(a)*38,Math.sin(a)*50);ctx.bezierCurveTo(ex*.35+Math.sin(state.time*1.4+i)*55,ey*.2,ex*.7,ey*.8+Math.cos(state.time+i)*35,ex,ey);ctx.strokeStyle='#210b1edc';ctx.lineWidth=12-i%3*2;ctx.stroke();ctx.strokeStyle='#a52f4b';ctx.lineWidth=2;ctx.stroke();}ctx.strokeStyle='#ec355c91';ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,-30,155+i*21,132+i*18,i*.5,state.time*(i%2?-.3:.4)+i,state.time*(i%2?-.3:.4)+i+4.8);ctx.stroke();}ctx.drawImage(getTrueBloodSprite(),-280,-285);ctx.fillStyle='#fff0c7';ctx.globalAlpha=.6+Math.sin(state.time*4)*.25;ctx.beginPath();ctx.arc(0,-8,5,0,6.283);ctx.fill();ctx.restore();}

function drawBloodEntity(e){if(e.kind==='amathis'&&blood.phase===4){drawTrueBlood(e);return;}const mir=e.kind==='bloodMirror',q=mir?.62:1.1,bob=Math.sin(state.time*2.4+e.seed)*7;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='#050007a0';ctx.beginPath();ctx.ellipse(0,6,65*q,24*q,0,0,6.29);ctx.fill();ctx.translate(0,-50*q-bob);ctx.scale(q,q);ctx.globalAlpha=e.hit>0?.7:mir?(e.grace>0?.28+.48*(1-e.grace/2):.76):1;ctx.strokeStyle=mir?'#b62a5d':'#ff4b67';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(0,-35,110,104,0,state.time*.8+e.seed,state.time*.8+e.seed+4.7);ctx.stroke();ctx.drawImage(getBloodSprite(),-140,-155);ctx.fillStyle='#ffd5d5';ctx.beginPath();ctx.arc(0,2,3+Math.sin(state.time*5)*1.5,0,6.29);ctx.fill();ctx.restore();if(mir){if(e.grace>0){ctx.save();ctx.strokeStyle='#ffd7e0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,36,-Math.PI/2,-Math.PI/2+6.283*e.grace/2);ctx.stroke();ctx.restore();}ctx.fillStyle='#200814';ctx.fillRect(e.x-24,e.y-110,48,4);ctx.fillStyle='#c63a62';ctx.fillRect(e.x-24,e.y-110,48*e.hp/e.max,4);}}
const moonPale=new Image(),moonRed=new Image();moonPale.src='assets/moon-pale.webp';moonRed.src='assets/moon-red.webp';
function getBloodMoon(){return moonRed;}
function drawBloodScreen(){const s=blood.state;ctx.save();if(s==='summoning'){const a=blood.age,z=clamp(a/3.65,0,1),smooth=z*z*(3-2*z),r=Math.min(W,H)*(.055+.39*smooth),cx=W/2,cy=H*.43;ctx.fillStyle='#05040d';ctx.fillRect(0,0,W,H);for(let i=0;i<125;i++){const x=hash2(i,4)*W,y=hash2(i,7)*H;ctx.globalAlpha=.3+hash2(i,3)*.6;ctx.fillStyle='#c3ccde';ctx.fillRect(x,y,1+hash2(i,12)*1.6,1+hash2(i,12)*1.6);}ctx.globalAlpha=1;const red=clamp((a-1.1)/2.2,0,1),halo=ctx.createRadialGradient(cx,cy,r*.72,cx,cy,r*1.65);halo.addColorStop(0,'#0000');halo.addColorStop(.54,`rgba(240,${Math.round(160*(1-red))},${Math.round(150*(1-red))},.25)`);halo.addColorStop(1,'#0000');ctx.fillStyle=halo;ctx.fillRect(cx-r*1.65,cy-r*1.65,r*3.3,r*3.3);if(moonPale.complete&&moonPale.naturalWidth){ctx.drawImage(moonPale,cx-r,cy-r,r*2,r*2);if(moonRed.complete&&moonRed.naturalWidth){ctx.globalAlpha=red;ctx.drawImage(moonRed,cx-r,cy-r,r*2,r*2);ctx.globalAlpha=1;}}if(a>3.45){ctx.strokeStyle='#ff485b99';ctx.lineWidth=1.5;for(let i=0;i<14;i++){let ang=i*2.39996;ctx.beginPath();ctx.moveTo(cx+Math.cos(ang)*r*.99,cy+Math.sin(ang)*r*.99);for(let k=1;k<=5;k++){const q=ang+Math.sin(i+k*4)*.07;ctx.lineTo(cx+Math.cos(q)*r*(1+k*.10),cy+Math.sin(q)*r*(1+k*.10));}ctx.stroke();}}ctx.fillStyle='#07040de8';ctx.fillRect(0,H*.81,W,H*.19);ctx.textAlign='center';ctx.font=`bold ${Math.min(43,W*.065)}px Georgia`;ctx.fillStyle='#ffd5ce';ctx.fillText(a<3.25?'THE SKY HAS OPENED':'BLOOD GOD AMATHIS',W/2,H*.87);ctx.font='bold 13px Georgia';ctx.fillStyle='#ed788b';ctx.fillText(a<3.25?'THE ALTAR CALLS TO THE MOON':'THE FRACTURED SOVEREIGN',W/2,H*.87+26);ctx.font='bold 11px system-ui';ctx.fillStyle='#d6a1ac';ctx.fillText('SPACE · SKIP CINEMATIC',W/2,Math.min(H-9,H*.87+48));}
 else{const fight=s==='fighting',after=s==='defeated'&&blood.after>0;const r=24,cx=W-52,cy=Math.min(H*.36,220);if(fight||after){const red=worldBloodAmount();ctx.fillStyle=`rgba(136,0,23,${red*(.12+blood.phase*.023)})`;ctx.fillRect(0,0,W,H);}const m=fight||after?moonRed:moonPale;if(m.complete&&m.naturalWidth){ctx.globalAlpha=fight||after?.95:.72;ctx.drawImage(m,cx-r,cy-r,r*2,r*2);ctx.globalAlpha=1;}if(fight&&blood.transform>0){ctx.textAlign='center';ctx.font=`bold ${Math.min(34,W*.05)}px Georgia`;ctx.fillStyle='#ffe0e2';ctx.fillText('THE TRUE FORM UNFOLDS',W/2,H*.28);}if(after){ctx.globalAlpha=Math.min(1,blood.after/2);ctx.textAlign='center';ctx.font='italic 18px Georgia';ctx.fillStyle='#fbc4d2';ctx.fillText('…the blood remembers…',W/2,H*.32);ctx.globalAlpha=1;}}
 if(blood.flash>0){ctx.fillStyle=`rgba(255,50,84,${blood.flash*.12})`;ctx.fillRect(0,0,W,H);}if(blood.voiceTime>0){ctx.textAlign='center';ctx.font='bold 16px Georgia';ctx.fillStyle='#ffafbd';ctx.fillText(blood.voice,W/2,H*.76);}ctx.restore();}

const bloodVoiceData=Array.from({length:8},(_,i)=>`assets/blood-voice-${i}.mp3`);
const bloodVoiceBuffers=[];let bloodVoiceLoading=false,bloodVoiceSource=null;
function loadBloodVoices(){if(!audio||bloodVoiceLoading)return;bloodVoiceLoading=true;bloodVoiceData.forEach((url,i)=>{fetch(url).then(r=>r.arrayBuffer()).then(buf=>audio.ac.decodeAudioData(buf)).then(b=>bloodVoiceBuffers[i]=b).catch(()=>{});});}
function playBloodVoice(i){emit({type:'voice',i});}
function playBloodVoiceNow(i){if(!audio||audioMuted)return;const b=bloodVoiceBuffers[i];if(!b){if(i===7){noise(2.2,.20,140);tone(48,29,1.6,.13,"sine");}else playSfx("roar");return;}const s=audio.ac.createBufferSource(),g=audio.ac.createGain();if(i!==5){if(bloodVoiceSource)try{bloodVoiceSource.stop()}catch(_){}bloodVoiceSource=s;}s.buffer=b;g.gain.value=i===7?1.05:i===6?.95:.78;s.connect(g);g.connect(audio.fx);s.onended=()=>{if(bloodVoiceSource===s)bloodVoiceSource=null;s.disconnect();g.disconnect();};s.start();}

// Original procedural soundtrack and short synthesized effects. No downloads or audio assets.
let audio=null,audioMuted=false,nextMusic=0,musicBeat=0,lastHitSound=-10,voices=0;
const audioButton=document.getElementById('soundToggle');
audioButton.addEventListener('pointerdown',e=>e.stopPropagation());audioButton.addEventListener('click',toggleGameAudio);
function initAudio(){
 try{if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ac=new AC(),master=ac.createGain(),music=ac.createGain(),fx=ac.createGain(),rainGain=ac.createGain();master.gain.value=0;music.gain.value=.38;fx.gain.value=.56;rainGain.gain.value=.025;music.connect(master);fx.connect(master);rainGain.connect(master);master.connect(ac.destination);
  const buffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=buffer.getChannelData(0);let prev=0;for(let i=0;i<data.length;i++){prev=.83*prev+.17*(Math.random()*2-1);data[i]=prev}const rain=ac.createBufferSource(),f=ac.createBiquadFilter();rain.buffer=buffer;rain.loop=true;f.type='highpass';f.frequency.value=390;rain.connect(f);f.connect(rainGain);rain.start();audio={ac,master,music,fx,rainGain,buffer};loadBloodVoices();nextMusic=ac.currentTime+.03;}if(audio.ac.state==='suspended')audio.ac.resume().catch(()=>{});}catch(e){audioButton.textContent='AUDIO UNAVAILABLE';}
}
function toggleGameAudio(){audioMuted=!audioMuted;if(audioMuted&&natureVoiceAudio)natureVoiceAudio.pause();if(!audioMuted)initAudio();audioButton.textContent=audioMuted?'♪ AUDIO OFF · M':'♪ AUDIO ON · M';if(audio)audio.master.gain.setTargetAtTime(audioMuted?0:.65,audio.ac.currentTime,.035)}
function tone(freq,end,dur,vol,type='sine',bus='fx',when=0,attack=.025){if(!audio||audioMuted||voices>=40)return;const {ac}=audio,t=ac.currentTime+when,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(Math.max(20,freq),t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+Math.min(attack,dur*.35));g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(audio[bus]);voices++;o.onended=()=>{o.disconnect();g.disconnect();voices--};o.start(t);o.stop(t+dur+.02)}
function noise(dur,vol,cutoff=500,when=0){if(!audio||audioMuted||voices>=40)return;const {ac}=audio,t=ac.currentTime+when,b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=audio.buffer;b.loop=true;f.type='lowpass';f.frequency.value=cutoff;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+dur);b.connect(f);f.connect(g);g.connect(audio.fx);voices++;b.onended=()=>{b.disconnect();f.disconnect();g.disconnect();voices--};b.start(t);b.stop(t+dur+.01)}
function gameSfx(name){emit({type:'sfx',name});}
function playSfx(k){if(!audio||audioMuted)return;switch(k){case 'icegrind':noise(.19,.045,1500);tone(86,112,.17,.035,'sawtooth');tone(173,135,.15,.022,'triangle');break;case 'iceslash':noise(.16,.14,2900);tone(820,180,.19,.095,'triangle');break;case 'hit':if(state.time-lastHitSound<.09)return;lastHitSound=state.time;tone(165,65,.12,.13,'triangle');break;case 'ember':tone(280,80,.23,.17,'sawtooth');break;case 'frost':noise(.35,.18,3400);tone(960,290,.48,.11,'triangle');break;case 'storm':noise(.65,.25,850);tone(90,32,.7,.2,'sine');break;case 'heal':case 'loot':for(let i=0;i<3;i++)tone(330*2**(i/4),330*2**(i/4),.28,.10,'sine','fx',i*.065);break;case 'dash':case 'void':noise(.25,.13,1700);tone(180,55,.3,.12,'triangle');break;case 'kill':tone(220,52,.35,.14,'triangle');break;case 'hurt':noise(.18,.22,900);tone(95,35,.23,.18,'sine');break;case 'thunder':noise(1.2,.14,170);break;case 'wave':tone(110,85,.55,.12,'triangle');tone(155,110,.7,.08,'sawtooth');break;case 'summon':noise(3.5,.24,200);tone(36,58,3.5,.26,'sine','fx',0,.65);tone(55,83,3.3,.14,'triangle','fx',0,.8);break;case 'summonRise':tone(90,310,1.6,.15,'triangle','fx',0,.3);break;case 'roar':noise(1.6,.30,450);tone(75,31,1.6,.23,'sawtooth','fx',0,.1);tone(110,40,1.35,.14,'triangle');break;case 'warning':tone(420,200,.7,.10,'triangle');break;case 'impact':noise(.55,.23,260);tone(76,28,.55,.19,'sine');break;case 'victory':for(let i=0;i<4;i++)tone([220,277,330,440][i],[220,277,330,440][i],1.7,.11,'triangle','fx',i*.16,.12);break}}
let audioRegionMix=null;function updateAudio(){if(!audio)return;const {ac}=audio,playing=state.started&&!state.talentsPaused&&!state.dead&&!state.won&&!document.hidden;const target=playing&&!audioMuted?.65:0;if(audio.target!==target){audio.target=target;audio.master.gain.setTargetAtTime(target,ac.currentTime,.12)}if(!playing||audioMuted){nextMusic=ac.currentTime+.04;return}const bloodIntense=blood.state==='summoning'||blood.state==='fighting',intense=bloodIntense||(dungeonInside(player.x,player.y)&&['trash','boss'].includes(dungeon.mode))||frontierEncounter.active||arena.state!=='idle'||voidBusy()||ritual.state==='summoning'||ritual.state==='fighting';if(nextMusic>ac.currentTime+.12)return;if(nextMusic<ac.currentTime-.25)nextMusic=ac.currentTime+.02;const weights=regionWeights(player.x,player.y);if(!audioRegionMix)audioRegionMix=weights;else audioRegionMix=audioRegionMix.map((v,i)=>v+(weights[i]-v)*.18);const total=audioRegionMix.reduce((a,b)=>a+b,0)||1,theme={beat:regions.reduce((a,r,i)=>a+r.beat*audioRegionMix[i],0)/total,roots:[0,1,2,3].map(k=>Math.exp(regions.reduce((a,r,i)=>a+Math.log(r.roots[k])*audioRegionMix[i],0)/total))},beat=bloodIntense?.29:intense?.36:theme.beat,when=Math.max(0,nextMusic-ac.currentTime),step=musicBeat++%16,roots=dungeonInside(player.x,player.y)?[65.4,73.4,82.4,55]:bloodIntense?[41.2,43.65,58.27,38.89]:intense?[55,51.91,46.25,58.27]:theme.roots,root=roots[Math.floor(step/4)];if(step%4===0){tone(root,root,beat*4.5,.22,'sine','music',when,.24);tone(root*1.498,root*1.498,beat*4,.075,'triangle','music',when,.4);tone(root*2.006,root*2.006,beat*4,.055,'sine','music',when,.35)}if(intense){tone(step%2?root*2:root*1.01,root*.5,beat*.9,.20,'triangle','music',when,.025);if(step%2===0)tone(78,32,.25,.19,'sine','music',when)}else if(step%2===1){const n=root*[2,3,2.67,4][(step>>1)%4];tone(n,n*.997,1.2,.055,'sine','music',when,.12)}nextMusic+=beat;}

let nextHudAt=0;
const dogmonkeyConfig={firstWave:12,interval:26,waveSize:3,maxAlive:6,speed:PLAYER_WALK_SPEED*2,hp:46,damage:9};
state.dogmonkeyWaveIn=dogmonkeyConfig.firstWave;
function spawnDogmonkeyWave(){
 if(ritual.state==='defeated')return;
 const live=enemies.reduce((n,e)=>n+(e.kind==='dogmonkey'&&e.hp>0?1:0),0),count=Math.min(dogmonkeyConfig.waveSize,dogmonkeyConfig.maxAlive-live);
 if(count<=0)return;
 const angle=simRng()*Math.PI*2;
 for(let i=0;i<count;i++){
  const a=angle+i*Math.PI*2/count,dist=380+simRng()*140;
  const x=clamp(player.x+Math.cos(a)*dist,26,world.w-26),y=clamp(player.y+Math.sin(a)*dist,26,world.h-26);
  const en={kind:'dogmonkey',pid:curSlot.id,x,y,homeX:x,homeY:y,hp:dogmonkeyConfig.hp,max:dogmonkeyConfig.hp,r:18,speed:dogmonkeyConfig.speed,hit:0,slow:0,phase:simRng()*6.28,arrival:2,attackIn:0,windup:0,face:Math.atan2(player.y-y,player.x-x),ai:{state:'combat',returnX:x,returnY:y,aggroRadius:Infinity,leashDistance:Infinity,combatSpeed:1,returnSpeed:1}};
  enemies.push(en);burst(x,y,'#ed557c',7);
 }
 toast('POSSESSED DOGMONKEYS · INCOMING');gameSfx('wave');
}
function updateDogmonkey(e,dt){
 e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);e.attackIn=Math.max(0,e.attackIn-dt);
 if(e.arrival>0){e.arrival=Math.max(0,e.arrival-dt);return;}
 const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy);e.face=Math.atan2(dy,dx);
 if(e.windup>0){e.windup=Math.max(0,e.windup-dt);if(e.windup===0){e.attackIn=1.25;if(d<e.r+player.r+12&&player.inv<=0){hurtPlayer(dogmonkeyConfig.damage,.55,5,'DOGMONKEY BITE');}}return;}
 if(d>e.r+player.r+2){const step=Math.min(d-(e.r+player.r+2),e.speed*(e.slow>0?.42:1)*dt);e.x=clamp(e.x+dx/(d||1)*step,e.r,world.w-e.r);e.y=clamp(e.y+dy/(d||1)*step,e.r,world.h-e.r);}
 else if(e.attackIn<=0)e.windup=.32;
}

function update(dt){
 if(NET.role==='guest'){guestUpdate(dt);return;}
 for(const s of slots)asPlayer(s,()=>{state.input={keys:{...s.live.keys},holdAttack:s.live.holdAttack,aimX:s.live.aimX,aimY:s.live.aimY};if(s.live.aimWorld)state.input.aimWorld={...s.live.aimWorld};applyActions();});
 // Players who died: run their death sequence. While EVERYONE is down the world is frozen (as in solo).
 const allDown=everyoneDown();
 if(allDown)state.time+=dt;
 for(const s of slots)if(s.sim.dead)asPlayer(s,()=>{if(state.downed){if(!allDown)updateDowned(dt);return;}if(state.deathSequence&&state.deathAge<DEATH_DURATION){state.deathAge=Math.min(DEATH_DURATION,state.deathAge+dt);if(state.deathAge>=DEATH_DURATION)respawnPlayer();}});
 if(allDown)return;
 if(slots.length===1&&state.talentsPaused)return; // menus pause the game only in solo
 state.time+=dt;
 // Cows are neutral by default. They roam peacefully until a player attack hits one.
 for(const cow of cows)asPlayer(nearestAlive(cow),()=>updateCow(cow,dt));
 if(!state.started||state.won)return;
 for(const s of alivePlayers())asPlayer(s,()=>tickPlayerTimers(dt));
 bloodFocus=nearestAlive(blood.entity||blood.altar||startingBloodAltar);
 if(!dungeon.active)asPlayer(bloodFocus,()=>updateBlood(dt));
 if(blood.state==='summoning'||everyoneDown())return;
 if(!dungeon.active&&!voidBusy()&&state.time>=state.ritualRetryAt&&ritual.state==='hunting'&&ritual.kills>=10&&blood.state!=='fighting'){const s=alivePlayers().find(s=>s.avatar.x<whiteBorder);if(s)asPlayer(s,()=>recordMonkeyKill(false));}
 if(!dungeon.active)asPlayer(nearestAlive(ritual.entity||ritual),()=>updateRitual(dt));
 if(everyoneDown())return;
 asPlayer(nearestAlive(arena),()=>updateArena(dt));
 for(const slot of alivePlayers())if(!dungeonInside(slot.avatar.x,slot.avatar.y))asPlayer(slot,()=>discoverRegion());updateFrontiers(dt);updateDungeon(dt);
 if(!dungeon.active)asPlayer(nearestAlive(voidEncounter.entity||voidEncounter),()=>updateVoidEncounter(dt));if(everyoneDown()||voidEncounter.state==='summoning')return;
 if(!dungeon.active&&!frontierEncounter.active&&!voidBusy()&&arena.state==='idle'&&blood.state!=='fighting'&&ritual.state==='hunting'){const s=pickAlive(p=>p.avatar.x<whiteBorder);if(s){state.dogmonkeyWaveIn-=dt;if(state.dogmonkeyWaveIn<=0){state.dogmonkeyWaveIn+=dogmonkeyConfig.interval;asPlayer(s,spawnDogmonkeyWave);}}}
 for(let i=enemies.length-1;i>=0;i--)if((['dogmonkey','horrorGod'].includes(enemies[i].kind)||isBlood(enemies[i])||enemies[i].arenaMob||enemies[i].kind==='voidEntity'||enemies[i].frontierMob||enemies[i].dungeonMob)&&enemies[i].hp<=0)enemies.splice(i,1);
 // Storm Chain: a five-second area storm centered on the cursor, striking once per second (as its caster).
 for(let si=stormZones.length-1;si>=0;si--){
  const storm=stormZones[si];
  asPlayer(ownerOf(storm),()=>{if(storm.style==='necromancer'||storm.style==='warrior'){storm.x=player.x;storm.y=player.y;}storm.age+=dt;storm.tickIn-=dt;storm.boltPulse-=dt;
  if(storm.boltPulse<=0){storm.boltPulse=.22+Math.random()*.22;storm.boltSeed=Math.random()*10000}
  if(storm.tickIn<=0&&storm.age<=storm.duration){storm.tickIn+=1;
   const targets=[...enemies,...cows];if(storm.style==='necromancer'){const near=targets.filter(t=>t.hp>0&&Math.hypot(t.x-player.x,t.y-player.y)<storm.radius+100).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y));if(boss.alive&&Math.hypot(boss.x-player.x,boss.y-player.y)<storm.radius+100)near.push(boss);for(let n=0;n<3&&near.length;n++){const q=state.time*2+n*2.094,x=player.x+Math.cos(q)*52,y=player.y+Math.sin(q)*40-9,t=near[n%near.length],a=Math.atan2(t.y-y,t.x-x);projectiles.push(spawnHazard({pid:curSlot.id,x,y,vx:Math.cos(a)*370,vy:Math.sin(a)*370,life:1.05,r:8,damage:storm.tickDamage*.85,skill:2,origin:'necromancer'}));burst(x,y,'#7be9a6',3);}}else{
   for(const target of targets){if(target.hp<=0||Math.hypot(target.x-storm.x,target.y-storm.y)>storm.radius)continue;
    if(cows.includes(target))damageCow(target,storm.tickDamage,2);
    else{dealSpellDamage(target,storm.tickDamage,2);if(target.hp<=0)defeatEnemy(target)}
   }
   if(boss.alive&&Math.hypot(boss.x-storm.x,boss.y-storm.y)<=storm.radius){const dealt=Math.min(storm.tickDamage,boss.hp);boss.hp-=dealt;addDamageNumber({x:boss.x,y:boss.y-45,text:String(Math.round(dealt)),life:.62,max:.62,vy:-42,flash:.12});gainSkillXp(2,2);if(boss.hp<=0){finishWarden()}}}
   burst(storm.x+(Math.random()-.5)*storm.radius,storm.y+(Math.random()-.5)*storm.radius,'#a9dfff',10);
  }});
  if(storm.age>=storm.duration)stormZones.splice(si,1);
 }
 for(const s of alivePlayers())asPlayer(s,()=>{if(!s.remote){updateLocalPlayer(dt);return;}afterMove(dt,s.prevX??player.x,s.prevY??player.y);s.prevX=player.x;s.prevY=player.y;});
 for(const s of alivePlayers())asPlayer(s,()=>updateBladeContact(dt));if(everyoneDown()||state.won)return;
 for(const p of projectiles)asPlayer(ownerOf(p),()=>updateProjectile(p,dt));
 for(let i=projectiles.length-1;i>=0;i--)if(projectiles[i].life<=0)projectiles.splice(i,1);
 for(let i=frostNovaFx.length-1;i>=0;i--){frostNovaFx[i].age+=dt;if(frostNovaFx[i].age>=frostNovaFx[i].duration)frostNovaFx.splice(i,1)}
 for(const en of enemies){
  if(en.dungeonMob){updateDungeonMob(en,dt);continue;}
  if(!alivePlayers().some(s=>!dungeonInside(s.avatar.x,s.avatar.y)))continue;
  if(en.hp>0&&(en.kind==='voidEntity'||en.arenaMob||isBlood(en)||en.kind==='horrorGod'||en.kind==='dogmonkey')&&everyoneDown())continue;
  if(en.frontierMob){if(en.hp>0){const slot=nearestAlive(en);if(!en.wild||Math.hypot(en.x-slot.avatar.x,en.y-slot.avatar.y)<1650)asPlayer(slot,()=>updateFrontierMob(en,dt));}continue;}
  if(en.kind==='voidEntity'){if(en.hp>0)asPlayer(nearestAlive(en),()=>updateVoidEntity(en,dt));continue;}
  if(en.arenaMob){if(en.hp>0)asPlayer(nearestAlive(en),()=>updateArenaMob(en,dt));continue;}
  if(isBlood(en)){if(en.hp>0)asPlayer(nearestAlive(en),()=>updateBloodEntity(en,dt));continue;}
  if(en.kind==='horrorGod'){if(en.hp>0)asPlayer(nearestAlive(en),()=>updateHorror(en,dt));continue;}
  if(en.kind==='dogmonkey'){if(en.hp>0)asPlayer(en.pid!==undefined&&!ownerOf(en).sim.dead?ownerOf(en):nearestAlive(en),()=>updateDogmonkey(en,dt));continue;}
  asPlayer(nearestAlive(en),()=>updateMob(en,dt));
 }
 if(boss.alive)asPlayer(nearestAlive(boss),()=>{boss.hit=Math.max(0,boss.hit-dt);boss.phase+=dt;let d=Math.hypot(player.x-boss.x,player.y-boss.y);let dx=(player.x-boss.x)/(d||1),dy=(player.y-boss.y)/(d||1);if(d>110)moveEntity(boss,dx*92*dt,dy*92*dt);if(d<boss.r+player.r+9&&player.inv<=0){hurtPlayer(24,.8,11,'THE WARDEN STRIKES',false);}
 if(boss.phase>1.8){boss.phase=0;enemyShots.push(spawnHazard({x:boss.x,y:boss.y,vx:dx*190,vy:dy*190,life:2,r:9}))}});
 // Enemy bullets hit whichever living player they touch first.
 tickEnemyShots(dt);
 if(everyoneDown())return;
 for(const item of pickups){const owner=item.pid!==undefined?ownerOf(item):nearestAlive(item);if(owner.sim.dead){if(item.type!=='bloodChainWeapon')item.life-=dt;item.bob=(item.bob||0)+dt*5;continue;}asPlayer(owner,()=>{if(item.type!=='bloodChainWeapon')item.life-=dt;item.bob=(item.bob||0)+dt*5;let d=Math.hypot(player.x-item.x,player.y-item.y);if(d<115){item.x+=(player.x-item.x)/(d||1)*150*dt;item.y+=(player.y-item.y)/(d||1)*150*dt}if(d<22){item.life=0;collectLoot(item)}});}
 for(let i=pickups.length-1;i>=0;i--)if(pickups[i].life<=0)pickups.splice(i,1);
 cam.x=clamp(player.x-W/2,0,Math.max(0,cameraRight()-W));cam.y=clamp(player.y-H/2,0,Math.max(0,world.h-H));
}
// ---- Hazard ticks (Phase 4): one function per hazard kind, each checks only the players this machine is
// responsible for (hittablePlayers). The host runs them inside the encounter updates; a network guest runs
// the same functions for its own player.
function tickRitualMarks(dt){for(let i=ritual.marks.length-1;i>=0;i--){const m=ritual.marks[i];m.left-=dt;if(m.left<=0){if(!m.hit){m.hit=true;gameSfx('impact');forEachHittable(()=>{if(Math.hypot(player.x-m.x,player.y-m.y)<m.r+player.r&&player.inv<=0){hurtPlayer(m.damage,.7,13,'ABYSSAL RUPTURE');}});}if(m.left<-.32)ritual.marks.splice(i,1)}}}
function tickBloodMarks(dt){for(let i=blood.marks.length-1;i>=0;i--){const m=blood.marks[i];m.left-=dt;if(m.left<=0&&!m.hit){m.hit=true;forEachHittable(()=>{if(Math.hypot(player.x-m.x,player.y-m.y)<m.r+player.r)bloodHurt(m.damage,'BLOOD RUPTURE');});}if(m.left<-.28)blood.marks.splice(i,1);}}
function beamHitCheck(b){forEachHittable(()=>{for(const l of beamSegments(b))if(segmentHitsCircle(...l,player.x,player.y,player.r+13)){bloodHurt(23+blood.phase*4,'AMATHIS · FRACTURED RAY');break;}});}
function tickEclipse(dt){if(blood.special){const q=blood.special;q.age+=dt;if(q.age>=2&&q.age<8){if(!q.hit){q.hit=true;bloodScreech();setShake(30);}forEachHittable(()=>{const d=Math.hypot(player.x-q.x,player.y-q.y),ang=Math.atan2(player.y-q.y,player.x-q.x);for(let k=0;k<3;k++){const r=eclipseRadius(q,k),a=eclipseGap(q,k);if(Math.abs(d-r)<23+player.r&&Math.cos(ang-a)<Math.cos(.55)&&Math.cos(ang-a-Math.PI)<Math.cos(.55))bloodHurt(36+blood.phase*3,'BLOOD ECLIPSE');}});}if(q.age>=8.3)blood.special=null;}}
function tickVoidHoles(dt,phase){const v=voidEncounter;
 for(let i=v.holes.length-1;i>=0;i--){const h=v.holes[i];h.age+=dt*2;const collapsing=h.age>=6.8&&!h.collapse;if(collapsing){h.collapse=true;gameSfx('impact');}
  forEachHittable(()=>{const dx=h.x-player.x,dy=h.y-player.y,d=Math.hypot(dx,dy)||.01;
  if(h.age>=1.5&&h.age<6.8){const reach=h.r*2.25;if(d<reach){const pull=(65+phase*24)*(1-d/reach);moveEntity(player,dx/d*pull*dt,dy/d*pull*dt);}if(d<h.r*.48+player.r)voidDamage(20+phase*5,'NULL · EVENT HORIZON');}
  if(collapsing&&d<h.r*1.05+player.r)voidDamage(35+phase*7,'NULL · SINGULARITY COLLAPSE');});
  if(collapsing)shakeAtLeast(12);if(h.age>7.2)v.holes.splice(i,1);
 }
}
function tickVoidRings(dt,phase){const v=voidEncounter;
 for(let i=v.rings.length-1;i>=0;i--){const q=v.rings[i];q.age+=dt*2;const r=voidRingRadius(q),gap=voidRingGap(q);forEachHittable(()=>{const d=Math.hypot(player.x-q.x,player.y-q.y),a=Math.atan2(player.y-q.y,player.x-q.x);if(q.age>1.2&&!alreadyHit(q)&&Math.abs(d-r)<23+player.r&&Math.cos(a-gap)<Math.cos(.49)&&Math.cos(a-gap-Math.PI)<Math.cos(.49)){hitOnce(q);q.hit=true;voidDamage(28+phase*6,'NULL · REALITY FRACTURE');}});if(q.age>4.7)v.rings.splice(i,1);}
}
function tickEnemyShots(dt){
 for(const p of enemyShots){const ox=p.x,oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(dungeonInside(ox,oy)!==dungeonInside(p.x,p.y)){p.life=0;continue;}for(const s of hittablePlayers()){if(p.life<=0)break;asPlayer(s,()=>{if(segmentHitsCircle(ox,oy,p.x,p.y,player.x,player.y,player.r+p.r)&&player.inv<=0){p.life=0;hurtPlayer(p.damage||14,.6,7,null,false);}});}}
 for(let i=enemyShots.length-1;i>=0;i--)if(enemyShots[i].life<=0)enemyShots.splice(i,1);
}
// After a player moved (or reported a new position): held basic attack, Amathis' velocity tracking.
function afterMove(dt,bloodPX,bloodPY){
 if(NET.role==='guest')return; // casting happens on the host
 if(state.input.holdAttack&&!state.dead&&!state.won){if(state.input.aimWorld){mouseWorld.x=state.input.aimWorld.x;mouseWorld.y=state.input.aimWorld.y;}else{const cx=clamp(player.x-W/2,0,Math.max(0,cameraRight()-W)),cy=clamp(player.y-H/2,0,Math.max(0,world.h-H));mouseWorld.x=state.input.aimX+cx;mouseWorld.y=state.input.aimY+cy;}player.face=Math.atan2(mouseWorld.y-player.y,mouseWorld.x-player.x);cast();}
 if(curSlot===(bloodFocus||localSlot)){blood.vx+=(clamp((player.x-bloodPX)/Math.max(dt,.001),-320,320)-blood.vx)*Math.min(1,dt*12);blood.vy+=(clamp((player.y-bloodPY)/Math.max(dt,.001),-320,320)-blood.vy)*Math.min(1,dt*12);} // Amathis predicts the movement of the player it focuses on
}
// ---- Multiplayer helpers for the tick ----
let bloodFocus=null; // the player Amathis is focused on this tick (its velocity feeds blood.vx/vy)
function alivePlayers(){return slots.filter(s=>!s.sim.dead);}
// Players whose hits this machine decides: everyone except network players (their own client decides).
function hittablePlayers(){return slots.filter(s=>!s.sim.dead&&!s.remote);}
function forEachHittable(fn){for(const s of hittablePlayers())asPlayer(s,fn);}
// Runs fn as every living player in turn (area hazards: each player checks whether it was hit).
function forEachAlive(fn){for(const s of alivePlayers())asPlayer(s,fn);}
// Hazards that may hit each player only once remember who they hit (kept outside the hazard object).
const hazardHits=new WeakMap();
function hitOnce(h){let set=hazardHits.get(h);if(!set)hazardHits.set(h,set=new Set());if(set.has(curSlot.id))return false;set.add(curSlot.id);return true;}
function alreadyHit(h){return !!hazardHits.get(h)?.has(curSlot.id);}
function everyoneDown(){return slots.every(s=>s.sim.dead);}
// Nearest living player to a point/entity. With one player this is always that player.
function nearestAlive(o){const matching=alivePlayers().filter(s=>!o||dungeonInside(s.avatar.x,s.avatar.y)===dungeonInside(o.x,o.y));const a=matching.length?matching:alivePlayers();if(a.length<=1||!o)return a[0]||localSlot;let best=a[0],bd=Infinity;for(const s of a){const d=Math.hypot(s.avatar.x-o.x,s.avatar.y-o.y);if(d<bd){bd=d;best=s;}}return best;}
// A random living player matching filter (no random draw when there is only one, so solo stays identical).
function pickAlive(filter=()=>true){const a=alivePlayers().filter(filter);return a.length<=1?a[0]:a[Math.floor(simRng()*a.length)];}
// Boss fights: the participants are the living players near the fight (they walk in and out freely).
const PARTICIPANT_RANGE=900;
function participants(center){const a=alivePlayers();if(!center||a.length<=1)return a;return a.filter(s=>Math.hypot(s.avatar.x-center.x,s.avatar.y-center.y)<PARTICIPANT_RANGE);}
// Co-op scaling for boss and arena health: x1 solo, x1.75 for two players, x2.5 for three...
function partyScale(center){return 1+.75*(Math.max(1,participants(center).length)-1);}
function forEachParticipant(center,fn){for(const s of participants(center))asPlayer(s,fn);}
function ownerOf(o){return (o&&o.pid!==undefined&&slotById(o.pid))||localSlot;}
function updateCow(cow,dt){
  cow.hit=Math.max(0,(cow.hit||0)-dt);
  cow.interactPulse=Math.max(0,(cow.interactPulse||0)-dt);
  if(cow.hp<=0){
   if(cow.respawn>0){cow.respawn-=dt;if(cow.respawn<=0){
    cow.hp=cow.max;cow.rewarded=false;cow.x=cow.homeX;cow.y=cow.homeY;cow.ai.state='neutral';
    cow.ai.returnX=null;cow.ai.returnY=null;cow.roamTimer=1;burst(cow.x,cow.y,'#f1dfbd',8);
   }}
   return;
  }
  const d=Math.hypot(player.x-cow.x,player.y-cow.y),ai=cow.ai;
  if(ai.state==='combat'&&(d>ai.leashDistance||Math.hypot(cow.x-ai.returnX,cow.y-ai.returnY)>ai.leashDistance*1.25))ai.state='return';
  if(ai.state==='return'){
   const rx=ai.returnX??cow.homeX,ry=ai.returnY??cow.homeY,rd=Math.hypot(rx-cow.x,ry-cow.y);
   if(rd<10){ai.state='neutral';ai.returnX=null;ai.returnY=null;cow.roamTimer=1.5;}
   else moveEntity(cow,(rx-cow.x)/(rd||1)*cow.speed*1.4*dt,(ry-cow.y)/(rd||1)*cow.speed*1.4*dt);
  }else if(ai.state==='combat'){
   if(d>cow.r+player.r+8)moveEntity(cow,(player.x-cow.x)/(d||1)*cow.speed*ai.combatSpeed*dt,(player.y-cow.y)/(d||1)*cow.speed*ai.combatSpeed*dt);
   else if(player.inv<=0){
    hurtPlayer(7,.55,5,'THE COW KICKS BACK',false);
   }
  }else{
   cow.roamTimer-=dt;
   let dx=cow.goalX-cow.x,dy=cow.goalY-cow.y,distGoal=Math.hypot(dx,dy);
   const pickCowGoal=()=>{
    for(let attempt=0;attempt<12;attempt++){
     const a=simRng()*Math.PI*2,range=30+simRng()*cow.roamRadius;
     const gx=clamp(cow.homeX+Math.cos(a)*range,cow.r+2,world.w-cow.r-2);
     const gy=clamp(cow.homeY+Math.sin(a)*range,cow.r+2,world.h-cow.r-2);
     let clear=true,steps=Math.max(2,Math.ceil(Math.hypot(gx-cow.x,gy-cow.y)/12));
     for(let n=1;n<=steps;n++){const f=n/steps;if(collides(cow.x+(gx-cow.x)*f,cow.y+(gy-cow.y)*f,cow.r)){clear=false;break}}
     if(clear){cow.goalX=gx;cow.goalY=gy;return}
    }
    cow.goalX=cow.x;cow.goalY=cow.y;
   };
   if(cow.roamTimer<=0){pickCowGoal();cow.roamTimer=2.5+simRng()*4;dx=cow.goalX-cow.x;dy=cow.goalY-cow.y;distGoal=Math.hypot(dx,dy)}
   if(distGoal>2){
    const step=Math.min(distGoal,cow.speed*dt),vx=dx/(distGoal||1)*step,vy=dy/(distGoal||1)*step;
    const bx=cow.x,by=cow.y;moveEntity(cow,vx,vy);
    const moved=Math.hypot(cow.x-bx,cow.y-by);
    if(moved>0.1){cow.walkPhase+=dt*(cow.speed/8);cow.facing=Math.atan2(cow.y-by,cow.x-bx)}
    if(moved<step*.45){cow.roamTimer=.5+simRng();cow.goalX=cow.x;cow.goalY=cow.y}
   }
  }
}
function steerMob(e,dx,dy){const x=e.x,y=e.y;moveEntity(e,dx,dy);if(Math.hypot(e.x-x,e.y-y)>=Math.hypot(dx,dy)*.35)return;const sign=e.steerSide||(e.steerSide=(Math.floor(e.homeX||e.x)%2?1:-1));for(const a of [sign*.85,-sign*.85,sign*1.55,-sign*1.55]){const nx=dx*Math.cos(a)-dy*Math.sin(a),ny=dx*Math.sin(a)+dy*Math.cos(a);if(!collides(x+nx,y+ny,e.r||12)){e.x=x+nx;e.y=y+ny;return;}}}
function updateMob(en,dt){
  if(en.hp<=0){
   if(en.respawn>0){en.respawn-=dt;if(en.respawn<=0){en.hp=en.max;en.x=en.homeX;en.y=en.homeY;en.rewarded=false;en.shotCd=en.range?(en.kind==='skeletonArcher'?1.9:1.6):0;en.ai.state='idle';en.ai.returnX=null;en.ai.returnY=null;en.patrolIndex=en.homePatrolIndex;burst(en.x,en.y,en.rare?'#ffd36d':'#9d7bbd',en.rare?18:8)}}
   return;
  }
  en.hit=Math.max(0,en.hit-dt);en.slow=Math.max(0,(en.slow||0)-dt);
  const d=Math.hypot(player.x-en.x,player.y-en.y), ai=en.ai;
  // State transitions are shared by every mob type. Behaviour-specific movement
  // is kept below, so new mob archetypes can plug into the same leash lifecycle.
  if(ai.state==='idle'&&d<ai.aggroRadius){
   ai.state='combat';ai.returnX=en.x;ai.returnY=en.y;ai.returnPatrolIndex=en.patrolIndex;
  }
  if(ai.state==='combat'&&(d>ai.leashDistance||Math.hypot(en.x-ai.returnX,en.y-ai.returnY)>ai.leashDistance*1.25)){
   ai.state='return';
  }
  if(ai.state==='return'){
   const rx=ai.returnX??en.homeX,ry=ai.returnY??en.homeY,rd=Math.hypot(rx-en.x,ry-en.y);
   if(rd<10){
    ai.state='idle';ai.returnX=null;ai.returnY=null;
    if(en.patrol)en.patrolIndex=ai.returnPatrolIndex??en.homePatrolIndex;
   }else{
    steerMob(en,(rx-en.x)/(rd||1)*en.speed*ai.returnSpeed*dt,(ry-en.y)/(rd||1)*en.speed*ai.returnSpeed*dt);
   }
  }else if(ai.state==='combat'){
   const combatSpeed=en.speed*ai.combatSpeed*(en.slow>0?.42:1);
   if(en.range){
    en.shotCd=Math.max(0,(en.shotCd||0)-dt);
    if(d<en.range*.72){steerMob(en,(en.x-player.x)/(d||1)*combatSpeed*dt,(en.y-player.y)/(d||1)*combatSpeed*dt)}
    else if(d>en.range*1.08){steerMob(en,(player.x-en.x)/(d||1)*combatSpeed*dt,(player.y-en.y)/(d||1)*combatSpeed*dt)}
    if(d<en.range+90&&en.shotCd<=0){
     const ax=(player.x-en.x)/(d||1),ay=(player.y-en.y)/(d||1),v=en.kind==='skeletonArcher'?245:210;
     enemyShots.push(spawnHazard({x:en.x,y:en.y,vx:ax*v,vy:ay*v,life:2.4,r:en.rare?7:6,damage:en.kind==='skeletonArcher'?12:en.kind==='demonArcher'?15:9}));
     en.shotCd=en.kind==='skeletonArcher'?2.15:1.75;
    }
   }else{
    steerMob(en,(player.x-en.x)/(d||1)*combatSpeed*dt,(player.y-en.y)/(d||1)*combatSpeed*dt);
   }
  }else if(en.patrol){
   const wp=en.patrol[en.patrolIndex],pd=Math.hypot(wp.x-en.x,wp.y-en.y);
   if(pd<12)en.patrolIndex=(en.patrolIndex+1)%en.patrol.length;
   else steerMob(en,(wp.x-en.x)/(pd||1)*en.speed*.72*dt,(wp.y-en.y)/(pd||1)*en.speed*.72*dt);
  }
  if(ai.state==='combat'&&d<en.r+player.r+4&&player.inv<=0&&!en.range){
   hurtPlayer(en.rare?22:en.kind==='brute'||en.kind==='boneguard'?18:12,.65,8,'YOU WERE HIT',false);
  }
}
function updateProjectile(p,dt){
  const oldX=p.x,oldY=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  // Peaceful cows still have solid projectile hitboxes: bolts stop on impact rather than passing through.
  for(const cow of cows){
   if(cow.hp>0&&segmentHitsCircle(oldX,oldY,p.x,p.y,cow.x,cow.y,24+(p.r||0))){
    damageCow(cow,p.damage,p.skill);
    p.life=0;break;
   }
  }
  if(p.life<=0)return;if(dungeonInside(oldX,oldY)!==dungeonInside(p.x,p.y)){p.life=0;return;}
  for(const en of [...enemies,boss])if((en===boss?boss.alive:en.hp>0)&&segmentHitsCircle(oldX,oldY,p.x,p.y,en.x,en.y,(en.r||24)+p.r)){
   if(en===boss){const dealt=Math.max(0,Math.min(criticalDamage(p.damage),en.hp));en.hp-=dealt;if(dealt>0){addDamageNumber({x:en.x,y:en.y-(en.r||24)-5,text:String(Math.round(dealt)),life:.62,max:.62,vy:-42,flash:.12});gainSkillXp(p.skill,2);if(player.bloodWeapon&&p.skill===0)bloodchainStrike({x:en.x,y:en.y},en,14,p.skill)}}
   else dealSpellDamage(en,p.damage,p.skill);
   if(player.bloodWeapon&&p.skill===0&&en!==boss)bloodchainStrike({x:en.x,y:en.y},en,p.damage*.68,p.skill);
   en.hit=.12;p.life=0;
   if(en.hp<=0&&en!==boss)defeatEnemy(en);
   if(en===boss&&boss.hp<=0){finishWarden()}
   break;
  }
}
// ---- Own player (Phase 2 split) -------------------------------------------------------------------------
// Runs on the player's own client in multiplayer: timers, input -> movement, dash, rock hopping, walk animation,
// held basic attack. Called from update() at exactly the points where this code used to be inline.
function tickPlayerTimers(dt){
 player.inv=Math.max(0,player.inv-dt);player.dashCd=Math.max(0,player.dashCd-dt);player.attackCd=Math.max(0,player.attackCd-dt);
 const bonusTime=Math.min(dt,player.emberRegenBuff);player.energy=Math.min(100,player.energy+13*(dt+bonusTime*.20)*(1+legendaryRegen()));player.emberRegenBuff=Math.max(0,player.emberRegenBuff-dt);player.swordSwing=Math.max(0,player.swordSwing-dt);const haste=1+Math.min(.65,statTotals().haste/100);state.skillCooldowns=state.skillCooldowns.map(v=>Math.max(0,v-dt*haste));
}
function updateLocalPlayer(dt){
 if(state.talentsPaused||state.shopOpen)return;
 let mx=(state.input.keys.d||state.input.keys.arrowright?1:0)-(state.input.keys.a||state.input.keys.arrowleft?1:0),my=(state.input.keys.s||state.input.keys.arrowdown?1:0)-(state.input.keys.w||state.input.keys.arrowup?1:0);
 let keyboardMoving=mx!==0||my!==0;
 if(keyboardMoving)state.moveTarget=null;
 if(!keyboardMoving&&state.moveTarget){
  const dx=state.moveTarget.x-player.x,dy=state.moveTarget.y-player.y,d=Math.hypot(dx,dy);
  if(d<7)state.moveTarget=null;
  else{mx=dx/d;my=dy/d}
 }
 let len=Math.hypot(mx,my);
 if(len){mx/=len;my/=len;player.face=Math.atan2(my,mx)}
 const bloodPX=player.x,bloodPY=player.y, dashing=player.dash>0;
 // Integrate the dash separately, including a partial final frame. A full dash
 // covers 129.625 world units instead of the original 103.7 on clear ground.
 const dashDt=Math.min(dt,Math.max(0,player.dash)),walkDt=dt-dashDt;
 if(dashing){
  if(len){player.dashX=mx;player.dashY=my;}
  const dx=player.dashX??Math.cos(player.face),dy=player.dashY??Math.sin(player.face);
  moveEntity(player,dx*PLAYER_DASH_SPEED*dashDt,dy*PLAYER_DASH_SPEED*dashDt);
  player.dash=Math.max(0,player.dash-dashDt);
 }
 let speed=PLAYER_WALK_SPEED*classOf().move;
 const stepping=walkDt>0&&len>0&&(onRock(player.x,player.y)||onRock(player.x+mx*speed*walkDt,player.y+my*speed*walkDt));
 if(stepping){speed*=.82;state.rockHopPhase+=walkDt*16;state.rockHop=5+4*Math.sin(state.rockHopPhase);}else{state.rockHop=Math.max(0,state.rockHop-dt*55);state.rockHopPhase=0;}
 if(len){
  const step=speed*walkDt;
  if(step>0)moveEntity(player,mx*step,my*step);
  if(state.moveTarget&&!keyboardMoving){
   // Stop the click-to-move command if an obstacle blocks progress.
   const remaining=Math.hypot(state.moveTarget.x-player.x,state.moveTarget.y-player.y);
   if(remaining<7)state.moveTarget=null;
  }
 }
 const walked=Math.hypot(player.x-bloodPX,player.y-bloodPY);player.walkCycle+=walked*.14;player.walkBlend+=(Math.min(1,walked/Math.max(.001,dt)/PLAYER_WALK_SPEED)-player.walkBlend)*Math.min(1,dt*14);
 afterMove(dt,bloodPX,bloodPY);
}
function drawStorm(storm){if(storm.style==='mage'){const t=storm.age;ctx.save();ctx.translate(storm.x,storm.y);ctx.strokeStyle='#e99c5f';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,storm.radius,0,6.283);ctx.stroke();for(let i=0;i<8;i++){const a=i*2.39996,r=storm.radius*.8*(.4+.5*Math.sin(i+4)),f=(t*.9+i*.16)%1,x=Math.cos(a)*r,y=Math.sin(a)*r;ctx.strokeStyle='#f18f42aa';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x-72*(1-f),y-180*(1-f));ctx.lineTo(x-24*(1-f),y-70*(1-f));ctx.stroke();ctx.fillStyle='#ffcb73';ctx.beginPath();ctx.arc(x-24*(1-f),y-70*(1-f),5+f*7,0,6.283);ctx.fill();if(f>.8){ctx.strokeStyle='#ffdc8caa';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,(f-.8)*90,0,6.283);ctx.stroke();}}ctx.restore();return;}if(storm.style&&storm.style!=='mage'){const c=CLASS_DEFS[storm.style]?.color||'#b7d9ff';ctx.save();ctx.translate(storm.x,storm.y);ctx.strokeStyle=c;ctx.globalAlpha=.6;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,storm.radius,0,6.283);ctx.stroke();for(let i=0;i<9;i++){const a=i*2.39996+storm.age*2;const r=storm.radius*(.55+.3*Math.sin(storm.age*3+i));ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(Math.cos(a)*r,Math.sin(a)*r,storm.style==='necromancer'?7:13,storm.style==='necromancer'?12:5,a,0,6.283);ctx.fill();}ctx.restore();return;}
 const t=storm.age,fade=Math.min(1,(storm.duration-storm.age)*2.5),r=storm.radius;
 ctx.save();ctx.translate(storm.x,storm.y);ctx.globalAlpha=fade;
 // Grounded storm footprint: a dark rain-shadow with a clear, readable boundary.
 ctx.fillStyle='rgba(12,24,43,.30)';
 ctx.beginPath();ctx.ellipse(0,12,r*.98,r*.66,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='rgba(112,190,235,.72)';ctx.lineWidth=2.5;
 ctx.setLineDash([18,9]);ctx.lineDashOffset=-t*22;
 ctx.beginPath();ctx.ellipse(0,12,r*.96,r*.64,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
 // A single broad, layered thunderhead instead of many separate orbiting puffs.
 const drift=Math.sin(t*1.7)*7;
 ctx.fillStyle='#18283d';ctx.strokeStyle='#526f8d';ctx.lineWidth=2;
 ctx.beginPath();
 ctx.moveTo(-r*.76,-r*.10);
 ctx.bezierCurveTo(-r*.82,-r*.34,-r*.55,-r*.51,-r*.34,-r*.39);
 ctx.bezierCurveTo(-r*.24,-r*.72,r*.10,-r*.72,r*.20,-r*.43);
 ctx.bezierCurveTo(r*.48,-r*.59,r*.78,-r*.38,r*.72,-r*.12);
 ctx.bezierCurveTo(r*.91,r*.02,r*.77,r*.18,r*.56,r*.16);
 ctx.lineTo(-r*.58,r*.16);
 ctx.bezierCurveTo(-r*.82,r*.16,-r*.91,r*.01,-r*.76,-r*.10);
 ctx.closePath();ctx.fill();ctx.stroke();
 // Subtle cool highlight along the underside of the cloud.
 ctx.strokeStyle='rgba(139,205,245,.58)';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(-r*.60,-r*.08);ctx.quadraticCurveTo(-r*.12,r*.05,r*.42,-r*.04);ctx.stroke();
 // Rain is clipped to the storm footprint and uses a modest fixed number of streaks.
 ctx.save();ctx.beginPath();ctx.ellipse(0,12,r*.94,r*.62,0,0,Math.PI*2);ctx.clip();
 ctx.strokeStyle='rgba(159,211,245,.72)';ctx.lineWidth=1.2;ctx.globalAlpha=fade*.58;
 const rainOffset=Math.floor(t*175);
 for(let n=0;n<34;n++){
  const x=((n*83+rainOffset)%(r*1.9))-r*.95;
  const y=((n*127+Math.floor(t*310))%(r*1.22))-r*.61;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5,y+18);ctx.stroke();
 }
 ctx.restore();
 // Lightning forks from the cloud to different points inside the marked area.
 const seed=Math.floor(storm.boltSeed),rand=n=>{const v=Math.sin(seed*12.9898+n*78.233)*43758.5453;return v-Math.floor(v)};
 if(storm.boltPulse>.035){
  ctx.globalAlpha=fade*Math.min(1,storm.boltPulse*4.5);
  ctx.strokeStyle='#e8f8ff';ctx.lineWidth=3;ctx.shadowBlur=9;ctx.shadowColor='#69caff';
  for(let b=0;b<2;b++){
   let x=(rand(b*11)-.5)*r*.9,y=-r*.35;
   ctx.beginPath();ctx.moveTo(x,y);
   for(let k=0;k<6;k++){
    x+=(rand(b*30+k+2)-.5)*31;y+=23+rand(b*30+k+9)*19;ctx.lineTo(x,y);
   }
   ctx.stroke();
   if(b===0){
    ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x-r*.08,y-r*.25);
    ctx.lineTo(x-r*.17,y-r*.12);ctx.lineTo(x-r*.11,y-r*.02);ctx.stroke();ctx.lineWidth=3;
   }
  }
  ctx.shadowBlur=0;
 }
 ctx.restore();
}

// Continuous, world-anchored terrain. Generate once, not while walking.
const terrainSeed=deriveSeed(worldSeed,'terrain')&0x7fffffff;
function terrainHash(x,y,s){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+s|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function terrainSmooth(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function terrainNoise(x,y,scale,s){
 const u=x/scale,v=y/scale,ix=Math.floor(u),iy=Math.floor(v),a=u-ix,b=v-iy,fx=a*a*(3-2*a),fy=b*b*(3-2*b);
 const n00=terrainHash(ix,iy,s),n10=terrainHash(ix+1,iy,s),n01=terrainHash(ix,iy+1,s),n11=terrainHash(ix+1,iy+1,s);
 return (n00+(n10-n00)*fx)*(1-fy)+(n01+(n11-n01)*fx)*fy;
}
function terrainCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
const terrainStep=5; // similar baked texture pixel count to previous world
function createGround(){
 const tw=Math.ceil(world.w/terrainStep),th=Math.ceil(world.h/terrainStep),a=terrainCanvas(tw,th),mask=terrainCanvas(tw,th);
 const ac=a.getContext('2d'),mc=mask.getContext('2d');
 // Feathered roads baked into the same texture; no outlined bands or dash marks.
 mc.save();mc.scale(1/terrainStep,1/terrainStep);mc.translate(1500,NORTH_EXPANSION);mc.lineCap='round';mc.lineJoin='round';mc.strokeStyle='#fff';
 const route=(n)=>{mc.beginPath();if(n===0){mc.moveTo(270,810);mc.bezierCurveTo(520,790,690,850,870,810);mc.bezierCurveTo(1050,760,1160,700,1310,570);mc.bezierCurveTo(1450,450,1570,470,1760,670);mc.bezierCurveTo(1910,840,1800,1080,1710,1220);}else if(n===1){mc.moveTo(1320,570);mc.bezierCurveTo(1540,420,1720,420,1900,520);mc.bezierCurveTo(2070,620,2180,650,2380,610);}else{mc.moveTo(1710,1220);mc.bezierCurveTo(1930,1330,2200,1370,2500,1580);}mc.stroke();};
 for(let n=0;n<3;n++)for(let k=0;k<6;k++){mc.globalAlpha=.16;mc.lineWidth=(n===0?105:78)-k*9;route(n);}mc.restore();
 const roads=mc.getImageData(0,0,tw,th).data,ia=ac.createImageData(tw,th),A=ia.data;
 for(let j=0;j<th;j++)for(let i=0;i<tw;i++){
  const x=i*terrainStep,y=j*terrainStep,idx=(j*tw+i)*4;
  const n=terrainNoise(x,y,390,terrainSeed),m=terrainNoise(x,y,135,terrainSeed+23),f=terrainNoise(x,y,39,terrainSeed+37),d=terrainNoise(x,y,10,terrainSeed+71),grain=terrainHash(i,j,terrainSeed+97)-.5;
  const warp=terrainNoise(x+180*m,y-140*n,220,terrainSeed+127),mix=.44*n+.29*m+.19*f+.08*d;
  const forest=terrainSmooth(950,2300,x+regionWarp(x,y)+180*(n-.5));
  const abyss=1-terrainSmooth(ABYSS_BORDER-480,ABYSS_BORDER+480,y+150*Math.sin(x/860)+100*(m-.5));
  // Saturated earth, mineral blue pools and violet mud blend without boundaries.
  const wet=terrainSmooth(.47,.72,.56*warp+.30*m+.14*f),mud=terrainSmooth(.30,.65,mix),ridge=(d-.5)*5+grain*7;
  let fr=13+17*mud+12*warp-9*wet,fg=21+18*mud+7*n-8*wet,fb=29+18*wet+12*warp+5*f;
  const sheen=Math.pow(wet,2)*Math.max(0,d-.48)*27;
  fr+=sheen;fg+=sheen;fb+=sheen*1.4;
  let r=(79+33*mix+13*m)*(1-forest)+fr*forest,g=(95+32*mix+10*n)*(1-forest)+fg*forest,bl=(50+27*mix+10*f)*(1-forest)+fb*forest;
  const road=terrainSmooth(.07,.62,roads[idx+3]/255)*(.56+.23*f+.14*d);
  r=r*(1-road)+(66+23*mix+9*d)*road;g=g*(1-road)+(53+18*mix+7*d)*road;bl=bl*(1-road)+(48+20*wet+9*d)*road;
  const red=terrainSmooth(.28,.72,warp),vein=Math.pow(1-Math.abs(m-.5)*2,12)*(.25+.75*f);
  const hr=24+55*red+vein*15,hg=19+12*mix+vein*13,hb=36+43*(1-red)+vein*15;
  r=r*(1-abyss)+hr*abyss;g=g*(1-abyss)+hg*abyss;bl=bl*(1-abyss)+hb*abyss;
  const xx=x+regionWarp(x,y)+230*(n-.5),taint=terrainSmooth(shadowBorder-TRANSITION,shadowBorder+TRANSITION,xx),darkVein=Math.pow(Math.max(0,1-Math.abs(warp-.5)*2),13)*(.4+.6*f);
  r=r*(1-taint)+(12+16*mix+darkVein*23)*taint;g=g*(1-taint)+(8+9*mix+darkVein*5)*taint;bl=bl*(1-taint)+(23+25*mix+darkVein*47)*taint;
  const pale=terrainSmooth(whiteBorder-TRANSITION,whiteBorder+TRANSITION,xx),ash=197+43*mix+12*f-31*darkVein;
  r=r*(1-pale)+(ash+6)*pale;g=g*(1-pale)+(ash+5)*pale;bl=bl*(1-pale)+(ash+12)*pale;
  const sp=terrainSmooth(sporeBorder-TRANSITION,sporeBorder+TRANSITION,xx),gl=terrainSmooth(glassBorder-TRANSITION,glassBorder+TRANSITION,xx),ci=terrainSmooth(southBorder-650,southBorder+650,y+150*Math.sin(x/860)+140*(n-.5))*(1-taint);
  const vein2=Math.pow(Math.max(0,1-Math.abs(warp-.5)*2),16),glassRidge=Math.pow(Math.max(0,1-Math.abs(m-.45)*2),20);
  r=r*(1-sp)+(10+25*mix+vein2*15)*sp;g=g*(1-sp)+(36+54*mix+vein2*40)*sp;bl=bl*(1-sp)+(42+43*wet+vein2*35)*sp;
  r=r*(1-gl)+(110+49*mix+glassRidge*55)*gl;g=g*(1-gl)+(70+43*mix+glassRidge*37)*gl;bl=bl*(1-gl)+(62+52*wet+glassRidge*36)*gl;
  r=r*(1-ci)+(44+66*mix+vein2*100)*ci;g=g*(1-ci)+(20+23*mix+vein2*30)*ci;bl=bl*(1-ci)+(24+19*mix)*ci;
  const shelf=terrainNoise(x,y,1100,terrainSeed+321),stream=Math.pow(Math.max(0,1-Math.abs(warp-.43)*13),4),strata=Math.sin(y/115+4*n+3*shelf)*.5+.5;
  r+=7*(shelf-.5)-stream*9+gl*strata*9;g+=12*(shelf-.5)-stream*6+sp*stream*16;bl+=14*(shelf-.5)+stream*13+gl*strata*7;
  const tint=(forest*(1-abyss)+abyss*.75)*(1-taint)*(1-pale),shift=(n-.25)*12;
  A[idx]=r+ridge+.24*tint*(7+shift);A[idx+1]=g+ridge+.24*tint*(5-6*warp);A[idx+2]=bl+ridge+.24*tint*(12+5*m);A[idx+3]=255;
 }
 ac.putImageData(ia,0,0);return [a];
}
const groundTextures=createGround();
function drawContinuousGround(){
 const x=Math.max(0,cam.x-24),y=Math.max(0,cam.y-24),w=Math.min(OVERWORLD_WIDTH,cam.x+W+24)-x,h=Math.min(world.h,cam.y+H+24)-y;
 if(w<=0||h<=0)return;
 const corruption=worldBloodAmount();
 if(corruption<1)ctx.drawImage(groundTextures[0],x/terrainStep,y/terrainStep,w/terrainStep,h/terrainStep,x,y,w,h);
 if(corruption>0){ctx.save();ctx.globalAlpha=corruption;ctx.drawImage(bloodWorldTexture,x/terrainStep,y/terrainStep,w/terrainStep,h/terrainStep,x,y,w,h);ctx.restore();}
 if(corruption<1){ctx.fillStyle=`rgba(78,85,148,${(1-corruption)*(.025+.035*(.5+.5*Math.sin(state.time*.19)))})`;ctx.fillRect(x,y,w,h);}
 if(corruption>0){ctx.fillStyle=`rgba(150,0,27,${corruption*(.025+.015*blood.phase+.025*(.5+.5*Math.sin(state.time*2)))})`;ctx.fillRect(x,y,w,h);}
}
// Strange trees: cached hand-shaped procedural silhouettes, roots, bark, hanging tendrils.
const treePalettes=[['#202e38','#364b59','#648698'],['#2d203b','#573450','#a16c9b'],['#34232c','#633541','#b66b70'],['#172e2e','#27594e','#5d9b88'],['#202940','#3d4d79','#768ac4'],['#393026','#675139','#ae9360']];
function makeTreeSprite(shape,palette){
 const c=terrainCanvas(180,248),g=c.getContext('2d'),cols=treePalettes[palette];g.translate(90,222);
 let seed=shape*19319+82411;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
 const height=134+rng()*55,lean=(rng()-.5)*48,spread=28+rng()*21,form=shape%4;
 g.lineJoin='round';g.lineCap='round';
 const branch=(x,y,x2,y2,w)=>{const bx=(x+x2)/2+(rng()-.5)*17,by=(y+y2)/2;g.lineWidth=w;g.strokeStyle='#10141c';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(bx,by,x2,y2);g.stroke();g.lineWidth=Math.max(1,w*.23);g.strokeStyle=cols[1];g.beginPath();g.moveTo(x-w*.17,y);g.quadraticCurveTo(bx-w*.16,by,x2,y2);g.stroke();};
 // exposed roots and tall sinuous trunks
 for(let k=0;k<6;k++){const a=k*1.05+rng()*.45;branch(0,0,Math.cos(a)*(13+rng()*14),Math.sin(a)*(6+rng()*8),3+rng()*3);}
 const bark=g.createLinearGradient(-13,0,14,0);bark.addColorStop(0,'#0b1119');bark.addColorStop(.43,cols[1]);bark.addColorStop(.60,'#26303a');bark.addColorStop(1,'#0b1016');
 g.fillStyle=bark;g.beginPath();g.moveTo(-13,6);g.bezierCurveTo(-6,-height*.23,lean*.27-14,-height*.56,lean-3,-height);g.bezierCurveTo(lean+7,-height*.55,lean*.27+8,-height*.22,12,6);g.closePath();g.fill();
 const tips=[];
 for(let k=0;k<7;k++){const z=.28+k*.093,side=(k%2?1:-1),bx=lean*z,by=-height*z,ex=bx+side*(spread*(.72+rng()*.35))*(1-z*.24),ey=by-18-rng()*24;
  branch(bx,by,ex,ey,6-z*3);const tx=ex+side*(5+rng()*13),ty=ey-15-rng()*15;branch(ex,ey,tx,ty,2.6);branch(ex,ey,ex-side*12,ey-19,1.5);tips.push([tx,ty,17+rng()*12]);
 }
 tips.push([lean,-height,24+rng()*8]);
 // Jagged, asymmetric canopy clumps, not circular lollipop trees.
 for(let k=0;k<tips.length;k++){const [x,y,r]=tips[k];if(form===1&&k%3!==0)continue;const rr=r*(form===2?.77:1);
  const outline=[];for(let j=0;j<23;j++){const angle=j*Math.PI*2/23,rad=rr*(.58+rng()*.53);outline.push([x+Math.cos(angle)*rad,y+Math.sin(angle)*rad*(form===3?1.05:.66)]);}
  const grad=g.createLinearGradient(x,y-rr,x,y+rr);grad.addColorStop(0,cols[1]);grad.addColorStop(.4,cols[0]);grad.addColorStop(1,'#0c121b');g.fillStyle=grad;g.beginPath();outline.forEach(([xx,yy],j)=>j?g.lineTo(xx,yy):g.moveTo(xx,yy));g.closePath();g.fill();
  for(let q=0;q<24;q++){const a=rng()*6.283,l=rng()*rr*.72,xx=x+Math.cos(a)*l,yy=y+Math.sin(a)*l*.55;g.strokeStyle=q%4===0?cols[2]:cols[1];g.globalAlpha=q%4===0?.40:.50;g.lineWidth=1+rng();g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+(rng()-.5)*9,yy-3-rng()*5);g.stroke();}g.globalAlpha=1;
  // Hanging moss and spectral threads.
  for(let j=0;j<4;j++){const xx=x+(rng()-.5)*rr*1.4,yy=y+rr*.28,drop=8+rng()*23;g.strokeStyle=j%2?cols[0]:cols[1];g.lineWidth=.8+rng();g.beginPath();g.moveTo(xx,yy);g.quadraticCurveTo(xx+5,yy+drop*.6,xx-3,yy+drop);g.stroke();}
 }
 // luminous bark fissures and sparse eerie nodes
 for(let k=0;k<5;k++){const y=-height*(.12+rng()*.65),x=lean*(-y/height)*.72+(rng()-.5)*5;g.strokeStyle=cols[2];g.globalAlpha=.6;g.lineWidth=1.3;g.beginPath();g.moveTo(x,y+6);g.lineTo(x-2,y);g.lineTo(x+1,y-5);g.stroke();}g.globalAlpha=1;
 return c;
}
const treeSprites=Array.from({length:12},(_,i)=>treePalettes.map((_,j)=>makeTreeSprite(i,j)));
treePalettes.push(['#280912','#75112b','#e64b62']);
const bloodTreeSprites=Array.from({length:12},(_,i)=>makeTreeSprite(i,6));
for(const t of trees){const n=terrainHash(Math.floor(t.x),Math.floor(t.y),terrainSeed);t.style=Math.floor(n*12);t.scale=.60+t.r/38;t.lean=(terrainHash(Math.floor(t.y),Math.floor(t.x),terrainSeed+17)-.5)*.12;t.huePhase=n*47;t.hueSpeed=.12+terrainHash(Math.floor(t.x),Math.floor(t.y),terrainSeed+22)*.13;t.colorOrder=Array.from({length:6},(_,i)=>i).sort((a,b)=>terrainHash(a,Math.floor(t.x),terrainSeed)-terrainHash(b,Math.floor(t.x),terrainSeed));}
trees.sort((a,b)=>a.y-b.y);
const shadowSprite=terrainCanvas(128,128);{const g=shadowSprite.getContext('2d'),grad=g.createRadialGradient(64,64,3,64,64,64);grad.addColorStop(0,'rgba(2,5,9,.74)');grad.addColorStop(.38,'rgba(2,5,9,.4)');grad.addColorStop(1,'rgba(2,5,9,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);}
function bakeGroundDetails(){
 const ctx=groundTextures[0].getContext('2d');ctx.save();ctx.scale(1/terrainStep,1/terrainStep);
 ctx.save();ctx.translate(0,NORTH_EXPANSION);const smoothBlend=terrainSmooth;
 // Soft, sparse grasses; much of the ground has been drowned out by the storm.
 for(let i=0;i<360;i++){
  const gx=(i*197)%1450+18,gy=(i*313)%3560+20;
  const fade=1-smoothBlend(960,1820,gx);
  ctx.globalAlpha=.10+.36*fade;
  ctx.strokeStyle=i%3===0?'#81886a':'#72795f';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(gx,gy+5);ctx.lineTo(gx-3,gy-3);ctx.moveTo(gx,gy+5);ctx.lineTo(gx+4,gy-4);ctx.stroke();
 }
 ctx.globalAlpha=1;


 // Meadow grasses, dead reeds and low scrub, fading out toward the drowned forest seam.
 for(const plant of plainsPlants){
  const fade=1-smoothBlend(1030,1460,plant.x);if(fade<=.02)continue;
  ctx.save();ctx.translate(plant.x,plant.y);ctx.globalAlpha=fade*.82;
  if(plant.type<=1){
   ctx.strokeStyle=plant.type===0?'#9a9876':'#7d8365';ctx.lineWidth=2;
   for(let k=-1;k<=1;k++){ctx.beginPath();ctx.moveTo(k*3,5);ctx.quadraticCurveTo(k*5,-3,k*4-2,-9);ctx.stroke()}
  }else if(plant.type<=3){
   ctx.fillStyle=plant.type===2?'#44583d':'#4e5f42';ctx.beginPath();ctx.ellipse(0,1,7*plant.scale,4*plant.scale,plant.phase,0,Math.PI*2);ctx.fill();
   ctx.fillStyle=plant.type===2?'#d1c08e':'#b99d90';ctx.beginPath();ctx.arc(0,-3,2.1*plant.scale,0,Math.PI*2);ctx.fill();
  }else{
   ctx.fillStyle='#44563c';ctx.beginPath();ctx.arc(-3,1,6*plant.scale,0,Math.PI*2);ctx.arc(3,-1,6*plant.scale,0,Math.PI*2);ctx.arc(0,-5,6*plant.scale,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }

 ctx.restore();
 for(const t of trees){const q=t.scale;ctx.drawImage(shadowSprite,t.x-35*q,t.y-20*q,110*q,67*q);}
 // rocks slick with rain.
 for(const o of obstacles){
  ctx.fillStyle='#1c262d';ctx.beginPath();ctx.ellipse(o.x,o.y+4,o.r*1.06,o.r*.76,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#394853';ctx.beginPath();ctx.arc(o.x-3,o.y-2,o.r*.66,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.22;ctx.fillStyle='#83929b';ctx.beginPath();ctx.arc(o.x-o.r*.18,o.y-o.r*.24,o.r*.26,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 }

 ctx.restore();
}
bakeGroundDetails();
// Alternate blood-corrupted world texture, baked once from the exact same terrain.
// No per-frame pixel reads, filters, or random texture regeneration.
function createBloodWorld(){
 const src=groundTextures[0],w=src.width,h=src.height,c=terrainCanvas(w,h),g=c.getContext('2d');
 g.drawImage(src,0,0);const im=g.getImageData(0,0,w,h),d=im.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4,wx=x*terrainStep,wy=y*terrainStep;
  const lum=d[k]*.28+d[k+1]*.52+d[k+2]*.20;
  const n=terrainNoise(wx,wy,180,terrainSeed+921),m=terrainNoise(wx,wy,47,terrainSeed+923);
  const pool=terrainSmooth(.44,.73,n*.68+m*.32),edge=Math.pow(Math.max(0,1-Math.abs(n-.47)*15),3)*(.2+.8*m);
  const grit=terrainHash(x,y,terrainSeed+925)-.5,shine=Math.pow(pool,3)*Math.max(0,m-.5)*40;
  d[k]=clamp(24+lum*1.08+pool*36+edge*52+grit*9+shine,0,255);
  d[k+1]=clamp(3+lum*.13+pool*4+edge*5+grit*3+shine*.36,0,255);
  d[k+2]=clamp(9+lum*.22+pool*11+edge*12+grit*4+shine*.42,0,255);
 }
 g.putImageData(im,0,0);return c;
}
const bloodWorldTexture=createBloodWorld();
function worldBloodAmount(){return blood.state==='fighting'?1:blood.state==='defeated'?clamp(blood.after/6,0,1):0;}
// A precomposited color-cycle atlas: one sprite draw per visible tree, not two.
// Each shape has its own palette sequence, while each tree keeps independent phase and speed.
const treeCycleSteps=8;
const treeCycles=treeSprites.map((sprites,style)=>{
 const order=Array.from({length:6},(_,i)=>i).sort((a,b)=>terrainHash(a,style,terrainSeed+317)-terrainHash(b,style,terrainSeed+317));
 const frames=[];
 for(let i=0;i<6;i++)for(let f=0;f<treeCycleSteps;f++){
  if(f===0){frames.push(sprites[order[i]]);continue;}
  const c=terrainCanvas(120,166),g=c.getContext('2d');g.drawImage(sprites[order[i]],0,0,120,166);g.globalAlpha=terrainSmooth(0,1,f/treeCycleSteps);g.drawImage(sprites[order[(i+1)%6]],0,0,120,166);frames.push(c);
 }
 return frames;
});
function drawWeirdTree(t){
 const q=t.scale*1.22,phase=t.huePhase+state.time*t.hueSpeed,frames=treeCycles[t.style],idx=Math.floor(phase*treeCycleSteps)%frames.length;
 const corruption=worldBloodAmount(),x=t.x+Math.sin(state.time*.75+t.huePhase)*1.4-90*q,y=t.y-222*q;
 if(corruption<1)ctx.drawImage(frames[idx],x,y,180*q,248*q);
 if(corruption>0){ctx.save();ctx.globalAlpha=corruption;ctx.drawImage(bloodTreeSprites[t.style],x,y,180*q,248*q);ctx.restore();}
}

// Floating necropolis: detailed sprites with independent hovering motion.
function makeMonument(kind,variant){
 const c=terrainCanvas(320,320),g=c.getContext('2d');g.translate(160,156);g.lineJoin='round';
 const poly=(pts,color,stroke)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke();}};
 const glow=g.createRadialGradient(0,0,15,0,0,150);glow.addColorStop(0,variant?'#c725573b':'#5a7cff30');glow.addColorStop(1,'#0000');g.fillStyle=glow;g.fillRect(-160,-155,320,310);
 if(kind==='skull'){
  const bone=g.createLinearGradient(-90,-100,85,95);bone.addColorStop(0,'#c7c7c1');bone.addColorStop(.38,'#858792');bone.addColorStop(.72,'#494353');bone.addColorStop(1,'#252533');
  g.beginPath();g.moveTo(-80,12);g.bezierCurveTo(-124,-65,-80,-116,0,-118);g.bezierCurveTo(80,-116,124,-65,80,12);g.lineTo(64,41);g.lineTo(45,44);g.lineTo(40,85);g.quadraticCurveTo(0,108,-40,85);g.lineTo(-45,44);g.lineTo(-64,41);g.closePath();g.fillStyle=bone;g.fill();g.strokeStyle='#32313e';g.lineWidth=3;g.stroke();
  poly([[-78,-23],[-62,-50],[-25,-49],[-13,-22],[-27,7],[-59,10]],'#151522');poly([[78,-23],[62,-50],[25,-49],[13,-22],[27,7],[59,10]],'#151522');
  for(const x of [-45,45]){const eye=g.createRadialGradient(x,-22,1,x,-22,30);eye.addColorStop(0,variant?'#fff1dc':'#d8f9ff');eye.addColorStop(.15,variant?'#ff455e':'#6dc7ff');eye.addColorStop(.6,variant?'#d51d4355':'#3d70d955');eye.addColorStop(1,'#0000');g.fillStyle=eye;g.fillRect(x-30,-52,60,60);}
  poly([[0,-4],[-12,24],[-5,30],[0,25],[5,30],[12,24]],'#151522');
  g.fillStyle='#151522';g.fillRect(-36,47,72,25);for(let j=0;j<8;j++){const x=-34+j*8.6;g.fillStyle=j%2?'#8e8e95':'#b3b1ac';g.fillRect(x,43,6.5,13);g.fillRect(x,65,6.5,10);}
  g.strokeStyle='#373442';g.lineWidth=2;g.beginPath();g.moveTo(-21,-115);g.lineTo(-12,-91);g.lineTo(-26,-71);g.lineTo(-18,-60);g.moveTo(72,-78);g.lineTo(52,-65);g.lineTo(57,-53);g.stroke();
  for(let i=0;i<9;i++){const a=i*2.399;const x=Math.cos(a)*(104+i%2*13),y=Math.sin(a)*98+12;poly([[x,y-5],[x+6,y],[x,y+8],[x-5,y]],i%2?'#595667':'#353345');}
 }else{
  // Inverted stone island, stepped obsidian temple and red/blue lit doorway.
  poly([[-125,59],[0,21],[125,59],[80,100],[8,147],[-65,109]],'#272433','#615063');poly([[-125,59],[0,87],[8,147],[-65,109]],'#403344');poly([[0,87],[125,59],[80,100],[8,147]],'#1b1c2b');
  for(let i=0;i<5;i++){const w=112-i*19,y=48-i*24,h=18;poly([[-w,y],[0,y-32],[w,y],[0,y+32]],i%2?'#636477':'#575362','#77718a');poly([[-w,y],[0,y+32],[0,y+32+h],[-w,y+h]],'#393748');poly([[0,y+32],[w,y],[w,y+h],[0,y+32+h]],'#242638');g.strokeStyle='#88738a';g.lineWidth=1;g.beginPath();g.moveTo(-w,y+2);g.lineTo(0,y+34);g.stroke();}
  poly([[-23,-54],[0,-67],[23,-54],[23,-20],[0,-7],[-23,-20]],'#777181','#a69bad');poly([[0,-47],[15,-54],[15,-24],[0,-14]],'#16151e');g.strokeStyle=variant?'#ff4765':'#7ed5ff';g.lineWidth=3;g.beginPath();g.moveTo(0,-16);g.lineTo(0,-43);g.lineTo(15,-50);g.stroke();
  for(let i=0;i<4;i++){const x=-(78-i*13),y=59-i*24;g.fillStyle=variant?'#dc4a66':'#7bcce6';g.fillRect(x,y,4,3);}
 }
 return c;
}
const monumentSprites={skull:[makeMonument('skull',0),makeMonument('skull',1)],ziggurat:[makeMonument('ziggurat',0),makeMonument('ziggurat',1)]};
const bloodMonumentSprites={};for(const kind of Object.keys(monumentSprites)){bloodMonumentSprites[kind]=monumentSprites[kind].map(src=>{const c=terrainCanvas(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);const im=g.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4){const l=.3*d[i]+.55*d[i+1]+.15*d[i+2];d[i]=Math.min(255,29+l*1.28);d[i+1]=l*.22;d[i+2]=12+l*.34;}g.putImageData(im,0,0);return c;});}
for(let i=0;i<structures.length;i++){const b=structures[i];b.skyKind=b.type==='hall'||b.type==='keep'||i%3===1?'ziggurat':'skull';b.skyPhase=i*2.399;b.skyVariant=i%2;}
function drawFloatingMonument(b){
 const x=b.x+b.w/2,y=b.y+b.h/2,q=(b.type==='keep'?1.15:Math.max(.66,b.w/185)),lift=108+Math.sin(b.skyPhase)*22+Math.sin(state.time*.8+b.skyPhase)*9;
 ctx.drawImage(shadowSprite,x-100*q,y-31*q,200*q,76*q);
 const red=worldBloodAmount();if(red<1)ctx.drawImage(monumentSprites[b.skyKind][b.skyVariant],x-160*q,y-lift-156*q,320*q,320*q);if(red>0){ctx.save();ctx.globalAlpha=red;ctx.drawImage(bloodMonumentSprites[b.skyKind][b.skyVariant],x-160*q,y-lift-156*q,320*q,320*q);ctx.restore();}
}
let vignetteCache=null;
function draw(){
 if(dungeonInside(player.x,player.y)){drawDungeonScene();return;}
 if(W>world.w||H>world.h||shake>0){ctx.fillStyle='#07111d';ctx.fillRect(0,0,W,H);}ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake=Math.max(0,shake-.6)}
 ctx.translate(-cam.x,-cam.y);
 drawContinuousGround();
 if(Math.abs(dungeonEntrance.x-cam.x-W/2)<W/2+120&&Math.abs(dungeonEntrance.y-cam.y-H/2)<H/2+120)drawPortal(dungeonEntrance.x,dungeonEntrance.y);
 drawShadowLand();
 drawPaleLand();drawFrontierLand();
 drawRitualGround();
 drawBloodGround();
 // NEW NORTHERN BIOME: the Crimson-Frost Abyss, a scorched red-and-blue demon realm.
 const hellTop=Math.max(0,cam.y-40),hellBottom=Math.min(ABYSS_BORDER,cam.y+H+40);
 if(hellBottom>hellTop){
  for(let i=0;i<26;i++){
   const x=160+(i*487)%6100,y=80+(i*173)%1040;
   if(x<cam.x-100||x>cam.x+W+100||y<hellTop-80||y>hellBottom+80)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate((i%5)*.37);
   ctx.strokeStyle=worldBloodAmount()>.5?'#f52c49':i%2?'#ff3e59':'#48b9ff';ctx.globalAlpha=.45;ctx.lineWidth=5+(i%3)*2;ctx.shadowBlur=18;ctx.shadowColor=ctx.strokeStyle;
   ctx.beginPath();ctx.moveTo(-54,0);ctx.lineTo(-18,-12);ctx.lineTo(8,10);ctx.lineTo(48,-6);ctx.stroke();ctx.restore();
  }
  for(let i=0;i<42;i++){
   const x=95+(i*311)%6200,y=55+(i*251)%1090;
   if(x<cam.x-70||x>cam.x+W+70||y<hellTop-70||y>hellBottom+70)continue;
   const r=12+(i*7)%18;ctx.save();ctx.translate(x,y);
   ctx.fillStyle=worldBloodAmount()>.5?'#6f1428':i%3===0?'#3b9fc5':'#261d35';ctx.strokeStyle=worldBloodAmount()>.5?'#ef4964':i%3===0?'#83e3ff':'#a83b50';ctx.lineWidth=2;ctx.shadowBlur=12;ctx.shadowColor=ctx.strokeStyle;
   ctx.beginPath();ctx.moveTo(-r*.7,r*.65);ctx.lineTo(-r*.28,-r*.7);ctx.lineTo(0,-r*1.35);ctx.lineTo(r*.38,-r*.55);ctx.lineTo(r*.8,r*.65);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  ctx.save();ctx.textAlign='center';ctx.font='bold 25px Georgia';ctx.fillStyle='#ff8292';ctx.shadowBlur=18;ctx.shadowColor='#ff244c';ctx.fillText('THE CRIMSON-FROST ABYSS',3150,72);ctx.font='bold 12px Georgia';ctx.fillStyle='#8fdfff';ctx.fillText('WHERE EMBERS FREEZE AND DEMONS STIR',3150,96);ctx.restore();
 }
 ctx.save();ctx.translate(0,NORTH_EXPANSION);
 let viewL=Math.max(0,Math.floor(cam.x/64)*64-64),viewT=Math.max(0,Math.floor((cam.y-NORTH_EXPANSION)/64)*64-64);
 let viewR=Math.min(world.w,cam.x+W+64),viewB=Math.min(ORIGINAL_WORLD_H,cam.y+H-NORTH_EXPANSION+64);
 let inView=(x,y,pad=80)=>x+pad>=viewL&&x-pad<=viewR&&y+pad>=viewT&&y-pad<=viewB;
 // Seamless terrain is drawn once above, including naturally blended wet soil.
 const smoothBlend=terrainSmooth;
 ctx.fillStyle='#b9c0c8';ctx.font='bold 19px Georgia';ctx.textAlign='center';if(inView(720,95,140))ctx.fillText('STORM-WORN PLAINS',720,95);

 ctx.save();ctx.font='bold 18px Georgia';ctx.textAlign='center';ctx.fillStyle='#f0c77f';if(inView(2450,120,150))ctx.fillText('EMBERFALL',2450,120);if(inView(2940,1360,150))ctx.fillText('THE ASHEN KEEP',2940,1360);ctx.fillStyle='#b7cad8';if(inView(2110,3140,150))ctx.fillText('THE DROWNED HOLLOW',2110,3140);ctx.restore();

 ctx.restore();
 viewL=Math.max(0,Math.floor(cam.x/64)*64-64);viewT=Math.max(0,Math.floor(cam.y/64)*64-64);
 viewR=Math.min(world.w,cam.x+W+64);viewB=Math.min(world.h,cam.y+H+64);
 inView=(x,y,pad=80)=>x+pad>=viewL&&x-pad<=viewR&&y+pad>=viewT&&y-pad<=viewB;
 // Shifted city structures, forest and rocks are rendered in their new world positions.
 // Emberfall city and the Ashen Keep landmark silhouettes
 for(const b of structures){
  if(!inView(b.x+b.w/2,b.y+b.h/2,Math.max(b.w,b.h)+240))continue;
  if(b.type==='wall'||b.type==='gate'){
   ctx.fillStyle='#514d50';ctx.fillRect(b.x,b.y,b.w,b.h);
   ctx.fillStyle='#91817a';ctx.fillRect(b.x,b.y,b.w,5);
   if(b.type==='gate'){ctx.fillStyle='#211e2b';ctx.fillRect(b.x+105,b.y-5,b.w-210,b.h+10);ctx.strokeStyle='#c19a67';ctx.lineWidth=4;ctx.strokeRect(b.x+105,b.y-5,b.w-210,b.h+10);ctx.fillStyle='#d9b77d';ctx.fillRect(b.x+105,b.y-5,8,b.h+10);ctx.fillRect(b.x+b.w-113,b.y-5,8,b.h+10)}
   else {ctx.fillStyle='#b9a18b';for(let k=8;k<b.w-4;k+=24)ctx.fillRect(b.x+k,b.y-7,12,8)}
  }else{drawFloatingMonument(b);
  }
 }
 // Shadows precede the tall trees, whose original trunk collision radii stay intact.
 const visibleTrees=trees.filter(t=>t.x+100*t.scale>=cam.x-10&&t.x-100*t.scale<=cam.x+W+10&&t.y+30*t.scale>=cam.y-10&&t.y-235*t.scale<=cam.y+H+10);
 for(const t of visibleTrees)drawWeirdTree(t);
 drawExpansionObjects(inView);
 // Keep residents
 for(const n of npcs){
  if(!inView(n.x,n.y,55))continue;
  ctx.fillStyle='#172c3b';ctx.beginPath();ctx.arc(n.x,n.y,11,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d9b88a';ctx.beginPath();ctx.arc(n.x,n.y-7,6,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#f0d69b';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(n.name,n.x,n.y-22);
 }
 // shard pedestals
 shards.forEach((s,i)=>{if(!inView(s.x,s.y,55))return;ctx.save();ctx.translate(s.x,s.y);ctx.fillStyle='#5e5544';ctx.beginPath();ctx.ellipse(0,9,24,12,0,0,Math.PI*2);ctx.fill();if(!s.got){ctx.shadowBlur=22;ctx.shadowColor='#69f4ed';ctx.fillStyle='#8cfff0';ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(13,-3);ctx.lineTo(0,17);ctx.lineTo(-13,-3);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#d5fff8';ctx.lineWidth=2;ctx.stroke()}else{ctx.fillStyle='#2d756b';ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill()}ctx.restore()});
 // shrine
 if(inView(shrine.x,shrine.y,85)){ctx.save();ctx.translate(shrine.x,shrine.y);ctx.fillStyle='#555447';ctx.beginPath();ctx.ellipse(0,14,55,26,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#c2a66b';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,37,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=shrine.active?28:12;ctx.shadowColor='#74e9df';ctx.strokeStyle=count()===3?'#7dfff0':'#718f85';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,25,-Math.PI/2,Math.PI*1.5);ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#e7d59b';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('BEACON',0,57);ctx.restore();}
 // peaceful cattle grazing across the Sunlit Plains
 for(const cow of cows)if(cow.hp>0&&inView(cow.x,cow.y,45))drawCow(cow);
 // enemies
 for(const en of enemies)if(en.hp>0&&inView(en.x,en.y,(en.r||24)+(isBlood(en)||en.kind==='voidEntity'?380:en.kind==='horrorGod'?170:35))){drawCreature(en,false)}
 if(boss.alive&&inView(boss.x,boss.y,(boss.r||40)+40))drawCreature(boss,true);
 for(const storm of stormZones)if(inView(storm.x,storm.y,storm.radius+30))drawStorm(storm);
 for(const p of projectiles){if(inView(p.x,p.y,40))drawClassShot(p);}
 for(const p of enemyShots){if(!inView(p.x,p.y,24))continue;if(p.arenaShot){ctx.fillStyle='#a176ed';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();ctx.strokeStyle='#d6baff';ctx.lineWidth=1.5;ctx.stroke();}else if(p.blood){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));ctx.shadowBlur=14;ctx.shadowColor='#ff3559';ctx.fillStyle='#ff6a81';ctx.beginPath();ctx.moveTo(p.r+3,0);ctx.quadraticCurveTo(-1,-p.r*1.08,-p.r*.84,0);ctx.quadraticCurveTo(-1,p.r*1.08,p.r+3,0);ctx.fill();ctx.strokeStyle='rgba(151,0,27,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-p.r*.5,0);ctx.lineTo(-p.r*1.9,0);ctx.stroke();ctx.restore();}else{ctx.shadowBlur=15;ctx.shadowColor=p.damage>10?'#d8f6ff':'#ff527c';ctx.fillStyle=p.damage>10?'#e7fbff':'#ff8198';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}}
 for(const arc of bloodArcFx){if(Math.max(arc.x1,arc.x2)<cam.x-40||Math.min(arc.x1,arc.x2)>cam.x+W+40||Math.max(arc.y1,arc.y2)<cam.y-40||Math.min(arc.y1,arc.y2)>cam.y+H+40)continue;const alpha=Math.max(0,arc.life/arc.max);const dx=arc.x2-arc.x1,dy=arc.y2-arc.y1,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;ctx.save();ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.strokeStyle='rgba(92,0,20,.85)';ctx.lineWidth=6*arc.power;ctx.beginPath();ctx.moveTo(arc.x1,arc.y1);for(let s=1;s<=4;s++){const t=s/4,j=(Math.sin(state.time*35+s+arc.jitter))*10*arc.power;ctx.lineTo(arc.x1+dx*t+nx*j,arc.y1+dy*t+ny*j);}ctx.stroke();ctx.strokeStyle='rgba(255,63,98,.95)';ctx.lineWidth=2.6*arc.power;ctx.stroke();ctx.restore();}
 // glowing rewards, combat particles, and click destination marker
 for(const item of pickups){if(item.pid!==undefined&&item.pid!==localSlot.id)continue;if(!inView(item.x,item.y,26))continue;const data=lootItems[item.type]||lootItems.xp;ctx.save();ctx.translate(item.x,item.y+Math.sin(state.time*5+(item.bob||0)) * 2);const rr=item.type==='bloodChainWeapon'?10:6+Math.sin(state.time*8+(item.bob||0))*1.2;ctx.shadowBlur=item.type==='bloodChainWeapon'?26:18;ctx.shadowColor=data.color;ctx.fillStyle=data.color;ctx.beginPath();ctx.arc(0,0,rr,0,Math.PI*2);ctx.fill();if(item.type==='bloodChainWeapon'){ctx.strokeStyle='#ffd2da';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,rr+4+Math.sin(state.time*6)*1.5,0,Math.PI*2);ctx.stroke();}ctx.shadowBlur=0;ctx.fillStyle="#1c1b29";ctx.font=item.type==='bloodChainWeapon'?"bold 12px system-ui":"bold 9px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(data.icon,0,0);ctx.restore()}
 for(const p of particles){if(!inView(p.x,p.y,20))continue;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
 if(state.moveTarget){ctx.save();ctx.strokeStyle="#b5fff0";ctx.globalAlpha=.8;ctx.lineWidth=2;ctx.beginPath();ctx.arc(state.moveTarget.x,state.moveTarget.y,10+Math.sin(state.time*8)*2,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(state.moveTarget.x-5,state.moveTarget.y);ctx.lineTo(state.moveTarget.x+5,state.moveTarget.y);ctx.moveTo(state.moveTarget.x,state.moveTarget.y-5);ctx.lineTo(state.moveTarget.x,state.moveTarget.y+5);ctx.stroke();ctx.restore()}

 // floating damage numbers
 for(const n of damageNumbers){
  if(!inView(n.x,n.y,35))continue;
  ctx.save();ctx.globalAlpha=Math.max(0,n.life/n.max);
  ctx.font='900 19px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.shadowBlur=n.flash>0?18:7;ctx.shadowColor=n.flash>0?'#fff2a8':'#ffb35c';
  ctx.lineWidth=4;ctx.strokeStyle='#251b20';ctx.strokeText(n.text,n.x,n.y);
  ctx.fillStyle=n.flash>0?'#fff8cf':'#ffd18a';ctx.fillText(n.text,n.x,n.y);
  ctx.restore();
 }
 // Frost Nova: expanding triple rune, rotating ice sigils and rising crystal shards
 for(const f of frostNovaFx){
  if(!inView(f.x,f.y,f.radius+40))continue;
  const t=f.age/f.duration,fade=Math.max(0,1-t),reach=f.radius*(.22+.9*t),spin=t*5.2;
  ctx.save();ctx.translate(f.x,f.y);ctx.globalAlpha=fade;if(f.style&&f.style!=='mage'){const c=CLASS_DEFS[f.style].color;for(let i=0;i<3;i++){ctx.strokeStyle=c;ctx.lineWidth=3-i*.5;ctx.beginPath();ctx.arc(0,0,reach*(.45+i*.25),spin+i,spin+i+5.4);ctx.stroke();}for(let i=0;i<10;i++){const a=i*.628+spin,x=Math.cos(a)*reach*.8,y=Math.sin(a)*reach*.8;originPoly([[x-5,y],[x,y-9*(1-t)],[x+5,y]],c,null);}ctx.restore();continue;}
  for(let ring=0;ring<3;ring++){
   const rr=reach*(.62+ring*.19),rot=spin*(ring%2?-.7:1)+(ring*1.1);
   ctx.beginPath();ctx.arc(0,0,rr,rot,rot+Math.PI*(1.15+ring*.18));
   ctx.strokeStyle=ring===1?'#e7fcff':'#65dfff';ctx.lineWidth=ring===1?4:2.5;
   ctx.shadowBlur=22;ctx.shadowColor='#69dfff';ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,rr,rot+Math.PI,rot+Math.PI*1.72);
   ctx.strokeStyle='#b9f5ff';ctx.lineWidth=1.5;ctx.stroke();
  }
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6-spin*.45,rr=reach*(.48+.08*Math.sin(t*9+k));
   const x=Math.cos(a)*rr,y=Math.sin(a)*rr,size=5+9*(1-t);
   ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);
   ctx.beginPath();ctx.moveTo(0,-size*1.7);ctx.lineTo(size*.62,0);ctx.lineTo(0,size*1.7);ctx.lineTo(-size*.62,0);ctx.closePath();
   ctx.fillStyle=k%2?'#8ce8ff':'#f0fdff';ctx.shadowBlur=16;ctx.shadowColor='#8ce8ff';ctx.fill();ctx.restore();
  }
  ctx.beginPath();ctx.arc(0,0,Math.max(3,reach*.12*(1-t)),0,Math.PI*2);
  ctx.fillStyle='#f4ffff';ctx.shadowBlur=28;ctx.shadowColor='#9ceeff';ctx.fill();
  ctx.restore();
 }
 // Regional weather is blended in drawFrontierWeather, without hard clipping.
 if(blood.state==='defeated'&&blood.after>0){ctx.save();ctx.globalAlpha=Math.min(1,blood.after/3);ctx.strokeStyle='#e24d7577';ctx.lineWidth=3;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(blood.deathX,blood.deathY,(6-blood.after)*70+i*32,0,6.283);ctx.stroke();}ctx.restore();}
 drawBloodMechanics();
 drawShadowFog();
 drawWhiteAsh();drawFrontierWeather();
 drawVoidHazards();
 // Red demon samurai, with independent gun aim and death animation.
 // Teammates first, the local player on top. In multiplayer every player stands on a ring of their colour.
 if(slots.length>1)for(const s of slots)if(!s.sim.dead||s.sim.downed)drawPlayerRing(s);
 for(const s of slots)if(s!==localSlot)asPlayer(s,()=>{drawSamurai();drawPlayerOverlay(s);});
 drawSamurai();if(state.downed)drawPlayerOverlay(localSlot);
 // world boundary
 ctx.strokeStyle='#17212c';ctx.lineWidth=8;ctx.strokeRect(4,4,OVERWORLD_WIDTH-8,world.h-8);
 ctx.restore();
 if(lightningFlash>0){
  ctx.save();
  ctx.globalAlpha=lightningFlash*.16;ctx.fillStyle='#dbe8f9';ctx.fillRect(0,0,W,H);
  ctx.globalAlpha=lightningFlash*.34;ctx.strokeStyle='#f0f6ff';ctx.lineWidth=2.2;
  const boltX=W*.12+((Math.sin(lightningForkSeed)+1)*.34*W),topY=18;
  ctx.beginPath();ctx.moveTo(boltX,topY);
  for(let n=0;n<8;n++){const px=boltX+Math.sin(lightningForkSeed+n*1.83)*34+n*4,py=topY+28+n*26;ctx.lineTo(px,py);}ctx.stroke();
  ctx.restore();
 }
 drawRitualScreen();
 drawBloodScreen();
 drawVoidScreen();
 if(blood.state==='summoning')return;
 // minimap
 const mw=130,mh=94,mx=W-mw-20,my=H-mh-18;ctx.fillStyle=worldBloodAmount()>0?'#310b18dd':'#07131dcc';ctx.fillRect(mx,my,mw,mh);ctx.strokeStyle=worldBloodAmount()>0?'#c94b6088':'#92c6bd88';ctx.strokeRect(mx,my,mw,mh);
 const dot=(x,y,c,r=3)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(mx+x/OVERWORLD_WIDTH*mw,my+y/world.h*mh,r,0,Math.PI*2);ctx.fill()};
 dot(dungeonEntrance.x,dungeonEntrance.y,'#9cf4a9',4);dot(voidEncounter.x,voidEncounter.y,'#d8d2e6',4);if(voidEncounter.state==='fighting')dot(voidEncounter.entity.x,voidEncounter.entity.y,'#9e70ea',5);dot(arena.x,arena.y,'#aa80ff',4);dot(merchant.x,merchant.y,'#e5b962',3);for(const s of slots)if(s!==localSlot&&!s.sim.dead)if(!dungeonInside(s.avatar.x,s.avatar.y))dot(s.avatar.x,s.avatar.y,s.color,3);dot(player.x,player.y,'#ffffff',3);dot(shrine.x,shrine.y,'#ffe18a',3);shards.filter(s=>!s.got).forEach(s=>dot(s.x,s.y,'#6ffff0',3));if(boss.alive)dot(boss.x,boss.y,'#ff577d',4);if(blood.state==='fighting'&&blood.entity&&blood.entity.hp>0)dot(blood.entity.x,blood.entity.y,'#ff193e',5);if(ritual.entity&&ritual.entity.hp>0)dot(ritual.entity.x,ritual.entity.y,'#ff69da',5);for(const e of enemies)if(e.kind==='dogmonkey'&&e.hp>0)dot(e.x,e.y,'#ff426b',2);
 // Cached gradient (rebuild only after viewport resize).
 if(!vignetteCache||vignetteCache.w!==W||vignetteCache.h!==H){const c=terrainCanvas(384,Math.max(1,Math.round(384*H/W))),g=c.getContext('2d'),w=c.width,h=c.height,gr=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.2,w/2,h/2,Math.max(w,h)*.72);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#02080c99');g.fillStyle=gr;g.fillRect(0,0,w,h);vignetteCache={w:W,h:H,c};}ctx.drawImage(vignetteCache.c,0,0,W,H);
}
function drawSamurai(){if(player.classId){drawOrigin();return;}
 const d=state.downed?.55:state.deathSequence?clamp(state.deathAge/DEATH_DURATION,0,1):0,fall=clamp((d-.08)/.35,0,1),fade=1-clamp((d-.60)/.40,0,1),walking=state.dead?0:player.walkBlend,step=Math.sin(player.walkCycle)*3.4*walking,bob=Math.abs(Math.sin(player.walkCycle))*1.4*walking;
 ctx.save();ctx.translate(player.x,player.y);ctx.fillStyle='#02040bb0';ctx.beginPath();ctx.ellipse(1,10,19+fall*12,8,0,0,6.283);ctx.fill();
 if(player.emberRegenBuff>0&&!state.dead){ctx.strokeStyle='#80e8aa99';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(0,7,19+Math.sin(state.time*5)*2,10,0,0,6.283);ctx.stroke();}
 ctx.save();ctx.translate(0,-state.rockHop-bob+fall*8);ctx.rotate(fall*1.45);ctx.globalAlpha=fade*(!state.dead&&player.inv>0&&Math.floor(state.time*18)%2===0?.45:1);
 const flip=Math.cos(player.face)<0?-1:1;ctx.scale(flip,1);
 function poly(points,fill,stroke='#19060b',width=1.15){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
 // ragged split coat, greaves and layered red lacquer armour
 poly([[-10,-4],[-17,18],[-7,14],[0,20],[8,13],[15,17],[11,-5]],'#3b0b19');
 poly([[-9,6],[-2,8],[-3,17+step],[-10,19+step],[-12,15+step]],'#241d27');
 poly([[2,8],[9,6],[12,15-step],[8,19-step],[1,17-step]],'#241d27');
 poly([[-12,-13],[-17,-7],[-14,6],[-5,9],[5,9],[14,6],[17,-7],[10,-13]],'#a61e2e');
 poly([[-8,-11],[8,-11],[11,3],[0,8],[-11,3]],'#721321','#ed4b47');
 for(let i=0;i<3;i++){const y=-5+i*4;poly([[-9,y],[9,y],[7,y+3],[-7,y+3]],i%2?'#b82e36':'#8d1828','#340b15',.8);}
 // pointed shoulder pauldrons
 for(const side of [-1,1]){poly([[side*8,-13],[side*16,-17],[side*21,-11],[side*16,-3],[side*9,-6]],'#bc2838','#400914');poly([[side*12,-12],[side*19,-10],[side*15,-7],[side*10,-8]],'#ed5c4b',null);}
 // kabuto helmet and horned oni mask
 poly([[-12,-20],[-9,-29],[0,-32],[9,-29],[12,-20],[9,-11],[-9,-11]],'#8f1526','#23070e');
 poly([[-9,-25],[-17,-32],[-15,-19],[-8,-18]],'#c24942','#350b13');poly([[9,-25],[17,-32],[15,-19],[8,-18]],'#c24942','#350b13');
 poly([[-13,-21],[0,-24],[13,-21],[9,-17],[-9,-17]],'#d94240','#450a15');
 poly([[-8,-18],[8,-18],[9,-13],[4,-9],[-4,-9],[-9,-13]],'#1d111d','#8b2030');
 poly([[-7,-16],[-2,-15],[-3,-13],[-7,-14]],'#ffb479',null);poly([[7,-16],[2,-15],[3,-13],[7,-14]],'#ffb479',null);
 poly([[-3,-11],[-1,-15],[1,-15],[3,-11],[0,-9]],'#aa3337',null);
 ctx.restore();
 // Azure Hellfrost: a curved ice katana, sweeping through the cast direction.
 if(!state.dead||d<.45){ctx.save();ctx.translate(0,-state.rockHop-bob-4+fall*9);const swing=player.swordSwing/.24,progress=1-swing,angle=state.dead?player.face+fall*.7:bladePose().angle;ctx.rotate(angle);ctx.globalAlpha=fade;
 if(swing>0&&!state.dead){ctx.strokeStyle='rgba(174,68,255,'+(swing*.6)+')';ctx.lineWidth=8;ctx.beginPath();ctx.arc(0,0,43,-player.swingSide*.85,player.swingSide*.4,player.swingSide<0);ctx.stroke();}
 poly([[7,-3],[20,-3],[20,3],[7,3]],'#101825','#47718c');for(let k=9;k<19;k+=3){ctx.strokeStyle='#6c9db8';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(k,-2);ctx.lineTo(k+2,2);ctx.stroke();}poly([[19,-8],[23,-6],[23,6],[19,8]],'#231336','#d19aff');
 // Layered purple aura and flowing flame ribbons, continuously animated even at rest.
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const [width,color] of [[23,'#6a21be22'],[15,'#a52aff44'],[8,'#b155ff88']]){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(23,-1);ctx.quadraticCurveTo(41,-5,53,-13);ctx.stroke();}
 for(let k=0;k<7;k++){const x=23+k*4.4,y=-2-(x-23)*.28,phase=state.time*11+k*1.73,flame=8+5*Math.sin(phase)+2*Math.sin(phase*1.7),bend=4*Math.sin(phase*.7);ctx.fillStyle=k%2?'#a33dffb0':'#6c25e4c0';ctx.beginPath();ctx.moveTo(x-4,y);ctx.bezierCurveTo(x-8+bend,y-flame*.45,x+3+bend,y-flame*.85,x-3+bend,y-flame-5);ctx.bezierCurveTo(x+11,y-flame*.65,x+4,y-3,x+7,y+1);ctx.closePath();ctx.fill();ctx.fillStyle='#df9bffba';ctx.beginPath();ctx.moveTo(x-2,y);ctx.quadraticCurveTo(x+4,y-flame*.55,x+bend,y-flame*.75);ctx.quadraticCurveTo(x+8,y-flame*.3,x+4,y);ctx.fill();}
 for(let k=0;k<4;k++){const x=28+k*6,y=-1-(x-23)*.2,phase=(state.time*2.2+k*.31)%1;ctx.fillStyle=`rgba(210,135,255,${(1-phase)*.8})`;ctx.beginPath();ctx.ellipse(x-6*phase,y-6-17*phase,1.5,2.3,0,0,6.283);ctx.fill();}
 ctx.fillStyle='#5a21a1';ctx.beginPath();ctx.moveTo(22,-5);ctx.quadraticCurveTo(39,-12,53,-13);ctx.quadraticCurveTo(48,-4,40,2);ctx.lineTo(22,4);ctx.fill();ctx.fillStyle='#c99aff';ctx.beginPath();ctx.moveTo(23,0);ctx.quadraticCurveTo(41,-4,53,-13);ctx.quadraticCurveTo(47,-2,39,1);ctx.lineTo(23,4);ctx.fill();ctx.strokeStyle='#f5dfff';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(23,1);ctx.quadraticCurveTo(43,-4,53,-13);ctx.stroke();
 if(player.bladeDrill>0&&!state.dead){const phase=(state.time*95)%7;ctx.save();ctx.strokeStyle=player.bloodWeapon?'#ff6689':'#f3c5ff';ctx.lineWidth=1.8;ctx.beginPath();for(let k=0;k<5;k++){const x=24+k*6+phase*.6,y=-5-(x-24)*.24;ctx.moveTo(x-2,y+2);ctx.lineTo(x+1,y-5);ctx.lineTo(x+4,y+1);}ctx.stroke();ctx.strokeStyle=player.bloodWeapon?'#e82e59aa':'#c150ffcc';ctx.lineWidth=2;for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(34+k*7,-5-k*2,3,8,0,state.time*26+k,state.time*26+k+3.8);ctx.stroke();}ctx.restore();}ctx.restore();}
 if(state.dead&&d>0){const q=clamp((d-.25)/.75,0,1);ctx.globalAlpha=(1-q)*.8;ctx.strokeStyle='#a32138';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,8,10+q*48,5+q*21,0,0,6.283);ctx.stroke();for(let i=0;i<24;i++){const a=i*2.39996,rr=7+q*(18+(i*13)%47);ctx.fillStyle=i%3?'#a7273e':'#f6a16c';ctx.fillRect(Math.cos(a)*rr,6+Math.sin(a)*rr*.48-q*(12+(i*7)%36),2+i%3,2+i%3);}}
 ctx.restore();
}
function drawCow(cow){
 const sway=Math.sin(state.time*.85+cow.phase)*1.6;
 ctx.save();ctx.translate(cow.x+sway,cow.y+Math.sin(state.time*.65+cow.phase)*.7);ctx.rotate((cow.facing||0)*.10);
 ctx.fillStyle='#34402a66';ctx.beginPath();ctx.ellipse(0,13,25,8,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#57483b';ctx.lineWidth=4;ctx.lineCap='round';
 const gait=Math.sin((cow.walkPhase||0)*7);
 for(const [i,x] of [-14,-5,8,16].entries()){
  const phase=gait*(i%2===0?1:-1);
  ctx.beginPath();ctx.moveTo(x,5);ctx.lineTo(x+phase*2.6,17-Math.abs(phase)*1.3);ctx.stroke();
 }
 ctx.fillStyle=cow.hit>0?'#fff4c9':'#eee8d7';ctx.beginPath();ctx.ellipse(-1,-1,24,13,0,0,Math.PI*2);ctx.fill();
 if(cow.interactPulse>0){ctx.strokeStyle=`rgba(255,235,180,${cow.interactPulse/.7})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,30+8*(1-cow.interactPulse/.7),19+5*(1-cow.interactPulse/.7),0,0,Math.PI*2);ctx.stroke()}
 ctx.fillStyle='#51483f';ctx.beginPath();ctx.ellipse(-10,-2,8,8,.35,0,Math.PI*2);ctx.ellipse(8,3,7,5,-.4,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#e9e2d2';ctx.beginPath();ctx.ellipse(19,-6,8,10,-.3,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#d5b6a8';ctx.beginPath();ctx.ellipse(25,-2,6,4,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#51483f';ctx.beginPath();ctx.ellipse(17,-13,5,3,-.6,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#d8c8a4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(18,-14);ctx.lineTo(15,-19);ctx.moveTo(22,-14);ctx.lineTo(25,-18);ctx.stroke();
 ctx.fillStyle='#332c28';ctx.beginPath();ctx.arc(26,-5,1.3,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#51483f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-22,-3);ctx.quadraticCurveTo(-31,-8,-30,-15);ctx.stroke();
 ctx.restore();
 // Compact health bar, matching the hostile mob presentation.
 const barW=38,barY=cow.y-28;
 ctx.fillStyle='#241f1b';ctx.fillRect(cow.x-barW/2,barY,barW,4);
 ctx.fillStyle='#8cc66b';ctx.fillRect(cow.x-barW/2,barY,barW*clamp(cow.hp/cow.max,0,1),4);
}
const dogmonkeySprites=Array.from({length:8},(_,frame)=>{
 const c=terrainCanvas(112,100),g=c.getContext('2d');g.translate(54,48);g.lineJoin='round';g.lineCap='round';
 const flap=Math.sin(frame*Math.PI/4),tip=29+flap*13;
 // bat wings, blood-red membranes, clawed tips
 for(const sign of [-1,1]){g.save();g.scale(1,sign);g.fillStyle='#3b182b';g.strokeStyle='#130e20';g.lineWidth=2;g.beginPath();g.moveTo(-7,4);g.quadraticCurveTo(-24,17,-32,tip);g.lineTo(-13,tip-7);g.quadraticCurveTo(-9,tip-17,0,tip-5);g.quadraticCurveTo(0,16,9,8);g.closePath();g.fill();g.stroke();g.strokeStyle='#a04358';g.lineWidth=1.3;g.beginPath();g.moveTo(-8,5);g.lineTo(-32,tip);g.moveTo(-8,5);g.lineTo(-13,tip-7);g.moveTo(-8,5);g.lineTo(0,tip-5);g.stroke();g.restore();}
 // long curled monkey tail, wiry limbs and fur
 g.strokeStyle='#211723';g.lineWidth=5;g.beginPath();g.moveTo(-14,0);g.bezierCurveTo(-45,11,-44,-27,-26,-24);g.quadraticCurveTo(-16,-23,-22,-14);g.stroke();g.strokeStyle='#8b5266';g.lineWidth=1;g.stroke();
 for(const sign of [-1,1]){g.strokeStyle='#59404b';g.lineWidth=5;g.beginPath();g.moveTo(-11,sign*6);g.lineTo(-19,sign*16);g.lineTo(-10,sign*20);g.moveTo(8,sign*7);g.lineTo(18,sign*15);g.lineTo(24,sign*13);g.stroke();g.strokeStyle='#c2adac';g.lineWidth=1.3;for(let n=0;n<3;n++){g.beginPath();g.moveTo(23,sign*(12+n*2));g.lineTo(27,sign*(12+n*2));g.stroke();}}
 g.fillStyle='#302735';g.beginPath();g.ellipse(-3,0,20,12,0,0,Math.PI*2);g.fill();g.fillStyle='#6b4857';g.beginPath();g.ellipse(-2,-3,13,6,0,0,Math.PI*2);g.fill();
 // dog head, pointed ears, monkey cheek ruff and glowing red eyes
 g.fillStyle='#291c2b';g.beginPath();g.moveTo(8,-8);g.lineTo(3,-20);g.lineTo(19,-12);g.lineTo(25,-8);g.lineTo(35,-4);g.lineTo(36,5);g.lineTo(20,10);g.lineTo(5,15);g.lineTo(9,7);g.closePath();g.fill();g.fillStyle='#8b6570';g.beginPath();g.ellipse(26,0,12,7,0,0,Math.PI*2);g.fill();g.fillStyle='#110d17';g.fillRect(33,-3,5,6);g.fillStyle='#ff365d';g.beginPath();g.arc(18,-6,3,0,Math.PI*2);g.arc(18,6,3,0,Math.PI*2);g.fill();g.fillStyle='#fff0d8';g.beginPath();g.moveTo(25,5);g.lineTo(28,11);g.lineTo(31,5);g.fill();return c;
});
function drawDogmonkey(e){
 const bob=4+Math.sin(state.time*10+e.phase)*3,frame=Math.floor((state.time*18+e.phase)*1)%8;
 ctx.drawImage(shadowSprite,e.x-25,e.y-9,50,24);
 if(e.arrival>0||e.windup>0){ctx.strokeStyle=e.arrival>0?'#c74e80':'#ff435f';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,24+(e.arrival>0?e.arrival*12:0),0,Math.PI*2);ctx.stroke();}
 ctx.save();ctx.translate(e.x,e.y-bob);ctx.rotate(e.face);ctx.globalAlpha=e.arrival>0?1-e.arrival*.6:e.hit>0?.65:1;ctx.drawImage(dogmonkeySprites[frame],-54,-48);ctx.restore();
 ctx.fillStyle='#251821';ctx.fillRect(e.x-20,e.y-33,40,4);ctx.fillStyle='#ff5279';ctx.fillRect(e.x-20,e.y-33,40*clamp(e.hp/e.max,0,1),4);
}
function drawCreature(e,isBoss){
 if(e.frontierMob){drawFrontierMob(e);return;}
 if(e.kind==='voidEntity'){drawVoidEntity(e);return;}
 if(e.arenaMob){drawArenaMob(e);return;}
 if(isBlood(e)){drawBloodEntity(e);return;}
 if(e.kind==='horrorGod'){drawHorror(e);return;}
 if(e.kind==='dogmonkey'){drawDogmonkey(e);return;}
 ctx.save();ctx.translate(e.x,e.y);if(e.hit>0)ctx.globalAlpha=.55;let r=e.r||25;
 if(e.rare){ctx.beginPath();ctx.arc(0,0,r+8+Math.sin(state.time*5)*2,0,Math.PI*2);ctx.strokeStyle='#ffd36d';ctx.lineWidth=2.5;ctx.shadowBlur=18;ctx.shadowColor='#ffc45c';ctx.stroke()}
 if(e.kind==='demon'||e.kind==='demonArcher'){
  const ranged=e.kind==='demonArcher';
  ctx.fillStyle=ranged?'#285b83':'#8b2947';ctx.shadowBlur=16;ctx.shadowColor=ranged?'#39baff':'#ff315b';
  ctx.beginPath();ctx.ellipse(0,2,r*1.05,r*.88,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=ranged?'#4b91bd':'#c44755';
  ctx.beginPath();ctx.moveTo(-r*.45,-r*.25);ctx.lineTo(-r*1.45,-r*1.05);ctx.lineTo(-r*1.15,r*.35);ctx.lineTo(-r*.48,r*.52);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(r*.45,-r*.25);ctx.lineTo(r*1.45,-r*1.05);ctx.lineTo(r*1.15,r*.35);ctx.lineTo(r*.48,r*.52);ctx.closePath();ctx.fill();
  ctx.fillStyle='#25172a';ctx.beginPath();ctx.moveTo(-r*.48,-r*.55);ctx.lineTo(-r*.7,-r*1.35);ctx.lineTo(-r*.08,-r*.72);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(r*.48,-r*.55);ctx.lineTo(r*.7,-r*1.35);ctx.lineTo(r*.08,-r*.72);ctx.closePath();ctx.fill();
  ctx.fillStyle='#fff0c4';ctx.shadowBlur=12;ctx.shadowColor='#ffdb75';
  ctx.beginPath();ctx.arc(-r*.32,-r*.12,3.2,0,Math.PI*2);ctx.arc(r*.32,-r*.12,3.2,0,Math.PI*2);ctx.fill();
 }else if(e.kind==='prairieProwler'){
  ctx.fillStyle='#b88a4e';ctx.beginPath();ctx.ellipse(0,2,r*1.12,r*.62,-.08,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d7ad6d';ctx.beginPath();ctx.ellipse(r*.62,-r*.25,r*.42,r*.38,-.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#79563a';ctx.beginPath();ctx.moveTo(r*.38,-r*.42);ctx.lineTo(r*.34,-r*.95);ctx.lineTo(r*.67,-r*.5);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(r*.72,-r*.45);ctx.lineTo(r*.9,-r*.88);ctx.lineTo(r*.98,-r*.3);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#725033';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-r*.8,0);ctx.quadraticCurveTo(-r*1.45,-r*.3,-r*1.25,-r*.8);ctx.stroke();
  ctx.strokeStyle='#755234';ctx.lineWidth=3;for(const lx of [-r*.55,r*.15]){ctx.beginPath();ctx.moveTo(lx,r*.35);ctx.lineTo(lx-2,r*.85);ctx.stroke()}
  ctx.fillStyle='#2a211b';ctx.beginPath();ctx.arc(r*.82,-r*.3,1.8,0,Math.PI*2);ctx.fill();
 }else{
  ctx.fillStyle=isBoss?'#672e56':e.kind==='brute'||e.kind==='boneguard'?'#67405c':e.kind==='archer'?'#526b55':e.kind==='skeletonArcher'?'#c6c3ad':e.rare?'#80533e':'#3e4c62';
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
 }
 if(e.kind!=='demon'&&e.kind!=='demonArcher'){
 ctx.shadowBlur=0;
 ctx.fillStyle=isBoss?'#672e56':e.kind==='brute'||e.kind==='boneguard'?'#67405c':e.kind==='archer'?'#526b55':e.kind==='skeletonArcher'?'#c6c3ad':e.rare?'#80533e':'#3e4c62';
 ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
 }
 if(e.kind==='skeletonArcher'||e.kind==='boneguard'){ctx.strokeStyle='#eee6cf';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-r*.7,-r*.5);ctx.lineTo(r*.7,r*.55);ctx.moveTo(r*.7,-r*.5);ctx.lineTo(-r*.7,r*.55);ctx.stroke();ctx.fillStyle='#fff4d8';ctx.beginPath();ctx.arc(-r*.32,-r*.12,3,0,Math.PI*2);ctx.arc(r*.32,-r*.12,3,0,Math.PI*2);ctx.fill()}
 else{ctx.fillStyle=isBoss?'#ff8b9f':e.rare?'#ffe39a':'#e6a3bd';ctx.beginPath();ctx.arc(-r*.35,-r*.15,r*.22,0,Math.PI*2);ctx.arc(r*.35,-r*.15,r*.22,0,Math.PI*2);ctx.fill()}
 if(e.range){ctx.strokeStyle=e.kind==='skeletonArcher'?'#e8e2ce':'#c6e7a5';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(r*.7,-r*.15,r*.7,-1.2,1.2);ctx.stroke();ctx.beginPath();ctx.moveTo(r*.4,-r*.85);ctx.lineTo(r*.4,r*.55);ctx.stroke()}
 ctx.restore();ctx.fillStyle='#271b2b';ctx.fillRect(e.x-r,e.y-r-12,r*2,4);ctx.fillStyle=isBoss?'#ff6c91':e.rare?'#ffc45c':'#df7f9e';ctx.fillRect(e.x-r,e.y-r-12,r*2*clamp(e.hp/e.max,0,1),4);
 
}
// BLACK DEATH EXPANSION — bounded waves, permanent chest rewards and a real currency sink.
state.shopOpen=false;
const merchantPanel=document.getElementById('merchantPanel'),arenaHud=document.getElementById('shadowHud');
const chestRarities=[['Common',.59],['Rare',.28],['Epic',.11],['Legendary',.02]];
const equipmentBases=[
 {equipSlot:'head',name:'Veil of the Hollow',icon:'♜',stats:{vitality:8,attack:2}},
 {equipSlot:'chest',name:'Black Death Cuirass',icon:'⬟',stats:{vitality:14,attack:2}},
 {equipSlot:'hands',name:'Nightreaver Gauntlets',icon:'✊',stats:{vitality:4,attack:5}},
 {equipSlot:'legs',name:'Gravewalker Greaves',icon:'♟',stats:{vitality:8,attack:3}},
 {equipSlot:'offhand',name:'Obsidian Heart',icon:'◆',stats:{vitality:10,attack:4}},
 {equipSlot:'mainhand',name:'Voidforged Hellfrost',icon:'⚔',stats:{vitality:3,attack:12}}
];
state.expansionItemId=0;
function makeRelic(base,rarity){const mult={Common:1,Rare:1.5,Epic:2.1,Legendary:3}[rarity];return {...base,id:'shadow_relic_'+(++state.expansionItemId),type:'Equipment',rarity,name:rarity==='Common'?base.name:rarity+' '+base.name,description:'Click in your bag to equip. Replaces the current item in this slot.',lore:'Touched by the shadow beyond the Hollow.',stats:Object.fromEntries(Object.entries(base.stats).map(([k,v])=>[k,Math.round(v*mult*(.9+simRng()*.2))])),};}
function addRelic(base,rarity){const it=makeRelic(base,rarity);const tier=['Common','Rare','Epic','Legendary'].indexOf(rarity);if(tier>0){const k=['defense','haste','crit'][Math.floor(simRng()*3)];it.stats[k]=(it.stats[k]||0)+tier*2;}bag.push(it);uiChanged('bag');return it;}
function equipRelic(i){const it=bag[i];if(!it?.equipSlot)return;const old=gear[it.equipSlot];const da=(it.stats?.attack||0)-(old?.stats?.attack||0),dv=(it.stats?.vitality||0)-(old?.stats?.vitality||0);player.shotDamage=Math.max(1,player.shotDamage+da);player.max=Math.max(1,player.max+dv);player.hp=clamp(player.hp,0,player.max);gear[it.equipSlot]=it;refreshAppearance();if(old)bag.splice(i,1,{...old,equipSlot:it.equipSlot,rarity:old.rarity||'Common'});else bag.splice(i,1);uiChanged('hideTooltip');uiChanged('gear');uiChanged('bag');gameSfx('loot');toast('EQUIPPED · '+it.name);}
document.getElementById('bagItems').addEventListener('click',e=>{const use=e.target.closest('[data-use]');if(use){queueAction({type:'usePotion',index:Number(use.dataset.use)});return;}const el=e.target.closest('[data-equip]');if(el&&!state.dead&&!state.won)queueAction({type:'equip',index:Number(el.dataset.equip)});});
function grantCurrency(type,n){for(let i=0;i<n;i++){addLootToBag(lootItems[type],type,false);if(type==='coin')lootState.coins++;else{lootState.counts[type]=(lootState.counts[type]||0)+1;lootState.materials++;}}uiChanged('bag');}
function canPay(cost){return Object.entries(cost).every(([k,v])=>(k==='coin'?lootState.coins:lootState.counts[k]||0)>=v);}
function pay(cost){if(!canPay(cost))return false;for(const [k,n] of Object.entries(cost)){if(k==='coin')lootState.coins-=n;else{lootState.counts[k]-=n;lootState.materials-=n;}let left=n;for(let i=bag.length-1;i>=0&&left>0;i--)if(bag[i].lootType===k||bag[i].id.startsWith('loot_'+k+'_')){const take=Math.min(left,bag[i].qty||1);left-=take;bag[i].qty=(bag[i].qty||1)-take;if(!bag[i].qty)bag.splice(i,1);}}uiChanged('bag');return true;}
const offers=[
 {name:'Rare Gravewalker Greaves',desc:'+12 Vitality, +5 Attack (equipment stats)',cost:{coin:7,hide:2},base:3,rarity:'Rare'},
 {name:'Rare Nightreaver Gauntlets',desc:'+6 Vitality, +8 Attack (equipment stats)',cost:{coin:8,bone:2},base:2,rarity:'Rare'},
 {name:'Epic Black Death Cuirass',desc:'+29 Vitality, +4 Attack (equipment stats)',cost:{coin:15,bone:4},base:1,rarity:'Epic'},
 {name:'Legendary Obsidian Heart',desc:'+30 Vitality, +12 Attack (equipment stats)',cost:{coin:24,frostCrystal:3},base:4,rarity:'Legendary'},
 {name:'Epic Voidforged Hellfrost',desc:'+6 Vitality, +25 Attack (equipment stats)',cost:{coin:19,bone:3,frostCrystal:1},base:5,rarity:'Epic'},
 ...skills.map((sk,i)=>({name:sk.name+' Talent Point',desc:'+1 spendable point in the '+sk.name+' talent tree',cost:{coin:5,hide:1},skill:i}))
];
function costText(c){return Object.entries(c).map(([k,v])=>v+' '+lootItems[k].name+(v===1?'':'s')).join(' · ');}
function renderShop(){document.getElementById('shopWallet').textContent=`${lootState.coins} Ashen Coins  •  ${lootState.counts.bone||0} Demon Bones  •  ${lootState.counts.hide||0} Beast Hides  •  ${lootState.counts.frostCrystal||0} Frostbound Crystals`;document.getElementById('shopOffers').innerHTML=offers.map((o,i)=>`<div class="shopOffer"><b style="color:${rarityColors[o.rarity]||'#cbb9ee'}">${o.name}</b><p>${o.desc}</p><p>${costText(o.cost)}</p><button data-buy="${i}" ${canPay(o.cost)?'':'disabled'}>${canPay(o.cost)?'BUY':'INSUFFICIENT MATERIALS'}</button></div>`).join('');}
function openShop(){if(!state.started||state.dead||state.won||state.talentsPaused||arena.state!=='idle'||blood.state==='fighting'||ritual.state==='fighting'||ritual.state==='summoning'||boss.alive){toast('THE TRADER WILL NOT DEAL DURING AN ENCOUNTER');return;}state.shopOpen=true;state.talentsPaused=true;clearControls();uiChanged('openShop');}
function closeShop(){state.shopOpen=false;state.talentsPaused=false;clearControls();uiChanged('closeShop');}
function buyOffer(i){if(!state.shopOpen)return;const o=offers[i];if(!o||!pay(o.cost))return;if(o.skill!==undefined){skills[o.skill].points++;uiChanged('skills');}else addRelic(equipmentBases[o.base],o.rarity);gameSfx('loot');toast('PURCHASED · '+o.name);uiChanged('shop');}
document.getElementById('closeShop').onclick=()=>queueAction({type:'closeShop'});merchantPanel.addEventListener('click',e=>{if(e.target===merchantPanel){queueAction({type:'closeShop'});return;}const b=e.target.closest('[data-buy]');if(!b||!state.shopOpen)return;queueAction({type:'buy',index:Number(b.dataset.buy)});});
// Chests are placed in clear, genuinely randomized locations; contents roll at opening.
const chests=[];
function rollRarity(rng=simRng){let v=rng();for(const [r,p] of chestRarities){v-=p;if(v<0)return r;}return 'Legendary';}
for(let i=0;i<39;i++){for(let j=0;j<120;j++){const x=i<25?100+chestRng()*6100:i<32?6950+chestRng()*1800:9050+chestRng()*1800,y=100+chestRng()*6600;if(collides(x,y,30)||Math.hypot(x-9800,y-2520)<320||Math.hypot(x-arena.x,y-arena.y)<arena.r+40||Math.hypot(x-startingBloodAltar.x,y-startingBloodAltar.y)<180||Math.hypot(x-merchant.x,y-merchant.y)<100||chests.some(c=>Math.hypot(c.x-x,c.y-y)<180))continue;chests.push({x,y,rarity:rollRarity(chestRng),opened:false});break;}}
// One accessible introductory chest, with a random reward, near the starting route.
for(let i=0;i<24;i++){const a=i*2.4,x=merchant.x-105+Math.cos(a)*i*6,y=merchant.y+Math.sin(a)*i*6;if(!collides(x,y,25)&&Math.hypot(x-merchant.x,y-merchant.y)>65){chests.push({x,y,rarity:rollRarity(chestRng),opened:false});break;}}
function openChest(c){if(chestOpened(c))return;const guards=chestGuardCount(c);if(guards){toast('CHEST SEALED · DEFEAT '+guards+' GUARDIANS');return;}markChestOpened(c);progress().chests++;uiChanged('bag');const tier=['Common','Rare','Epic','Legendary'].indexOf(c.rarity);grantCurrency('coin',2+tier*3);grantCurrency(['hide','bone','frostCrystal'][Math.floor(simRng()*3)],1+tier);let reward;if(simRng()<.25){const i=Math.floor(simRng()*skills.length),n=1+(tier===3?1:0);skills[i].points+=n;reward=`${n} ${skills[i].name} talent point${n>1?'s':''}`;}else{const it=addRelic(equipmentBases[Math.floor(simRng()*equipmentBases.length)],c.rarity);reward=it.name;}gameSfx('loot');burst(c.x,c.y,rarityColors[c.rarity],20);toast(c.rarity.toUpperCase()+' CHEST · '+reward);}
// Chests open once per player.
function chestOpened(c){return !!c.openedBy&&c.openedBy.has(curSlot.id);}
function markChestOpened(c){(c.openedBy??=new Set()).add(curSlot.id);c.opened=true;}
function nearestChest(){return chests.find(c=>!chestOpened(c)&&Math.hypot(player.x-c.x,player.y-c.y)<62);}
function expansionHint(){if(Math.hypot(player.x-merchant.x,player.y-merchant.y)<78)return 'E · TRADE WITH VESPER';const c=nearestChest();if(c)return chestGuardCount(c)?'SEALED · '+chestGuardCount(c)+' GUARDIANS REMAIN':'E · OPEN '+c.rarity.toUpperCase()+' CHEST';if(Math.hypot(player.x-arena.x,player.y-arena.y)<90&&arena.state==='idle')return 'E · BEGIN THE BLACK DEATH';return '';}
function tryExpansionInteract(){if(Math.hypot(player.x-merchant.x,player.y-merchant.y)<78){openShop();return true;}const c=nearestChest();if(c){openChest(c);return true;}if(Math.hypot(player.x-arena.x,player.y-arena.y)<90&&arena.state==='idle'){startArena();return true;}return false;}
// An endless trial; no concurrent world-boss activation, no infinite entity accumulation.
const arenaTypes=[{kind:'Grave Hound',color:'#b5a6ff',hp:36,speed:142,r:16,dmg:9},{kind:'Veil Weaver',color:'#92c5e0',hp:46,speed:92,r:19,dmg:11},{kind:'Hollow Reaper',color:'#dc83e7',hp:68,speed:112,r:22,dmg:15},{kind:'Obsidian Colossus',color:'#e5c280',hp:130,speed:70,r:29,dmg:23}];
function startArena(){if(dungeon.active||frontierEncounter.active||voidBusy()||blood.state==='fighting'||blood.state==='summoning'||ritual.state==='fighting'||ritual.state==='summoning'||boss.alive){toast('FINISH THE ACTIVE BOSS ENCOUNTER FIRST');return;}arena.run++;arena.wave=0;arena.state='rest';arena.wait=1.5;toast('THE BLACK DEATH · THE VEIL OPENS');gameSfx('wave');}
function arenaSpawn(){arena.wave++;arena.state='fighting';const w=arena.wave,n=Math.min(24,3+w*2),scale=(1+.23*(w-1)+.015*(w-1)**2)*partyScale(arena);for(let i=0;i<n;i++){const type=w%5===0&&i===n-1?3:i===0?0:w>=3&&i%5===0?2:i%3===0?1:0,a=i*6.283/n+simRng()*.25,r=370+simRng()*105,t=arenaTypes[type],hp=Math.round(t.hp*scale);enemies.push({kind:'arena'+type,arenaMob:true,arenaRun:arena.run,arenaType:type,x:arena.x+Math.cos(a)*r,y:arena.y+Math.sin(a)*r,hp,max:hp,r:t.r,hit:0,slow:0,seed:a,arrival:1.4,attackIn:1.1+simRng(),windup:0,damage:Math.round(t.dmg*(1+.085*(w-1))),speed:t.speed*Math.min(1.65,1+.025*(w-1)),xpReward:w+(type===3?3:0),ai:{state:'combat'}});}toast('BLACK DEATH · WAVE '+w);gameSfx('wave');shakeAtLeast(6);}
function arenaKill(e){gainXp(e.xpReward);spawnLoot(e);burst(e.x,e.y,arenaTypes[e.arenaType].color,9);gameSfx('kill');}
function clearArena(){for(let i=enemies.length-1;i>=0;i--)if(enemies[i].arenaMob)enemies.splice(i,1);for(let i=enemyShots.length-1;i>=0;i--)if(enemyShots[i].arenaShot)enemyShots.splice(i,1);}
function updateArena(dt){if(arena.state==='idle')return;if(Math.hypot(player.x-arena.x,player.y-arena.y)>arena.r+50){clearArena();arena.state='idle';toast('ARENA ABANDONED · BEST WAVE '+arena.best);return;}if(arena.state==='rest'){arena.wait-=dt;if(arena.wait<=0)arenaSpawn();return;}if(!enemies.some(e=>e.arenaMob&&e.hp>0)){arena.best=Math.max(arena.best,arena.wave);arena.state='rest';arena.wait=5;for(let i=enemyShots.length-1;i>=0;i--)if(enemyShots[i].arenaShot)enemyShots.splice(i,1);forEachParticipant(arena,()=>{progress().arenaBest=Math.max(progress().arenaBest,arena.best);grantCurrency('coin',Math.min(30,2+arena.wave));grantCurrency(arena.wave%3===0?'frostCrystal':arena.wave%2===0?'bone':'hide',1+Math.floor(arena.wave/5));gainXp(arena.wave*2);player.hp=Math.min(player.max,player.hp+Math.ceil(player.max*.12));player.energy=Math.min(100,player.energy+25);if(arena.wave%5===0){const rarity=arena.wave%15===0?'Legendary':arena.wave%10===0?'Epic':'Rare';addRelic(equipmentBases[Math.floor(simRng()*equipmentBases.length)],rarity);}});toast('WAVE '+arena.wave+' CLEARED · REWARDS CLAIMED');gameSfx('victory');}}
function updateArenaMob(e,dt){e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);if(e.arrival>0){e.arrival=Math.max(0,e.arrival-dt);return;}const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx),type=e.arenaType,s=e.speed*(e.slow>0?.48:1);e.face=a;e.attackIn-=dt;if(e.windup>0){e.windup=Math.max(0,e.windup-dt);if(e.windup===0){if(type===1){if(enemyShots.length<145){const dir=e.aim;for(let j=-1;j<=1;j++){const q=dir+j*.2;enemyShots.push(spawnHazard({x:e.x,y:e.y,vx:Math.cos(q)*245,vy:Math.sin(q)*245,r:7,life:2.5,damage:e.damage,arenaShot:true}));}}}else if(d<(type===3?112:e.r+player.r+20)){bloodHurt(e.damage,'BLACK DEATH · '+arenaTypes[type].kind.toUpperCase());}if(type===3){burst(e.x,e.y,'#b490da',12);shakeAtLeast(8);}e.attackIn=type===3?2.5:1.25;}return;}const desired=type===1?230:e.r+player.r+8;let move=d>desired?1:type===1&&d<160?-1:0;if(move){const angle=a+(type===0?Math.sin(state.time*4+e.seed)*.16:0);e.x+=Math.cos(angle)*s*dt*move;e.y+=Math.sin(angle)*s*dt*move;} // soft separation, bounded by wave cap
 for(const o of enemies){if(o===e||!o.arenaMob||o.hp<=0)continue;const xx=e.x-o.x,yy=e.y-o.y,dd=Math.hypot(xx,yy),rr=(e.r+o.r)*.75;if(dd>0&&dd<rr){e.x+=xx/dd*(rr-dd)*dt*3;e.y+=yy/dd*(rr-dd)*dt*3;}}
 if(e.attackIn<=0&&d<(type===1?460:type===3?108:e.r+player.r+16)){e.windup=type===3?.75:type===1?.45:.24;e.aim=Math.atan2(player.y+blood.vy*.35-e.y,player.x+blood.vx*.35-e.x);}}
function updateExpansionHud(){const inZone=player.x>shadowBorder-100&&player.x<whiteBorder;arenaHud.style.display=inZone||arena.state!=='idle'?'block':'none';if(inZone||arena.state!=='idle'){document.getElementById('shadowStatus').textContent=arena.state==='idle'?'THE SHADOW WASTES':`WAVE ${arena.wave||1} · ${arena.state==='rest'?'PREPARE':'SURVIVE'}`;document.getElementById('shadowInfo').textContent=arena.state==='idle'?`Find the altar · Best cleared: ${arena.best}`:arena.state==='rest'?`Next wave in ${Math.ceil(arena.wait)}s · Leave the ring to retreat`:`${enemies.filter(e=>e.arenaMob&&e.hp>0).length} enemies left · Best: ${arena.best}`;}const el=document.getElementById('walletHud');if(el)el.textContent=`◈ ${lootState.coins} coins · ${lootState.materials} materials`;}
const walletEl=document.createElement('div');walletEl.id='walletHud';document.getElementById('stats').appendChild(walletEl);updateExpansionHud();
// Cached fog and terrain adornments; combat art is deliberately inexpensive.
const arenaFog=terrainCanvas(256,128);{const g=arenaFog.getContext('2d'),grad=g.createRadialGradient(128,64,4,128,64,64);grad.addColorStop(0,'#a692c644');grad.addColorStop(.5,'#7e719f25');grad.addColorStop(1,'#17102400');g.save();g.scale(2,1);const h=g.createRadialGradient(64,64,0,64,64,64);h.addColorStop(0,'#8e77bd45');h.addColorStop(.45,'#74658e28');h.addColorStop(1,'#3a2a6200');g.fillStyle=h;g.fillRect(0,0,128,128);g.restore();}
const shadowDecor=Array.from({length:170},(_,i)=>({x:shadowBorder+140+(i*337)%(whiteBorder-shadowBorder-280),y:90+(i*617)%(world.h-180),size:13+i%7*5,a:i*1.91})).filter(o=>Math.hypot(o.x-arena.x,o.y-arena.y)>arena.r+35);
function drawShadowLand(){if(cam.x+W<shadowBorder-180)return;ctx.save();for(const o of shadowDecor){if(o.x<cam.x-100||o.x>cam.x+W+100||o.y<cam.y-130||o.y>cam.y+H+100)continue;ctx.save();ctx.translate(o.x,o.y);ctx.fillStyle='#090614';ctx.beginPath();ctx.ellipse(0,8,o.size*1.3,o.size*.45,0,0,6.283);ctx.fill();ctx.fillStyle='#21172f';ctx.strokeStyle='#674593';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-o.size*.55,0);ctx.lineTo(-o.size*.3,-o.size*.9);ctx.lineTo(Math.sin(o.a)*o.size*.45,-o.size*2.3);ctx.lineTo(o.size*.52,-o.size*.6);ctx.lineTo(o.size*.7,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}if(Math.abs(arena.x-cam.x-W/2)<W/2+arena.r+70&&Math.abs(arena.y-cam.y-H/2)<H/2+arena.r+70){ctx.translate(arena.x,arena.y);ctx.fillStyle='#130c24b8';ctx.beginPath();ctx.arc(0,0,arena.r,0,6.283);ctx.fill();ctx.strokeStyle='#4e326d';ctx.lineWidth=12;ctx.stroke();ctx.strokeStyle=arena.state==='idle'?'#8b6bb6':'#d2a0ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,arena.r-12,0,6.283);ctx.stroke();ctx.setLineDash([12,18]);ctx.beginPath();ctx.arc(0,0,arena.r-25,0,6.283);ctx.stroke();ctx.setLineDash([]);for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*(arena.r-38),y=Math.sin(a)*(arena.r-38);ctx.fillStyle='#38224d';ctx.fillRect(x-7,y-7,14,14);ctx.strokeStyle='#b78be4';ctx.strokeRect(x-7,y-7,14,14);}ctx.strokeStyle='#694996';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,95,0,6.283);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*45,Math.sin(a)*45);ctx.lineTo(Math.cos(a+.39)*85,Math.sin(a+.39)*85);ctx.lineTo(Math.cos(a+.79)*45,Math.sin(a+.79)*45);ctx.stroke();}ctx.textAlign='center';ctx.fillStyle='#cdb4ec';ctx.font='bold 24px Georgia';ctx.fillText('BLACK DEATH ARENA',0,-125);ctx.font='12px Georgia';ctx.fillText(arena.state==='idle'?'TOUCH THE SEAL · PRESS E':'THE VEIL IS OPEN',0,-105);}ctx.restore();}
function drawShadowFog(){if(cam.x+W<shadowBorder-TRANSITION-400||cam.x>whiteBorder+TRANSITION+400)return;ctx.save();for(let i=0;i<12;i++){const x=cam.x+((i*213+state.time*14)%(W+480))-240,y=cam.y+((i*139+Math.sin(state.time*.16+i)*90+H+300)%(H+300))-150;const w=regionWeights(x,y)[3];if(w<.025)continue;ctx.globalAlpha=(worldBloodAmount()>.5?.25:.64)*w;ctx.drawImage(arenaFog,x-200,y-65,400,130);}ctx.restore();}
function drawExpansionObjects(inView){if(inView(merchant.x,merchant.y,100)){ctx.save();ctx.translate(merchant.x,merchant.y);ctx.fillStyle='#170f18';ctx.beginPath();ctx.ellipse(0,12,30,11,0,0,6.283);ctx.fill();ctx.fillStyle='#392c4a';ctx.beginPath();ctx.moveTo(-18,8);ctx.lineTo(-12,-25);ctx.lineTo(0,-42);ctx.lineTo(12,-25);ctx.lineTo(18,8);ctx.closePath();ctx.fill();ctx.strokeStyle='#ba9a61';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#0c0912';ctx.beginPath();ctx.ellipse(0,-19,9,11,0,0,6.283);ctx.fill();ctx.fillStyle='#f4cc80';ctx.fillRect(-5,-21,3,2);ctx.fillRect(3,-21,3,2);ctx.fillStyle='#eacb92';ctx.textAlign='center';ctx.font='bold 11px system-ui';ctx.fillText('VESPER · TRADER',0,-50);ctx.restore();}for(const c of chests){if(!inView(c.x,c.y,42))continue;ctx.save();ctx.translate(c.x,c.y);const col=rarityColors[c.rarity];ctx.fillStyle='#0b0810';ctx.beginPath();ctx.ellipse(0,10,20,8,0,0,6.283);ctx.fill();ctx.fillStyle=chestOpened(c)?'#231a24':'#342137';ctx.fillRect(-15,-3,30,16);ctx.strokeStyle=chestOpened(c)?'#5c4c5b':col;ctx.lineWidth=2;ctx.strokeRect(-15,-3,30,16);ctx.fillStyle=chestOpened(c)?'#201722':'#534062';ctx.beginPath();ctx.moveTo(-15,-3);ctx.lineTo(-12,chestOpened(c)?-17:-12);ctx.lineTo(12,chestOpened(c)?-17:-12);ctx.lineTo(15,-3);ctx.closePath();ctx.fill();ctx.stroke();if(!chestOpened(c)){const guards=chestGuardCount(c);if(guards){ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#e6c696';ctx.fillText('SEALED · '+guards,0,-30);}ctx.fillStyle=col;ctx.fillRect(-3,-4,6,7);ctx.globalAlpha=.55+.3*Math.sin(state.time*2+c.x);ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(4,-17);ctx.lineTo(0,-12);ctx.lineTo(-4,-17);ctx.closePath();ctx.fill();}ctx.restore();}}
function drawArenaMob(e){const t=arenaTypes[e.arenaType],r=e.r,b=Math.sin(state.time*3+e.seed)*3;ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=e.arrival>0?.25+.65*(1-e.arrival/1.4):e.hit>0?.6:1;ctx.fillStyle='#07040b';ctx.beginPath();ctx.ellipse(0,5,r*1.1,r*.55,0,0,6.283);ctx.fill();if(e.windup>0){ctx.strokeStyle='#eeb3ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.arenaType===3?108:r+14,0,6.283);ctx.stroke();}ctx.translate(0,-8+b);ctx.strokeStyle=t.color;ctx.fillStyle='#22152f';ctx.lineWidth=2;if(e.arenaType===0){ctx.rotate(e.face||0);ctx.beginPath();ctx.moveTo(-r*1.35,0);ctx.lineTo(-r*.5,-r*.75);ctx.lineTo(r*.3,-r*.5);ctx.lineTo(r*.7,-r);ctx.lineTo(r*.8,-r*.4);ctx.lineTo(r*1.25,0);ctx.lineTo(r*.45,r*.6);ctx.lineTo(-r*.6,r*.65);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=t.color;ctx.fillRect(r*.55,-r*.3,5,3);}else if(e.arenaType===1){for(let j=0;j<6;j++){const a=j*Math.PI/3+state.time*.5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*r*1.5,Math.sin(a)*r*1.5);ctx.stroke();}ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.65,0);ctx.lineTo(0,r);ctx.lineTo(-r*.65,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=t.color;ctx.fillRect(-3,-3,6,6);}else{ctx.beginPath();ctx.moveTo(0,-r*1.4);ctx.lineTo(r*.85,-r*.5);ctx.lineTo(r*1.05,r*.6);ctx.lineTo(0,r);ctx.lineTo(-r*1.05,r*.6);ctx.lineTo(-r*.85,-r*.5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=t.color;ctx.fillRect(-r*.36,-r*.45,6,3);ctx.fillRect(r*.15,-r*.45,6,3);ctx.beginPath();ctx.moveTo(r*.9,r*.5);ctx.lineTo(r*1.55,-r*.5);ctx.lineTo(r*1.1,-r*1.05);ctx.stroke();if(e.arenaType===2){ctx.strokeStyle='#d487de';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-r*.65,r*.7);ctx.lineTo(-r*1.5,-r*.75);ctx.quadraticCurveTo(-r*1.3,-r*1.7,r*.1,-r*1.45);ctx.stroke();}else{ctx.fillStyle='#35283e';ctx.strokeStyle=t.color;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*r*.6,-r*.6);ctx.lineTo(side*r*1.55,-r*.7);ctx.lineTo(side*r*1.35,r*.55);ctx.lineTo(side*r*.65,r*.45);ctx.closePath();ctx.fill();ctx.stroke();}}}ctx.restore();ctx.fillStyle='#160b20';ctx.fillRect(e.x-r,e.y-r-22,r*2,4);ctx.fillStyle=t.color;ctx.fillRect(e.x-r,e.y-r-22,r*2*clamp(e.hp/e.max,0,1),4);}

// THE PALE EXILE — white ash beyond the Shadow Wastes.
const voidBar=document.getElementById('voidbar'),voidFill=document.getElementById('voidfill'),voidStatus=document.getElementById('voidstatus'),paleHud=document.getElementById('paleHud');
const voidEncounter={state:'dormant',x:11400,y:3540,entity:null,orbit:0,lastAngle:null,outside:0,age:0,phase:1,holes:[],rings:[],nextHole:0,nextPulse:0,flash:0,victories:0,returnIn:0,profile:null};
const voidBusy=()=>voidEncounter.state==='summoning'||voidEncounter.state==='fighting';
function resetVoidOrbit(){voidEncounter.orbit=0;voidEncounter.lastAngle=null;voidEncounter.outside=0;}
// Snapshot real character progression, not missing HP, to avoid rewarding deliberate self-damage.
function voidProfile(){const stats=statTotals(),level=player.level,maxHP=player.max,weapon=player.shotDamage,mastery=skills.reduce((n,k)=>n+k.level-1+k.talents.reduce((a,b)=>a+b,0),0),wins=voidEncounter.victories;
 const base=Math.max(10000,weapon*200+maxHP*20+level*150+mastery*100);
 return {level,maxHP,weapon,mastery,defense:stats.defense||0,hp:Math.round(base*(1+wins*.12)*partyScale(voidEncounter)),damageScale:Math.max(1,maxHP/100)*(1+Math.min(.4,(stats.defense||0)*.008))*(1+Math.min(.35,wins*.035))};}
function voidDamage(dmg,label){if(state.dead||player.inv>0)return;dmg=Math.round(dmg*(voidEncounter.profile?.damageScale||1));hurtPlayer(dmg,.65,11,label,true,'atLeast');}
function beginVoidSummon(){const v=voidEncounter;v.profile=voidProfile();v.state='summoning';v.age=0;v.flash=.75;forEachParticipant(v,()=>{clearControls();player.dash=0;player.inv=4;});setShake(24);gameSfx('summon');toast('THE CIRCLE IS COMPLETE · SOMETHING IS COMING');}
function addVoidHole(x,y,r){const v=voidEncounter;if(v.holes.length>=14)return;v.holes.push(spawnHazard({x:clamp(x,whiteBorder+90,sporeBorder-90),y:clamp(y,90,world.h-90),r,age:0,seed:simRng()*6.283,collapse:false}));}
function updateVoidEncounter(dt){const v=voidEncounter;v.flash=Math.max(0,v.flash-dt*.65);
 if(v.state==='recovering'){
  v.returnIn=Math.max(0,v.returnIn-dt);
  if(v.returnIn===0){v.state='dormant';resetVoidOrbit();if(!frontierEncounter.active&&player.x>=whiteBorder&&player.x<sporeBorder&&Math.hypot(player.x-v.x,player.y-v.y)<850&&!boss.alive&&arena.state==='idle'&&!['summoning','fighting'].includes(ritual.state)&&!['summoning','fighting'].includes(blood.state))beginVoidSummon();else toast('NULL HAS EVOLVED · CIRCLE THE ALTAR TO SUMMON AGAIN');}return;
 }
 if(v.state==='dormant'){
  if(frontierEncounter.active||player.x<whiteBorder||player.x>=sporeBorder||boss.alive||arena.state!=='idle'||['summoning','fighting'].includes(ritual.state)||['summoning','fighting'].includes(blood.state)){if(player.x>=whiteBorder&&Math.hypot(player.x-v.x,player.y-v.y)<240)fightBusyToast();resetVoidOrbit();return;}
  const dx=player.x-v.x,dy=player.y-v.y,d=Math.hypot(dx,dy);
  if(d<105||d>235){v.lastAngle=null;v.outside+=dt;if(v.outside>.65)resetVoidOrbit();return;}
  v.outside=0;const a=Math.atan2(dy,dx);if(v.lastAngle!==null){const delta=Math.atan2(Math.sin(a-v.lastAngle),Math.cos(a-v.lastAngle));if(Math.abs(delta)<.35)v.orbit=clamp(v.orbit+delta,-Math.PI*2,Math.PI*2);else resetVoidOrbit();}v.lastAngle=a;
  if(Math.abs(v.orbit)>=Math.PI*2-.045)beginVoidSummon();return;
 }
 if(v.state==='summoning'){v.age+=dt;player.inv=Math.max(player.inv,.3);if(v.age>=3.2){v.entity={kind:'voidEntity',x:v.x,y:v.y,hp:v.profile.hp,max:v.profile.hp,r:81,hit:0,slow:0,anim:0,spin:0,ai:{state:'combat',returnX:v.x,returnY:v.y}};enemies.push(v.entity);v.state='fighting';v.phase=1;v.nextHole=.6;v.nextPulse=2;v.flash=1;setShake(30);gameSfx('roar');toast('NULL · EVOLUTION '+(v.victories+1));}return;}
 if(v.state!=='fighting')return;
 const e=v.entity;if(!e||e.hp<=0)return;
 if(player.x<whiteBorder-60||player.x>sporeBorder+60){resetVoidFight();toast('NULL WITHDRAWS INTO THE ALTAR');return;}
 const phase=e.hp/e.max<=.30?3:e.hp/e.max<=.65?2:1;
 if(phase!==v.phase){v.phase=phase;v.flash=.85;setShake(22);v.nextHole=.175;gameSfx('roar');toast(phase===2?'NULL · EVENT HORIZON':'NULL · THE LAST SINGULARITY');}
 if((v.nextHole-=dt)<=0){v.nextHole=[0,5.4,4.3,3.3][phase]/2;const p=bloodPredict(.65),a=Math.atan2(player.y-e.y,player.x-e.x)+Math.PI/2;
  addVoidHole(p.x,p.y,phase===3?142:120);addVoidHole(p.x+Math.cos(a)*240,p.y+Math.sin(a)*240,phase===3?142:120);
  if(phase>=2){addVoidHole(p.x-Math.cos(a)*200,p.y-Math.sin(a)*200,108);addVoidHole(p.x+Math.cos(a+1.57)*260,p.y+Math.sin(a+1.57)*260,108);}gameSfx('warning');}
 if((v.nextPulse-=dt)<=0){v.nextPulse=[0,6.2,5.1,4.2][phase]/2;const seed=Math.atan2(player.y-e.y,player.x-e.x);for(let n=0;n<2&&v.rings.length<8;n++)v.rings.push(spawnHazard({x:e.x,y:e.y,age:-n*.64,seed:seed+n*.95,hit:false}));gameSfx('warning');}
 tickVoidHoles(dt,phase);
 tickVoidRings(dt,phase);
 
}
function voidRingRadius(q){return 65+Math.max(0,q.age-1.2)*235;}
function voidRingGap(q){return q.seed+Math.max(0,q.age-1.2)*.44;}
function updateVoidEntity(e,dt){const v=voidEncounter;e.anim=(e.anim||0)+dt*4;e.spin=((e.spin||0)+dt*4*(1.15+(v.phase-1)*.14))%(Math.PI*2);e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,s=(94+v.phase*17)*(e.slow>0?.5:1);if(d>110){e.x=clamp(e.x+dx/d*s*dt,whiteBorder+55,sporeBorder-55);e.y=clamp(e.y+dy/d*s*dt,55,world.h-55);}if(d<e.r+player.r+8)voidDamage(26+v.phase*6,'NULL · THE EMPTY TOUCH');}
function resetVoidFight(){const v=voidEncounter;for(let i=enemies.length-1;i>=0;i--)if(enemies[i].kind==='voidEntity')enemies.splice(i,1);v.state='dormant';v.entity=null;v.holes.length=0;v.rings.length=0;v.flash=0;resetVoidOrbit();}
function finishVoid(e){const v=voidEncounter;v.state='recovering';v.entity=null;v.victories++;v.returnIn=12;v.holes.length=0;v.rings.length=0;v.flash=1;setShake(35);forEachParticipant(e,()=>{bossRelic('void');gainXp(85);grantCurrency('coin',35);grantCurrency('frostCrystal',12);for(let i=0;i<12;i++){const a=i*2.39996;pickups.push({pid:curSlot.id,x:e.x+Math.cos(a)*65,y:e.y+Math.sin(a)*65,type:i<8?'demonCore':'frostCrystal',life:90,bob:i});}});burst(e.x,e.y,'#b7a1ef',40);gameSfx('victory');v.profile=voidProfile();toast('NULL SHATTERED · EVOLUTION '+(v.victories+1)+' · RETURNS IN 12s');}
// Cached singularity art. Rotating accretion rings and animated tendrils are layered on top.
const voidHoleSprite=terrainCanvas(192,192);{const g=voidHoleSprite.getContext('2d'),gr=g.createRadialGradient(96,96,12,96,96,95);gr.addColorStop(0,'#020106');gr.addColorStop(.43,'#020106');gr.addColorStop(.51,'#7654b6');gr.addColorStop(.57,'#e4d8ff');gr.addColorStop(.64,'#48316e');gr.addColorStop(.81,'#22143380');gr.addColorStop(1,'#180d2900');g.fillStyle=gr;g.fillRect(0,0,192,192);}
const voidBody=terrainCanvas(360,420);{const g=voidBody.getContext('2d');g.translate(180,195);g.lineJoin='round';const grad=g.createLinearGradient(-85,-120,100,100);grad.addColorStop(0,'#30243d');grad.addColorStop(.32,'#09070f');grad.addColorStop(.72,'#020204');grad.addColorStop(1,'#23152c');g.fillStyle=grad;g.strokeStyle='#59456c';g.lineWidth=2;g.beginPath();g.moveTo(0,-153);g.bezierCurveTo(-18,-89,-114,-142,-92,-38);g.bezierCurveTo(-165,25,-68,45,-65,133);g.lineTo(-20,90);g.lineTo(10,160);g.lineTo(45,81);g.bezierCurveTo(152,65,88,-41,101,-95);g.lineTo(43,-72);g.closePath();g.fill();g.stroke();for(let i=0;i<26;i++){const a=i*2.39996,r=35+(i*17)%64,x=Math.cos(a)*r,y=Math.sin(a)*r*1.4;g.strokeStyle=i%3?'#2a1b39':'#78618d';g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x*.5+18,y+15,x*.24,y*1.25);g.stroke();}for(let i=0;i<7;i++){const a=i*2.39996,r=42+i*5,x=Math.cos(a)*r,y=Math.sin(a)*r*1.1;g.fillStyle='#08060b';g.beginPath();g.ellipse(x,y,12,5,a,0,6.283);g.fill();g.fillStyle='#e1caff';g.beginPath();g.ellipse(x,y,6,2,a,0,6.283);g.fill();}g.drawImage(voidHoleSprite,-58,-78,116,116);}
function drawVoidEntity(e){const v=voidEncounter,p=v.phase,t=e.anim||0,bob=Math.sin(t*1.8)*8,spin=e.spin||0;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='#110c2044';ctx.beginPath();ctx.ellipse(0,10,128,36,0,0,6.283);ctx.fill();ctx.translate(0,-92-bob);ctx.rotate(spin);ctx.scale(1+(p-1)*.12,1+(p-1)*.12);ctx.globalAlpha=e.hit>0?.72:1;ctx.lineCap='round';for(let i=0;i<12;i++){const a=i*2.39996,w=Math.sin(t*1.4+i),x=Math.cos(a)*(158+(i%4)*15),y=Math.sin(a)*(135+(i%3)*23);ctx.beginPath();ctx.moveTo(Math.cos(a)*34,Math.sin(a)*41);ctx.bezierCurveTo(x*.5+w*49,y*.2,x*.77-w*37,y*.9,x+w*18,y);ctx.strokeStyle='#08060d';ctx.lineWidth=13-i%4*2;ctx.stroke();ctx.strokeStyle='#79628f';ctx.lineWidth=1.4;ctx.stroke();}ctx.drawImage(voidBody,-180,-195);
 // Fragmented chitin crown and impossible hooked arms, independently animated.
 for(let i=0;i<5;i++){const a=-2.65+i*.54,w=Math.sin(t*1.15+i*.9)*.12;ctx.save();ctx.rotate(a+w);ctx.fillStyle='#09060e';ctx.strokeStyle='#79658d';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(58,-13);ctx.bezierCurveTo(104,-28,126,-75,166,-58);ctx.lineTo(146,-30);ctx.lineTo(178,-22);ctx.bezierCurveTo(131,5,110,43,69,16);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#b8a3ce88';ctx.beginPath();ctx.moveTo(81,-9);ctx.quadraticCurveTo(120,-7,152,-39);ctx.stroke();ctx.restore();}
 for(let i=0;i<6;i++){const a=t*.28+i*1.047,rr=181+Math.sin(t+i)*12;ctx.save();ctx.translate(Math.cos(a)*rr,Math.sin(a)*rr*.84);ctx.rotate(a+t*.3);ctx.fillStyle='#10091b';ctx.strokeStyle='#827097';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(6,0);ctx.lineTo(0,16);ctx.lineTo(-6,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
 ctx.save();ctx.rotate(t*.6);ctx.strokeStyle='#b7a3d088';ctx.lineWidth=2;ctx.setLineDash([34,19,6,21]);ctx.beginPath();ctx.ellipse(0,0,165,133,.3,0,6.283);ctx.stroke();ctx.restore();if(p===3){for(let i=0;i<3;i++){const a=t*.7+i*2.094;ctx.drawImage(voidHoleSprite,Math.cos(a)*145-28,Math.sin(a)*110-28,56,56);}}ctx.restore();}
const paleDecor=Array.from({length:155},(_,i)=>({x:whiteBorder+100+(i*317)%(sporeBorder-whiteBorder-200),y:80+(i*587)%(world.h-180),r:12+i%8*4,a:i*2.39996})).filter(o=>Math.hypot(o.x-voidEncounter.x,o.y-voidEncounter.y)>300);
function drawPaleLand(){if(cam.x+W<whiteBorder-TRANSITION||cam.x>sporeBorder+TRANSITION)return;const v=voidEncounter;ctx.save();for(const o of paleDecor){if(o.x<cam.x-80||o.x>cam.x+W+80||o.y<cam.y-150||o.y>cam.y+H+80)continue;ctx.save();ctx.translate(o.x,o.y);ctx.fillStyle='#51536132';ctx.beginPath();ctx.ellipse(10,8,o.r*1.2,o.r*.4,.2,0,6.283);ctx.fill();ctx.fillStyle='#ece9e3';ctx.strokeStyle='#a09ba6';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-o.r*.6,0);ctx.lineTo(-o.r*.22,-o.r*.9);ctx.lineTo(Math.sin(o.a)*o.r*.4,-o.r*2.8);ctx.lineTo(o.r*.48,-o.r*.5);ctx.lineTo(o.r*.65,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
 if(Math.abs(v.x-cam.x-W/2)<W/2+300&&Math.abs(v.y-cam.y-H/2)<H/2+300){ctx.translate(v.x,v.y);ctx.fillStyle='#39344235';ctx.beginPath();ctx.arc(0,0,240,0,6.283);ctx.fill();ctx.strokeStyle='#60566c';ctx.lineWidth=2;ctx.setLineDash([5,10]);ctx.beginPath();ctx.arc(0,0,105,0,6.283);ctx.arc(0,0,235,0,6.283);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#383040';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,170,0,6.283);ctx.stroke();if(v.state==='dormant'&&Math.abs(v.orbit)>.01){ctx.strokeStyle='#9c51db';ctx.lineWidth=7;const a=v.lastAngle??0;ctx.beginPath();ctx.arc(0,0,170,a-v.orbit,a,v.orbit<0);ctx.stroke();}for(let i=0;i<12;i++){const a=i*6.283/12;ctx.save();ctx.rotate(a);ctx.fillStyle='#29232e';ctx.fillRect(165,-5,10,10);ctx.restore();}ctx.fillStyle='#0b0910';ctx.beginPath();ctx.ellipse(0,0,64,42,0,0,6.283);ctx.fill();ctx.fillStyle='#23182d';ctx.strokeStyle='#87718f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-45,6);ctx.lineTo(-28,-35);ctx.lineTo(0,-62);ctx.lineTo(28,-35);ctx.lineTo(45,6);ctx.lineTo(0,27);ctx.closePath();ctx.fill();ctx.stroke();ctx.drawImage(voidHoleSprite,-32,-57,64,64);ctx.textAlign='center';ctx.fillStyle='#302538';ctx.font='bold 20px Georgia';ctx.fillText('THE BLACK ALTAR',0,-255);ctx.font='bold 12px system-ui';ctx.fillText(v.state==='recovering'?'NULL REFORMS · '+Math.ceil(v.returnIn)+'s':v.state==='dormant'?'WALK ONE FULL CIRCLE AROUND THE ALTAR':'THE VOID IS OPEN',0,-235);}
 ctx.restore();}
function drawVoidHazards(){const v=voidEncounter;ctx.save();for(const h of v.holes){if(h.x+h.r*2.4<cam.x||h.x-h.r*2.4>cam.x+W||h.y+h.r*2.4<cam.y||h.y-h.r*2.4>cam.y+H)continue;ctx.save();ctx.translate(h.x,h.y);const live=h.age>=1.5,collapse=h.age>=6.8;ctx.strokeStyle=live?'#3c2b5770':'#684e83';ctx.lineWidth=2;ctx.setLineDash([8,12]);ctx.beginPath();ctx.arc(0,0,h.r*2.25,0,6.283);ctx.stroke();ctx.setLineDash([]);if(!live){ctx.fillStyle='#160a2920';ctx.beginPath();ctx.arc(0,0,h.r,0,6.283);ctx.fill();ctx.strokeStyle='#4d2b74';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,h.r,-Math.PI/2,-Math.PI/2+6.283*h.age/1.5);ctx.stroke();}else{const r=h.r*(collapse?1.35:1);ctx.globalAlpha=collapse?Math.max(0,1-(h.age-6.8)/.4):1;ctx.drawImage(voidHoleSprite,-r,-r,r*2,r*2);for(let i=0;i<3;i++){ctx.strokeStyle=i===0?'#21172d':'#8b65bc';ctx.lineWidth=i===0?6:2;ctx.beginPath();ctx.ellipse(0,0,r*(.72+i*.13),r*(.29+i*.2),state.time*4*(i%2?-1:1)+h.seed+i,0,5.2);ctx.stroke();}ctx.fillStyle='#050309';ctx.beginPath();ctx.arc(0,0,h.r*.48,0,6.283);ctx.fill();}ctx.restore();}
 for(const q of v.rings){if(q.age<0)continue;const r=voidRingRadius(q),a=voidRingGap(q);ctx.strokeStyle=q.age<1.2?'#57406b':'#231332aa';ctx.lineWidth=q.age<1.2?4:38;ctx.beginPath();ctx.arc(q.x,q.y,r,a+.49,a+Math.PI-.49);ctx.moveTo(q.x+Math.cos(a+Math.PI+.49)*r,q.y+Math.sin(a+Math.PI+.49)*r);ctx.arc(q.x,q.y,r,a+Math.PI+.49,a+6.283-.49);ctx.stroke();ctx.strokeStyle='#b597d3';ctx.lineWidth=2;ctx.stroke();}ctx.restore();}
function drawWhiteAsh(){/* unified weather below blends ash across the border */}
function drawVoidScreen(){const v=voidEncounter;if(!voidBusy()&&v.flash<=0)return;ctx.save();if(v.state==='summoning'){ctx.fillStyle=`rgba(8,4,18,${.24+v.age*.15})`;ctx.fillRect(0,0,W,H);const r=Math.min(W,H)*(.12+v.age*.08);ctx.drawImage(voidHoleSprite,W/2-r,H/2-r,r*2,r*2);ctx.fillStyle='#f3eaff';ctx.textAlign='center';ctx.font=`bold ${Math.min(40,W*.06)}px Georgia`;ctx.fillText('N U L L',W/2,H*.20);ctx.font='13px system-ui';ctx.fillText('THE THING BETWEEN WORLDS',W/2,H*.20+25);}else if(v.flash>0){ctx.fillStyle=`rgba(38,13,62,${v.flash*.24})`;ctx.fillRect(0,0,W,H);}ctx.restore();}
function updatePaleHud(){const v=voidEncounter;const show=player.x>=whiteBorder&&player.x<sporeBorder;paleHud.style.display=show?'block':'none';if(!show)return;document.getElementById('paleInfo').textContent=v.state==='dormant'?'Circle the black altar · '+Math.min(100,Math.round(Math.abs(v.orbit)/6.238*100))+'%':v.state==='recovering'?'Evolution '+(v.victories+1)+' · '+Math.ceil(v.returnIn)+'s · '+v.profile.hp.toLocaleString()+' HP':v.state==='summoning'?'The circle is complete':'Escape the gravity wells · Dodge the rings';}

// Test/debug hook: fingerprint of the generated world (rocks, trees, chests, terrain seed).

// ---- Client presentation layer --------------------------------------------------------------------------
// Applies simulation events, runs visual-only effects and renders the HUD from the state.
// Nothing here may change gameplay state.
function flushEvents(){if(NET.role==='host')for(const e of simEvents)NET.outEvents.push(compact(e));for(let i=0;i<simEvents.length;i++)applyEvent(simEvents[i]);simEvents.length=0;}
// Screen shake, panels and death/respawn screens only apply to the local player's own events.
const LOCAL_ONLY_EVENTS=new Set(['shake','ui','death','respawn','voiceStop']);
function applyEvent(e){if(e.type==='clearInput'){clearInput(slotById(e.pid)||localSlot);return;}if(!eventVisibleTo(e,localSlot))return;switch(e.type){
 case 'toast':showToast(e.text);break;
 case 'sfx':if(e.name==='bloodScreech')playBloodScreech();else playSfx(e.name);break;
 case 'voice':playBloodVoiceNow(e.i);break;
 case 'natureVoice':playNatureVoice(e.i);break;
 case 'voiceStop':if(bloodVoiceSource){try{bloodVoiceSource.stop()}catch(_){}bloodVoiceSource=null;}break;
 case 'burst':spawnBurst(e.x,e.y,e.color,e.n);break;
 case 'damageNumber':damageNumbers.push(e.n);break;
 case 'bloodArc':bloodArcFx.push({...e.fx,jitter:Math.random()*99});break;
 case 'shake':shake=e.mode==='atLeast'?Math.max(shake,e.v):e.v;break;
 case 'ui':applyUiChange(e.what);break;
 case 'death':onDeath();break;
 case 'victory':showEndScreen(true);break;
 case 'respawn':onRespawn();break;
}}
function applyUiChange(what){
 if(what==='bag')renderBag();else if(what==='gear')renderGear();else if(what==='skills')updateSkillHud();
 else if(what==='hideTooltip')itemHoverTip.style.display='none';
 else if(what==='openShop'){renderShop();merchantPanel.style.display='grid';}
 else if(what==='shop')renderShop();
 else if(what==='closeShop')merchantPanel.style.display='none';
 else if(what==='talents')renderTalents();
 else if(what==='openTalents'){renderTalents();document.getElementById('talents').style.display='grid';document.getElementById('talentpoints').textContent+=slots.length===1?' · GAME PAUSED':' · ONLINE WORLD CONTINUES';}
 else if(what==='closeTalents')document.getElementById('talents').style.display='none';
 else if(what==='frontRefresh'&&frontTab)renderFrontPanel();else if(what==='frontClose')closeFrontPanel(false);
}
function onDeath(){closeFrontPanel(false);activePanel=null;document.getElementById('hptext').textContent=`0 / ${player.max}`;document.getElementById('health').style.width='0%';document.getElementById('hint').classList.remove('show');document.getElementById('toast').classList.remove('show');document.getElementById('hud').style.visibility='';for(const id of ['bagPanel','characterPanel','talents'])document.getElementById(id).style.display='none';itemHoverTip.style.display='none';}
function onRespawn(){particles.length=0;damageNumbers.length=0;bloodArcFx.length=0;activePanel=null;merchantPanel.style.display='none';document.getElementById('overlay').style.display='none';hudNextAt=0;}
// Visual-only effects that used to run inside update().
function updateEffects(dt){
 if(state.talentsPaused)return;
 if(!state.dead){
  lightningFlash=Math.max(0,lightningFlash-dt*2.2);lightningTimer-=dt;
  if(state.started&&lightningTimer<=0){lightningFlash=.95;lightningForkSeed=Math.random()*9999;lightningTimer=2.8+Math.random()*5.2;playSfx('thunder');}
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)document.getElementById('toast').classList.remove('show')}
 }
 if(!state.started||state.dead||state.won)return;
 for(let i=damageNumbers.length-1;i>=0;i--){const n=damageNumbers[i];n.life-=dt;n.y+=n.vy*dt;n.vy*=.94;n.flash=Math.max(0,n.flash-dt);if(n.life<=0)damageNumbers.splice(i,1)}
 for(let i=bloodArcFx.length-1;i>=0;i--){bloodArcFx[i].life-=dt;if(bloodArcFx[i].life<=0)bloodArcFx.splice(i,1)}
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.08,dt);p.vy*=Math.pow(.08,dt);p.life-=dt}
 for(let i=particles.length-1;i>=0;i--)if(particles[i].life<=0)particles.splice(i,1);
}
// The whole HUD is derived from the state, ~10 times per second.
let hudNextAt=0;
function renderHud(){
 const now=performance.now();if(now<hudNextAt)return;hudNextAt=now+100;
 renderPartyFrames();updateDungeonHud();
 document.getElementById('hud').style.visibility=blood.state==='summoning'?'hidden':'';
 if(count()>0||boss.alive||boss.hp===0)sayQuest(); // keep the intro text until the quest progresses
 const bossbar=document.getElementById('bossbar');bossbar.style.display=boss.alive?'block':'none';
 // Blood God Amathis.
 const be=blood.state==='fighting'&&blood.entity;bloodBar.style.display=be?'block':'none';
 if(be){const e=blood.entity;bloodFill.style.width=(100*e.hp/e.max)+'%';bloodPhase.textContent=['','I · THE BLOOD COVENANT','II · THE FRACTURED GOD','III · THE ENDLESS REFLECTION','IV · ALL IS BLOOD'][blood.phase]+` · ${Math.ceil(e.hp).toLocaleString()} / ${e.max.toLocaleString()} HP · ${enemies.filter(x=>x.kind==='bloodMirror'&&x.hp>0).length} MIRRORS`;}
 // N'Zhaloth and the ritual counter.
 const he=ritual.state==='fighting'&&ritual.entity;horrorBar.style.display=he?'block':'none';
 if(he){const e=ritual.entity;horrorFill.style.width=(e.hp/e.max*100)+'%';horrorPhase.textContent=['','I · THE AWAKENING','II · THE THOUSAND EYES','III · THE END OF ALL THINGS'][e.phase];}
 ritualCount.textContent=ritual.state==='summoning'?'The seal is broken…':ritual.state==='fighting'?'N’Zhaloth has emerged':ritual.state==='defeated'?'The God Beneath is banished':state.time<state.ritualRetryAt?'The God Beneath will return':`Dogmonkeys slain: ${ritual.kills} / 10`;
 // NULL.
 const v=voidEncounter,ve=v.state==='fighting'&&v.entity;voidBar.style.display=ve?'block':'none';
 if(ve){const e=v.entity;voidFill.style.width=100*e.hp/e.max+'%';voidStatus.textContent=['','I · THE FACELESS','II · EVENT HORIZON','III · REALITY ENDS'][v.phase]+' · '+Math.ceil(e.hp).toLocaleString()+' / '+e.max.toLocaleString()+' HP · EVO '+(v.victories+1);}
 if(state.downed){document.getElementById('hptext').textContent=`0 / ${player.max}`;document.getElementById('health').style.width='0%';document.getElementById('hint').classList.remove('show');}
 if(!state.started||state.dead||state.won||state.talentsPaused)return;
 // Player stats, interaction hint, Rift Warden bar (moved from the end of update()).
 let nearestShard=shards.find(s=>!s.got&&Math.hypot(player.x-s.x,player.y-s.y)<68);
 const nearbyCow=cows.find(c=>c.hp>0&&Math.hypot(player.x-c.x,player.y-c.y)<82);const nearbyNpc=npcs.find(n=>Math.hypot(player.x-n.x,player.y-n.y)<72);near=nearestShard?'Press E to claim the Ember Shard':nearbyNpc?`Press E to talk to ${nearbyNpc.name}`:nearbyCow?'Press E to greet the cow':Math.hypot(player.x-shrine.x,player.y-shrine.y)<78?'Press E at the shrine':'';
 near=dungeonHint()||(dungeonInside(player.x,player.y)?'':frontierHint()||expansionHint()||near);updateExpansionHud();updatePaleHud();updateFrontierHud();updateDungeonHud();
 document.getElementById('hint').textContent=near;document.getElementById('hint').classList.toggle('show',!!near);
 document.getElementById('hptext').textContent=`${Math.ceil(player.hp)} / ${player.max}`;document.getElementById('health').style.width=(100*player.hp/player.max)+'%';document.getElementById('enText').textContent=Math.floor(player.energy)+'%';const emberLabel=document.getElementById('emberLabel');emberLabel.textContent=player.emberRegenBuff>0?`EMBER +20% · ${Math.ceil(player.emberRegenBuff)}s`:'EMBER CHARGE';emberLabel.style.color=player.emberRegenBuff>0?'#a5ffb9':'';document.getElementById('energy').style.width=player.energy+'%';document.getElementById('levelText').textContent=player.level;document.getElementById('xpText').textContent=`${player.xp} / ${player.nextXp} XP`;document.getElementById('xpbar').style.width=(player.xp/player.nextXp*100)+'%';
 if(boss.alive){document.getElementById('bossfill').style.width=(boss.hp/boss.max*100)+'%';document.getElementById('bosstext').textContent=Math.ceil(boss.hp/boss.max*100)+'%'}
}
// ---- Shattered Frontiers: shared host simulation, private player progression ----
const frontierSites=[
 {id:'spore',x:14150,y:3200,name:'The Lantern Cathedral',color:'#61f3b5',title:'Sporefall',mob:'Mycelial Wraith',hp:84,damage:15,speed:112,material:'hide'},
 {id:'glass',x:16800,y:5350,name:'The Mirror of Noon',color:'#ffca80',title:'Prism Storm',mob:'Glass Seraph',hp:110,damage:20,speed:95,material:'frostCrystal'},
 {id:'cinder',x:4250,y:7600,name:'The Furnace Crown',color:'#ff764d',title:'The Ashen Hunt',mob:'Cinder Revenant',hp:130,damage:23,speed:125,material:'bone'}
];
const waypoints=[{id:'home',name:'Starting clearing',x:respawnPoint.x,y:respawnPoint.y},{id:'plains',name:'Sunlit Plains',x:700,y:3000},{id:'forest',name:'Drowned Hollow',x:5400,y:3900},{id:'abyss',name:'Crimson-Frost Abyss',x:3250,y:650},{id:'shadow',name:'Black Death Arena',x:arena.x-650,y:arena.y},{id:'pale',name:'Pale Exile',x:11050,y:3540},...frontierSites.map(s=>({id:s.id,name:s.name,x:s.x-150,y:s.y+150}))];
for(const w of waypoints){const x=w.x,y=w.y;for(let i=0;i<50;i++){const a=i*2.39996,r=Math.sqrt(i)*24,nx=x+Math.cos(a)*r,ny=y+Math.sin(a)*r;if(!collides(nx,ny,35)){w.x=nx;w.y=ny;break;}}}
const frontWorldRng=createRng(deriveSeed(worldSeed,'frontier-world')),frontArtRng=createRng(deriveSeed(worldSeed,'frontier-art'));
const frontierEncounter={active:false,site:null,wave:0,mode:'rest',timer:0,kills:0,hazardIn:6,starfall:null,starfallIn:85};
const frontierHazards=[];
function newProgress(){return {discoveries:[],visited:['forest'],waypoints:['home'],events:{spore:0,glass:0,cinder:0},chests:0,claimed:[],starfalls:0,bosses:[],voidWins:0,arenaBest:0};}
function progress(){return curSlot?.progress||newProgress();}
function discoverRegion(){const r=regionAt(player.x,player.y),p=progress();if(!p.visited.includes(r.id)){p.visited.push(r.id);gainXp(3);toast('REGION DISCOVERED · '+r.name.toUpperCase());uiChanged('bag');}}
function criticalDamage(d){return simRng()<Math.min(.65,Math.max(0,statTotals().crit/100))?d*1.6:d;}
function reduceIncoming(d){return d*(player.guardUntil>state.time?.78:1)*100/(100+Math.max(0,statTotals().defense)*2);}
function legendaryRegen(){return Math.min(.24,Object.values(gear).filter(it=>it?.rarity==='Legendary').length*.04);}
const namedRelics={warden:{equipSlot:'offhand',name:'Beaconheart',icon:'◈',stats:{vitality:12,attack:4,defense:8},rarity:'Rare'},horror:{equipSlot:'head',name:'Crown of the Thousand Eyes',icon:'◉',stats:{vitality:14,attack:6,crit:8},rarity:'Epic'},blood:{equipSlot:'chest',name:'Amathis’s Crimson Mantle',icon:'⬟',stats:{vitality:18,attack:8,defense:7},rarity:'Legendary'},void:{equipSlot:'mainhand',name:'Singularity Edge',icon:'⚔',stats:{attack:20,haste:9},rarity:'Legendary'}};
function bossRelic(id){const p=progress(),base=namedRelics[id];if(id==='void')p.voidWins++;if(p.bosses.includes(id)&&id!=='void')return;if(!p.bosses.includes(id))p.bosses.push(id);const it=addRelic(base,base.rarity);it.name=base.name;it.set='Covenant of the Abyss';it.lore='A unique relic claimed from a world boss.';uiChanged('bag');}
function finishWarden(){if(boss.defeated)return;boss.hp=0;boss.alive=false;boss.defeated=true;forEachParticipant(boss,()=>{bossRelic('warden');gainXp(8);toast('RIFT WARDEN DEFEATED · THE WORLD REMAINS OPEN');});gameSfx('victory');}
function hitWarden(d,i){if(!boss.alive)return;const dealt=Math.min(boss.hp,criticalDamage(d));boss.hp-=dealt;boss.hit=.16;gainSkillXp(i,2);addDamageNumber({x:boss.x,y:boss.y-45,text:String(Math.round(dealt)),life:.62,max:.62,vy:-42,flash:.12});if(boss.hp<=0)finishWarden();}
function usePotion(i){if(!state.started||state.dead||!Number.isInteger(i)||bag[i]?.id!=='item_potion_001'||player.hp>=player.max)return;player.hp=Math.min(player.max,player.hp+30);bag.splice(i,1);uiChanged('bag');gameSfx('heal');}
const frontQuests=[{id:'verdant',name:'Heart of the Wild',desc:'Complete the Verdant Covenant dungeon (level 25–30).',goal:1,value:()=>+progress().bosses.includes('verdant'),xp:80,coins:40},{id:'explore',name:'A World Beyond the Hollow',desc:'Discover all eight regions.',goal:8,value:()=>progress().visited.length,xp:16,coins:12},{id:'treasure',name:'The Gilded Path',desc:'Open eight treasure chests.',goal:8,value:()=>progress().chests,xp:10,coins:12},{id:'warden',name:'A Beacon Rekindled',desc:'Defeat the Rift Warden.',goal:1,value:()=>+progress().bosses.includes('warden'),xp:15,coins:15},{id:'god',name:'Blood and Silence',desc:'Defeat Amathis and N’Zhaloth.',goal:2,value:()=>+progress().bosses.includes('blood')+ +progress().bosses.includes('horror'),xp:35,coins:25},{id:'arena',name:'Black Death Champion',desc:'Clear arena wave five.',goal:5,value:()=>progress().arenaBest,xp:25,coins:20},...frontierSites.map(s=>({id:s.id,name:s.title,desc:'Complete '+s.name+'.',goal:1,value:()=>progress().events[s.id],xp:22,coins:16})),{id:'starfall',name:'Fragments of the Falling Sky',desc:'Complete three Starfalls.',goal:3,value:()=>progress().starfalls,xp:24,coins:20},{id:'null',name:'Beyond the Event Horizon',desc:'Defeat NULL three times.',goal:3,value:()=>progress().voidWins,xp:65,coins:40},{id:'relic8',name:'Echoes of a Broken World',desc:'Discover eight ancient landmarks with E.',goal:8,value:()=>discovered().length,xp:24,coins:18},{id:'relic24',name:'Chronicler of the Expanse',desc:'Discover all 24 ancient landmarks.',goal:24,value:()=>discovered().length,xp:60,coins:40},{id:'roads',name:'Beyond the Long Road',desc:'Attune 18 waypoints.',goal:18,value:()=>progress().waypoints.length,xp:35,coins:24},...regions.map(r=>({id:'survey-'+r.id,name:r.name+' · Survey',desc:'Discover the three relics in this region.',goal:3,value:()=>discovered().filter(id=>id.startsWith(r.id+'-')).length,xp:12,coins:9}))];
function encounterActive(){return dungeon.active||boss.alive||arena.state!=='idle'||voidBusy()||['summoning','fighting'].includes(blood.state)||['summoning','fighting'].includes(ritual.state)||frontierEncounter.active;}
function safeTravel(){return !dungeonInside(player.x,player.y)&&state.started&&!state.dead&&!encounterActive()&&!enemies.some(e=>e.hp>0&&e.ai?.state==='combat'&&Math.hypot(e.x-player.x,e.y-player.y)<500);}
function atForge(){return safeTravel()&&waypoints.some(w=>progress().waypoints.includes(w.id)&&Math.hypot(w.x-player.x,w.y-player.y)<140);}
function frontierHint(){const o=discoveryNear();if(o)return 'E · '+(discovered().includes(o.id)?'READ ':'DISCOVER ')+o.name;const r=frontierEncounter.starfall;if(r?.fragments.some(f=>!f.got&&Math.hypot(f.x-player.x,f.y-player.y)<65))return 'E · CLAIM STARFALL FRAGMENT';const w=waypoints.find(w=>Math.hypot(w.x-player.x,w.y-player.y)<58);if(w)return progress().waypoints.includes(w.id)?'G · ATLAS / F · FORGE':'E · ATTUNE '+w.name;const site=frontierSites.find(s=>Math.hypot(s.x-player.x,s.y-player.y)<85);if(site&&!frontierEncounter.active)return 'E · BEGIN '+site.title.toUpperCase();return '';}
function frontierInteract(){if(discoveryInteract())return true;const f=frontierEncounter,r=f.starfall;if(r){const part=r.fragments.find(x=>!x.got&&Math.hypot(x.x-player.x,x.y-player.y)<65);if(part){part.got=true;burst(part.x,part.y,'#bde6ff',12);if(r.fragments.every(x=>x.got)){forEachParticipant(part,()=>{progress().starfalls++;grantCurrency('coin',8);grantCurrency('frostCrystal',2);gainXp(9);});f.starfall=null;f.starfallIn=95+simRng()*70;toast('STARFALL COMPLETE');}else toast('STARFALL FRAGMENT CLAIMED');return true;}}
 const w=waypoints.find(w=>Math.hypot(w.x-player.x,w.y-player.y)<58&&!progress().waypoints.includes(w.id));if(w){progress().waypoints.push(w.id);toast('WAYPOINT ATTUNED · '+w.name);return true;}const site=frontierSites.find(s=>Math.hypot(s.x-player.x,s.y-player.y)<85);if(site){if(!safeTravel()){toast('FINISH THE ACTIVE ENCOUNTER FIRST');return true;}Object.assign(f,{active:true,site:site.id,wave:0,mode:'rest',timer:2,kills:0,hazardIn:6});toast(site.title.toUpperCase()+' · THE SEAL OPENS');gameSfx('wave');return true;}return false;}
function resetFrontierEvent(){Object.assign(frontierEncounter,{active:false,site:null,wave:0,mode:'rest',starfall:null,starfallIn:85});frontierHazards.length=0;for(let i=enemies.length-1;i>=0;i--)if(enemies[i].frontierMob&&!enemies[i].wild)enemies.splice(i,1);for(let i=enemyShots.length-1;i>=0;i--)if(enemyShots[i].frontierShot)enemyShots.splice(i,1);}
function frontierKill(e){gainXp(e.xpReward||2);spawnLoot(e);if(!e.wild)frontierEncounter.kills++;}
function newFrontMob(s,x,y,hp,extra={}){return {kind:'frontier_'+s.id,frontierMob:true,site:s.id,x,y,hp,max:hp,r:22,speed:s.speed,damage:s.damage,xpReward:3,arrival:1.6,attackIn:1.6,windup:0,hit:0,slow:0,seed:0,ai:{state:'combat',returnX:x,returnY:y},...extra};}
function spawnFrontierWave(f,s){f.wave++;f.mode='fight';const n=4+f.wave*2,scale=Math.max(1,1+(player.level-1)*.065)*(1+(f.wave-1)*.42)*partyScale(s);for(let i=0;i<n;i++){const a=i*6.283/n+simRng()*.3,r=270+simRng()*95;enemies.push(newFrontMob(s,s.x+Math.cos(a)*r,s.y+Math.sin(a)*r,Math.round(s.hp*scale),{r:20+i%3*3,speed:s.speed*(1+f.wave*.05),damage:Math.round(s.damage*(1+(player.level-1)*.025)),xpReward:2+f.wave,seed:a}));}toast(s.title.toUpperCase()+' · WAVE '+f.wave+'/3');gameSfx('wave');}
function updateFrontierMob(e,dt){const s=frontierSites.find(s=>s.id===e.site),dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx),ranged=e.site==='glass';if(e.wild&&d>500){e.ai.state='idle';const hx=e.homeX-e.x,hy=e.homeY-e.y,hd=Math.hypot(hx,hy);if(hd>8&&d<1600)moveEntity(e,hx/hd*e.speed*dt,hy/hd*e.speed*dt);return;}e.ai.state='combat';e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);e.arrival=Math.max(0,e.arrival-dt);if(e.arrival>0)return;e.attackIn-=dt;if(e.windup>0){e.windup=Math.max(0,e.windup-dt);if(!e.windup){if(ranged){for(let j=-1;j<=1;j++){const t=e.aim+j*.22;if(enemyShots.length<150)enemyShots.push(spawnHazard({x:e.x,y:e.y,vx:Math.cos(t)*280,vy:Math.sin(t)*280,life:2.2,r:8,damage:e.damage,frontierShot:true}));}}else if(d<(e.site==='cinder'?110:68)&&player.inv<=0)hurtPlayer(e.damage,.64,8,s.mob);e.attackIn=1.6;burst(e.x,e.y,s.color,8);}return;}const desired=ranged?240:48,step=e.speed*dt*(e.slow>0?.48:1)*(d<desired&&ranged?-.65:1);if(d>desired||ranged&&d<175){const ang=a+Math.sin(state.time*2+e.seed)*.23;moveEntity(e,Math.cos(ang)*step,Math.sin(ang)*step);}if(e.attackIn<=0&&d<(ranged?520:e.site==='cinder'?104:65)){e.windup=.65;e.aim=a;}}
function tickFrontierHazards(dt){for(let i=frontierHazards.length-1;i>=0;i--){const h=frontierHazards[i];h.age+=dt;if(h.age>=1.1&&h.age<1.6){forEachHittable(()=>{if(player.inv<=0&&Math.hypot(player.x-h.x,player.y-h.y)<h.r+player.r&&hitOnce(h))hurtPlayer(h.damage,.65,10,'FRONTIER RUPTURE');});h.hit=true;}if(h.age>=1.6)frontierHazards.splice(i,1);}}
function updateFrontiers(dt){const f=frontierEncounter;if(f.starfall){f.starfall.left-=dt;if(f.starfall.left<=0){f.starfall=null;f.starfallIn=75+simRng()*65;}}else if(!encounterActive()&&(f.starfallIn-=dt)<=0){const slot=pickAlive();if(slot)asPlayer(slot,()=>{const fragments=[],r=regionAt(player.x,player.y).id;for(let i=0;i<3;i++)for(let j=0;j<30;j++){const a=simRng()*6.283,rad=130+simRng()*370,x=clamp(player.x+Math.cos(a)*rad,50,world.w-50),y=clamp(player.y+Math.sin(a)*rad,50,world.h-50);if(regionAt(x,y).id!==r||collides(x,y,28)||fragments.some(p=>Math.hypot(p.x-x,p.y-y)<125))continue;fragments.push({x,y,got:false});break;}if(fragments.length===3){f.starfall={left:50,fragments};toast('STARFALL · THREE FRAGMENTS HAVE LANDED NEARBY');}else f.starfallIn=25;});}
 if(!f.active)return;const s=frontierSites.find(s=>s.id===f.site),slot=nearestAlive(s);if(!slot||Math.hypot(slot.avatar.x-s.x,slot.avatar.y-s.y)>600||boss.alive||voidBusy()||arena.state!=='idle'||['summoning','fighting'].includes(blood.state)||['summoning','fighting'].includes(ritual.state)){resetFrontierEvent();return;}asPlayer(slot,()=>{if(f.mode==='rest'){if((f.timer-=dt)<=0)spawnFrontierWave(f,s);}else{if((f.hazardIn-=dt)<=0){f.hazardIn=5+simRng()*3;for(let i=0;i<3;i++){const a=simRng()*6.283,r=i*85;frontierHazards.push(spawnHazard({x:player.x+Math.cos(a)*r,y:player.y+Math.sin(a)*r,r:s.id==='cinder'?85:60,age:0,hit:false,color:s.color,damage:s.damage+5}));}}if(!enemies.some(e=>e.frontierMob&&!e.wild&&e.hp>0)){if(f.wave>=3){forEachParticipant(s,()=>{progress().events[s.id]++;gainXp(20);grantCurrency('coin',16);grantCurrency(s.material,5);addRelic(equipmentBases[Math.floor(simRng()*equipmentBases.length)],'Epic');toast(s.title.toUpperCase()+' · EXPEDITION COMPLETE');});resetFrontierEvent();}else{f.mode='rest';f.timer=4;frontierHazards.length=0;}}}});tickFrontierHazards(dt);}
// deterministic additional guardians and chests, built identically by every peer
const legacySites={spore:{x:11920,y:2250},glass:{x:13850,y:3700},cinder:{x:4250,y:5750}};
for(const site of frontierSites){const old=legacySites[site.id];for(let i=0;i<8;i++){frontWorldRng();}for(let i=0;i<9;i++){const a=i*2.39996,r=550+frontWorldRng()*500,x=clamp(old.x+Math.cos(a)*r,100,14700),y=clamp(old.y+Math.sin(a)*r,100,6700);if(legacyRegion(x,y)===site.id&&!collides(x,y,30))chests.push({x,y,rarity:rollRarity(frontWorldRng),opened:false});}}
for(const c of chests)migrateChest(c);
// Regional discovery and wilderness generation uses a separate seed; gameplay RNG remains untouched.
const loreRng=createRng(deriveSeed(worldSeed,'deep-wilderness-v2'));
const regionBounds=[[100,1700,ABYSS_BORDER+100,southBorder],[1800,shadowBorder,ABYSS_BORDER+100,southBorder],[100,shadowBorder,80,ABYSS_BORDER-80],[shadowBorder,whiteBorder,100,world.h-100],[whiteBorder,sporeBorder,100,world.h-100],[sporeBorder,glassBorder,100,world.h-100],[glassBorder,world.w,100,world.h-100],[100,shadowBorder,southBorder,world.h-100]];
const loreNames=[['The Shepherd’s Bell','The Broken Sundial','The Last Orchard'],['The Weeping Gate','The Drowned Archive','The Lantern Grave'],['The Frozen Pyre','The Choir of Embers','The Red Reliquary'],['The Silent Observatory','The Ebon Bell','The Forgotten Watch'],['The Ashen Pilgrim','The Unwritten Epitaph','The Ivory Well'],['The Sleeping Bloom','The Spore Oracle','The Root of Dreams'],['The Singing Obelisk','The Glass Ossuary','The Hourglass Tomb'],['The Cinder Throne','The Furnace Shrine','The Charred Crown']];
const loreText=[['A bell sounds beneath the wind. Shepherds rang it when the Rift first opened.','A broken dial conceals a supply cache from the old harvest.','The last orchard still bears fruit beneath the storm.'],['Water pools around the gate. The Hollow remembers a city swallowed by rain.','A sealed ledger records names of those who vanished into the flood.','A lantern burns for the drowned; its warmth restores the living.'],['Embers freeze in midair; the old rift still whispers through the stone.','A choir of bound embers guards the last tribute of its order.','The reliquary radiates a warmth untouched by the abyss.'],['A shadow moves without a body. Sentinels once watched the edge of reality here.','The bell rings without sound; its plinth holds their hidden payment.','A silent sentinel offers shelter from the dark.'],['White ash settles on a monument whose name has been erased from history.','An unwritten epitaph reveals a hollow of buried crystal.','The ivory well reflects a sky that no longer exists.'],['The roots pulse with a slow, living rhythm. The bloom dreams of a different world.','A luminous oracle has grown over a forgotten traveler’s supplies.','Warm spores gather around the root, mending flesh and spirit.'],['A thousand reflections sing inside the fractured monument.','Glass bones cradle the relics of an ancient procession.','The hourglass holds an instant of perfect stillness.'],['Heat rises through the cracked throne of a forgotten king.','A shrine of cooling obsidian conceals the forge’s last offerings.','The charred crown casts a gentle warmth in the burning wastes.']];
const discoveries=[],wildDecor=[];
function worldClear(x,y,pad=180){return !collides(x,y,30)&&Math.hypot(x-respawnPoint.x,y-respawnPoint.y)>300&&Math.hypot(x-startingBloodAltar.x,y-startingBloodAltar.y)>250&&Math.hypot(x-arena.x,y-arena.y)>arena.r+pad&&Math.hypot(x-voidEncounter.x,y-voidEncounter.y)>360+pad&&!frontierSites.some(t=>Math.hypot(x-t.x,y-t.y)<470+pad)&&!waypoints.some(t=>Math.hypot(x-t.x,y-t.y)<pad)&&!discoveries.some(t=>Math.hypot(x-t.x,y-t.y)<pad)&&!chests.some(t=>Math.hypot(x-t.x,y-t.y)<80);}
for(let r=0;r<regions.length;r++){const reg=regions[r],b=regionBounds[r];const point=()=>({x:b[0]+70+loreRng()*(b[1]-b[0]-140),y:b[2]+70+loreRng()*(b[3]-b[2]-140)});
 for(let i=0;i<3;i++){for(let j=0;j<240;j++){const q=point();if(regionAt(q.x,q.y).id!==reg.id||!worldClear(q.x,q.y,420))continue;discoveries.push({...q,id:reg.id+'-'+i,region:reg.id,name:loreNames[r][i],lore:loreText[r][i],kind:i===0?'memory':i===1?'cache':'sanctuary',color:reg.color});break;}}
 for(let i=0;i<2;i++){for(let j=0;j<120;j++){const q=point();if(regionAt(q.x,q.y).id!==reg.id||!worldClear(q.x,q.y,350))continue;waypoints.push({...q,id:reg.id+'-outpost-'+i,name:reg.name+' · '+(i?'Far Watch':'Crossroads')});break;}}
 for(let i=0;i<9;i++){for(let j=0;j<80;j++){const q=point();if(!worldClear(q.x,q.y,150))continue;chests.push({...q,rarity:rollRarity(loreRng),opened:false});break;}}
 // Environmental objects are visual only and use deterministic placement. Mix shapes in transition belts.
 for(let i=0;i<Math.round((b[1]-b[0])*(b[3]-b[2])/55000);i++){const q=point();if(!worldClear(q.x,q.y,95))continue;const weights=regionWeights(q.x,q.y),pick=terrainHash(Math.floor(q.x),Math.floor(q.y),terrainSeed+499);let k=0,v=pick;for(;k<7;k++){v-=weights[k];if(v<=0)break;}wildDecor.push({...q,region:regions[k].id,variant:i%4,scale:.55+loreRng()*1.25,phase:loreRng()*6.283});}
}
for(const site of frontierSites){const r=regions.findIndex(q=>q.id===site.id),b=regionBounds[r];for(let i=0;i<22;i++){for(let j=0;j<60;j++){const x=b[0]+150+loreRng()*(b[1]-b[0]-300),y=b[2]+150+loreRng()*(b[3]-b[2]-300);if(!worldClear(x,y,230))continue;enemies.push(newFrontMob(site,x,y,Math.round(site.hp*.85),{wild:true,homeX:x,homeY:y,arrival:0,seed:i*2.39996,ai:{state:'idle'}}));break;}}}
// Repopulate expanded original biomes with resident enemies, not extra dogmonkey invasions.
const wildernessTypes=[['prairieProwler','stalker'],['stalker','archer','boneguard'],['demon','demonArcher'],['skeletonArcher','boneguard','rareStalker'],['boneguard','rareBrute','skeletonArcher']];
for(let r=0;r<5;r++){const b=regionBounds[r],types=wildernessTypes[r];for(let i=0;i<14;i++){for(let j=0;j<90;j++){const x=b[0]+100+loreRng()*(b[1]-b[0]-200),y=b[2]+100+loreRng()*(b[3]-b[2]-200);if(!worldClear(x,y,180)||Math.hypot(x-respawnPoint.x,y-respawnPoint.y)<650||enemies.some(e=>Math.hypot(e.x-x,e.y-y)<270))continue;const kind=types[i%types.length],ranged=kind.toLowerCase().includes('archer'),hp=[46,62,90,120,155][r]+(i%4)*8,rare=kind.startsWith('rare');enemies.push({kind,x,y,homeX:x,homeY:y,hp,max:hp,r:rare?21:17,speed:[76,70,83,92,94][r],hit:0,slow:0,range:ranged?300:undefined,shotCd:1.6,rare,respawn:0,respawnDelay:rare?45:22,homePatrolIndex:0,ai:{state:'idle',returnX:null,returnY:null,aggroRadius:340,leashDistance:570,combatSpeed:1.2,returnSpeed:1.55}});break;}}}
function discovered(){return progress().discoveries??=[];}
function discoveryNear(){return discoveries.find(o=>Math.hypot(o.x-player.x,o.y-player.y)<85);}
function discoveryInteract(){const o=discoveryNear();if(!o)return false;if(discovered().includes(o.id)){toast(o.name.toUpperCase()+' · '+o.lore);return true;}if(enemies.some(e=>e.hp>0&&e.cacheGuard===o.id)||encounterActive()||enemies.some(e=>e.hp>0&&e.ai?.state==='combat'&&Math.hypot(e.x-player.x,e.y-player.y)<250)){toast('THE RELIC IS UNSTABLE · CLEAR NEARBY ENEMIES');return true;}discovered().push(o.id);gainXp(o.kind==='memory'?8:5);if(o.kind==='cache'){grantCurrency('coin',6);grantCurrency('frostCrystal',2);addRelic(equipmentBases[Math.floor(simRng()*equipmentBases.length)],['shadow','pale','glass','cinder'].includes(o.region)?'Epic':'Rare');}else if(o.kind==='sanctuary'){player.hp=player.max;player.energy=100;player.emberRegenBuff=Math.max(player.emberRegenBuff,8);grantCurrency('hide',2);}else grantCurrency('coin',3);burst(o.x,o.y,o.color,16);gameSfx('loot');toast(o.name.toUpperCase()+' · '+o.lore);return true;}

const forgeCosts=[{coin:8,bone:2,hide:2},{coin:18,bone:4,frostCrystal:2},{coin:36,bone:6,frostCrystal:5}];
function frontAction(a){if(!state.started||state.dead)return;const p=progress();switch(a.op){case 'travel':{const w=waypoints.find(w=>w.id===a.id);if(!w||!p.waypoints.includes(w.id)||!safeTravel())return;clearControls();player.x=w.x;player.y=w.y;player.tp=(player.tp||0)+1;player.inv=2;player.dash=0;state.talentsPaused=false;uiChanged('frontClose');toast('WAYPOINT · '+w.name);break;}case 'claim':{const q=frontQuests.find(q=>q.id===a.id);if(!q||p.claimed.includes(q.id)||q.value()<q.goal)return;p.claimed.push(q.id);gainXp(q.xp);grantCurrency('coin',q.coins);break;}case 'craft':{const i=a.tier;if(!atForge()||!Number.isInteger(i)||!forgeCosts[i]||!pay(forgeCosts[i]))return;addRelic(equipmentBases[Math.floor(simRng()*equipmentBases.length)],['Rare','Epic','Legendary'][i]);break;}case 'salvage':{if(!atForge())return;const i=bag.findIndex(it=>it.id===a.id&&it.equipSlot);if(i<0)return;const it=bag.splice(i,1)[0],tier=['Common','Rare','Epic','Legendary'].indexOf(it.rarity||'Common');grantCurrency('bone',Math.max(1,tier+1));grantCurrency('coin',Math.max(1,tier+1));break;}case 'enchant':{if(!atForge()||!Object.hasOwn(gear,a.id))return;const it=gear[a.id];if(!it||(it.enchant||0)>=3||!pay({coin:6+3*(it.enchant||0),frostCrystal:2}))return;it.enchant=(it.enchant||0)+1;it.stats.attack=(it.stats.attack||0)+3;it.stats.vitality=(it.stats.vitality||0)+4;player.shotDamage+=3;player.max+=4;uiChanged('gear');break;}}uiChanged('bag');uiChanged('frontRefresh');}

function frontierSprite(id,variant){const c=terrainCanvas(180,240),g=c.getContext('2d');g.translate(90,210);const r=()=>frontArtRng();g.lineCap='round';g.lineJoin='round';g.fillStyle='#080b1655';g.beginPath();g.ellipse(0,4,72,18,0,0,6.283);g.fill();if(id==='spore'){for(let i=0;i<5;i++){const x=(i-2)*23+variant*2,h=54+(i===2?91:0)+r()*43,w=18+r()*17;g.strokeStyle='#163f40';g.lineWidth=12;g.beginPath();g.moveTo(x*.4,0);g.quadraticCurveTo(x-12,-h*.5,x,-h);g.stroke();g.strokeStyle='#478d7d';g.lineWidth=3;g.stroke();const gr=g.createLinearGradient(x,-h-w,x,-h+12);gr.addColorStop(0,'#abffe0');gr.addColorStop(.45,'#347a83');gr.addColorStop(1,'#183345');g.fillStyle=gr;g.beginPath();g.moveTo(x-w,-h+4);g.bezierCurveTo(x-w*.7,-h-w*1.3,x+w*.7,-h-w*1.3,x+w,-h+4);g.quadraticCurveTo(x,-h+16,x-w,-h+4);g.fill();g.strokeStyle='#82eaca';g.lineWidth=1.6;g.stroke();for(let j=-2;j<=2;j++){g.strokeStyle='#66c6ae88';g.beginPath();g.moveTo(x+j*w*.3,-h+9);g.lineTo(x+j*w*.25,-h+24+r()*16);g.stroke();}}}else if(id==='glass'){for(let i=0;i<6;i++){const x=(i-2.5)*20,h=50+r()*115,w=10+r()*12;g.fillStyle=i%2?'#ca8f75':'#7f6c91';g.strokeStyle='#f4d7af';g.lineWidth=1.4;g.beginPath();g.moveTo(x-w,0);g.lineTo(x-w*.6,-h*.7);g.lineTo(x+w*.45,-h);g.lineTo(x+w,-h*.55);g.lineTo(x+w*.5,0);g.closePath();g.fill();g.stroke();g.strokeStyle='#f9dfc6aa';g.beginPath();g.moveTo(x,0);g.lineTo(x+w*.45,-h);g.stroke();}}else if(id==='cinder'){for(let i=0;i<5;i++){const x=(i-2)*20,h=65+r()*95;g.fillStyle='#241b23';g.strokeStyle='#a34034';g.lineWidth=2;g.beginPath();g.moveTo(x-16,0);g.lineTo(x-10,-h*.6);g.lineTo(x+10,-h);g.lineTo(x+20,-h*.45);g.lineTo(x+12,0);g.closePath();g.fill();g.stroke();g.strokeStyle='#ff8a47';g.lineWidth=2;g.beginPath();g.moveTo(x,-8);g.lineTo(x+7,-h*.35);g.lineTo(x+2,-h*.58);g.stroke();}}else{const lean=(variant-2)*9;g.strokeStyle='#171e29';g.lineWidth=22;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-15,-56,lean+12,-110,lean,-184);g.stroke();g.strokeStyle='#3c5360';g.lineWidth=6;g.stroke();for(let i=0;i<8;i++){const side=i%2?1:-1,y=-48-i*17,x=side*(35+r()*40);g.strokeStyle='#1a2936';g.lineWidth=10-i*.6;g.beginPath();g.moveTo(lean*(i/8),y);g.quadraticCurveTo(x*.4,y-12,x,y-32-r()*20);g.stroke();g.strokeStyle=variant%2?'#9269b2':'#4f9e9d';g.lineWidth=2;g.stroke();g.fillStyle=variant%2?'#7550a055':'#3c7e8955';g.beginPath();g.ellipse(x,y-35,23,13,side*.4,0,6.283);g.fill();g.strokeStyle='#688d8e88';g.beginPath();g.moveTo(x,y-32);g.lineTo(x-4,y+8);g.stroke();}}return c;}
const frontierSprites={};for(const id of ['spore','glass','cinder','forest'])frontierSprites[id]=Array.from({length:5},(_,i)=>frontierSprite(id,i));
const landmarkSprites={};for(const site of frontierSites){const c=terrainCanvas(440,360),g=c.getContext('2d');g.translate(220,315);g.lineJoin='round';const color=site.color;g.fillStyle='#07081270';g.beginPath();g.ellipse(0,9,185,38,0,0,6.283);g.fill();const gr=g.createLinearGradient(0,-290,0,0);gr.addColorStop(0,color);gr.addColorStop(.2,'#38434c');gr.addColorStop(1,'#111522');g.fillStyle=gr;g.strokeStyle=color;g.lineWidth=2;
 if(site.id==='spore'){const glow=g.createRadialGradient(0,-158,20,0,-158,196);glow.addColorStop(0,'#71e7b844');glow.addColorStop(1,'#71e7b800');g.fillStyle=glow;g.fillRect(-205,-310,410,330);
 for(let i=-3;i<=3;i++){const x=i*47,h=170-Math.abs(i)*26;g.strokeStyle='#183f43';g.lineWidth=22;g.beginPath();g.moveTo(x,1);g.bezierCurveTo(x*1.17,-40,x*.65,-h*.7,x,-h);g.stroke();g.strokeStyle='#79cbb77c';g.lineWidth=2;g.stroke();for(let j=0;j<3;j++){g.strokeStyle='#285b52';g.lineWidth=4;g.beginPath();g.moveTo(x,-j*24-8);g.quadraticCurveTo(x+(j%2?-15:15),-j*30-18,x+(j%2?-24:24),-j*26-28);g.stroke();}}
 const cap=g.createRadialGradient(-42,-218,7,0,-125,172);cap.addColorStop(0,'#a9f6d6');cap.addColorStop(.33,'#389e8b');cap.addColorStop(.75,'#1c5b62');cap.addColorStop(1,'#153540');g.fillStyle=cap;g.strokeStyle='#64e8b5';g.lineWidth=2;g.beginPath();g.moveTo(-175,-100);g.bezierCurveTo(-150,-197,-85,-272,-12,-275);g.bezierCurveTo(74,-291,153,-192,175,-100);for(let i=6;i>=-6;i--){const x=i*25;g.quadraticCurveTo(x+12,-78+Math.abs(i)*1.7,x,-105+Math.abs(i)*.8);}g.closePath();g.fill();g.stroke();
 for(let i=0;i<88;i++){const a=i*2.39996,r=Math.sqrt(i/88),x=Math.cos(a)*r*145,y=-160+Math.sin(a)*r*65;if(y<-105){g.fillStyle=i%3?'#b9ffcf88':'#d7ffeac9';g.beginPath();g.ellipse(x,y,1.4+(i%4)*.7,.8+i%3*.55,a,0,6.283);g.fill();}}
 for(let i=-8;i<=8;i++){const x=i*19,y=-99+Math.abs(i);g.strokeStyle='#8af1c377';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-8,y+18,x+7,y+44,x-2,y+50+(i*i%21));g.stroke();g.fillStyle='#b8fbd5';g.beginPath();g.arc(x-2,y+50+(i*i%21),1.8,0,6.283);g.fill();}}

 else if(site.id==='glass'){for(let i=-3;i<=3;i++){const x=i*47,h=260-Math.abs(i)*47;g.fillStyle=i%2?'#6b647a':'#b38276';g.beginPath();g.moveTo(x-25,0);g.lineTo(x-30,-h*.65);g.lineTo(x+9,-h);g.lineTo(x+29,-h*.55);g.lineTo(x+19,0);g.closePath();g.fill();g.stroke();g.strokeStyle='#ffdec4';g.beginPath();g.moveTo(x-2,0);g.lineTo(x+9,-h);g.stroke();g.strokeStyle=color;}g.fillStyle='#211a2a';g.beginPath();g.ellipse(0,-150,40,72,.15,0,6.283);g.fill();g.stroke();}
 else {for(let i=0;i<6;i++){const w=182-i*25,y=-i*29;g.fillStyle=i%2?'#37232b':'#281d26';g.fillRect(-w,y-31,w*2,30);g.strokeRect(-w,y-31,w*2,30);}g.fillStyle='#150b16';g.beginPath();g.moveTo(-65,-176);g.lineTo(-47,-258);g.lineTo(0,-213);g.lineTo(47,-258);g.lineTo(65,-176);g.closePath();g.fill();g.stroke();g.fillStyle='#ff8b4e';g.beginPath();g.moveTo(0,-208);g.lineTo(23,-174);g.lineTo(0,-139);g.lineTo(-23,-174);g.closePath();g.fill();}landmarkSprites[site.id]=c;}
const frontierDecor=[];for(const site of frontierSites){const range=site.id==='cinder'?[100,shadowBorder-100,southBorder+100,world.h-100]:site.id==='spore'?[sporeBorder+100,glassBorder-100,100,world.h-100]:[glassBorder+100,world.w-100,100,world.h-100];for(let i=0;i<145;i++){const x=range[0]+frontArtRng()*(range[1]-range[0]),y=range[2]+frontArtRng()*(range[3]-range[2]);if(Math.hypot(x-site.x,y-site.y)<470)continue;frontierDecor.push({x,y,id:site.id,variant:i%5,scale:.7+frontArtRng()*.85});}}frontierDecor.sort((a,b)=>a.y-b.y);

const deepSprites={};
function makeDeepSprite(reg,v){const c=terrainCanvas(210,280),g=c.getContext('2d');g.translate(105,235);const color=reg.color;g.lineJoin='round';g.lineCap='round';const rand=()=>terrainHash(Math.floor((v+1)*97),++seed,terrainSeed+reg.id.charCodeAt(0));let seed=0;g.fillStyle='#07081266';g.beginPath();g.ellipse(0,6,74,19,0,0,6.283);g.fill();
 if(reg.id==='forest'||reg.id==='plains'||reg.id==='shadow'||reg.id==='pale'){
 const pale=reg.id==='pale',plains=reg.id==='plains',trunk=pale?'#77727d':plains?'#5c533d':'#151424',lean=(v-1.5)*16,tip=-(130+rand()*74),base=12+rand()*9;
 const bark=g.createLinearGradient(-18,0,18,0);bark.addColorStop(0,'#100d17');bark.addColorStop(.55,trunk);bark.addColorStop(1,pale?'#b4afb9':plains?'#928263':'#48404e');
 g.strokeStyle=bark;g.lineWidth=base;g.beginPath();g.moveTo(-7,1);g.bezierCurveTo(22,-45,-28+lean,-100,lean,tip);g.stroke();
 for(let j=0;j<7+v%2;j++){const side=(j+v)%2?1:-1,y=-30-j*18+rand()*13,x=side*(24+rand()*65)+lean*.4,ey=y-15-rand()*42;
 g.strokeStyle=trunk;g.lineWidth=8-j*.65;g.beginPath();g.moveTo(lean*(j/7)*.7,y);g.bezierCurveTo(x*.43,y+8,x*.75,ey+8,x,ey);g.stroke();g.strokeStyle=pale?'#b0a7b6aa':color+'55';g.lineWidth=1.2;g.stroke();
 for(let k=0;k<2+(j%2);k++){const ex=x+side*(4+rand()*16),ey2=ey-7-rand()*24;g.strokeStyle=trunk;g.lineWidth=2;g.beginPath();g.moveTo(x*.7,ey+9);g.quadraticCurveTo(x,ey+6,ex,ey2);g.stroke();if(!pale){const grd=g.createRadialGradient(ex,ey2,1,ex,ey2,22);grd.addColorStop(0,color+'66');grd.addColorStop(1,color+'00');g.fillStyle=grd;g.fillRect(ex-22,ey2-22,44,44);g.fillStyle=plains?'#829a58':color+'99';g.beginPath();g.ellipse(ex,ey2,4+rand()*8,2+rand()*5,rand()*3,0,6.283);g.fill();if(!plains){g.strokeStyle=color+'66';g.lineWidth=.9;g.beginPath();g.moveTo(ex,ey2);g.quadraticCurveTo(ex+6,ey2+12,ex-4,ey2+15+rand()*23);g.stroke();}}}
 if(j%2===0){g.strokeStyle=pale?'#d1ccd188':color+'55';g.lineWidth=.8;g.beginPath();g.moveTo(lean*.3,y+10);g.quadraticCurveTo(x*.5,y,x*.75,ey+2);g.stroke();}}
 g.strokeStyle=trunk;g.lineWidth=5;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(0,-5);g.quadraticCurveTo(i*12,2,i*24+rand()*10,9);g.stroke();}for(let i=0;i<15;i++){const y=-rand()*Math.abs(tip),x=lean*(-y/Math.abs(tip))+(rand()-.5)*8;g.strokeStyle=pale?'#d0c9d360':'#80687e55';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y-5-rand()*10);g.stroke();}}

 else if(reg.id==='spore'){for(let j=0;j<4;j++){const x=(j-1.5)*34,h=45+rand()*112;g.fillStyle='#153940';g.fillRect(x-4,-h,8,h);const grd=g.createRadialGradient(x,-h,2,x,-h,32);grd.addColorStop(0,'#dcfff0');grd.addColorStop(.4,color);grd.addColorStop(1,'#153e43');g.fillStyle=grd;g.beginPath();g.ellipse(x,-h,32,14,0,0,6.283);g.fill();g.strokeStyle='#8de9ce77';g.lineWidth=1.2;for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(x+k*10,-h+8);g.lineTo(x+k*9,-h+26);g.stroke();}}}
 else{for(let j=0;j<5;j++){const x=(j-2)*24,h=35+rand()*148,w=12+rand()*14;const grd=g.createLinearGradient(x-w,0,x+w,-h);grd.addColorStop(0,'#16111b');grd.addColorStop(.5,color+'88');grd.addColorStop(1,color);g.fillStyle=grd;g.strokeStyle=color+'88';g.lineWidth=1.5;g.beginPath();g.moveTo(x-w,0);g.lineTo(x-w*.65,-h*.65);g.lineTo(x+Math.sin(v+j)*16,-h);g.lineTo(x+w,-h*.45);g.lineTo(x+w,0);g.closePath();g.fill();g.stroke();g.strokeStyle='#e7e1f066';g.beginPath();g.moveTo(x+Math.sin(v+j)*16,-h);g.lineTo(x,-h*.36);g.lineTo(x-w,0);g.stroke();}}
 return c;}
for(const reg of regions)deepSprites[reg.id]=Array.from({length:4},(_,i)=>makeDeepSprite(reg,i));
const bloodDeepSprites={};for(const reg of regions)bloodDeepSprites[reg.id]=deepSprites[reg.id].map(src=>{const c=terrainCanvas(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='#a90038a6';g.fillRect(0,0,c.width,c.height);return c;});
const decorBuckets=new Map(),decorCell=512;for(const o of wildDecor){const key=Math.floor(o.x/decorCell)+','+Math.floor(o.y/decorCell);if(!decorBuckets.has(key))decorBuckets.set(key,[]);decorBuckets.get(key).push(o);}
function* nearbyDecor(){for(let y=Math.floor((cam.y-100)/decorCell);y<=Math.floor((cam.y+H+400)/decorCell);y++)for(let x=Math.floor((cam.x-210)/decorCell);x<=Math.floor((cam.x+W+210)/decorCell);x++)yield* decorBuckets.get(x+','+y)||[];}

function drawDeepLand(){const t=state.time;for(const o of nearbyDecor()){if(o.x<cam.x-210||o.x>cam.x+W+210||o.y<cam.y-100||o.y>cam.y+H+400)continue;const q=o.scale,red=worldBloodAmount();if(red<1)ctx.drawImage(deepSprites[o.region][o.variant],o.x-105*q,o.y-235*q,210*q,280*q);if(red>0){ctx.save();ctx.globalAlpha=red;ctx.drawImage(bloodDeepSprites[o.region][o.variant],o.x-105*q,o.y-235*q,210*q,280*q);ctx.restore();}if(o.variant===0){ctx.fillStyle=regions.find(r=>r.id===o.region).color+'aa';ctx.beginPath();for(let j=0;j<3;j++){const x=o.x+Math.sin(t*.8+o.phase+j*2)*34*q,y=o.y-55*q-j*19-((t*12+j*23)%32);ctx.moveTo(x+2,y);ctx.arc(x,y,1.8,0,6.283);}ctx.fill();}}
 for(const o of discoveries){if(o.x<cam.x-250||o.x>cam.x+W+250||o.y<cam.y-180||o.y>cam.y+H+260)continue;const found=discovered().includes(o.id);ctx.save();ctx.translate(o.x,o.y);ctx.fillStyle='#10101b88';ctx.strokeStyle=o.color+'99';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,5,92,42,0,0,6.283);ctx.fill();ctx.stroke();for(let i=0;i<6;i++){const a=i*6.283/6;ctx.fillStyle='#282333';ctx.fillRect(Math.cos(a)*74-5,Math.sin(a)*32-5,10,10);}ctx.drawImage(deepSprites[o.region][2],-70,-176,140,187);ctx.strokeStyle=o.color;ctx.lineWidth=2;ctx.globalAlpha=found?.4:.8;ctx.beginPath();ctx.ellipse(0,-55,40,18,t*.2,0,6.283);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle=found?'#c2bbcb':o.color;ctx.textAlign='center';ctx.font='bold 14px Georgia';ctx.fillText(o.name,0,47);ctx.font='10px system-ui';ctx.fillText(found?'DISCOVERED':o.kind.toUpperCase()+' · E',0,62);ctx.restore();}}

function drawFrontierLand(){drawDeepLand();if(frontierEncounter.starfall){for(const f of frontierEncounter.starfall.fragments){if(f.got||Math.abs(f.x-cam.x-W/2)>W/2+80||Math.abs(f.y-cam.y-H/2)>H/2+100)continue;ctx.save();ctx.translate(f.x,f.y);ctx.strokeStyle='#a5dfff99';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,24+Math.sin(state.time*4)*4,14,0,0,6.283);ctx.stroke();ctx.fillStyle='#94c7ff22';ctx.fillRect(-6,-100,12,100);ctx.fillStyle='#d2f2ff';const y=-20+Math.sin(state.time*3)*4;ctx.beginPath();ctx.moveTo(0,y-15);ctx.lineTo(12,y);ctx.lineTo(0,y+15);ctx.lineTo(-12,y);ctx.closePath();ctx.fill();ctx.restore();}}for(const o of frontierDecor){if(o.x<cam.x-155||o.x>cam.x+W+155||o.y<cam.y-40||o.y>cam.y+H+340)continue;const q=o.scale;ctx.drawImage(frontierSprites[o.id][o.variant],o.x-90*q,o.y-210*q,180*q,240*q);}for(const w of waypoints){if(Math.abs(w.x-cam.x-W/2)>W/2+80||Math.abs(w.y-cam.y-H/2)>H/2+100)continue;ctx.save();ctx.translate(w.x,w.y);ctx.strokeStyle=progress().waypoints.includes(w.id)?'#76e8c9':'#77848a';ctx.fillStyle='#0c2027';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,4,26,13,0,0,6.283);ctx.fill();ctx.stroke();ctx.fillStyle=progress().waypoints.includes(w.id)?'#94ffdc':'#788b94';const bob=Math.sin(state.time*2)*4;ctx.beginPath();ctx.moveTo(0,-46+bob);ctx.lineTo(12,-25+bob);ctx.lineTo(0,-12+bob);ctx.lineTo(-12,-25+bob);ctx.closePath();ctx.fill();ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(w.name,0,29);ctx.restore();}
 for(const site of frontierSites){if(Math.abs(site.x-cam.x-W/2)>W/2+450||Math.abs(site.y-cam.y-H/2)>H/2+450)continue;ctx.save();ctx.translate(site.x,site.y);ctx.drawImage(landmarkSprites[site.id],-220,-480+Math.sin(state.time*.7)*5);ctx.strokeStyle=site.color+'55';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,410,0,6.283);ctx.stroke();ctx.strokeStyle=site.color;ctx.lineWidth=2;for(let i=0;i<8;i++){const a=i*Math.PI/4+state.time*.08;ctx.beginPath();ctx.arc(0,0,110,a,a+.45);ctx.stroke();ctx.save();ctx.rotate(a);ctx.strokeRect(133,-7,14,14);ctx.restore();}ctx.fillStyle='#0b1020';ctx.beginPath();ctx.ellipse(0,0,48,30,0,0,6.283);ctx.fill();ctx.stroke();ctx.fillStyle=site.color;ctx.beginPath();ctx.moveTo(0,-75);ctx.lineTo(22,-18);ctx.lineTo(0,10);ctx.lineTo(-22,-18);ctx.closePath();ctx.fill();ctx.font='bold 18px Georgia';ctx.textAlign='center';ctx.fillText(site.name.toUpperCase(),0,-96);ctx.restore();}}
function drawFrontierMob(e){const s=frontierSites.find(s=>s.id===e.site),r=e.r,bob=Math.sin(state.time*3+e.seed)*5;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='#08071080';ctx.beginPath();ctx.ellipse(0,6,r*1.3,r*.5,0,0,6.283);ctx.fill();ctx.translate(0,-10-bob);ctx.globalAlpha=e.arrival>0?.25+.65*(1-e.arrival/1.6):e.hit>0?.6:1;ctx.strokeStyle=s.color;ctx.lineWidth=2;
 if(e.site==='spore'){for(let i=0;i<6;i++){const a=i*Math.PI/3,w=Math.sin(state.time*4+i)*8;ctx.strokeStyle='#407e66';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(Math.cos(a)*8,Math.sin(a)*8);ctx.quadraticCurveTo(Math.cos(a)*r,Math.sin(a)*r+w,Math.cos(a)*r*1.4,Math.sin(a)*r*1.3);ctx.stroke();}ctx.fillStyle='#163d37';ctx.strokeStyle=s.color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-6,r*.88,r*.68,0,0,6.283);ctx.fill();ctx.stroke();ctx.fillStyle='#74e1ab';ctx.beginPath();ctx.moveTo(-r*1.2,-r*.38);ctx.quadraticCurveTo(0,-r*2,r*1.2,-r*.38);ctx.quadraticCurveTo(0,r*.2,-r*1.2,-r*.38);ctx.fill();ctx.stroke();ctx.fillStyle='#101d29';for(const x of [-7,7]){ctx.beginPath();ctx.arc(x,-5,3,0,6.283);ctx.fill();}}
 else if(e.site==='glass'){ctx.rotate(Math.sin(state.time*1.5+e.seed)*.18);for(const side of [-1,1]){ctx.fillStyle='#b6a2c6';ctx.strokeStyle='#ffd2a0';ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(side*r*1.9,-r*1.1);ctx.lineTo(side*r*1.35,r*.5);ctx.lineTo(side*r*.7,r*.23);ctx.closePath();ctx.fill();ctx.stroke();}ctx.fillStyle='#3c314e';ctx.beginPath();ctx.moveTo(0,-r*1.1);ctx.lineTo(r*.7,0);ctx.lineTo(0,r*1.1);ctx.lineTo(-r*.7,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#ffdc91';ctx.beginPath();ctx.arc(0,0,5,0,6.283);ctx.fill();}
 else {ctx.fillStyle='#33202c';ctx.strokeStyle='#ec7047';ctx.beginPath();ctx.moveTo(-r*.7,-r*.55);ctx.lineTo(-r*1.05,-r*1.4);ctx.lineTo(-r*.3,-r*.75);ctx.lineTo(r*.3,-r*.75);ctx.lineTo(r*1.05,-r*1.4);ctx.lineTo(r*.7,-r*.55);ctx.lineTo(r*.9,r*.7);ctx.lineTo(0,r);ctx.lineTo(-r*.9,r*.7);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#ff994a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-r*.65);ctx.lineTo(-4,-3);ctx.lineTo(5,3);ctx.lineTo(0,r*.65);ctx.stroke();ctx.fillStyle='#ffb16a';for(const x of [-8,8])ctx.fillRect(x-2,-r*.35,5,3);}
 if(e.windup>0){ctx.strokeStyle=s.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,10,e.site==='cinder'?110:r+12,-Math.PI/2,-Math.PI/2+6.283*(1-e.windup/.65));ctx.stroke();}ctx.restore();ctx.fillStyle='#160e1d';ctx.fillRect(e.x-r,e.y-r-28,r*2,4);ctx.fillStyle=s.color;ctx.fillRect(e.x-r,e.y-r-28,r*2*e.hp/e.max,4);}
function drawFrontierWeather(){for(const h of frontierHazards){ctx.save();ctx.globalAlpha=h.hit?.3:.7;ctx.fillStyle=h.color+'44';ctx.strokeStyle=h.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(h.x,h.y,h.r,0,6.283);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(h.x,h.y,h.r*clamp(h.age/1.1,0,1),0,6.283);ctx.stroke();ctx.restore();}const red=worldBloodAmount(),t=state.time;ctx.save();const colors=['#c5d9bb','#b4d2e8','#ef91a7','#b69bdd','#f8f3ed','#7ee9bc','#f9d5a5','#ff8a4c'];for(let region=0;region<8;region++){const center=regionWeights(cam.x+W/2,cam.y+H/2)[region];if(center<.001&&regionWeights(cam.x,cam.y+H/2)[region]<.001&&regionWeights(cam.x+W,cam.y+H/2)[region]<.001&&regionWeights(cam.x+W/2,cam.y)[region]<.001&&regionWeights(cam.x+W/2,cam.y+H)[region]<.001)continue;const rain=region===1||region===3;ctx.fillStyle=red>.5?'#e34962':colors[region];ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.1;const groups=[[],[],[]];for(let i=0;i<(rain?125:72);i++){const x=cam.x+((i*167+region*41+t*(rain?190:region===7?48:13))%(W+60))-30,y=cam.y+((i*113+region*77+t*(rain?295:19))%(H+60))-30,w=regionWeights(x,y)[region];const band=Math.ceil(w*3);if(band>0)groups[band-1].push([x,y,i]);}for(let band=1;band<=3;band++){ctx.globalAlpha=band*(rain?.085:.16);ctx.beginPath();for(const [x,y,i] of groups[band-1]){if(rain){ctx.moveTo(x,y);ctx.lineTo(x-7,y+20);}else{const r=i%5===0?2.6:1.25;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.283);}}if(rain)ctx.stroke();else ctx.fill();}}ctx.restore();}

// ---- Frontier client UI (host validates every mutation) ----
let importedCampaignPending=false;let frontTab=null,frontSaveAt=0,frontFrameTime=0,frontFrames=0;const defaultBindings={w:'w',a:'a',s:'s',d:'d',1:'1',2:'2',3:'3',4:'4',5:'5'};const frontSettings={quality:'auto',music:.38,fx:.56,shake:true,fps:false,bindings:{...defaultBindings}};
try{Object.assign(frontSettings,JSON.parse(localStorage.getItem('riftbound-mp-settings')||'{}'));}catch(_){}
frontSettings.bindings={...defaultBindings,...frontSettings.bindings};if(frontSettings.quality==='low'){renderQuality=.58;resize();}
function logicalKey(raw){const k=raw.toLowerCase(),b=frontSettings.bindings;for(const [action,key] of Object.entries(b))if(key===k)return action;return Object.hasOwn(defaultBindings,k)?'unbound':k;}
function persistFrontSettings(){try{localStorage.setItem('riftbound-mp-settings',JSON.stringify(frontSettings));}catch(_){}}
const frontPanel=document.createElement('div');frontPanel.id='frontPanel';frontPanel.innerHTML='<section class="panel"><header><div><div class="kicker">SHATTERED FRONTIERS</div><h2 id="frontTitle"></h2></div><button data-close="1">CLOSE · ESC</button></header><nav><button data-tab="map">Atlas · G</button><button data-tab="quests">Journal · Q</button><button data-tab="forge">Forge · F</button><button data-tab="settings">Settings · O</button></nav><div id="frontContent"></div></section>';document.body.append(frontPanel);
const frontHud=document.createElement('div');frontHud.id='frontHud';frontHud.className='panel';frontHud.innerHTML='<b id="frontRegion"></b><small id="frontEvent"></small><nav><button data-tab="map">MAP</button><button data-tab="quests">QUESTS</button><button data-tab="forge">FORGE</button><button data-tab="settings">SETTINGS</button></nav><small id="frontFps"></small>';document.getElementById('hud').append(frontHud);
function openFrontPanel(tab){if(!state.started||state.dead||state.shopOpen||activePanel||blood.state==='summoning'||(!frontTab&&state.talentsPaused))return;if(!frontTab){clearInput();queueAction({type:'menuPause',open:true});}frontTab=tab;frontPanel.style.display='grid';renderFrontPanel();}
function closeFrontPanel(send=true){if(!frontTab)return;frontTab=null;frontPanel.style.display='none';if(send)queueAction({type:'menuPause',open:false});clearInput();}
function updateFrontierHud(){if(dungeonInside(player.x,player.y)){document.getElementById('frontRegion').textContent='THE VERDANT COVENANT';document.getElementById('frontEvent').textContent='Instanced dungeon · 25–30';return;}const r=regionAt(player.x,player.y),f=frontierEncounter;const weights=regionWeights(player.x,player.y),order=weights.map((w,i)=>({w,i})).sort((a,b)=>b.w-a.w);document.getElementById('frontRegion').textContent=order[1].w>.22?regions[order[0].i].name.toUpperCase()+' / '+regions[order[1].i].name.toUpperCase():r.name.toUpperCase();document.getElementById('frontEvent').textContent=f.active?`${frontierSites.find(s=>s.id===f.site)?.title} · Wave ${f.wave}/3`:f.starfall?`Starfall · ${Math.ceil(f.starfall.left)}s · ${f.starfall.fragments.filter(f=>f.got).length}/3`:'';}
let atlasTexture=null;function frontMap(){const sx=x=>x/OVERWORLD_WIDTH*740,sy=y=>y/world.h*340; if(!atlasTexture){const c=terrainCanvas(740,340);c.getContext('2d').drawImage(groundTextures[0],0,0,740,340);atlasTexture=c.toDataURL();}const box=(x,y,w,h,c,t)=>`<rect x="${sx(x)}" y="${sy(y)}" width="${sx(w)}" height="${sy(h)}" fill="${c}" opacity=".10"/><text x="${sx(x+w/2)}" y="${sy(y+h/2)}" fill="#f2eaf6" font-size="10" text-anchor="middle">${t}</text>`;return `<svg viewBox="0 0 740 340"><image href="${atlasTexture}" width="740" height="340"/>${box(0,0,shadowBorder,ABYSS_BORDER,'#61293c','Crimson-Frost')}${box(0,ABYSS_BORDER,1700,southBorder-ABYSS_BORDER,'#687346','Plains')}${box(1700,ABYSS_BORDER,shadowBorder-1700,southBorder-ABYSS_BORDER,'#244b56','Drowned Hollow')}${box(shadowBorder,0,whiteBorder-shadowBorder,world.h,'#473065','Shadow Wastes')}${box(whiteBorder,0,sporeBorder-whiteBorder,world.h,'#777783','Pale Exile')}${box(sporeBorder,0,glassBorder-sporeBorder,world.h,'#17695c','Mycelium')}${box(glassBorder,0,OVERWORLD_WIDTH-glassBorder,world.h,'#865b48','Meridian')}${box(0,southBorder,shadowBorder,world.h-southBorder,'#7a342b','Cinder Sea')}${waypoints.map(w=>`<circle cx="${sx(w.x)}" cy="${sy(w.y)}" r="5" fill="${progress().waypoints.includes(w.id)?'#91ffdc':'#999'}" stroke="#14121a"/>`).join('')}${frontierSites.map(s=>`<circle cx="${sx(s.x)}" cy="${sy(s.y)}" r="6" stroke="${s.color}" fill="none"/>`).join('')}${discoveries.map(o=>`<circle cx="${sx(o.x)}" cy="${sy(o.y)}" r="3" fill="${discovered().includes(o.id)?'#e5dca0':'#b6b1ce'}" opacity="${discovered().includes(o.id)?1:.55}"/>`).join('')}<circle cx="${sx(dungeonEntrance.x)}" cy="${sy(dungeonEntrance.y)}" r="7" fill="none" stroke="#8df5ac" stroke-width="2"/>${slots.filter(s=>!dungeonInside(s.avatar.x,s.avatar.y)).map(s=>`<circle cx="${sx(s.avatar.x)}" cy="${sy(s.avatar.y)}" r="4" fill="${s.color}" stroke="white"/>`).join('')}</svg>`;}
function safeText(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderFrontPanel(){if(!frontTab)return;const el=document.getElementById('frontContent'),p=progress();document.getElementById('frontTitle').textContent={map:'World Atlas',quests:'Expedition Journal',forge:'The Ashen Forge',settings:'Settings'}[frontTab];const btn=(op,id,label,disabled=false)=>`<button data-op="${op}" data-id="${safeText(id)}" ${disabled?'disabled':''}>${safeText(label)}</button>`;
 if(frontTab==='map')el.innerHTML=frontMap()+`<p>Atlas: large dots are waypoints; small pale dots are undiscovered relics, gold dots are recorded relics. Attune with E; travel requires safety. Online menus never pause other players.</p><div class="frontGrid">${waypoints.map(w=>btn('travel',w.id,w.name+(p.waypoints.includes(w.id)?'':' · LOCKED'),!p.waypoints.includes(w.id)||!safeTravel())).join('')}</div>`;
 if(frontTab==='quests')el.innerHTML=`<p>Ancient discoveries: ${discovered().length}/${discoveries.length} · Attune waypoints and survey each region for rewards.</p>`+frontQuests.map(q=>`<article><div><b>${q.name}</b><p>${q.desc} · ${Math.min(q.goal,q.value())}/${q.goal} · ${q.xp} XP / ${q.coins} coins</p></div>${btn('claim',q.id,p.claimed.includes(q.id)?'CLAIMED':'CLAIM',p.claimed.includes(q.id)||q.value()<q.goal)}</article>`).join('')+`<h3>Field notes</h3>${discoveries.filter(o=>discovered().includes(o.id)).map(o=>`<article><div><b style="color:${o.color}">${safeText(o.name)}</b><p>${safeText(o.lore)}</p></div></article>`).join('')||'<p>Discover ancient relics with E to record their stories here.</p>'}`;
 if(frontTab==='forge')el.innerHTML=`<p>${atForge()?'Forge available':'Stand near an attuned waypoint outside combat.'} · ${lootState.coins} coins</p>${forgeCosts.map((c,i)=>`<article><div><b>${['Rare','Epic','Legendary'][i]} random equipment</b><p>${costText(c)}</p></div>${btn('craft',i,'CRAFT',!atForge()||!canPay(c))}</article>`).join('')}<h3>Enchant equipped gear</h3>${Object.entries(gear).filter(([k,it])=>it).map(([k,it])=>`<article><div>${safeText(it.name)} · +${it.enchant||0}/3</div>${btn('enchant',k,'ENCHANT',!atForge()||(it.enchant||0)>=3||!canPay({coin:6+3*(it.enchant||0),frostCrystal:2}))}</article>`).join('')}<h3>Salvage equipment</h3>${bag.filter(it=>it.equipSlot).map(it=>`<article><div>${safeText(it.name)}</div>${btn('salvage',it.id,'SALVAGE',!atForge())}</article>`).join('')}`;
 if(frontTab==='settings')el.innerHTML=`<p>Music <input data-setting="music" type="range" min="0" max="1" step=".02" value="${frontSettings.music}"></p><p>Effects <input data-setting="fx" type="range" min="0" max="1" step=".02" value="${frontSettings.fx}"></p><p>Graphics <select data-setting="quality">${['auto','low','high'].map(x=>`<option ${x===frontSettings.quality?'selected':''}>${x}</option>`).join('')}</select></p><label><input type="checkbox" data-setting="shake" ${frontSettings.shake?'checked':''}> Screen shake</label> <label><input type="checkbox" data-setting="fps" ${frontSettings.fps?'checked':''}> FPS</label><hr><h3>Movement and spell keys</h3><div class="frontGrid">${Object.entries(frontSettings.bindings).map(([k,v])=>`<label>${({w:"Up",a:"Left",s:"Down",d:"Right"})[k]||"Spell "+k} <input data-bind="${k}" maxlength="1" value="${safeText(v)}" style="width:42px;text-align:center"></label>`).join('')}</div><p id="bindStatus"></p><button data-resetbind="1">RESET KEYS</button><hr><p>Host campaign saves are local to this browser. Guests keep progression during the room session; reconnect persistence is not implemented.</p>${NET.role!=='guest'?'<button data-save="1">SAVE CAMPAIGN</button> <button data-resume="1">RELOAD SAVED CAMPAIGN</button> <button data-export="1">EXPORT SAVE</button> <label>IMPORT SAVE <input type="file" accept=".json,application/json" data-import="1"></label>':''}<p id="saveStatus"></p>`;
}
frontPanel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.close){closeFrontPanel();return;}if(b.dataset.tab){openFrontPanel(b.dataset.tab);return;}if(b.dataset.op){queueAction({type:'frontAction',op:b.dataset.op,id:b.dataset.id,tier:Number(b.dataset.id)});return;}if(b.dataset.resetbind){frontSettings.bindings={...defaultBindings};persistFrontSettings();clearInput();renderFrontPanel();return;}if(b.dataset.save){const ok=saveCampaign();document.getElementById('saveStatus').textContent=ok?'Saved locally':'Storage unavailable';}if(b.dataset.export){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(campaignData(),null,2)],{type:'application/json'}));a.download='riftbound-campaign.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}if(b.dataset.resume){const q=new URLSearchParams(location.search);q.set('resume','1');q.delete('seed');location.search=q.toString();}});
frontPanel.addEventListener('input',e=>{const k=e.target.dataset.setting;if(!k)return;frontSettings[k]=e.target.type==='checkbox'?e.target.checked:e.target.type==='range'?Number(e.target.value):e.target.value;if(k==='quality'){renderQuality=frontSettings.quality==='low'?.58:1;resize();}try{localStorage.setItem('riftbound-mp-settings',JSON.stringify(frontSettings));}catch(_){}});
frontPanel.addEventListener('change',async e=>{const k=e.target.dataset.bind;if(k){const v=e.target.value.trim().toLowerCase(),old=frontSettings.bindings[k];if(!/^[a-z0-9]$/.test(v)||'mtecbgfqojk'.includes(v)||Object.entries(frontSettings.bindings).some(([a,x])=>a!==k&&x===v)){e.target.value=old;document.getElementById('bindStatus').textContent='Choose an unused letter or digit (not a reserved menu key).';return;}frontSettings.bindings[k]=v;clearInput();persistFrontSettings();document.getElementById('bindStatus').textContent='Key saved';return;}if(e.target.dataset.import&&NET.role!=='guest'){const el=document.getElementById('saveStatus');try{const file=e.target.files[0];if(!file||file.size>2000000)throw Error('Invalid file size');const d=JSON.parse(await file.text());if(d.version!==1||!Number.isInteger(d.seed)||!d.avatar||!Number.isFinite(d.avatar.level)||!Number.isFinite(d.avatar.max)||!Array.isArray(d.bag)||d.bag.length>10000||!Array.isArray(d.skills)||d.skills.length!==5||!d.gear||!d.progress||!Array.isArray(d.progress.waypoints)||!Array.isArray(d.progress.bosses))throw Error('Invalid campaign');localStorage.setItem('riftbound-mp-campaign-v1',JSON.stringify(d));importedCampaignPending=true;el.textContent='Imported. Choose Reload Saved Campaign to resume it.';}catch(err){el.textContent='Import failed: '+err.message;}}});
frontHud.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)openFrontPanel(b.dataset.tab);});
document.getElementById('bagFilter').addEventListener('change',e=>{bagFilter=e.target.value;renderBag();});
addEventListener('keydown',e=>{const k=e.key.toLowerCase(),tab={g:'map',q:'quests',f:'forge',o:'settings'}[k];if(frontTab){if(e.target.tagName==='INPUT'&&k!=='escape')return;if(k==='escape'||tab){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(k==='escape'||tab===frontTab)closeFrontPanel();else openFrontPanel(tab);}}else if(!['INPUT','SELECT','BUTTON'].includes(e.target.tagName)){e.stopImmediatePropagation();}return;}if(activePanel&&['escape','b','c'].includes(k)){e.preventDefault();e.stopImmediatePropagation();togglePanel(activePanel);return;}if(tab&&!e.repeat&&state.started&&!state.dead&&!activePanel&&!state.talentsPaused){e.preventDefault();e.stopImmediatePropagation();openFrontPanel(tab);}},true);
function campaignData(){return {version:1,seed:worldSeed,avatar:{level:player.level,xp:player.xp,nextXp:player.nextXp,max:player.max,shotDamage:player.shotDamage,bloodWeapon:player.bloodWeapon,classId:player.classId,raceId:player.raceId,originLocked:player.originLocked},gear,bag,skills,lootState,progress:progress(),chestLayout:'covenant',chests:chests.filter(c=>chestOpened(c)).map(c=>c.legacyId),shards:shards.map(s=>s.got),warden:!!boss.defeated,blood:blood.state==='defeated',horror:ritual.state==='defeated',ritualKills:ritual.kills,arenaBest:arena.best,voidWins:voidEncounter.victories,nextLootItemId:state.nextLootItemId,expansionItemId:state.expansionItemId};}
function saveCampaign(){if(NET.role==='guest'||importedCampaignPending)return false;try{localStorage.setItem('riftbound-mp-campaign-v1',JSON.stringify(campaignData()));return true;}catch(_){return false;}}
function resumeSeed(){try{if(!new URLSearchParams(location.search).has('resume')||JOIN_ROOM)return null;const d=JSON.parse(localStorage.getItem('riftbound-mp-campaign-v1'));return Number.isInteger(d?.seed)?d.seed:null;}catch(_){return null;}}
function restoreSavedCampaign(){if(!NET_PARAMS.has('resume')||NET.role==='guest')return;try{const d=JSON.parse(localStorage.getItem('riftbound-mp-campaign-v1'));if(d?.version!==1||d.seed!==worldSeed||!d.avatar||!Array.isArray(d.bag)||d.bag.length>10000||!Array.isArray(d.skills)||d.skills.length!==5||!d.gear||!d.progress)return;for(const k of ['level','xp','nextXp','max','shotDamage','bloodWeapon','classId','raceId','originLocked'])if(d.avatar[k]!==undefined)player[k]=d.avatar[k];player.hp=player.max;Object.assign(gear,d.gear);bag.splice(0,bag.length,...d.bag);d.skills.forEach((sk,i)=>Object.assign(skills[i],sk));Object.assign(lootState,d.lootState);localSlot.progress=d.progress;for(const i of d.chests||[]){const c=chests.find(c=>c.legacyId===i);if(c)markChestOpened(c);}if(player.classId){player.originLocked=true;refreshAppearance();const picker=document.getElementById('originPicker');if(picker)picker.innerHTML='<div class="originHeading">RESUMING · '+raceOf().name.toUpperCase()+' '+classOf().name.toUpperCase()+'</div><p class="originDetail">Your saved character retains its original class and race.</p>';}shards.forEach((s,i)=>s.got=!!d.shards?.[i]);if(d.warden){boss.hp=0;boss.alive=false;boss.defeated=true;}if(d.blood){blood.state='defeated';if(!player.bloodWeapon&&progress().bosses.includes('blood'))pickups.push({pid:localSlot.id,x:player.x+24,y:player.y,type:'bloodChainWeapon',life:90,bob:0});}if(d.horror)ritual.state='defeated';ritual.kills=d.ritualKills||0;arena.best=d.arenaBest||0;voidEncounter.victories=d.voidWins||0;state.nextLootItemId=d.nextLootItemId||1;state.expansionItemId=d.expansionItemId||0;renderBag();renderGear();updateSkillHud();}catch(e){console.warn('Campaign restore failed',e);}}
function frontierFrame(elapsed){if(state.started&&NET.role!=='guest'&&!manualMode){frontSaveAt+=Math.min(elapsed,250);if(frontSaveAt>=15000){frontSaveAt=0;saveCampaign();}}if(audio){audio.music.gain.value=frontSettings.music;audio.fx.gain.value=frontSettings.fx;}if(!frontSettings.shake)shake=0;frontFrameTime+=elapsed;frontFrames++;if(frontFrameTime>=900){document.getElementById('frontFps').textContent=frontSettings.fps?Math.round(frontFrames*1000/frontFrameTime)+' FPS · '+Math.round(renderQuality*100)+'% render':'';frontFrameTime=0;frontFrames=0;}}
addEventListener('pagehide',()=>{if(state.started&&NET.role!=='guest'&&!manualMode)saveCampaign();});

// ---- Players (Phase 3) ----------------------------------------------------------------------------------
// Every player has a slot. Game code always runs "as" one player: the bindings player / skills / gear / bag /
// lootState / mouseWorld and the per-player state fields below point at the current slot (curSlot).
// asPlayer(slot, fn) runs fn as another player and switches back afterwards. Outside of that, the
// current player is the local one (the player sitting at this screen).
state.downed=false;state.downedAge=0;state.reviveProgress=0;
const PER_PLAYER_STATE=['downed','downedAge','reviveProgress','dead','deathAge','deathSequence','talentsPaused','shopOpen','selectedSkill','skillCooldowns','moveTarget','rockHop','rockHopPhase','input'];
function setContext(slot){curSlot=slot;player=slot.avatar;skills=slot.skills;gear=slot.gear;bag=slot.bag;lootState=slot.lootState;mouseWorld=slot.mouseWorld;}
function asPlayer(slot,fn){const prev=curSlot;if(prev===slot)return fn();setContext(slot);try{return fn();}finally{setContext(prev);}}
function slotById(id){return slots.find(s=>s.id===id);}
const PLAYER_COLORS=['#ff5a5f','#5ab4ff','#ffd166','#8bffb0'];
function makeSlot(id,name,parts){
 const slot={id,name,color:PLAYER_COLORS[(id-1)%PLAYER_COLORS.length],actions:[],live:parts.live,sim:parts.sim,
  avatar:parts.avatar,skills:parts.skills,gear:parts.gear,bag:parts.bag,lootState:parts.lootState,mouseWorld:parts.mouseWorld,progress:newProgress()};
 slots.push(slot);return slot;
}
// Player 1 adopts the objects the game was built with.
const firstSim={};for(const k of PER_PLAYER_STATE){firstSim[k]=state[k];delete state[k];}
for(const k of PER_PLAYER_STATE)Object.defineProperty(state,k,{get(){return curSlot.sim[k];},set(v){curSlot.sim[k]=v;},enumerable:true});
// Fresh copies for players who join later (taken before any play happens).
const newPlayerTemplate=structuredClone({avatar:player,skills,gear,bag,lootState,sim:firstSim});
localSlot=makeSlot(1,'Player 1',{avatar:player,skills,gear,bag,lootState,mouseWorld,sim:firstSim,live:input});
setContext(localSlot);
// Adds another player next to the spawn point (local co-op testing now, network guests in Phase 4).
function addPlayer(name){
 const t=structuredClone(newPlayerTemplate),id=slots.length?Math.max(...slots.map(s=>s.id))+1:1;
 t.avatar.x=respawnPoint.x+40*id;t.avatar.y=respawnPoint.y+30;
 return makeSlot(id,name||'Player '+id,{...t,mouseWorld:{x:0,y:0,known:false},live:{keys:{},holdAttack:false,aimX:0,aimY:0}});
}
// ---- Co-op presentation: teammates' name tags, revive rings, party frames ---------------------------------
// Runs as the given player (asPlayer), in world coordinates.
function drawPlayerOverlay(s){
 const a=s.avatar;ctx.save();ctx.textAlign='center';ctx.font='bold 11px system-ui';
 if(s!==localSlot){ctx.fillStyle='#000a';ctx.fillText(s.name,a.x+1,a.y-49);ctx.fillStyle=s.color;ctx.fillText(s.name,a.x,a.y-50);}
 if(s.sim.downed){
  const left=Math.max(0,DOWNED_DURATION-s.sim.downedAge),p=clamp(s.sim.reviveProgress/REVIVE_TIME,0,1);
  ctx.strokeStyle='#ffffff33';ctx.lineWidth=4;ctx.beginPath();ctx.arc(a.x,a.y,REVIVE_RANGE*.55,0,6.283);ctx.stroke();
  if(p>0){ctx.strokeStyle='#8bffbd';ctx.beginPath();ctx.arc(a.x,a.y,REVIVE_RANGE*.55,-Math.PI/2,-Math.PI/2+p*6.283);ctx.stroke();}
  ctx.fillStyle='#ffd0d8';ctx.font='bold 10px system-ui';ctx.fillText(s===localSlot?`DOWN · ${Math.ceil(left)}s · WAIT FOR A TEAMMATE`:`DOWN · ${Math.ceil(left)}s · STAND HERE TO REVIVE`,a.x,a.y+34);
 }
 ctx.restore();
}
let partyEl=null;
function renderPartyFrames(){
 const others=slots.filter(s=>s!==localSlot);
 if(!others.length){if(partyEl)partyEl.style.display='none';return;}
 if(!partyEl){partyEl=document.createElement('div');partyEl.id='partyFrames';partyEl.className='panel';partyEl.style.cssText='position:absolute;left:18px;bottom:112px;padding:8px 11px;min-width:170px;font-size:11px;color:#cfe0ee';document.getElementById('hud').appendChild(partyEl);}
 partyEl.style.display='block';
 partyEl.innerHTML='<div class="kicker">PARTY</div>'+others.map(s=>{const a=s.avatar,hp=s.sim.dead?0:Math.max(0,a.hp/a.max);
  return `<div style="margin-top:6px"><div style="display:flex;justify-content:space-between"><b style="color:${s.color}">${s.name}</b><span>${s.sim.downed?'DOWN':s.sim.dead?'—':Math.ceil(a.hp)+' / '+a.max} · Lv ${a.level}</span></div><div class="bar" style="margin:3px 0 0;height:5px"><div class="fill" style="width:${hp*100}%;background:${s.sim.downed?'#a33':s.color}"></div></div></div>`;}).join('');
}
// ---- Lobby (Phase 5): name, colour, solo / host / join --------------------------------------------------
// The profile is remembered in this browser. Host and Join navigate to ?mp=new or ?mp=CODE (the game has to
// load fresh for those, because a guest must know the host's map seed before the world is built).
const PROFILE_KEY='riftbound.profile';
const profile=(()=>{let p={};try{p=JSON.parse(localStorage.getItem(PROFILE_KEY))||{};}catch(_){}
 const n=NET_PARAMS.get('name'),c=NET_PARAMS.get('color');
 return {classId:validClass(p.classId),raceId:validRace(p.raceId),name:String(n??p.name??'').slice(0,16),color:clamp(Number(c??p.color??0)|0,0,PLAYER_COLORS.length-1)};})();
function profileName(){return profile.name.trim()||(NET.role==='host'?'Host':NET.role==='guest'?'Guest':'Wanderer');}
function saveProfile(){try{localStorage.setItem(PROFILE_KEY,JSON.stringify({name:profile.name,color:profile.color,classId:profile.classId,raceId:profile.raceId}));}catch(_){}}
// First free colour, preferring the wanted one (players in one game never share a colour).
function freeColor(wanted,self){const used=new Set(slots.filter(s=>s!==self).map(s=>PLAYER_COLORS.indexOf(s.color)));const w=Number(wanted)|0;if(w>=0&&w<PLAYER_COLORS.length&&!used.has(w))return w;for(let i=0;i<PLAYER_COLORS.length;i++)if(!used.has(i))return i;return 0;}
function applyProfile(){
 localSlot.name=profileName();
 if(NET.role==='guest'){if(NET.myId!=null)NET.conn.send({k:'profile',name:localSlot.name,color:profile.color},'host');}
 else localSlot.color=PLAYER_COLORS[NET.role==='host'?freeColor(profile.color,localSlot):profile.color];
}
function lobbyStartButton(enabled,text){const b=document.getElementById('start');if(!b)return;b.disabled=!enabled;b.style.opacity=enabled?'':'.7';b.textContent=text;}
function showRoomInfo(){
 const el=document.getElementById('roomInfo');if(!el||!NET.room)return;el.classList.add('show');
 if(NET.role==='host'){
  const link=location.origin+location.pathname+'?mp='+NET.room;
  el.innerHTML=`<small>YOUR ROOM CODE</small><div class="code">${NET.room}</div><small>Friends enter this code under "Join", or open your invite link.</small><button type="button" class="secondary" id="copyInvite">COPY INVITE LINK</button>`;
  document.getElementById('copyInvite').onclick=async e=>{e.stopPropagation();try{await navigator.clipboard.writeText(link);e.target.textContent='INVITE LINK COPIED';}catch(_){prompt('Copy this invite link:',link);}};
 }else el.innerHTML=`<small>YOU JOINED ROOM</small><div class="code">${NET.room}</div>`;
}
function setupLobby(){
 const nameEl=document.getElementById('playerName'),pick=document.getElementById('colorPick'),err=document.getElementById('lobbyError');
 if(!nameEl)return;
 nameEl.value=profile.name;
 const swatches=()=>{pick.innerHTML=PLAYER_COLORS.map((c,i)=>`<button type="button" class="swatch${i===profile.color?' on':''}" data-color="${i}" style="background:${c}" aria-label="Colour ${i+1}"></button>`).join('');};
 swatches();
 const changed=()=>{profile.name=nameEl.value.trim().slice(0,16);saveProfile();applyProfile();};
 nameEl.addEventListener('input',changed);
 pick.addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(!b)return;e.stopPropagation();profile.color=+b.dataset.color;swatches();changed();});
 for(const el of [nameEl,pick])el.addEventListener('click',e=>e.stopPropagation());
 if(NET_PARAMS.get('mp')){document.getElementById('onlineMenu').style.display='none';return;}
 lobbyStartButton(true,'PLAY SOLO');
 // Testing settings in the address (relay, lag, jitter) are carried over.
 const go=q=>{saveProfile();const keep={};for(const k of ['relay','lag','jitter'])if(NET_PARAMS.get(k))keep[k]=NET_PARAMS.get(k);location.href=location.pathname+'?'+new URLSearchParams({...q,name:profileName(),color:profile.color,...keep});};
 const code=document.getElementById('joinCode');
 const join=()=>{const c=code.value.trim().toUpperCase();if(!/^[A-Z]{5}$/.test(c)){err.textContent='A room code is 5 letters, for example KPYLC.';code.focus();return;}go({mp:c});};
 document.getElementById('hostBtn').onclick=e=>{e.stopPropagation();go({mp:'new'});};
 document.getElementById('joinBtn').onclick=e=>{e.stopPropagation();join();};
 code.addEventListener('click',e=>e.stopPropagation());
 code.addEventListener('keydown',e=>{if(e.key==='Enter')join();});
}
function drawPlayerRing(s){const a=s.avatar;ctx.save();ctx.strokeStyle=s.color;ctx.globalAlpha=.75;ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(a.x,a.y+9,21,8,0,0,6.283);ctx.stroke();ctx.restore();}
let lastBusyToast=-99;
function fightBusyToast(){if(state.time-lastBusyToast<4)return;lastBusyToast=state.time;toast('ANOTHER FIGHT IS IN PROGRESS · FINISH IT FIRST');}
// ---- Local co-op test mode: ?coop=2 (up to 4) adds computer-controlled allies -----------------------------
// Allies follow the local player, fight nearby enemies, and revive downed teammates. They feed the same
// input/actions a human or network player would.
const COOP_PLAYERS=clamp(Number(new URLSearchParams(location.search).get('coop'))||1,1,4);
for(let i=1;i<COOP_PLAYERS&&(!NET_PARAMS.get('mp')||NET_PARAMS.get('mp')==='new');i++){const s=addPlayer('Ally '+i);s.bot={think:0,spell:i};}
function driveBots(dt){
 for(const s of slots){
  if(!s.bot)continue;const b=s.bot,a=s.avatar,L=s.live,lead=localSlot.avatar;
  if(!state.started||s.sim.dead){L.holdAttack=false;continue;}
  b.think-=dt;if(b.think>0)continue;b.think=.2;
  const downed=slots.find(o=>o!==s&&o.sim.downed&&Math.hypot(o.avatar.x-a.x,o.avatar.y-a.y)<900);
  if(downed){L.holdAttack=false;queueAction({type:'moveTo',x:downed.avatar.x+18,y:downed.avatar.y+6},s);continue;}
  const toLead=Math.hypot(a.x-lead.x,a.y-lead.y);
  if(toLead>1600){a.x=lead.x+40*s.id;a.y=lead.y+30;continue;} // test helper: allies catch up instantly
  let foe=null,fd=480;
  for(const e of [...enemies,boss]){if((e===boss?!boss.alive:e.hp<=0))continue;const d=Math.hypot(e.x-a.x,e.y-a.y);if(d<fd&&Math.hypot(e.x-lead.x,e.y-lead.y)<750){fd=d;foe=e;}}
  if(foe){
   L.aimWorld={x:foe.x,y:foe.y};L.holdAttack=true;
   const ang=Math.atan2(a.y-foe.y,a.x-foe.x)+.6*(s.id%2?1:-1);queueAction({type:'moveTo',x:foe.x+Math.cos(ang)*120,y:foe.y+Math.sin(ang)*120},s);
   b.spell=(b.spell+1)%4;if(Math.random()<.35)queueAction({type:'cast',slot:b.spell},s);
  }else{
   L.holdAttack=false;L.aimWorld=null;
   if(toLead>200){const ang=s.id*2.1;queueAction({type:'moveTo',x:lead.x+Math.cos(ang)*90,y:lead.y+Math.sin(ang)*90},s);}
  }
 }
}
// ===========================================================================================================
// ---- Networking (Phase 4) ---------------------------------------------------------------------------------
// Roles (NET.role): 'solo' (default) · 'host' (?mp=new: runs the world, others join) · 'guest' (?mp=CODE).
// Split authority: a guest moves its own player and decides whether bullets and telegraphed attacks hit it
// (fair dodging under lag). The host runs everything else: enemies, bosses, melee hits, damage dealt, loot,
// HP, quests. It streams a snapshot to each guest SEND_HZ times per second: only fields that changed, only
// things near that guest, and each bullet/telegraph once when it spawns.
// Messages (payload of the relay's {t:'send'}):
//   guest -> host  {k:'join'} {k:'hello',name,seed} {k:'state',...} 20/s  {k:'act',a} {k:'hit',dmg,inv}
//   host -> guest  {k:'seed',seed} {k:'welcome',id} {k:'full'} {k:'snap',...} 20/s
// ===========================================================================================================
const GUEST_ACTIONS=new Set(['character','cast','attack','dash','interact','equip','buy','talent','openTalents','closeTalents','closeShop','usePotion','frontAction','menuPause']);
const HAZARD_LISTS=()=>[['S',enemyShots],['P',projectiles],['R',ritual.marks],['B',blood.marks],['H',voidEncounter.holes],['G',voidEncounter.rings],['F',frontierHazards],['D',dungeon.hazards]];
const ENT_SKIP=new Set(['ai','patrol','homeX','homeY','homePatrolIndex','respawnDelay','rareRespawn','rewarded','eid','returnPatrolIndex']);
const OWN_AVATAR_SKIP=new Set(['inv','dash','dashX','dashY','dashCd','walkCycle','walkBlend','face']);
let nextEid=1;
// Which events a player should see: their own, global ones, and things happening near them.
function eventVisibleTo(e,s){
 if(e.type==='natureVoice')return e.pid===s.id;
 if(LOCAL_ONLY_EVENTS.has(e.type))return e.pid===undefined||e.pid===s.id;
 if(e.pid===0||e.type==='victory')return true;
 const a=s.avatar,near=(x,y)=>Math.abs(x-a.x)<1400&&Math.abs(y-a.y)<1000;
 if(e.type==='burst')return near(e.x,e.y);
 if(e.type==='damageNumber')return near(e.n.x,e.n.y);
 if(e.type==='bloodArc')return near(e.fx.x1,e.fx.y1);
 if(e.pid===undefined||e.pid===s.id)return true;
 const o=slotById(e.pid);return !o||near(o.avatar.x,o.avatar.y);
}
function netName(){return profileName();}
function netBadge(){
 if(!NET.badge){NET.badge=document.createElement('div');NET.badge.id='netBadge';NET.badge.className='panel';NET.badge.style.cssText='position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:4;padding:6px 12px;font:11px/1.5 system-ui;color:#cfe6f5;pointer-events:none;white-space:nowrap';document.body.appendChild(NET.badge);}
 const ping=NET.conn&&NET.conn.rtt!=null?` · ping ${Math.round(NET.conn.rtt)} ms`:'';
 NET.badge.textContent=NET.role==='host'?(NET.room?`HOSTING · ROOM ${NET.room} · ${slots.length} player${slots.length>1?'s':''}${ping}`:`HOSTING · ${NET.status}`):`ROOM ${NET.room||NET_PARAMS.get('mp')} · ${NET.status}${NET.status==='connected'?` · ${slots.length} player${slots.length>1?'s':''}`:''}${ping}`;
}
function netStart(){
 const mp=NET_PARAMS.get('mp');if(!mp)return;
 const common={relay:NET_PARAMS.get('relay'),lag:NET_PARAMS.get('lag'),jitter:NET_PARAMS.get('jitter'),
  onError:r=>{NET.status='error: '+r;netBadge();},onClose:()=>{if(NET.status!=='host left')NET.status='disconnected';netBadge();}};
 if(mp==='new'){
  NET.role='host';NET.status='connecting…';localSlot.name=netName();lobbyStartButton(false,'CREATING ROOM…');
  NET.conn=connectRelay({...common,name:localSlot.name,onWelcome:m=>{NET.room=m.room;NET.status='hosting';netBadge();showRoomInfo();lobbyStartButton(true,'ENTER THE HOLLOW');},onMessage:netHostReceive,onPeerLeave:netHostPeerLeft});
 }else{
  NET.role='guest';NET.status='joining…';NET.room=mp.toUpperCase();localSlot.name=netName();
  NET.conn=connectRelay({...common,room:NET.room,name:localSlot.name,onWelcome:()=>NET.conn.send({k:'join'},'host'),onMessage:netGuestReceive,
   onHostLeft:()=>{NET.status='host left';netBadge();toast('THE HOST LEFT · SESSION ENDED');flushEvents();}});
 }
 netBadge();setInterval(netBadge,1000);
}
// ---- Host side ----
function netHostReceive(d,from){
 if(!d||typeof d!=='object')return;
 const s=NET.peers.get(from);
 if(d.k==='join'){NET.conn.send({k:'seed',seed:worldSeed,revision:worldRevision()},from);return;}
 if(d.k==='hello'){
  if(d.revision!==worldRevision()){NET.conn.send({k:'version'},from);return;}
  if(d.seed!==worldSeed){NET.conn.send({k:'seed',seed:worldSeed,revision:worldRevision()},from);return;}
  if(s)return;
  if(slots.length>=4){NET.conn.send({k:'full'},from);return;}
  const slot=addPlayer(String(d.name||'Player').slice(0,16));asPlayer(slot,()=>chooseOrigin(d.classId,d.raceId,false));slot.color=PLAYER_COLORS[freeColor(d.color,slot)];
  slot.remote=true;slot.peer=from;slot.enc=new DeltaEncoder();slot.known=new Set();slot.sentEnts=new Set();slot.privDirty=true;slot.avatar.tp=0;
  NET.peers.set(from,slot);
  NET.conn.send({k:'welcome',id:slot.id},from);
  emit({type:'toast',text:`${slot.name.toUpperCase()} JOINED THE HOLLOW`,pid:0});
  return;
 }
 if(!s)return;
 if(d.k==='state'){
  const a=s.avatar;
  // Sanity check (catches bugs, not cheaters): ignore jumps no legal move could make (Riftstep + dash + walking).
  const jump=Number.isFinite(d.x)?Math.hypot(d.x-a.x,d.y-a.y):0;if(jump>520&&d.tp===(a.tp||0)){NET.rejected=(NET.rejected||0)+1;a.tp=(a.tp||0)+1;return;} // send the guest back to the last good position
  if(!s.sim.dead&&!s.sim.talentsPaused&&!s.sim.shopOpen&&d.tp===(a.tp||0)&&Number.isFinite(d.x)&&Number.isFinite(d.y)){
   if(dungeonInside(d.x,d.y)!==dungeonInside(a.x,a.y)||d.x>OVERWORLD_WIDTH&&!dungeonInside(d.x,d.y)){a.tp=(a.tp||0)+1;return;}a.x=clamp(d.x,a.r,world.w-a.r);a.y=clamp(d.y,a.r,world.h-a.r);a.face=+d.face||0;a.walkCycle=+d.wc||0;a.walkBlend=+d.wb||0;s.sim.rockHop=+d.rh||0;
  }
  s.live.holdAttack=!s.sim.talentsPaused&&!s.sim.shopOpen&&!!d.hold;s.live.aimWorld=d.aim&&Number.isFinite(d.aim.x)?{x:d.aim.x,y:d.aim.y}:null;
 }else if(d.k==='act'&&d.a&&GUEST_ACTIONS.has(d.a.type)){
  const a={...d.a};if(a.aim&&Number.isFinite(a.aim.x))s.live.aimWorld={x:a.aim.x,y:a.aim.y};
  queueAction(a,s);
 }else if(d.k==='profile'){
  s.name=String(d.name||s.name).slice(0,16);s.color=PLAYER_COLORS[freeColor(d.color,s)];
 }else if(d.k==='hit'){
  // The guest decided it was hit by a bullet/telegraph; the host owns the HP number.
  asPlayer(s,()=>{if(state.dead)return;player.hp=Math.max(0,player.hp-reduceIncoming(clamp(+d.dmg||0,0,1000)));player.inv=Math.max(player.inv,clamp(+d.inv||0,0,3));if(player.hp<=0){state.dead=true;endScreen(false);}});
 }
}
function netHostPeerLeft(peer){
 const s=NET.peers.get(peer);if(!s)return;
 NET.peers.delete(peer);slots.splice(slots.indexOf(s),1);
 emit({type:'toast',text:`${s.name.toUpperCase()} LEFT`,pid:0});
}
function pruneEnt(e){const o={};for(const k in e){if(ENT_SKIP.has(k))continue;const v=e[k];if(typeof v==='function'||v===undefined)continue;o[k]=compact(v);}if(e.ai)o.ai={state:e.ai.state};return o;}
// Encounter objects: hazard lists travel separately, entity references become {$e:eid}.
function pruneEnc(o,skip){const r={};for(const k in o){if(skip.includes(k))continue;const v=o[k];if(typeof v==='function'||v===undefined)continue;r[k]=v&&typeof v==='object'&&enemies.includes(v)?{$e:(v.eid??=nextEid++)}:compact(v);}return r;}
function buildSnapshot(g,events){
 const enc=g.enc,ga=g.avatar,near=o=>Math.abs(o.x-ga.x)<1500&&Math.abs(o.y-ga.y)<1100;
 const msg={k:'snap',t:+state.time.toFixed(3),st:state.started,won:state.won,rr:state.ritualRetryAt};
 msg.pl=slots.map(s=>{
  const own=s===g,p={id:s.id},av={};
  for(const k in s.avatar){if(own&&OWN_AVATAR_SKIP.has(k))continue;av[k]=compact(s.avatar[k]);}
  const da=enc.diff('a'+s.id,av);if(da)p.a=da;
  const ds=enc.diff('s'+s.id,{dead:s.sim.dead,downed:s.sim.downed,downedAge:compact(s.sim.downedAge),reviveProgress:compact(s.sim.reviveProgress),deathAge:compact(s.sim.deathAge),deathSequence:s.sim.deathSequence,rockHop:compact(s.sim.rockHop)});if(ds)p.s=ds;
  const dm=enc.diff('m'+s.id,{name:s.name,color:s.color});if(dm)p.m=dm;
  return p;
 });
 // The guest's own private data: inventory and skills only when they changed (ui events), the rest by diff.
 const mine={sim:compact({selectedSkill:g.sim.selectedSkill,skillCooldowns:g.sim.skillCooldowns,talentsPaused:g.sim.talentsPaused,shopOpen:g.sim.shopOpen}),
  progress:compact(g.progress),chests:chests.map((c,i)=>c.openedBy&&c.openedBy.has(g.id)?i:-1).filter(i=>i>=0),shards:shards.map(s=>s.got)};
 if(g.privDirty){g.privDirty=false;Object.assign(mine,{skills:compact(g.skills),gear:compact(g.gear),bag:compact(g.bag),loot:compact(g.lootState)});}
 const dme=enc.diff('me',mine);if(dme)msg.me=dme;
 // Enemies and cows near the guest (plus every boss-fight entity), as deltas.
 const isFight=e=>e===blood.entity||e===ritual.entity||e===voidEncounter.entity||isBlood(e)||e.kind==='horrorGod'||e.kind==='voidEntity';
 const cur=new Set();
 const pack=(list,out,ids)=>{for(const e of list){if(!(e.hp>0)||(!near(e)&&!isFight(e)))continue;e.eid??=nextEid++;ids.push(e.eid);cur.add(e.eid);const d=enc.diff('e'+e.eid,pruneEnt(e));if(d){d.id=e.eid;out.push(d);}}};
 msg.e=[];msg.ids=[];pack(enemies,msg.e,msg.ids);
 msg.c=[];msg.cids=[];pack(cows,msg.c,msg.cids);
 for(const id of g.sentEnts)if(!cur.has(id))enc.forget('e'+id);g.sentEnts=cur;
 const db=enc.diff('boss',compact(boss));if(db)msg.boss=db;
 const enc2={b:enc.diff('blood',pruneEnc(blood,['marks','vx','vy'])),r:enc.diff('ritual',pruneEnc(ritual,['marks'])),a:enc.diff('arena',compact(arena)),v:enc.diff('void',pruneEnc(voidEncounter,['holes','rings'])),f:enc.diff('frontier',compact(frontierEncounter)),d:enc.diff('dungeon',pruneEnc(dungeon,['hazards']))};
 for(const k in enc2)if(enc2[k])(msg.enc??={})[k]=enc2[k];
 // Bullets, projectiles and telegraphs: sent once when they appear, removal announced.
 const live=new Set();msg.sp=[];msg.dp=[];
 for(const [tag,arr] of HAZARD_LISTS())for(const h of arr){if(h.hid==null)continue;live.add(h.hid);if(!g.known.has(h.hid)){g.known.add(h.hid);msg.sp.push([tag,compact(h)]);}}
 for(const hid of g.known)if(!live.has(hid)){g.known.delete(hid);msg.dp.push(hid);}
 msg.pk=pickups.filter(p=>p.pid===g.id&&near(p)).map(p=>compact({x:p.x,y:p.y,type:p.type,bob:p.bob,life:p.life}));
 msg.fx={storm:compact(stormZones.filter(near)),nova:compact(frostNovaFx.filter(near))};
 msg.ev=events.filter(e=>eventVisibleTo(e,g));
 return msg;
}
function netHostSend(dt){
 NET.sendAcc+=dt;if(NET.sendAcc<1/NET.SEND_HZ)return;NET.sendAcc=0;
 const events=NET.outEvents.splice(0);
 for(const e of events)if(e.type==='ui'&&e.pid!==undefined){const s=slotById(e.pid);if(s&&s.remote)s.privDirty=true;}
 for(const s of NET.peers.values())NET.conn.send(buildSnapshot(s,events),s.peer);
}
// ---- Guest side ----
function netGuestReceive(d){
 if(!d||typeof d!=='object')return;
 if(d.k==='seed'){
  if(d.revision!==worldRevision()){NET.status='update required';netBadge();return;}
  if(d.seed!==worldSeed){const q=new URLSearchParams(location.search);q.set('seed',d.seed);location.replace('?'+q);return;} // rebuild the host's world
  NET.conn.send({k:'hello',name:localSlot.name,color:profile.color,classId:profile.classId,raceId:profile.raceId,seed:worldSeed,revision:worldRevision()},'host');return;
 }
 if(d.k==='welcome'){NET.myId=d.id;localSlot.id=d.id;NET.status='connected';netBadge();showRoomInfo();applyProfile();const b=document.getElementById('start');if(b){b.disabled=false;b.style.opacity='';b.textContent='ENTER THE HOLLOW';}const sub=document.getElementById('sub');if(sub)sub.textContent='CONNECTED · RIGHT CLICK MOVE · 1–5 CAST · HOLD LEFT CLICK ATTACK · SPACE DASH';return;}
 if(d.k==='version'){NET.status='update required';netBadge();lobbyStartButton(false,'UPDATE REQUIRED');return;}
 if(d.k==='full'){NET.status='room full';netBadge();return;}
 if(d.k==='snap'&&NET.myId!=null)netGuestApply(d);
}
function guestInterp(o,key){let i=NET.interps.get(key);if(!i){i=new Interp();NET.interps.set(key,i);}return i;}
function netGuestApply(m){
 const now=performance.now();
 state.started=m.st;state.won=m.won;state.ritualRetryAt=m.rr;
 state.time=Math.abs(m.t-state.time)>1?m.t:state.time+(m.t-state.time)*.2;
 // Players.
 const seen=new Set([localSlot.id]);
 for(const p of m.pl){
  seen.add(p.id);
  let s=slotById(p.id);
  if(!s){const t=structuredClone(newPlayerTemplate);s=makeSlot(p.id,'Player '+p.id,{...t,mouseWorld:{x:0,y:0,known:false},live:{keys:{},holdAttack:false,aimX:0,aimY:0}});s.remote=true;}
  if(p.m)Object.assign(s,p.m);
  if(p.s)Object.assign(s.sim,p.s);
  if(p.a){
   if(s===localSlot){
    // Remember where the host has me (deltas only carry changed fields); use it when the host teleports me.
    if(p.a.x!==undefined)s.hostX=p.a.x;if(p.a.y!==undefined)s.hostY=p.a.y;
    const tp=p.a.tp;const jumped=tp!==undefined&&tp!==(s.avatar.tp||0);
    for(const k in p.a)if(k!=='x'&&k!=='y')s.avatar[k]=p.a[k];
    if(jumped){s.avatar.x=s.hostX??s.avatar.x;s.avatar.y=s.hostY??s.avatar.y;state.moveTarget=null;}
   }else{
    for(const k in p.a)if(k!=='x'&&k!=='y')s.avatar[k]=p.a[k];
    if(p.a.x!==undefined||p.a.y!==undefined)guestInterp(s,'p'+s.id).push(now,p.a.x??s.avatar.x,p.a.y??s.avatar.y);
   }
  }
 }
 for(let i=slots.length-1;i>=0;i--)if(!seen.has(slots[i].id))slots.splice(i,1);
 // My private data.
 if(m.me){
  const me=localSlot,d=m.me;
  if(d.sim)Object.assign(me.sim,d.sim);if(d.progress)me.progress=d.progress;
  if(d.skills)d.skills.forEach((k,i)=>Object.assign(me.skills[i],k));
  if(d.gear){for(const k of Object.keys(me.gear))if(!(k in d.gear))delete me.gear[k];Object.assign(me.gear,d.gear);}
  if(d.bag){me.bag.length=0;me.bag.push(...d.bag);}
  if(d.loot)Object.assign(me.lootState,d.loot);
  if(d.chests)for(const c of chests){c.openedBy?.delete(me.id);}
  if(d.chests)for(const i of d.chests)(chests[i].openedBy??=new Set()).add(me.id);
  if(d.shards)d.shards.forEach((g,i)=>{if(shards[i])shards[i].got=g;});
 }
 // Enemies and cows.
 const applyEnts=(list,ids,arr,prefix)=>{
  for(const d of list){let o=NET.ents.get(d.id);const fresh=!o;if(fresh){o={eid:d.id};NET.ents.set(d.id,o);}
   for(const k in d)if(k!=='id'&&k!=='x'&&k!=='y')o[k]=d[k];
   if(d.x!==undefined||d.y!==undefined){const x=d.x??o.x,y=d.y??o.y;if(fresh){o.x=x;o.y=y;guestInterp(o,prefix+d.id).reset(now,x,y);}else guestInterp(o,prefix+d.id).push(now,x,y);}
  }
  arr.length=0;for(const id of ids){const o=NET.ents.get(id);if(o)arr.push(o);}
 };
 applyEnts(m.e,m.ids,enemies,'e');applyEnts(m.c,m.cids,cows,'e');
 const alive=new Set([...m.ids,...m.cids]);for(const id of NET.ents.keys())if(!alive.has(id))NET.ents.delete(id);
 if(m.boss){for(const k in m.boss)if(k!=='x'&&k!=='y')boss[k]=m.boss[k];if(m.boss.x!==undefined||m.boss.y!==undefined)guestInterp(boss,'boss').push(now,m.boss.x??boss.x,m.boss.y??boss.y);}
 // Boss fights; entity references point at our copies of those enemies.
 const ref=v=>v&&typeof v==='object'&&v.$e!==undefined?NET.ents.get(v.$e)||null:v;
 if(m.enc){
  for(const [k,obj] of [['b',blood],['r',ritual],['a',arena],['v',voidEncounter],['f',frontierEncounter],['d',dungeon]])if(m.enc[k])for(const f in m.enc[k])obj[f]=ref(m.enc[k][f]);
 }
 for(const obj of [blood,ritual,voidEncounter])if(obj.entity&&obj.entity.$e!==undefined)obj.entity=ref(obj.entity);
 // Hazards: add new ones, remove announced ones. We simulate them ourselves from here on.
 const lists=Object.fromEntries(HAZARD_LISTS());
 for(const [tag,h] of m.sp)if(lists[tag])lists[tag].push(h);
 if(m.dp.length){const gone=new Set(m.dp);for(const arr of Object.values(lists))for(let i=arr.length-1;i>=0;i--)if(gone.has(arr[i].hid))arr.splice(i,1);}
 pickups.length=0;for(const p of m.pk)pickups.push({...p,pid:localSlot.id});
 stormZones.length=0;stormZones.push(...m.fx.storm);frostNovaFx.length=0;frostNovaFx.push(...m.fx.nova);
 for(const e of m.ev)applyEvent(e);
}
// Smooth display of everything the host moves: render NET.INTERP_MS in the past.
function netInterpolate(){
 const t=performance.now()-NET.INTERP_MS;
 for(const o of [...enemies,...cows]){const i=NET.interps.get('e'+o.eid);const p=i&&i.sample(t);if(p){o.x=p.x;o.y=p.y;}}
 for(const s of slots)if(s!==localSlot){const i=NET.interps.get('p'+s.id);const p=i&&i.sample(t);if(p){s.avatar.x=p.x;s.avatar.y=p.y;}}
 const bi=NET.interps.get('boss');const bp=bi&&bi.sample(t);if(bp){boss.x=bp.x;boss.y=bp.y;}
}
function aimWorldNow(){return {x:input.aimX+cam.x,y:input.aimY+cam.y};}
// Guest: my own actions. Movement-type actions happen here immediately; everything is also sent to the host.
function guestAction(a){
 if(a.type==='moveTo'){state.moveTarget=a.x==null?null:{x:a.x,y:a.y};return;}
 if(!GUEST_ACTIONS.has(a.type))return;
 if(a.type==='dash'&&blood.state!=='summoning')dash(a.allowSkip!==false);
 if(a.type==='cast'||a.type==='attack'){a={...a,aim:a.aim||aimWorldNow()};player.face=Math.atan2(a.aim.y-player.y,a.aim.x-player.x);}
 if(a.type==='cast'&&a.slot===4&&state.started&&!state.dead&&!state.talentsPaused&&state.skillCooldowns[4]<=0&&player.energy>=skills[4].cost)riftstepMove(Math.cos(player.face),Math.sin(player.face));
 NET.conn.send({k:'act',a},'host');
}
// Guest tick: my own player and the hazards that can hit me; everything else comes from the host.
function guestUpdate(dt){
 const me=localSlot;
 asPlayer(me,()=>{state.input={keys:{...me.live.keys},holdAttack:me.live.holdAttack,aimX:me.live.aimX,aimY:me.live.aimY};for(const a of me.actions.splice(0))guestAction(a);});
 state.time+=dt;
 netInterpolate();
 for(const p of projectiles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
 for(let i=projectiles.length-1;i>=0;i--)if(projectiles[i].life<=0)projectiles.splice(i,1);
 for(const it of pickups)it.bob=(it.bob||0)+dt*5;
 if(!state.started||state.won)return;
 if(!state.dead){tickPlayerTimers(dt);updateLocalPlayer(dt);if(state.input.holdAttack){const a=aimWorldNow();player.face=Math.atan2(a.y-player.y,a.x-player.x);}}
 emitMuted=true;
 try{tickEnemyShots(dt);tickRitualMarks(dt);tickBloodMarks(dt);if(blood.beam&&blood.beam.age>=1.35&&blood.entity)beamHitCheck(blood.beam);if(blood.special)tickEclipse(dt);tickVoidHoles(dt,voidEncounter.phase||1);tickVoidRings(dt,voidEncounter.phase||1);tickFrontierHazards(dt);tickDungeonHazards(dt);}
 finally{emitMuted=false;}
 cam.x=clamp(player.x-W/2,0,Math.max(0,cameraRight()-W));cam.y=clamp(player.y-H/2,0,Math.max(0,world.h-H));
}
function netGuestSend(dt){
 NET.sendAcc+=dt;if(NET.sendAcc<1/NET.SEND_HZ||NET.myId==null)return;NET.sendAcc=0;
 const a=localSlot.avatar,aim=aimWorldNow();
 NET.conn.send({k:'state',x:+a.x.toFixed(1),y:+a.y.toFixed(1),face:+a.face.toFixed(3),wc:+a.walkCycle.toFixed(2),wb:+a.walkBlend.toFixed(2),rh:+(localSlot.sim.rockHop||0).toFixed(2),tp:a.tp||0,hold:!!input.holdAttack,aim:{x:Math.round(aim.x),y:Math.round(aim.y)}},'host');
}
// Called once per frame from the main loop.
function netFrame(dt){if(NET.role==='host')netHostSend(dt);else if(NET.role==='guest')netGuestSend(dt);}

// Register the shared game objects in `state`, so the complete simulation state is reachable from one object.
// (Code still uses the direct names; these are the same objects, always mutated in place, never reassigned.)
Object.assign(state,{player,skills,gear,bag,lootState,shards,shrine,boss,enemies,cows,projectiles,enemyShots,pickups,frostNovaFx,stormZones,ritual,blood,arena,voidEncounter,chests});
// Test/debug hook. `?manual` stops the real-time loop so tests can step the simulation with a fixed dt.
const manualMode=new URLSearchParams(location.search).has('manual');
// Visual-only data excluded from snapshots: it uses Math.random and never affects gameplay.
const SNAPSHOT_SKIP=new Set(['particles','bloodArcFx','boltSeed','boltPulse','jitter','damageNumbers','hid','born','pid','eid','tp']);
function simSnapshot(){const seen=new WeakSet();const ser=v=>{if(typeof v==='number')return Number.isFinite(v)?Math.round(v*1000)/1000:String(v);if(v===null||typeof v!=='object')return v;if(v instanceof HTMLElement||v instanceof HTMLCanvasElement||v instanceof Image)return undefined;if(seen.has(v))return '<ref>';seen.add(v);if(Array.isArray(v))return v.map(ser);const o={};for(const k of Object.keys(v)){if(SNAPSHOT_SKIP.has(k)||typeof v[k]==='function')continue;const s=ser(v[k]);if(s!==undefined)o[k]=s;}return o;};
 const party=slots.length>1?slots.map(p=>({id:p.id,avatar:p.avatar,skills:p.skills,gear:p.gear,bagSize:p.bag.length,loot:p.lootState,dead:p.sim.dead,downed:p.sim.downed,cooldowns:p.sim.skillCooldowns})):undefined;
 return ser({party,progress:slots.map(s=>s.progress),dungeon,frontierEncounter,time:state.time,dead:state.dead,won:state.won,started:state.started,deathAge:state.deathAge,deathSequence:state.deathSequence,talentsPaused:state.talentsPaused,shopOpen:state.shopOpen,selectedSkill:state.selectedSkill,skillCooldowns:state.skillCooldowns,dogmonkeyWaveIn:state.dogmonkeyWaveIn,ritualRetryAt:state.ritualRetryAt,nextLootItemId:state.nextLootItemId,expansionItemId:state.expansionItemId,moveTarget:state.moveTarget,player,skills,gear,bag,lootState,shards,shrine,boss,enemies,cows,projectiles,enemyShots,pickups,frostNovaFx,stormZones,ritual,blood,arena,voidEncounter,chests:chests.map(c=>[chestOpened(c),c.rarity])});}
let dbgSlot=null;const dbgS=()=>dbgSlot||localSlot;
window.__riftboundDebug={worldSeed,revision:worldRevision(),dungeonDetails:()=>({entrance:{...dungeonEntrance},rooms:dungeonRooms.map(r=>({...r})),state:{...dungeon},chests:chests.length}),worldDetails:()=>({width:OVERWORLD_WIDTH,height:world.h,discoveries:discoveries.map(o=>({id:o.id,x:o.x,y:o.y,kind:o.kind,region:o.region})),waypoints:waypoints.length,quests:frontQuests.length,props:wildDecor.length,weights:regionWeights(10000,3500)}),worldHash(){const r=v=>Math.round(v*100)/100;return hashString(JSON.stringify([terrainSeed,obstacles.map(o=>[r(o.x),r(o.y),r(o.r)]),trees.map(t=>[r(t.x),r(t.y),r(t.r)]),chests.map(c=>[r(c.x),r(c.y),c.rarity]),discoveries.map(o=>[o.id,r(o.x),r(o.y)]),waypoints.map(o=>[o.id,r(o.x),r(o.y)])])).toString(16);},counts:()=>({rocks:obstacles.length,trees:trees.length,chests:chests.length}),
 manual:manualMode,
 start(){start();},
 step(dt,n=1){for(let k=0;k<n;k++){update(dt);flushEvents();updateEffects(dt);}renderHud();},
 render(){draw();},
 // use(id): later calls drive that player (default: the local player). addPlayer(name) adds one and returns its id.
 use(id){dbgSlot=id==null?null:slotById(id);},
 addPlayer(name){return addPlayer(name).id;},
 keys(obj){dbgS().live.keys={...obj};},
 moveTo(x,y){queueAction({type:'moveTo',x,y},dbgS());},
 aim(x,y){const s=dbgS();if(s!==localSlot){s.live.aimWorld={x,y};s.avatar.face=Math.atan2(y-s.avatar.y,x-s.avatar.x);return;}input.aimX=x-cam.x;input.aimY=y-cam.y;mouseWorld.x=x;mouseWorld.y=y;mouseWorld.known=true;player.face=Math.atan2(y-player.y,x-player.x);},
 hold(on){dbgS().live.holdAttack=!!on;},
 cast(i){queueAction({type:'cast',slot:i},dbgS());},
 dash(){queueAction({type:'dash'},dbgS());},
 interact(){queueAction({type:'interact'},dbgS());},
 closeShop(){queueAction({type:'closeShop'},dbgS());},
 teleport(x,y){const s=dbgS();asPlayer(s,()=>{player.x=x;player.y=y;state.moveTarget=null;});},
 peek(){return {slots,player,enemies,cows,boss,shards,shrine,chests,arena,merchant,voidEncounter,blood,ritual,startingBloodAltar,projectiles,enemyShots,pickups,stormZones,frostNovaFx,bag,particles,damageNumbers,get dead(){return state.dead},get won(){return state.won},get time(){return state.time}};},
 net:()=>({role:NET.role,status:NET.status,room:NET.room,myId:NET.myId,players:slots.map(s=>({id:s.id,name:s.name,remote:!!s.remote,x:s.avatar.x,y:s.avatar.y,hp:s.avatar.hp,dead:s.sim.dead,downed:s.sim.downed,level:s.avatar.level})),sent:NET.conn?.sentBytes||0,received:NET.conn?.receivedBytes||0,rtt:NET.conn?.rtt}),
 // Test helper: a stationary enemy bullet at (x,y) that lives 1 s.
 spawnShot(x,y,damage=20){enemyShots.push(spawnHazard({x,y,vx:0,vy:0,life:1,r:9,damage}));},
 // Test helper: a dungeon warning circle at (x,y).
 spawnDungeonMark(x,y,r=60,damage=300){dungeonMark(x,y,r,damage,'root');},
 cam:()=>({x:cam.x,y:cam.y}),
 snapshot:simSnapshot
};
initCovenantWorld();setupLobby();setupOrigins();applyProfile();for(const s of slots)if(s.bot)s.color=PLAYER_COLORS[freeColor(s.id-1,s)];
netStart();
let last=0,qualityTime=0,qualityFrames=0,qualityCooldown=0,lastSkillPaint=-100;updateSkillHud();
// Fixed timestep: the simulation always advances in exact TICK steps (same on every machine);
// rendering interpolates between the last two ticks so motion stays smooth on any refresh rate.
const TICK=1/60,MAX_TICKS_PER_FRAME=6;let tickAcc=0;
const prevPos=new WeakMap();
function interpolated(){return [...slots.map(s=>s.avatar),boss,...enemies,...cows,...projectiles,...enemyShots,...pickups];}
function rememberPositions(){for(const o of interpolated()){let p=prevPos.get(o);if(!p)prevPos.set(o,p={x:0,y:0});p.x=o.x;p.y=o.y;}}
// Draw with every moving thing placed between its previous and current tick position (alpha 0..1),
// then put the real simulation positions back. Big jumps (teleport, respawn) are not smoothed.
function drawInterpolated(alpha){
 const moved=[];
 for(const o of interpolated()){const p=prevPos.get(o);if(!p)continue;const dx=o.x-p.x,dy=o.y-p.y;if(dx*dx+dy*dy>200*200||(!dx&&!dy))continue;moved.push(o,o.x,o.y);o.x=p.x+dx*alpha;o.y=p.y+dy*alpha;}
 const cx=cam.x,cy=cam.y;cam.x=clamp(player.x-W/2,0,Math.max(0,cameraRight()-W));cam.y=clamp(player.y-H/2,0,Math.max(0,world.h-H));
 try{draw();}finally{for(let i=0;i<moved.length;i+=3){moved[i].x=moved[i+1];moved[i].y=moved[i+2];}cam.x=cx;cam.y=cy;}
}
// Online games: browsers pause requestAnimationFrame in hidden or fully covered windows, which would freeze
// the world for everyone (host) or stop your character (guest). A worker timer (not paused) keeps the
// simulation and network running while hidden; it skips drawing.
let lastRafAt=0;
if(NET_PARAMS.get('mp')&&typeof Worker!=='undefined'){
 const ticker=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'],{type:'text/javascript'})));
 ticker.onmessage=()=>{const now=performance.now();if(now-lastRafAt>120)loop(now,true);};
}
function loop(ts,background=false){if(manualMode){if(!background)requestAnimationFrame(loop);return;}if(!background)lastRafAt=performance.now();const elapsed=last?ts-last:16.67;last=ts;const dt=Math.min(elapsed/1000,.10);
 tickAcc+=dt;let ticks=0;
 driveBots(dt);
 while(tickAcc>=TICK&&ticks<MAX_TICKS_PER_FRAME){rememberPositions();update(TICK);flushEvents();tickAcc-=TICK;ticks++;}
 if(ticks===MAX_TICKS_PER_FRAME)tickAcc=Math.min(tickAcc,TICK);
 netFrame(dt);if(background)return;updateEffects(dt);renderHud();if(ts-lastSkillPaint>=65){updateSkillHud();lastSkillPaint=ts;}updateAudio();drawInterpolated(tickAcc/TICK);frontierFrame(elapsed);
 // Adjust only after sustained slow frames, not isolated spikes. CSS HUD remains full resolution.
 if(state.started&&!state.talentsPaused&&!state.dead&&!state.won&&!document.hidden){qualityTime+=elapsed;qualityFrames++;qualityCooldown=Math.max(0,qualityCooldown-elapsed);if(qualityTime>=1600){const ms=qualityTime/qualityFrames;if(frontSettings.quality==='auto'&&ms>20.5&&renderQuality>.56&&qualityCooldown===0){renderQuality=Math.max(.56,renderQuality-.14);resize();qualityCooldown=2400;}else if(frontSettings.quality==='auto'&&ms<16.8&&renderQuality<1&&qualityCooldown===0){renderQuality=Math.min(1,renderQuality+.07);resize();qualityCooldown=3500;}qualityTime=0;qualityFrames=0;}}
 requestAnimationFrame(loop);
}restoreSavedCampaign();requestAnimationFrame(loop);
})();
