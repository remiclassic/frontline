import { MAP_HALF, WATER_Y } from '../world/Layout';
import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { PowerUse, PowerTarget } from './Powers';

/** The class bar and loot catalogue use the same cast definitions. */
export const GADGETS={
  grapple:{name:'Windline',duration:4,cooldown:23,description:'Reel toward a point ahead, up to 16 m. Move 10% faster for 4s. Manual cast.'},
  sentry:{name:'Acorn sentry',duration:9,cooldown:40,description:'Plant a crystal turret. It pulses for 12 damage each second against one visible foot soldier within 18 m.'},
  bulwark:{name:'Amber barricade',duration:8,cooldown:43,description:'Plant a 5 m shield that blocks half the damage to allies on foot, up to 60 damage total.'},
  rally:{name:'Dawn banner',duration:9,cooldown:34,description:'Squadmates within 10 m recover 25% stamina per second and shake off suppression.'},
  recall:{name:'Hearth recall',duration:5,cooldown:85,description:'Return to camp and keep full stamina for 5s. Manual cast. Leave cargo behind before recalling.'},
  tracker:{name:'Trailseeker',duration:12,cooldown:36,description:'Place a sensor that tracks up to four nearby beasts within 90 m every two seconds.'},
  jammer:{name:'Static bloom',duration:4,cooldown:34,description:'Disrupt nearby foot soldiers within 12 m for 4s, suspending their attacks.'},
  cache:{name:'Waystation',duration:12,cooldown:45,description:'Place a supply station. Allies on foot within 5 m recover 30% of their maximum reserves once.'},
} as const;
export type GadgetId=keyof typeof GADGETS;
export const isGadget=(id:string):id is GadgetId=>Object.hasOwn(GADGETS,id);
export const GADGET_RADIUS={sentry:18,bulwark:5,rally:10,tracker:90,jammer:12,cache:5} as const;
type Area=keyof typeof GADGET_RADIUS;
const personal=(id:GadgetId)=>id==='grapple'||id==='recall';
export const plantedGadget=(id:string)=>isGadget(id)&&!personal(id);
export const gadgetRadius=(m:Match,id:Area)=>GADGET_RADIUS[id]*(1+(m.loot?.powers[id].radius??0)/100);
const strength=(m:Match,id:Area)=>1+(m.loot?.powers[id].skillPower??0)/100;
const sameLife=(m:Match,u:PowerUse)=>m.player===u.owner&&m.player.spawnCount===u.spawn&&m.player.state==='alive'&&!m.player.vehicle;
function nearby(m:Match,s:Soldier,u:PowerUse,r:number){
  return s.state==='alive'&&!s.vehicle&&s.pos.distanceToSquared(u.pos)<=r*r&&m.reachableSupply(s,u.pos.x,u.pos.y,u.pos.z,r)<Infinity;
}

/** A shared pool, spent only after checking range, floor and intervening walls. */
export function absorbBulwark(m:Match,s:Soldier,amount:number){
  // As in solo, intercept at most half the hit. Overlapping fields share
  // coverage without multiplying the percentage or wasting a second charge.
  if(m.liveSkills){
    for(const state of m.liveSkills.values()){
      const u=state.powers.bulwark;
      if(!u||u.shield<=0)continue;
      const result=absorbAt(m,s,amount,u);
      if(result!==amount)return result;
    }
    return amount;
  }
  return absorbAt(m,s,amount,m.powers.bulwark);
}
function absorbAt(m:Match,s:Soldier,amount:number,u?:PowerUse){
  if(!u||m.over||amount<=0||u.until<=m.time||s.team!==u.owner.team||!nearby(m,s,u,gadgetRadius(m,'bulwark')))return amount;
  const blocked=Math.min(u.shield,amount*.5);
  u.shield-=blocked;
  if(!u.shield){
    u.until=m.time;
    m.notice('Amber barricade depleted',true);
  }
  return amount-blocked;
}

function rally(m:Match,u:PowerUse,dt:number){
  const r=gadgetRadius(m,'rally'),gain=dt*.25*strength(m,'rally');
  for(const s of m.teams[u.owner.team]){
    if(s.squad!==u.owner.squad||!nearby(m,s,u,r))continue;
    s.suppress=0;
    s.stamina=Math.min(1,s.stamina+gain);
    if(s.stamina>=.4)s.winded=false;
    if(m.loot?.variant('rally'))s.taggedFor=0;
  }
}

function supply(m:Match,u:PowerUse) {
  const r=gadgetRadius(m,'cache'),fraction=.30*strength(m,'cache'),targets=u.targets??=[];
  for(const s of m.teams[u.owner.team]){
    if(!nearby(m,s,u,r)||targets.some(t=>t.entity===s))continue;
    let used=false;
    for(const slot of s.slots){
      const max=slot.def.reserve;
      if(slot.def.kind!=='gun'||max<=0||slot.reserve>=max)continue;
      slot.reserve=Math.min(max,slot.reserve+Math.ceil(max*fraction));
      used=true;
    }
    if(m.loot?.variant('cache')&&s.bandages<s.maxBandages){s.bandages++;used=true;}
    if(!used)continue;
    targets.push({entity:s,spawn:s.spawnCount});
    if(s===m.player)m.notice('Waystation · Supplies received',true);
  }
}

function track(m:Match,u:PowerUse){
  const r2=gadgetRadius(m,'tracker')**2,targets:PowerTarget[]=[];
  const beasts=m.hunt?[m.hunt]:(m.frontier??m.frostfall)?.wild.beasts??[];
  const life=Math.min(2.1,u.until-m.time);
  for(const beast of beasts.filter(b=>b.hp>0&&u.pos.distanceToSquared(b.pos)<=r2)
    .sort((a,b)=>u.pos.distanceToSquared(a.pos)-u.pos.distanceToSquared(b.pos)).slice(0,4)){
    targets.push({entity:beast});
    const {x,y,z}=beast.pos;
    m.addMark(u.owner.team,'ping',x,y+2,z,u.owner.name,beast.id,life);
  }
  if(m.loot?.variant('tracker'))for(const foe of m.teams[1-u.owner.team]){
    if(foe.state!=='alive'||foe.vehicle||foe.zombieRise||foe.pos.distanceToSquared(u.pos)>r2)continue;
    const {x,y,z}=foe.pos;
    // Never shorten another spotter's longer report.
    if(!m.marks.some(mark=>mark.soldier===foe&&mark.t0+mark.life>m.time+life))
      m.addMark(u.owner.team,'infantry',x,y+2,z,u.owner.name,'Trailseeker',life,foe);
    targets.push({entity:foe,spawn:foe.spawnCount});
    if(targets.length>=8)break;
  }
  u.targets=targets;
}

function jam(m:Match,u:PowerUse){
  const r2=gadgetRadius(m,'jammer')**2,targets=u.targets??=[];
  for(const s of m.teams[1-u.owner.team]){
    if(s.state!=='alive'||s.vehicle||s.zombie||s.pos.distanceToSquared(u.pos)>r2||targets.some(t=>t.entity===s))continue;
    const time=u.until-m.time;
    s.cooldown=Math.max(s.cooldown,time);
    s.burstLeft=0;
    s.suppress=1;s.suppressT=m.time;
    if(s.ai){s.ai.reactT=Math.max(s.ai.reactT,u.until);s.ai.seen=false;}
    if(m.loot?.variant('jammer'))s.taggedFor=Math.max(s.taggedFor,time);
    targets.push({entity:s,spawn:s.spawnCount});
  }
}

/** Use the same world trace as the permanent Warcamp wards. Store individual
 * contacts for the short light trails, never a reference to the shared trace. */
function sentry(m:Match,u:PowerUse){
  const origin=u.pos,r2=gadgetRadius(m,'sentry')**2,oy=origin.y+1.2;
  const visible=m.teams[1-u.owner.team].filter(s=>s.state==='alive'&&!s.vehicle&&!s.zombieRise&&s.pos.distanceToSquared(origin)<=r2)
    .sort((a,b)=>a.pos.distanceToSquared(origin)-b.pos.distanceToSquared(origin));
  const hits:PowerTarget[]=[];
  for(const s of visible){
    const {x,z}=s.pos,y=s.pos.y+s.eye*.75;
    const dx=x-origin.x,dy=y-oy,dz=z-origin.z,d=Math.hypot(dx,dy,dz);
    if(d<.05||m.smoked(origin.x,oy,origin.z,x,y,z))continue;
    if(m.trace(u.owner.team,origin.x,oy,origin.z,dx/d,dy/d,dz/d,d,null).soldier!==s)continue;
    hits.push({entity:s,spawn:s.spawnCount});
    if(hits.length>=(u.device?2:1))break;
  }
  u.targets=hits;
  u.pulseAt=m.time;
  for(const {entity} of hits){
    const s=entity as Soldier;
    if(m.loot?.variant('sentry')&&!m.marks.some(mark=>mark.soldier===s&&mark.t0+mark.life>m.time+2))
      m.addMark(u.owner.team,'infantry',s.pos.x,s.pos.y+2,s.pos.z,u.owner.name,'Acorn sentry',2,s);
    m.damage(s,12*strength(m,'sentry'),u.owner,false,false,GADGETS.sentry.name);
  }
}

function recall(m:Match,u:PowerUse){
  const p=u.owner;
  if(m.scenario||m.opts.training||m.frostfall||m.colossus||m.drop||m.loot?.competitive)
    return 'Recall unavailable in this mission';
  if(m.frontier?.evac)return 'Stay for final extraction';
  if(m.frontier?.load(p))return 'Bank your cargo before recalling';
  const base=m.spawnPoints(p.team).find(q=>q.kind==='hq'&&q.ok);
  if(!base)return 'No camp available';
  if(Math.hypot(base.x-p.pos.x,base.z-p.pos.z)<15)return 'Already near camp';
  const mate=u.device&&m.squad.find(s=>s!==p&&s.state==='down'&&!s.vehicle&&!s.draggedBy&&!s.reviver&&
    m.canReachPatient(p,s)&&!m.frontier?.load(s));
  const places:Soldier['pos'][]=[];
  for(let i=0;i<64;i++){
    const angle=i*2.399963,r=2+i*.12;
    const x=base.x+r*Math.cos(angle),z=base.z+r*Math.sin(angle),y=m.terrain.heightAt(x,z);
    if(y<=WATER_Y||Math.max(Math.abs(x),Math.abs(z))>MAP_HALF-1||m.nav.isBlocked(x,z)||
      m.col.resolveCircle({x,z},.55,y,1.9,0)||
      m.soldiers.some(s=>s.state!=='dead'&&(s.pos.x-x)**2+(s.pos.z-z)**2<(s.team===p.team?1.6:8)**2)||
      m.vehicles.some(v=>v.alive&&(v.pos.x-x)**2+(v.pos.z-z)**2<(Math.hypot(v.spec.hx,v.spec.hz)+.7)**2))continue;
    const spot=p.pos.clone().set(x,y,z);
    if(places.length&&places[0].distanceToSquared(spot)<2)continue;
    places.push(spot);
    if(!mate||places.length===2)break;
  }
  if(!places.length)return 'Camp landing blocked';
  if(m.powers.grapple)m.powers.grapple.anchor=undefined;
  p.pos.copy(places[0]);p.stamina=1;p.winded=false;
  if(m.loot?.variant('recall'))p.hp=Math.min(100,p.hp+20);
  if(mate&&places.length===2){
    mate.pos.copy(places[1]);
    m.revive(mate,p);
  }
  u.pos.copy(p.pos);
}

function grapple(m:Match,u:PowerUse){
  const s=u.owner;
  if(s.prone||m.colossus?.platforms.riders.has(s)||m.scenario?.journey?.carrier)return 'Stand on open ground';
  const pitch=Math.max(-.7,Math.min(.4,s.pitch));
  const ox=s.pos.x,oy=s.pos.y+s.eye,oz=s.pos.z;
  const dx=-Math.sin(s.yaw)*Math.cos(pitch),dy=Math.sin(pitch),dz=-Math.cos(s.yaw)*Math.cos(pitch);
  const hit=m.trace(s.team,ox,oy,oz,dx,dy,dz,16,null);
  if(hit.t<3)return 'Aim at least 3 m ahead';
  const distance=hit.t-.3,x=ox+dx*distance,z=oz+dz*distance;
  if(Math.max(Math.abs(x),Math.abs(z))>=MAP_HALF-1)return 'Aim inside the battlefield';
  u.anchor=s.pos.clone().set(x,oy+dy*distance,z);
}

/** Apply velocity through the regular movement solver, keeping substeps,
 * ceilings, vehicles and terrain collision identical to ordinary traversal. */
export function reelGrapple(m:Match,dt:number,body:{velX:number;velY:number;velZ:number;stepX:number;stepZ:number;onGround:boolean},interrupt:boolean){
  const u=m.powers.grapple;
  if(!u?.anchor||!sameLife(m,u)||u.until<=m.time)return;
  const p=u.owner,dx=u.anchor.x-p.pos.x,dz=u.anchor.z-p.pos.z,d=Math.hypot(dx,dz);
  if(interrupt||p.swimming||p.climbing||p.knockdownT>0||m.time-u.start>=1.1){
    u.anchor=undefined;
    return;
  }
  if(d<.75){
    u.anchor=undefined;
    body.velX=body.velZ=0;
    if(m.loot?.variant('grapple')){p.stamina=1;p.winded=false;}
    if(u.device&&m.loot)m.loot.shield=Math.min(m.loot.base.shield+24,m.loot.shield+12);
    return;
  }
  const speed=Math.min(18,(d-.45)/Math.max(dt,.001));
  body.velX=dx/d*speed;body.velZ=dz/d*speed;
  body.stepX=body.velX*dt;body.stepZ=body.velZ*dt;
  if(!u.launched){
    body.velY=Math.max(3.5,Math.min(8,3.5+u.anchor.y-p.pos.y-p.eye));
    body.onGround=false;
    u.launched=true;
    m.ev.emit('jump');
  }
}

/** Keep the planted sentry out of the avatar's silhouette. Both the
 * simulation and renderer use the same clear point on the caster's floor. */
function placeSentry(m:Match,u:PowerUse){
  const p=u.owner,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  for(const side of [1.3,-1.3,0]){
    const x=p.pos.x+c*side-1.25*s,z=p.pos.z-s*side-1.25*c;
    if(Math.max(Math.abs(x),Math.abs(z))>=MAP_HALF-1)continue;
    const y=m.groundAt(x,z,p.pos.y);
    if(Math.abs(y-p.pos.y)>.65||y<=WATER_Y||m.col.resolveCircle({x,z},.52,y,1.65,0)||
      m.reachableSupply(p,x,y,z,2)===Infinity||
      m.vehicles.some(v=>v.alive&&(v.pos.x-x)**2+(v.pos.z-z)**2<(Math.hypot(v.spec.hx,v.spec.hz)+.35)**2))continue;
    u.pos.set(x,y,z);
    break;
  }
}

export function castGadget(m:Match,id:GadgetId,u:PowerUse,automatic:boolean){
  const p=u.owner;
  if(automatic&&personal(id))return 'Manual cast';
  switch(id){
    case 'grapple':return grapple(m,u);
    case 'recall':return recall(m,u);
    case 'bulwark':
      u.shield=60*strength(m,id)*(m.loot?.variant(id)?1.5:1);
      break;
    case 'sentry':
      placeSentry(m,u);
      if(automatic&&!m.teams[1-p.team].some(s=>s.state==='alive'&&!s.vehicle&&s.pos.distanceToSquared(u.pos)<=gadgetRadius(m,id)**2))return 'No targets';
      u.nextScan=m.time+.3;
      break;
    case 'tracker':
      track(m,u);
      if(!u.targets?.length&&automatic)return 'No trail here';
      u.nextScan=m.time+2;
      break;
    case 'jammer':
      jam(m,u);
      if(!u.targets?.length&&(!u.device||automatic))return 'No opponents to disrupt';
      u.nextScan=m.time+.5;
      break;
    case 'cache':
      supply(m,u);
      if(!u.targets?.length&&automatic)return 'Supplies full';
      u.nextScan=m.time+.5;
      break;
    case 'rally':
      rally(m,u,0);
      break;
  }
}

export function updateGadgets(m:Match,dt:number){
  const powers=m.powers;
  const recall=powers.recall;
  if(recall&&recall.until>m.time&&sameLife(m,recall)){m.player.stamina=1;m.player.winded=false;}
  const wall=powers.bulwark;
  if(wall?.device&&wall.until>m.time){
    const r=gadgetRadius(m,'bulwark');
    for(const ally of m.teams[wall.owner.team]){
      if(ally.hp>=100||!nearby(m,ally,wall,r))continue;
      const amount=Math.min(3*Math.min(dt,wall.until-m.time),100-ally.hp);
      ally.hp+=amount;
      if(ally!==wall.owner)m.fieldSupport(wall.owner,'healing',amount);
    }
  }
  for(const id of ['sentry','rally','jammer','cache','tracker'] as const){
    const u=powers[id];
    if(!u||u.until<=m.time)continue;
    if(u.device&&(id==='rally'||id==='cache'||id==='tracker')&&sameLife(m,u))u.pos.copy(u.owner.pos);
    if(id==='rally'){rally(m,u,Math.min(dt,u.until-m.time));continue;}
    if(m.time<(u.nextScan??Infinity))continue;
    u.nextScan=m.time+(id==='sentry'?1:id==='tracker'?2:.5);
    if(id==='sentry')sentry(m,u);
    if(id==='tracker')track(m,u);
    if(id==='jammer'&&u.device)jam(m,u);
    if(id==='cache')supply(m,u);
  }
}
