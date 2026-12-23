// South face of the western ridge, surveyed between the two tree lines.
// The same bounded encounter runs offline and on the isolated room authority.
export const trailhead={x:-90,z:78},bivouac={x:-103,z:79},den={x:-126,z:79},report={x:0,z:27};
type Point={x:number,z:number};
export type Member=Point&{id:string};
export type Mode='rest'|'pursue'|'windup'|'attack'|'recover'|'retreat'|'stagger'|'fallen';
export type Intent='tracks'|'pitch'|'rifle'|'blade'|'rest'|'report';
export const dist=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.z-q.z);
export const sweep={tell:1.3,span:.85,strike:.5,radius:8};
type Seat={hurt:number,next:number};
export function newHunt(stage=0){
 return {...den,yaw:-Math.PI/2,hp:stage>=3?0:180,mode:(stage>=3?'fallen':'rest') as Mode,
   stage,clock:0,elapsed:0,duration:1,speed:0,turns:0,hits:0,swings:0,plate:36,
   seats:{} as Record<string,Seat>};
}
export type Hunt=ReturnType<typeof newHunt>;
function mode(s:Hunt,m:Mode,duration=1){
 s.mode=m;s.elapsed=0;s.duration=duration;s.speed=0;
}
export function canHunt(s:Hunt,p:Member):Intent|undefined{
 if(s.stage===0&&dist(p,trailhead)<2.5)return 'tracks';
 if(s.stage===1&&dist(p,bivouac)<2.55)return 'pitch';
 if(s.stage===3&&dist(p,report)<3)return 'report';
 if(s.stage!==2)return;
 const hurt=s.seats[p.id]?.hurt??0;
 if(hurt&&dist(p,bivouac)<2.55)return 'rest';
 if(hurt>=3||dist(p,den)>15)return;
 const d=dist(p,s);
 return d<4.35?'blade':d<=13?'rifle':undefined;
}
export function actHunt(s:Hunt,p:Member,verb:Intent,yaw:number){
 if(!verb||canHunt(s,p)!==verb)return false;
 if(verb==='tracks'||verb==='pitch'||verb==='report'){s.stage++;return true;}
 if(verb==='rest'){s.seats[p.id].hurt=0;return true;}
 const d=dist(s,p),melee=verb==='blade';
 const seat=s.seats[p.id]??{hurt:0,next:0};
 if(seat.next>s.clock||!Number.isFinite(yaw)||Math.abs(yaw)>Math.PI||
   (p.x-s.x)*Math.sin(yaw)+(p.z-s.z)*Math.cos(yaw)<d*(melee?.37:.90))return false;
 s.seats[p.id]=seat;seat.next=s.clock+(melee?.68:.42);
 const shield=s.mode==='windup'||s.mode==='pursue';
 const glance=shield&&s.plate>0&&((s.x-p.x)*Math.sin(s.yaw)+(s.z-p.z)*Math.cos(s.yaw)>.6*d);
 const damage=melee?35:18;
 if(glance){
   s.plate=Math.max(0,s.plate-damage);
   if(!s.plate)mode(s,'stagger',1.1);
 }
 s.hits++;
 s.hp=Math.max(0,s.hp-(glance?5:s.mode==='recover'||s.mode==='stagger'?Math.ceil(damage*1.4):damage));
 if(!s.hp){mode(s,'fallen');s.stage=3;}
 return true;
}
export function stepHunt(s:Hunt,team:Member[],dt:number){
 if(s.stage!==2||!team.length)return;
 dt=Math.min(.1,Math.max(0,dt));s.clock+=dt;s.elapsed+=dt;s.speed=0;
 let near:Member|undefined,d=Infinity;
 for(const p of team){
   if(dist(p,den)>15||(s.seats[p.id]?.hurt??0)>=3)continue;
   const r=dist(s,p);if(r<d){near=p;d=r;}
 }
 function toward(q:Point,speed:number){
   const r=dist(s,q);if(r<.03)return;
   s.yaw=Math.atan2(s.x-q.x,s.z-q.z);
   const k=Math.min(1,dt*speed/r),x=s.x,z=s.z;
   s.x=Math.min(-120,Math.max(-131,x+(q.x-x)*k));s.z=Math.min(83,Math.max(75,z+(q.z-z)*k));
   s.speed=Math.hypot(x-s.x,z-s.z)/Math.max(.001,dt);
 }
 switch(s.mode){
 case 'rest':if(near&&d<14)mode(s,'pursue');break;
 case 'pursue':
   if(!near){mode(s,'retreat',2);break;}
   toward(near,s.hp<80?5.3:3.85);
   if(d<5.3||d<7.9&&s.elapsed>1.7)mode(s,'windup',sweep.tell);
   else if(s.speed<.05&&s.elapsed>2.4)mode(s,'retreat',1.7);
   break;
 case 'windup':if(s.elapsed>=s.duration)mode(s,'attack',sweep.span);break;
 case 'attack':
   if(s.elapsed>=s.duration*sweep.strike&&s.elapsed-dt<s.duration*sweep.strike){
     s.swings++;
     for(const p of team)if(dist(s,p)<=sweep.radius&&dist(p,den)<=15){
       const q=s.seats[p.id]??={hurt:0,next:0};q.hurt=Math.min(3,q.hurt+1);q.next=s.clock+.6;
     }
   }
   if(s.elapsed>=s.duration)mode(s,'recover',1.65);
   break;
 case 'recover':
   if(s.elapsed>=s.duration)++s.turns%2?mode(s,'pursue'):mode(s,'retreat',1.9);
   break;
 case 'stagger':if(s.elapsed>=s.duration)mode(s,'retreat',1.8);break;
 case 'retreat':
   toward(den,4.5);
   if(dist(s,den)<.1&&s.elapsed>=s.duration)mode(s,'rest');
 }
}
