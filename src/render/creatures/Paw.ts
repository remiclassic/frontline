import { Bone, BufferGeometry, Euler, Float32BufferAttribute, Mesh, Quaternion, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3 } from 'three/webgpu';
import { clamp, smoothstep } from '../../core/math';
import { GeoAcc, sharedMat } from '../../world/Geo';
import type { Socket } from '../viewmodel/Poses';
import { loft, ring, shade } from './Sculpt';

// One set of weights per cut of glove. The root is the contact landmark,
// +Y runs from little finger to index, -Z points along the open fingers.
// Twisting the wrist never displaces the contact from the authored socket.
type Digit = readonly [x:number,y:number,z:number,length:number,radius:number];
const digits:Digit[]=[
  [.016,.034,-.018,.084,.013],
  [.017,.011,-.022,.088,.013],
  [.016,-.012,-.021,.081,.0125],
  [.015,-.034,-.015,.068,.011],
  [.005,.036,.029,.067,.016]
];
export const foxDigits:readonly Digit[]=[...digits.slice(0,4),[-.006,.037,.009,.058,.016]];
const names=['Index','Middle','Ring','Little','Thumb'];
const patterns=new Map<string,BufferGeometry>();
function leather(side:number,colour:number,digits:readonly Digit[]){
  const key=side+'/'+colour+(digits===foxDigits?'/fox':'');
  let geometry=patterns.get(key);
  if(geometry)return geometry;
  const a=new GeoAcc(),indices:number[]=[],weights:number[]=[];
  const panel=(z:number,x:number,w:number,h:number)=>ring('z',[x*side,0,z],w,h,8);
  loft(a,[panel(.062,.009,.026,.033),panel(.025,.016,.027,.051),panel(-.025,.017,.018,.046)],
    (_,n)=>shade(colour,n.x*side>.36?1.18:.92),{capStart:true,capEnd:true});
  // A raised seam catches the rim light even on dark gloves.
  loft(a,[panel(.042,.013,.031,.046),panel(.033,.016,.03,.05)],shade(colour,1.48));
  const weight=(bone:number,next:number,k:number)=>{
    indices.push(bone,next,0,0);weights.push(1-k,k,0,0);
  };
  for(let i=0;i<a.vertexCount;i++)weight(0,0,0);
  digits.forEach(([x,y,z,len,r],j)=>{
    const start=a.vertexCount;
    const section=(u:number,radius:number)=>ring('z',[side*x,y,z-len*u],radius*r,radius*r,6);
    loft(a,[section(-.13,.88),section(.13,1.06),section(.42,.95),section(.5,1.01),
      section(.61,.9),section(.76,.94),section(.87,.85),section(.98,.67)],
      (p,n)=>shade(colour,p.z<z-len*.8?1.14:n.y<-.45?.82:1),{capStart:true,capEnd:[side*x,y,z-len*1.04]});
    const base=1+3*j;
    for(let i=start;i<a.vertexCount;i++){
      const u=(z-a.pos[3*i+2])/len;
      if(u<.13)weight(0,base,smoothstep(-.22,.14,u));
      else if(u<=.61)weight(base,base+1,smoothstep(.34,.61,u));
      else weight(base+1,base+2,smoothstep(.63,.88,u));
    }
  });
  geometry=a.build();
  geometry.userData.paw={side,colour};
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  geometry.setAttribute('finish',new Float32BufferAttribute(new Float32Array(a.vertexCount*2),2));
  patterns.set(key,geometry);
  return geometry;
}

// First joint curl, last joint curl, index extension, thumb opposition, palm roll.
const forms={
  wrap:[.76,1.38,.44,1.08,0], small:[.89,1.52,.58,1.18,0],
  cup:[.58,1.04,.07,.94,.16], barrel:[.61,1.37,.08,1.1,1.24],
  carry:[.34,.82,.03,.84,.34], pinch:[.48,1.16,.21,1.19,.21],
  brace:[.62,1.21,.12,.83,.55], rest:[.29,.47,.1,.31,0],
  open:[.04,.07,0,.15,0], fist:[1.02,1.43,0,1.12,0]
};
const q=new Quaternion(),turn=new Euler(0,0,0,'YXZ'),direction=new Vector3();
const forward=new Vector3(0,0,-1);
const gestureForm=new Float32Array(5);
export class Paw {
  readonly mesh:SkinnedMesh;
  readonly fingers:Bone[]=[];
  private readonly resting=new Quaternion();
  private readonly current=new Quaternion();
  private readonly lastWrist=new Quaternion();
  private settling=false;
  private readonly arm=new Quaternion();
  private readonly curl=new Float32Array(5);
  private readonly heldPose=new Quaternion();
  private readonly heldCurl=new Float32Array(5);
  private readonly clapYaw:number;
  private gestureWeight=0;
  private approval=0;
  private initialized=false;
  constructor(private readonly side:number,forearm:Mesh,fore:number,width:number,colour:number,fox=false){
    const layout=fox?foxDigits:digits;
    const mesh=this.mesh=new SkinnedMesh(leather(side,colour,layout),sharedMat);
    mesh.name=side>0?'Right wrist':'Left wrist';
    const root=new Bone(),bones=[root];
    root.name='Palm';
    mesh.add(root);
    layout.forEach(([x,y,z,len],i)=>{
      const joint=new Bone(),middle=new Bone(),tip=new Bone();
      joint.name=names[i];middle.name=names[i]+' middle';tip.name=names[i]+' tip';
      joint.position.set(side*x,y,z);
      middle.position.z=-len*.5;
      tip.position.z=-len*.26;
      root.add(joint);joint.add(middle);middle.add(tip);
      bones.push(joint,middle,tip);this.fingers.push(joint);
    });
    mesh.bind(new Skeleton(bones));
    mesh.position.y=-fore;
    mesh.scale.setScalar(clamp(width/.058,.88,1.34));
    // The solver separates the wrists by two glove widths. Compensate
    // for the size limits above so the fingertips meet at the centre.
    this.clapYaw=.648+12.7*(width/mesh.scale.x-.058);
    mesh.castShadow=true;
    // One conservative bound avoids walking all skinned vertices per frame.
    mesh.boundingSphere=mesh.geometry.boundingSphere!.clone();
    mesh.boundingSphere.center.set(0,0,0);mesh.boundingSphere.radius=.16;
    forearm.add(mesh);
    this.flex(forms.rest);
  }
  setDetail(active:boolean){
    this.mesh.visible=active;
    if(!active)this.initialized=this.settling=false;
  }
  private flex(p:ArrayLike<number>,extension=p[2],thumb=p[3],spread=0,release=0){
    const peel=4*release*(1-release);
    for(let i=0;i<5;i++){
      const f=this.fingers[i],s=this.side,mid=f.children[0],tip=mid.children[0];
      if(i===4){
        // Relax the thumb alongside the index finger between grips.
        const opposition=smoothstep(forms.rest[3],forms.brace[3],thumb);
        f.rotation.set((.24+.4*opposition)+spread*.26,thumb*s,-(.33+.15*peel)*s,'YXZ');
        mid.rotation.y=s*(.19+opposition*(thumb*.54-.02));
        tip.rotation.y=s*.31*thumb;
      }else{
        const k=i===0?1-extension:1;
        const stagger=(i-1.5)*.105*peel;
        const knuckle=Math.max(0,p[0]+i*.037+stagger);
        const fold=Math.max(0,p[1]+.019*i+1.2*stagger);
        f.rotation.set((1.45-i)*(.035+.112*spread+.04*peel),s*knuckle*k,0,'YXZ');
        mid.rotation.y=s*fold*k;
        tip.rotation.y=s*(.24+.035*i)*fold*k;
      }
    }
  }
  /** Orient in chest space, then remove the elbow's transport rotation.
   * A released hand follows the actual forearm, including on an IK limit. */
  solve(upper:Mesh,lower:Mesh,item:Mesh,socket:Socket|undefined,release:number,dt:number,force=false,lying=0){
    if(!this.mesh.visible)return;
    if(!this.settling)this.lastWrist.copy(this.current);
    const arm=this.arm.multiplyQuaternions(upper.quaternion,lower.quaternion);
    direction.set(0,-1,0).applyQuaternion(arm);
    this.resting.setFromUnitVectors(forward,direction);
    if(lying>0)this.resting.slerp(q.setFromEuler(turn.set(-1.57,0,this.side*.32,'ZXY')),lying);
    const shape=socket?forms[socket.grip]:forms.rest;
    if(socket){
      const [x,y,z]=socket.angles;
      // The support palm cups the underside, with the fingers crossing it.
      q.setFromEuler(turn.set(x+(socket.grip==='barrel'?-1.48:0),y,z-this.side*shape[4],'ZXY'));
      q.premultiply(item.quaternion).slerp(this.resting,release);
    }else q.copy(this.resting);
    const k=!this.initialized||force?1:1-Math.exp(-dt*(socket&&release<.02?58:24));
    this.initialized=true;
    this.current.slerp(q,k);
    this.mesh.quaternion.copy(arm).invert().multiply(this.current);
    for(let j=0;j<5;j++)this.curl[j]+=(shape[j]+(forms.rest[j]-shape[j])*release-this.curl[j])*k;
    this.flex(this.curl,this.curl[2],this.curl[3],0,release);
  }
  /** Keep the index extended at the pivot while the other fingers fan out. */
  flourish(weight:number){
    if(!this.mesh.visible||!weight)return;
    for(let i=0;i<5;i++){
      const base=this.fingers[i],mid=base.children[0],tip=mid.children[0];
      const curl=i===0?1.27:i===4?.34:.035*i;
      base.rotation.y+=(this.side*curl-base.rotation.y)*weight;
      base.rotation.x+=((i===4?.88:(1.5-i)*.135)-base.rotation.x)*weight;
      mid.rotation.y+=(this.side*(i===0?.29:curl*.8)-mid.rotation.y)*weight;
      tip.rotation.y+=(this.side*.12-tip.rotation.y)*weight;
    }
  }
  /** Retain finger animation through a free-hand motion change. */
  orient(frame:Quaternion,weight:number) {
    if(!this.mesh.visible||!this.initialized||!weight)return;
    this.mesh.quaternion.slerp(q.copy(this.arm).invert().multiply(frame),weight);
  }
  /** Overlay an oriented contact in spine space without moving the
   * wrist seam or feeding the result back into the underlying pose. */
  place(frame:Quaternion,weight:number,curl:number,tip:number,thumb:number,spread:number) {
    if(!this.mesh.visible || !this.initialized || !weight)return;
    this.orient(frame,weight);
    gestureForm[0]=this.curl[0]+(curl-this.curl[0])*weight;
    gestureForm[1]=this.curl[1]+(tip-this.curl[1])*weight;
    gestureForm[2]=this.curl[2]*(1-weight);
    gestureForm[3]=this.curl[3]+(thumb-this.curl[3])*weight;
    this.flex(gestureForm,gestureForm[2],gestureForm[3],spread*weight);
  }
  /** Take a moving handle without twisting the forearm to an unrelated axis. */
  grasp(weight:number){
    this.place(this.resting,weight,.71,1.22,1.04,.04);
  }
  /** Keep a continuous signed wrist path through a contact change. The
   * closest quaternion arc can switch sides during the release itself.
   * Work in the chest frame so elbow rotation cannot drag the glove. */
  settle(contact:boolean,dt:number,reset:boolean) {
    if(!this.mesh.visible || !this.initialized || (!contact&&!this.settling))return;
    q.multiplyQuaternions(this.arm,this.mesh.quaternion);
    if(reset)this.lastWrist.copy(q);
    else this.lastWrist.rotateTowards(q,dt*17);
    this.settling=contact || this.lastWrist.angleTo(q)>.0001;
    this.mesh.quaternion.copy(this.arm).invert().multiply(this.lastWrist);
  }
  gesture(name:string,weight:number,dt?:number){
    if(!this.mesh.visible||!this.initialized){
      this.gestureWeight=0;
      return;
    }
    if(weight<=.001&&this.gestureWeight<=.001)return;
    const open=name==='wave'||name==='salute'||name==='clap'||name==='shrug'||name==='stretch'||
      name==='dance'||name==='facepalm'||name==='signal'||name==='startle';
    const pointing=name==='point'||name==='taunt';
    const pose=open?forms.open:forms.fist;
    const s=this.side;
    // Local -Z follows the fingers. Rotate around that axis to turn the
    // palms up, bring fingertips together or lay them flat at the brow.
    switch(name) {
      // Turn the thumb edge (+Y) toward the head and the palm forward.
      case 'wave':turn.set(1.44,-s*.17,s*(Math.PI-1.45),'YXZ');break;
      case 'signal':case 'startle':turn.set(1.44,-s*.17,-s*1.45,'YXZ');break;
      case 'approval':turn.set(.03,s*.48,-s*.08,'YXZ');break;
      case 'point':turn.set(.03,0,0,'YXZ');break;
      case 'taunt':turn.set(.59,s*.07,-s*1.4,'YXZ');break;
      case 'facepalm':turn.set(1.19,s*1.43,0,'YXZ');break;
      case 'salute':turn.set(.33,s*1.17,s*1.09,'YXZ');break;
      case 'clap':turn.set(.44,s*this.clapYaw,-s*.11,'YXZ');break;
      case 'shrug':turn.set(.16,-s*.49,-s*1.5,'YXZ');break;
      case 'stretch':turn.set(1.32,-s*.22,-s*.98,'YXZ');break;
      default:turn.set(.63,-s*.17,-s*.54,'YXZ');
    }
    q.setFromEuler(turn);
    if(name==='dance')q.slerp(this.current,.76);
    const spread=open?(name==='salute'?.04:name==='clap'?.12:1):0;
    for(let i=0;i<4;i++)gestureForm[i]=pose[i];
    if(pointing)gestureForm[2]=1;
    if(name==='approval')gestureForm[3]=0;
    // Social clips can be interrupted at full weight. Keep the previous
    // orientation and curls until they have blended to the next gesture.
    // Combat already supplies its own envelope and needs immediate release.
    const k=dt===undefined?1:1-Math.exp(-30*dt);
    if(this.gestureWeight<=.001){
      this.heldPose.copy(this.current);
      this.heldCurl.set(this.curl);
      this.heldCurl[4]=0;
      this.approval=0;
    }
    this.gestureWeight+=(weight-this.gestureWeight)*k;
    this.heldPose.slerp(this.resting.copy(this.current).slerp(q,weight),k);
    this.mesh.quaternion.copy(this.arm).invert().multiply(this.heldPose);
    for(let i=0;i<4;i++){
      const goal=this.curl[i]+weight*(gestureForm[i]-this.curl[i]);
      this.heldCurl[i]+=k*(goal-this.heldCurl[i]);
    }
    this.heldCurl[4]+=k*(spread*weight-this.heldCurl[4]);
    this.flex(this.heldCurl,this.heldCurl[2],this.heldCurl[3],this.heldCurl[4]);
    this.approval+=k*((name==='approval'?weight:0)-this.approval);
    this.fingers[4].rotation.x+=.82*this.approval;
  }
  dispose(){this.mesh.skeleton.dispose();}
}
