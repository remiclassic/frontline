import {signatures,visibility} from './MotorVisibility';
import * as T from 'three/webgpu';

// A camera anywhere within a box is behind a triangle iff even the corner
// furthest along its normal lies behind it. Keep the entire cloth assembly:
// the animated outline can extend past the rest plane.
const views=[
  {x:38,y:6.8,z:-16,hx:4.5,hy:2.8,hz:18}, // apron, looking into the bay
  {x:38,y:6.4,z:10,hx:5.9,hy:2.39,hz:3.1}, // below the trusses
  {x:38,y:6.49,z:41,hx:6.86,hy:2.48,hz:22}, // behind the rear wall
];

export function garageRanges(mesh:T.Mesh,skyline:number){
  const g=mesh.geometry,p=g.attributes.position,motion=g.attributes.streetDetail;
  const full=g.index!,ranges:number[]=g.userData.ranges;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  // Bucket near faces before distant ones within each LOD. Stable buckets
  // preserve painter order at joints, with no per-frame sorting or uploads.
  const lists=views.map(()=>({buckets:Array.from({length:28},()=>[] as number[]),
    indices:[] as number[],counts:[] as number[],end:0}));
  const aboveDeck=(v:T.Vector3)=>Math.abs(v.x-38)<7.39&&v.z>7.46&&v.z<18.54&&
    v.y>11.62-.315*Math.abs(v.x-38);
  const levels:number[]=[],canonical:number[]=[];
  const remap=new Int32Array(p.count).fill(-1);
  let live=0;
  // Bevel diagonals may differ between JS engines. Keep each affected
  // 64-triangle block in full and reject the entire bake on layout drift.
  const valid=signatures.map((expected,block)=>{
    let hash=2166136261;
    for(let k=block*192;k<Math.min(full.count,block*192+192);k++){
      const j=full.getX(k)*3;
      for(let n=j;n<j+3;n++)hash=Math.imul(hash^Math.round(p.array[n]*1000),16777619);
    }
    return hash===expected;
  });
  const baked=g.userData.baked=visibility.length*3===full.count&&valid.filter(v=>!v).length<=12;
  const map=(id:number)=>remap[id]<0?(remap[id]=live++):remap[id];
  let i=0;
  for(const end of [skyline,...ranges]){
    for(;i<end;i+=3){
      const x=full.getX(i),y=full.getX(i+1),z=full.getX(i+2);
      const cloth=motion.getX(x)||motion.getX(y)||motion.getX(z);
      a.fromBufferAttribute(p,x);b.fromBufferAttribute(p,y);c.fromBufferAttribute(p,z);
      // Animated cloth can reveal the surfaces immediately behind it.
      const banner=Math.abs(a.x-38)>5.3&&a.z<8.2&&a.y<9.5;
      const mask=!baked||!valid[i/192|0]||cloth||banner?15:parseInt(visibility[i/3],16);
      if(!mask)continue;
      const u=map(x),v=map(y),w=map(z);
      canonical.push(u,v,w);
      const rear=Math.min(a.z,b.z,c.z)>18.05;
      const room=Math.max(a.z,b.z,c.z)<17.68;
      const within=Math.max(Math.abs(a.x-38),Math.abs(b.x-38),Math.abs(c.x-38))<6.86&&
        Math.max(a.y,b.y,c.y)<9.27&&Math.min(a.y,b.y,c.y)>4;
      const overhead=aboveDeck(a)&&aboveDeck(b)&&aboveDeck(c)&&
        (Math.min(a.x,b.x,c.x)>=38||Math.max(a.x,b.x,c.x)<=38);
      const bucket=Math.min(27,Math.max(0,Math.floor((a.z+b.z+c.z)*(2/3)-11)));
      const normal=b.sub(a).cross(c.sub(a));
      const d=normal.dot(a);
      for(let j=0;j<views.length;j++){
        if(!(mask&(2<<j)))continue;
        if(!cloth){
          const eye=views[j];
          if(normal.x*eye.x+normal.y*eye.y+normal.z*eye.z+Math.abs(normal.x)*eye.hx+Math.abs(normal.y)*eye.hy+
            Math.abs(normal.z)*eye.hz<d-1e-6)continue;
          // The opaque back wall spans x ±6.9, height 0..5.3, z 17.698..18.042.
          if(within&&eye.y+eye.hy<9.29&&(j===2?room:rear))continue;
          // From beneath the eaves, a ray to either roof half must cross
          // the continuous deck. Keep all overhangs beyond its footprint.
          if(j===1&&overhead&&a.z>8.6&&p.getZ(y)>8.6&&p.getZ(z)>8.6)continue;
        }
        lists[j].buckets[j===2?27-bucket:bucket].push(u,v,w);
      }
    }
    levels.push(canonical.length);
    for(const list of lists){
      for(const bucket of list.buckets){
        for(const id of bucket)list.indices.push(id);
        bucket.length=0;
      }
      list.counts.push(list.indices.length);
    }
  }
  g.userData.ranges=levels.slice(1);
  let length=canonical.length;
  for(const list of lists){list.end=length;length+=list.indices.length}
  const index=live>65535?new Uint32Array(length):new Uint16Array(length);
  index.set(canonical);
  // The structural tier contains the walls behind the fixtures. Submit
  // the fixtures first so early depth rejection skips covered wall pixels.
  // Each regional LOD is a suffix, keeping a single copy of each triangle.
  for(const list of lists){
    let dst=list.end;
    for(let k=list.counts.length-1;k>=0;k--){
      const from=k?list.counts[k-1]:0;
      for(let n=from;n<list.counts[k];n++)index[dst++]=list.indices[n];
    }
    list.end=dst;
    list.indices.length=0;
  }
  g.setIndex(new T.BufferAttribute(index,1));
  // Compact every stream in first-use order. Keep HDR paint at full precision.
  for(const [name,attr] of Object.entries(g.attributes)){
    const normal=name==='normal',paint=name==='color'&&attr.array.every(x=>x>=0&&x<=1);
    const size=normal||paint?4:attr.itemSize;
    const data=normal?new Int16Array(live*4):paint?new Uint16Array(live*4):attr.array.slice(0,live*size);
    for(let k=0;k<p.count;k++){
      const dest=remap[k];
      if(dest<0)continue;
      for(let j=0;j<attr.itemSize;j++){
        const value=attr.array[k*attr.itemSize+j];
        data[dest*size+j]=normal?Math.round(value*32767):paint?Math.round(value*65535):value;
      }
      if(paint)data[dest*4+3]=65535;
    }
    g.setAttribute(name,new T.BufferAttribute(data,size,normal||paint||attr.normalized));
  }
  g.setDrawRange(0,canonical.length);
  g.userData.skyline=skyline;
  // Preserve the district's canonical LOD outside each draw, including for
  // shadow cascades, editor inspection, ray tests and secondary cameras.
  // The first shadow receiver can trigger a nested shadow draw after its
  // color range is selected. Restore that exact slice before shading resumes.
  let saved=0,shadow=false,shadowStart=0,shadowCount=0;
  mesh.onBeforeShadow=()=>{
    shadow=true;shadowStart=g.drawRange.start;shadowCount=g.drawRange.count;
    g.setDrawRange(0,skyline);
  };
  mesh.onAfterShadow=()=>{g.setDrawRange(shadowStart,shadowCount);shadow=false};
  mesh.onBeforeRender=(_r,_s,camera)=>{
    if(shadow)return;
    saved=g.drawRange.count;
    if(!(camera instanceof T.PerspectiveCamera))return;
    const level=levels.indexOf(saved);
    if(level<0)return;
    const e=camera.matrixWorld.elements;
    for(let j=0;j<views.length;j++){
      const eye=views[j];
      if(Math.abs(eye.x-e[12])<=eye.hx&&Math.abs(eye.y-e[13])<=eye.hy&&Math.abs(eye.z-e[14])<=eye.hz){
        const count=lists[j].counts[level];
        g.setDrawRange(lists[j].end-count,count);
        break;
      }
    }
  };
  mesh.onAfterRender=()=>{if(!shadow)g.setDrawRange(0,saved)};
}
