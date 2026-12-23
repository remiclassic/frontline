import * as T from 'three/webgpu';

// Local tags live on the copy. No welding of UV, skin, colour or morph indices.
export const FUR=0, LEATHER=1, CLOTH=2, METAL=3, EYE=4, HORN=5;
const clamp=T.MathUtils.clamp;
function family(part:string,r:number,g:number,b:number,finish:number) {
  if(part==='eye')return EYE;
  if(part==='lid'||part==='ear'||part==='tail')return FUR;
  if(part==='head')return r<.026&&g<.022 ? HORN : FUR;
  if(finish<0||finish===Math.fround(.329))return METAL;
  if(finish>0&&finish<.7)return LEATHER;
  if((g>r*.36&&b<g*.46&&r>.23)||(b>r*.74&&g>.044&&part!=='cape'))return METAL;
  if(part==='cape'||part==='leg'||(part==='knee'&&r<.12)||r>g*4.6)return CLOTH;
  return part==='glove'&&r<.014?HORN:LEATHER;
}
const reach=(v:number,mid:number,w:number)=>Math.max(0,1-Math.abs(v-mid)/w);
function carve(part:string,p:T.Vector3,t:number,kind:number){
  const {x,y,z}=p, w=Math.abs(x);
  switch(part){
    case 'head':
      if(kind!==FUR)break;
      // Lift the underside of the muzzle and flare the cheek locks at the tips.
      p.x*=1+.065*reach(z,-.158,.065)+.046*reach(y,.132,.068)*Math.min(1,w/.13);
      p.y-=.005*reach(z,-.16,.07)*reach(y,.09,.046);
      if(w>.132)p.y+=.006*reach(y,.155,.08);
      break;
    case 'eye': p.y=.191+(p.y-.191)*1.025;break;
    case 'lid': p.y*=1.025;break;
    case 'ear': p.z+=.009*t*t;p.x*=1+.044*Math.sin(t*Math.PI);break;
    case 'tail':
      // Let the two articulated ends keep their exact socket radius.
      p.x*=1+.078*Math.sin(5*Math.atan2(x,y)+z*11)*Math.min(1,w*10)*reach(z,.15,.095);
      break;
    case 'shoulder':p.x*=1+.065*reach(t,.78,.22);break;
    case 'glove':p.x*=1+.05*reach(t,.2,.18);p.z*=1+.045*reach(t,.14,.2);break;
    case 'boot':p.z*=1+.048*reach(t,.31,.25);break;
    case 'knee':p.z-=.006*reach(t,.91,.16);break;
    case 'body':
      if(kind===LEATHER)p.z*=1+.024*Math.sin(y*73+x*14)*reach(t,.38,.25);
      if(kind===METAL)p.z*=1.016;
      break;
    case 'cape':p.z+=.006*Math.sin(x*46+y*5)*(1-t);break;
  }
}

export function sculpt(src:T.BufferGeometry,part:string,hero:boolean,smooth:boolean){
  const geo=src.clone(),pos=geo.getAttribute('position'),normal=geo.getAttribute('normal'),color=geo.getAttribute('color');
  const local=new T.Vector3(),face=new T.Vector3(),sum=new T.Vector3(),other=new T.Vector3();
  const tags=new T.BufferAttribute(new Float32Array(pos.count*4),4);
  const original=src.getAttribute('normal'), albedo=src.getAttribute('color');
  const finish=src.getAttribute('finish');
  // The speaking skull pads position and morph positions to 2048, while
  // normals, colour and finish cover only the drawn triangles.
  const count=Math.min(pos.count,color.count,normal.count);
  const groups=new Map<string,number[]>(), groupAt:number[][]=[];
  const weights=new Float32Array(pos.count),index=src.index;
  const at=(i:number)=>index?index.getX(i):i;
  for(let j=0;j+2<(index?.count??count);j+=3){
    const a=at(j),b=at(j+1),c=at(j+2);
    local.fromBufferAttribute(pos,a);
    const area=face.fromBufferAttribute(pos,b).sub(local).cross(other.fromBufferAttribute(pos,c).sub(local)).length();
    for(const i of [a,b,c])weights[i]+=Math.sqrt(area);
  }
  geo.computeBoundingBox();
  const box=geo.boundingBox!, height=Math.max(.001,box.max.y-box.min.y);
  for(let i=0;i<count;i++){
    local.fromBufferAttribute(pos,i);
    const {x,y,z}=local,t=(y-box.min.y)/height;
    const kind=family(part,color.getX(i),color.getY(i),color.getZ(i),finish?.getX(i)??0);
    const key=[x,y,z].map(v=>Math.round(v*100000)).join(',');
    let g=groups.get(key);
    if(!g)groups.set(key,g=[]);
    g.push(i);groupAt.push(g);
    // Baked occlusion at sockets and garment overlaps, in the part's rest space.
    const seat=part==='head'?reach(y,.076,.055)*reach(z,-.045,.15):
      part==='body'?Math.max(reach(t,.85,.16),reach(t,.27,.071),reach(t,.63,.14)*Math.min(1,Math.abs(x)*6)):
      part==='tail'?reach(z,0,.09)*.65:part==='ear'?reach(t,0,.25):
      part==='eye'||part==='lid'?0:Math.max(reach(t,.96,.19),reach(t,.11,.12)*.47);
    const baked=finish?.getY(i)||1;
    tags.setXYZW(i,kind,seat*baked,0,Number(part==='head'||part==='lid'));
    if(hero){
      carve(part,local,t,kind);
      pos.setXYZ(i,local.x,local.y,local.z);
    }
  }
  for(let i=0;i<count;i++){
    const type=tags.getX(i);
    face.fromBufferAttribute(original,i);
    sum.setScalar(0);
    let wear=0,r=0,g=0,b=0,total=0;
    for(const j of groupAt[i]){
      if(tags.getX(j)!==type)continue;
      other.fromBufferAttribute(original,j);
      const dot=other.dot(face);
      wear=Math.max(wear,1-dot);
      if(dot<(type===FUR?.16:type===CLOTH?.49:.62))continue;
      const weight=weights[j]||1;
      sum.addScaledVector(other,weight);
      const ratio=(albedo.getX(j)+.001)/(albedo.getX(i)+.001);
      if(ratio>.42&&ratio<2.4&&Math.abs(albedo.getY(j)-albedo.getY(i))<.19){
        r+=albedo.getX(j)*weight;g+=albedo.getY(j)*weight;b+=albedo.getZ(j)*weight;total+=weight;
      }
    }
    tags.setZ(i,clamp(wear,0,1));
    if(!smooth||type>=METAL||part==='weapon'||!sum.lengthSq())continue;
    face.lerp(sum.normalize(),type===FUR?.98:.86).normalize();
    normal.setXYZ(i,face.x,face.y,face.z);
    if(total&&hero)color.setXYZ(i,r/total,g/total,b/total);
  }
  geo.setAttribute('pilotPaint',tags);
  if((src.getAttribute('position') as T.BufferAttribute).usage===T.DynamicDrawUsage){
    // The cape solver streams these attributes every frame on the original.
    geo.setAttribute('position',src.getAttribute('position'));
    geo.setAttribute('normal',src.getAttribute('normal'));
    geo.boundingSphere=src.boundingSphere;
    return geo;
  }
  // Round only long fur edges. Interpolate all channels together. Do not
  // change topology on rigged, grouped, indexed or morphable pieces.
  if(hero&&count===pos.count&&['head','ear','tail'].includes(part)&&!index&&!geo.groups.length&&!geo.hasAttribute('skinIndex')&&
    !Object.keys(geo.morphAttributes).length&&Object.values(geo.attributes).every(a=>a instanceof T.BufferAttribute&&!a.normalized)){
    const out=new T.BufferGeometry();
    const arrays=Object.entries(geo.attributes).map(([name,a])=>({name,a,data:[] as number[]}));
    const midpoints=new Map<string,T.Vector3>();
    function emit(i:number,j=i){
      for(const {a,data} of arrays)for(let k=0;k<a.itemSize;k++)data.push((a.getComponent(i,k)+a.getComponent(j,k))*.5);
      if(i===j)return;
      const xyz=arrays.find(o=>o.name==='position')!.data;
      const key=xyz.slice(-3).join(',');
      let point=midpoints.get(key);
      if(!point){
        const v=new T.Vector3().fromBufferAttribute(pos,i),w=new T.Vector3().fromBufferAttribute(pos,j);
        const n=new T.Vector3().fromBufferAttribute(normal,i),m=new T.Vector3().fromBufferAttribute(normal,j);
        const d=w.clone().sub(v);
        point=v.lerp(w,.5);
        if(n.dot(m)>.25&&tags.getX(i)===FUR&&tags.getX(j)===FUR){
          point.addScaledVector(n.add(m).normalize(),Math.min(.004,d.length()*.046)*Math.min(1,Math.abs(d.normalize().dot(m))*3));
        }
        midpoints.set(key,point);
      }
      point.toArray(xyz,xyz.length-3);
    }
    const span=part==='head'?.041:part==='ear'?.053:.081;
    const split=(i:number,j:number)=>local.fromBufferAttribute(pos,i).distanceToSquared(face.fromBufferAttribute(pos,j))>span*span;
    for(let i=0;i<pos.count;i+=3){
      const order=[i,i+1,i+2];
      const edges=order.map((a,k)=>split(a,order[(k+1)%3]));
      const count=edges.filter(Boolean).length;
      if(!count){emit(i);emit(i+1);emit(i+2);continue;}
      const start=count===2?(edges.indexOf(false)+1)%3:edges.indexOf(true);
      const a=order[start],b=order[(start+1)%3],c=order[(start+2)%3];
      if(count===1){emit(a);emit(a,b);emit(c);emit(a,b);emit(b);emit(c);continue;}
      emit(a,b);emit(b);emit(b,c);
      if(count===2){emit(a);emit(a,b);emit(c);emit(a,b);emit(b,c);emit(c);continue;}
      emit(a);emit(a,b);emit(a,c);emit(a,c);emit(b,c);emit(c);emit(a,b);emit(b,c);emit(a,c);
    }
    for(const {a,name,data} of arrays)out.setAttribute(name,new T.Float32BufferAttribute(data,a.itemSize));
    out.normalizeNormals();
    return out;
  }
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}
