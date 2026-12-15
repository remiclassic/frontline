import { Mesh, type BufferGeometry, type Group } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { arsenalItem } from '../core/Arsenal';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';
import type { ActorBatch } from './ActorBatch';
import type { InteractionPose } from './InteractionPose';
import { FIGURE } from './creatures/Figure';
import { finish } from './creatures/Finish';
import type { CharacterId } from './creatures/Fox';

const leather=0x6b4226, edge=0x9e5630, dark=0x39232a, gold=0xd9a531;
const quarterTurn=Math.PI/2;
const blades=new Set(['briar','dirk','sabre','winterblade']);
type Mount='sling'|'holster'|'blade'|'haft';
const models=new WeakMap<BufferGeometry,BufferGeometry>();

// Bake the leather and hardware onto a copy in upright carry space. One
// batched part per slot, shared by everyone wearing the same model/finish.
function fitted(source:BufferGeometry, mount:Mount){
  const cached=models.get(source);
  if(cached)return cached;
  const g=source.clone(),a=new GeoAcc();
  function band(x:number,y:number,width:number,depth:number){
    a.box(x,y,-depth*.5-.028,width*.62,.041,.064,dark);
    a.box(x,y,0,width,.046,depth,leather);
    a.box(x,y+.019,0,width+.002,.006,depth+.002,edge);
    a.box(x,y-.019,0,width+.002,.005,depth+.002,dark);
    a.box(x,y,depth*.5,.034,.03,.005,edge);
    a.prim(UNIT.ico,x,y,depth*.5+.005,.019,.019,.012,gold);
  }
  if(mount==='holster'){
    g.rotateZ(quarterTurn).rotateX(-quarterTurn);
    a.box(-.048,-.045,-.055,.113,.073,.082,dark)
      .box(-.02,-.109,-.026,.104,.167,.037,dark)
      .box(-.02,-.124,.003,.092,.13,.066,leather)
      .box(-.02,-.177,.004,.093,.012,.067,gold)
      .box(-.02,-.052,.004,.102,.013,.072,edge);
    band(-.02,-.091,.105,.079);
  }else if(mount==='blade'){
    g.rotateY(-quarterTurn).rotateZ(Math.PI);
    g.computeBoundingBox();
    band(.002,-.093,.106,.062);
    if(g.boundingBox!.min.y<-.3)band(.01,-.272,.114,.057);
  }else if(mount==='haft'){
    g.rotateY(quarterTurn);
    band(0,.055,.069,.064);
    band(0,-.095,.067,.062);
  }else{
    g.rotateZ(-quarterTurn).rotateX(quarterTurn);
    band(0,-.11,.115,.083);
    band(.014,.207,.116,.09);
  }
  const straps=a.build();
  // ActorBatch may already have added its material channel to the hand model.
  if(g.hasAttribute('finish'))straps.setAttribute('finish',finish(a,'carry'));
  const whole=mergeGeometries([g,straps]);
  whole.computeBoundingBox();
  models.set(source,whole);
  return whole;
}

/** Visual equipment only. The animated hands, collision and inventory keep
 * using the original models and slots. Empty IDs retract individual mounts. */
export class CarriedWeapons {
  private readonly parts:Mesh[]=[];
  constructor(private spine:Group,private hips:Group,private character:CharacterId,
              private depth:number,private pose:InteractionPose,private rifle:BufferGeometry){}

  hide(){
    for(const part of this.parts)if(part)part.visible=false;
  }

  show(primary:string,secondary:string,melee:string,extra:string,batch?:ActorBatch){
    this.set(0,primary,batch);
    this.set(1,secondary,batch);
    this.set(2,melee,batch);
    this.set(3,extra,batch);
  }

  private set(slot:number,id:string,batch?:ActorBatch){
    let part=this.parts[slot];
    if(part?.userData.weapon===id){part.visible=true;return;}
    const source=id && this.pose.carriedModel(id,this.rifle);
    if(!source){
      if(part)part.visible=false;
      return;
    }
    const family=arsenalItem(id)?.family;
    const mount:Mount=family==='pistol'?'holster':family==='melee'?
      (blades.has(id)?'blade':'haft'):'sling';
    const geometry=fitted(source,mount);
    if(!part){
      part=this.parts[slot]=new Mesh(geometry,sharedMat);
      part.castShadow=true;
      batch?.adopt(part);
    }
    part.geometry=geometry;
    part.visible=true;
    part.userData.weapon=id;
    part.name='Stowed · '+id;
    const parent=mount==='holster'?this.hips:this.spine;
    if(part.parent!==parent)parent.add(part);
    const {torso,shoulder,hip}=FIGURE[this.character];
    if(mount==='holster'){
      // The fox wears a left-hand mantle and the owl a full cloak.
      // The other six characters drape a sash over the right hip.
      const left=this.character!=='fox'&&this.character!=='owl';
      part.scale.setScalar(torso*1.1);
      part.position.set(left?-hip-.114:hip+.139,.122*torso,left?.111:.165);
      part.rotation.set(.025,left?-1.91:.21,.22,'YXZ');
      return;
    }
    // Keep the centre of the cape free. Larger packs push the upper
    // fastenings out, so their slings need less rake towards the tail.
    const mantle=this.character==='fox'||this.character==='owl';
    const back=Math.max(mantle?.258:.226,this.depth+.052);
    const rake=Math.max(.06,(mantle?.41:.31)-(back-.258)*2);
    // A temporary field pickup rides outside the melee strap on the left.
    const side=slot===0?1:-1, outer=slot===3;
    // The squirrel's upright tail curls over its left shoulder. Keep the
    // long edge beside the curl instead of running through its centre.
    const curl=this.character==='squirrel'&&slot===2;
    part.rotation.set(curl?-.1:-rake,0,-side*(curl?.06:outer?.22:.31),'XYZ');
    part.position.set(side*(shoulder*.91+(outer?.112:curl?.074:0)),.495*torso,curl?.185:back+(outer?.072:0));
    if(mount==='sling'){
      const bounds=geometry.boundingBox!;
      const length=bounds.max.y-bounds.min.y;
      part.scale.setScalar(torso*Math.min(1.08,(outer?.8:.97)/length));
      part.translateY(-bounds.min.y*part.scale.y-Math.min(.45*torso,part.scale.y*length*.54));
    }else if(mount==='blade'){
      part.scale.setScalar(torso*1.12);
      part.translateY(.119*torso);
    }else{
      part.scale.setScalar(torso*1.06);
      part.translateY(-.138*torso);
    }
  }
}
