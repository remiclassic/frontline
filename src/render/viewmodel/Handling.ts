import { AdditivePose, styleFor } from './Clips';
import type { Object3D, Vector3 } from 'three/webgpu';
import type { Soldier } from '../../sim/Soldier';
import type { ArmSupport } from './Arm';

// Curves sample the existing action clocks. A skipped frame, seek or cancelled
// action therefore never leaves a second independent hand animation running.
function ramp(t:number,a:number,b:number){
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}
function beat(t:number,a:number,b:number,c:number,d:number){
  return ramp(t,a,b)*(1-ramp(t,c,d));
}

// Brace, hit and rebound on the authored contact frame. Keep the camera
// stationary and move the sockets before either hand is fitted.
function impact(root:Object3D,t:number,seat:number,power:number){
  const u=t-seat;
  if(u<=-.09||u>=.135)return;
  const j=power*(beat(u,-.014,.012,.024,.061)
    -.28*beat(u,-.09,-.043,-.026,.005)
    -.42*beat(u,.041,.071,.079,.135));
  root.position.y+=.025*j;
  root.position.z+=.032*j;
  root.rotateX(-.064*j);
  root.rotateZ(.073*j);
}

export interface HandAccent {
  slide?:number; lift?:number; sweep?:number; turn?:number; flex?:number;
}

export function handling(root:Object3D,paw:ArmSupport,base:string,weight:number,amount:number,
  phase:number,look:number,t:number,load:number,empty:boolean,seat:number,open=.17,close=.76){
  paw.slide=paw.lift=paw.sweep=paw.turn=paw.flex=0;
  if(!amount||!(look||load))return;
  const small=base==='pistol', short=small||base==='smr'||base==='pdw';
  const mass=Math.min(1,Math.max(0,(weight-.75)/.65));
  const check=look*amount*(1-load);
  if(check){
    // A closer first read, then a faster roll to catch the light on the other side.
    // Let the supporting paw travel separately while the dominant wrist carries it.
    const first=1-ramp(phase,.355,.535);
    const second=ramp(phase,.41,.56)*(1-ramp(phase,.74,.91));
    const cross=beat(phase,.33,.445,.455,.58);
    const gather=beat(phase,.095,.26,.34,.48);
    const follow=beat(phase,.58,.68,.71,.83);
    const slip=beat(phase,.1,.28,.67,.87);
    const free=beat(phase,open-.09,open-.012,open+.015,open+.115)
      +beat(phase,close-.1,close-.018,close+.02,close+.124);
    const draw=small?.72:1-.19*mass;
    root.position.x+=check*(.046*first+.012*cross+.066*second)*draw;
    root.position.y+=check*(.052*first+.023*cross+.061*second)*draw;
    root.position.z+=check*(.103+.048*gather+.059*follow-.026*cross)*draw;
    root.rotateY(check*(.156*first+.095*second-.07*cross)*draw);
    root.rotateX(check*(.053*gather-.065*follow+.096*cross));
    root.rotateZ(check*((small?.19:.255)*first-(small?.39:.52)*second+.063*follow));
    paw.slide=check*slip*(small?-.014:short?-.021:-.049);
    paw.lift=check*((small?-.012:-.028)*slip-.065*free);
    // On the wide handguards, release the curled tips below the lower
    // edge before sweeping sideways. Keep the reverse path on the catch.
    const across=small?free:free*ramp(free,0,.42);
    paw.sweep=-check*((small?.024:.007)*slip+.049*across);
    paw.turn=check*(-.12*slip-.35*free-.06*cross);
    paw.flex=check*(.62*free+.33*slip+.095*follow);

  }
  if(load){
    // The faster poses lead with a short flick. Heavier poses have more lag.
    const k=amount*load;
    const pickup=beat(t,.035,.154+mass*.055,.25,.45);
    const float=beat(t,.27,.437,.49,.675);
    const meet=beat(t,seat-.15,seat-.032,seat-.014,seat+.034);
    const catchBeat=beat(t,seat-.013,seat+.024,seat+.032,seat+.099);
    const rebound=beat(t,seat+.035,seat+.103,seat+.115,.964);
    const snap=beat(t,.83,.928,.93,1);
    const swing=4*(paw.transfer??0)*(1-(paw.transfer??0));
    const returning=t>seat;
    root.position.x+=k*(.029*pickup+.053*float+.018*meet-.011*rebound);
    root.position.y+=k*(.025*pickup+.038*float-.013*meet+.021*catchBeat-.008*snap);
    root.position.z+=k*(.034*pickup+.031*float-.019*meet+.018*catchBeat)*(1-.39*mass);
    root.rotateX(k*((short?.133:.09)*pickup+.102*float+.05*meet-.062*catchBeat+.025*rebound));
    root.rotateY(k*(.08*pickup+.065*float-.05*rebound));
    root.rotateZ(k*((short?-.214:-.149)*pickup-.17*float-.123*meet+.102*catchBeat-.066*rebound+.04*snap));
    impact(root,t,seat,k*(.8+.34*mass+(empty?.15:0)));
    // Zero extra displacement at both contacts. Vary the outgoing and
    // returning arcs, with the fingertips relaxing ahead of the wrist.
    paw.slide=k*swing*(returning?-.026:.045);
    paw.sweep=-k*swing*(returning?.062:.049);
    paw.lift=k*swing*(returning?(empty?.016:-.009):-.018);
    paw.turn=k*swing*(returning?.19:-.16);
    paw.flex=k*(.24*beat(t,0,.045,.062,.13)+.28*beat(t,seat+.024,seat+.075,seat+.087,.931));

  }
}

export function fingers(paw:ArmSupport,right:number,offset:Vector3,open:number){
  if(!right){
    offset.x+=paw.sweep??0;
    offset.y+=paw.lift??0;
    offset.z+=paw.slide??0;
  }
  return open+(1-open)*(right?0:paw.flex??0);
}

// Third-person gestures are applied before reach fitting, so contact points
// remain reachable on short and tall rigs, including the remote squad.
const bodyLayer=new AdditivePose();
export function carryAccent(gear:Object3D,s:Soldier,look:number,u:number,reload:number,t:number){
  if(!look&&!reload)return;
  const style=styleFor(s.slot.def.id);
  if(look){
    bodyLayer.apply(gear,style.inspect,u,look*.45);
    const turn=ramp(u,.365,.565);
    gear.rotation.z+=look*(.21-.57*turn);
    gear.rotation.y+=look*(.085-.12*turn);
    gear.position.x+=look*(.034-.078*turn);
    gear.position.z-=look*.044*beat(u,.32,.44,.47,.61);
  }
  if(reload&&t>=0){
    bodyLayer.apply(gear,style.reload,t,reload*.54);
    const seat=s.slot.ammo?.74:.64;
    const present=beat(t,.02,.18,.29,.51), settle=beat(t,seat-.06,seat+.018,seat+.035,seat+.14);
    gear.rotation.x+=reload*(.112*present-.083*settle);
    gear.rotation.z+=reload*(.125*present-.117*settle);
    gear.position.y+=reload*(.017*present+.022*settle);
    impact(gear,t,seat,.55*reload);
  }
}

export function attention(head:Object3D,s:Soldier,look:number,u:number,reload:number){
  if(!(look||reload)||s.vehicle||s.state!=='alive'||s.holstered||s.slot.def.kind!=='gun'||s.climbing||s.swimming)return;
  const style=styleFor(s.slot.def.id);
  const turn=ramp(u,style.open+.1,style.close-.09);
  const amount=s.prone?.28:1;
  head.rotateX(-amount*(look*(.26+.073*turn)+.169*reload));
  head.rotateY(amount*(look*(.108-.19*turn)+.08*reload));
  head.rotateZ(amount*(look*(.105-.185*turn)+.051*reload));
}
