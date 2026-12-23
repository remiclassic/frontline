// Dedicated, isolated Windward course. Inputs describe steering and buttons;
// the host owns all contacts, vertical motion and pose data at 30 Hz.
import {grottoFloor,grottoLimit,grottoSection} from '../../src/warcamp/GrottoPath.ts';
import {thermal} from '../../src/living/AirCurrents.ts';
import {advance,expeditionGeometry} from './regionSurvey.mjs';
const {height,obstruction}=expeditionGeometry;
const walls=[
 {front:89.8,back:92,width:1.65,top:16.39},
 {front:92,back:96,width:2.2,top:22.15}
];
const dt=1/30,grip=.36;
const body=[.17,.42,.67,.92,1.17,1.42,1.64];
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const on=(x,z,c)=>Math.abs(x+4)<c.width+.34&&z>c.front-.34&&z<c.back+.34;
const inBounds=(x,z,mastery)=>Math.abs(x)<=145&&z<=145&&(z>=-145||mastery&&z>=-168&&Math.abs(x-grottoSection(z).x)<=grottoSection(z).r+.001);
const terrain=(x,z)=>Math.max(height(x,z),grottoFloor(x,z));
const floor=(x,z)=>Math.max(terrain(x,z),...walls.map(c=>on(x,z,c)?c.top:-Infinity));
export function runner(last,mastery=false){
 // Never restore a pending input, climb or flight. Resume from the last
 // grounded checkpoint, retaining fatigue across a reconnect.
 const {x=0,z=27,stamina=1}=last??{};
 return {mastery,breath:1,lift:0,bank:0,x,z,y:floor(x,z),stamina,delay:33,mode:'walk',vy:0,progress:0,yaw:0,
   ready:true,wallDistance:grip,handY:0,safe:{x,z},sequence:0};
}
export function checkpointRunner(p){
 return {...p.safe,y:floor(p.safe.x,p.safe.z),stamina:p.stamina};
}
export function pose(p){
 const {y,mode,yaw,stamina,handY,progress,wallDistance,ready}=p;
 return {y,mode,yaw,stamina,handY,progress,wallDistance,ready,...(p.mastery?{mastery:true,bank:p.bank,lift:p.lift,breath:p.breath,scrambling:!!p.scrambling}:{})};
}
const fields=['t','tx','tz','yaw','pitch','action','ready','seq'];
export function steer(p,m){
 if(!m||typeof m!=='object'||Object.keys(m).length!==fields.length+Number(p.mastery)||p.mastery&&typeof m.sprint!=='boolean'||fields.some(k=>!Object.hasOwn(m,k))||
    m.t!=='move'||!Number.isSafeInteger(m.seq)||m.seq<=p.sequence||
    ![m.tx,m.tz,m.yaw,m.pitch].every(Number.isFinite)||!inBounds(m.tx,m.tz,p.mastery)||
    Math.abs(m.pitch)>1.35||Math.abs(m.yaw)>Math.PI||typeof m.ready!=='boolean'||
    !['stride','grip','rise','lower','pull','jump','wing'].includes(m.action)&&!(p.mastery&&['dive','swim','scramble','slide'].includes(m.action)))return false;
 p.sequence=m.seq;p.intent=m;p.ttl=12;
 return true;
}
function spend(p,amount){
 p.stamina=Math.max(0,p.stamina-amount);p.delay=33;
}
function detach(p){
 p.mode='fall';p.wall=null;p.progress=0;p.wallDistance=grip;p.handY=0;p.vy=0;
}
function updateWall(p,m){
 const c=p.wall;
 p.yaw=Math.PI;
 if(p.mode==='mantle'){
   const step=c.top-p.base;
   const u=p.progress=Math.min(1,p.progress+dt/(.37+.24*step));
   p.wallDistance=grip-.82*smooth((u-.48)/.52);
   p.z=c.front-p.wallDistance;
   p.y=p.base+step*smooth(u/.54)+.07*Math.sin(Math.PI*u);
   if(u===1){
     detach(p);p.mode='walk';p.y=c.top;p.safe={x:p.x,z:p.z};
   }
   return;
 }
 if(!p.stamina||!m||!['grip','rise','lower','pull'].includes(m.action)){detach(p);return;}
 const up=m.action==='lower'?-1:m.action==='rise'||m.action==='pull'?1:0;
 const dx=clamp(m.tx-p.x,-1.46*dt,1.46*dt);
 p.x=clamp(p.x+dx,-4-c.width+.04,-4+c.width-.04);
 p.z=Math.min(c.front-grip,p.z+4.6*dt);
 p.wallDistance=c.front-p.z;
 p.handY=Math.min(c.top,p.y+1.6);
 if(p.wallDistance>grip+.001)return;
 const lip=c.top-1.6;
 if(up<0||p.y<lip)p.y+=up>0?Math.min(lip-p.y,2.05*dt):up*2.05*dt;
 if(p.y+.04<floor(p.x,p.z)){p.y=floor(p.x,p.z);detach(p);return;}
 p.y=Math.max(p.y,floor(p.x,p.z));
 p.mode=p.y>=lip-.001?'hang':'climb';
 p.handY=Math.min(c.top,p.y+1.6);
 const moving=p.mode!=='hang'&&up!==0||Math.abs(dx)>.001;
 if(moving)p.progress=(p.progress+1.48*dt)%1;
 spend(p,dt*(moving?.09:.022));
 if(p.mode==='hang'&&m.action==='pull'&&p.stamina>=.11){
   p.mode='mantle';p.progress=0;p.base=p.y;spend(p,.11);
 }
}
function travel(p,m){
 // Keep this diagnostic within the surveyed approach and launch course.
 const left=p.mastery?-145:-15,right=p.mastery?145:15,north=p.mastery?-145:25,south=p.mastery?145:103;
 let dx=clamp(m.tx,left,right)-p.x,dz=clamp(m.tz,north,south)-p.z;
 if(p.mode==='glide'){
   // Targets can steer the wing but cannot hover or reverse it. Bound
   // crosswind and steering separately from the total speed below.
   const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
   const forward=clamp(-dx*s-dz*c,3.5*dt,9.6*dt);
   const side=clamp(dx*c-dz*s,-4.2*dt,4.2*dt);
   dx=clamp(p.x-s*forward+c*side,left,right)-p.x;
   dz=clamp(p.z-c*forward-s*side,north,south)-p.z;
 }
 if(p.mode==='walk'&&p.z<88){
   advance(p,dx,dz);return;
 }
 // The original survey handles ordinary strides. Split air motion into
 // short sweeps and include the new coping volumes at every sample.
 const k=Math.min(1,(p.mode==='glide'?9.7:4.6)*dt/Math.max(.001,Math.hypot(dx,dz)));
 for(let i=0;i<3;i++)for(const axis of ['x','z']){
   const x=p.x+(axis==='x'?k*dx/3:0),z=p.z+(axis==='z'?k*dz/3:0);
   const y=floor(x,z);
   if(y<.2||y>p.y+.45||body.some(h=>obstruction(x,Math.max(y,p.y)+h,z)))continue;
   p.x=x;p.z=z;
 }
}
// Use the surveyed bed and slope. No packet carries depth, vertical position,
// stamina or elapsed time. The last dry footing is the recovery checkpoint.
function groundStep(p,m){
 const dx=m?m.tx-p.x:0,dz=m?m.tz-p.z:0,d=Math.hypot(dx,dz);
 const wet=p.mode==='swim'||p.mode==='dive';
 const diving=wet&&m?.action==='dive'&&p.breath>(p.mode==='dive'?.09:.30)&&!p.surface;
 if(!wet&&m?.action==='jump'&&p.z>88&&p.z<97&&Math.abs(p.x+4)<2.55)return false;
 if(!wet&&['rise','pull','grip','lower'].includes(m?.action)&&p.z>88&&p.z<96&&Math.abs(p.x+4)<2.55)return false;
 const bed=floor(p.x,p.z);
 const slope=d>.001&&p.z>=-145?(height(clamp(Math.round(p.x)+Math.sign(dx),-145,145),clamp(Math.round(p.z)+Math.sign(dz),-145,145))-bed)/Math.hypot(Math.sign(dx),Math.sign(dz)):0;
 const wild=Math.abs(p.x)>83||p.z>42||p.z< -48;
 const slide=wild&&!wet&&m?.action==='slide'&&slope<-.15&&slope>=-1.6;
 const climb=wild&&!wet&&m?.action==='scramble'&&slope>.25&&slope<3.3&&p.stamina>0;
 const swim=p.stamina<=0?1.95:m?.sprint?4.65:3.1;
 const speed=wet?(diving?(m?.sprint?3.8:2.55):swim):slide?10:climb?2.5:m?.sprint?7.7:4.6;
 const k=Math.min(1,speed*dt/Math.max(.001,d));
 for(let j=0;j<3&&d>.001;j++)for(const axis of ['x','z']){
   const next={x:p.x+(axis==='x'?dx*k/3:0),z:p.z+(axis==='z'?dz*k/3:0)};
   if(next.z< -137)grottoLimit(next,p.x,p.z);
   const {x,z}=next;
   if(!inBounds(x,z,true))continue;
   const h=floor(x,z),level=Math.max(h,-1.14);
   if(level>p.y+(climb?3.3:1.05)&&!wet||wet&&level>-.09&&p.y< -1.3)continue;
   if(wet&&level>-.09&&level>p.y+1.2)continue;
   if(body.some(a=>obstruction(x,(wet?Math.max(h,p.y):level)+a,z)))continue;
   p.x=x;p.z=z;
 }
 const h=floor(p.x,p.z);
 p.scrambling=climb;p.bank=0;p.lift=0;
 if(h< -1.14){
   if(!wet)p.y=-1.14;
   if(diving&&h< -1.3){
     const forward=d>.01?clamp((-dx*Math.sin(m.yaw)-dz*Math.cos(m.yaw))/d,-1,1):0;
     p.mode='dive';p.breath=Math.max(0,p.breath-dt/(m.sprint?19:26));
     p.vy+=(clamp((-3.52-p.y)*2.4,-2.3,1.35)+Math.sin(m.pitch)*forward*3.2-p.vy)*(1-Math.exp(-9*dt));
     p.y=clamp(p.y+p.vy*dt,Math.min(-1.14,h+.12),-1.14);
     if(p.breath<=.09)p.surface=true;
   }else{
     p.y=Math.min(-1.14,p.y+2.75*dt);p.vy=0;
     p.mode=p.y< -1.14?'dive':'swim';
     if(p.mode==='swim'&&d>.01)spend(p,dt*(m?.sprint?.099:.024));
     if(p.mode==='swim'){p.breath=Math.min(1,p.breath+.23*dt);if(m?.action!=='dive')p.surface=false;}
   }
 }else{
   p.mode=slide?'slide':climb?'climb':'walk';p.y=h;p.vy=0;p.surface=false;
   p.breath=Math.min(1,p.breath+.23*dt);
   if(climb){spend(p,.09*dt);p.progress=(p.progress+dt*1.48)%1;p.handY=h+1.6;}
   else if(--p.delay<=0)p.stamina=Math.min(1,p.stamina+dt/9);
   if(p.mode==='walk')p.safe={x:p.x,z:p.z};
 }
 return true;
}
export function stepRunner(p){
 const m=p.ttl>0?p.intent:null;
 if(m){
   const turn=p.yaw-m.yaw;
   p.ttl--;p.ready=m.ready;p.yaw=m.yaw;
   if(p.mastery)p.bank+=(clamp(Math.atan2(Math.sin(turn),Math.cos(turn))*3,-.42,.42)-p.bank)*(1-Math.exp(-6*dt));
 }
 if(p.wall){updateWall(p,m);return;}
 if(p.mastery&&!['fall','glide'].includes(p.mode)&&groundStep(p,m))return;
 if(p.mode==='walk'){
   if(--p.delay<=0)p.stamina=Math.min(1,p.stamina+dt/9);
   if(!m)return;
   if(['grip','rise','lower','pull'].includes(m.action)&&p.stamina>.13&&Math.cos(p.yaw)<-.53){
     const c=walls.find(c=>Math.abs(p.x+4)<c.width-.04&&c.front-p.z>=.33&&
       c.front-p.z<=1.04&&p.y<c.top-.12);
     if(c){p.wall=c;p.mode='climb';spend(p,.02);updateWall(p,m);return;}
   }
   if(m.action==='jump'&&p.z>88&&p.z<97&&Math.abs(p.x+4)<2.55){
     p.mode='fall';p.vy=5.5;m.action='stride';
   }
 }
 if(p.mode==='fall'&&m?.action==='wing'&&p.ready&&p.vy<=0&&p.z>42&&p.stamina>.08&&p.y-floor(p.x,p.z)>.95){
   p.mode='glide';spend(p,.025);
 }
 if(p.mode==='glide'){
   if(!p.ready||m?.action!=='wing'||!p.stamina||p.z<=42)detach(p);
   else{
     p.progress=Math.min(1,p.progress+2.7*dt);spend(p,.053*dt);
     p.lift=p.mastery?thermal(p.x,p.y,p.z,false):0;
     p.vy+=(-1.96+.43*m.pitch+p.lift-p.vy)*(1-Math.exp(-13*dt));
   }
 }
 if(m)travel(p,m);
 const y=floor(p.x,p.z);
 if(p.mode==='walk'&&p.y-y>.45)p.mode='fall';
 if(p.mode==='fall')p.vy-=17*dt;
 p.y+=p.vy*dt;
 if(p.mode==='walk'||p.y<=y){
   detach(p);p.mode='walk';p.y=y;p.safe={x:p.x,z:p.z};
 }
}
