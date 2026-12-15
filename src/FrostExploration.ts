import type {Game} from './Game';
import type {Match} from './sim/Match';
import type {FrostfallSession} from './FrostfallSession';
import type {FrostfallView} from './render/FrostfallView';
import type {FrostPoint} from './sim/FrostRoute';
import {frostNeighbours,type FrostEvent} from './sim/FrostCity';
import {frostContacts} from './sim/FrostCrowd';
import {questDialogue,questPoints} from './sim/FrostQuests';
import {survivorFright} from './sim/FrostSurvivors';
import {frostFlight,type FrostFlight} from './sim/FrostFlight';
import {FrostBreach} from './sim/FrostBreach';
import {FrostRoomView} from './render/FrostRoomView';
import {callFor,effectSite} from './sim/FrostEvents';
import {FrostEventView} from './render/FrostEventView';
import {moveFrostParty,passengerDelay,rideRail} from './sim/FrostRail';
import {frostPower,frostRailStops,frostResearch,frostVaultLift,frostGarage,frostGarageLift} from './world/Frostfall';
import {frostFixtures,frostMerchants,frostVenues,FrostfallVenueSession} from './world/FrostfallVenues';
import {atLot,atYard,cases,closeTo,favors,homePoint,life,names,pace,residents,type CityAction} from './core/FrostLife';
import {PointLight} from 'three/webgpu';

const drawers=frostFixtures.filter(f=>f.kind==='drawer');
const trails: FrostPoint[]=drawers.map(d=>({...d,id:'file-'+d.lot,name:frostVenues[d.lot].name+' · '+d.name}));
const neighbourTalk=[
  'I thought no one heard the radio. I keep waking up to the sound of it. Even when it’s off.',
  'Kit needs two supplies for the south breaker. If you hear the train before then, get off the tracks.',
  'I heard people below Aurora. Go down in the freight lift and turn west. Please don’t say who sent you.',
  'We used to watch the ships from Orchard House. I can’t bear to go up there anymore.',
];
export type BookPage='pack'|'radio'|'yard'|'home'|'cases'|'crews'|'people'|'stories';
/** Ties contextual prompts to the normal play/pause lifecycle. The city
 * and its timed calls continue to use the match clock, never wall time. */
export class FrostExploration{
  readonly events:FrostEvent[]=[];
  private venue?:FrostfallVenueSession;
  private eventView?:FrostEventView;
  readonly breach=new FrostBreach();
  readonly flight:FrostFlight;
  readonly rooms?:FrostRoomView;
  private loudUntil=0;
  private light?:PointLight;
  private version='';
  private melody=0;
  private previousBuilding='';
  private nextHint=0;
  request?:BookPage;
  constructor(private f:FrostfallSession,private g:Game,private m:Match,private view:FrostfallView){
    this.flight=frostFlight(m);
    if(g.world){
      this.eventView=new FrostEventView(view.root);
      this.rooms=new FrostRoomView(view.root,this.breach);
      const venue=this.venue=new FrostfallVenueSession(m,g.world);
      venue.onSound=kind=>{
        if(kind==='piano'||kind==='bell'||kind==='projector'||kind==='radio')this.loudUntil=m.time+2;
        if(kind==='piano')g.audio.piano([0,2,4,7,6,4,1,0][this.melody++%8]);
        else if(kind==='radio')g.audio.radio(1.4);
        else if(kind==='bell')g.audio.storyNote('ninth');
        else g.audio.play(kind==='lift'?'thud':'clack','sfx',.48,.87);
      };
      venue.onStory=id=>f.speak(frostVenues[id].name+' · '+frostVenues[id].role,frostVenues[id].story);
      this.light=new PointLight(0xffcc91,0,10,1.55);
      this.light.name='Frostfall · carried lamp';
      view.root.add(this.light);
    }
    this.sync();
  }
  get director(){return this.m.frostfall!.city;}
  get progress(){return {events:this.events,politics:this.director.politics,hour:this.g.gr.hour,survived:this.m.frostfall!.night.survived};}
  get quests(){
    const points=questPoints(this.f.ledger.state);
    return this.flight.count?points.map(q=>q.person?this.flight.at(q,q.person):q):points;
  }
  get nearbyQuest(){
    const p=this.m.player.pos;
    return this.quests.find(q=>Math.abs(q.y-p.y)<=.9&&Math.hypot(q.x-p.x,q.z-p.z)<=2.35);
  }
  get town(){return life(this.f.ledger.state);}
  get field(){return this.f.ledger.run?.field;}
  get vendor(){return frostMerchants.find(q=>closeTo(this.m.player.pos,q,2.7));}
  get tracks():FrostPoint[]{
    const a=this.director.active,home=homePoint(this.town.home),camp=homePoint(this.field?.camp);
    const aid=this.director.effects.filter(q=>!q.lost&&['salvage','pumps','clinic'].includes(q.kind))
      .map(q=>({...effectSite(q),id:'aid-'+q.kind,name:effectSite(q).site}));
    const contacts=this.flight.count?frostContacts.map(c=>this.flight.at(c)):frostContacts;
    return [...frostMerchants,...contacts,...trails,...aid,...this.quests,...(a?[a]:[]),...(a?.alternative?[a.alternative]:[]),
      ...(home?[home]:[]),...(camp?[{...camp,id:'camp',name:'Safe room'}]:[]),
      ...(this.town.cases>=cases.length-1?[frostResearch]:[])];
  }
  private sync(){
    const {ledger}=this.f,city=this.director;
    const key=ledger.state.revision+'-'+city.revision;
    if(this.version===key)return;
    const c=this.town,field=this.field;
    city.home=c.home?.decor.includes('stove')?homePoint(c.home):undefined;
    const camp=homePoint(field?.camp);
    city.camp=camp&&{...camp,name:'Safe room'};
    city.residents=c.residents;
    city.setPower(c.yard.includes('power'));
    if(ledger.run)this.g.pc!.frostPace=pace(ledger.run,c);
    this.venue?.upgrade(c.yard,c.home,id=>city.active?.kind!=='blackout'||c.grid.includes(id),c.found);
    this.version=key;
  }
  act(action:CityAction){
    const {f,m}=this,p=m.player,city=this.director;
    if(m.over||p.state!=='alive'||!f.ledger.run)return {ok:false,message:'Return to the city first.'};
    const done=this.field?.delivered;
    const res=f.ledger.cityAction(action,{pos:p.pos,time:f.stats.time,vendor:this.vendor?.id});
    if(!res.ok)return res;
    if(action.kind==='rest'){
      f.exposure=0;p.stamina=1;p.hp=Math.min(100,p.hp+40);
    }
    if(action.kind==='favor')f.waypoint='file-'+favors.find(j=>j.id===action.id)!.site;
    if(action.kind==='rail')city.adjust('rail',6);
    if(action.kind==='project')city.adjust('free',3);
    if(action.kind==='transmitter'||action.kind==='manifest'){city.adjust('archive',12);f.waypoint='';}
    if(action.kind==='drawer'){
      if(f.waypoint==='file-'+action.id)f.waypoint='';
      const job=favors.find(j=>j.id===this.field?.favor);
      if(!done&&this.field?.delivered&&job){
        city.adjust(job.id,8);
        city.adjust(job.id==='ashborn'||job.id==='hollow'?'free':'ashborn',-3);
      }
    }
    this.sync();f.save();
    this.g.audio.pack();
    return res;
  }
  private open(page:BookPage){
    queueMicrotask(()=>{
      if(this.g.state!=='playing'||this.g.frost!==this.f||this.m.over)return;
      this.request=page;
      this.g.pause();
      this.g.ui.openModal('frostChart');
    });
  }
  private trip(ok:boolean,name:string){
    if(ok){
      this.g.audio.frontierCall('signal');
      this.g.ui.toast(name,'Arrived · Nearby companions travelled with you','f',2);
      this.f.save();
    }else this.g.ui.note('Landing occupied · Wait for a clear space');
  }
  use(pressed:boolean,near:(p:{x:number;y:number;z:number})=>boolean):string{
    const {m,f,g}=this,p=m.player.pos,c=this.town;
    const event=this.director.interact(pressed);
    if(event){
      if(event.advanced){
        const next=event.advanced;
        // Keep following the same signal across legs and checkpoint the
        // handoff before a suspension, including a timed hold in progress.
        f.waypoint=next.id;
        f.save();
        g.audio.pack();
        g.ui.toast(next.name,next.detail+(next.alternative?' · Choose a route in Radio.':''),'f',5);
      }
      const a=event.resolved;
      if(a){
        if(f.waypoint===a.id||f.waypoint===a.id+'-alt')f.waypoint='';
        this.events.push(a);
        if(a.kind==='kitchen'||a.kind==='pumps')f.exposure=0;
        f.save();
        this.sync();
        g.audio.frontierCall('signal');
        const news=a.kind==='distress'&&c.residents<residents.length?residents[c.residents]+' moved to Lantern Yard':
          callFor(a.kind)?.outcome??a.name+' · Answered';
        const supplies=(a.kind==='distress'&&c.yard.includes('hall')?4:2)+(f.ledger.state.stories?.includes('line-trap')?1:0);
        g.ui.toast(news,f.error||'+20 credits · +'+supplies+' supplies','f',4);
      }
      return event.prompt;
    }
    if(near(frostPower)&&!c.rail){
      if(pressed){
        const res=this.act({kind:'rail'});
        if(res.ok)f.waypoint='rail0';
        g.ui.note(res.message);
      }
      return '[E] Restore train service · 2 supplies';
    }
    const station=frostRailStops.findIndex(near);
    if(station>=0){
      if(!c.rail){
        if(pressed){f.waypoint=frostPower.id;g.ui.note('Station breaker marked');}
        return '[E] No service · Locate station breaker';
      }
      const dest=frostRailStops[1-station];
      const delay=passengerDelay(m);
      if(delay)return delay;
      if(pressed){
        const ok=rideRail(m,station);
        if(ok){
          this.view.rail?.depart(station,m.time);
          if(f.waypoint===frostRailStops[station].id)f.waypoint='';
        }
        this.trip(ok,dest.name);
      }
      return '[E] Ride to '+dest.name;
    }
    const stops=p.x< -184?frostGarageLift:frostVaultLift;
    const lift=stops.findIndex(q=>closeTo(p,q,2.1)&&near(q));
    if(lift>=0){
      const dest=stops[1-lift];
      const delay=passengerDelay(m);
      if(delay)return delay;
      if(pressed)this.trip(moveFrostParty(m,dest),dest.name);
      return '[E] Freight lift · '+dest.name;
    }
    if(near(frostGarage)){
      if(c.manifest)return 'Night convoy · Manifest recovered';
      if(pressed)g.ui.note(this.act({kind:'manifest'}).message);
      return '[E] Check the convoy manifest';
    }
    if(near(frostResearch)){
      if(c.cases===cases.length)return 'Class frequency · Broadcast restored';
      if(pressed)g.ui.note(this.act({kind:'transmitter'}).message);
      return '[E] Read the buried transmitter';
    }
    if(atYard(p)){
      const v=this.vendor;
      if(v){
        if(pressed)this.open(v.id==='board'?'crews':'yard');
        return '[E] '+names[v.id];
      }
      const n=frostNeighbours.findIndex((q,i)=>i<c.residents&&closeTo(p,q,2.25));
      if(n>=0){
        if(pressed)f.speak(residents[n],neighbourTalk[n%neighbourTalk.length]);
        return '[E] Talk to '+residents[n];
      }
    }
    const b=atLot(p);
    if(!b)return '';
    const d=drawers.find(q=>q.lot===b.id)!;
    if(closeTo(p,d,2.15)&&near(d)){
      const course=cases[c.cases]?.id===b.id;
      const job=favors.some(j=>!this.field?.delivered&&j.id===this.field?.favor&&j.site===b.id);
      if(!job&&!course&&this.field?.drawers.includes(b.id))return 'Empty drawer · '+b.name;
      if(pressed){
        const result=this.act({kind:'drawer',id:b.id});
        g.ui.toast(course?cases[c.cases].name:b.name,result.message,'f',5);
        if(course&&result.ok)f.waypoint=this.town.cases===cases.length-1?frostResearch.id:'file-'+cases[this.town.cases].id;
      }
      return '[E] '+(course?'Investigate · '+cases[c.cases].name:job?'Complete neighborhood job':'Search '+d.name.toLowerCase());
    }
    const fixture=this.venue?.use(pressed);
    if(fixture)return fixture;
    if(b.kind==='home'&&Math.hypot(p.x-b.x,p.z-b.z-5.3)<1.9){
      if(pressed)this.open('home');
      return '[E] Apartment · Rest and furnish';
    }
    return '';
  }
  /** Compare actual distance to the nearest case or fixture so a broad
   * loot radius never masks someone standing beside it, or vice versa. */
  indoorPrompt(pressed:boolean,caseDistance:number){
    const {f,m,g}=this,s=m.player,p=s.pos;
    if(s.vehicle||s.climbing||s.airborne||!atLot(p))return '';
    const q=this.nearbyQuest,resident=this.flight.survivor(p);
    if(!q&&!resident)return '';
    const near=(t:FrostPoint)=>Math.hypot(p.x-t.x,p.z-t.z);
    const d=q?near(q):near(resident!);
    if(caseDistance<d||frostFixtures.some(t=>Math.abs(p.y-t.y)<1.2&&near(t)<Math.min(1.9,d)))return '';
    if(q){
      if(m.reachableSupply(s,q.x,q.y,q.z,2.35)===Infinity)return '';
      if(pressed){
        // Field proximity and visibility were checked above against the
        // moving resident. The journal stores their permanent address.
        const source=questPoints(f.ledger.state).find(t=>t.id===q.id)!;
        const result=f.ledger.quest(q.id,q.person?source:p);
        if(result.ok){
          f.waypoint=questPoints(f.ledger.state).find(t=>t.quest===q.quest)?.id??'';
          if(q.risk){m.frostfall!.alert(q.x,q.z);this.loudUntil=m.time+2;}
          if(q.person)g.audio.murmurs(q.x,q.y+1,q.z);else g.audio.pack();
          this.sync();
          f.save();
        }
        f.speak(q.name,result.message);
      }
      return q.prompt;
    }
    if(!resident||m.reachableSupply(s,resident.x,resident.y,resident.z,2.35)===Infinity)return '';
    if(pressed){
      const danger=this.flight.state(resident.id)||survivorFright(m,resident,this.breach.active)>.6;
      g.audio.murmurs(resident.x,resident.y+1,resident.z);
      const line=questDialogue(f.ledger.state,resident.id)??resident.detail;
      f.speak(resident.name+' · '+resident.role,'“'+(danger?resident.frightened:line)+'”');
    }
    return '[E] Speak quietly to '+resident.name+' · '+resident.role;
  }
  update(dt:number){
    this.sync();
    this.flight.update(this.breach.active);
    this.venue?.update(dt);
    const city=this.director,w=this.f.waypoint;
    if(city.warm)this.f.exposure=Math.max(0,this.f.exposure-5*dt);
    if(w.startsWith('ev-')&&w!==city.active?.id&&w!==city.active?.alternative?.id||
      w.startsWith('aid-')&&!city.effects.some(q=>!q.lost&&w==='aid-'+q.kind))this.f.waypoint='';
    const b=atLot(this.m.player.pos),id=b?.id??'';
    const {g,m,breach}=this,s=m.player;
    if(this.rooms&&s.state==='alive'){
      const loud=m.time<this.loudUntil||m.time-s.lastShotT<1.1;
      const signal=breach.step(dt,b,s.pos,m.frostfall!.safe(s.pos),loud);
      const a=breach.active;
      if(signal&&a){
        if(signal==='warning'){
          g.audio.play('hinge','amb',.74,.63,a.x,a.y+3,a.z,8,34);
          g.ui.note('Ceiling cracking · Move 4 m away');
        }else{
          g.audio.play('thud','sfx',.9,.64,a.x,a.y+2,a.z,12,74);
          m.frostfall!.alert(a.x,a.z);
          if(signal==='hit'){
            s.hp=Math.max(Math.min(s.hp,5),s.hp-24);
            this.f.exposure=Math.min(100,this.f.exposure+30);
            s.stamina=0;
          }
          if(Math.hypot(s.pos.x-a.x,s.pos.z-a.z)<30)g.ui.note(signal==='hit'?'Hit by debris · Patrols heard the crash':'Out of the way · Patrols heard the crash');
        }
      }
    }
    if(b&&id!==this.previousBuilding&&this.m.time>=this.nextHint&&this.g.world){
      this.nextHint=this.m.time+7;
      this.g.ui.note(b.name+' · '+frostVenues[id].role+(b.kind==='home'?' · Map → Home':questPoints(this.f.ledger.state).some(t=>t.lot===id)?' · Map → Stories':' · Listen for falling plaster'));
    }
    this.previousBuilding=id;
  }
  draw(){
    const c=this.town,m=this.m;
    this.rooms?.draw(this.g.gr.camera,m.time,!this.g.settings.data.reducedMotion,this.f.ledger.state,this.venue?.lit,this.flight);
    this.eventView?.draw(this.director,!this.g.settings.data.reducedMotion);
    this.view.rail?.draw(c.rail,m.time,!this.g.settings.data.reducedMotion);
    if(this.light){
      const lamp=this.field?.lamp,b=atLot(m.player.pos);
      const room=b&&this.venue?.lit(b.id)&&!lamp;
      const danger=this.breach.warning&&this.breach.warning.lot===b?.id;
      this.light.color.setHex(lamp?0xffcc91:danger?0xff6938:b?.kind==='lab'||b?.kind==='relay'?0x98e3ff:0xffad69);
      if(b&&room){
        const y=8+Math.floor((m.player.pos.y-7.8)/4)*4;
        this.light.position.set(b.x+1.34,y+3.12,b.z);
      }else{
        this.light.position.copy(m.player.pos);this.light.position.y+=1.55;
      }
      this.light.intensity=lamp?8:room?6:0;
      this.light.distance=lamp&&c.owned.includes('lamp')?20:room?6.7:10;
    }
  }
  dispose(){
    this.rooms?.dispose();
    this.eventView?.dispose();
    this.light?.removeFromParent();
    this.light?.dispose();
    this.venue?.dispose();
  }
}
