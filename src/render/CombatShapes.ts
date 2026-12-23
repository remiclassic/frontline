import * as THREE from 'three/webgpu';
import { TAU } from '../core/math';

export type CombatShape = 'star' | 'ring' | 'slash';

type Point = [x:number,y:number];

/** Flat, hand-shaped silhouettes. The darker outer ribbon gives a readable
 * edge on both snow and shaded stone, including render modes without bloom. */
function ink() {
  const positions:number[]=[];
  const colors:number[]=[];
  return {
    triangle(a:Point,b:Point,c:Point,tone:number) {
      for(const [x,y] of [a,b,c]) {
        positions.push(x,y,0);
        colors.push(tone,tone,tone);
      }
    },
    geometry() {
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      return g;
    }
  };
}

const polar=(a:number,r:number):Point=>[Math.cos(a)*r,Math.sin(a)*r];

export function flashStar() {
  const art=ink(), core:Point=[0,0];
  const tips=[.48,.29,.42,.24,.51,.30];
  for(let i=0;i<tips.length;i++) {
    const a=i*TAU/tips.length;
    const l=polar(a-.23,.145), r=polar(a+.23,.145), tip=polar(a,tips[i]);
    art.triangle(core,l,tip,.54);
    art.triangle(core,tip,r,.54);
    art.triangle(polar(a+Math.PI,.047),polar(a-.29,.091),polar(a,tips[i]*.81),1.4);
    art.triangle(polar(a+Math.PI,.047),polar(a,tips[i]*.81),polar(a+.29,.091),1.03);
  }
  return art.geometry();
}

function brushArc(spans:ReadonlyArray<readonly [start:number,end:number,width:number]>) {
  const art=ink();
  for(const [start,end,width] of spans) {
    const divisions=Math.ceil((end-start)*5);
    for(let i=0;i<divisions;i++) {
      const t=i/divisions, u=(i+1)/divisions, a=start+(end-start)*t,b=start+(end-start)*u;
      const thickness=(f:number)=>width*Math.pow(Math.sin(Math.PI*f),.7);
      const rim=(angle:number,f:number)=>polar(angle,1-thickness(f)*.78);
      const tip=(angle:number,f:number)=>polar(angle,1-thickness(f));
      const pa=polar(a,1), pb=polar(b,1), ra=rim(a,t), rb=rim(b,u), ia=tip(a,t), ib=tip(b,u);
      art.triangle(pa,pb,rb,1.13);
      art.triangle(pa,rb,ra,1.13);
      art.triangle(ra,rb,ib,.41);
      art.triangle(ra,ib,ia,.41);
    }
  }
  return art.geometry();
}

const lettering:Record<CombatShape,()=>THREE.BufferGeometry>={
  star:flashStar,
  ring:()=>brushArc([[.14,1.98,.16],[2.14,4,.13],[4.21,6.14,.15]]),
  slash:()=>brushArc([[-1.16,1.48,.23],[1.63,2.16,.079]])
};

interface Stroke {
  life:number; left:number; size:number; turn:number; reduced:boolean;
  position:THREE.Vector3; axis:THREE.Vector3; color:THREE.Color;
}

class ShapePool {
  readonly mesh:THREE.InstancedMesh;
  readonly entries:Stroke[];
  private next=0;

  constructor(scene:THREE.Scene,kind:CombatShape) {
    const capacity=kind==='star'?100:kind==='ring'?72:36;
    const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    this.mesh=new THREE.InstancedMesh(lettering[kind](),material,capacity);
    this.mesh.name=`Combat ${kind} accents`;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(capacity-1,new THREE.Color(0xffffff));
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled=false;
    this.mesh.count=0;
    this.mesh.visible=false;
    this.entries=Array.from({length:capacity},()=>({
      life:0,left:0,size:0,turn:0,reduced:false,position:new THREE.Vector3(),
      axis:new THREE.Vector3(),color:new THREE.Color(),
    }));
    scene.add(this.mesh);
  }

  take() {
    const entry=this.entries[this.next];
    this.next=(this.next+1)%this.entries.length;
    return entry;
  }
}

/** Short, instanced effects with their own budget, so large bursts cannot
 * evict smoke, footwork particles or the core shot feedback. */
export class CombatShapes {
  private readonly pools:Record<CombatShape,ShapePool>;
  private readonly z=new THREE.Vector3(0,0,1);
  private readonly matrix=new THREE.Matrix4();
  private readonly rotation=new THREE.Quaternion();
  private readonly cameraRotation=new THREE.Quaternion();
  private readonly twist=new THREE.Quaternion();
  private readonly scale=new THREE.Vector3();
  private readonly color=new THREE.Color();

  constructor(scene:THREE.Scene) {
    this.pools={star:new ShapePool(scene,'star'),ring:new ShapePool(scene,'ring'),slash:new ShapePool(scene,'slash')};
  }

  show(kind:CombatShape,x:number,y:number,z:number,size:number,color:number,nx:number,ny:number,nz:number,reduced:boolean) {
    const entry=this.pools[kind].take();
    entry.position.set(x,y,z);
    entry.axis.set(nx,ny,nz).normalize();
    entry.color.setHex(color);
    entry.size=size;
    entry.turn=Math.random()*TAU;
    entry.reduced=reduced;
    entry.life=entry.left=kind==='ring'?.43:kind==='slash'?.24:.16;
  }

  clear() {
    for(const {mesh,entries} of Object.values(this.pools)) {
      mesh.count=0;
      mesh.visible=false;
      for(const entry of entries)entry.left=0;
    }
  }

  update(dt:number,camera:THREE.Camera) {
    camera.getWorldQuaternion(this.cameraRotation);
    for(const kind of ['star','ring','slash'] as const) {
      const {mesh,entries}=this.pools[kind];
      let count=0;
      for(const entry of entries) {
        if(entry.left<=0)continue;
        const age=1-entry.left/entry.life;
        entry.left-=dt;
        const stay=1-THREE.MathUtils.smoothstep(age,.46,.985);
        const drift=1-(1-age)*(1-age);
        const softness=entry.reduced?.66:1;
        const size=entry.size*softness*(kind==='star'?(1.05-age*.53)*stay:.38+.62*drift);
        if(entry.axis.lengthSq()>.5)this.rotation.setFromUnitVectors(this.z,entry.axis);
        else this.rotation.copy(this.cameraRotation);
        this.twist.setFromAxisAngle(this.z,entry.turn+(entry.reduced?0:age*(kind==='slash'?1.22:.26)));
        this.rotation.multiply(this.twist);
        const shrink=kind==='star'?1:Math.max(.06,stay);
        this.matrix.compose(entry.position,this.rotation,this.scale.set(size*shrink,size*shrink,size));
        mesh.setMatrixAt(count,this.matrix);
        mesh.setColorAt(count++,this.color.copy(entry.color).multiplyScalar((.55+.57*stay)*(entry.reduced?.77:1)));
      }
      mesh.count=count;
      mesh.visible=count>0;
      if(count) {
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor!.needsUpdate=true;
      }
    }
  }
}
