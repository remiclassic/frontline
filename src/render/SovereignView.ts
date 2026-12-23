import * as T from 'three/webgpu';
import { DEFAULT_LOOK } from '../core/Career';
import { undeadLook } from '../core/HollowNight';
import { clamp, damp, lerp, smoothstep, TAU } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { SovereignFight } from '../sim/SovereignFight';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';
import { FieldCape } from './creatures/FieldCape';
import { FIGURE } from './creatures/Figure';
import { GraveAura } from './creatures/GraveAura';
import { CUT } from './creatures/Limbs';
import { Paw } from './creatures/Paw';
import { characterKit } from './creatures/Species';
import { tailJoint } from './creatures/Tails';
import { EarMotion } from './creatures/EarMotion';
import { TailClearance } from './creatures/TailClearance';
import type { SoundCues } from '../audio/SoundCues';
import { TailMotion } from './creatures/TailMotion';

const shape=FIGURE.fox;
const flame={cinder:0xff851c,crown:0xff2949,summon:0xac5aff};

function piece(parent:T.Object3D,g:T.BufferGeometry,name:string){
  const part=new T.Mesh(g,sharedMat);
  part.name=name;
  part.castShadow=true;
  parent.add(part);
  return part;
}

// The inset enamel is painted above white. Lift just those faces out of
// the moonlight pass so the eyes and heart shine down a dark street.
function firelight(part:T.Mesh){
  const {color,position}=part.geometry.attributes;
  const points:number[]=[],colors:number[]=[];
  for(let i=0;i<color.count;i+=3){
    if(color.getX(i)<1.7)continue;
    for(let k=i;k<i+3;k++){
      points.push(position.getX(k),position.getY(k),position.getZ(k));
      colors.push(color.getX(k),color.getY(k),color.getZ(k));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  part.add(mesh);
  return mesh;
}

// A faceted ember and its orbiting sparks share one buffer for both hands.
function focus(){
  const a=new GeoAcc();
  const crystal=(x:number,y:number,z:number,w:number,h:number)=>{
    const start=a.vertexCount;
    a.prim(UNIT.cone4,x,y+h*.25,z,w,h*.5,w,0xffffff);
    a.prim(UNIT.cone4,x,y-h*.25,z,w,h*.5,w,0xffffff,Math.PI);
    for(let i=start*3;i<a.col.length;i+=3){
      const brightness=.85+.57*a.nor[i]+.42*a.nor[i+1]+.98*Number(a.pos[i+1]>y);
      a.col[i]=a.col[i+1]=a.col[i+2]=brightness;
    }
  };
  crystal(0,0,0,.148,.242);
  for(let i=0;i<8;i++){
    const angle=i*TAU/8;
    crystal(.135*Math.sin(angle),i%2?.034:-.034,.135*Math.cos(angle),.035,i%2?.061:.099);
  }
  return new T.Mesh(a.build(),new T.MeshBasicMaterial({toneMapped:false,vertexColors:true}));
}

/** The prize's own ceremonial armour. The Sovereign floats above the street,
 * leaving both hands free to telegraph a spell before its ground marks fire. */
export class SovereignView extends T.Group {
  private readonly kit=characterKit('fox',0,'nwc',false,undeadLook(DEFAULT_LOOK,'graveking'));
  private readonly hips=new T.Group();
  private readonly body=piece(this.hips,this.kit.torso,'Sovereign mantle');
  private readonly head=piece(this.body,this.kit.head,'Sovereign skull');
  private readonly eyes=firelight(this.head);
  private readonly heart=firelight(this.body);
  private readonly aura=new GraveAura(0);
  private readonly outer=this.aura.halo.clone();
  private readonly spark=focus();
  private readonly tail:T.Mesh[]=[];
  private readonly ears:T.Mesh[]=[];
  private readonly listening=new EarMotion(0);
  private readonly tailMotion:TailMotion;
  private readonly clearance:TailClearance;
  private readonly yoke=piece(this.body,this.kit.cape[0],'Royal train');
  private readonly cloth=new FieldCape(this.kit.cape,this.kit.capeDrop);
  private readonly limbs=[-1,1].map(side=>{
    const arm=piece(this.body,this.kit.upperArm,'Sovereign arm');
    const fore=piece(arm,this.kit.foreArm,'Sovereign bracer');
    const paw=new Paw(side,fore,shape.fore,CUT.fox.glove[2],0xead3a9);
    const orb=this.spark.clone();
    arm.position.set(side*shape.shoulder,.47*shape.torso,-.017);
    fore.position.y=-shape.arm;
    orb.position.y=-shape.fore-.158;
    fore.add(orb);
    const thigh=piece(this.hips,this.kit.thigh,'Sovereign thigh');
    const shin=piece(thigh,this.kit.shin,'Sovereign greave');
    const boot=piece(shin,this.kit.boot,'Sovereign boot');
    thigh.position.x=side*shape.hip;
    shin.position.y=-shape.thigh;
    boot.position.y=-shape.shin-.032;
    return {side,arm,fore,paw,orb,thigh,shin,boot};
  });
  private lift=0;
  private bow=0;

  constructor(){
    super();
    this.name='Grave Sovereign';
    this.scale.setScalar(1.5);
    this.add(this.hips);
    const kit=this.kit;
    this.head.position.y=kit.headY*shape.torso;
    this.head.scale.setScalar(kit.headScale);
    kit.ears.forEach((g,i)=>{
      const ear=piece(this.head,g,'Sovereign ear'),side=i?-1:1;
      ear.position.set(kit.earPos[0]*side,kit.earPos[1],kit.earPos[2]);
      ear.scale.set(...kit.earScale);
      this.ears.push(ear);
    });
    kit.tail.forEach((g,i)=>{
      const brush=piece(i?this.tail[i-1]:this.hips,g,'Sovereign brush');
      if(i)brush.position.set(...tailJoint('fox',i-1));
      else brush.position.z=.113;
      this.tail.push(brush);
    });
    this.tailMotion=new TailMotion(this.tail,'fox',0);
    this.clearance=new TailClearance(this.tail[0]);
    this.yoke.position.set(...kit.capePos);
    this.cloth.mesh.position.set(...kit.capeJoint);
    this.yoke.add(this.cloth.mesh);
    this.aura.position.y=this.head.position.y+.173;
    this.outer.material=this.aura.halo.material.clone();
    this.outer.material.color.setRGB(1.8,.18,.25);
    this.outer.material.opacity=.77;
    this.outer.position.z+=.036;
    this.aura.add(this.outer);
    this.body.add(this.aura);
  }

  pose(s:Soldier,dt:number,time:number,boss:SovereignFight,reduced:boolean,sounds?:SoundCues){
    const dead=s.state!=='alive', cast=dead?undefined:boss.cast;
    const t=reduced?0:time,breath=Math.sin(2.1*t);
    const move=dead?0:Math.min(1,s.speed/4);
    const fall=dead?smoothstep(.09,.79,s.deadT):0;
    const rage=!dead&&boss.enraged;
    const charge=cast?1-cast.remaining/cast.duration:0;
    const lift=this.lift=damp(this.lift,cast?1:0,cast?8:14,dt);
    const bow=this.bow=damp(this.bow,boss.exposed>0&&!dead?1:0,11,dt);
    const hurt=dead||reduced?0:1-smoothstep(0,.22,time-s.impactAt);
    const prep=dead||!s.windup?0:smoothstep(0,.68,1-s.windup);
    const swing=dead?0:smoothstep(0,.34,s.zombieStrike);
    // A floating pelvis keeps the eyes and heart at their combat heights
    // through the three casting poses. On death the crown tips backwards.
    this.hips.position.y=lerp(.981+.023*breath+.063*lift-.075*bow,.235,fall)
      -(dead?smoothstep(1.7,3.2,s.deadT)*.93:0);
    this.hips.rotation.x=fall*1.53;
    this.body.rotation.set(-.12*move-.18*bow+.067*hurt-.18*swing+.08*prep,
      .32*(prep-swing),.024*breath,'YXZ');
    this.head.rotation.set(-.096+.07*move-.31*bow+.17*lift,-.14*(prep-swing),.055*breath);
    const free=reduced?0:1-fall;
    this.listening.step(s,this.head,time,dt,sounds,.18,1-move,s.gait.turnRate,!dead&&!reduced);
    for(let i=0;i<this.ears.length;i++){
      const ear=this.ears[i],side=i?-1:1;
      ear.rotation.set(-.39,side*.28,-side*.56,'YXZ');
      this.listening.apply(ear,i,.75);
    }
    this.tailMotion.drive.set(clamp(-.09*s.gait.turnRate,-.5,.5)+.23*(swing-prep),-.18*lift+.1*bow,move);
    const brush=this.tailMotion.step(time,dt,'fox',free,0);
    this.tail[0].rotation.set(-.26*move+brush.y*free,.96+.75*brush.x*free,0,'YXZ');
    this.tailMotion.bend(free,0);
    this.yoke.rotation.set(-.65-.19*move+.46*fall,0,-.06);
    this.cloth.mesh.rotation.x=.6-.31*lift-.42*fall;
    this.cloth.target.set(.2*breath,.32*lift,.53*move+.23);
    this.cloth.step(dt,1);
    this.cloth.pose(t*5,reduced?0:.4+.42*move+.58*lift,1-fall,this.clearance);

    // Cinderfall reaches skyward, Hollow Crown opens wide, and Grave Call
    // pulls both fists up from the ground. The ward breaks into a deep bow.
    const cinder=cast?.kind==='cinder', crown=cast?.kind==='crown';
    const follow=dt>0?1-Math.exp(-25*dt):1;
    if(cast)this.spark.material.color.setHex(flame[cast.kind]).multiplyScalar(1.5+charge);
    for(const {side,arm,fore,paw,orb,thigh,shin,boot} of this.limbs){
      const heavy=side>0?1:.47;
      const raise=cinder?1.96+charge*.5:crown?1.52:.45+charge*1.27;
      const reach=.21+.18*move+heavy*(1.84*prep+1.09*swing)-.32*bow;
      arm.rotation.set(lerp(arm.rotation.x,lerp(lerp(reach,raise,lift),-.19,fall),follow),
        lerp(arm.rotation.y,-side*(lerp(.28,crown?1.24:cinder?.71:.83,lift)-swing*.57),follow),
        side*(.26+.48*fall),'YXZ');
      const curl=lerp(.53+.12*breath+.76*prep-.48*swing-.48*bow,crown?.18:cinder?.32:.98,lift);
      fore.rotation.x=lerp(fore.rotation.x,curl,follow);
      paw.solve(arm,fore,this.body,undefined,0,dt,true);
      paw.grasp(1-lift);
      orb.visible=!!cast;
      orb.rotation.y=side*t*3.7;
      orb.scale.setScalar(lift*(.55+.64*charge));
      thigh.rotation.set(lerp(.24+side*.22-.25*move+.16*lift,.15,fall),0,side*.12);
      shin.rotation.x=lerp(-.42-side*.16-.09*move,-.27,fall);
      boot.rotation.x=-.21+.06*side;
    }

    this.heart.visible=this.eyes.visible=!dead;
    this.heart.material.color.setRGB(1+lift,1+2*lift,1+lift);
    this.aura.reduced=reduced;
    this.aura.step(time,s.kills,move,!dead||s.deadT<.54);
    this.aura.scale.setScalar(1.1+.13*lift-.2*bow+.49*fall);
    this.aura.halo.material.opacity=1-smoothstep(0,.54,dead?s.deadT:0);
    this.outer.visible=rage;
    this.outer.rotation.z=-t*.28;
    this.outer.scale.setScalar(1.36);
    if(bow>.5)this.aura.halo.material.color.setRGB(.28,2.5,5);
  }

  dispose(){
    this.aura.dispose();
    this.outer.material.dispose();
    this.cloth.mesh.geometry.dispose();
    for(const {paw} of this.limbs)paw.dispose();
    for(const light of [this.spark,this.heart,this.eyes]){
      light.geometry.dispose();
      light.material.dispose();
    }
    this.removeFromParent();
  }
}
