import * as THREE from 'three/webgpu';
import type { Match } from '../sim/Match';

// A bent, tapering flame with a bright lower core and a thin red tip.
// All fires, including the tongues along roof ridges, share one draw.
function flame() {
  const positions:number[]=[], colors:number[]=[], indices:number[]=[];
  const tint=new THREE.Color();
  for(const [level,[y,r,x,color]] of [
    [0,.15,0,0xf25212],[.18,.33,.035,0xffed79],[.45,.205,-.06,0xff9d16],
    [.72,.12,.045,0xff4a0e],[1,0,.19,0xc82a09],
  ].entries()){
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      positions.push(x+r*Math.sin(a),y,r*Math.cos(a));
      tint.setHex(color).multiplyScalar(j%2?1.12:.94);
      colors.push(tint.r,tint.g,tint.b);
      const i=level*6+j,next=level*6+(j+1)%6;
      if(level)indices.push(i-6,next-6,i,i,next-6,next);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  return g;
}

/** Near the camera the flame curls and flickers. Distant fires retain
 * just their silhouette and a plume from the ambient particle pool. */
export class BuildingFire {
  private mesh=new THREE.InstancedMesh(flame(),new THREE.MeshBasicMaterial({vertexColors:true}),320);
  private mat=new THREE.Matrix4();
  private up=new THREE.Vector3(0,1,0);
  private q=new THREE.Quaternion();
  private p=new THREE.Vector3();
  private scale=new THREE.Vector3();
  constructor(scene:THREE.Scene) {
    this.mesh.name='Burning cover';
    this.mesh.count=0;
    this.mesh.frustumCulled=false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
  }
  clear(){this.mesh.count=0;}

  private tongue(x:number,y:number,z:number,size:number,phase:number) {
    const mesh=this.mesh;
    if(mesh.count>=mesh.instanceMatrix.count)return;
    const flicker=Math.sin(phase)*.19+Math.cos(2.7*phase)*.10;
    this.p.set(x,y,z);
    this.q.setFromAxisAngle(this.up,Math.cos(phase*.47)*1.75);
    this.scale.set(size*(.84-flicker*.7),size*(1.07+flicker),size*.79);
    mesh.setMatrixAt(mesh.count++,this.mat.compose(this.p,this.q,this.scale));
  }

  update(m:Match|null,eye:THREE.Vector3,quiet:boolean) {
    this.clear();
    if(!m?.destruction)return;
    const clock=m.time*(quiet?2.5:9);
    for(const f of m.destruction.fires.values()){
      const b=f.target,dx=f.x-eye.x,dz=f.z-eye.z,d2=dx*dx+dz*dz;
      if(d2>170*170)continue;
      const fade=Math.min(1,f.life*1.7);
      const large='solids' in b;
      const size=fade*(large?1.6:.8);
      const phase=clock+b.id*3.81;
      const near=d2<65*65;
      for(let j=0;j<(near?5:2);j++){
        const a=j*2.4;
        this.tongue(f.x+Math.cos(a)*size*.28,f.y-.34,f.z+Math.sin(a)*size*.28,
          size*(j%2?.73:1),phase+a);
      }
      if(!large)continue;
      const tower=b.kind==='tower',count=near?11:5;
      const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
      for(let i=0;i<count;i++){
        // Follow the ridge, sinking the roots into each roof slope.
        const u=.23*b.w*Math.sin(i*2.4),v=b.d*(i/(count-1)-.5)*.98;
        const y=b.y+b.h-.32-Math.abs(u)*.49;
        this.tongue(b.x+c*u+s*v,y,b.z-s*u+c*v,
          (tower?1.9:2.3)*(.94+.29*Math.sin(i*5.3)+b.stage*.16)*fade,phase+i*2.72);
      }
    }
    if(this.mesh.count)this.mesh.instanceMatrix.needsUpdate=true;
  }
}
