import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { frostWeather } from './FrostRoute';
import {callAt,callFor,chooseCall,effectSite,type District,type EventEffect,type EventStop,type LocalKind} from './FrostEvents';

/** Territory indices form part of the expedition save. Append new districts. */
export const frostFactions=[
  {id:'free',name:'Free Survivors',color:'#8aebc3',x:0,z:80,r:58},
  {id:'ashborn',name:'Ashborn',color:'#ffa56b',x:84,z:-170,r:84},
  {id:'hollow',name:'Hollow',color:'#c3a4f3',x:-95,z:-49,r:59},
  {id:'rail',name:'Railway Union',color:'#e9c66d',x:-12,z:-118,r:43},
  {id:'white',name:'White Lanterns',color:'#f0f5ee',x:-81,z:-182,r:66},
  {id:'archive',name:'The Archivists',color:'#7ad7ff',x:79,z:-37,r:65},
] as const;
export type FrostFaction=typeof frostFactions[number]['id'];
export type FrostStandings=Record<FrostFaction,number>;
export type FrostPolitics={standings:FrostStandings;owners:FrostFaction[]};
const isFaction=(v:unknown):v is FrostFaction=>frostFactions.some(f=>f.id===v);
export function validPolitics(input:unknown):input is FrostPolitics{
  const p=input as FrostPolitics|undefined;
  return !!p?.standings && Array.isArray(p.owners) && p.owners.length===frostFactions.length &&
    frostFactions.every(({id},i)=>Number.isInteger(p.standings[id]) &&
      Math.abs(p.standings[id])<=100 && isFaction(p.owners[i]));
}
export function frostPolitics(saved?:FrostPolitics):FrostPolitics{
  return validPolitics(saved)?{standings:{...saved.standings},owners:[...saved.owners]}:
    {standings:{free:0,ashborn:0,hollow:0,rail:0,white:0,archive:0},owners:frostFactions.map(f=>f.id)};
}

type Position={x:number;y:number;z:number};
export const frostNeighbours=[
  {name:'Wren',x:-5,y:8,z:112},{name:'Clem',x:5,y:8,z:112},
  {name:'Morgan',x:-4,y:8,z:120},{name:'Fern',x:4,y:8,z:120},
];
export type FrostEventKind='distress'|'blackout'|'fire'|'train'|'turf'|'aurora'|'blizzard'|'fog'|'rain'|LocalKind;
type EventSite=Position & {kind:FrostEventKind;name:string;detail:string;action:string;
  faction:FrostFaction;opponent:FrostFaction;duration:number};
export type FrostEvent=EventSite & {id:string;until:number;phase?:number;district?:District;
  site?:string;wait?:number;readyAt?:number;alternative?:EventStop&{id:string;name:string}};
export interface FrostCitySave {
  clock:number;serial:number;next:number;politics:FrostPolitics;
  active?:{kind:FrostEventKind;remaining:number;mile?:boolean;phase?:number;waitLeft?:number};
  broadcast?:number;recent?:LocalKind[];
  effects?:Array<Omit<EventEffect,'until'>&{remaining:number}>;
}
const mileRescue:EventSite={kind:'distress',name:'The last shopkeeper',x:-244,y:8,z:0,duration:124,
  faction:'archive',opponent:'ashborn',action:'Evacuate the injured shopkeeper',
  detail:'A shopkeeper is trapped west of Crown Exchange. Watch the roof and cross under cover.'};
export const frostEvents:readonly EventSite[]=[
  {kind:'distress',name:'A voice in the snow',x:-50,y:8,z:69,duration:95,
    faction:'free',opponent:'ashborn',action:'Stabilize the stranded courier',
    detail:'A wounded courier is calling from Finch Street. The Hollow can hear her too.'},
  {kind:'train',name:'The eighth carriage',x:-14.5,y:3,z:-110,duration:110,
    faction:'rail',opponent:'hollow',action:'Retrieve the phantom timetable',
    detail:'A train with no driver is passing under North Gate. Check the western track.'},
  {kind:'blackout',name:'Grid failure',x:-50,y:8,z:0,duration:85,
    faction:'archive',opponent:'ashborn',action:'Reset the street breaker',
    detail:'The beacon has gone dark. Restore the feed at the western junction.'},
  {kind:'aurora',name:'Northern lights',x:50,y:8,z:-50,duration:85,
    faction:'archive',opponent:'hollow',action:'Record the aurora spectrum',
    detail:'The lamps are humming. Take a reading at the survey mast before the sky clears.'},
  {kind:'turf',name:'The market changes hands',x:100,y:8,z:-150,duration:105,
    faction:'white',opponent:'ashborn',action:'Raise the White Lantern banner',
    detail:'Ashborn crews are gathering at the market. Help the Lanterns take the crossing.'},
  {kind:'fire',name:'Fire on the convoy road',x:100,y:8,z:79,duration:70,
    faction:'free',opponent:'ashborn',action:'Close the fuel valve',
    detail:'Smoke blocks East Convoy. Approach the valve beside the flames.'},
  {kind:'blizzard',name:'Blizzard',x:-100,y:8,z:50,duration:64,
    faction:'white',opponent:'hollow',action:'Light the storm guide',
    detail:'The airlift is grounded. Light the guide lamp to lead stragglers home.'},
  {kind:'rain',name:'Freezing rain',x:50,y:8,z:50,duration:64,
    faction:'rail',opponent:'ashborn',action:'Clear the ice from the signal',
    detail:'Ice has stalled the north truck. Clear the junction signal or take the tracks.'},
  {kind:'fog',name:'River fog',x:-50,y:8,z:-100,duration:65,
    faction:'rail',opponent:'hollow',action:'Sound the fog bell',
    detail:'The beacon is hidden. Sound the bell to guide the air crew in.'},
];
const weather=(k:FrostEventKind)=>k==='aurora'||k==='rain'||k==='blizzard'||k==='fog';
const d2=(a:{x:number;z:number},b:{x:number;z:number})=>(a.x-b.x)**2+(a.z-b.z)**2;
const remaining=(value:number|undefined,max:number)=>Number.isFinite(value)&&value!>=0&&value!<=max?value!:0;

/** Runs on expedition time. No browser timers, offline aging or random
 * consumption by presentation. A suspended call resumes with the same ID. */
export class FrostCity{
  readonly politics:FrostPolitics;
  active?:FrostEvent;
  residents=0;
  courier?:Soldier;
  revision=0;
  home?:Position & {r:number;name:string};
  private serial=0;
  private broadcast=0;
  private recent:LocalKind[]=[];
  readonly effects:EventEffect[]=[];
  private elapsed=0;
  private next=32;
  private power=false;
  private run:number;
  private dynamic:boolean;
  private aidAt=0;
  private dangerAt=0;
  constructor(private m:Match,opts:{city?:FrostPolitics;run?:number;dynamicWeather?:boolean},saved?:FrostCitySave){
    this.run=Math.floor(remaining(opts.run,1e10));
    this.dynamic=opts.dynamicWeather!==false;
    this.politics=frostPolitics(opts.city??saved?.politics);
    if(saved){
      this.elapsed=remaining(saved.clock,1e9);
      this.serial=Math.floor(remaining(saved.serial,1e9));
      // Older saves used serial as the original nine-call cursor.
      this.broadcast=Math.floor(remaining(saved.broadcast??this.serial,1e9));
      if(Array.isArray(saved.recent))this.recent=saved.recent.slice(-4).filter(k=>!!callFor(k));
      if(Array.isArray(saved.effects))for(const item of saved.effects.slice(-6)){
        const def=callFor(item?.kind);
        if(!def||this.effects.some(q=>q.kind===def.kind))continue;
        const until=remaining(item.remaining,item.lost?45.001:120.001);
        if(until)this.effects.push({kind:def.kind,until,lost:item.lost===true,alternate:item.alternate===true&&!!def.other});
      }
      this.next=remaining(saved.next,150)||20;
      const local=callFor(saved.active?.kind);
      if(local&&this.serial){
        const phase=saved.active?.phase??0;
        const until=remaining(saved.active?.remaining,local.duration+.001);
        if(until&&Number.isInteger(phase)&&phase>=0&&phase<local.stops.length){
          const a=this.active=callAt(local,phase,this.id,until);
          const left=saved.active?.waitLeft;
          if(a.wait&&typeof left==='number'&&Number.isFinite(left)&&left>=0&&left<=a.wait+.001)a.readyAt=left;
        }
      }
      const def=saved.active?.kind==='distress'&&saved.active.mile===true?mileRescue:
        frostEvents.find(e=>e.kind===saved.active?.kind);
      if(def && this.serial && (this.dynamic||!weather(def.kind))){
        // Adding then subtracting fractional expedition time can leave a
        // newly issued call a few ulps above the nominal duration.
        const until=Math.min(def.duration,remaining(saved.active?.remaining,def.duration+.001));
        if(until)this.active={...def,until,id:this.id};
      }
    }
  }
  get clock(){return this.elapsed+this.m.time;}
  camp?:Position & {r:number;name:string};
  helped(kind:LocalKind){
    return this.effects.some(e=>e.kind===kind&&!e.lost&&e.until>this.m.time);
  }
  /** Soup travels with the player. Steam is local to the two repaired
   * outlets and cannot warm a player downstairs in the tram tunnel. */
  get warm(){
    return this.helped('kitchen')||this.helped('pumps')&&callFor('pumps')!.stops.some(q=>
      Math.abs(this.m.player.pos.y-q.y)<2&&d2(q,this.m.player.pos)<11**2);
  }
  get hearing(){
    if(this.helped('vigil'))return .42;
    if(this.active?.kind==='blackout')return 1.6;
    if(this.active?.kind==='blizzard')return .5;
    return this.politics.standings.hollow<=-12?1.35:1;
  }
  get sight(){
    switch(this.active?.kind){
      case 'blackout':return .55;
      case 'fog':case 'blizzard':return .68;
      case 'aurora':return 1.18;
      default:return 1;
    }
  }
  /** Respect a trusted traveller at a distance. Close contact and recent
   * violence always override the truce. */
  sparedBy(s:Soldier){
    if(s.team===this.m.player.team||s.lastAttacker===this.m.player&&this.m.time-s.lastHurtT<18)return false;
    const faction=s.zombie?'hollow':'ashborn';
    return (this.politics.standings[faction]>=12||!s.zombie&&this.helped('dispatch')) &&
      s.dist2(this.m.player)>(s.zombie?10:6)**2;
  }
  /** Orders guide free patrols. A visible threat takes priority in AISystem. */
  assignment(s:Soldier){
    const a=this.active,ally=s.team===this.m.player.team;
    if(a){
      const d=d2(s.pos,a);
      if(a.kind==='turf' && !s.zombie && d<100**2)return a;
      if(a.kind==='distress' && (s.zombie||ally) && d<65**2)return a;
      if(a.kind==='train' && s.zombie && s.pos.y<6 && d<48**2)return a;
      if(a.kind==='fire' && d<12**2 && !s.zombie)return {x:a.x,z:a.z+18};
      if(a.district&&a.phase&&ally&&d<45**2&&!s.zombie)return a;
    }
    if(ally){
      const west=s.id%2?-1:1;
      if(this.politics.owners[1]==='white'&&s.squad===2)return {x:100,z:-150};
      if(this.politics.standings.free>=12&&d2(s.pos,this.m.player.pos)<38**2)return this.m.player.pos;
      const shift=this.clock%300;
      if(a?.kind==='blizzard'||a?.kind==='rain'||shift>249)
        return {x:west*(s.squad===1?8:15),z:111};
      if(shift>=155&&shift<196)return {x:west*50,z:s.squad===1?50:0};
    }else if(!s.zombie && this.politics.standings.ashborn<=-12 && s.dist2(this.m.player)<42**2)
      return this.m.player.pos;
  }
  private get id(){return 'ev-'+this.run+'-'+this.serial;}
  snapshot():FrostCitySave{
    const a=this.active;
    return {clock:this.clock,serial:this.serial,broadcast:this.broadcast,recent:[...this.recent],
      next:Math.max(0,this.next-this.m.time),
      politics:frostPolitics(this.politics),
      effects:this.effects.map(({kind,alternate,lost,until})=>({kind,alternate,lost,remaining:Math.max(0,until-this.m.time)})),
      active:a&&{kind:a.kind,remaining:Math.max(0,a.until-this.m.time),phase:a.phase,
        waitLeft:a.readyAt===undefined?undefined:Math.max(0,a.readyAt-this.m.time),
        mile:a.kind==='distress'&&a.x===mileRescue.x||undefined}};
  }
  adjust(faction:FrostFaction,delta:number){
    if(!isFaction(faction)||!Number.isFinite(delta))return;
    const s=this.politics.standings;
    const n=Math.min(100,Math.max(-100,s[faction]+Math.trunc(delta)));
    if(n!==s[faction]){s[faction]=n;this.revision++;}
  }
  setPower(on:boolean){
    this.power=on;
    if(on&&this.active?.kind==='blackout')this.end();
  }
  territory(p:{x:number;z:number}):FrostFaction|undefined{
    // The same contract that protects the market also covers the exchanges
    // west of the viaduct. The Mile does not add a slot to the saved chart.
    if(p.x< -184 && p.x> -275 && Math.abs(p.z)<=110)
      return this.politics.owners[1]==='white'?'archive':'ashborn';
    let best=Infinity,index=-1;
    for(let i=0;i<frostFactions.length;i++){
      const f=frostFactions[i],d=d2(f,p);
      if(d<=f.r**2&&d<best){index=i;best=d;}
    }
    return this.politics.owners[index];
  }
  closed(index:number){
    const k=this.active?.kind;
    if(index===0&&k==='fire')return 'Fire blocks East Convoy';
    if(index===1&&(k==='blizzard'||k==='fog'||k==='blackout'))return this.active!.name+' · Airlift grounded';
    if(index===3&&k==='rain')return 'Signal iced over · North truck halted';
  }
  climate(base:ReturnType<typeof frostWeather>){
    if(!this.dynamic||base.name==='Whiteout'||base.name==='Storm warning')return base;
    switch(this.active?.kind){
      case 'blizzard':return {name:'Blizzard',sky:'fog',cold:2.1} as const;
      case 'rain':return {name:'Freezing rain',sky:'rain',cold:.85} as const;
      case 'fog':return {name:'River fog',sky:'fog',cold:.36} as const;
      case 'aurora':return {name:'Aurora',sky:'clear',cold:-.25} as const;
      default:return base;
    }
  }
  private effect(kind:LocalKind,lost:boolean,alternate=false){
    const i=this.effects.findIndex(q=>q.kind===kind);
    if(i>=0)this.effects.splice(i,1);
    this.effects.push({kind,alternate,lost,until:this.m.time+(lost?45:120)});
  }
  interact(pressed:boolean):{prompt:string;resolved?:FrostEvent;advanced?:FrostEvent}|undefined{
    const a=this.active,m=this.m,p=m.player;
    if(!a||m.over||p.state!=='alive'||a.until<=m.time)return;
    const local=callFor(a.kind),phase=a.phase??0;
    const other=!!a.alternative&&d2(a.alternative,p.pos)<d2(a,p.pos);
    const target=local&&other?callAt(local,phase,a.id,a.until,true):a;
    if(Math.abs(p.pos.y-target.y)>1.4)return;
    const distance=d2(target,p.pos);
    if(distance>(a.wait?6:3.35)**2)return;
    if(a.wait&&(a.readyAt===undefined||m.time<a.readyAt)){
      const sec=a.readyAt===undefined?a.wait:Math.ceil(a.readyAt-m.time);
      return {prompt:'Stay within 6 m · '+sec+'s · '+a.site};
    }
    if(distance>3.35**2)return {prompt:'Ready · Move closer to '+a.site};
    if(!Number.isFinite(m.reachableSupply(p,target.x,target.y,target.z,3.35)))return;
    const prompt='[E] '+target.action;
    if(!pressed)return {prompt};
    if(local&&phase<local.stops.length-1){
      const next=this.active=callAt(local,phase+1,a.id,a.until);
      if(next.wait)next.readyAt=m.time+next.wait;
      this.revision++;
      return {prompt,advanced:next};
    }
    if(local){
      this.effect(local.kind,false,other);
      if(local.kind==='clinic')p.hp=Math.min(100,p.hp+35);
      if(local.kind==='salvage')m.resupply(p);
    }
    this.adjust(target.faction,6);
    this.adjust(target.opponent,-2);
    if(a.kind==='turf')this.politics.owners[1]=a.faction;
    if(a.kind==='distress'){p.hp=Math.min(100,p.hp+20);m.resupply(p);}
    this.end();
    return {prompt,resolved:target};
  }
  private end(){
    this.active=undefined;
    this.revision++;
    this.next=this.m.time+28+(this.run+this.serial*7)%13;
  }
  private begin(){
    // The first call still uses the original nine-way rotation. Interleave
    // nearby projects with broadcasts, never stacking calls or timers.
    if(this.serial%2){
      const q=chooseCall(this.m.player.pos,this.recent,this.run,this.serial);
      this.recent=[...this.recent.slice(-3),q.kind];
      this.serial++;
      this.active=callAt(q,0,this.id,this.m.time+q.duration);
      this.revision++;
      this.m.notice(q.district+' · '+q.name+' · '+this.active.detail);
      return;
    }
    for(let i=0;i<frostEvents.length;i++){
      const def=frostEvents[(Math.max(0,this.run-1)*5+this.broadcast++)%frostEvents.length];
      const round=Math.floor((this.broadcast-1)/frostEvents.length);
      const e=def.kind==='distress'&&(round+Math.max(0,this.run-1))%2?mileRescue:def;
      if(!this.dynamic&&weather(e.kind)||this.power&&e.kind==='blackout')continue;
      this.serial++;
      this.active={...e,until:this.m.time+e.duration,id:this.id};
      this.revision++;
      if(e.kind==='distress'&&this.courier){
        this.courier.name=e===mileRescue?'The Archivists · Shopkeeper':'Free Survivors · Stranded courier';
        this.courier.state='dead';
        this.m.spawn(this.courier,'hq');
      }
      this.m.notice(e.name+' · '+e.detail);
      return;
    }
  }
  tick(){
    const m=this.m,p=m.player,t=m.time,a=this.active;
    for(let i=this.effects.length-1;i>=0;i--)if(this.effects[i].until<=t){
      this.effects.splice(i,1);this.revision++;
    }
    if(a?.kind==='distress' && this.courier?.state==='dead'){
      this.end();
      m.notice(a.x===mileRescue.x?'Lost contact with the shopkeeper':'Couriers lost contact on Finch Street');
      return;
    }
    if(a&&a.until<=t){
      if(a.kind==='turf')this.politics.owners[1]=a.opponent;
      const local=callFor(a.kind);
      if(local&&a.phase){
        this.adjust(a.faction,-2);
        this.effect(local.kind,true);
      }
      this.end();
      m.notice(a.kind==='turf'?'Ashborn hold the market':a.name+
        (local&&a.phase?' · Job unfinished · −2 standing':' · Signal ended'));
    }else if(!a&&t>=this.next)this.begin();
    else if(a?.wait){
      const nearby=p.state==='alive'&&Math.abs(a.y-p.pos.y)<1.4&&d2(a,p.pos)<=6**2;
      if(!nearby)a.readyAt=undefined;
      else if(a.readyAt===undefined)a.readyAt=t+a.wait;
      else if(a.readyAt>0&&t>=a.readyAt){a.readyAt=0;m.notice('Ready · '+a.action,true);}
    }
    if(p.state!=='alive')return;
    if(a?.kind==='fire' && a.until>t && t>=this.dangerAt && Math.abs(a.y-p.pos.y)<2 &&
      d2({x:a.x+4,z:a.z},p.pos)<2.5**2){
      this.dangerAt=t+1;
      m.damage(p,6,null);
      m.notice('Burning fuel · Step away from the fire');
    }
    if(t>=this.aidAt){
      this.aidAt=t+8;
      for(const event of this.effects){
        if(event.lost||event.kind!=='clinic'&&event.kind!=='salvage')continue;
        const q=effectSite(event);
        if(Math.abs(q.y-p.pos.y)>1.6||d2(q,p.pos)>9**2)continue;
        if(event.kind==='clinic')p.hp=Math.min(100,p.hp+10);
        else m.resupply(p);
      }
      const owner=this.territory(p.pos);
      if(owner && this.politics.standings[owner]>=12){
        if(owner==='white'||owner==='free')p.hp=Math.min(100,p.hp+5);
        if(owner==='rail'||owner==='archive')m.resupply(p);
      }
    }
  }
}
