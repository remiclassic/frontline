import { equippedFinds } from '../core/CampDiscoveries';
import type {LiveAction} from '../sim/LiveAction';
import {jobs} from '../sim/FieldJobs';
import {ArenaWild,applyPack,type PackFrame} from '../sim/ArenaWild';
import {applyWild} from '../sim/BellWild';
import {applyReach} from '../sim/LiveReach';
import {WildView} from '../render/WildView';
import {BeastView} from '../render/BeastView';
import {MountainView} from '../render/MountainView';
import {ValleyView} from '../render/ValleyView';
import {campaignSeats,chapterScenario,storyOptions,storyMap} from '../sim/LiveCampaign';
import * as T from 'three/webgpu';
import {RemotePose} from './RemotePose';
import type {Game} from '../Game';
import type {Captain} from '../core/Captain';
import {MAP,OBJ_DEFS,SIDES_SWAPPED,setActiveMap} from '../world/Layout';
import {MapView,buildMapBase} from '../ui/MapView';
import {syncJourney} from '../sim/LiveExpedition';
import {Wildlife} from '../render/Wildlife';
import {findLamps} from '../render/LightField';
import {Effects} from '../render/Effects';
import {Skyfleet} from '../render/Skyfleet';
import {ColossusView} from '../render/ColossusView';
import {DynProps} from '../render/DynProps';
import {cellCentre,canTake} from '../sim/Modes';
import {MAPS} from '../world/maps';
import {Terrain} from '../world/Terrain';
import {ColliderWorld} from '../world/Colliders';
import {NavGrid} from '../world/NavGrid';
import {WorldBuilder} from '../world/WorldBuilder';
import {Match} from '../sim/Match';
import {syncMachinery} from '../sim/LiveMachinery';
import {syncPanel,syncFieldwork,syncItems} from '../sim/LiveFieldwork';
import {versusSeats,squadCalls,operationBattle,type BattleState,InfantryInput,extraKeys,fieldKeys,infantryBattle} from '../sim/LiveInfantry';
import {PlayerController} from '../player/PlayerController';
import {EntityViews} from '../render/Views';
import {Culler} from '../render/Culler';
import {ViewModel} from '../render/ViewModel';
import {Settings} from '../core/Settings';
import {CLASS_CHARACTER} from '../sim/CreatureMovement';
import {MODES,CLASSES,SQUAD_NAMES} from '../config';
import {sight} from '../ui/Reticle';
import {IncomingDamage, receivedDamage} from '../ui/IncomingDamage';
import {FieldMelee,type BladePose} from '../sim/FieldMelee';
import type {FieldPose} from './SquadField';

export type InfantryPose=[...FieldPose,string,number,number,number,number,boolean,boolean,number,number,number,number,boolean,boolean,number,number,LiveAction?,BladePose?];
type ArenaEffects=Pick<BattleState,'blasts'|'shots'|'grenades'|'smoke'>;
type Snapshot={fx?:ArenaEffects,pack?:PackFrame,world?:BattleState,tick:number,players:InfantryPose[],score:number[]};

// Legacy co-op can have eight humans followed by eight bots. Team deathmatch
// fills the roster with humans first, then at most one balancing bot.
export function largeArena(rows:readonly (readonly [string,...unknown[]])[],operation:boolean){
  return !operation&&rows.length>8&&rows[8][0]!=='bot8';
}

export function replicaPosition(pos:T.Vector3,q:InfantryPose,spawned:boolean,local:boolean){
  // The authority supplies terrain height (or the height of a platform).
  // Never interpolate from the local Match's placeholder spawn on insertion.
  const x=q[1],y=q[8],z=q[2],dx=x-pos.x,dy=y-pos.y,dz=z-pos.z;
  if(spawned||q[10]!=='alive'||dx*dx+dy*dy+dz*dz>4)return pos.set(x,y,z);
  const a=local?.23:.8;
  return pos.set(pos.x+dx*a,pos.y+dy*a,pos.z+dz*a);
}

// This replica owns no save hooks. Immediate movement and viewmodel feedback are
// local. The next server frame reconciles the pose, kit, health and ammunition.
export class FirstBattle{
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(75,1,.05,1200);
  private previous=MAP;
  private swapped=SIDES_SWAPPED;
  private terrain=new Terrain();
  private tactical?:MapView;
  private reinforcement=0;
  private wildlife?:Wildlife;
  private effects?:Effects;
  private cue=0;
  private order=0;
  private unit=0;
  private sky?:Skyfleet;
  private beasts?:WildView;
  private quarry?:BeastView;
  private mountain?:MountainView;
  private herd?:ValleyView;
  private iron?:ColossusView;
  private props?:DynProps;
  private world:WorldBuilder;
  private m:Match;
  private pc:PlayerController;
  rivetVoice?:Pick<import('./VoiceChat').VoiceChat,'animateRivet'|'rivetLevel'>;
  private views:EntityViews;
  private vm:ViewModel;
  private input=new InfantryInput();
  private edges=0;
  private clicks=0;
  private wheel=0;
  private request=0;
  private blocked=true;
  private restoreCamera=false;
  action?:LiveAction;
  get dutyPlayer(){return !this.blocked&&this.m.player.state==='alive'?this.m.player:undefined;}
  get activeDuty(){
    const a=this.action;
    if(a?.job!==undefined&&a.duty)return {job:jobs[a.job],index:a.index??0};
  }
  dutyWait(effect:string){return Math.max(0,Math.ceil((this.action?.ready?.[effect]??0)-this.m.time));}
  orderDuty(n:number){this.request=n;}
  private last=-1;
  private bodies:RemotePose[]=[];
  private mounts:RemotePose[]=[];
  private meIndex:number;
  private events=new AbortController();
  private hud=document.createElement('div');
  private reticle=document.createElement('div');
  private touchKeys=new Set<string>();
  private touchAim=false;
  private touchSpawn=0;
  private touchMap=false;
  private touchLook=[0,0];
  private next=0;
  private received=0;
  private incoming: IncomingDamage;
  private reportedHp=0;
  private gapUntil=0;
  private network=document.createElement('div');
  pingMs?:number;
  private culler=new Culler();
  private tags=new Map<number,HTMLElement>();
  private tagPoint=new T.Vector3();
  private tagPoses=new Map<number,string>();
  refreshCaptains(rows:InfantryPose[],people:Map<string,Captain>){
    // A teammate may still be reconnecting when the battlefield is created.
    rows.forEach(([id],index)=>{
      const captain=people.get(id),soldier=this.m.soldiers[index];
      if(soldier&&captain){soldier.captain=captain;soldier.name=captain.name;}
    });
  }
  constructor(private game:Game,rows:InfantryPose[],me:string,people:Map<string,Captain>,board:HTMLElement,state?:BattleState,arena='valley'){
    const map=state?storyMap(state.op.chapter)??MAPS[state.op.map]:MAPS[arena];
    setActiveMap(map);
    try{
      this.terrain.generate();
      const col=new ColliderWorld(),nav=new NavGrid();
      this.world=new WorldBuilder(this.scene,this.terrain,col,nav,map.terrain.seed*7+1260);
      this.world.build();this.terrain.buildMeshes(this.scene);
      const sun=new T.DirectionalLight(0xfff3d9,2.1),sky=new T.HemisphereLight(0xfaffff,0x95866c,1.8);
      sun.position.set(-22,45,20);this.scene.add(sun,sky);
      this.scene.background=new T.Color(0xb6d4e6);
      this.scene.fog=new T.Fog(0xb6d4e6,85,235);
      this.camera.far=270;
      this.culler.grassRange=55;
      this.meIndex=rows.findIndex(p=>p[0]===me);
      const mine=rows[this.meIndex];
      const scenario=chapterScenario(state?.op.chapter),side=scenario?.playerTeam??mine[4];
      const m=this.m=new Match(this.terrain,col,nav,{scenario,...storyOptions(state?.op.chapter),playerTeam:state?.op.versus?0:side,playerClass:mine[13],training:false,
        battle:state?operationBattle(state.size,state.op):infantryBattle(rows.length/2,arena)},state?this.world.vehicleSpawns:[],this.world.dyn);
      if(state){
        this.props=new DynProps(this.scene,m.dyn);
        if(m.battle.wildlife){
          const lamps=[...this.world.pendants,...findLamps(this.world.scenery)];
          this.wildlife=new Wildlife(this.scene,this.world.scenery,this.terrain,lamps,this.world.veg);
        }
        this.world.veg.setRanges(game.gr.q.veg,game.input.touchMode,1);
      }
      this.effects=new Effects(this.scene,game.gr,this.world.smokers,()=>game.settings.data.reducedMotion);
      this.effects.bind(m);
      // Only operations reorder the roster around the campaign side. Team
      // deathmatch retains the same team-major wire order for both viewpoints.
      if(state?.op.versus){versusSeats(m,state.size);m.opts.playerTeam=side;}
      else if(state)campaignSeats(m);
      m.player=m.soldiers[this.meIndex];
      if(m.squads[side].length<2)m.createSquad(side,'Atlas');
      m.soldiers.forEach((s,i)=>{
        const q=rows[i];
        s.isPlayer=s===m.player;s.ai=null;s.cls=q[13];s.kit=q[15];s.squad=q[16];s.equip();
        const captain=people.get(q[0]);if(captain){s.captain=captain;s.name=captain.name;}
        else if(state)s.name=state.names[i];
      });
      m.refreshSquads();
      if(m.drop)this.sky=new Skyfleet(this.scene);
      if(m.hunt){
        this.quarry=new BeastView(this.scene,this.terrain,m.hunt);
        if(m.hunt.valley)this.herd=new ValleyView(this.scene,m);
      }
      if(m.colossus||m.frontier||m.hunt?.mountain){
        const gr=Object.assign(Object.create(game.gr),{scene:this.scene,camera:this.camera});
        const stage=Object.assign(Object.create(game),{gr,match:m,col,terrain:this.terrain,world:this.world,effects:this.effects});
        if(m.hunt?.mountain)this.mountain=new MountainView(stage,m);
        if(m.frontier)this.beasts=new WildView(stage,m);
        if(m.colossus)this.iron=new ColossusView(stage,m);
      }
      const opts=new Settings();
      Object.assign(opts.data,{...game.settings.data,thirdPerson:false,touchAutoAbilities:false,
        toggleAim:game.settings.data.toggleAim&&!game.input.touchMode});
      opts.set=(key,value)=>{opts.data[key]=value;};
      this.pc=new PlayerController(m,this.input.asInput(),opts,this.camera);
      this.pc.remoteBuild=!!state;
      this.pc.replicaCombat=true;
      this.views=new EntityViews(this.scene,m,this.world.flags,null,null,equippedFinds());
      this.views.reducedMotion=opts.data.reducedMotion;
      if(largeArena(rows,!!state)){
        this.views.captainDistanceLod=true;
        this.views.lodScale=game.input.touchMode?.55:.72;
      }
      this.views.sounds=game.audio.cues;
      this.vm=new ViewModel(this.camera,0,null,opts);
      this.vm.bind(m);this.vm.layer.light(sun,sky);
      this.vm.setCharacter(m.player.captain?.species??CLASS_CHARACTER[m.player.cls],null,m.player.captain);
      game.gr.liveField=true;game.gr.resize();
    }catch(e){setActiveMap(this.previous,this.swapped);throw e;}
    this.hud.className='fp-hud';
    this.hud.innerHTML='<div class="fp-look"></div><div class="fp-kit"></div><div class="fp-use"></div><button class="fp-enter">Click to take control</button><div class="fp-touch"></div>';
    this.reticle.className='fp-reticle';this.hud.append(this.reticle);board.append(this.hud);
    const warning=document.createElement('div'),vignette=document.createElement('div');
    this.incoming=new IncomingDamage(warning,vignette);
    this.network.className='fp-network';
    this.hud.prepend(vignette);
    this.hud.append(warning,this.network);
    for(const s of this.m.teams[this.m.opts.playerTeam]){
      if(s===this.m.player)continue;
      const tag=document.createElement('span');tag.className='lc-tag';tag.hidden=true;
      tag.style.color=s.squad===this.m.player.squad?'#a3ffc2':'#9adaff';
      if(this.views.captainDistanceLod&&s.squad!==this.m.player.squad)tag.style.padding='0 2px';
      this.hud.append(tag);this.tags.set(s.id,tag);
    }
    const {signal}=this.events;
    const enter=this.hud.querySelector<HTMLButtonElement>('.fp-enter')!;
    enter.onclick=()=>{game.input.lock();enter.blur();};
    const look=this.hud.querySelector<HTMLElement>('.fp-look')!;
    let x=0,y=0;
    look.onpointerdown=e=>{look.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;};
    look.onpointermove=e=>{
      if(!look.hasPointerCapture(e.pointerId))return;
      this.touchLook[0]+=(e.clientX-x)*2;this.touchLook[1]+=(e.clientY-y)*2;
      x=e.clientX;y=e.clientY;
    };
    const pages:Record<string,string>[]=[{Aim:'Aim',KeyE:'Use',KeyM:'Map',Space:'Jump',KeyC:'Crouch',KeyR:'Reload',KeyF:'Aid',Digit1:'1',Digit2:'2',ShiftLeft:'Run',KeyX:'Lean R / Seat',KeyZ:'Lean L',KeyH:'Prone',Backslash:'Roll'},
      {KeyB:'Build',KeyU:'Remove',Place:'Place',Back:'Back',KeyR:'Rotate',KeyF:'Unload',Next:'Next',Prev:'Prev'},
      {Minus:'Skill 1',Equal:'Skill 2',Slash:'Special',KeyY:'Spot',KeyJ:'Drag',KeyK:'Treat',Quote:'Stow',Digit3:'3',Digit4:'4',Digit5:'5',Digit6:'6',Digit7:'7',Digit8:'8',Digit9:'9',KeyG:'Throw',KeyT:'Smoke'},
      {...Object.fromEntries(squadCalls.map((name,i)=>['Call'+(i+1),name])),Period:'Rally'}];
    const deck=this.hud.querySelector<HTMLElement>('.fp-touch')!;
    const showPage=(i:number)=>{
    this.touchKeys.clear();this.touchAim=false;
    deck.replaceChildren();
    for(const [key,label] of Object.entries({...pages[i],More:['Build ›','Skills ›','Orders ›','Move ›'][i]})){
      const button=document.createElement('button');button.textContent=label;
      button.onpointerdown=e=>{
        button.setPointerCapture(e.pointerId);
        if(key==='KeyM'){
          this.touchMap=true;
          this.touchKeys.clear();this.touchAim=false;
          deck.replaceChildren();
          const close=()=>{this.touchMap=false;showPage(0);};
          for(let n=1;n<=9;n++){
            const point=document.createElement('button');
            point.textContent=String(n);point.dataset.spawn=String(n);point.disabled=true;
            point.onclick=()=>{this.touchSpawn=n;close();};
            deck.append(point);
          }
          const back=document.createElement('button');back.textContent='Back';back.onclick=close;deck.append(back);
          return;
        }
        if(key==='More'){showPage((i+1)%pages.length);return;}
        if(key.startsWith('Call')){this.unit=0;this.order=Number(key.slice(4));return;}
        if(key==='Place'||key==='Back'){this.clicks|=key==='Place'?4:4096;return;}
        if(key==='Next'||key==='Prev'){this.wheel=key==='Next'?1:-1;return;}
        if(extraKeys.includes(key)){this.clicks|=8192<<extraKeys.indexOf(key);return;}
        if(key==='Aim')this.touchAim=true;
        else{this.touchKeys.add(key);if(fieldKeys.includes(key))this.edges|=1<<fieldKeys.indexOf(key);}
      };
      button.onlostpointercapture=()=>{this.touchKeys.delete(key);if(key==='Aim')this.touchAim=false;};
      deck.append(button);
    }
    };
    showPage(0);
    window.addEventListener('blur',()=>{this.touchKeys.clear();this.touchAim=false;this.edges=this.clicks=0;},{signal});
    if(game.input.touchMode)game.input.lock();
  }
  // Render the existing first-person layer after the independent world pass.
  get foreground(){return this.vm.layer.scene;}
  overlay(renderer:T.WebGPURenderer){if(this.vm.root.visible)this.vm.layer.render(renderer);}
  dispose(){
    this.events.abort();this.hud.remove();this.game.input.unlock();
    this.game.gr.liveField=false;this.game.gr.resize();
    setActiveMap(this.previous,this.swapped);
    this.quarry?.dispose();this.herd?.dispose();this.mountain?.dispose();this.beasts?.dispose();
    this.wildlife?.dispose();this.effects?.dispose();this.sky?.dispose();this.iron?.dispose();this.props?.dispose();this.views.dispose();this.vm.dispose();this.m.disposeBattleObjects();
    this.world.dispose();this.terrain.dispose(this.scene);
  }
  private ballistics(w:ArenaEffects,last:number){
    const m=this.m;
    for(const [id,,x,y,z,r] of w.blasts){
      if(id<=last)continue;
      this.cue=Math.max(this.cue,id);
      m.ev.emit('explosion',{x,y,z,r,big:r>6});
      this.game.audio.explosion(x,y,z,r>6);
    }
    for(const [id,,actor,type,mat,cannon,ox,oy,oz,ex,ey,ez,nx,ny,nz] of w.shots){
      if(+id<=last)continue;
      this.cue=Math.max(this.cue,+id);
      const s=m.soldiers[+actor];
      if(s&&s!==m.player)m.ev.emit('shot',{s,type,mat,cannon:!!cannon,ox,oy,oz,ex,ey,ez,nx,ny,nz,def:s.vehicle?null:s.slot.def});
    }
    m.grenades=w.grenades.map(([id,x,y,z,fuse,owner,smoke])=>({id,pos:new T.Vector3(x,y,z),vel:new T.Vector3(),fuse,owner:m.soldiers[owner],rest:false,smoke:!!smoke}));
    m.smokes=w.smoke.map(([id,x,y,z,r,life])=>({id,x,y,z,r,life}));
  }
  private reconcile(w:BattleState,interval:number){
    const m=this.m,d=m.dyn;
    m.tickets=w.tickets;
    m.time=w.clock;m.syncFieldTime();
    syncJourney(m,w.expedition);applyWild(m,w.wild,this.meIndex);
    m.battle.weather=w.weather;
    const fog=this.scene.fog as T.Fog;
    fog.near=w.weather==='fog'?22:85;
    fog.far=w.weather==='fog'?140:w.weather==='rain'?195:235;
    const drop=m.drop,flight=w.flight;
    if(drop){
      drop.phase=flight?.phase??'landed';
      if(flight){
        drop.time=flight.time;
        drop.ships.forEach((ship,i)=>{ship.pos.fromArray(flight.ships[i]);ship.yaw=flight.ships[i][3];});
        drop.riders.forEach((r,i)=>{
          const [phase,progress,canopy,heading,bank]=flight.riders[i];
          Object.assign(r,{phase:['aboard','gliding','landed'][phase],landed:phase===2,progress,canopy,heading,bank});
        });
      }
    }
    if(m.colossus&&w.giants){
      applyReach(m,w.reach);
      const units=m.colossus.units.slice();
      if(m.colossus.assault)units.push(m.colossus.assault.turrets.rival.unit);
      units.forEach((u,i)=>{
        const {state,hp,pose,vectors}=w.giants![i];
        const [yaw,kneel,ramp,shieldUntil,pulseAt,speed,power,target,active]=pose;
        Object.assign(u,{state,yaw,kneel,ramp,shieldUntil,pulseAt,speed,power,target,active:!!active});
        Object.assign(u.hp,hp);
        [u.pos,u.deck,u.ladder,...u.palms,u.look].forEach((p,k)=>p.fromArray(vectors[k]));
      });
    }
    if(w.cells&&m.territory){
      m.territory.own.set(w.cells);
      if(w.links)m.territory.linked.set(w.links);
      if(w.control)m.territory.prog.set(w.control);
    }
    m.points=()=>w.markers;
    const last=this.cue;
    if(w.field){syncFieldwork(m,w.field);if(w.field.fixtures?.length)this.props?.syncLamps();}
    for(const [id,,structure,x,y,z] of w.workEffects??[]){
      if(id<=last)continue;
      this.cue=Math.max(this.cue,id);
      if(structure===-1)m.ev.emit('repairSpark',{x,y,z});
      else{
        const st=m.built.find(st=>st.id===structure);
        if(st)m.ev.emit('wardPulse',{st,x,y,z});
      }
    }
    this.ballistics(w,last);
    for(const box of m.ammoBoxes)if(!w.boxes.some(([id,x,,z])=>id===box.id&&x===box.x&&z===box.z)){
      m.ev.emit('ammoRemove',box);
      box.life=-1;
    }
    m.ammoBoxes=m.ammoBoxes.filter(b=>b.life>=0);
    for(const [id,x,y,z,team,life] of w.boxes){
      const found=m.ammoBoxes.find(b=>b.id===id);
      if(found){found.life=life;continue;}
      const box={id,x,y,z,team,life,tick:0};
      m.ammoBoxes.push(box);m.ev.emit('ammoAdd',box);
    }
    for(const b of [...m.sandbags])if(!w.bags.some(([id,x,z])=>id===b.id&&x===b.x&&z===b.z))m.removeSandbag(b);
    for(const [id,x,z,yaw,owner] of w.bags)if(!m.sandbags.some(b=>b.id===id)&&m.soldiers[owner]){
      m.placeSandbag(m.soldiers[owner],x,z,yaw);
      const bag=m.sandbags[m.sandbags.length-1];
      m.ev.emit('sandbagRemove',bag);bag.id=id;m.ev.emit('sandbagAdd',bag);
    }
    const hiddenRoute=w.op.versus&&(w.op.mode==='raas'||w.op.mode==='caches');
    if(hiddenRoute){
      // The dummy route can have a different length than the server's route.
      m.objectives.length=w.flags.length;
      m.chain=w.flags.map((_,i)=>i);
    }
    m.revealed[m.player.team].clear();
    w.flags.forEach(([owner,control,contested,x,z,a,b],i)=>{
      if(hiddenRoute){
        const defIdx=w.flags[i][11];
        m.objectives[i]={defIdx,idx:i,owner,def:OBJ_DEFS[defIdx]??{id:'?',name:'Unknown',x:0,z:0,r:0},
          control,contested:!!contested,n:[a,b],search:w.op.mode==='caches'?[0,0]:undefined};
      }
      const o=m.objectives[i];
      if(w.flags[i][9]&&!o.crown?.broken)m.breakCrown(o);
      if(o.search)o.search[m.player.team]=w.flags[i][10]??0;
      if(w.flags[i][7])m.revealed[m.player.team].add(o.idx);
      Object.assign(o,{owner,control,contested:!!contested,n:[a,b]});
      if(o.def.x!==x||o.def.z!==z)o.def={...o.def,x,z};
    });
    for(const s of m.soldiers){s.vehicle=null;s.seat=-1;}
    w.vehicles.forEach(([x,y,z,yaw,pitch,roll,hp,alive,speed,turretYaw,turretPitch,ammo,wheelSpin,team,abilityReady,abilityUntil,cooldown,fuel,mob,eqp,...seats],i)=>{
      const v=m.vehicles[i];
      const mount=this.mounts[i]??=new RemotePose();
      mount.target(x,y,z,yaw,pitch,0,interval,!alive||!v.alive||seats.includes(this.meIndex),7);
      mount.sample(v,0);
      Object.assign(v,{roll,hp,alive:!!alive,speed,turretYaw,turretPitch,ammo,wheelSpin,team,abilityReady,abilityUntil,cooldown,fuel,mob,eqp});
      seats.forEach((id,seat)=>{
        const s=v.seats[seat]=m.soldiers[id]??null;
        if(s){s.vehicle=v;s.seat=seat;}
      });
    });
    const shells=new Map(w.shells.map(([i,n])=>[i,n]));
    const sections=new Map(w.sections.map(([i,n])=>[i,n]));
    d.shells.forEach((b,i)=>{
      const n=shells.get(i)??0;
      if(b.stage!==n){d.setShellStage(m.col,b,n);this.props?.shell(b);}
    });
    d.sections.forEach((b,i)=>{
      const n=sections.get(i)??0;
      if(b.stage!==n){d.setStage(m.col,b,n);this.props?.section(b);}
    });
    for(const i of w.panes){
      const b=d.panes[i];if(!b.broken)m.breakPane(b);
      this.props?.breakPane(b);
    }
    for(const i of w.props){
      const b=d.breakables[i];if(b.alive)m.breakProp(b);
      this.props?.breakProp(b);
    }
    if(w.machinery)syncMachinery(m,w.machinery);
    const open=new Set(w.doors);
    d.doors.forEach((b,i)=>{
      if(b.open!==open.has(i))d.setDoor(m.col,b,!b.open);
      b.swing=b.open?1:0;
    });
  }
  private objective(w:BattleState){
    const m=this.m,p=m.player;
    const targets=m.objectives.filter((o,i)=>w.flags[i][7]&&(o.contested||o.owner!==p.team&&w.flags[i][8]||m.objectives.length===1)).map(o=>({x:o.def.x,z:o.def.z,label:o.def.id+' '+o.def.name+' · '+(o.contested?'Contested':o.owner===p.team?'Held':o.owner===1-p.team?'Enemy':'Neutral')+' '+Math.round(Math.abs(o.control)*100)+'%'}));
    w.cells?.forEach((owner,i)=>{
      if(owner===p.team||!canTake(m,i,p.team))return;
      const [x,z]=cellCentre(i);targets.push({x,z,label:'Capture sector '+(i+1)});
    });
    targets.push(...w.markers);
    const dist=(o:{x:number,z:number})=>Math.hypot(o.x-p.pos.x,o.z-p.pos.z);
    const goal=w.goal?m.objectives.find(o=>o.def.id===w.goal):undefined;
    const frontier=m.frontier,hunt=m.hunt;
    if(frontier){
      const pad=frontier.exitFor(p.team,p.pos);
      const site=frontier.sites.filter(s=>s.count>0).sort((a,b)=>dist(a.pos)-dist(b.pos))[0];
      const bank=frontier.evac||frontier.personal>0||frontier.load(p)>0||!site;
      const point=bank?pad.pos:site.pos;
      targets.unshift({x:point.x,z:point.z,label:bank?'Friendly pad · E':site.good+' · E'});
    }
    if(hunt){
      const cave=hunt.valley?.caves.filter(c=>c.hp>0).sort((a,b)=>dist(a.pos)-dist(b.pos))[0];
      const site=hunt.mountain?.nearest();
      const point=hunt.engaged||!hunt.hp?hunt.pos:site?.pos??cave?.pos??hunt.pos;
      const name=hunt.id[0].toUpperCase()+hunt.id.slice(1);
      const label=!hunt.hp?'Harvest · E':point===hunt.pos?name:site?(hunt.mountain?.frost?'Shoot brazier':'Break pillar'):'Burrow';
      targets.unshift({x:point.x,z:point.z,label});
    }
    const target=frontier||hunt?targets[0]:goal?{x:goal.def.x,z:goal.def.z,label:goal.def.name}:targets.sort((a,b)=>dist(a)-dist(b))[0];
    const drive=p.vehicle?.mech?p.vehicle.spec.name+' · '+p.vehicle.hp+' HP · '+p.vehicle.ammo+' rounds · F '+(p.vehicle.abilityReady<=m.time?'ready':Math.ceil(p.vehicle.abilityReady-m.time)+'s'):p.vehicle?p.vehicle.spec.name+' · '+p.vehicle.hp+' HP · Seat '+(p.seat+1)+' · E exit':'';
    const damage=w.panes.length+w.props.length+w.shells.length+w.sections.length;
    const summary=[drive,w.briefs?.[this.meIndex]??w.status,damage?'Damage sites · '+damage:''].filter(Boolean).join(' | ');
    if(!target)return summary;
    const delta=Math.atan2(p.pos.x-target.x,p.pos.z-target.z)-this.pc.yaw;
    return [summary,'↑↖←↙↓↘→↗'[(Math.round(delta*4/Math.PI)+8)%8]+' '+target.label+' · '+Math.round(dist(target))+' m'].filter(Boolean).join(' | ');
  }
  tick(dt:number,f:Snapshot,paused:boolean,stick:number[],fire:boolean,send:(controls:number[])=>void,board:HTMLElement){
    const m=this.m,p=m.player,pc=this.pc,inp=this.game.input,local=this.input;
    const mine=f.players[this.meIndex];
    const fresh=f.tick!==this.last;
    const now=performance.now(), interrupted=now-this.received>300;
    if(interrupted&&this.last>=0)this.gapUntil=now+1500;
    const poseDt=interrupted?1:Math.max(1,f.tick-this.last)/30;
    if(fresh){
      if(f.pack){
        if(!m.arenaWild){
          m.arenaWild=new ArenaWild(m);
          const gr=Object.assign(Object.create(this.game.gr),{scene:this.scene,camera:this.camera});
          this.beasts=new WildView(Object.assign(Object.create(this.game),{gr,match:m,terrain:this.terrain,world:this.world}),m);
        }
        applyPack(m.arenaWild,f.pack);
      }
      if(f.world?.field)syncItems(m,f.world.field);
      const first=this.last<0;
      this.last=f.tick;this.received=performance.now();m.time=f.world?.clock??f.tick/30;
      m.soldiers.forEach((s,i)=>{
        const q=f.players[i];
        if(f.world?.op.versus&&i<f.world.size&&q[0]==='bot'+i){s.name='Reinforcement';s.captain=undefined;}
        const spawned=first||s.spawnCount!==q[22];
        if(s===p){
          if(spawned||s.state!=='alive'&&q[10]==='alive')this.incoming.reset();
          if(!first){
            const damage=receivedDamage(spawned?undefined:this.action,q[30],spawned?q[11]:this.reportedHp,q[11]);
            if(damage){
              this.incoming.hit(damage.loss,damage.hits,damage.bearing);
              this.game.audio.hurt();
            }
          }
          this.reportedHp=q[11];
          replicaPosition(s.pos,q,spawned,true);
          if(spawned){s.yaw=q[3];s.pitch=q[19];}
        }else{
          const pose=this.bodies[i]??=new RemotePose();
          pose.target(q[1],q[8],q[2],q[3],q[19],q[30]?.aimWeight??0,poseDt,
            spawned||q[10]!==s.state||!!s.vehicle||interrupted);
          pose.sample(s,0);
        }
        if(!first&&!q[31]&&s!==p&&s.lastShotT<q[6]&&m.time-q[6]<.22){
          this.game.audio.shot(s.slots[q[17]].def.snd,s.pos.x,s.pos.y+s.eye,s.pos.z,false);
        }
        if(s===p&&s.kills<q[24]&&!first)this.game.audio.hit(true,false);
        s.hp=q[11];s.state=q[10];s.cur=q[17];if(!q[31]){s.slot.ammo=q[12];s.slot.reserve=q[18];}
        s.crouch=q[20];s.prone=q[21];s.spawnCount=q[22];s.stamina=q[23];s.kills=q[24];s.respawnT=q[25];
        s.airborne=q[26];s.sprinting=q[27];s.downT=q[28];s.knockdownT=q[29];s.lastShotT=q[6];s.reloadT=q[5]/30;
        const action=q[30];
        if(action){
          const {gait,job,index,notice,ready,duty,...pose}=action;
          s.duty=duty;
          if(s===p){
            this.action=action;
            s.winded=action.winded;s.suppress=action.suppress;s.taggedFor=action.taggedFor;
            s.impactAt=action.impactAt;s.impactX=action.impactX;s.impactZ=action.impactZ;s.blast=action.blast;
            this.views.playerUsing=action.remoteUsing;
          }
          else {const aim=s.aimWeight;Object.assign(s,pose);s.aimWeight=aim;Object.assign(s.gait,gait);}
          s.wardUntil=action.wardUntil;s.wardPoints=action.wardPoints;
        }
        if(s===p&&spawned){m.ev.emit('spawn',s);pc.resetForDrill();}
      });
    }
    // Resolve both actors after all deaths and spawns in this frame.
    if(fresh)m.soldiers.forEach((s,i)=>FieldMelee.receive(m,s,f.players[i]?.[31]));
    else for(const blade of m.playerBlades.values())blade.sampleReplica(dt);
    if(fresh&&f.world)this.reconcile(f.world,poseDt);
    else if(fresh&&f.fx)this.ballistics(f.fx,this.cue);
    for(let i=0;i<this.mounts.length;i++)if(m.vehicles[i])this.mounts[i]?.sample(m.vehicles[i],dt);
    for(let i=0;i<m.soldiers.length;i++){
      const s=m.soldiers[i],pose=this.bodies[i];
      if(s===p||!pose)continue;
      s.gait.begin(s);pose.sample(s,dt);s.gait.finish(s,dt);
      const motion=f.players[i]?.[30]?.gait.mode;
      if(motion)s.gait.mode=motion;
    }
    const panel=f.world?.panels?.[this.meIndex];
    if(fresh&&f.world?.field){
      m.order=f.world.orders?.[p.squad]??m.order;
    }
    const plan=panel&&syncPanel(m,pc,panel);
    const truck=pc.build.truck;
    const guide=truck&&panel?.notice.includes('truck')?' · '+Math.round(Math.hypot(p.pos.x-truck.pos.x,p.pos.z-truck.pos.z))+' m · '+m.gridRef(truck.pos.x,truck.pos.z):'';
    if(panel)this.views.setGhost(panel.open?panel.kind:null,panel.x,panel.z,panel.yaw,!panel.err);
    this.blocked=paused||!!f.world?.flight||performance.now()-this.received>800;
    if(p.duty&&!pc.thirdPerson){pc.thirdPerson=true;this.restoreCamera=true;}
    if(!p.duty&&this.restoreCamera){pc.thirdPerson=false;this.restoreCamera=false;}
    const active=!paused&&inp.active&&performance.now()-this.received<800;
    local.active=active;
    local.held=local.edges=0;
    if(active)fieldKeys.forEach((key,i)=>{
      if(inp.down(key)||this.touchKeys.has(key))local.held|=1<<i;
      if(inp.hit(key))local.edges|=1<<i;
    });
    const mapOpen=!!(active&&f.world&&(inp.down('KeyM')||this.touchMap||this.touchSpawn>0));
    if(mapOpen&&f.world){
      if(!this.tactical){
        const canvas=document.createElement('canvas');
        canvas.className='fp-map';this.hud.append(canvas);
        this.tactical=new MapView(canvas,buildMapBase(this.terrain,m.nav),this.events.signal);
      }
      const {spawns,spawnKeys}=f.world;
      this.tactical.canvas.hidden=false;
      this.tactical.draw(m,{spawns,selected:spawnKeys[this.meIndex]});
      if(this.touchMap)this.hud.querySelectorAll<HTMLButtonElement>('[data-spawn]').forEach(button=>{
        const pt=spawns[Number(button.dataset.spawn)-1];
        button.disabled=!pt?.ok;
        button.hidden=!pt;
        button.title=pt?.name??'';
      });
      for(let i=0;i<Math.min(spawns.length,9);i++){
        if((this.touchSpawn===i+1||inp.hit('Digit'+(i+1)))&&spawns[i].ok)this.reinforcement=i+1;
      }
      local.edges&=~(63<<20);local.held&=~(63<<20);
    }else if(this.tactical)this.tactical.canvas.hidden=true;
    this.touchSpawn=0;
    const ordering=!mapOpen&&active&&f.world&&inp.down('KeyQ');
    if(ordering){
      for(let i=1;i<=7;i++)if(inp.hit('Digit'+i)){this.order=i;this.unit=inp.down('ShiftLeft')?1:inp.down('ControlLeft')?2:0;}
      local.edges&=~(63<<20);local.held&=~(63<<20);
    }
    if(!active)this.reinforcement=this.order=0;
    local.mouseDX=active?inp.mouseDX+this.touchLook[0]:0;
    local.mouseDY=active?inp.mouseDY+this.touchLook[1]:0;this.touchLook=[0,0];
    local.moveX=active?Math.max(-1,Math.min(1,inp.moveX+stick[0])):0;
    local.moveY=active?Math.max(-1,Math.min(1,inp.moveY-stick[1])):0;
    local.buttons[0]=active&&(fire||inp.buttons[0]);local.buttons[2]=active&&(this.touchAim||inp.buttons[2]);
    local.btnPressed[0]=active&&inp.btnPressed[0];local.btnPressed[2]=active&&inp.btnPressed[2];
    local.wheel=active?Math.sign(inp.wheel):0;
    this.edges|=local.edges;this.wheel||=local.wheel;
    local.vehicleEdges=active?Number(inp.hit('KeyL'))*8+Number(inp.hit('Digit0'))*16:0;
    this.clicks|=local.vehicleEdges;
    if(active&&!ordering&&!mapOpen){
      extraKeys.forEach((key,i)=>{if(inp.hit(key)){this.clicks|=8192<<i;if(key==='BracketRight')local.vehicleEdges|=8192<<i;}});
      if(local.btnPressed[2])this.clicks|=4096;
    }
    if(local.btnPressed[0])this.clicks|=4;
    if(!active)this.edges=this.clicks=this.wheel=0;
    p.cooldown=Math.max(0,p.cooldown-dt);
    this.camera.aspect=Math.max(1,innerWidth)/Math.max(1,innerHeight);
    const shot=p.lastShotT,reload=p.reloadT;
    if(f.world?.flight){
      const r=m.drop!.riders.find(r=>r.s===p)!;
      pc.yaw=r.heading;pc.pitch=-.2;
      this.camera.position.copy(p.pos);
      this.camera.position.y+=3.5;
      this.camera.position.x+=Math.sin(pc.yaw)*8;
      this.camera.position.z+=Math.cos(pc.yaw)*8;
      this.camera.rotation.set(pc.pitch,pc.yaw,0,'YXZ');
    }else pc.update(dt);
    p.aimWeight=pc.ads;
    if(!m.blades?.active&&p.lastShotT>shot)this.game.audio.shot(p.slot.def.snd,p.pos.x,p.pos.y+p.eye,p.pos.z,true);
    if(reload<=0&&p.reloadT>0)this.game.audio.reload(p.reloadT);
    this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
    if(performance.now()>=this.next){
      this.next=performance.now()+40;
      send([local.held,this.edges,+local.buttons[0]+2*Number(active&&pc.heldAimButton)+this.clicks+32*this.order+256*this.reinforcement+
        (this.order?this.unit<<23:0)+(active&&(inp.down('KeyU')||this.touchKeys.has('KeyU'))?33554432:0),
        pc.yaw,pc.pitch,local.moveX,local.moveY,this.wheel,...(this.request?[this.request]:[])]);
      this.request=0;
      this.reinforcement=this.order=this.edges=this.clicks=this.wheel=0;
    }
    local.endFrame();
    this.culler.update(dt,this.camera.position,this.world.scenery,this.world.grass,this.game.gr.q.grass,235);
    for(const s of m.teams[m.opts.playerTeam]){
      const tag=this.tags.get(s.id);if(!tag)continue;
      const point=this.tagPoint.copy(s.pos);point.y+=s.eye+.55;point.project(this.camera);
      const hidden=s.state==='dead'||point.z<0||point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1;
      if(tag.hidden!==hidden)tag.hidden=hidden;
      if(hidden)continue;
      const compact=this.views.captainDistanceLod&&s.squad!==p.squad;
      const label=compact?(s.state==='down'?'AID':'◆'):s.name+(s.state==='down'?' · AID':'');
      if(tag.textContent!==label)tag.textContent=label;
      const transform='translate(-50%,-100%) translate('+Math.round((point.x+1)*innerWidth/2)+'px,'+Math.round((1-point.y)*innerHeight/2)+'px)';
      if(this.tagPoses.get(s.id)!==transform){this.tagPoses.set(s.id,transform);tag.style.transform=transform;}
    }
    this.world.veg.update(dt,this.camera.position);
    this.wildlife?.update(dt,this.camera,this.game.gr.fx.detail,this.game.gr.particleScale,true,this.game.gr.hour,this.game.settings.data.reducedMotion);
    this.world.animateLandmarks?.(dt);
    this.world.atlasMotion?.(m.time,m);
    this.quarry?.update(dt);this.herd?.update();this.mountain?.update(dt);this.beasts?.update(dt);
    this.sky?.update(m.drop);this.iron?.update(dt);
    this.props?.update(dt);
    this.effects?.update(dt,this.camera,m);
    this.views.cockpitRider=pc.cockpit&&p.vehicle?p:null;
    this.views.update(dt,this.camera);
    if(this.rivetVoice?.animateRivet){
      m.soldiers.forEach((s,i)=>{
        if(s.cls!=='engineer'||s===p||s.team!==p.team||s.state!=='alive')return;
        const rig=this.views.actor(s)?.rig;
        if(rig&&'rivet' in rig){
          const id=f.players[i]?.[0];
          (rig as import('../render/creatures/CharacterRig').CharacterRig).rivet?.update(false,
            (this.views.reducedMotion?.15:.55)*(id?this.rivetVoice?.rivetLevel(id)??0:0));
        }
      });
    }
    this.vm.update(dt,pc,m,this.views.driverControl);
    if(p.duty||p.state!=='alive'||(p.vehicle&&!pc.cockpit)||f.world?.flight)this.vm.root.visible=false;
    const view=this.camera.matrixWorld.elements;
    this.incoming.update(dt,Math.atan2(view[8],view[10]),this.reportedHp,p.state==='alive');
    const lag=now<this.gapUntil, high=(this.pingMs??0)>240;
    const status=lag?'Updates delayed':this.pingMs===undefined?'':(high?'High ping ':'Ping ')+this.pingMs+' ms';
    if(this.network.textContent!==status){
      this.network.textContent=status;
      this.network.classList.toggle('warn',lag||high);
    }
    const msg=this.hud.querySelector<HTMLElement>('.fp-use')!;
    msg.textContent=mapOpen&&f.world?(f.world.spawns.slice(0,9).map((pt,i)=>
      (pt.key===f.world!.spawnKeys[this.meIndex]?'◆ ':'')+(i+1)+' '+pt.name+(pt.ok?'':' (blocked)')).join(' · ')||'Fixed insertion'):ordering?'Shift · A / Ctrl · B   '+squadCalls.map((name,i)=>(i+1)+' '+name).join(' · '):performance.now()-this.received>800?'Waiting for server…':f.world?.flight?(f.world.flight.phase==='aboard'?'Space · Jump together':'WASD · Steer glider'):p.state==='dead'?'Reinforcing · '+Math.max(0,Math.ceil(p.respawnT))+'s':
      p.state==='down'?(p.reviver?'Reviving · '+Math.round(p.reviveProg*100)+'%':p.draggedBy?'Being moved by '+p.draggedBy.name:p.stabT>m.time?'Stabilised · '+Math.ceil(p.stabT-m.time)+'s':'Down · waiting for aid · '+Math.ceil(p.downT)+'s'):plan||(panel?.notice&&panel.notice+guide)||panel?.prompt||pc.prompt||'';
    this.hud.querySelector<HTMLElement>('.fp-enter')!.hidden=inp.active||paused;
    this.hud.querySelector<HTMLElement>('.fp-kit')!.textContent=p.vehicle?p.vehicle.spec.name+' · '+Math.ceil(p.vehicle.hp)+' HP · Seat '+(p.seat+1):CLASSES[p.cls].name+' · '+mine[11]+' HP   |   '+(p.holstered?'Stowed':p.slot.def.name)+'   '+(m.blades?.active?m.blades.fighter.stamina+' STA · '+m.blades.fighter.phase.toUpperCase()+' · L Gun':(mine[5]>0?'Reloading':mine[12]+' / '+mine[18]));
    if(!msg.textContent&&p.state==='alive'&&!p.vehicle&&!p.duty&&!f.world?.flight&&!m.hunt&&!m.frontier&&!m.mechs?.arena){
      msg.textContent=m.blades?.active?'LMB Combo · RMB Guard · R Overhead · N Thrust · I Feint · L Gun':'L Sword + shield';
    }
    board.querySelector<HTMLElement>('.lc-round strong')!.textContent=f.world?
      (f.world.op.title??(MAPS[f.world.op.map].name+' · '+MODES[f.world.op.mode].name))+' · '+f.score.join(' / ')+' tickets'+(f.world.remaining<0?'':' · '+f.world.remaining+'s'):
      MAP.name+(f.pack?' · Wild Hunt · Us ':'   Us ')+f.score[p.team]+'  /  Them '+f.score[1-p.team]+'   ·   '+Math.ceil(300-f.tick/30)+'s';
    board.querySelector<HTMLElement>('.lc-squad')!.textContent=(f.world?this.objective(f.world)+'\n'+(f.world.calls[p.squad]||'M · Map and spawn   Q + 1–7 · Orders')+'\n':'')+SQUAD_NAMES[p.squad]+' squad\n'+m.squad.map(s=>(s===p?'You':s.name)+' · '+(s.state==='alive'?s.hp+' HP':s.state)).join('\n');
    if(panel&&!p.vehicle&&p.state==='alive'){
      this.hud.querySelector<HTMLElement>('.fp-kit')!.textContent+=' · '+p.bandages+' dressings'+(p.cls==='medic'?' · '+Math.ceil(p.medSupply)+' med':'')+(p.bleed?' · Bleeding':'')+(panel.progress?' · '+Math.round(panel.progress*100)+'%':'');
      board.querySelector<HTMLElement>('.lc-squad')!.textContent+='\n'+panel.skills+'\nB · Build   U · Dismantle   . · Rally'+(m.rally?' · '+m.rally.uses+' left':m.rallyCd>0?' · '+Math.ceil(m.rallyCd)+'s':'');
    }
    // The weapon's reflex housing has no painted dot. Keep the HUD sight
    // through full aim, including when the scope hides the whole gun.
    this.reticle.hidden=!!plan||mapOpen||!!f.world?.flight||p.state!=='alive'||p.holstered||pc.freeLook||!!p.vehicle;
    this.hud.classList.toggle('scoped',pc.scoped&&!this.reticle.hidden);
    if(!this.reticle.hidden){
      const focus=p.showBody?pc.projectFocus(this.tagPoint):null;
      this.reticle.style.left=focus?(50+50*focus.x).toFixed(3)+'%':'';
      this.reticle.style.top=focus?(50-50*focus.y).toFixed(3)+'%':'';
      sight(this.reticle,p.slot.def.id,9,pc.scoped?0:pc.ads,!p.showBody);
    }
  }
}
