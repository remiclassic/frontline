import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {foxDigits} from '../render/creatures/Paw';
import {foxParts} from './FoxParts';

const V=T.Vector3,M=T.Matrix4;
const smooth=T.MathUtils.smoothstep;
export async function meshyFox(){
  const gltf=await new GLTFLoader().loadAsync('/tmp/f10/source.glb');
  const src=gltf.scene.getObjectByProperty('isMesh',true) as T.Mesh;
  const g=src.geometry;
  g.translate(0,.499756,-.0117185);
  const reference=new T.Mesh(g,src.material);
  reference.rotation.y=Math.PI;reference.scale.setScalar(2);
  reference.position.z=.2;
  const mesh=new T.SkinnedMesh(g,src.material);
  mesh.frustumCulled=false;
  const down=new V(0,-1,0);
  function segment(a:T.Vector3,b:T.Vector3,len:number){
    const d=b.clone().sub(a);
    const q=new T.Quaternion().setFromUnitVectors(d.clone().normalize(),down);
    return new M().makeRotationY(Math.PI).multiply(new M().makeScale(2.08,len/d.length(),2.08)).multiply(new M().makeRotationFromQuaternion(q)).multiply(new M().makeTranslation(-a.x,-a.y,-a.z));
  }
  const body=new M().makeScale(-2.12,2.08,-2.12).multiply(new M().makeTranslation(0,-.51,-.105));
  const offsets=[body,body.clone(),new M().makeTranslation(0,-.60,0).multiply(body)];
  for(const s of [1,-1]){
    const shoulder=new V(s*.098,.737,.077),elbow=new V(s*.19,.722,.11),wrist=new V(s*.304,.72,.155);
    const hip=new V(s*.05,.51,.105),knee=new V(s*.073,.30,.103),foot=new V(s*.10,.065,.064);
    const fore=segment(elbow,wrist,.295);
    offsets.push(segment(shoulder,elbow,.28),fore,
      new M().set(0,0,1.72*s,-.284*s, 0,1.38,0,-.970, -1.37*s,0,0,.443, 0,0,0,1),
      segment(hip,knee,.426),segment(knee,foot,.451),
      new M().makeScale(-2.02,1.55,-2.02).multiply(new M().makeTranslation(-foot.x,-.052,-foot.z)));
  }
  const sweep=new M().makeRotationY(-.53).multiply(body);
  offsets.push(new M().makeTranslation(0,0,-.113).multiply(sweep),
    new M().makeTranslation(0,.254,-.317).multiply(sweep),
    new M().makeTranslation(0,.442,-.628).multiply(sweep));
  // Bind the open fingers to the existing Paw chain, including its thumb.
  const digits=['Index','Middle','Ring','Little','Thumb'];
  for(const j of [3,9])for(const [x,y,z,len] of foxDigits){
    for(const u of [0,.5,.76])offsets.push(new M().makeTranslation(j===3?x:-x,-y,-z+len*u).multiply(offsets[j+2]));
  }
  const skin:number[]=[],weights:number[]=[];
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i),j=p.getX(i)>0?3:9;
    const w=new Array(48).fill(0);
    const arm=smooth(x,.065,.136)*smooth(y,.59,.648)*(1-smooth(y,.78,.813));
    const tail=(1-smooth(z,.009,.018))*(1-smooth(y,.46,.545))*smooth(y,.15,.194);
    const leg=(1-smooth(y,.40,.515))*(1-tail);
    const rest=1-arm-leg-tail,head=smooth(y,.77,.824),torso=smooth(y,.49,.64);
    w[0]=rest*(1-torso);w[1]=rest*(torso-head);w[2]=rest*head;
    const elbow=smooth(x,.157,.221),hand=smooth(x,.28,.325);
    w[j]=arm*(1-elbow);w[j+1]=arm*(elbow-hand);w[j+2]=arm*hand;
    if(hand>0){
      const thumb=y>.735&&x<.362;
      const finger=thumb?4:y>.716?0:y>.697?1:y>.678?2:3;
      const k=18+(j===3?0:15)+finger*3;
      const u=thumb?(y-.725)/.041:(x-.34)/[.062,.064,.054,.038][finger];
      const a=smooth(u,-.13,.22),b=smooth(u,.36,.62),c=smooth(u,.67,.93);
      w[k]=w[j+2]*(a-b);w[k+1]=w[j+2]*(b-c);w[k+2]=w[j+2]*c;w[j+2]*=1-a;
    }
    const thigh=smooth(y,.25,.349),boot=1-smooth(y,.042,.112);
    w[j+3]=leg*thigh;w[j+4]=leg*(1-thigh-boot);w[j+5]=leg*boot;
    const t=.5-y-z,m=smooth(t,.07,.24),end=smooth(t,.25,.42);
    w[15]=tail*(1-m);w[16]=tail*(m-end);w[17]=tail*end;
    const ids=w.map((_,k)=>k).sort((a,b)=>w[b]-w[a]).slice(0,4);
    skin.push(...ids);weights.push(...ids.map(k=>w[k]));
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  mesh.normalizeSkinWeights();
  let current:T.Object3D|undefined;
  return (root:T.Object3D,rest=false)=>{
    const parts=foxParts.get(root)!;
    if(root!==current){
      const find=(tag:string)=>Array.from(parts).filter(([,k])=>k===tag).map(([o])=>o);
      const joints=[root.getObjectByName('Pelvis')!,root.getObjectByName('Spine')!,find('head')[0]];
      for(const i of [0,1])joints.push(find('shoulder')[i],find('glove')[i],root.getObjectByName(i?'Right wrist':'Left wrist')!,find('leg')[i],find('knee')[i],find('boot')[i]);
      joints.push(...find('tail').slice(0,3));
      for(const side of ['Left','Right']){
        const wrist=root.getObjectByName(side+' wrist')!;
        for(const digit of digits){
          const base=wrist.getObjectByName(digit)!;
          joints.push(base,base.children[0],base.children[0].children[0]);
        }
      }
      mesh.skeleton?.dispose();
      mesh.bind(new T.Skeleton(joints as T.Bone[],offsets),new M());
      current=root;
    }
    const hidden=new Map<T.Mesh,number>();
    root.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      let a:T.Object3D|null=o;
      while(a&&!parts.has(a))a=a.parent;
      if(rest||a&&parts.get(a)!=='weapon')hidden.set(o,o.layers.mask);
    });
    for(const o of hidden.keys())o.layers.mask=0;
    const shown=rest?reference:mesh;
    root.add(shown);root.updateWorldMatrix(true,true);shown.updateMatrixWorld(true);
    return ()=>{shown.removeFromParent();for(const [o,mask] of hidden)o.layers.mask=mask;};
  };
}



