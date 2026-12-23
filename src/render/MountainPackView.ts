import * as T from 'three/webgpu';
import {clamp, smoothstep, TAU} from '../core/math';
import type {Match} from '../sim/Match';
import {mountainMove, type MountainMinion} from '../sim/MountainPack';
import {GeoAcc, sharedMat, UNIT} from '../world/Geo';
import {beastEyes, beastFoot, beastHead, beastJaw, beastLeg, beastTail, beastTorso} from './creatures/Beasts';

const {ico,ico1,cone,cyl6}=UNIT;
const cap=80;
const ice=0x76eaff,hot=0xff9d28;

function shade(){
  const g=new T.CircleGeometry(1,14).rotateX(-Math.PI/2);
  const colors=new Float32Array(4*g.attributes.position.count).fill(1);
  for(let i=7;i<colors.length;i+=4)colors[i]=0;
  return g.setAttribute('color',new T.BufferAttribute(colors,4));
}

/** A stone pup folds its fists under its chin to become a wheel. Its
 * older guardian braces on two feet and brings both fists down together. */
function rock(){
  const body=new GeoAcc().prim(ico1,0,0,0,1.88,1.84,1.87,0x353345);
  const seams=new GeoAcc(),fist=new GeoAcc(),boot=new GeoAcc(),crown=new GeoAcc();
  for(let j=0;j<7;j++){
    const a=TAU*j/7;
    for(const s of [-1,1]){
      const y=.59*Math.sin(a),z=.59*Math.cos(a);
      body.prim(ico,s*.42,y,z,.91,.86,.87,j%2?0x686066:0x4e4653,a+.3,.27,s*.13);
    }
    seams.prim(ico,0,.87*Math.sin(a),.87*Math.cos(a),.33,.42,.37,hot,a);
  }
  for(const s of [-1,1]){
    body.prim(ico1,s*.35,.21,-.73,.93,.38,.5,0x302834,0,-s*.27,s*.34);
    seams.prim(ico1,s*.32,.14,-.965,.48,.16,.13,0xffdc53,0,-s*.34,s*.39);
    crown.prim(cyl6,s*.68,.85,0,.48,1.04,.52,0x544553,.16,0,-s*.55);
    crown.prim(cone,s*1.05,1.38,.14,.5,1.05,.47,0xffb32d,.22,0,-s*.64);
  }
  crown.prim(ico,0,1.08,-.26,.71,1.03,.61,0xffdf5a);
  fist.prim(ico1,0,-.12,0,.85,.88,.82,0x474052)
    .prim(cyl6,0,-.39,0,.7,.23,.7,hot)
    .prim(ico1,0,-.72,-.08,.98,.81,.98,0x73635a);
  for(let i=-1;i<=1;i++)fist.prim(ico,i*.26,-.85,-.35,.34,.51,.47,0x433a49);
  boot.prim(ico1,0,.18,-.05,.77,.68,.88,0x423949);
  for(let i=-1;i<=1;i++)boot.prim(ico,i*.2,.09,-.4,.28,.3,.31,0xa48d76);
  return {body,seams,fist,boot,crown};
}

function wolf(){
  const body=new GeoAcc(),seams=new GeoAcc(),head=new GeoAcc(),jaw=new GeoAcc(),tail=new GeoAcc();
  const thigh=new GeoAcc(),shin=new GeoAcc(),boot=new GeoAcc(),crown=new GeoAcc();
  beastTorso(body,'frostfang',true);beastEyes(seams,'frostfang');
  beastHead(head,'frostfang');beastJaw(jaw,'frostfang');beastTail(tail,'frostfang');
  beastLeg(thigh,'frostfang',false,true);beastLeg(shin,'frostfang',true,false);beastFoot(boot,'frostfang');
  // A high ridge of blue blades breaks up the alpha silhouette in profile.
  for(let i=0;i<5;i++){
    const z=-1.65+i*.81;
    crown.prim(cone,0,2.43-.21*i,z,1.4-i*.13,3.66-i*.39,1.32,ice,.56);
    for(const s of [-1,1]){
      crown.prim(ico,s*1.02,1.81-.18*i,z,1.14,2.97-i*.33,1.05,0xa2d6ff,.84,0,-s*.66);
      body.prim(ico,s*.96,.62-i*.11,z,1.1,1.32,2.26,0x6681b0,.35,0,-s*.36);
    }
  }
  return {body,seams,head,jaw,tail,thigh,shin,boot,crown};
}

export class MountainPackView {
  private batches:T.InstancedMesh[]=[];
  private body:T.InstancedMesh;
  private seams:T.InstancedMesh;
  private crown:T.InstancedMesh;
  private boot:T.InstancedMesh;
  private canine?:{head:T.InstancedMesh;jaw:T.InstancedMesh;tail:T.InstancedMesh;thigh:T.InstancedMesh;shin:T.InstancedMesh};
  private fist?:T.InstancedMesh;
  private shadows:T.InstancedMesh;
  private tells:T.InstancedMesh;
  private light=new T.MeshBasicMaterial({vertexColors:true});
  private dark=new T.MeshBasicMaterial({color:0x211b2a,vertexColors:true,transparent:true,opacity:.76,depthWrite:false});
  private o=new T.Object3D();
  private torso=new T.Matrix4();
  private joint=new T.Matrix4();
  private tint=new T.Color();

  constructor(root:T.Group,private m:Match){
    const batch=(name:string,g:GeoAcc|T.BufferGeometry,n=cap,mat:T.Material=sharedMat)=>{
      const mesh=new T.InstancedMesh(g instanceof GeoAcc?g.build():g,mat,n);
      mesh.name=name;
      mesh.frustumCulled=false;
      mesh.receiveShadow=mat===sharedMat;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.batches.push(mesh);root.add(mesh);
      return mesh;
    };
    const frost=m.hunt!.mountain!.frost;
    const parts=frost?wolf():rock();
    this.body=batch('Pack bodies',parts.body);
    this.crown=batch('Pack crests',parts.crown);
    this.seams=batch('Pack glow',parts.seams,cap,this.light);
    this.boot=batch('Pack feet',parts.boot,cap*(frost?4:2));
    if('head' in parts){
      this.canine={
        head:batch('Wolf heads',parts.head),jaw:batch('Wolf jaws',parts.jaw),
        tail:batch('Wolf tails',parts.tail),thigh:batch('Wolf thighs',parts.thigh,cap*4),
        shin:batch('Wolf shins',parts.shin,cap*4),
      };
    }else this.fist=batch('Stone fists',parts.fist,2*cap);
    this.shadows=batch('Pack shadows',shade(),cap,this.dark);
    const arrow=new GeoAcc();
    for(const s of [-1,1])arrow.box(.41*s,0,0,1.08,.065,.2,0xffffff,0,-s*.57);
    this.tells=batch('Pack warning',arrow,cap*16,this.light);
    for(const mesh of [this.tells,this.seams,this.body])mesh.setColorAt(0,this.tint.setHex(0xffffff));
  }
  private put(mesh:T.InstancedMesh,mat:T.Matrix4,tint?:T.Color){
    const k=mesh.count++;
    mesh.setMatrixAt(k,mat);
    if(tint)mesh.setColorAt(k,tint);
  }
  private mark(a:MountainMinion,reach:number,r:number){
    const {o,m}=this, circle=reach===0,n=circle?16:4;
    for(let i=0;i<n;i++){
      const yaw=circle?TAU*i/n:a.yaw;
      const d=circle?r:reach*(i+1)/n;
      const c=Math.cos(yaw),sn=Math.sin(yaw),x=a.pos.x-sn*d,z=a.pos.z-c*d;
      const y=m.terrain.heightAt(x,z);
      o.position.set(x,y+.135,z);
      o.rotation.set(Math.atan2(m.terrain.heightAt(x-sn*.5,z-c*.5)-y,.5),yaw,
        Math.atan2(m.terrain.heightAt(x+c*.5,z-sn*.5)-y,.5),'YXZ');
      o.scale.setScalar(circle?.96:r*.72);
      o.updateMatrix();
      this.put(this.tells,o.matrix,this.tint.setHex(i/n<=a.progress?0xffb232:0xd33415));
    }
  }
  private animal(a:MountainMinion,age:number){
    const {m,o,canine:w,tint,torso,joint}=this;
    const t=m.time,p=a.progress,move=mountainMove(!!w,a.leader);
    const winding=a.phase==='windup',leaping=a.phase==='lunge';
    const ready=winding?smoothstep(0,.89,p):0;
    const recoil=1-smoothstep(.015,.25,t-a.hurtAt);
    const thrust=leaping?Math.sin(Math.PI*p):0;
    const recovery=a.phase==='recover'?1-smoothstep(0,.86,p):0;
    const side=a.id%2?1:-1;
    const start=a.phase==='emerge'?1-smoothstep(.02,.88,p):0;
    const drop=smoothstep(.05,a.leader?.79:.58,age);
    const bounce=Math.sin(Math.PI*clamp((age-(a.leader?.71:.53))/.27,0,1));
    const sink=smoothstep(2.8,4,age),stride=clamp(a.speed/4,0,1)*(1-drop)*(leaping?0:1);
    const yaw=a.yaw,c=Math.cos(yaw),sn=Math.sin(yaw),r=move.size;
    const x=a.pos.x+(sn*.6-side*c*.48)*drop*r,z=a.pos.z+(c*.6+side*sn*.48)*drop*r;
    const y=m.terrain.heightAt(x,z),air=Math.max(0,a.pos.y-y)*(leaping?1:0);
    const slope=Math.atan2(m.terrain.heightAt(x-r*sn,z-r*c)-y,r);
    const bank=Math.atan2(m.terrain.heightAt(x+r*c,z-r*sn)-y,r);
    const cycle=t*(w?15:11)*(a.leader?.74:1)+a.id*1.73;
    const breath=Math.sin(3.3*t+a.id)*(1-drop);
    const bob=.035*breath+.088*Math.sin(cycle*2)*stride;
    o.position.set(x,y+.06,z);o.rotation.set(slope,yaw,bank,'YXZ');
    o.scale.set(r*(1+.24*drop),1,r*(w?1.65:1.13)).multiplyScalar((1-sink)/(1+.24*air));
    o.updateMatrix();this.put(this.shadows,o.matrix);

    const k=w?move.height/3.36:r;
    const fold=ready+recovery*.64;
    const height=move.height+r*(bob-.23*fold+.14*bounce-(w?.48:.68)*drop-2.72*sink-1.76*start);
    // The wolf's feet already carry its ballistic arc in the simulation.
    const spin=!w&&!a.leader&&(leaping||winding)?-TAU*(leaping?.1+1.9*p:.1*ready):0;
    o.position.set(x,y+height+air,z);
    o.rotation.set(slope*(1-thrust)+spin-.17*fold+.19*recoil+(w?.29*Math.sin(p*TAU)*thrust:0),
      yaw,bank+side*(drop*(w?1.5:.67)-bounce*.13+.07*recoil)+.069*stride*Math.sin(cycle),'YXZ');
    o.scale.setScalar(k);o.updateMatrix();torso.copy(o.matrix);
    const bright=1+recoil*2+.35*ready-.45*drop;
    this.put(this.body,torso,tint.setHex(a.leader?(w?0xb9deff:0xffddab):0xffffff).multiplyScalar(bright));
    if(a.leader)this.put(this.crown,torso);
    if(w){
      const sniff=a.phase==='idle'&&!a.speed?.5+.5*Math.sin(t*1.6+a.id):0;
      o.position.set(0,1-.83*sniff-.54*ready,-2.48);
      o.rotation.set(.19*recoil-.55*sniff+.14*thrust,.27*sniff*Math.sin(t),-.1*drop);
      o.scale.setScalar(1);o.updateMatrix();joint.multiplyMatrices(torso,o.matrix);
      this.put(w.head,joint);
      if(!drop)this.put(this.seams,joint,tint.setScalar(1+ready*2));
      o.position.set(0,-.34,-.63);o.rotation.set(-.22-.56*(ready+thrust)-.12*breath,0,0);
      o.updateMatrix();this.put(w.jaw,o.matrix.premultiply(joint));
      o.position.set(0,.51,2.86);
      o.rotation.set(-.24*stride-.2*thrust,.43*breath+.24*stride*Math.sin(cycle),.18*drop);
      o.updateMatrix();this.put(w.tail,o.matrix.premultiply(torso));
      for(let i=0;i<4;i++){
        const front=i<2?1:-1,s=i%2?1:-1;
        const step=stride*Math.sin(cycle)*front*s,lift=stride*Math.max(0,-Math.cos(cycle)*front*s);
        const bend=.41+.36*lift+.53*fold+.6*drop;
        o.position.set(s,front>0?.1:0,front>0?-1.37:1.86);
        o.rotation.set(.64*step-front*bend+front*thrust*.97,0,s*(.07+.29*drop));
        // Stretch only the drawn segment. Propagating scale through the
        // knee would shear the paw when the leg folds in a leap.
        o.scale.setScalar(1);o.updateMatrix();joint.multiplyMatrices(torso,o.matrix);
        this.put(w.thigh,o.matrix.copy(joint).scale(o.scale.set(1,1.46,1)));
        o.position.set(0,-1.46,0);o.rotation.set(front*1.91*bend,0,0);
        o.scale.setScalar(1);o.updateMatrix();joint.multiply(o.matrix);
        this.put(w.shin,o.matrix.copy(joint).scale(o.scale.set(1,1.46,1)));
        o.position.set(0,-1.5,0);o.rotation.set(-.64*step-.91*front*bend,0,0);
        o.scale.setScalar(1);o.updateMatrix();
        this.put(this.boot,o.matrix.premultiply(joint));
      }
    }else{
      const roll=a.leader?0:leaping?1:fold;
      const swing=a.leader?2.58*(ready+(leaping?1-smoothstep(0,.2,p):0)):.5*ready;
      if(!drop)this.put(this.seams,torso,tint.setScalar(1+ready*2));
      for(const s of [-1,1]){
        const flail=s*Math.sin(cycle)*stride;
        o.position.set(s*(.89-.36*roll+drop*.73),.15-.32*drop,-.09+.14*flail);
        o.rotation.set(.43+swing+.41*flail+drop*1.16,0,s*(.34+.32*ready+.63*drop));
        o.scale.setScalar(1-.55*roll);o.updateMatrix();this.put(this.fist!,o.matrix.premultiply(torso));
        o.position.set(s*(.4+.48*drop),-.94+.37*roll+.3*Math.max(0,flail),.47*flail);
        o.rotation.set(.4*flail,0,-s*drop);o.scale.setScalar(1-.49*roll);
        o.updateMatrix();this.put(this.boot,o.matrix.premultiply(torso));
      }
    }
    if(winding)this.mark(a,move.reach,move.radius);
  }
  update(){
    for(const b of this.batches)b.count=0;
    for(const a of this.m.hunt!.mountain!.pack.members){
      if(a.pos.distanceToSquared(this.m.player.pos)>120**2)continue;
      const age=a.hp?0:this.m.time-a.diedAt;
      if(age<4)this.animal(a,age);
    }
    for(const b of this.batches){
      if(!b.count)continue;
      b.instanceMatrix.needsUpdate=true;
      if(b.instanceColor)b.instanceColor.needsUpdate=true;
    }
  }
  dispose(){
    this.light.dispose();this.dark.dispose();
  }
}
