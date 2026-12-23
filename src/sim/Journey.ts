import { BRIDGE, riverX } from '../world/Layout';
import { MAT_WOOD, type Collider } from '../world/Colliders';
import type { MapDef } from '../world/MapDef';
import type { Match } from './Match';
import type { Scenario } from './Scenario';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';

/** The Pearl Sound is a mission-specific coastal layout. Do not mutate the
 * stock battlefield or its editor template. */
export function pearlSound(def:MapDef):MapDef {
  return {
    ...def,name:'Pearl Sound',pearlSound:true,
    terrain:{...def.terrain,coast:{z0:117,z1:155},siteMin:3,siteMax:6},
    objectives:def.objectives.map(o=>o.id==='B'?{...o,x:0,z:220,raise:0,site:'ruins',name:'Pearl Fort',r:26}:o),
    props:[...def.props.filter(p=>p.z<100),{k:'tower',x:13,z:209},{k:'sandbags',x:-13,z:212,x2:-13,z2:216}],
    groves:[...(def.groves??[]),{x:-30,z:220,r:15,clear:true}],
    roads:def.roads.filter(path=>!path.some(p=>p[1]>110))
  };
}
const routes:Record<string,string>={
  'crown-rail':'valley','crown-cloud':'frostwatch','crown-winter':'frost','crown-river':'valley',
  'crown-wild':'valley','pearl-harbour':'coast','pearl-flight':'coast'
};
export function hasJourney(sc:Scenario){
  return sc.playerTeam===0 && routes[sc.id]===sc.map && sc.layer==='standard' &&
    sc.mode===(sc.id==='crown-cloud'?'siege':'conquest') && sc.battlegroups[0]==='combined' &&
    (sc.map==='coast'? !!sc.vehicles?.includes('boat') : sc.vehicles===null) &&
    sc.goals.some(g=>g.kind==='journey'&&g.team===0) && !sc.goals.some(g=>g.kind==='recover');
}
export function maritime(sc?:Scenario|null) {
  return !!sc && hasJourney(sc) && sc.map==='coast';
}
export function journeyTransport(sc:Scenario){
  if(!hasJourney(sc))return;
  switch(sc.id){
    case 'crown-rail':return 'train';
    case 'crown-cloud':return 'airship';
    case 'crown-river':return 'amphibian';
  }
}

export const port={x:-162,z:220,y:2.5};
export const buoy={x:-51,z:215.53};
export const pier={x:-36,z:220};
export interface Timber { x:number;y:number;z:number;w:number;h:number;d:number;paint:number; }
const dark=0x43332c,oak=0x99613b,blue=0x194957,gold=0xf0ba55,canvas=0xffe3ab;

/** Geometry and walkable surfaces share one blueprint. The cabin has a pair
 * of open doorways and a clear path to the flight deck on both sides. */
export function flagship(){
  const boxes:Timber[]=[];
  const block=(x:number,y:number,z:number,w:number,h:number,d:number,paint:number)=>
    boxes.push({x:x+port.x,y:y+port.y,z:z+port.z,w,h,d,paint});
  block(0,-1.65,0,46,2.9,15,blue);
  block(0,-.1,0,46,.2,15,oak);
  block(0,1.6,5,8,3.2,.3,blue);
  block(0,1.6,1,8,3.2,.3,blue);
  for(const sign of [-1,1]){
    for(const z of [1.45,4.55])block(sign*3.85,1.6,z,.3,3.2,.7,dark);
    block(0,.42,sign*7.42,14,.84,.18,blue);
    block(0,.9,sign*7.42,14,.14,.22,gold);
    block(sign*22.9,.35,0,.18,.7,14.8,blue);
  }
  block(0,3.3,3,9,.24,5.4,gold);
  block(0,3.6,3,8,.42,5,blue);
  block(0,.42,3.92,3.7,.84,1.25,oak);
  block(0,4.7,3.35,4,2,2.5,blue);
  block(0,5.8,3.35,4.7,.23,3.1,canvas);
  block(.5,9,3.35,.23,6.4,.23,dark);
  return boxes;
}

export class Journey {
  private colliders:Collider[]=[];
  ride?:Vehicle;
  carrier:boolean;
  built=false;
  private stage=0;
  private enteredWater=false;
  private progress=0;
  get reached(){return this.progress>=1;}
  private moored=0;
  private first=true;
  private refit=0;
  private party = new Set<Soldier>();
  readonly fittings:Timber[]=[];
  constructor(private m:Match,public id:string){
    this.carrier=id.startsWith('pearl-');
    const vehicle=(kind:string)=>m.vehicles.find(v=>v.home.team===0&&(v.variant===kind||v.type===kind));
    if(this.carrier){
      for(const b of flagship())this.add(b);
      const ferry=vehicle('boat')!;
      ferry.freighter=true;
      ferry.spec={...ferry.spec,name:'Cormorant Supply Ferry',role:'Cargo ferry · walkable deck',gun:0,
        height:1.42,hx:2.5,hz:6.6,seats:8,cargo:360,maxSpeed:13,accel:5,turn:.88,cam:[17,6]};
      ferry.seats=new Array(ferry.spec.seats).fill(null);
      this.berth(ferry,-146,209.4);
      const craft=vehicle('airship')!;
      this.berth(craft,-176,220);
      this.ride=id==='pearl-flight'?craft:ferry;
      if(id==='pearl-flight')this.buildLanding();
    }else if(id==='crown-winter')this.ride=vehicle('truck');
    else if(id==='crown-rail')this.ride=vehicle('train');
    else if(id==='crown-cloud')this.ride=vehicle('airship');
    else if(id==='crown-river'){
      this.ride=vehicle('amphibian');
      if(this.ride){
        const z=BRIDGE.z+51;
        this.berth(this.ride,riverX(z)-6,z);
        this.ride.pos.y=-.54;
      }
    }
    if(this.ride)this.ride.reserved=true;
    for(const v of m.vehicles)if(v.variant==='airship'&&v.reserved&&v.home.team===0)v.promenade=true;
    m.ev.on('vehicleRespawn',(v:Vehicle)=>{
      if(v===this.ride){this.moored=0;this.enteredWater=false;}
    });
  }
  private berth(v:Vehicle,x:number,z:number){
    v.home={...v.home,x,z,yaw:-Math.PI/2};v.reserved=true;
    v.reset();v.pos.y=this.carrier&&v.spec.move==='air'?port.y:this.m.homeY(v);
  }
  private add(b:Timber){
    const {x,y,z,w,h,d}=b;
    this.colliders.push(this.m.col.addBox(x,z,w/2,d/2,0,y-h/2,y+h/2,MAT_WOOD));
    this.fittings.push(b);
  }
  /** The live renderer receives the completed mooring in every later snapshot.
   * Rebuild the same walkable pier once, including for a reconnecting crew. */
  syncLanding(){
    if(!this.carrier)return;
    this.buildLanding();
    if(this.id==='pearl-harbour')this.progress=1;
  }
  private buildLanding(){
    if(this.built)return;
    this.built=true;
    // The deck and the jetty meet on the starboard side. Keep a clear
    // walkway between the posts, including the part alongside the ferry.
    const z=pier.z;
    for(let i=0;i<=21;i++){
      const x=-57+i;
      const y=Math.max(1.3,this.m.terrain.heightAt(x,z)+.06);
      this.add({x,y:y-.16,z,w:1.01,h:.32,d:4,paint:i%2?oak:0xbc8051});
      if(i%4===0)for(const side of [-1,1]){
        if(side===-1&&x<-43)continue;
        this.add({x,y:y/2-.2,z:z+1.8*side,w:.35,h:y+1,d:.35,paint:dark});
      }
    }
    this.add({x:-38,y:3.65,z:z+2.35,w:6,h:.24,d:3,paint:blue});
    this.add({x:-38,y:1.86,z:z+2.35,w:1.4,h:3.4,d:1.25,paint:oak});
  }
  deploy(s:Soldier,key:string){
    if(s.team!==0)return;
    this.party.delete(s);
    if(!s.isPlayer){
      // The initial boarding party must be on the carrier with its leader.
      // Other squads still cover the mainland and keep their normal spawns.
      if(this.carrier&&key==='hq'&&s.spawnCount===1&&s.squad===0&&s.ai&&this.ride?.alive&&
          Math.hypot(this.ride.pos.x-port.x,this.ride.pos.z-port.z)<25){
        const slot=this.m.squad.indexOf(s);
        if(slot<=0)return;
        const air=this.id==='pearl-flight';
        const offset=slot%2?1:-1;
        const row=Math.floor((slot-1)/2);
        s.pos.set(air?-170+row:-146+offset*(2+row*1.3),port.y,air?220+offset*2:215);
        s.yaw=air?Math.PI/2:0;
        this.party.add(s);
      }
      return;
    }
    if(key==='pier'&&this.built){
      s.pos.set(pier.x,1.3,pier.z);s.yaw=-Math.PI/2;
      return;
    }
    if(key!=='hq')return;
    if(this.carrier){
      const air=this.id==='pearl-flight';
      s.pos.set(air?-171:-146,port.y,air?220:216);
      s.yaw=air?Math.PI/2:0;
      return;
    }
    const v=this.ride;
    if(this.progress<1&&v?.alive&&!v.occupied&&!v.walker&&
        (this.first||Math.hypot(v.pos.x-v.home.x,v.pos.z-v.home.z)<4)){
      if(this.m.enterVehicle(s,v)){this.first=false;s.pos.copy(v.pos);s.yaw=v.yaw;}
    }
  }
  /** Hold formation while the player is choosing a kit. Let ordinary AI
   * take over as soon as a different order or transport is chosen. */
  waitingToBoard(s:Soldier){
    if(!this.party.has(s))return false;
    const p=this.m.player,v=this.ride;
    if(p.vehicle===v&&v?.alive&&s.dist2(v)<15*15&&this.m.enterVehicle(s,v)){
      this.party.delete(s);
      s.pos.copy(v.pos);
      return true;
    }
    if(!p.vehicle&&s.squad===p.squad&&s.ai?.order==='follow'&&v?.alive&&
        (!p.spawnCount||(p.state==='alive'&&p.dist2(s)<20*20)))return true;
    this.party.delete(s);
    return false;
  }
  marker(){
    if(this.progress>=1)return;
    const v=this.ride;
    if(v&&!v.driver)return {x:v.pos.x,z:v.pos.z,y:v.pos.y+4,label:v.alive?'Board · '+v.spec.name:'Await replacement'};
    if(v&&this.id==='crown-winter'&&v.cargo<=0)return {x:v.home.x,z:v.home.z,y:this.m.homeY(v)+4,label:'Refill at headquarters'};
    if(this.id==='pearl-harbour')return {...buoy,y:3,label:'Breakwater · brake 5 s'};
    if(this.id==='crown-river'){
      const z=BRIDGE.z+51;
      return {x:riverX(z)+20,z,y:4,label:'Far bank'};
    }
    if(this.id==='crown-rail'&&v)return {x:v.home.x-v.railLength*Math.sin(v.home.yaw),z:v.home.z-v.railLength*Math.cos(v.home.yaw),y:v.pos.y+3,label:'Railhead'};
    const key=this.id==='crown-wild'?['A','C','D'][this.stage]:this.id==='pearl-flight'?'B':'A';
    const o=this.m.objectives.find(q=>q.def.id===key)?.def;
    if(o)return {x:o.x,z:o.z,y:this.m.terrain.heightAt(o.x,o.z)+(v?.variant==='airship'?16:5),
      label:v?.variant==='airship'?'Signal · 12 m up':this.id==='crown-winter'?'Stop for 5 s':'Reclaim '+key};
  }
  tick(dt:number){
    if(this.progress>=1)return 1;
    if(this.id==='crown-wild'){
      const id=['A','C','D'][this.stage];
      if(this.m.objectives.some(o=>o.def.id===id&&o.owner===0))this.stage++;
      return this.progress=this.stage/3;
    }
    const v=this.ride;
    if(!v?.alive)return this.progress=0;
    if(v.walker)return this.progress;
    if(v.driver?.team!==0){
      this.moored=0;
      // Recover an abandoned mission transport, including one left offshore.
      if(!v.occupied&&this.m.player.pos.distanceTo(v.pos)>60){
        this.refit+=dt;
        if(this.refit>25){
          this.refit=0;v.reset();v.team=0;v.pos.y=this.m.homeY(v);
          this.m.ev.emit('vehicleRespawn',v);
          this.enteredWater=false;
          this.m.notice('Mission transport back at its berth');
        }
      }else this.refit=0;
      return this.progress=0;
    }
    this.refit=0;
    const x=v.pos.x,z=v.pos.z;
    if(this.id==='crown-rail')return this.progress=v.delivered?1:Math.min(.99,v.railDistance/Math.max(v.railLength,1));
    if(this.id==='crown-river'){
      if(v.afloat&&x-riverX(z)<=1)this.enteredWater=true;
      return this.progress=!this.enteredWater?0:!v.afloat&&x-riverX(z)>9?1:.5;
    }
    const fort=this.m.objectives.find(o=>o.def.id===(this.carrier?'B':'A'))!.def;
    const target=this.id==='pearl-harbour'?buoy:fort;
    const range=Math.hypot(x-target.x,z-target.z);
    if(v.variant==='airship')return this.progress=range<=35&&v.alt>=12?1:0;
    const close=range<=(this.carrier?13:32);
    this.moored=close&&v.cargo>0&&Math.abs(v.speed)<1.5?this.moored+dt:0;
    if(this.carrier&&this.moored>0){
      // The dock crew hauls the ferry into place as the unloading timer runs.
      const k=Math.min(1,dt/Math.max(dt,5-this.moored));
      v.pos.x+=(buoy.x-x)*k;v.pos.z+=(buoy.z-z)*k;
      const turn=-Math.PI/2-v.yaw;
      v.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*k;
    }
    if(this.moored>=5){
      const n=Math.min(180,v.cargo);v.cargo-=n;
      v.driver.logistics+=n;
      if(this.carrier){v.speed=0;this.buildLanding();}
      this.m.notice(this.carrier?'Landing built · E to walk · follow the lanterns on your right':'Ranger Camp supplied');
      return this.progress=1;
    }
    return this.progress=this.moored/5;
  }
  dispose(){for(const c of this.colliders)this.m.col.remove(c);this.colliders.length=0;}
}
