import * as THREE from 'three/webgpu';
import type { Game } from '../../Game';
import type { ClassId } from '../../config';
import { COMPANY, type Hearth } from '../../core/Hearth';
import { hunterLook } from '../../core/Hunts';
import { mulberry32 } from '../../core/math';
import { GeoAcc, UNIT, release, sharedMat } from '../../world/Geo';
import { CampActor, type Emote } from '../CampActor';
import { campProp, walkRoute } from '../Residents';
import type { Walker } from '../Walker';
import { FLOOR,INN,MERCHANT,SEAT_HEIGHT,SEAT_OFFSET,TABLES } from './InnPlan';
import { shiftAt, type Dish } from './SocialMenu';

type Point={x:number;y:number;z:number};
type Anchor=Point & {yaw:number};
export type HomeVisit=Anchor & {
  room:string|number; trophy?:string; seat?:{x:number;z:number;yaw:number;height?:number};
};
type Chair=Anchor & {table:number;side:number};
const spot=(x:number,z:number,y=0):Point=>({x:INN.x+x,y:INN.y+y,z:INN.z+z});
const half=Math.PI/2;
function chair(table:number,side:number):Chair {
  const {x,z}=TABLES[table];
  return {...spot(x+side*SEAT_OFFSET,z,SEAT_HEIGHT),yaw:side*half,table,side};
}
const chairs=TABLES.slice(0,4).flatMap((_,table)=>[chair(table,1),chair(table,-1)]);
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function nearestChair(p:Point) {
  return chairs.reduce((best,seat)=>distance(p,seat)<distance(p,best)?seat:best);
}
export function dining(p:Point) {
  const x=p.x-INN.x,z=p.z-INN.z;
  if(p.y<INN.y-.15||p.y>INN.y+1)return false;
  // Don't project the menu through the kitchen wall, over the directories
  // or into the stairwell. Outdoor service is limited to occupied terraces.
  return (Math.abs(x)<6.7&&z>=-4.25&&z<3.75)||
    (z>=6&&z<9.92&&distance(p,nearestChair(p))<2.35);
}

/** Serve each bite at the player's paw. The owner also releases the small
 * unique buffer when the player changes class, walks off or finishes. */
export function serving(kind:Dish['kind']) {
  const geo=new GeoAcc();
  if(kind==='cider'||kind==='tea'){
    geo.prim(UNIT.cyl,0,0,0,.12,.142,.12,kind==='tea'?0x3a806c:0xa14b2a);
    for(const sign of [-1,1])geo.prim(UNIT.cyl,0,sign*.064,0,.129,.015,.129,0xf7b957);
    geo.prim(UNIT.cyl,0,.071,0,.103,.005,.103,0x601d0f);
    geo.prim(UNIT.ico,.021,.075,0,.062,.011,.034,0xbcb648);
    for(const s of [-1,1])geo.box(.076,.038*s,0,.05,.018,.017,0xeaa348);
    geo.box(.101,0,0,.018,.087,.017,0xf6bb5c);
  }else if(kind==='bowl'){
    geo.prim(UNIT.cyl,0,0,0,.022,.205,.022,0x964c20,0,0,-.27);
    geo.prim(UNIT.ico1,.033,.11,0,.081,.036,.108,0xd79541);
    geo.prim(UNIT.ico1,.033,.128,0,.066,.035,.086,0xe9912c);
    geo.prim(UNIT.ico,.044,.15,0,.036,.016,.037,0x74a63b);
  }else{
    geo.prim(UNIT.ico1,0,0,0,.157,.142,.128,0xbb6326);
    geo.prim(UNIT.ico1,0,.035,0,.143,.104,.127,kind==='pie'?0x983248:0xffbf46);
    for(let i=-1;i<=1;i++)geo.box(i*.038,.081,0,.016,.015,.073,0xffdb84,0,-.44);
  }
  const prop=new THREE.Mesh(geo.build(),sharedMat);
  prop.name='Golden Fox · '+kind;
  return prop;
}

function pot() {
  const g=new GeoAcc();
  g.prim(UNIT.cyl,0,-.026,0,.32,.18,.32,0xa34824);
  g.prim(UNIT.cyl,0,.063,0,.34,.018,.34,0xf5a355);
  g.prim(UNIT.cyl,0,.067,0,.307,.014,.307,0xd77626);
  g.prim(UNIT.cyl6,.048,.132,.035,.022,.25,.021,0x784120,0,0,-.37);
  for(const s of [-1,1])g.box(s*.171,.012,0,.091,.032,.063,0x74412b);
  return new THREE.Mesh(g.build(),sharedMat);
}
function disposeProp(prop?:THREE.Mesh){
  if(!prop)return;
  prop.removeFromParent();
  prop.geometry.dispose();
  release(prop);
}

// The same path is walked down in reverse. The height is queried from
// the step colliders on each stride, including the intermediate landing.
function flight(y:number){
  const half=y+FLOOR/2;
  return [spot(-11,4.9,y),spot(-11,4,y),spot(-11,0,half),spot(-11,-1,half),
    spot(-9,-1,half),spot(-9,0,half),spot(-9,4,y+FLOOR),spot(-9,4.9,y+FLOOR)];
}
const first=[spot(0,10.9,-.24),spot(0,4.9),...flight(0)];
const second=[...first,...flight(FLOOR)];
const roof=3*FLOOR;
export const DELIVERIES=[
  [...first,spot(-4.25,4.9,FLOOR),spot(-4.25,3.55,FLOOR)],
  [...second,spot(-3.5,4.9,2*FLOOR),spot(-3.5,3.55,2*FLOOR)],
  [...second,...flight(2*FLOOR),spot(-7.45,4.9,roof),spot(-7.45,-4.2,roof),spot(-8.8,-4.2,roof)]
];
const deliveryAt=(hour:number)=>{
  const shift=shiftAt(hour);
  return DELIVERIES[shift==='Afternoon'?2:shift==='Evening'?0:1];
};
type Role='host'|'cook'|'merchant'|'courier'|'diner'|'steward';
type Local=Anchor & {
  cls:ClassId; role:Role; costume:string; actor?:CampActor; prop?:THREE.Mesh;
  wait:number; pending:number; speed:number; pace:number; waypoint:number; step:number;
};
function local(role:Role,cls:ClassId,at:Point,yaw:number,costume='',waypoint=0):Local{
  return {...at,cls,role,yaw,costume,wait:0,pending:0,speed:0,pace:1.52,waypoint,step:1};
}
const tableService=[spot(.3,-3.55),spot(.3,1),spot(.3,3),spot(4,3),spot(.3,3),spot(-4,3),spot(.3,3)];
function residents() {
  const diners=(['leader','medic','marksman','scout'] as const).map((cls,i)=>{
    const seat=chair(4+Math.floor(i/2),i%2?1:-1);
    return local('diner',cls,seat,seat.yaw,i===1?'Camp medic':i===2?'Royal archivist':'');
  });
  return [
    local('host','support',spot(0,-5.6),Math.PI,'Innkeeper'),
    local('cook','rifleman',spot(-3,-5.6),Math.PI+.1,'Camp cook'),
    local('merchant','engineer',spot(MERCHANT.x,MERCHANT.z),half,'Tailor'),
    local('courier','crewman',first[0],0,'Royal courier',1),
    local('steward','medic',tableService[0],Math.PI,'Camp cook',1),
    ...diners
  ];
}

export class SocialRoom {
  private crowd=residents();
  private seed=mulberry32(736);
  private route:Point[];
  private ambience=1.3;
  private visitTime=0;
  private visit?:{actor:CampActor; prop?:THREE.Mesh; at:Anchor; seated:boolean; index:number; home?:HomeVisit; place?:Chair};
  private meal?:{actor:CampActor;prop:THREE.Mesh;remaining:number};
  get guest(){return this.visit?.index;}
  get home(){return this.visit?.home;}
  get nearGuest(){return this.visit?.home&&distance(this.w,this.visit.at)<1.8;}
  get place(){return this.visit?.place??nearestChair(this.w);}

  constructor(private g:Game,private w:Walker,private h:Hearth){
    this.route=deliveryAt(g.gr.hour);
  }

  guestAt(i:number,home?:HomeVisit,seat=nearestChair(this.w)){
    this.dismiss();
    const c=COMPANY[i],{look,regalia}=this.g.career.data;
    const actor=new CampActor(this.g,960+i,c.cls,hunterLook({...look,badge:this.h.data.members[i].badge??'standard'},undefined,regalia?.equipped,c.cls));
    actor.root.name='Golden Fox guest · '+c.name;
    const seated=!home||!!home.seat;
    const at:Anchor=home?(home.seat?{...home.seat,y:home.y+(home.seat.height??SEAT_HEIGHT)}:home):chair(seat.table,-seat.side);
    const prop=seated&&!home?serving('tea'):undefined;
    if(prop)actor.serve(prop);
    actor.emote(seated?'sit':'wave');
    actor.focus=this.w;
    this.visit={index:i,actor,prop,at,seated,home,place:home?undefined:seat};
    this.visitTime=0;
  }

  dismiss(){
    if(!this.visit)return;
    disposeProp(this.visit.prop);
    this.visit.actor.dispose();
    this.visit=undefined;
  }
  private finish(){
    if(!this.meal)return;
    const {actor,prop}=this.meal;
    actor.finishSnack(prop);
    disposeProp(prop);
    this.meal=undefined;
  }
  takeSeat(seat:Chair,dish?:Dish){
    const w=this.w;
    this.finish();
    if(!this.seated){
      w.teleport(seat.x,seat.z,seat.yaw,seat.y);
      w.perform('sit');
      // Keep the serving hand, opposite seat and kitchen in the same shot.
      w.yaw-=seat.side*1.25;
      w.pitch=-.19;
    }
    if(dish){
      const prop=serving(dish.kind);
      w.actor.serve(prop);
      this.meal={actor:w.actor,prop,remaining:8};
      if(this.visit&&!this.home){
        const guest=this.visit;
        if(guest.prop){guest.actor.finishSnack(guest.prop);disposeProp(guest.prop);}
        guest.prop=serving(dish.kind);
        guest.actor.serve(guest.prop,.86);
      }
    }
    w.tick(0,0,0,0,0,false,false);
  }
  get seated(){
    return this.w.actor.emoteName==='sit'&&distance(this.w,nearestChair(this.w))<.16;
  }
  greet(){
    const q=this.crowd[0];
    if(q.actor){q.actor.emote('talk');q.actor.focus=this.w;q.wait=3.5;}
  }
  respond(){
    if(this.visit&&!this.visit.seated)this.visit.actor.emote('talk');
  }

  private spawn(r:Local,id:number) {
    const actor=r.actor=new CampActor(this.g,910+id,r.cls);
    actor.root.name='Golden Fox · '+r.role;
    if(r.costume)actor.costume(r.costume);
    if(r.role==='diner'){
      actor.serve(r.prop=id%2?campProp('eat'):serving('cider'),(id*1.73)%4);
      actor.emote('sit');
    }else if(r.role==='courier'){
      actor.hold(r.prop=campProp('supplies'));
      actor.emote('carry');
    }else if(r.role==='cook'||r.role==='steward'){
      actor.hold(r.prop=pot());
      actor.emote(r.role==='cook'?'tinker':'carry');
    }
    r.wait=this.seed()*2;
    return actor;
  }

  private walk(r:Local,dt:number){
    const porter=r.role==='courier';
    const route=porter?this.route:tableService;
    const p=route[r.waypoint],actor=r.actor!;
    if((r.wait-=dt)>0)return;
    if(actor.emoteName!=='carry')actor.emote('carry');
    walkRoute(r,p.x,p.z,dt,this.w,true);
    if(porter)r.y=Math.max(this.g.terrain.heightAt(r.x,r.z),this.g.col.groundTop(r.x,r.z,r.y));
    if(Math.hypot(p.x-r.x,p.z-r.z)>.01)return;
    if(porter){
      if(r.waypoint===0||r.waypoint===route.length-1){
        r.step*=-1;r.wait=4+this.seed()*13;
        actor.emote('idle');
        if(!r.waypoint){
          // Never switch paths on the stairs if the player changes time.
          this.route=deliveryAt(this.g.gr.hour);
          if(shiftAt(this.g.gr.hour)==='Night')r.wait+=26;
        }
      }
      r.waypoint+=r.step;
    }else{
      if([0,3,5].includes(r.waypoint)){
        r.yaw=0;
        r.wait=2+this.seed()*2;
        actor.emote('tinker');
      }
      r.waypoint=(r.waypoint+1)%route.length;
    }
  }

  tick(dt:number,cutaway:boolean) {
    if(this.meal&&(this.meal.actor!==this.w.actor||!this.seated||(this.meal.remaining-=dt)<=0))this.finish();
    const eye=this.g.gr.camera.position;
    if(this.visit){
      const {at,actor,home}=this.visit;
      if(cutaway||Math.abs(this.w.y-at.y)>2.8||distance(this.w,at)>(home?12:4.8)||(this.visitTime+=dt)>300)this.dismiss();
      else{
        actor.tick(dt,at.x,at.z,at.yaw,0,at.y);
        if(distance(eye,{...at,y:at.y+1})<.77)actor.root.visible=false;
      }
    }
    const range=distance(eye,INN);
    const low=this.g.settings.data.quality==='low';
    const shift=shiftAt(this.g.gr.hour);
    const diners=shift==='Night'?1:shift==='Morning'?2:shift==='Afternoon'?3:4;
    const ground=this.w.y<INN.y+FLOOR-.55;
    if(!cutaway&&ground&&range<12&&(this.ambience-=dt)<0){
      this.ambience=(shift==='Night'?8:3)+this.seed()*5;
      const {audio}=this.g;
      audio.play('clack','amb',.07,1.26+this.seed()*.27,INN.x,INN.y+1,INN.z-4.6,3,15);
      audio.play('token','amb',.045,1.56,INN.x,INN.y+1,INN.z-4.6,3,15,.16);
    }
    let created=0;
    for(const [i,r] of this.crowd.entries()){
      const dist=distance(eye,r);
      const tuckedAway=r.role==='diner'&&i>=5+diners||r.role==='steward'&&(low||shift==='Night');
      if(cutaway||tuckedAway||dist>(low?17:27)||(!ground&&r.role!=='courier')){
        if(r.actor)r.actor.root.visible=false;
        continue;
      }
      if(!r.actor&&created++>=2)continue;
      const actor=r.actor??this.spawn(r,i);
      r.pending+=dt;
      if(r.role==='courier'&&Math.abs(r.y-this.w.y)>FLOOR*1.55){
        // The porter keeps climbing off-screen, without a full rig solve.
        actor.root.visible=false;
        if(r.pending>=.14){this.walk(r,Math.min(.22,r.pending));r.pending=0;}
        continue;
      }
      if(actor.root.visible&&r.pending<(dist>15?.13:dist>8||low?.055:0))continue;
      const step=Math.min(.15,r.pending);
      r.pending=0;
      if(r.role==='courier'||r.role==='steward')this.walk(r,step);
      else if(r.role!=='diner'&&(r.wait-=step)<=0){
        actor.focus=undefined;
        const gestures:Emote[]=r.role==='cook'?['tinker','tinker','talk']:r.role==='merchant'?['wave','talk','point']:['wave','talk','listen'];
        actor.emote(gestures[Math.floor(this.seed()*gestures.length)]);
        r.wait=3+this.seed()*(r.role==='cook'?1:6);
      }
      actor.detailRange=low?10:17;
      actor.tick(step,r.x,r.z,r.yaw,r.speed,r.y);
      if(dist<1.9&&Math.hypot(eye.x-r.x,eye.z-r.z)<.75)actor.root.visible=false;
    }
  }
  dispose() {
    this.finish();
    this.dismiss();
    for(const r of this.crowd){
      disposeProp(r.prop);
      r.actor?.dispose();
    }
  }
}
