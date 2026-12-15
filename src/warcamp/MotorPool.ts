import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { TEAMS } from '../config';
import { cosmetic, COSMETICS, needText } from '../core/Career';
import { hunterLook } from '../core/Hunts';
import { clamp,damp } from '../core/math';
import { drillById } from '../core/Training';
import { Vehicle, VEHICLE_SPECS, type Transport, type VehicleType } from '../sim/Vehicle';
import { VehicleView } from '../render/Views';
import { GeoAcc, UNIT, release, sharedMat, recolor } from '../world/Geo';
import { button,grid } from './Guide';
import type { Walker } from './Walker';

const vehicles:[VehicleType,Transport][]=[
  ...Object.keys(VEHICLE_SPECS).map(type=>[type,'standard'] as [VehicleType,Transport]),
  ...(['recovery','amphibian','sidecar','plane','airship','train'] as Transport[]).map(variant=>['rover',variant] as [VehicleType,Transport])
];
const route=[[55,-16],[67,-25],[76,-13],[72,7],[75,20],[61,24],[55,10]];
const obstacles=[[62,-14],[70,-8],[63,0],[59,16],[68,17],[77,2]];
const recordKey='frontline.warcamp.driving.v1';
const maxIndex=vehicles.length-1;
function makeVehicle(index:number) {
  const [type,variant]=vehicles[index];
  return new Vehicle(800,{team:0,x:55,z:10,yaw:0,type},variant);
}

// Same handling constants as Match, on a closed, level course without damage or supplies.
export function drive(v:Vehicle,dt:number,x:number,z:number,brake:boolean) {
  const sp=v.spec;
  const accel=sp.accel*dt;
  v.braking=brake;
  v.throttle=brake?0:z;
  if(brake)v.speed-=clamp(v.speed,-accel*2.4,accel*2.4);
  else if(z>0)v.speed+=accel*z*(v.speed<0?2.2:1);
  else if(z<0)v.speed+=accel*z*(v.speed>0?2.4:.7);
  else v.speed=damp(v.speed,0,.9,dt);
  v.speed=clamp(v.speed,-sp.maxSpeed*.4,sp.maxSpeed);
  v.steer=damp(v.steer,-x,6,dt);
  v.yaw+=v.steer*sp.turn*clamp(v.speed/4,-1,1)*dt*(1-.35*Math.abs(v.speed)/sp.maxSpeed);
  const sx=Math.sin(v.yaw),sz=Math.cos(v.yaw),p=v.pos;
  p.x-=sx*v.speed*dt;p.z-=sz*v.speed*dt;
  let hit=false;
  for(const end of [-1,0,1]){
    const cx=p.x+sx*sp.hz*.59*end,cz=p.z+sz*sp.hz*.59*end;
    const dx=clamp(cx,47+sp.hx,82-sp.hx)-cx,dz=clamp(cz,-34+sp.hx,31-sp.hx)-cz;
    if(dx||dz){p.x+=dx;p.z+=dz;hit=true}
    for(const [a,b] of obstacles) {
      const d=Math.hypot(cx-a,cz-b);
      if(d<1.2+sp.hx){
        const push=(1.21+sp.hx-d)/Math.max(.001,d);
        p.x+=(cx-a)*push;p.z+=(cz-b)*push;hit=true;
      }
    }
  }
  if(hit)v.speed*=-.16;
  v.wheelSpin+=v.speed*dt*2;
}

function course() {
  const a=new GeoAcc();
  const oak=0x744225,yellow=0xffca51,white=0xfff7d6;
  for(const x of [47,82])for(let i=0;i<26;i++){
    a.box(x,.47,-32.75+i*2.5,.28,.46,2.5,i%2?oak:yellow);
    a.box(x,.45,-34+i*2.5,.3,.9,.26,oak);
  }
  for(const z of [-34,31])for(let i=0;i<14;i++){
    a.box(48.25+i*2.5,.47,z,2.5,.46,.28,i%2?oak:yellow);
    a.box(47+i*2.5,.45,z,.26,.9,.3,oak);
  }
  for(const [x,z] of obstacles) {
    for(const [i,c] of [oak,white,oak,white].entries())a.prim(UNIT.cyl,x,.16+i*.32,z,2.4,.32,2.4,c);
  }
  for(let i=0;i<route.length;i++){
    const [x,z]=route[(i+route.length-1)%route.length],[dx,dz]=[route[i][0]-x,route[i][1]-z];
    const n=Math.ceil(Math.hypot(dx,dz)/2.6);
    for(let j=0;j<n;j++)a.box(x+dx*j/n,.036,z+dz*j/n,.24,.032,1.27,yellow,0,Math.atan2(dx,dz));
    for(const s of [-1,1])a.box(55+3*s,.05,10,.17,.026,9,white);
  }
  return new THREE.Mesh(a.build(),sharedMat);
}
function gate() {
  const a=new GeoAcc();
  for(const side of [-1,1]) {
    a.box(4*side,2.5,0,.26,5,.26,0xa9662a);
    for(let i=0;i<4;i++)a.box(4*side,.65+i,0,.31,.44,.31,0xffdb5c);
    a.box(side*.55,5.1,0,1.6,.39,.32,0xffde68,0,0,side*.68);
  }
  a.box(0,4.6,0,8.25,.38,.22,0xbd3422);
  return new THREE.Mesh(a.build(),sharedMat);
}
function free(root:THREE.Object3D){
  root.removeFromParent();
  root.traverse(obj=>{if(obj instanceof THREE.Mesh)obj.geometry.dispose()});
  release(root);
}

export class MotorPool {
  private index=0;
  private paint:string;
  private model!:VehicleView;
  private track=course();
  private arch=gate();
  private parked=new VehicleView(makeVehicle(2));
  private next=0;
  private time=0;
  private result='';
  private first=false;
  active=false;
  get vehicle(){return this.active?this.model.v:null}
  get best(){
    try {
      const t=Number(localStorage.getItem(recordKey));
      return Number.isFinite(t)&&t>0?t:0;
    }catch{return 0}
  }
  constructor(private g:Game,private walker:Walker) {
    this.paint=hunterLook(g.career.data.look).vehicle;
    this.track.position.y=4;
    this.arch.visible=false;
    this.parked.root.position.set(38,4.06,12);
    g.gr.scene.add(this.track,this.arch,this.parked.root);
    this.setup();
  }
  private setup(){
    if(this.model)free(this.model.root);
    this.model=new VehicleView(makeVehicle(this.index));
    const root=this.model.root;
    const paint=cosmetic('vehicle',this.paint).colors??TEAMS[0].camo;
    if(paint)root.traverse(o=>{
      if(o instanceof THREE.Mesh&&o.material===sharedMat)o.geometry=recolor(o.geometry,paint,TEAMS[0].vehicle);
    });
    root.position.set(55,4,10);
    root.visible=this.model.v.spec.move==='ground'&&this.model.v.variant!=='train';
    this.g.gr.scene.add(root);
  }
  panel(){
    const {v,root}=this.model, c=cosmetic('vehicle',this.paint);
    const prev=this.index===0?maxIndex:this.index-1,next=(this.index+1)%vehicles.length;
    const drivable=v.spec.move==='ground'&&v.variant!=='train';
    const saved=this.g.career.data.look.vehicle===this.paint;
    const can=this.g.career.unlocked('vehicle',this.paint);
    const lesson=drillById(v.variant!=='standard'?'ride-'+v.variant:
      v.spec.move==='water'?'boat':v.spec.move==='air'?'helicopter':'driving');
    const body=grid(button('car:'+prev,'‹ Previous'),button('car:'+next,'Next ›'))+
      `<p>${this.index+1} / ${vehicles.length} · ${v.spec.seats} seats · ${Math.round(v.spec.maxSpeed*3.6)} km/h</p>`+
      (drivable?button('drive','Start course',this.best?'Best '+this.best.toFixed(2)+' s':'Seven gates & parking','play',true):'<p>Display only on the ground course.</p>')+
      button('drill:'+lesson.id,lesson.title+' lesson')+
      grid(button(v.variant==='standard'?'locker:garage:'+v.type:'locker:garage','Garage',
        v.variant==='standard'?'Systems & livery':'Fleet loadouts','battle'),
        button('locker:forge:vehicle','Vehicle parts','Craft vehicle gear','settings'))+
      '<h3>Paint · '+c.name+'</h3>'+grid(...COSMETICS.vehicle.items.map(item=>button('paint:'+item.id,item.name,
        this.g.career.data.look.vehicle===item.id?'Equipped':this.g.career.unlocked('vehicle',item.id)?'Available':'Preview · '+needText(item.need))))+
      (can&&!saved?button('paintSave','Apply paint','','custom',true):'');
    return {model:root,title:v.spec.name,body};
  }
  select(id:string,arg:string) {
    if(id==='car')this.index=clamp(Number(arg),0,maxIndex);
    if(id==='paint')this.paint=cosmetic('vehicle',arg).id;
    if(id==='paintSave')this.g.career.setLook('vehicle',this.paint);
    this.setup();
  }
  restorePaint(){
    const paint=hunterLook(this.g.career.data.look).vehicle;
    if(this.paint!==paint){
      this.paint=paint;
      this.setup();
    }
  }
  start() {
    if(!this.model.root.visible)return;
    this.first=this.walker.first;
    this.walker.poseFirst(false);
    this.walker.visible=false;
    this.active=true;
    this.reset();
  }
  reset(){
    if(!this.active)return;
    this.next=this.time=0;
    this.result='';
    this.model.v.reset();
    this.arch.visible=true;
    this.mark();
  }
  private mark(){
    const [x,z]=route[this.next],[a,b]=route[(this.next+route.length-1)%route.length];
    this.arch.position.set(x,4,z);
    this.arch.rotation.y=Math.atan2(x-a,z-b);
  }
  stop(){
    if(!this.active)return;
    this.active=this.arch.visible=false;
    this.walker.actor.soldier.vehicle=null;
    this.walker.actor.soldier.seat=-1;
    this.model.v.seats[0]=null;
    this.walker.visible=true;
    this.walker.teleport(43,-7,-Math.PI/2);
    this.walker.poseFirst(this.first);
    this.model.root.position.set(55,4,10);
    this.model.root.rotation.y=0;
  }
  tick(dt:number,x:number,z:number,brake:boolean){
    const {root,v,wheels}=this.model,cam=this.g.gr.camera,p=v.pos;
    if(!this.result){
      drive(v,dt,clamp(x,-1,1),clamp(z,-1,1),brake);
      if(this.time||Math.abs(v.speed)>.05)this.time+=dt;
      const [a,b]=route[this.next],last=this.next===route.length-1;
      if(Math.hypot(p.x-a,p.z-b)<(last?2.75:4.25)&&(!last||Math.abs(v.speed)<.65)){
        this.g.audio.uiClick();
        this.g.actionEffects?.reward(a,4.1,b,last?0xffdd98:0xbaf0d8,last?2.3:1.58,this.g.settings.data.reducedMotion);
        if(last){
          const best=!this.best||this.time<this.best;
          this.result=(best?'New best':'Finished')+' · '+this.time.toFixed(2)+' s';
          if(best)try{ localStorage.setItem(recordKey,JSON.stringify(this.time)) }catch{this.result+=' · Not saved'}
          this.arch.visible=false;
          v.speed=v.throttle=0;
        }else{this.next++;this.mark()}
      }
    }
    p.y=4;
    root.position.copy(p);
    root.rotation.y=v.yaw;
    this.walker.actor.drive(dt,v,root.position);
    for(const wheel of wheels)wheel.rotation.set(-v.wheelSpin,wheel.position.z<0?v.steer*.32:0,0,'YXZ');
    const s=Math.sin(v.yaw),c=Math.cos(v.yaw),back=v.spec.cam[0];
    cam.position.set(p.x+s*back,4+v.spec.cam[1]+2.1,p.z+c*back);
    cam.lookAt(p.x-s*4,4.65,p.z-c*4);
    const angle=Math.atan2(this.arch.position.x-p.x,p.z-this.arch.position.z)+v.yaw;
    const turn=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)%8+8)%8];
    const message=this.next===route.length-1?'Park between the lines':`Gate ${this.next+1} / ${route.length}`;
    return this.result || `${turn} ${message} · ${this.time.toFixed(1)} s · ${Math.round(v.speed*3.6)} km/h · ${this.g.touch?'Stick to drive':'WASD drive · Space brake · R reset'}`;
  }
  dispose(){
    this.stop();
    for(const root of [this.model.root,this.parked.root,this.track,this.arch])free(root);
  }
}
