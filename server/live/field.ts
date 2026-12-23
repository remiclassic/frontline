import {ActionSession} from './ActionSession';
import {Scene,PerspectiveCamera} from 'three/webgpu';
import {PlayerController} from '../../src/player/PlayerController';
import {Settings} from '../../src/core/Settings';
import {liveMaps,modesFor,capacity} from '../../src/sim/LiveInfantry';
export const allowed=Object.fromEntries(liveMaps.map(id=>[id,modesFor(id)]));
export {capacity};
export {liveMaps,liveModes} from '../../src/sim/LiveInfantry';
import {squadCalls,operationBattle,type BattleState,type Operation,InfantryInput,deployment,type Deployment} from '../../src/sim/LiveInfantry';
import type {Captain} from '../../src/core/Captain';
import {AIBrain} from '../../src/sim/AI';
import {machineryFrame} from '../../src/sim/LiveMachinery';
export {syncMachinery} from '../../src/sim/LiveMachinery';
import {Match} from '../../src/sim/Match';
import {ArenaWild,packFrame} from '../../src/sim/ArenaWild';
import {wildFrame} from '../../src/sim/BellWild';
import {reachFrame} from '../../src/sim/LiveReach';
import {guide,journey} from '../../src/sim/LiveExpedition';
import {GeoAcc} from '../../src/world/Geo';
import {Terrain} from '../../src/world/Terrain';
import {ColliderWorld,type RayHit} from '../../src/world/Colliders';
import {NavGrid} from '../../src/world/NavGrid';
import {WorldBuilder} from '../../src/world/WorldBuilder';
import {setActiveMap,MAP_HALF,WATER_Y} from '../../src/world/Layout';
import {MAPS} from '../../src/world/maps';
import {versusSeats,arenaMaps,infantryBattle} from '../../src/sim/LiveInfantry';
import type {Soldier} from '../../src/sim/Soldier';

import {BEAST_IDS} from '../../src/core/Hunts';
import {CLASS_IDS} from '../../src/config';
import {fieldwork,fieldPanel} from '../../src/sim/LiveFieldwork';
import {validAbilities,defaultAbilities} from '../../src/core/AbilityLoadout';
// The wire carries a held state. The solo controller starts removal on a fresh press.
class ServerInput extends InfantryInput{
  private removing=false;
  override hit(k:string){
    if(k==='KeyU')return !this.removing&&this.down(k);
    // Low three button bits are weapon buttons, never keyboard edges.
    if(!this.edges&&!(this.vehicleEdges&~7))return false;
    return super.hit(k);
  }
  override endFrame(){this.removing=this.down('KeyU');super.endFrame();}
}

type Seat={id:string,ws:unknown,reserved?:boolean,dx:number,dz:number,last:number,action:boolean,aid:number,patient?:number,mark?:boolean,
  hunter?:string,setup?:Deployment&{abilities?:unknown},captain?:Captain,controls?:number[],waitingForPeer?:boolean};
const round=(n:number)=>Math.round(n*100)/100;
import {chapterScenario,campaignSeats,storyOptions,storyMap} from '../../src/sim/LiveCampaign';
export {campaignRoutes} from '../../src/sim/LiveCampaign';
// Search around the map's central objective. Keep each mirrored spawn lane
// dry, free of scenery and connected on the infantry navigation grid.
function arenaCenter(site:{x:number,z:number}|undefined,size:number,terrain:Terrain,col:ColliderWorld,nav:NavGrid){
  const ox=site?.x??0,oz=site?.z??0;
  function height(x:number,z:number){
    const y=terrain.heightAt(x,z);
    if(y<WATER_Y+.4||nav.isBlocked(x,z)||col.resolveCircle({x,z},.8,y,1.9))return;
    return y;
  }
  for(let i=0;i<1800;i++){
    const angle=2.39996*i,r=4*Math.sqrt(i);
    const x=ox+Math.sin(angle)*r,z=oz+Math.cos(angle)*r;
    if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF-42)continue;
    let clear=true;
    for(let lane=0;lane<size;lane++){
      const row=z+(lane-(size-1)/2)*2.25;
      const left=height(x-22,row),right=height(x+22,row);
      if(left===undefined||right===undefined||Math.abs(left-right)>3){clear=false;break;}
      if(height(x-20,row)===undefined||height(x+20,row)===undefined){clear=false;break;}
    }
    if(!clear)continue;
    const path=nav.findPath(x-22,z,x+22,z);
    if(path.length&&!nav.lastPartial)return {x,z};
  }
  throw Error('No connected arena deployment');
}
// Reserve matched pairs of spawn points on opposite sides of the arena.
// Keep both teams equally far from midfield; do not stretch one row through
// walls or deploy rear ranks in a river on densely populated maps.
function formation(cx:number,cz:number,size:number,terrain:Terrain,col:ColliderWorld,nav:NavGrid){
  const lanes:{offset:number,z:number}[]=[];
  function height(x:number,z:number){
    const y=terrain.heightAt(x,z);
    if(y<WATER_Y+.4||nav.isBlocked(x,z)||col.resolveCircle({x,z},.8,y,1.9))return;
    return y;
  }
  for(let ring=0;ring<22;ring++){
    for(let depth=0;depth<=ring;depth++){
      const offset=30+depth*3;
      const flank=ring-depth;
      for(const sign of flank?[1,-1]:[1]){
        const z=cz+sign*flank*3;
        const a=height(cx-offset,z),b=height(cx+offset,z);
        if(a===undefined||b===undefined||Math.abs(a-b)>4)continue;
        if(height(cx-offset+1.5,z)===undefined||height(cx+offset-1.5,z)===undefined)continue;
        if(!nav.findPath(cx-offset,z,cx+offset,z).length||nav.lastPartial)continue;
        lanes.push({offset,z});
        if(lanes.length===size)return lanes;
      }
    }
  }
  throw Error('No balanced large arena formation');
}
export function battlefield(players:Seat[],first=false,op?:Operation,duel=false,wild=false,arena='valley'){
  const large=duel&&players.length>8;
  if(large&&(!first||op||wild||players.length>100||!['valley','dust'].includes(arena)))throw Error('Unsupported large battlefield');
  if(arena!=='valley'&&(!duel||!arenaMaps.includes(arena)))throw Error('Unsupported arena');
  const teamSize=duel?Math.ceil(players.length/2):players.length;
  const scenario=chapterScenario(op?.chapter),side=scenario?.playerTeam??0;
  const config=op?operationBattle(players.length,op):null;
  const map=op?storyMap(op.chapter)??MAPS[op.map]:MAPS[arena];
  setActiveMap(map);
  const terrain=new Terrain();terrain.generate();
  const col=new ColliderWorld(),nav=new NavGrid();
  const builder=new WorldBuilder(new Scene(),terrain,col,nav,map.terrain.seed*7+1260);
  const graphics=GeoAcc.geometryEnabled;
  GeoAcc.geometryEnabled=false;
  try{builder.build();}finally{GeoAcc.geometryEnabled=graphics;}
  nav.bakeVehicleGrid(col.all,(x,z)=>terrain.heightAt(x,z));
  const valley={x:-111,z:-39};
  const {x:cx,z:cz}=duel?arenaCenter(arena==='valley'?valley:map.objectives[map.koth],Math.min(4,teamSize),terrain,col,nav):valley;
  const lanes=large?formation(cx,cz,teamSize,terrain,col,nav):undefined;
  const m=new Match(terrain,col,nav,{scenario,...storyOptions(op?.chapter),playerTeam:side,playerClass:'rifleman',training:false,
    battle:config??infantryBattle(teamSize,arena)},op?builder.vehicleSpawns:[],builder.dyn);
  const versus=!!op?.versus;
  m.allowBotBlades=first&&!op?.chapter&&!wild;
  if(versus)versusSeats(m,players.length);
  else campaignSeats(m);
  // The wire roster is team-major. Duel seats span both teams, followed by a single AI for odd counts.
  const allies=(duel||versus?m.soldiers:m.teams[side]).slice(0,players.length);
  const bots=versus||duel?m.soldiers.slice(players.length):m.teams[1-side];
  if((duel||versus)&&m.squads[1].length<2)m.createSquad(1,'Atlas');
  if(first&&m.squads[side].length<2)m.createSquad(side,'Atlas');
  const controllers=first?allies.map(s=>{
    const input=new ServerInput(),settings=new Settings();
    settings.data.thirdPerson=false;
    settings.data.touchAutoAbilities=false;
    const pc=new PlayerController(m,input.asInput(),settings,new PerspectiveCamera(75,16/9,.05,800),s);
    pc.arenaAuthority=large;
    return {pc,input};
  }):[];
  const spawnKeys=players.map(()=>'hq');
  function deploy(s:Soldier,i:number){
    const lead=m.player;
    if(m.liveRallies&&allies[i]===s)m.player=s;
    try{m.spawn(s,allies[i]===s?spawnKeys[i]:'hq');}finally{m.player=lead;}
    if(op){
      if(allies[i]===s){controllers[i].pc.resetForDrill();players[i].controls=undefined;}
      return;
    }
    const lane=lanes?.[i%teamSize],offset=lane?.offset??(first?22:10);
    s.pos.set(cx+(s.team?offset:-offset),0,lane?.z??cz+(i%teamSize-(teamSize-1)/2)*2.25);
    s.pos.y=terrain.heightAt(s.pos.x,s.pos.z);
    col.resolveCircle(s.pos,.45,s.pos.y,1.7);
    s.yaw=s.team?Math.PI/2:-Math.PI/2;
    if(first&&allies[i]===s){controllers[i].pc.resetForDrill();players[i].controls=undefined;}
  }
  allies.forEach((s,i)=>{
    s.ai=null;s.isPlayer=true;if(!large)s.squad=0;s.cls=i===1?'medic':'rifleman';s.equip();
    if(first){
      const d=deployment(players[i].setup);
      const pair=players[i].setup?.abilities;
      controllers[i].pc.abilities.override=validAbilities(d.cls,pair)?pair:defaultAbilities(d.cls);
      s.cls=d.cls;s.kit=d.kit;if(!large)s.squad=duel||versus?s.team:d.squad;
      s.captain=players[i].captain;s.equip();
    }
    players[i].aid=0;deploy(s,i);
  });
  if(!m.survival&&!scenario)bots.forEach((s,i)=>{
    if(duel&&!large)s.squad=s.team;
    if((versus||duel)&&s.ai)s.ai.aimMul=s.ai.reactMul=1;
    deploy(s,duel||versus?players.length+i:i);
  });
  m.drop?.launch();
  if(first)m.refreshSquads();
  const orders=Array.from({length:large?m.squads[0].length+m.squads[1].length:2},()=>({...m.order}));
  const orderSlot=(s:Soldier)=>s.squad+(large&&s.team===1?m.squads[0].length:0);
  // Large TDM keeps its initial team and squad assignments for the whole
  // round. Cache member references, never mutable poses or loadouts.
  const fixedSquads=large?m.squads.flatMap((list,team)=>list.map(info=>m.squadMembers(team,info.idx))):undefined;
  const squadFor=(s:Soldier)=>fixedSquads?.[orderSlot(s)]??m.squadMembers(s.team,s.squad);
  const notices=allies.map(()=>({text:'',until:0}));
  if(first){
    m.liveRallyTeamStride=large?m.squads[0].length:0;
    m.liveRallies=orders.map(()=>({point:null,cd:0}));
    m.liveSkills=new Map(allies.map((s,i)=>{
      // identity() resolves an equipped official trophy, never an offline save.
      const beast=BEAST_IDS.find(id=>id===players[i].hunter);
      const gear:typeof m.signatureGear={};
      if(beast&&(m.hunt||m.frontier||m.frostfall))for(const cls of CLASS_IDS)gear[cls]=beast;
      return [s,{powers:{},gear}];
    }));
    m.signatureGear={};
    m.ev.on('notice',({text}:{text:string})=>{
      const i=allies.indexOf(m.player);
      if(i>=0)notices[i]={text,until:m.time+2.5};
    });
  }
  const scores=[0,0];
  if(wild)m.arenaWild=new ArenaWild(m,{x:cx,z:cz},s=>scores[s.team]++);
  const bodies=m.soldiers;
  const downs=new Set<Soldier>();
  let sequence=0;
  const workEffects:number[][]=[],blasts:number[][]=[],shots:(number|string)[][]=[];
  const calls=['',''],untilCall=[0,0],nextCall=[0,0];
  if(first){
    m.ev.on('wardPulse',({st,x,y,z}:{st:{id:number},x:number,y:number,z:number})=>{
      workEffects.push([++sequence,m.time,st.id,round(x),round(y),round(z)]);
    });
    m.ev.on('repairSpark',({x,y,z}:Record<string,number>)=>{
      workEffects.push([++sequence,m.time,-1,round(x),round(y),round(z)]);
    });
    m.ev.on('explosion',({x,y,z,r}:Record<string,number>)=>{
      blasts.push([++sequence,m.time,round(x),round(y),round(z),round(r)]);
    });
    m.ev.on('shot',(e:{s:Soldier,type:string,mat:number,cannon?:boolean,ox:number,oy:number,oz:number,ex:number,ey:number,ez:number,nx:number,ny:number,nz:number})=>{
      shots.push([++sequence,m.time,bodies.indexOf(e.s),e.type,e.mat,+!!e.cannon,...[e.ox,e.oy,e.oz,e.ex,e.ey,e.ez,e.nx,e.ny,e.nz].map(round)]);
    });
  }
  function command(s:Soldier,call:number,fireteam:number){
    const team=s.squad;
    if(!call||s.state!=='alive'||m.time<nextCall[team])return;
    nextCall[team]=m.time+.75;
    let label=squadCalls[call-1];
    if(call===2){
      const {x,z}=s.pos;
      const weight=(o:typeof m.objectives[number])=>{
        const dx=o.def.x-x,dz=o.def.z-z,d=Math.hypot(dx,dz)||1;
        return (-dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))/d-d/900-(o.owner===s.team?.25:0);
      };
      const o=m.objectives.filter(o=>m.known(o,s.team)).sort((a,b)=>weight(b)-weight(a))[0];
      if(!o)return;
      label=(o.owner===s.team?'Defend ':'Attack ')+o.def.name;
      m.giveOrder(o.owner===s.team?'defend':'attack',o.def.x,o.def.z,o.idx,fireteam);
    }else if(call>=6)m.request(call===6?'medic':'ammo');
    else m.giveOrder(call===1?'follow':call===3?'defend':call===4?'hold':'regroup',s.pos.x,s.pos.z,-1,fireteam);
    calls[team]=(s.captain?.name??s.name)+' · '+(fireteam<0?'':fireteam?'B · ':'A · ')+label;untilCall[team]=m.time+8;
  }
  const sessions=players.map(()=>new ActionSession());
  type Pose=ReturnType<ActionSession['view']>;
  // postMessage clones each distinct object once. A large formation often
  // contains only a few different gait samples. Share exactly matching
  // samples within this snapshot only, never mutable soldier state.
  const samples=large?new Map<string,Pose['gait']>():undefined;
  function pose(s:Soldier,i:number){
    const action=sessions[i].view(s,m.time,!!controllers[i].pc.using);
    if(samples){
      const gait=action.gait,prior=samples.get(gait.mode);
      if(prior){
        for(const key in gait){
          const k=key as keyof typeof gait;
          if(!Object.is(gait[k],prior[k]))return action;
        }
        action.gait=prior;
      }else samples.set(gait.mode,gait);
    }
    return action;
  }
  let gatherer:Soldier|undefined;
  let focus:Soldier|undefined,until=0;
  function step(tick:number){
    if(tick>=until||focus?.state!=='alive')focus=undefined;
    for(const [i,s] of allies.entries()){
      const p=players[i],v=s.pos;
      if(!p.ws||tick-p.last>12){p.dx=p.dz=0;p.action=false;p.mark=false;}
      if(!p.ws)p.controls=undefined;
      // An opt-in browser lobby may reserve a never-occupied slot. Keep it
      // out of combat until its first online tick. Official seats omit this.
      if(versus&&!p.ws&&p.waitingForPeer){
        if(s.vehicle)m.exitVehicle(s,true);
        s.state='dead';s.respawnT=0;continue;
      }
      if(versus&&!p.ws&&!p.reserved){
        // The reservation has expired. Retain the body and equipment, and let
        // the native AI own this slot for the rest of this operation.
        if(!s.ai){s.ai=new AIBrain();s.isPlayer=false;s.captain=undefined;s.name='Reinforcement';m.liveSkills?.delete(s);m.refreshSquads();}
        continue;
      }
      if(!p.ws&&!(first&&p.reserved)){if(s.vehicle)m.exitVehicle(s,true);s.state='dead';s.respawnT=0;p.aid=0;continue;}
      if(first){
        const {pc,input}=controllers[i];
        const age=tick-p.last;
        // Low frame rates can leave a gap between hold samples. Keep only
        // on-foot work keys through that gap. Never extend motion or clicks.
        const c=age<=12?p.controls:undefined;
        const work=!c&&age<=27&&!s.vehicle&&s.state==='alive'?p.controls:undefined;
        const [held,edges,buttons,yaw,pitch,moveX,moveY,wheel]=c??[0,0,0,pc.yaw,pc.pitch,0,0,0];
        input.vehicleEdges=buttons|((work?.[2]??0)&33554432);input.btnPressed[2]=!!(buttons&4096);
        input.held=held|((work?.[0]??0)&((1<<10)|(1<<17)));input.edges=edges;input.moveX=moveX;input.moveY=moveY;input.wheel=wheel;
        input.buttons[0]=!!(buttons&1);input.buttons[2]=!!(buttons&2);input.btnPressed[0]=!!(buttons&4);
        const request=c?.[8]??0;
        if(p.controls?.[8])p.controls[8]=0;
        if(c){c[1]=c[7]=0;c[2]&=33554435;}
        pc.yaw=yaw;pc.pitch=pitch;
        const turret=m.colossus?.assault?.turrets;
        if(c&&turret?.occupant===s&&turret.station){
          turret.station.yaw=yaw;turret.station.pitch=pitch;
        }
        m.player=s;m.order=orders[orderSlot(s)];m.squad=squadFor(s);
        if(op&&(buttons&3840)){
          const point=m.spawnPoints(s.team)[((buttons>>>8)&15)-1];
          if(point?.ok)spawnKeys[i]=point.key;
        }
        if(m.drop?.active){
          if(input.hit('Space'))m.drop.jump();
          m.drop.steerRider(s,+input.down('KeyD')-Number(input.down('KeyA'))+moveX,
            +input.down('KeyW')-Number(input.down('KeyS'))+moveY,yaw);
          input.endFrame();continue;
        }
        if(op)command(s,(buttons>>5)&7,((buttons>>23)&3)%3-1);
        orders[orderSlot(s)]=m.order;
        const gathering=m.frontier?.gathering;
        pc.update(1/30);
        if(!gathering&&m.frontier?.gathering)gatherer=s;
        s.aimWeight=pc.ads;
        sessions[i].step(m,s,request,!p.ws||age>120||!!(buttons&7)||!!pc.using||!!pc.treatProg||m.over);
        input.endFrame();
        continue;
      }
      if(s.state!=='alive'){p.aid=0;continue;}
      const x=v.x,z=v.z;
      v.x+=p.dx*5/30;v.z+=p.dz*5/30;
      col.resolveCircle(v,.42,v.y,1.75);
      const y=m.groundAt(v.x,v.z,v.y);
      if(Math.abs(v.x-cx)>26||Math.abs(v.z-cz)>19||Math.abs(v.y-y)>.55||Math.hypot(v.x-x,v.z-z)>.4){
        v.x=x;v.z=z;
      }else v.y=y;
      const mate=allies.find((a,j)=>a.state==='down'&&players[j].ws&&a.pos.distanceTo(v)<2.5&&m.canReachPatient(s,a));
      if(p.patient!==mate?.id){p.aid=0;p.patient=mate?.id;}
      if(mate&&p.action){
        if(++p.aid>=45){m.revive(mate,s);p.aid=0;}
        continue;
      }
      p.aid=0;
      const slot=s.slot;
      if(slot.ammo===0&&slot.reserve>0&&s.reloadT<=0)s.reloadT=slot.def.reload;
      const fire=p.action&&s.cooldown<=0&&s.reloadT<=0&&slot.ammo>0;
      if(!fire&&!p.mark)continue;
      const target=bots.filter(q=>q.state==='alive').sort((a,b)=>
        (!p.mark&&(a===focus||b===focus))?(a===focus?-1:1):a.pos.distanceToSquared(v)-b.pos.distanceToSquared(v))
        .find(q=>{
          const d=q.pos.clone().sub(v);d.y+=q.eye*.75-s.eye;
          const length=d.length();d.normalize();
          return length<=45&&!col.raycast(v.x,v.y+s.eye,v.z,d.x,d.y,d.z,length,{} as RayHit);
        });
      if(p.mark&&target){focus=target;until=tick+150;}
      p.mark=false;
      if(!target||!fire)continue;
      const dir=target.pos.clone().sub(v);dir.y+=target.eye*.75-s.eye;dir.normalize();
      s.yaw=Math.atan2(-dir.x,-dir.z);
      m.fireGun(s,v.x,v.y+s.eye,v.z,dir.x,dir.y,dir.z);
    }
    if(first){
      m.player=op?.mode==='survival'&&!m.survival?guide(m,allies):allies[0];
      const f=m.frontier;
      if(f){
        if(!f.gathering)gatherer=undefined;
        m.player=gatherer??allies.find(s=>s.state==='alive'&&f.atExit(side,s.vehicle?.pos??s.pos))??allies.find(s=>s.state==='alive')??allies[0];
      }
      if(versus&&m.player.ai)m.player=allies.find(s=>s.isPlayer)??m.player;
      if(m.colossus?.assault)m.player=m.colossus.assault.turrets.occupant??allies.find(s=>s.state==='alive')??m.player;
      m.squad=squadFor(m.player);m.order=orders[orderSlot(m.player)];
      for(const s of allies)if(s!==m.player)s.knockdownT=Math.max(0,s.knockdownT-1/30);
    }
    m.update(1/30);
    // Ledger Steps' bronze seal owns a real collider as well as its door mesh.
    if(m.battle.map==='ledger')builder.atlasMotion?.(m.time,m);
    m.arenaWild?.update(1/30);
    for(const list of [blasts,shots,workEffects]){
      while(list.length&&(list.length>32||Number(list[0][1])<m.time-.2))list.shift();
    }
    bodies.forEach((s,i)=>{
      if(op&&(versus?i>=players.length:s.team!==side))return; // Solo AI, wave and arena systems own their reinforcements.
      if(s.team===side&&i>=players.length)return;
      if((duel||versus||s.team===side)&&players[i]&&!players[i].ws)return;
      if(s.state==='alive'){
        downs.delete(s);
        if(!op&&(duel||s.team)&&(Math.abs(s.pos.x-cx)>(first?160:26)||Math.abs(s.pos.z-cz)>(first?160:19)))deploy(s,duel?i:i%players.length);
      }else if(!downs.has(s)){downs.add(s);scores[1-s.team]++;}
      if(s.state==='dead'&&s.respawnT<=0)deploy(s,duel?i:i%players.length);
      else if(!op&&s.state==='down'&&s.lastHurtT+6<m.time)m.kill(s);
    });
    return op?m.tickets.map(Math.ceil):scores;
  }
  function ballistics(){
    return {blasts,shots,
      grenades:m.grenades.map(g=>[g.id,...g.pos.toArray().map(round),round(g.fuse),bodies.indexOf(g.owner),+g.smoke]),
      smoke:m.smokes.map(b=>[b.id,b.x,b.y,b.z,b.r,b.life].map(round))};
  }
  function world():(BattleState&{deployments:{spawns:BattleState['spawns'],rally:Match['rally'],rallyCd:number}[]})|undefined{
    if(!op)return;
    const dyn=m.dyn;
    // Absolute sparse damage lets a reconnect recover without replaying events.
    const stages=(parts:{stage:number}[])=>parts.flatMap((b,i)=>b.stage?[[i,b.stage]]:[]);
    const flight=m.drop?.active?{phase:m.drop.phase,time:round(m.drop.time),
      ships:m.drop.ships.map(q=>[...q.pos.toArray(),q.yaw].map(round)),
      riders:m.drop.riders.map(r=>[r.phase==='aboard'?0:r.landed?2:1,r.progress,r.canopy,r.heading,r.bank].map(round))}:undefined;
    const units=m.colossus?.units.slice();
    if(m.colossus?.assault)units?.push(m.colossus.assault.turrets.rival.unit);
    const giants=units?.map(u=>({state:u.state,hp:u.hp,
      pose:[u.yaw,u.kneel,u.ramp,u.shieldUntil,Number.isFinite(u.pulseAt)?u.pulseAt:-1e5,u.speed,u.power,u.target,+u.active].map(round),
      vectors:[u.pos,u.deck,u.ladder,...u.palms,u.look].map(p=>p.toArray().map(round))}));
    const lead=m.player;
    let briefs:string[]|undefined;
    if(versus||op.mode==='survival'||op.mode==='caches'){
      try{briefs=allies.map(s=>{m.player=s;return m.mode.status(m,s.team);});}
      finally{m.player=lead;}
    }
    const panels=controllers.map(({pc},i)=>{
      try{
        m.player=allies[i];
        return fieldPanel(m,pc,notices[i].until>m.time?notices[i].text:'');
      }finally{m.player=lead;}
    });
    const deployments=orders.map((_,index)=>{
      try{
        m.player=allies.find(s=>s.squad===index)??lead;
        const team=m.player.team;
        return {spawns:m.mechs?.arena||m.drop?[]:m.spawnPoints(team),rally:m.rally,rallyCd:m.rallyCd,
          marks:versus?m.marks.filter(q=>q.team===team).map(({soldier,vehicle,...mark})=>mark):undefined,
          flags:versus?m.objectives.map(o=>[o.owner,round(o.control),+o.contested,round(o.def.x),round(o.def.z),...o.n,+m.known(o,team),+m.mode.canCapture(m,o,team),o.crown?.broken?1:0,round(o.search?.[team]??0),o.defIdx]):undefined};
      }finally{m.player=lead;}
    });
    const goal=m.scenario?.sc.goals.find((g,i)=>g.team===side&&g.obj&&!g.optional&&!m.scenario!.goals[i].done)?.obj;
    return {reach:reachFrame(m),machinery:machineryFrame(m),wild:wildFrame(m),goal,deployments,field:fieldwork(m),panels,orders,op,briefs,expedition:journey(m),weather:m.battle.weather,
      workEffects,...ballistics(),calls:calls.map((label,i)=>m.time<untilCall[i]?label:''),
      boxes:m.ammoBoxes.map(b=>[b.id,b.x,b.y,b.z,b.team,b.life].map(round)),
      bags:m.sandbags.map(b=>[b.id,b.x,b.z,b.yaw,bodies.indexOf(b.owner)].map(round)),
      clock:round(m.time),size:players.length,spawnKeys,spawns:deployments[lead.squad].spawns,flight,giants,markers:m.points(),names:bodies.map(s=>s.name),status:m.frontier?'Party cargo banked · '+m.frontier.personal+(m.frontier.evac?' · Hold extraction '+Math.floor(100*m.frontier.boarding)+'%':' · Gather with E and return to a friendly pad'):m.hunt?m.hunt.id[0].toUpperCase()+m.hunt.id.slice(1)+' · '+Math.ceil(m.hunt.hp)+' HP · '+m.mode.status(m,side):m.scenario?m.scenario.goalLines(side).join(' · '):m.mode.status(m,side),remaining:Number.isFinite(m.duration)?Math.max(0,Math.ceil(m.duration-m.time)):-1,tickets:m.tickets.map(Math.ceil),
      control:m.territory?Array.from(m.territory.prog,round):undefined,
      links:m.territory?Array.from(m.territory.linked):undefined,
      cells:m.territory?Array.from(m.territory.own):undefined,
      flags:m.objectives.map(o=>[o.owner,round(o.control),+o.contested,round(o.def.x),round(o.def.z),...o.n,+m.known(o,side),+m.mode.canCapture(m,o,side),o.crown?.broken?1:0,round(o.search?.[0]??0)]),
      vehicles:m.vehicles.map(v=>[round(v.pos.x),round(v.pos.y),round(v.pos.z),round(v.yaw),round(v.pitch),round(v.roll),
        Math.ceil(v.hp),+v.alive,round(v.speed),round(v.turretYaw),round(v.turretPitch),v.ammo,round(v.wheelSpin),v.team,round(v.abilityReady),round(v.abilityUntil),round(v.cooldown),round(v.fuel),round(v.mob),round(v.eqp),
        ...v.seats.map(s=>s?bodies.indexOf(s):-1)]),
      sections:stages(dyn.sections),shells:stages(dyn.shells),
      panes:dyn.panes.flatMap((p,i)=>p.broken?[i]:[]),props:dyn.breakables.flatMap((p,i)=>p.alive?[]:[i]),
      doors:dyn.doors.flatMap((p,i)=>p.open?[i]:[])};
  }
  return {step,world,fx:()=>first&&!op?ballistics():undefined,pack:()=>packFrame(m),match:m,get over(){return m.over;},get winner(){return m.winner;},dispose(){m.disposeBattleObjects();builder.dispose();},
    view:()=>{
      samples?.clear();
      return bodies.map((s,i)=>{
        const row:(string|number|boolean|Pose|import('../../src/sim/FieldMelee').BladePose)[]=[versus&&s.ai?'bot'+i:players[i]?.id??'bot'+i,round(s.pos.x),round(s.pos.z),round(s.yaw),s.team,
          Math.ceil(s.reloadT*30),round(s.lastShotT),s===focus?1:0,round(s.pos.y),'',s.state,Math.ceil(s.hp),s.slot.ammo,s.cls,players[i]?.aid??0];
        if(first){
          row.push(s.kit,s.squad,s.cur,s.slot.reserve,round(s.pitch),s.crouch,s.prone,s.spawnCount,round(s.stamina),s.kills,
            Number.isFinite(s.respawnT)?round(s.respawnT):-1,s.airborne,s.sprinting,round(s.downT),round(s.knockdownT));
          if(sessions[i])row.push(pose(s,i));
          const blade=m.bladeOf(s);
          if(blade?.active){
            // The legacy weapon column must always reference a saved kit slot.
            row[17]=0;
            row[31]=blade.snapshot(bodies);
          }
        }
        return row;
      });
    }};
}
