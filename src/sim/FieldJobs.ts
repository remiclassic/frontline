import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { Source } from '../core/Economy';
import { stops, type Move } from '../watch/Road';

type Effect='tend'|'cache'|'repair'|'supply'|'spot'|'rally'|'balance'|'spring'|'ward'|'rest'|'strike'|'rescue'|'decoy'|'reach'|'guard'|'rush'|'flank'|'hold';
export type Job={label:string;source:Source;effect:Effect;benefit:string;moves:Move[]};
function job(index:number,label:string,source:Source,effect:Effect,benefit:string):Job{
  // Directional runs belong to the live gait. Do not play them in place.
  return {label,source,effect,benefit,moves:stops[index>>1].routes[index%2].moves.filter(k=>!k.includes('Run01_'))};
}
export const jobs:Job[]=[
  job(0,'Tend a field garden','herb','tend','Restore 15 health to allies within 5 m'),
  job(1,'Open a provision chest','fish','cache','Replenish your supplies'),
  job(2,'Cut timber and repair','wood','repair','Repair a friendly vehicle within 8 m'),
  job(3,'Unload the wagon','scrap','supply','Resupply allies within 6 m'),
  job(4,'Signal the lookout','wood','spot','Report a contact straight ahead'),
  job(5,'Call the company','scrap','rally','Clear suppression within 12 m'),
  job(6,'Balance drill','ore','balance','Recover stamina and clear fatigue'),
  job(7,'Leap drill','herb','spring','Recover from slowing effects'),
  job(8,'Cast a ward','herb','ward','Shield allies within 6 m for 15 damage'),
  job(9,'Lantern supper','fish','rest','Recover 25 health'),
  job(10,'Spar with fists','ore','strike','Stagger a nearby opponent'),
  job(11,'Throw a rescue line','fish','rescue','Bandage bleeding allies within 6 m'),
  job(12,'Mimic the dead','scrap','decoy','Break enemy marks on you'),
  job(13,'Polearm sweep','wood','reach','Slow a foe in front of you within 3 m'),
  job(14,'Shield guard','ore','guard','Absorb 30 damage for 10 seconds'),
  job(15,'Sword rush','scrap','rush','Strike a foe in front of you within 2.8 m'),
  job(16,'Guard both flanks','wood','flank','Strike up to two adjacent foes'),
  job(17,'Hold the line','ore','hold','Protect nearby allies and steady their aim'),
  {label:'Recovery drill',effect:'balance',benefit:'Regain stamina by practising a fall',source:'herb',
    moves:['Idle01','Hit_Head','Death01','LayToIdle','Yes']}
];
export function ward(s:Soldier,now:number,points:number){
  s.wardPoints=Math.max(s.wardUntil>now?s.wardPoints:0,points);
  s.wardUntil=now+10;
}
export function complete(m:Match,s:Soldier,e:Effect){
  const nearby=(radius:number)=>m.teams[s.team].filter(a=>a.state==='alive'&&!a.vehicle&&a.dist2(s)<=radius*radius);
  function support(radius:number,apply:(a:Soldier)=>boolean){
    const count=nearby(radius).filter(apply).length;
    return count?count+' helped':'No one needed help';
  }
  switch(e){
    case 'tend':case 'rest':{
      const targets=e==='rest'?[s]:nearby(5);
      let total=0;
      for(const a of targets){
        const amount=Math.min(Math.max(0,100-a.hp),e==='rest'?25:15);
        a.hp+=amount;total+=amount;
      }
      return total?'Recovered '+Math.round(total)+' health':'Already healthy';
    }
    case 'cache':return m.resupply(s)?'Supplies replenished':'Already stocked';
    case 'repair':{
      const vehicle=m.vehicles.find(v=>v.alive&&v.team===s.team&&v.hp<v.spec.hp&&s.pos.distanceToSquared(v.pos)<=64);
      if(!vehicle)return 'No damaged friendly vehicle within 8 m';
      if(!m.repairVehicle(vehicle,vehicle.spec.hp*.15,s.cls==='crewman',s))return 'Specialist needed';
      return 'Vehicle repaired';
    }
    case 'supply':return support(6,a=>m.resupply(a));
    case 'rally':return support(12,a=>{a.suppress=0;a.stamina=Math.min(1,a.stamina+.3);return true;});
    case 'balance':s.stamina=1;s.winded=false;return 'Stamina restored';
    case 'spring':s.taggedFor=0;s.stamina=Math.min(1,s.stamina+.5);return 'Footing restored';
    case 'guard':ward(s,m.time,30);return 'Guard up · 30 protection for 10 s';
    case 'ward':case 'hold':return support(6,a=>{
      ward(a,m.time,15);if(e==='hold')a.suppress=0;return true;
    });
    case 'rescue':return support(6,a=>{
      if(!a.bleed||a===s)return false;
      return m.bandage(s,a);
    });
    case 'decoy':{
      s.spottedT=-99;
      for(const mark of m.marks)if(mark.soldier===s)mark.life=0;
      return 'Old marks cleared';
    }
    case 'spot':{
      const before=m.marks.length;
      const result=m.spot(s,s.pos.x,s.pos.y+1.4,s.pos.z,-Math.sin(s.yaw),0,-Math.cos(s.yaw));
      return result||m.marks.length>before?'Signal sent':'No contact ahead';
    }
    default:{
      const reach=e==='reach'?3:e==='rush'?2.8:2.1;
      let hits=0;
      for(const target of m.teams[1-s.team]){
        if(target.state!=='alive'||target.vehicle||target.dist2(s)>reach**2)continue;
        const dx=target.pos.x-s.pos.x,dz=target.pos.z-s.pos.z,dy=target.pos.y-s.pos.y;
        const d=Math.hypot(dx,dy,dz);
        if(d<.01||(-dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))/d<(e==='flank'?-.15:.35))continue;
        const impact=m.trace(s.team,s.pos.x,s.pos.y+1,s.pos.z,dx/d,dy/d,dz/d,d+.15,null,s);
        if(impact.soldier!==target)continue;
        m.damage(target,e==='strike'?18:e==='flank'?24:36,s,false,false,'Fieldwork');
        if(e==='reach'||e==='strike')target.taggedFor=Math.max(target.taggedFor,1.6);
        if(++hits>=(e==='flank'?2:1))break;
      }
      return hits?hits+' contacts':'No opponent in reach';
    }
  }
}

