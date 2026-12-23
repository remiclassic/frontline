// Private GateWatch practice. A catch is a room record, never a local balance.
import {rollFish} from '../../src/world/RiverSpecies.ts';
import {height,accessible} from './regionSurvey.mjs';
const pad={x:1.6,z:42};
export function remount(){return {...pad,yaw:1.29,phase:'broken'};}
export const riding=(s,id)=>s?.phase==='ridden'&&s.owner===id;
export function park(s,id){
 if(riding(s,id)){s.phase='ready';delete s.owner;}
}
export function follow(s,pos){
 if(Math.hypot(pos.x-s.x,pos.z-s.z)>.005)s.yaw=Math.atan2(s.x-pos.x,s.z-pos.z);
 s.x=pos.x;s.z=pos.z;
}
const bank=p=>p.x>=106&&p.x<=110.5&&p.z>=-57&&p.z<=-47&&Math.abs(p.y-height(p.x,p.z))<.4;
export function trailAct(seat,pos,state,m,now,random=Math.random){
 const s=state.stable;
 if(!s||!pos||!seat||!Number.isSafeInteger(m.seq)||m.seq<=seat.seq||state.epoch!==m.epoch||m.revision!==state.trailRevision)return false;
 if(['cairn','press','arch','ledger','chime'].includes(m.verb)){
   if(!pos.mastery||riding(s,seat.id))return false;
   const spots={cairn:[-4,94,1.8],press:[-116,81,1.8],arch:[108.25,-94,2.05],ledger:[116.4,-165,1.8],chime:[120.3,-164.35,1.48]};
   const [x,z,r]=spots[m.verb];
   if(Math.hypot(pos.x-x,pos.z-z)>r)return false;
   if(m.verb==='arch'?(pos.mode!=='dive'||pos.y>=-2.45):pos.mode!=='walk')return false;
   if(m.verb==='cairn'&&pos.y<22)return false;
   const finds=state.finds??={};
   if(finds[m.verb])return false;
   if(m.verb==='chime'){
     if(!finds.arch||now<(finds.last??0)+350)return false;
     finds.notes=now-(finds.last??0)<8000?(finds.notes??0)+1:1;
     finds.last=now;
     if(finds.notes===3)finds.chime=true;
   }else finds[m.verb]=true;
 }else if(m.verb==='park'){
   if(!riding(s,seat.id))return false;
   park(s,seat.id);
 }else if(m.verb==='repair'||m.verb==='ride'){
   if(Math.hypot(s.x-pos.x,s.z-pos.z)>2.2||Math.abs(height(s.x,s.z)-pos.y)>.7||
     !accessible(pos,{x:s.x,y:height(s.x,s.z)+1,z:s.z}))return false;
   if(m.verb==='repair'){
     if(s.phase!=='broken')return false;
     s.phase='ready';
   }else{
     if(s.phase!=='ready')return false;
     s.phase='ridden';s.owner=seat.id;
   }
 }else if(m.verb==='cast'||m.verb==='reel'){
   if(!bank(pos)||riding(s,seat.id)||now<(state.restUntil??0))return false;
   if(m.verb==='cast'){
     if(seat.line&&now<=seat.line.bite+2500)return false;
     seat.line={x:pos.x,z:pos.z,bite:now+Math.round(1800+random()*2400)};
   }else{
     const f=seat.line;
     if(!f||Math.hypot(f.x-pos.x,f.z-pos.z)>.7||now<f.bite||now>f.bite+2500)return false;
     const {species,cm}=rollFish(random);
     state.lastFish={name:species.name,cm,angler:seat.id};
     state.restUntil=now+90000;
     for(const q of state.seats)delete q.line;
   }
 }else return false;
 state.trailRevision++;seat.seq=m.seq;return true;
}
