import * as T from 'three/webgpu';
import { clamp, smoothstep } from '../core/math';
import type { Match } from '../sim/Match';
import { herdMoves, type Animal } from '../sim/Valley';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import { beastEyes, beastHead, beastJaw, beastTorso } from './creatures/Beasts';
import { scoopPose } from './DirtClodView';

const { ico,ico1,cone }=UNIT;

// A three-point silhouette and a gold ridge distinguish a leader even from behind.
function crest(){
  const g=new GeoAcc();
  for(const s of [-1,0,1]){
    const high=s===0;
    g.prim(ico1,s*.63,.99,-.42,1.32,.95,1.23,0x97391f);
    g.prim(cone,s*1.09,1.69,-.55,1.07,high?3.05:2.37,.92,0xffc649,.11,0,-s*.51);
    g.prim(ico,s*.94,1.13,-.89,.67,.74,.42,0xffeb89);
  }
  return g;
}

function shade(){
  const g=new T.CircleGeometry(1,14).rotateX(-Math.PI/2);
  const colors=new Float32Array(g.attributes.position.count*4).fill(1);
  for(let i=7;i<colors.length;i+=4)colors[i]=0;
  return g.setAttribute('color',new T.BufferAttribute(colors,4));
}

/** Shared geometry across the whole herd. Motion is sampled from match time so
 * pausing, culling another animal and changing framerate never advance a fall. */
export class ValleyHerdView {
  private body:T.InstancedMesh;
  private head:T.InstancedMesh;
  private jaw:T.InstancedMesh;
  private eyes:T.InstancedMesh;
  private crown:T.InstancedMesh;
  private thigh:T.InstancedMesh;
  private shin:T.InstancedMesh;
  private shadow:T.InstancedMesh;
  private arrows:T.InstancedMesh;
  private batches:T.InstancedMesh[]=[];
  private pose=new T.Object3D();
  private torso=new T.Matrix4();
  private skull=new T.Matrix4();
  private knee=new T.Matrix4();
  private tint=new T.Color();
  private light=new T.MeshBasicMaterial({vertexColors:true});
  private dark=new T.MeshBasicMaterial({color:0x1f1320,vertexColors:true,transparent:true,opacity:.74,depthWrite:false});

  constructor(root:T.Group,private m:Match){
    const v=m.hunt!.valley!,capacity=v.herd.length+4*v.caves.length;
    const batch=(name:string,g:T.BufferGeometry,n=capacity,mat:T.Material=sharedMat)=>{
      const mesh=new T.InstancedMesh(g,mat,n);
      mesh.name=name;
      mesh.frustumCulled=false;
      mesh.receiveShadow=mat===sharedMat;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.batches.push(mesh);
      root.add(mesh);
      return mesh;
    };
    const body=new GeoAcc(),head=new GeoAcc(),jaw=new GeoAcc(),eyes=new GeoAcc();
    beastTorso(body,'thornback');beastHead(head,'thornback');
    beastJaw(jaw,'thornback');beastEyes(eyes,'thornback');
    this.body=batch('Herd bodies',body.build());
    this.head=batch('Herd heads',head.build());
    this.jaw=batch('Herd jaws',jaw.build());
    this.eyes=batch('Herd eyes',eyes.build(),capacity,this.light);
    this.crown=batch('Leader crests',crest().build(),v.leaders.length);
    this.thigh=batch('Herd thighs',new GeoAcc()
      .prim(ico1,0,-.54,0,1.36,2.18,1.59,0x69402f)
      .prim(ico,0,-1.24,0,.98,1.08,1.15,0x543427).build(),4*capacity);
    const shin=new GeoAcc().prim(UNIT.cyl6,0,-.51,0,.72,1.25,.79,0x452d28);
    for(const s of [-1,1])shin.prim(ico,s*.22,-1.18,-.18,.61,.76,1.36,0x302226);
    this.shin=batch('Herd hooves',shin.build(),4*capacity);
    this.shadow=batch('Herd shadows',shade(),capacity,this.dark);
    const chevron=new GeoAcc();
    for(const s of [-1,1])chevron.box(s*.39,0,0,1.03,.047,.17,0xffffff,0,-s*.59);
    this.arrows=batch('Herd lunge warnings',chevron.build(),3*capacity,this.light);
    // Bind instance colors before the first draw, even when nobody is lunging.
    this.arrows.setColorAt(0,this.tint.setHex(0xffaa39));
  }

  private put(mesh:T.InstancedMesh,matrix:T.Matrix4,color?:T.Color){
    const i=mesh.count++;
    mesh.setMatrixAt(i,matrix);
    if(color)mesh.setColorAt(i,color);
  }

  private warning(a:Animal,sn:number,c:number){
    const move=a.leader?herdMoves.leader:herdMoves.mini;
    const o=this.pose;
    for(let j=1;j<=3;j++){
      const d=move.reach*(.16+.28*j);
      const x=a.pos.x-sn*d,z=a.pos.z-c*d;
      const y=this.m.terrain.heightAt(x,z);
      const pitch=Math.atan2(this.m.terrain.heightAt(x-sn*.4,z-c*.4)-y,.4);
      const roll=Math.atan2(this.m.terrain.heightAt(x+c*.4,z-sn*.4)-y,.4);
      o.position.set(x,y+.15,z);
      o.rotation.set(pitch,a.yaw,roll,'YXZ');
      o.scale.setScalar(move.radius*.78);
      o.updateMatrix();
      const bright=a.progress*3>=j-1;
      this.put(this.arrows,o.matrix,this.tint.setHex(bright?0xffaa39:0xcd4121));
    }
  }

  private animal(a:Animal,age:number){
    const {m,pose:o}=this,t=m.time,phase=a.phase,p=a.progress;
    const scale=a.leader?.66:.27,side=a.id%2?1:-1;
    const sn=Math.sin(a.yaw),c=Math.cos(a.yaw);
    const fallClock=age/(a.leader?1.18:1);
    const fall=smoothstep(.08,.64,fallClock);
    const bounce=Math.sin(Math.PI*clamp((fallClock-.59)/.27,0,1));
    const sink=smoothstep(3,4,age);
    const flinch=1-smoothstep(.035,.27,t-a.hurtAt);
    const stuck=a.stuck>t&&a.hp>0;
    const grazing=phase==='graze'&&!a.speed&&!stuck;
    const winding=phase==='windup';
    const lunge=phase==='lunge';
    const launch=lunge?Math.sin(p*Math.PI):0;
    const emerging=phase==='emerge'?1-smoothstep(0,1,p):0;
    const gait=clamp(a.speed/3,0,1)*(1-fall);
    const cycle=t*(a.leader?10:15)+a.id*2.4;
    const breath=Math.sin(t*2.9+a.id)*(1-fall);
    const bob=.14*Math.sin(2*cycle-.5)*gait;
    const struggle=stuck?Math.sin(15*t+a.id):0;
    const rake=grazing?Math.sin(t*6.8+a.id):0;
    const roll=side*(1.48*fall-.12*bounce+.09*flinch);
    // A short recoil carries the shoulder onto the turf, then the knees fold.
    const slide=(1-(1-clamp(fallClock/.6,0,1))**3)*scale;
    const x=a.pos.x+slide*(sn*.63-c*side*.89);
    const z=a.pos.z+slide*(c*.63+sn*side*.89);
    const y=m.terrain.heightAt(x,z);
    const reach=scale*2;
    const slope=Math.atan2(m.terrain.heightAt(x-sn*reach,z-c*reach)-y,reach);
    const bank=Math.atan2(m.terrain.heightAt(x+c*reach,z-sn*reach)-y,reach);
    const scoop=a.leader&&a.hp?scoopPose(m.hunt!.valley!.clods.find(c=>c.source===a),slope):undefined;
    const recovery=phase==='recover'?(1-smoothstep(0,.85,p))*(1-(scoop?.flick??0)):0;
    const crouch=winding?smoothstep(0,.78,p):lunge?1-smoothstep(0,.3,p):recovery*.65;
    o.position.set(x,y+.08,z);o.rotation.set(slope,a.yaw,bank,'YXZ');
    o.scale.set(3.35+fall,1,4.6).multiplyScalar(scale*(1-.26*launch)*(1-sink));
    o.updateMatrix();
    this.put(this.shadow,o.matrix);
    const height=3+.058*breath+bob-.57*crouch+.63*launch-.79*fall+.17*bounce
      -5.8*sink-2.7*emerging+(stuck?-.53+.1*struggle:0);
    o.position.set(x,y+(height-(scoop?.crouch??0))*scale,z);
    o.rotation.set(slope+.045*bob-.16*crouch+.13*launch+.11*flinch-.1*Math.sin(fall*Math.PI)-(grazing?.16:0)+(scoop?.pitch??0),
      a.yaw,bank+roll+.055*struggle,'YXZ');
    o.scale.setScalar(scale);o.updateMatrix();this.torso.copy(o.matrix);
    const tint=this.tint.setHex(a.leader?0xffbd7d:0xffffff);
    tint.multiplyScalar((1-.35*fall)*(1+.62*crouch+1.95*flinch));
    this.put(this.body,this.torso,tint);

    o.rotation.set(-.27*crouch+.3*launch+.21*flinch+.09*struggle+(grazing?-.53+.17*rake:0)+(scoop?.neck??0),
      grazing?.18*Math.sin(t*1.65+a.id):scoop?.twist??0,-.12*roll,'YXZ');
    o.position.set(0,.5-(grazing?.55:0)-.33*crouch,-2.52-.25*launch);
    o.scale.setScalar(1);o.updateMatrix();
    this.skull.multiplyMatrices(this.torso,o.matrix);
    this.put(this.head,this.skull,tint);
    if(a.leader)this.put(this.crown,this.skull);
    if(!fall)this.put(this.eyes,this.skull,this.tint.setScalar(1+crouch*2.5));
    o.position.set(0,-.55,-.63);
    o.rotation.set(-(.18+.61*launch+.28*crouch+.11*rake+(scoop?.open??0))*(1-fall),0,0);
    o.updateMatrix();this.put(this.jaw,o.matrix.premultiply(this.skull));

    // Front and hind knees bend in opposite directions. The hoof follows the
    // lower joint during the final kick instead of rotating through the hip.
    for(let i=0;i<4;i++){
      const front=i<2?1:-1,s=i%2?1:-1;
      const stride=Math.sin(cycle)*gait*front*s;
      const lift=Math.max(0,Math.cos(cycle)*front*s)*gait;
      const kick=Math.sin(14*fallClock+i)*Math.sin(Math.PI*fall);
      const fold=.23+.32*crouch+.45*lift+.44*fall+(scoop?.crouch??0)*(front>0?.47:.11);
      o.position.set(1.08*s,-.05,front>0?-1.38:1.71);
      o.rotation.set(.54*stride+front*(fold+.12*kick-.62*launch)+.18*struggle*front,
        0,s*(.045+.21*fall));
      o.updateMatrix();this.knee.multiplyMatrices(this.torso,o.matrix);
      this.put(this.thigh,this.knee);
      o.position.set(0,-1.46,0);
      o.rotation.set(-front*fold*2,0,0);o.updateMatrix();
      this.put(this.shin,o.matrix.premultiply(this.knee));
    }
    if(winding)this.warning(a,sn,c);
  }

  update(){
    for(const mesh of this.batches)mesh.count=0;
    for(const a of this.m.hunt!.valley!.herd){
      if(a.cave||a.pos.distanceToSquared(this.m.player.pos)>115**2)continue;
      const age=a.hp?0:this.m.time-a.diedAt;
      if(age<4)this.animal(a,age);
    }
    for(const mesh of this.batches){
      if(!mesh.count)continue;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }

  dispose(){
    this.light.dispose();this.dark.dispose();
  }
}
