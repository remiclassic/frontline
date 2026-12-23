import * as T from 'three/webgpu';

export interface HandSource {
  distant?:number[]; p:number[][]; joints:number[][][]; faces:number[][]; ids:number[]; indices:number[];
  uv:number[][]; idx:number[][]; weights:number[][];
}
const smooth=T.MathUtils.smoothstep;
const palette=[0xa2b3bb,0x59c6f2,0x6fd4a5,0xf5d263,0xe6759c,0xef7b49].map(c=>new T.Color(c));
export function fitHand(src:HandSource,side:number,version:string){
  const glove=version==='Glove',hero=version==='H2'?.52:version==='H3'||glove?1:0;
  function map([x,y,z]:number[]){
    const wrist=1-smooth(y,.16,.56);
    return new T.Vector3(side*(.006-(z-.01)*.134*(1+hero*(.28+.51*wrist))),
      (x-.012)*.134*(1+hero*(.25+.27*wrist)),.091-y*.134-hero*.007);
  }
  const joints=[new T.Vector3(),...src.joints.flat().map(map)];
  const pts=src.p.map(map);
  const cage=new T.BufferGeometry();
  cage.setIndex(src.faces.flatMap(f=>side===1?f:[f[0],f[2],f[1]]));
  cage.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(p=>p.toArray()),3));
  cage.computeVertexNormals();
  const normals=pts.map((_,i)=>new T.Vector3().fromBufferAttribute(cage.attributes.normal,i));
  pts.forEach((p,i)=>{
    const [x,y,z]=src.p[i];
    const dorsal=smooth(-z,.018,.092);
    const knuckle=src.joints.slice(0,4).reduce((sum,j)=>sum+Math.exp(-(((x-j[0][0])/.063)**2+((y-j[0][1])/.076)**2)),0);
    const pad=hero*(.0027*knuckle*dorsal+.0016*smooth(z,0,.11)*smooth(y,.16,.44)*(1-smooth(y,.7,.95)));
    // Build up the leather along each digit, fading out in the webs.
    // Keep the index and thumb pinch surfaces clear at the inner seams.
    const digit=src.weights[i].reduce((v,w,k)=>v+(src.idx[i][k]>0&&src.idx[i][k]<13?w:0),0);
    const finger=digit*smooth(y,.89,1.06);
    const hide=glove?(.00135+.00055*finger+.0015*dorsal*Math.exp(-(((y-.68)/.19)**4))):0;
    p.addScaledVector(normals[i],pad+hide+.0015*hero*finger);
    // A segmented dorsal knuckle pad ends at the first bend.
    if(glove)p.x+=side*dorsal*.0018*knuckle;
    cage.attributes.position.setXYZ(i,p.x,p.y,p.z);
  });
  cage.computeVertexNormals();
  const g=new T.BufferGeometry();
  const attribute=(key:string,values:number[][],n:number)=>{
    const flat=src.ids.flatMap(i=>values[i]);
    g.setAttribute(key,key==='skinIndex'?new T.Uint16BufferAttribute(flat,n):new T.Float32BufferAttribute(flat,n));
  };
  attribute('position',pts.map(p=>p.toArray()),3);
  attribute('normal',pts.map((_,i)=>new T.Vector3().fromBufferAttribute(cage.attributes.normal,i).toArray()),3);
  attribute('skinIndex',src.idx,4);attribute('skinWeight',src.weights,4);
  attribute('color',src.weights.map((w,i)=>{
    const c=new T.Color(0,0,0);
    w.forEach((v,k)=>{const b=src.idx[i][k];c.add(palette[Math.ceil(b/3)].clone().multiplyScalar(v*(b?1-.23*((b-1)%3):1)));});
    return c.toArray();
  }),3);
  g.setAttribute('uv',new T.Float32BufferAttribute(src.uv.flat(),2));
  const index=src.indices.slice();
  if(side<0)for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];
  g.setIndex(index);g.computeTangents();g.computeBoundingSphere();cage.dispose();
  if(src.distant&&glove){
    const small=new T.BufferGeometry(),unique=[...new Set(src.distant)];
    const remap=new Map(unique.map((v,i)=>[v,i]));
    const low=src.distant.map(v=>remap.get(v)!);
    if(side<0)for(let i=0;i<low.length;i+=3)[low[i+1],low[i+2]]=[low[i+2],low[i+1]];
    small.setIndex(low);
    small.setAttribute('position',new T.Float32BufferAttribute(unique.flatMap(i=>pts[i].toArray()),3));
    small.setAttribute('skinIndex',new T.Uint16BufferAttribute(unique.flatMap(i=>src.idx[i]),4));
    small.setAttribute('skinWeight',new T.Float32BufferAttribute(unique.flatMap(i=>src.weights[i]),4));
    small.computeVertexNormals();small.computeBoundingSphere();
    return {g,joints,small};
  }
  return {g,joints,small:undefined};
}

export const handPoses=['Animation','Relaxed','Open palm','Closed fist','Pointing','Precision pinch','Thumb opposition','Cylinder','Rifle','Sword','Climbing','Curl cycle'];
const forms:Record<string,number[]>={'Relaxed':[.29,.47,.1,.31],'Open palm':[0,0,0,.04],'Closed fist':[1.02,1.43,0,1.12],
  'Pointing':[.95,1.28,1,.68],'Precision pinch':[.48,1.16,.21,1.19],'Thumb opposition':[.58,1.04,.07,.94],
  'Cylinder':[.76,1.38,0,1.08],'Rifle':[.76,1.38,.44,1.08],'Sword':[.82,1.37,.03,1.08],'Climbing':[.58,1.355,0,.98]};
export function previewPose(b:T.Bone[],side:number,name:string,t:number){
  if(name==='Animation')return;
  const u=.5-.5*Math.cos(t*2.35);
  const [curl,fold,extension,thumb]=name==='Curl cycle'?[u,1.42*u,0,.04+u*1.08]:
    name==='Rifle'&&side<0?[.61,1.37,.08,1.1]:forms[name];
  for(let j=0;j<4;j++){
    const k=1+3*j,a=j===0?1-extension:1;
    b[k].rotation.set((1.45-j)*.035,side*(curl+j*.037)*a,0,'YXZ');
    b[k+1].rotation.set(0,side*(fold+.019*j)*a,0);
    b[k+2].rotation.set(0,side*(.24+.035*j)*fold*a,0);
  }
  b[13].rotation.set(.24+.4*smooth(thumb,.31,.83),side*thumb,-.33*side,'YXZ');
  b[14].rotation.set(0,side*(.19+smooth(thumb,.31,.83)*(.54*thumb-.02)),0);
  b[15].rotation.set(0,side*.31*thumb,0);
}

// Keep the incoming wrist transport and all 16 bone identities. Only the
// render-time rest coordinates and the local finger rotations change.
export function retargetHand(mesh:T.SkinnedMesh,side:number,joints:T.Vector3[],original:boolean){
  const sk=mesh.skeleton,b=sk.bones;
  const thumb=b[13].rotation.y*side,grip=smooth(thumb,.31,1.1);
  const pinch=smooth(thumb,1.12,1.19)*(1-smooth(b[1].rotation.y*side,.4,.5))*smooth(b[2].rotation.y*side,.78,.92);
  const fist=smooth(b[1].rotation.y*side,.72,.99);
  for(let i=1;i<16;i++){
    b[i].position.subVectors(joints[i],joints[(i-1)%3?i-1:0]);
    sk.boneInverses[i].makeTranslation(-joints[i].x,-joints[i].y,-joints[i].z);
  }
  for(let j=0;j<4;j++){
    const i=1+3*j;
    b[i].rotation.y*=.88+.09*grip;
    b[i].rotation.y+=side*(.034-.029*j)*(1-grip);
    b[i].rotation.x*=.45;
    b[i+1].rotation.y*=.55+.27*grip;
    b[i+2].rotation.y*=.83;
  }
  const oppose=smooth(thumb,.02,.34);
  // Keep the thumb on the outside of a power grip. For small objects
  // bring the index pad across to meet the thumb before it reaches the middle finger.
  b[1].rotation.y+=side*.27*pinch;
  b[2].rotation.y+=side*.25*pinch;
  const power=grip*(1-pinch);
  b[13].rotation.set(-.12*grip,side*(.15*oppose+.30*grip+.22*power),side*(.60*oppose+.45*grip-.27*power+.02*fist-.83*pinch),'ZXY');
  b[14].rotation.set(-.13*oppose-.37*grip+.50*power+.05*fist+.10*pinch,side*(.1*oppose+.14*grip),side*.13*grip,'XYZ');
  b[15].rotation.set(-.12*grip,side*(.085*oppose+.14*grip),0);
  if(original)for(const bone of b.slice(1))bone.quaternion.identity();
  mesh.updateMatrixWorld(true);
}

export function handInspector(){
  const previews=new WeakMap<T.BufferGeometry,T.BufferGeometry>();
  const params=new URLSearchParams(location.search);
  const group=document.createElement('div');
  group.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:5px;align-items:center;width:100%';
  group.append('Hand study ');
  const field=(id:string,label:string,options:string[])=>{
    const el=document.createElement('select');el.id=id;el.setAttribute('aria-label',label);
    for(const title of options)el.add(new Option(title));
    group.append(el);return el;
  };
  const model=field('handModel','Hand model',['V8.9','V9','Original','H1','H2','H3','Glove']);
  const pose=field('handPose','Hand pose',handPoses);
  const view=field('handView','Hand shading',['Textured','Clay','Wireframe','Skeleton','Weights']);
  const angle=field('handAngle','Hand camera',['Stage','Palm','Back','Edge','Three-quarter','Thumb']);
  document.querySelector('footer')!.prepend(group);
  const state=document.createElement('small');group.append(state);
  const materials=new Map<string,T.Material>(),cache=new Map<string,ReturnType<typeof fitHand>>();
  let source:HandSource|undefined,texture:T.Texture|undefined;
  async function load(){
    if(model.selectedIndex<2)return;
    if(source){state.textContent='984 source vertices · 1,950 tris';return;}
    state.textContent='Loading local hand…';
    try{
      if(!import.meta.env.DEV||!['127.0.0.1','localhost'].includes(location.hostname))throw Error();
      const path='/tmp/h92/';
      const response=await fetch(path+'hand.json');
      const data=await response.json();
      if(data.p.length!==984||data.indices.length!==5850)throw Error();
      texture=await new T.TextureLoader().loadAsync(path+'leather.png');
      texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;
      source=data;state.textContent='984 source vertices · 1,950 tris';
    }catch{state.textContent='Local import unavailable · run tools/hand92/prepare.py';model.selectedIndex=0;}
  }
  model.onchange=()=>{state.textContent='';void load();};
  model.selectedIndex=params.get('hands')==='v92'?6:params.get('hands')==='v9'?1:0;
  void load();
  return {model,pose,view,angle,
    diagnostic(g:T.BufferGeometry){
      if(view.value!=='Weights'||model.selectedIndex>=2)return g;
      if(!previews.has(g)){
        const copy=g.clone(),{skinIndex,skinWeight}=g.attributes;
        const colors:number[]=[];
        for(let i=0;i<skinIndex.count;i++){
          const c=new T.Color(0,0,0);
          for(let k=0;k<4;k++){
            const b=skinIndex.getComponent(i,k),w=skinWeight.getComponent(i,k);
            c.add(palette[Math.ceil(b/3)].clone().multiplyScalar(w*(b?1-.23*((b-1)%3):1)));
          }
          colors.push(...c.toArray());
        }
        copy.setAttribute('color',new T.Float32BufferAttribute(colors,3));previews.set(g,copy);
      }
      return previews.get(g)!;
    },
    fit(side:number){
      if(!source||model.selectedIndex<2)return;
      const key=model.value+side;
      if(!cache.has(key))cache.set(key,fitHand(source,side,model.value));
      return cache.get(key);
    },
    material(distant=false){
      if(distant){
        if(!materials.has('crowd'))materials.set('crowd',new T.MeshStandardMaterial({color:0x522b21,roughness:.78}));
        return materials.get('crowd');
      }
      if(!source&&model.selectedIndex>=2)return;
      if(view.selectedIndex===0&&model.selectedIndex<2)return;
      const key=view.value+model.value;
      if(!materials.has(key)){
        const paint=view.value==='Textured'&&model.value==='Glove';
        const m=view.value==='Weights'?new T.MeshBasicMaterial({vertexColors:true}):
          new T.MeshStandardMaterial({color:paint?0xfff8ed:0x928e89,roughness:paint?.71:.9,
            wireframe:view.value==='Wireframe',map:paint?texture:null});
        materials.set(key,m);
      }
      return materials.get(key);
    }
  };
}
