import * as T from 'three/webgpu';
import { BeastView, type SculptBone } from '../render/BeastView';
import type { BeastPose } from '../render/BeastSignals';
import type { RigInput } from '../render/SoldierRig';
import type { CharacterRig } from '../render/creatures/CharacterRig';
import { beastTorso } from '../render/creatures/Beasts';
import { loft, ring, type V3 } from '../render/creatures/Sculpt';
import type { Soldier } from '../sim/Soldier';
import { Vehicle } from '../sim/Vehicle';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';

const scale=.275,leather=0x472923,trim=0xf0b94f,blanket=0xa83031;
const up=new T.Vector3(0,1,0);

// Keep the wolf's silhouette and face. Replace the dorsal crystals with a
// clear back and the two broad shoulder plates with a leather harness.
const packWolf:SculptBone=(a,bone,base)=>{
  if(bone==='Torso')beastTorso(a,'frostfang',true);
  else if(bone.endsWith(' plate')){
    const side=bone==='Left plate'?1:-1;
    a.prim(UNIT.ico1,-side*.18,0,-.19,.94,2.33,.98,leather,-.17);
    a.prim(UNIT.cyl,side*.26,.09,-.22,.76,.18,.76,trim,0,0,Math.PI/2);
    a.prim(UNIT.ico1,side*.35,.09,-.22,.26,.54,.54,blanket);
  } else base();
};

/** Draw around the same metre-space socket as the rider. The two short
 * stirrup boards and the grip ends coincide with the production IK goals. */
function tack() {
  const a=new GeoAcc();
  const skirt=(z:number,w:number,top:number)=>Array.from({length:17},(_,i):V3=>{
    const angle=(i-8)*.206;
    return [Math.sin(angle)*w,top-.368*(1-Math.cos(angle)),z];
  });
  loft(a,[skirt(-.413,.392,.455),skirt(-.24,.366,.406),skirt(.19,.351,.392),skirt(.425,.397,.404)],
    blanket,{open:true});
  for(const z of [-.4,.41]){
    const h=z<0?.463:.411;
    loft(a,[skirt(z-.015,.402,h),skirt(z+.015,.402,h)],trim,{open:true});
  }
  const seat=(z:number,y:number,w:number)=>ring('z',[0,y,z],w,.06,10);
  loft(a,[seat(-.279,.48,.111),seat(-.157,.42,.168),seat(.076,.392,.193),seat(.217,.487,.208)],
    (p,n)=>n.y>.25?0x895136:leather,{capStart:true,capEnd:true});
  for(const sign of [-1,1]){
    a.box(sign*.415,.016,-.24,.14,.026,.19,trim);
    a.box(sign*.406,.18,-.239,.038,.355,.055,leather,0,0,sign*.29);
    a.prim(UNIT.cyl6,sign*.18,.83,-.42,.041,.158,.041,leather,0,0,Math.PI/2);
    a.prim(UNIT.ico1,sign*.256,.83,-.42,.054,.056,.054,trim);
    a.box(sign*.31,.13,.263,.156,.216,.22,leather,0,0,sign*.09);
    a.box(sign*.32,.172,.263,.17,.08,.229,0x90562e,0,0,sign*.09);
    a.box(sign*.406,.164,.263,.017,.057,.06,trim);
  }
  const saddle=new T.Mesh(a.build(),sharedMat);
  saddle.name='Pack saddle';
  saddle.castShadow=true;
  saddle.position.set(0,2.38-.5/scale,.87);
  saddle.scale.setScalar(1/scale);
  return saddle;
}

/** Isolated studio treadmill. No match, spawn, vehicle list or campaign is
 * modified. An existing wide, straddling seat supplies the limb constraints. */
export class CreatureRide {
  private readonly wolf:BeastPose={
    id:'frostfang',rigScale:scale,pos:new T.Vector3(),target:new T.Vector3(),
    armor:[1,1,1],yaw:0,speed:0,phase:1,state:'roam',attack:'pounce',progress:0,
  };
  private readonly mount:BeastView;
  private readonly seat=new Vehicle(-1,{type:'atv',team:0,x:0,z:0,yaw:0});
  private readonly saddle=tack();
  private readonly head:T.Object3D;
  private readonly reins:T.Mesh[]=[];
  private readonly start=new T.Vector3();
  private readonly end=new T.Vector3();
  private readonly bend=new T.Vector3();
  private readonly axis=new T.Vector3();
  private elapsed=0;
  get distance() { return -this.wolf.pos.z; }
  constructor(scene:T.Scene) {
    this.mount=new BeastView(scene,null,this.wolf,packWolf);
    this.mount.root.name='Pack wolf';
    this.mount.root.getObjectByName('Torso')!.add(this.saddle);
    this.head=this.mount.root.getObjectByName('Head')!;
    for(let i=0;i<4;i++) {
      const link=new T.Mesh(new GeoAcc().prim(UNIT.cyl6,0,0,0,.018,1,.018,leather).build(),sharedMat);
      link.name='Rein';
      this.saddle.add(link);
      this.reins.push(link);
    }
  }
  private link(mesh:T.Mesh,a:T.Vector3,b:T.Vector3) {
    mesh.position.lerpVectors(a,b,.5);
    mesh.scale.y=this.axis.subVectors(b,a).length();
    mesh.quaternion.setFromUnitVectors(up,this.axis.normalize());
  }
  update(dt:number,s:Soldier,rig:CharacterRig,I:RigInput) {
    // Integrate the changing trot speed before evaluating the paw locks.
    // Only then centre the rendered animal in the studio.
    const before=this.elapsed,t=this.elapsed+=dt;
    const distance=1.58*dt-.68*(Math.sin(t)-Math.sin(before));
    this.wolf.speed=dt>0?distance/dt:1.58-.68*Math.cos(t);
    this.wolf.pos.z-=distance;
    this.mount.update(dt);
    this.mount.root.position.set(0,0,0);
    this.saddle.getWorldPosition(s.pos);
    this.saddle.getWorldQuaternion(rig.root.quaternion);
    rig.root.position.copy(s.pos);
    this.seat.pos.copy(s.pos);
    this.seat.seats[0]=s;
    this.seat.speed=this.wolf.speed;
    s.vehicle=this.seat;
    s.seat=0;
    s.yaw=rig.root.rotation.y;
    s.pitch=-rig.root.rotation.x;
    s.speed=I.move=0;
    s.gait.step(s,dt,0,0,0);
    I.seated=1;
    for(let i=0;i<2;i++){
      const sign=i?1:-1;
      this.start.set(sign*.18,.83,-.42);
      this.end.set(sign*1.26,-.1,-.83);
      this.saddle.worldToLocal(this.head.localToWorld(this.end));
      this.bend.lerpVectors(this.start,this.end,.56);
      this.bend.y-=.061;
      this.bend.x+=sign*.094;
      this.link(this.reins[2*i],this.start,this.bend);
      this.link(this.reins[2*i+1],this.bend,this.end);
    }
  }
  dispose() {
    const rider=this.seat.driver;
    if(rider?.vehicle===this.seat){rider.vehicle=null;rider.seat=-1;}
    this.seat.seats[0]=null;
    this.mount.dispose();
  }
}
