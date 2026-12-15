import type {Game} from './Game';
import type {Match} from './sim/Match';
import type {FrostfallSession} from './FrostfallSession';
import type {FrostfallView} from './render/FrostfallView';
import type {FrostPoint} from './sim/FrostRoute';
import {frostNeighbours,type FrostEvent} from './sim/FrostCity';
import {frostContacts} from './sim/FrostCrowd';
import {callFor,effectSite} from './sim/FrostEvents';
import {FrostEventView} from './render/FrostEventView';
import {moveFrostParty,rideRail} from './sim/FrostRail';
import {frostPower,frostRailStops,frostResearch,frostVaultLift,frostGarage,frostGarageLift} from './world/Frostfall';
import {frostFixtures,frostMerchants,frostVenues,FrostfallVenueSession} from './world/FrostfallVenues';
import {atLot,atYard,cases,closeTo,favors,homePoint,life,names,pace,residents,type CityAction} from './core/FrostLife';
import {PointLight} from 'three/webgpu';

const drawers=frostFixtures.filter(f=>f.kind==='drawer');
const trails: FrostPoint[]=drawers.map(d=>({...d,id:'file-'+d.lot,name:frostVenues[d.lot].name+' · '+d.name}));
const neighbourTalk=[
  'I thought no one heard the radio. Come by the stove after dark. I saved you a seat.',
  'Kit says the south breaker is still good. Two supplies should get the train running again.',
  'There’s a freight lift in Aurora. Go below the loading floor and turn west.',
  'I used to live over the bakery. The apartment above Orchard House still has a view.',
];
export type BookPage='pack'|'radio'|'yard'|'home'|'cases'|'crews'|'people';
/** Ties contextual prompts to the normal play/pause lifecycle. The city
 * and its timed calls continue to use the match clock, never wall time. */
export class FrostExploration{
  readonly events:FrostEvent[]=[];
  private venue?:FrostfallVenueSession;
  private eventView?:FrostEventView;
  private light?:PointLight;
  private version='';
  private melody=0;
  private previousBuilding='';
  private nextHint=0;
  request?:BookPage;
  constructor(private f:FrostfallSession,private g:Game,private m:Match,private view:FrostfallView){
    if(g.world){
      this.eventView=new FrostEventView(view.root);
      const venue=this.venue=new FrostfallVenueSession(m,g.world);
      venue.onSound=kind=>{
        if(kind==='piano')g.audio.piano([0,2,4,7,6,4,1,0][this.melody++%8]);
        else if(kind==='radio')g.audio.radio(1.4);
        else if(kind==='bell')g.audio.storyNote('ninth');
        else g.audio.play(kind==='lift'?'thud':'clack','sfx',.48,.87);
      };
      venue.onProjector=()=>g.ui.toast('The Matinee','Winter parade, Year One · The last bus is headed to The Hartswell.','f',5);
      this.light=new PointLight(0xffcc91,0,10,1.55);
      this.light.name='Frostfall · carried lamp';
      view.root.add(this.light);
    }
    this.sync();
  }
  get director(){return this.m.frostfall!.city;}
  get progress(){return {events:this.events,politics:this.director.politics};}
  get town(){return life(this.f.ledger.state);}
  get field(){return this.f.ledger.run?.field;}
  get vendor(){return frostMerchants.find(q=>closeTo(this.m.player.pos,q,2.7));}
  get tracks():FrostPoint[]{
    const a=this.director.active,home=homePoint(this.town.home),camp=homePoint(this.field?.camp);
    const aid=this.director.effects.filter(q=>!q.lost&&['salvage','pumps','clinic'].includes(q.kind))
      .map(q=>({...effectSite(q),id:'aid-'+q.kind,name:effectSite(q).site}));
    return [...frostMerchants,...frostContacts,...trails,...aid,...(a?[a]:[]),...(a?.alternative?[a.alternative]:[]),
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
        g.ui.toast(news,f.error||'+20 credits · +'+(a.kind==='distress'&&c.yard.includes('hall')?4:2)+' supplies','f',4);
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
        if(pressed)g.ui.toast(residents[n],neighbourTalk[n%neighbourTalk.length],'f',5);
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
  update(dt:number){
    this.sync();
    this.venue?.update(dt);
    const city=this.director,w=this.f.waypoint;
    if(city.warm)this.f.exposure=Math.max(0,this.f.exposure-5*dt);
    if(w.startsWith('ev-')&&w!==city.active?.id&&w!==city.active?.alternative?.id||
      w.startsWith('aid-')&&!city.effects.some(q=>!q.lost&&w==='aid-'+q.kind))this.f.waypoint='';
    const b=atLot(this.m.player.pos),id=b?.id??'';
    if(b&&id!==this.previousBuilding&&this.m.time>=this.nextHint&&this.g.world){
      this.nextHint=this.m.time+7;
      this.g.ui.note(b.name+' · '+frostVenues[id].role+(b.kind==='home'?' · Map → Home':' · Search drawers downstairs'));
    }
    this.previousBuilding=id;
  }
  draw(){
    const c=this.town,m=this.m;
    this.eventView?.draw(this.director,!this.g.settings.data.reducedMotion);
    this.view.rail?.draw(c.rail,m.time,!this.g.settings.data.reducedMotion);
    if(this.light){
      this.light.position.copy(m.player.pos);this.light.position.y+=1.55;
      this.light.intensity=this.field?.lamp?8:0;
      this.light.distance=c.owned.includes('lamp')?20:10;
    }
  }
  dispose(){
    this.eventView?.dispose();
    this.light?.removeFromParent();
    this.light?.dispose();
    this.venue?.dispose();
  }
}
