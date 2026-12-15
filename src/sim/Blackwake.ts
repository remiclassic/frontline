import { CLASSES, WEAPONS, type ClassId } from '../config';
import type { BankWorker, QuayRoute } from '../core/Quay';
import { castWake, focusHeight, wakeRay } from './BlackwakeAim';
import { clamp, distToSegment } from '../core/math';
import { bearing, DungeonFloor, offset, range, type FloorPoint } from './DungeonFloor';
import type { WakeBuild } from '../loot/BlackwakeLoot';
import { wakeRoom, baseZones, blankDepths, floorLevel, wakePlaces, type WakeDepths, type WakeEntry,
  type WakeFixture, type WakeZoneId } from './BlackwakeRooms';

import { HazardClock, returnTide } from './ExpeditionHazards';
export type { WakeFixture, WakeDepths, WakeEntry, WakeZoneId };
export type WakeOptions={
  route?:QuayRoute,first?:BankWorker,difficulty:'story'|'normal'|'veteran',
  cycle?:number,post?:'hold'|'evacuate',assist:boolean,medic:boolean,power?:number,cls?:ClassId,primary?:string,build?:WakeBuild
};
export type WakeSave={room:0|1|2|3|4,clues:number,secret:boolean,shortcut:boolean,depths?:WakeDepths};
export type WakeInput={
  x:number,z:number,attack:boolean,dodge:boolean,skill:boolean,use:boolean,
  yaw?:number,pitch?:number,reload?:boolean,ads?:boolean,melee?:boolean,sprint?:boolean,jump?:boolean,crouch?:boolean,
  origin?:{x:number,y:number,z:number}
};
export type WakeActor=FloorPoint&{
  y:number,kind:'warden'|'caller'|'diver'|'hero'|'ally'|'watch'|'hound'|'ferryman'|'choir'|'undertow',
  hp:number,max:number,yaw:number,r:number,moving:boolean,hit:number,attack:number,stun:number,armor:number,
  cooldown:number,invulnerable:number
};
export type WakeZone=FloorPoint&{
  kind:'blast'|'charge'|'wave'|'crack'|'heal',r:number,yaw:number,len:number,
  age:number,delay:number,ttl:number,damage:number,source?:WakeActor
};
export type WakeFx=FloorPoint&{
  kind:'slash'|'hit'|'roll'|'aid'|'bolt'|'break',toX:number,toZ:number,age:number,ttl:number,y?:number,toY?:number
};
type WakeBoss={name:string,hp:number,max:number,phase:number,armor:number};
type Path={next:FloorPoint,target:FloorPoint,until:number};
const bossNames=['','The Ferryman','The Choir','The Undertow'];
const fresh=():WakeSave=>({room:0,clues:0,secret:false,shortcut:false});
const available:Record<WakeSave['room'],WakeZoneId[]>={
  0:['coast','canal','works','vault'],1:['gatehouse'],2:['canal','works','chapel','vault'],
  3:['sanctum','spire','works','vault','well'],4:['done']
};
const badges=['key','drain','lift','trial','boss','prize'] as const;
export function validWakeSave(value:unknown):value is WakeSave{
  const s=value as WakeSave;
  if(!s||typeof s!=='object'||Object.keys(s).some(k=>!['room','clues','secret','shortcut','depths'].includes(k))
    ||![0,1,2,3,4].includes(s.room)||![0,1,2,3].includes(s.clues)||s.room&&s.clues===0
    ||typeof s.secret!=='boolean'||s.secret&&s.clues!==3||typeof s.shortcut!=='boolean')return false;
  const d=s.depths;
  if(d===undefined)return true; // Pre-expansion checkpoint, already at a boss.
  if(!d||!s.clues||Object.keys(d).length!==badges.length+2||!badges.every(k=>typeof d[k]==='boolean')
    ||!available[s.room].includes(d.zone)||!['west','east','north','south','lift','bridge'].includes(d.entry))return false;
  if(d.prize&&!d.boss||(d.boss||d.zone==='vault')&&!d.drain)return false;
  if((s.room>=3||d.zone==='chapel')&&!d.key||(d.trial||d.lift)&&s.room<3)return false;
  if(s.room===3&&(d.zone==='works'||d.zone==='vault')&&!d.lift)return false;
  return true;
}

/** Preserve the existing four main receipts. Optional medals can be added
 * only at the puzzle, arena or chest that awards them. */
export function validWakeTransition(from:WakeSave,to:WakeSave){
  if(!validWakeSave(from)||!validWakeSave(to)||from.room>to.room||to.room>from.room+1||
    (from.clues&to.clues)!==from.clues||from.secret&&!to.secret||from.shortcut&&!to.shortcut)return false;
  if(!to.depths)return !from.depths;
  const a=from.depths??blankDepths(from.room),b=to.depths;
  if(a.zone!=='coast'&&(from.clues!==to.clues||from.secret!==to.secret||from.shortcut!==to.shortcut))return false;
  const sources={key:'works',drain:'works',trial:'spire',lift:'spire',boss:'vault',prize:'vault'};
  for(const k of badges){
    if(a[k]===b[k])continue;
    if(a[k]||sources[k]!==a.zone||a.zone!==b.zone||k==='prize'&&!a.boss)return false;
  }
  if(from.room!==to.room)
    return a.zone===baseZones[from.room]&&b.zone===['','gatehouse','canal','sanctum','done'][to.room];
  if(a.zone===b.zone)return a.entry===b.entry;
  return wakeRoom(from).fixtures.some(f=>f.to===b.zone&&f.entry===b.entry&&(f.active||a.zone==='sanctum'&&b.zone==='well'));
}

function actor(kind:WakeActor['kind'],x:number,z:number,hp:number,r:number):WakeActor{
  return {kind,x,z,y:0,hp,max:hp,yaw:kind==='hero'||kind==='ally'?Math.PI:0,r,moving:false,hit:0,
    attack:0,stun:0,armor:0,cooldown:0,invulnerable:0};
}

export class BlackwakeRun{
  private save:WakeSave;
  private floor!:DungeonFloor<WakeFixture>;
  private tide?:HazardClock;
  get tideCard(){return this.tide?.card}
  private time=0;
  private messageTime=0;
  private roll=0;
  private rollYaw=0;
  private useHeld=false;
  private beat=0;
  private clock=0;
  private phase=1;
  private aid=0;
  private alerted=false;
  private counter=0;
  private jumpHeld=false;
  private vertical=0;
  lift=0;
  sprint=false;
  crouch=0;
  ammo=0;
  reloadCd=0;
  hitMarker=0;
  critical=false;
  spread=0;
  shotId=0;
  recoil=0;
  aimYaw=0;
  aimPitch=0;
  get eyeHeight(){return this.hero.y+1.75+this.lift-.56*this.crouch}
  get primary(){
    const id=this.options.primary??'';
    return WEAPONS[id]?.kind==='gun'?id:CLASSES[this.options.cls??'rifleman'].slots[0];
  }
  get capacity(){return WEAPONS[this.primary].mag}
  get reloadTime(){return WEAPONS[this.primary].reload}
  get assisted(){return this.story&&this.options.assist}
  private routes=new Map<WakeActor,Path>();
  hero!:WakeActor;
  ally!:WakeActor;
  foes:WakeActor[]=[];
  effects:WakeFx[]=[];
  zones:WakeZone[]=[];
  revision=0;
  dodgeCd=0;
  skillCd=0;
  message='';
  get room(){return this.save.room}
  get width(){return this.floor.width}
  get depth(){return this.floor.depth}
  get fixtures(){return this.floor.fixtures}
  get dead(){return this.hero.hp<=0}
  get finished(){return this.room===4}
  get captive(){return this.zone==='chapel'&&!this.prop('cage').active}
  get companion(){return this.options.medic?'Rivet':'Clover'}
  get boss():WakeBoss|undefined{
    if(!this.gauntlet)return;
    if(this.zone==='vault'){
      const f=this.foes[0];
      return {name:'The Bell Diver',hp:f.hp,max:f.max,armor:f.armor,phase:this.phase};
    }
    const cast=this.foes.filter(f=>f.kind==='choir'||f.kind==='ferryman'||f.kind==='undertow');
    return {name:bossNames[this.room],hp:cast.reduce((n,f)=>n+f.hp,0),
      max:cast.reduce((n,f)=>n+f.max,0),armor:cast[0].armor,phase:this.phase};
  }
  private get veteran(){return this.options.difficulty==='veteran'}
  private get story(){return this.options.difficulty==='story'}
  private get pace(){return (this.story?1.25:this.veteran?.87:1)*(this.options.assist?1.18:1)}
  private get threat(){return (this.story?.52:this.veteran?1.32:1)*(this.options.assist?.72:1)}
  private get build(){return this.options.build}
  private get progress(){return this.save.depths??blankDepths(this.room)}
  get zone(){return this.save.depths?.zone??baseZones[this.room]}
  get location(){return wakePlaces[this.zone]}
  floorAt=(x:number,z:number)=>floorLevel(this.zone,x,z);
  private get gauntlet(){return this.zone==='gatehouse'||this.zone==='chapel'||this.zone==='well'||this.zone==='vault'&&!this.progress.boss}
  private get strength(){return clamp(this.build?.power??this.options.power??1,.65,1.8)*(this.story?1.25:1)}
  private prop(kind:WakeFixture['kind']){return this.fixtures.find(f=>f.kind===kind)!}
  private portal(to:WakeZoneId){return this.fixtures.find(f=>f.to===to)}
  private say(line:string,t=4){this.message=line;this.messageTime=t}
  private chosen=0;
  private pattern=0;
  private hazard=0;
  private echo=0;
  private wardDelay=0;
  private callDelay=0;
  private party:WakeActor[]=[];
  private wave=0;
  private gateDelay=0;
  private reinforcements=0;
  private lastVent=0;
  shield=0;
  reserve=0;
  meleeCd=0;
  trialTime=0;
  skiff?:FloorPoint&{yaw:number};
  aboard=false;
  get shieldMax(){return 24+(this.build?.shield??0)}
  get reserveMax(){
    const packs=(this.story?9:this.veteran?2:3)+(this.options.post==='hold'?1:0);
    return Math.max(1,Math.round((packs+(this.build?.supply??0))*this.capacity));
  }
  constructor(readonly options:WakeOptions,save:WakeSave=fresh()){
    this.save=validWakeSave(save)?structuredClone(save):fresh();
    this.restart();
  }
  snapshot():WakeSave{return structuredClone(this.save)}
  private mark(changes:Partial<WakeDepths>){
    this.save.depths={...this.progress,...changes};this.revision++;
  }
  private travel(zone:WakeZoneId,entry:WakeEntry='south',room=this.room){
    this.mark({zone,entry});this.save.room=room;this.restart();
  }
  private enter(room:WakeSave['room']){
    this.travel(room===2?'canal':room===3?'sanctum':baseZones[room],'south',room);
  }
  restart(){
    const {width,depth,fixtures}=wakeRoom(this.save);
    this.floor=new DungeonFloor(width,depth,fixtures);
    this.zones=[];this.effects=[];this.foes=[];this.routes.clear();
    const tide=returnTide(this.options.cycle,this.options.difficulty);
    this.tide=tide?new HazardClock(tide,this.veteran):undefined;
    this.phase=1;this.alerted=this.useHeld=false;this.counter=0;
    this.time=this.roll=this.dodgeCd=this.skillCd=this.beat=this.clock=0;
    this.aid=6;this.say('');
    this.reloadCd=this.hitMarker=this.recoil=this.spread=this.aimYaw=this.aimPitch=0;
    this.lift=this.crouch=this.vertical=0;
    this.jumpHeld=this.sprint=this.critical=false;this.ammo=this.capacity;
    this.wardDelay=this.echo=this.meleeCd=this.pattern=this.chosen=this.reinforcements=0;
    this.shield=this.shieldMax;this.reserve=this.reserveMax;
    this.hazard=1.6;this.aboard=false;this.skiff=undefined;this.gateDelay=.35;
    this.callDelay=4;this.lastVent=this.wave=this.trialTime=0;this.party=[];
    const {entry}=this.progress,west=entry==='west',east=entry==='east',north=entry==='north',lift=entry==='lift';
    let x=0,z=11;
    switch(this.zone){
      case 'coast':x=west?-15:east?15:this.options.route==='alongside'?-14:this.options.route==='beacon'?14:0;z=west||east?20:22;break;
      case 'canal':x=west?-13:east?13:0;z=north?-24:25;break;
      case 'works':x=west?-16:east?16:lift?16:-16;z=west||east?18:-18;break;
      case 'spire':x=lift?10:north?-10:0;z=lift||north?-26:25;break;
      case 'sanctum':x=east?16:0;z=north?-20:east?19:21;break;
      case 'vault':z=north?-13:13;break;
    }
    this.hero=actor('hero',x,z,(this.save.secret?120:100)+(this.build?.health??0),.48);
    this.ally=actor('ally',x-1.6,z+1,this.options.post==='evacuate'?108:88,.48);
    switch(this.zone){
      case 'coast':
        this.prop('gate').active=false;
        this.foes=[actor('watch',-14,6,85,.62),actor('watch',15,6,85,.62),actor('hound',0,8,58,.54),
          actor('hound',12,-6,58,.54),actor('hound',-14,-6,58,.54),actor('watch',0,-15,90,.62)];
        if(this.veteran)this.foes.push(actor('watch',3,-8,90,.62));
        this.say(this.options.route==='alongside'?'Smugglers’ Landing. Your launch slipped below the patrol.':
          this.options.route==='beacon'?'Signal Steps. The keepers have opened the eastern stair.':
          'South Mole. The crane to the west is still turning. There’s a light in the east ward.');
        break;
      case 'gatehouse':{
        const f=actor('ferryman',0,-8,600,1.4);
        f.armor=this.veteran?3:2;this.foes=[f];
        this.say('The Ferryman wears the plates of a wreck. Lead his rush into stone.',5);break;
      }
      case 'chapel':
        this.ally.x=0;this.ally.z=4;
        this.foes=[actor('choir',-8,-2,245,.9),actor('choir',8,-2,245,.9),actor('choir',0,-10,245,.9)];
        for(const f of this.foes)f.invulnerable=Infinity;
        this.say(this.companion+' is trapped in the chapel. Open the cage to break the first chord.',5);break;
      case 'well':
        this.foes=[actor('undertow',0,-5,1050,2.5)];
        this.say('The Undertow. Watch the seams in the floor. Get inside its reach after each surge.',5);break;
      case 'canal':
        this.skiff={x:0,z:north?-19:19,yaw:Math.PI};
        this.foes=[actor('watch',-16,12,86,.62),actor('watch',13,-6,96,.62),actor('hound',-8,3,65,.54),
          actor('warden',-14,-16,112,.75),actor('caller',10,-23,92,.62)];
        this.say('The fort was built on a second harbour. A skiff is moored in the channel.');break;
      case 'works':
        this.foes=[actor('watch',-12,3,82,.62),actor('watch',10,1,82,.62),
          actor('warden',0,-5,126,.75),actor('caller',-4,-16,96,.62)];
        this.say('Find the chapel key above the pumps. The engineer left the sluice sequence on the lower deck.');break;
      case 'sanctum':
        this.foes=[actor('watch',-6,4,98,.62),actor('watch',6,4,98,.62),
          actor('caller',0,-15,110,.62),actor('warden',12,-5,135,.75)];
        this.say('One seal will open the well. The other will fall into the sea. Read the oath before choosing.');break;
      case 'spire':
        this.foes=[actor('hound',-11,6,68,.54),actor('warden',5,5,125,.75),actor('watch',-10,-10,104,.62)];
        this.say('Lower the hoist above the bells. It descends into the works.');break;
      case 'vault':
        if(!this.progress.boss){
          const diver=actor('diver',0,0,750,1.8);
          diver.armor=1;this.foes=[diver];
          this.say('The Bell Diver. Turn either valve to vent his suit. The next overload needs the opposite valve.',6);
        }
        break;
    }
    for(const f of this.foes)if(f.kind==='warden')f.armor=1;
    this.syncElevation();
  }
  private syncElevation(){
    for(const a of [this.hero,this.ally,...this.foes])a.y=this.floorAt(a.x,a.z)+(a===this.hero&&this.aboard?.8:0);
  }

  get objective(){
    switch(this.zone){
      case 'canal':return !this.progress.key?'Find the key in the Sluice Works':this.room?'Unlock the Flooded Chapel':'Return to the coast';
      case 'works':return !this.progress.key?'Recover the chapel key':this.progress.drain?'The Brass Vault is open':'Optional · Drain the vault';
      case 'spire':return this.trialTime>0?'Toll trial · '+Math.ceil(this.trialTime)+'s':!this.progress.lift?'Lower the works lift':!this.progress.trial?'Optional · Ring the trial bell':'Toll trial complete';
      case 'vault':return this.progress.boss?this.progress.prize?'Vault recovered':'Open the brass vault':'Defeat the Bell Diver';
      case 'sanctum':return this.chosen?this.portal('well')!.active?'Descend to the Sea Well':'Defeat the last watch':'Break one of the seals';
    }
    if(this.room===0)return !this.save.clues?'Find out who was shipped here':this.guards.length?'Clear the gate patrol':'Enter Blackwake';
    return ['','Break the Ferryman’s watch',this.captive?'Release '+this.companion:'Silence the Choir','Survive the Undertow','The well is silent'][this.room];
  }
  private get guards(){return this.foes.filter(f=>f.hp>0&&f.kind==='watch'&&f.z<0)}
  get detail(){
    switch(this.zone){
      case 'canal':return this.aboard?'Steer along the channel. Use to disembark.':'Both banks lead to the pumps. The central skiff can outrun the current.';
      case 'works':return this.progress.drain?'The vault stair is in the northwest.':'Read the lower plaque. Valves open · '+this.pattern+' / 3';
      case 'spire':return this.trialTime>0?'Wave '+this.wave+' / 2 · Defeat all challengers before the last toll.':'The north lift links to the sluices. Return south for the Sea Well.';
      case 'vault':return this.progress.boss?'A sealed chest lies to the northeast.':this.foes[0].armor?'Turn '+(this.lastVent===1?'east':this.lastVent?'west':'either')+' valve to vent the suit.':'The suit is open. Watch for pressure surges.';
      case 'sanctum':return this.chosen?'Optional · Climb the Toll Spire in the southeast.':'West frees the hounds. East awakens the wardens.';
    }
    if(this.room===0)return !this.save.clues?'Inspect the west cargo or the east clinic.':
      this.save.secret?'Archive secured · +20 health':this.save.clues===3?'Optional · Search the northwest archive.':
      'Optional · Match both records to open the archive.';
    if(this.room===1)return this.foes[0].armor?this.needsPillar?'Draw his charge into a standing column.':'Bait a rush into a column or wall.':'Step clear of the sweep. Fire when he stumbles.';
    if(this.room===2)return this.captive?'Use the cage to break their shield.':this.veteran?'The lead voice changes each chord. Hit the singer without a halo.':'Keep moving between the crossing waves.';
    if(this.room===3)return this.phase===1?'Fire during the lull. Dodge the surges.':'Stay on dry stone. Watch for the next rupture.';
    return '';
  }
  get hint(){
    if(!this.ally.hp)return 'Use beside '+this.companion+' to revive.';
    if(this.assisted)return 'Hold Fire to follow the route. Use to interact.';
    if(this.zone==='coast'){
      if(!this.save.shortcut&&this.hero.z>0)return 'A lever lowers the central bridge. Both outer paths are open.';
      return 'Aim at the crest for critical damage. Tide Pulse restores health.';
    }
    if(this.room===1&&this.foes[0].armor)return 'Wait for the charge line, then Dodge sideways.';
    if(!this.reserve&&this.ammo<4)return 'Low reserve. Recover field stores or use melee and Tide Pulse.';
    return this.hero.hp<50?'Tide Pulse heals you and nearby allies.':'Dodge at impact to empower your next shot.';
  }
  get target():FloorPoint|undefined{
    if(this.finished)return;
    switch(this.zone){
      case 'canal':return this.portal(this.progress.key?(this.room?'chapel':'coast'):'works');
      case 'works':return !this.progress.key?this.prop('key'):this.portal(this.room===3?'spire':'canal');
      case 'spire':return this.trialTime>0?this.party.find(f=>f.hp>0):this.progress.lift?this.portal('sanctum'):this.prop('lift');
      case 'sanctum':return this.chosen?this.party.find(a=>a.hp>0)??this.portal('well'):this.prop('seal');
      case 'vault':return this.progress.boss?(this.progress.prize?this.portal('works'):this.prop('hoard')):
        this.foes[0].armor?this.fixtures.find(f=>f.kind==='valve'&&f.rune!==this.lastVent):this.foes[0];
    }
    if(!this.room){
      if(!this.save.clues){
        const east=this.options.first?this.options.first==='porter':this.options.route==='beacon';
        return this.prop(east?'clinic':'cargo');
      }
      if(this.save.shortcut&&this.hero.z>2)return {x:0,z:-4};
      if(!this.save.shortcut&&this.hero.z>2&&Math.abs(this.hero.x)<10)return this.prop('lever');
      return this.guards[0]??this.prop('gate');
    }
    if(this.captive)return this.prop('cage');
    return this.nearest(this.hero,Infinity,false);
  }
  private get interactive(){
    if(this.captive&&range(this.hero,this.ally)<3)return this.prop('cage');
    return this.fixtures.find(f=>(f.label||f.kind==='gate'||['cargo','clinic','lever','cache'].includes(f.kind))
      &&(!f.active||f.kind==='portal'||f.kind==='gate')&&range(this.hero,f)<(f.to||f.kind==='gate'?3.8:3.25)
      &&this.floor.cast(this.hero,bearing(this.hero,f),4,0).hit===f);
  }
  private get boarding(){return !!this.skiff&&range(this.hero,this.skiff)<3.2}
  private lock(f:WakeFixture){
    if(f.to==='vault')return this.progress.drain?'Lower the lift':'Drain the vault at the works';
    if(f.to==='well')return 'Break a seal in the sanctum';
    if(f.to==='chapel')return this.room===2?'Find the chapel key':'Defeat the Ferryman above';
    if(f.to==='spire')return 'Lower the lift from Toll Spire';
    if(f.kind==='hoard')return 'Defeat the Bell Diver first';
    return 'Find a record before descending';
  }
  private inspect(f:WakeFixture){
    const p=this.hero;
    switch(f.kind){
      case 'portal':
        if(this.trialTime>0){this.say('Finish the trial before leaving the tower.');return}
        if(!f.active){this.say(this.lock(f));return}
        if(f.to&&f.entry&&this.gateDelay<=0)this.travel(f.to,f.entry);
        return;
      case 'supply':
        f.active=true;this.reserve=this.reserveMax;this.ammo=this.capacity;this.reloadCd=0;
        this.shield=this.shieldMax;this.heal(p,28);this.say('Field stores recovered. This locker is empty.');return;
      case 'inscription':
        this.say(this.zone==='sanctum'?'“Ash. Release the hounds.” Below it, “Salt. Send in the iron watch.” The final order is scratched out.':
          this.zone==='canal'?'Nine winters carved into the stone. Against each mark, the height of the water and the number who drowned.':
          '“If I don’t get back, turn Crown III, then West I, then East II. I put our pay in the vault with the bell.”',9);return;
      case 'key':
        this.mark({key:true});this.say('Brass key recovered. The northern lock in the canal bears the same mark.');break;
      case 'valve':
        if(this.zone==='vault'){
          const boss=this.foes[0];
          if(!boss||!boss.armor||f.rune===this.lastVent){this.say('Pressure spent. Try the other side when the bell closes.');return}
          boss.armor=0;boss.stun=1.55;this.lastVent=f.rune!;this.zones=[];
          for(const v of this.fixtures)if(v.kind==='valve')v.active=v===f;
          this.say('The suit is venting. His crest is exposed.',2.5);
          return;
        }
        if(f.rune!==[3,1,2][this.pattern]){
          for(const v of this.fixtures)if(v.kind==='valve')v.active=false;
          this.pattern=0;this.telegraph('blast',p,4,1.4,34);
          this.say('Backwash! The sequence reset. Check the lower plaque.');return;
        }
        if(++this.pattern===3){
          this.mark({drain:true});this.portal('vault')!.active=true;
          this.say('Water drains through the wall. A stair opens in the northwest.');
        }else this.say('Pressure rising · '+this.pattern+' / 3');
        break;
      case 'seal':
        if(this.chosen)return;
        this.chosen=f.x<0?1:2;
        for(const v of this.fixtures)if(v.kind==='seal')v.active=true;
        this.party=[-1,1].map(s=>{
          const a=this.chosen===1?actor('hound',s*4,-14,86,.54):actor('warden',s*4,-14,118,.75);
          if(this.chosen===2)a.armor=1;
          return a;
        });
        this.foes.push(...this.party);
        this.say('The seal breaks. Defeat the last watch at the well.');break;
      case 'lift':
        this.mark({lift:true});this.portal('works')!.active=true;this.portal('vault')!.active=this.progress.drain;
        this.say('The hoist drops to the sluices. The way back is open.');break;
      case 'trial':
        if(this.trialTime>0)return;
        this.trialTime=this.story?75:this.veteran?43:56;
        this.wave=0;this.toll();break;
      case 'hoard':
        if(!this.progress.boss){this.say(this.lock(f));return}
        this.mark({prize:true});this.say('The vault opens. The crew’s pay was never collected.');break;
      default:return;
    }
    f.active=true;this.fx('aid',f);
  }

  private board(){
    const boat=this.skiff!,p=this.hero;
    this.aboard=!this.aboard;
    p.x=boat.x+(this.aboard?0:boat.x<0?-2:2);p.z=boat.z;
    this.syncElevation();
    this.say(this.aboard?'Move to steer the skiff. Use again to step out.':'Back on foot.',2);
  }
  private get canRevive(){return !this.ally.hp&&range(this.hero,this.ally)<2.65}
  get prompt(){
    if(this.canRevive)return 'Revive '+this.companion;
    const f=this.interactive;
    if(this.aboard)return 'Leave skiff';
    if(f?.kind==='portal'&&!f.active||f?.kind==='hoard'&&!this.progress.boss)return this.lock(f);
    if(f?.label)return f.to?'Travel · '+f.label:f.label;
    if(this.boarding)return 'Board skiff';
    switch(f?.kind){
      case 'cargo':return 'Read the manifest';
      case 'clinic':return 'Examine ward tags';
      case 'lever':return 'Lower the bridge';
      case 'cache':return 'Recover the names';
      case 'gate':return this.save.clues&&!this.guards.length?'Enter Blackwake':'';
      case 'cage':return 'Release '+this.companion;
      default:return '';
    }
  }
  private interact(){
    if(this.canRevive){
      this.ally.hp=48;this.ally.invulnerable=2;this.fx('aid',this.hero,this.ally);
      this.say(this.companion+' is back on their feet.');return;
    }
    const f=this.interactive;
    if(this.aboard||!f&&this.boarding){this.board();return}
    if(!f)return;
    if(f.label){this.inspect(f);return}
    switch(f.kind){
      case 'gate':
        if(this.save.clues&&!this.guards.length)this.enter(1);
        else this.say(this.objective);
        return;
      case 'cage':
        f.active=true;f.solid=false;this.clock=-1.4;this.zones=[];
        for(const singer of this.foes)singer.invulnerable=0;
        this.fx('break',f);this.say(this.companion+' broke the chord. Open fire.');
        return;
      case 'cargo':
        this.save.clues|=1;
        this.say('Every crate has a service number. The manifest lists the weight of a soldier.',6);
        if(this.options.first==='baker'){
          this.lower();
          this.say('Mara’s mark. A bread order for an empty fort. Her delivery pass opens the bridge.',6);
        }
        break;
      case 'clinic':
        this.save.clues|=2;
        this.say(this.options.first==='porter'?'Penn left dressings under the ward tags. Tide Pulse now heals more.':
          'Discharge tags sewn into burial cloth. Someone has cut away the names.',6);
        break;
      case 'lever':
        this.lower();this.say('The drawbridge drops. The path to the gate is clear.');break;
      case 'cache':
        this.save.secret=true;this.hero.hp=this.hero.max=120+(this.build?.health??0);
        this.say('A ledger of the missing. Someone added a date beside each name. The last entry is today.');break;
      default:return;
    }
    f.active=true;
    this.prop('gate').active=!!this.save.clues&&!this.guards.length;
    for(const door of this.fixtures)if(door.to==='canal')door.active=!!this.save.clues;
    if(this.save.clues===3){
      const door=this.fixtures.find(p=>p.kind==='wall'&&p.x===-13)!;
      door.active=true;door.solid=false;
    }
    this.routes.clear();this.revision++;
  }
  private lower(){
    this.save.shortcut=true;this.prop('lever').active=true;
    const bridge=this.prop('bridge');bridge.active=true;bridge.solid=false;
  }
  private nearest(a:WakeActor,r:number,visible=true){
    let result:WakeActor|undefined;
    for(const f of this.foes){
      const d=range(a,f)-f.r;
      if(f.hp>0&&d<r&&(!visible||this.floor.clear(a,f))){result=f;r=d}
    }
    return result;
  }
  private fx(kind:WakeFx['kind'],a:FloorPoint,b:FloorPoint=a,y?:number,toY?:number){
    this.effects.push({kind,x:a.x,z:a.z,toX:b.x,toZ:b.z,age:0,ttl:kind==='break'?.65:.19,y,toY});
  }
  private heal(a:WakeActor,value:number){
    if(a.hp>0){
      a.hp=Math.min(a.max,a.hp+value);
      this.fx('aid',a);
    }
  }
  private damage(a:WakeActor,amount:number){
    if(a===this.hero&&this.roll>0&&a.invulnerable>0&&!this.counter){
      this.counter=2.5;this.skillCd=Math.max(0,this.skillCd-1.5);
      if(this.messageTime<=0)this.say('Perfect dodge · Next hit deals double damage',1.65);
    }
    if(a.invulnerable>0||a.armor||a.hp<=0)return;
    const squad=a===this.hero||a===this.ally;
    if(squad){
      a.invulnerable=.46;
      amount*=this.threat*(a===this.ally?.7:1);
      if(a===this.hero){
        this.wardDelay=this.veteran?7:5;
        const absorbed=Math.min(this.shield,amount);this.shield-=absorbed;amount-=absorbed;
      }
    }else{
      if(a.kind==='undertow')amount*=a.stun>0?1.75:.72;
      if(a.kind==='ferryman'&&a.stun>0)amount*=1.5;
    }
    a.hp=Math.max(0,a.hp-amount);
    a.hit=.18;
    this.fx(a.hp?'hit':'break',a);
    if(a===this.ally&&!a.hp)this.say(this.companion+' is down. Get close to revive.');
    if(!a.hp){
      this.routes.delete(a);
      if(!squad)this.reserve=Math.min(this.reserveMax,this.reserve+Math.ceil(this.capacity*.27));
    }
  }
  private fire(input:WakeInput){
    const p=this.hero,kit=WEAPONS[this.primary];
    const origin=input.origin??{x:p.x,y:this.eyeHeight,z:p.z};
    if(this.assisted&&input.attack){
      const f=this.nearest(p,24);
      if(f){
        this.aimYaw=Math.atan2(origin.x-f.x,origin.z-f.z);
        this.aimPitch=Math.atan2(focusHeight(f)-origin.y,range(origin,f));
      }
    }
    p.yaw=this.aimYaw+Math.PI;
    this.spread=(input.ads?kit.ads:kit.hip)*(1+this.recoil+(p.moving?.28:0))*(1-this.crouch*.25);
    if(this.reloadCd>0||this.roll>0)return;
    if(this.reserve>0&&(!this.ammo||input.reload&&this.ammo<this.capacity)){
      this.reloadCd=this.reloadTime;
      return;
    }
    if(!input.attack||p.cooldown>0||this.ammo<=0)return;
    this.ammo--;this.shotId++;
    p.attack=.18;p.cooldown=60/kit.rpm;
    const jitter=this.spread*(this.recoil>0?.9:.15);
    const shot=castWake(origin,this.aimYaw+jitter*Math.sin(this.shotId*2.41),
      clamp(this.aimPitch+jitter*Math.cos(this.shotId*1.7),-1.52,1.52),this.fixtures,this.foes,this.floorAt);
    this.recoil=Math.min(1.2,this.recoil+.25*kit.recoil);
    const eye={x:p.x,y:this.eyeHeight-.19,z:p.z},end=shot.end;
    const length=Math.max(.001,Math.hypot(eye.x-end.x,eye.y-end.y,eye.z-end.z));
    const direction={x:(end.x-eye.x)/length,y:(end.y-eye.y)/length,z:(end.z-eye.z)/length};
    const visible=wakeRay(eye,direction,this.fixtures,length,0,this.floorAt);
    if(visible<length-.02){
      this.fx('bolt',eye,{x:eye.x+visible*direction.x,z:eye.z+visible*direction.z},eye.y,eye.y+visible*direction.y);
      return;
    }
    this.fx('bolt',eye,end,eye.y,end.y);
    const f=shot.target;
    if(f?.kind==='warden'&&f.armor){
      if(shot.critical||this.assisted){f.armor=0;f.stun=1.2;this.fx('break',f)}
      else if(this.messageTime<=0)this.say('Warden · Break the guard with melee, Tide Pulse or a crest hit.',2.3);
      return;
    }
    if(!f||f.armor||f.invulnerable)return;
    this.hitMarker=.18;this.critical=shot.critical;
    // Encounter scaling keeps the class kit's timing and relative damage,
    // with an extra reward for hitting the crest and for perfect dodges.
    const power=kit.dmg*.19*this.strength*(kit.auto?1:1.28);
    if(shot.critical&&this.build?.echo&&!this.echo){
      this.echo=.5;this.skillCd=Math.max(0,this.skillCd-.7);
    }
    this.damage(f,power*(this.counter>0?2:1)*(shot.critical?1.85+(this.build?.crit??0):1));
    if(this.counter>0){this.counter=0;this.fx('break',f)}
  }
  private melee(){
    const p=this.hero;
    p.attack=.27;this.meleeCd=.68;
    const yaw=this.aimYaw+Math.PI;
    this.fx('slash',p,offset(p,yaw,2.65));
    for(const f of this.foes){
      if(!f.hp||range(p,f)>2.3+f.r||Math.cos(bearing(p,f)-yaw)<.35||!this.floor.clear(p,f))continue;
      if(f.kind==='warden'&&f.armor){f.armor=0;f.stun=1.25;this.fx('break',f)}
      else this.damage(f,34*this.strength*(1+(this.build?.melee??0)));
    }
  }
  private pulse(){
    const p=this.hero;
    this.skillCd=9*clamp(1-(this.build?.haste??0),.35,1);
    const pulse=1+(this.build?.pulse??0);
    const value=(this.options.first==='porter'&&(this.save.clues&2)?37:25)*pulse;
    this.heal(p,value);
    if(!this.captive&&range(p,this.ally)<6)this.heal(this.ally,value);
    this.telegraph('heal',p,5.5,0,0);
    for(const f of this.foes){
      if(!f.hp||range(p,f)>5.5+f.r||!this.floor.clear(p,f))continue;
      if(f.kind==='warden'&&f.armor){f.armor=0;f.stun=1.25;this.fx('break',f)}
      this.damage(f,48*this.strength*pulse);
      if(f.kind==='watch'||f.kind==='hound')f.stun=1.7;
    }
  }
  private dodge(yaw:number){
    const p=this.hero;
    this.rollYaw=yaw;this.roll=.24;this.dodgeCd=1.4;
    p.invulnerable=.36;
    this.fx('roll',p,offset(p,yaw,3.8));
  }
  private go(a:WakeActor,target:FloorPoint,speed:number,dt:number){
    let path=this.routes.get(a);
    if(!path||path.target!==target||path.until<this.time||range(path.next,a)<.14){
      path={next:this.floor.waypoint(a,target),target,until:this.time+.32};
      this.routes.set(a,path);
    }
    a.yaw=bearing(a,path.next);a.moving=true;
    this.floor.slide(a,a.yaw,Math.min(speed*dt,range(a,path.next)));
  }
  private steer(a:WakeActor){
    const danger=this.zones.find(z=>z.kind!=='heal'&&z.delay-z.age>0&&z.delay-z.age<(a===this.hero?.22:.68)&&this.within(z,a));
    if(!danger)return;
    const start=danger.len?danger.yaw+Math.PI/2:bearing(danger,a);
    let best=-Infinity,yaw=start;
    for(let i=0;i<8;i++){
      const angle=start+i*Math.PI/4;
      const length=this.floor.cast(a,angle,3.8,a.r).distance;
      const end=offset(a,angle,length);
      let score=length-(this.sunk(end)?4:0);
      for(const z of this.zones)if(z.kind!=='heal'&&this.within(z,end))score-=5;
      if(score>best){best=score;yaw=angle}
    }
    return yaw;
  }
  private player(dt:number,input:WakeInput){
    const p=this.hero;
    const following=this.assisted&&input.attack;
    if(input.use&&(following?this.canRevive||!!this.interactive&&this.interactive===this.target:!this.useHeld))this.interact();
    this.useHeld=input.use;
    if(this.hero!==p)return;
    this.aimYaw=input.yaw??this.aimYaw;this.aimPitch=input.pitch??this.aimPitch;
    const n=Math.hypot(input.x,input.z),dir=n>.12?Math.atan2(input.x,input.z):undefined;
    const guide=this.assisted&&input.attack;
    this.sprint=!!(dir!==undefined&&input.sprint&&!input.attack&&!input.ads&&!input.crouch);
    this.crouch=clamp(this.crouch+(input.crouch&&this.lift===0?dt:-dt)*6,0,1);
    if(input.jump&&!this.jumpHeld&&this.lift===0&&!input.crouch&&this.roll<=0)this.vertical=6.1;
    this.jumpHeld=!!input.jump;
    this.lift=Math.max(0,this.lift+this.vertical*dt);
    this.vertical=this.lift>0?this.vertical-18*dt:0;
    if(this.reloadCd>0){
      this.reloadCd=Math.max(0,this.reloadCd-dt);
      if(!this.reloadCd){
        const refill=Math.min(this.capacity-this.ammo,this.reserve);
        this.ammo+=refill;if(!this.story)this.reserve-=refill;
      }
    }
    this.recoil=Math.max(0,this.recoil-dt*1.8);this.hitMarker=Math.max(0,this.hitMarker-dt);
    if(this.aboard&&this.skiff){
      if(dir!==undefined){
        const s=this.skiff;
        s.yaw=dir;s.x=clamp(s.x+dt*11*Math.sin(dir),-3,3);s.z=clamp(s.z+dt*11*Math.cos(dir),-26,27);
        p.x=s.x;p.z=s.z;
      }
      this.fire(input);return;
    }
    if(this.dodgeCd<=0&&this.lift===0){
      if(input.dodge)this.dodge(dir??this.aimYaw+Math.PI);
      else if(guide){
        const turn=this.steer(p);
        if(turn!==undefined)this.dodge(turn);
      }
    }
    if(this.roll>0){
      p.yaw=this.rollYaw;p.moving=true;
      this.floor.slide(p,p.yaw,16*Math.min(dt,this.roll));
      this.roll-=dt;return;
    }
    if(dir!==undefined){
      p.moving=true;
      const speed=(this.sprint?8.2:input.ads?3.5:5.8)*(1-this.crouch*.43)*(1+clamp(this.build?.speed??0,0,.12));
      const slow=this.sunk(p)||this.zone==='canal'&&Math.abs(p.x)<6&&!this.progress.drain;
      this.floor.slide(p,dir,(slow?speed*.55:speed)*Math.min(n,1)*dt);
    }else if(guide){
      const goal=this.target;
      if(goal&&('hp' in goal?range(p,goal)>3.4||!this.floor.clear(p,goal):this.interactive!==goal))
        this.go(p,goal,5.8,dt);
    }
    if(this.skillCd<=0&&input.skill)this.pulse();
    if(input.melee&&!this.meleeCd)this.melee();
    else if(this.meleeCd<.4)this.fire(input);
  }
  private support(dt:number){
    const a=this.ally,p=this.hero;
    if(!a.hp||this.captive)return;
    this.aid-=dt;
    const turn=this.steer(a);
    if(turn!==undefined){
      a.moving=true;a.yaw=turn;this.floor.slide(a,turn,dt*7.8);this.routes.delete(a);
    }else if(range(a,p)>2.8||!this.floor.clear(a,p))this.go(a,p,6.9,dt);
    else if(range(a,p)<1.5)this.floor.slide(a,bearing(p,a),dt*3);
    if(this.aid<=0&&range(a,p)<6&&p.hp<p.max-21){
      this.aid=12;this.heal(p,(this.options.medic?10:18)*(1+(this.build?.aid??0)));this.fx('aid',a,p);
    }
    if(a.cooldown<=0){
      const f=this.nearest(a,8);
      // Allies engage with the Captain but can't end an encounter off-screen.
      if(f&&f.hp>10&&range(p,f)<11){
        a.attack=.24;a.yaw=bearing(a,f);a.cooldown=.92;
        this.fx('bolt',a,f,a.y+1.33,focusHeight(f));
        this.damage(f,this.options.medic?9:6);
      }
    }
  }
  private telegraph(kind:WakeZone['kind'],p:FloorPoint,r:number,time:number,damage:number,
    source?:WakeActor,yaw=0,len=0){
    const delay=time*this.pace;
    const z:WakeZone={kind,x:p.x,z:p.z,age:0,r,yaw,len,delay,ttl:delay+(kind==='charge'?.52:kind==='heal'?.63:.3),damage,source};
    this.zones.push(z);
    if(source){source.yaw=yaw;source.attack=.26}
    return z;
  }
  private within(z:WakeZone,p:FloorPoint){
    if(!z.len)return range(z,p)<=z.r+.2;
    const end=offset(z,z.yaw,z.len);
    return distToSegment(p.x,p.z,z.x,z.z,end.x,end.z)<=z.r+.2;
  }
  private sunk(p:FloorPoint){
    return this.zone==='well'&&this.fixtures.some(f=>f.kind==='sink'&&f.active&&Math.abs(f.x-p.x)<f.w/2);
  }
  private get needsPillar(){return !this.story&&(this.veteran||this.foes[0].armor>1)}
  private impact(dt:number){
    for(const z of this.zones){
      if(z.source&&!z.source.hp){z.ttl=0;continue}
      z.age+=dt;
      if(!z.damage||z.age<z.delay)continue;
      if(z.kind==='charge'){
        const f=z.source!,t=clamp((z.age-z.delay)/.46,0,1);
        const at=offset(z,z.yaw,t*z.len);
        f.x=at.x;f.z=at.z;f.moving=true;
        for(const a of [this.hero,this.ally])if(range(f,a)<z.r+.32)this.damage(a,z.damage);
        if(t>=1){
          z.damage=0;
          // The line ends at the actual point of collision.
          const stone=this.floor.cast(f,z.yaw,.12,f.r);
          if(stone.distance<.12){
            f.stun=2;
            if(stone.hit?.kind==='pillar'){
              stone.hit.solid=false;stone.hit.active=true;this.fx('break',stone.hit);
              this.routes.clear();
            }
            if(f.armor){
              if(this.needsPillar&&stone.hit?.kind!=='pillar'){
                f.stun=.8;
                this.say('The wall held. Only the columns will break his plates.',2.5);
              }else{
                f.armor--;this.fx('break',f);
                this.say(f.armor?'A plate broke free. Draw him into another column.':'His guard is broken. Open fire!',2.5);
              }
            }
          }else f.stun=.65;
        }
      }else if(z.age-dt<z.delay){
        if(z.kind==='crack'){
          const slab=this.fixtures.find(f=>f.kind==='sink'&&f.x===z.x)!;
          slab.active=true;this.fx('break',slab);
        }
        if(z.source?.kind==='watch'){
          const end=offset(z,z.yaw,z.len);
          this.fx('bolt',z,end,this.floorAt(z.x,z.z)+1.39,this.floorAt(end.x,end.z)+1.1);
          z.source.attack=.18;
        }
        for(const a of [this.hero,this.ally]){
          if(a===this.ally&&this.captive)continue;
          if(a===this.hero&&z.kind==='wave'&&z.source?.kind!=='watch'&&this.lift>.73)continue;
          if(this.within(z,a))this.damage(a,z.damage);
        }
      }
    }
    this.zones=this.zones.filter(z=>z.age<z.ttl);
    for(const a of [this.hero,this.ally])if(this.sunk(a))this.damage(a,8);
  }
  private toll(){
    this.wave++;
    const left=actor(this.wave===1?'hound':'warden',-11,-22,110,.68);
    if(this.wave===2)left.armor=1;
    this.party=[left,actor(this.wave===1?'watch':'caller',9,-16,112,.64),actor('hound',0,-10,68,.54)];
    if(this.veteran)this.party.push(actor('watch',9,-28,110,.62));
    this.foes.push(...this.party);
    this.say('The bell answers · Wave '+this.wave+' of 2');
  }
  private diver(){
    const f=this.foes[0];
    if(!f.hp){
      this.mark({boss:true});this.zones=[];
      for(const a of this.foes)a.hp=0;
      this.say('The bell falls silent. Recover the chest against the northeast wall.');return;
    }
    if(!f.armor&&this.phase<3&&f.hp<=f.max*(1-this.phase/3)){
      this.phase++;f.armor=1;this.clock=0;
      this.say('Pressure building! Vent from the opposite wall.');
      if(!this.story)this.foes.push(actor('hound',0,12,63,.54));
    }
    if(f.stun||this.clock<2.75*this.pace)return;
    this.clock=0;this.beat++;
    const yaw=bearing(f,this.hero);
    this.telegraph('wave',f,1.8,1.12,24,f,yaw,23);
    if(this.phase>1)this.telegraph('blast',this.hero,3.4,1.92,23,f,yaw);
    if(this.phase>2)this.telegraph('wave',f,1.3,1.12,18,f,yaw+(this.beat%2?-.54:.54),23);
  }
  private events(dt:number){
    if(this.zone==='vault'&&!this.progress.boss)this.diver();
    if(this.zone==='sanctum'&&this.chosen&&!this.portal('well')!.active&&!this.party.some(f=>f.hp>0)){
      this.portal('well')!.active=true;this.say('The way to the well is open.');
    }
    if(this.trialTime>0){
      this.trialTime=Math.max(0,this.trialTime-dt);
      if(!this.trialTime){
        this.prop('trial').active=false;
        for(const a of this.party)a.hp=0;
        this.say('The bell stopped. Ring it again to retry.');
      }else if(!this.party.some(f=>f.hp>0)){
        if(this.wave===1)this.toll();
        else{
          this.trialTime=0;this.mark({trial:true});
          this.say('Trial complete. Your company holds the tower.');
        }
      }
    }
    if(this.tide&&(this.gauntlet||this.trialTime>0)&&!this.captive){
      const wave=this.tide.tick(dt,{x:this.hero.x,z:this.hero.z,width:this.width,depth:this.depth});
      if(wave){
        this.say(this.tide.card.name+' · '+this.tide.card.hint,2.6);
        for(const e of wave)this.telegraph(e.kind,e,e.r,e.tell,e.power,undefined,e.yaw,e.len);
      }
    }
    this.hazard-=dt;
    if(this.hazard<=0){
      this.hazard=this.veteran?2.05:3.1;
      for(const f of this.fixtures)if(f.kind==='trap'&&range(f,this.hero)<5){
        this.telegraph('blast',f,3.2,1,26);
      }
    }
  }
  private patrol(dt:number){
    if(this.zone==='coast'){
      this.prop('gate').active=!!this.save.clues&&!this.guards.length;
      if(!this.alerted&&this.hero.z<-2){
        this.alerted=true;
        const {route,first}=this.options;
        const lane=this.hero.x<-9?'alongside':this.hero.x>9?'beacon':undefined;
        const covered=lane?lane===route:first==='baker'&&!!(this.save.clues&1);
        // Contacts can slip past the relief patrol on their own approach.
        if(!covered){
          this.foes.push(actor('hound',-4,-16,72,.54),actor('hound',4,-16,72,.54));
          this.say('The north watch heard us. Hounds on the road.',3);
        }else if(this.messageTime<=0)this.say('The relief patrol passed you by.',2);
      }
    }
    for(const f of this.foes){
      if(!f.hp||f.stun>0)continue;
      const p=this.hero,d=range(f,p);
      const pursuing=this.party.includes(f);
      if(f.kind==='caller'&&(d<24||pursuing)){
        if(this.callDelay<=0){
          // A caller rallies a wounded escort. Veterans also divert the
          // first patrol to pin the party away from the bell.
          const ward=this.foes.find(a=>a!==f&&a.hp>0&&a.hp<a.max&&range(f,a)<16);
          if(ward){
            this.heal(ward,this.veteran?26:14);this.fx('aid',f,ward);
          }else if(this.veteran&&this.reinforcements<2){
            this.foes.push(actor('hound',f.x,f.z,46,.54));this.reinforcements++;
          }
          this.callDelay=6;
        }
        if(!f.cooldown){
          this.telegraph('blast',p,3,1.12,17,f,bearing(f,p));f.cooldown=3.6*this.pace;
        }
        if(d<6)this.floor.slide(f,bearing(p,f),dt*1.8);
        continue;
      }
      if(f.kind==='warden'&&(d<20||pursuing)){
        if(d>2.8)this.go(f,p,f.armor?2.7:4,dt);
        else if(!f.cooldown){
          this.telegraph('blast',f,3.6,1,24,f,bearing(f,p));f.cooldown=2.8*this.pace;
        }
        continue;
      }
      if(f.kind!=='watch'&&f.kind!=='hound'||!pursuing&&d>(f.kind==='watch'?22:12))continue;
      if(f.kind==='hound'){
        if(d>1.8)this.go(f,p,4.4,dt);
        else if(f.cooldown<=0){
          f.cooldown=2.2*this.pace;
          this.telegraph('blast',p,2,.72,15,f,bearing(f,p));
        }
      }else if(f.cooldown<=0&&this.floor.clear(f,p)){
        f.cooldown=2.2*this.pace;
        const yaw=bearing(f,p),lane=this.floor.cast(f,yaw,d+4,0);
        this.telegraph('wave',f,.62,.86,16,f,yaw,lane.distance);
        if(this.veteran)this.telegraph('wave',f,.48,1.5,13,f,yaw,lane.distance);
      }
    }
    // A moving squall sweeps either open channel. The bridge is sheltered.
    if(this.zone==='coast'&&Math.abs(this.hero.z)<7&&Math.abs(this.hero.x)>10&&this.clock>2.5){
      this.clock=0;
      this.telegraph('wave',{x:Math.sign(this.hero.x)*15,z:-8},3.2,1.2,18,undefined,0,16);
    }
  }
  private ferryman(){
    const f=this.foes[0];
    if(f.stun>0||this.clock<2.55*this.pace)return;
    this.clock=0;this.beat++;
    const yaw=bearing(f,this.hero);
    if(!f.armor&&this.beat%2===0){
      this.telegraph('blast',f,5.35,.96,29,f,yaw);
      if(this.veteran)this.telegraph('blast',this.hero,2.5,1.65,20,f,yaw);
    }else{
      const reach=this.floor.cast(f,yaw,24,f.r).distance;
      this.telegraph('charge',f,1.7,f.armor?1.25:.9,32,f,yaw,Math.max(0,reach-.03));
    }
    if(!f.armor&&this.phase===1){
      this.phase=2;
      if(this.veteran)this.foes.push(actor('hound',0,-12,52,.54));
    }
  }
  private choir(){
    const live=this.foes.filter(f=>f.hp>0);
    this.phase=4-live.length;
    if(this.veteran&&!this.captive){
      for(let i=0;i<live.length;i++)live[i].invulnerable=i===this.beat%live.length?0:Infinity;
    }
    if(this.clock<(2.9-this.phase*.28)*this.pace)return;
    this.clock=0;this.beat++;
    for(const [i,f] of live.entries()){
      const yaw=bearing(f,this.hero);
      if(this.beat%3===0){
        // Cross the last circles of the chord before they close.
        this.telegraph('blast',offset(this.hero,i*Math.PI*2/live.length,live.length>1?2:0),3.05,1.22,25,f,yaw);
      }else{
        this.telegraph('wave',f,1.25,1.06+i*.15,22,f,yaw,26);
        if(this.phase===3||this.veteran&&this.phase===2)
          this.telegraph('wave',f,1.45,1.58,22,f,yaw+(this.beat%2?.42:-.42),26);
      }
    }
  }
  private undertow(dt:number){
    const f=this.foes[0];
    if(this.phase<3&&f.hp/f.max<1-this.phase/3){
      const side=this.fixtures[this.phase-1];
      this.phase++;this.clock=0;
      this.telegraph('crack',{x:side.x,z:-15},2.5,2.15,32,undefined,0,30);
      this.say(this.phase===2?'The western floor is giving way. Move east!':'The east side is flooding. Hold the centre!',3);
      if(this.veteran)this.foes.push(actor('hound',0,12,54,.54));
      return;
    }
    if(f.stun>0)return;
    f.yaw=bearing(f,this.hero);
    // The surge drags a grounded party toward the broken edge.
    if(!this.story&&this.phase>1&&this.lift<=0&&this.roll<=0){
      const direction=this.phase===3&&this.beat%2===1?1:-1;
      this.floor.slide(this.hero,direction*Math.PI/2,dt*(this.veteran?1.48:.92));
    }
    if(range(f,this.hero)>5.4&&this.clock<1.45){
      f.moving=true;
      this.floor.slide(f,f.yaw,dt*2.4);
      f.x=clamp(f.x,-6,6);
    }
    if(this.clock<(2.85-this.phase*.3)*this.pace)return;
    this.clock=0;this.beat++;
    const yaw=f.yaw;
    if(this.beat%3===0){
      this.telegraph('blast',f,6.15,1.02,35,f,yaw);
      if(this.phase>1)this.telegraph('blast',this.hero,2.35,1.6,25,f,yaw);
      f.stun=2.3*this.pace;
    }else{
      const n=this.phase>1?1:0;
      for(let i=-n;i<=n;i++)this.telegraph('wave',f,1.36,1.12+Math.abs(i)*.18,27,f,yaw+i*.62,24);
      if(this.phase===3||this.veteran)
        this.telegraph('wave',{x:-14,z:this.hero.z},1.68,1.85,24,undefined,Math.PI/2,28);
    }
  }

  /** Inputs are sampled once per frame. Stop at room boundaries so the
   * session can persist the new checkpoint and stage its scene first. */
  step(dt:number,input:WakeInput){
    if(this.finished||this.dead||!Number.isFinite(dt)||dt<=0)return;
    const revision=this.revision,n=Math.ceil(Math.min(dt,.25)*60);
    for(let i=0;i<n&&this.revision===revision&&!this.dead;i++)this.tick(Math.min(dt,.25)/n,input);
  }
  private tick(dt:number,input:WakeInput){
    this.time+=dt;this.clock+=dt;this.counter=Math.max(0,this.counter-dt);
    this.dodgeCd=Math.max(0,this.dodgeCd-dt);this.skillCd=Math.max(0,this.skillCd-dt);
    this.meleeCd=Math.max(0,this.meleeCd-dt);this.echo=Math.max(0,this.echo-dt);
    this.callDelay-=dt;this.gateDelay-=dt;this.wardDelay-=dt;
    if(this.wardDelay<=0)this.shield=Math.min(this.shieldMax,this.shield+dt*5.8);
    this.messageTime-=dt;
    if(this.messageTime<=0)this.message='';
    for(const a of [this.hero,this.ally,...this.foes]){
      a.moving=false;
      a.attack=Math.max(0,a.attack-dt);a.hit=Math.max(0,a.hit-dt);a.stun=Math.max(0,a.stun-dt);
      a.cooldown=Math.max(0,a.cooldown-dt);a.invulnerable=Math.max(0,a.invulnerable-dt);
    }
    this.effects=this.effects.filter(e=>(e.age+=dt)<e.ttl);
    const revision=this.revision;
    this.player(dt,input);
    if(this.revision!==revision)return;
    this.support(dt);
    if(this.zone!=='vault'&&this.boss?.hp===0){
      this.enter(this.room===1?2:this.room===2?3:4);return;
    }
    this.events(dt);
    this.patrol(dt);
    if(this.zone==='gatehouse')this.ferryman();
    if(this.zone==='chapel')this.choir();
    if(this.zone==='well')this.undertow(dt);
    this.syncElevation();
    this.impact(dt);
  }
}
