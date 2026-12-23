import { MECH_FRAMES, type MechLoadout } from '../core/Mechs';
import type { Match } from '../sim/Match';
import type { Vehicle, VehicleSpec, VehicleType } from '../sim/Vehicle';
import type { Cost, Item, Profile } from './Types';

export const vehicles:Record<VehicleType,string>={
  rover:'Lynx transport',apc:'Warden',truck:'Mule truck',atv:'Dart ATV',
  medic:'Haven medical',tank:'Bastion',heli:'Kestrel helicopter',boat:'Heron patrol boat'
};
export const platforms:Record<string,string>={...vehicles,
  ...Object.fromEntries(Object.entries(MECH_FRAMES).map(([id,f])=>[id,f.name+' mech']))};

export const bays={drive:'Drive & transport',utility:'Field system',paint:'Livery'};
type Bay=keyof typeof bays;
interface Module {
  name:string; description:string; bay:Bay; cost:Cost;
  only?:'vehicle'|'mech'|'ground'; colors?:number[]; paint?:MechLoadout['paint'];
}
/** Permanent modules can be recovered with a mechanical drop or manufactured.
 * One selection per bay per vehicle, independent of its three rolled parts. */
export const systems:Record<string,Module>={
  springs:{name:'Ridge suspension',bay:'drive',only:'ground',cost:{credits:42,scrap:5},
    description:'20% quicker acceleration and braking, 8% faster steering on land.'},
  freight:{name:'Outrider panniers',bay:'drive',only:'vehicle',cost:{credits:40,scrap:4},
    description:'Carry 40 kg more in Wild Frontiers. Supply trucks can load 25% more construction cargo at HQ.'},
  transit:{name:'Rescue seats',bay:'drive',only:'vehicle',cost:{credits:54,tech:1,scrap:3},
    description:'Moving above 3 m/s heals living passengers for 2 HP per second.'},
  relay:{name:'Clockwork relay',bay:'drive',only:'mech',cost:{credits:80,tech:3},
    description:'Reduce your frame ability cooldown by 15%.'},
  stride:{name:'Stride servos',bay:'drive',only:'mech',cost:{credits:60,tech:2,scrap:4},
    description:'25% faster response to changes of direction while walking.'},
  repair:{name:'Patchworks',bay:'utility',cost:{credits:75,scrap:6,tech:2},
    description:'Stop for 3 seconds to restore 1.5% hull per second, then damaged systems.'},
  sensor:{name:'Lantern sensors',bay:'utility',cost:{credits:60,tech:2},
    description:'Report one visible enemy within 55 m to the team every 8 seconds.'},
  shield:{name:'Aurora shield',bay:'utility',cost:{credits:85,tech:3,alloy:1},
    description:'Block damage equal to 8% of hull. Recharges after 14 seconds without a hit.'},
  sun:{name:'Sunrise',bay:'paint',cost:{credits:30,hide:1},paint:'ochre',
    colors:[0xcd8134,0x904325,0xf5bd52],description:'Burnished copper and amber.'},
  woodland:{name:'Deepwood',bay:'paint',cost:{credits:30,scrap:2},paint:'pine',
    colors:[0x37593e,0x21372c,0x6c9553],description:'Spruce, fern and moss.'},
  ice:{name:'Alabaster',bay:'paint',cost:{credits:30,tech:1},paint:'ivory',
    colors:[0xd8c8a4,0x939faf,0xfcf0d7],description:'Pale ivory and cool silver.'},
};
export type Rig=Partial<Record<Bay,string>>;
export interface Garage { unlocked:string[]; rigs:Record<string,Rig> }

export function fitsModule(id:string,key:string){
  if(!Object.hasOwn(platforms,id)||!Object.hasOwn(systems,key))return false;
  const only=systems[key].only;
  const mech=Object.hasOwn(MECH_FRAMES,id);
  return !only|| (only==='mech'?mech:!mech&&(only!=='ground'||id!=='heli'&&id!=='boat'));
}
const record=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&!Array.isArray(o);
export function validGarage(value:unknown):value is Garage{
  if(!record(value)||!record(value.rigs))return false;
  const known=value.unlocked;
  if(!Array.isArray(known)||known.length>Object.keys(systems).length||new Set(known).size!==known.length||
    !known.every(k=>typeof k==='string'&&Object.hasOwn(systems,k)))return false;
  return Object.entries(value.rigs).every(([id,slots])=>record(slots)&&Object.hasOwn(platforms,id)&&
    Object.entries(slots).every(([bay,key])=>typeof key==='string'&&known.includes(key)&&
      fitsModule(id,key)&&systems[key].bay===bay));
}
function garage(p:Profile){return p.garage??={unlocked:[],rigs:{}};}
export function garageCost(p:Profile,id:string,key:string):Cost{
  if(typeof key!=='string'||typeof id!=='string'||!fitsModule(id,key))throw Error('Incompatible fleet module.');
  return p.garage?.unlocked.includes(key)?{}:systems[key].cost;
}
export function refit(p:Profile,id:string,key:string,spend:(cost:Cost)=>void){
  const cost=garageCost(p,id,key);
  spend(cost);
  const book=garage(p),part=systems[key],newPart=!book.unlocked.includes(key);
  if(newPart)book.unlocked.push(key);
  const rig:Rig=book.rigs[id]??={};
  const remove=rig[part.bay]===key;
  if(remove)delete rig[part.bay];
  else rig[part.bay]=key;
  if(!Object.keys(rig).length)delete book.rigs[id];
  return (remove?'Removed ':newPart?'Crafted and fitted ':'Fitted ')+part.name+' · '+platforms[id];
}
export function recoverModule(p:Profile,item:Item){
  if(item.kind!=='vehicle'&&item.kind!=='mech'||item.source.endsWith('Workshop'))return;
  const keys=Object.keys(systems).filter(k=>fitsModule(item.kind==='mech'?'scout':'rover',k)&&
    !p.garage?.unlocked.includes(k));
  if(!keys.length)return;
  const key=keys[item.seed%keys.length];
  garage(p).unlocked.push(key);
  p.history.unshift('Garage discovery · '+systems[key].name);
}

function platform(v:Vehicle){return v.mech?.frame??v.type;}
type Shields={charge:number; ready:number};

/** One per match. Hull buffers persist across seat swaps. Shared spec objects
 * are never edited and all driving bonuses end on leaving the controls. */
export class Fleet {
  private readonly rigs:Record<string,Rig>;
  private shields=new WeakMap<Vehicle,Shields>();
  private current?:Vehicle;
  private original?:VehicleSpec;
  private modified?:VehicleSpec;
  private stopped=0;
  private nextScan=0;
  private now=0;
  constructor(p:Profile,private competitive:boolean){
    this.rigs=structuredClone(p.garage?.rigs??{});
  }
  palette(v:Vehicle){
    const paint=this.rigs[platform(v)]?.paint;
    return paint?systems[paint].colors:undefined;
  }
  mechPaint(outfit:MechLoadout){
    const paint=this.rigs[outfit.frame]?.paint;
    return paint?{...outfit,paint:systems[paint].paint!}:outfit;
  }
  private active(v:Vehicle){
    return !this.competitive&&v.alive&&v.driver?.isPlayer&&!v.convoy?this.rigs[platform(v)]:undefined;
  }
  drive(v:Vehicle){return this.active(v)?.drive;}
  freight(v:Vehicle){return this.drive(v)==='freight'?40:0;}
  private shield(v:Vehicle){
    let state=this.shields.get(v);
    if(!state){
      state={charge:v.spec.hp*.08,ready:Infinity};
      this.shields.set(v,state);
    }
    return state;
  }
  absorb(v:Vehicle,amount:number){
    if(amount<=0||this.active(v)?.utility!=='shield')return amount;
    const state=this.shield(v),take=Math.min(amount,state.charge);
    state.charge-=take;
    state.ready=this.now+14;
    return amount-take;
  }
  private board(v?:Vehicle){
    if(this.current&&this.original&&this.current.spec===this.modified)this.current.spec=this.original;
    this.original=this.modified=undefined;
    this.current=v;
    this.stopped=0;
    if(!v)return;
    const drive=this.drive(v),spec=v.spec;
    if(drive==='springs'&&spec.move==='ground')
      this.modified={...spec,accel:spec.accel*1.2,turn:spec.turn*1.08};
    if(drive==='freight'&&spec.cargo)this.modified={...spec,cargo:spec.cargo*1.25};
    if(this.modified){
      this.original=spec;
      v.spec=this.modified;
    }
  }
  tick(m:Match,dt:number){
    if(this.competitive)return;
    this.now=m.time;
    const ride=m.player.vehicle,v=ride&&this.active(ride)?ride:undefined;
    if(v!==this.current)this.board(v);
    if(!v||dt<=0||m.over)return;
    const rig=this.rigs[platform(v)];
    if(rig.drive==='transit'&&Math.abs(v.speed)>3){
      for(const s of v.seats)if(s&&s!==v.driver&&s.state==='alive'&&s.hp<100)s.hp=Math.min(100,s.hp+2*dt);
    }
    switch(rig.utility){
      case 'sensor':
        if(this.now>=this.nextScan){
          this.nextScan=this.now+8;
          this.scan(m,v);
        }
        break;
      case 'repair':{
        const was=this.stopped;
        this.stopped=Math.abs(v.speed)<.5?was+dt:0;
        const seconds=Math.min(dt,this.stopped-3);
        if(seconds>0&&m.repairVehicle(v,seconds*.015*v.spec.hp,true)&&Math.floor(was)!==Math.floor(this.stopped))
          m.ev.emit('repairSpark',{x:v.pos.x,y:v.pos.y+1,z:v.pos.z});
        break;
      }
      case 'shield':{
        const state=this.shield(v);
        if(this.now>=state.ready){
          state.charge=v.spec.hp*.08;
          state.ready=Infinity;
          m.notice('Aurora shield restored',true);
        }
        break;
      }
    }
  }
  private scan(m:Match,v:Vehicle){
    const {x,y,z}=v.pos,height=y+v.spec.height,hit={t:0,nx:0,ny:1,nz:0,mat:0};
    let max=55, best;
    for(const s of m.teams[1-v.team]){
      if(s.state!=='alive')continue;
      const dx=s.pos.x-x,dy=s.pos.y+1.3-height,dz=s.pos.z-z,d=Math.hypot(dx,dy,dz);
      if(d>max||d<1||m.smoked(x,height,z,s.pos.x,s.pos.y+1.3,s.pos.z)||
        m.col.raycast(x,height,z,dx/d,dy/d,dz/d,d-.5,hit)||
        m.terrain.raycast(x,height,z,dx/d,dy/d,dz/d,d-.5)<d-.5)continue;
      best=s;
      max=d;
    }
    if(best){
      best.spottedT=m.time;
      const q=best.pos;
      m.addMark(v.team,best.vehicle?'vehicle':'infantry',q.x,q.y+2.1,q.z,'Lantern sensors',
        best.vehicle?.spec.name??'Contact',4,best);
    }
  }
}

