import * as T from 'three/webgpu';
import {foxDigits} from '../render/creatures/Paw';
import {LEATHER} from './FoxSculpt';
import {atlasUV} from './FoxAtlas';

// Millimetres in the Paw bind frame. Each row carries the rest position,
// leather value and sixteen bone influences through the same subdivision.
type Point=number[];
type Face=number[];
const mean=(a:Point[])=>a[0].map((_,k)=>a.reduce((v,p)=>v+p[k],0)/a.length);

function roundLeather(vertices:Point[],faces:Face[]){
  // Catmull-Clark on the closed control cage. Shared edge indices also
  // keep the webbing welded when adjacent fingers curl independently.
  const centers=faces.map(f=>mean(f.map(i=>vertices[i])));
  const edges=new Map<number,{a:number,b:number,faces:number[],index:number}>();
  const incident=vertices.map(()=>[] as number[]);
  const neighbors=vertices.map(()=>[] as number[]);
  const key=(a:number,b:number)=>Math.min(a,b)*vertices.length+Math.max(a,b);
  faces.forEach((f,j)=>f.forEach((a,i)=>{
    const b=f[(i+1)%f.length],id=key(a,b);
    incident[a].push(j);neighbors[a].push(b);
    let edge=edges.get(id);
    if(!edge)edges.set(id,edge={a,b,faces:[],index:0});
    edge.faces.push(j);
  }));
  const points=vertices.map((p,i)=>{
    const n=incident[i].length;
    const center=mean(incident[i].map(j=>centers[j]));
    const adjacent=mean(neighbors[i].map(j=>vertices[j]));
    return p.map((x,k)=>(center[k]+adjacent[k]+(n-2)*x)/n);
  });
  for(const edge of edges.values()){
    edge.index=points.length;
    points.push(mean([vertices[edge.a],vertices[edge.b],...edge.faces.map(j=>centers[j])]));
  }
  const triangles:number[]=[];
  faces.forEach((f,j)=>{
    const center=points.push(centers[j])-1;
    f.forEach((a,i)=>{
      const b=edges.get(key(a,f[(i+1)%f.length]))!.index;
      const d=edges.get(key(a,f[(i+f.length-1)%f.length]))!.index;
      triangles.push(a,b,center,a,center,d);
    });
  });
  return {points,triangles};
}

export function foxGlove(side:number,leather:number,level:number){
  const vertices:Point[]=[],faces:Face[]=[];
  function point(x:number,y:number,z:number,value:number,bone=0,blend=0){
    const p=[x,y,z,value,...Array(16).fill(0)];
    p[4+bone]=1-blend;
    if(blend)p[5+bone]=blend;
    return vertices.push(p)-1;
  }
  // Only the wrist and webbing have interior grid points.
  const rows=[
    [72,4,31,38,.66],[53,7,33,41,.84],[43,9,33,42,1.15],
    [28,12,32,48,1.06],[10,15,30,50,1.08],[-7,16,27,49,1.17],[-21,16,18,47,.76]
  ];
  const grid=rows.map(([z,x,w,h,tone],r)=>{
    const ids:number[][]=[];
    for(let j=0;j<=4;j++){
      ids[j]=[];
      const v=(j-2)/2;
      for(let i=0;i<=2;i++){
        if(i===1&&j>0&&j<4&&r!==0&&r!==rows.length-1)continue;
        const u=i-1;
        const arch=(1-v*v);
        // Round the heel of the thumb into the palm, fading toward the wrist.
        const pad=i===0?[0,0,3,9,12,7,0][r]*[0,0,.45,1,.6][j]:0;
        ids[j][i]=point(x+u*w*(1-.31*v*v)-pad,v*h+pad*.48,z+Math.min(1,r/5)*(6*v*v-2*v-3*arch*u),
          tone*(1+.14*u-.12*v*v)*(r===5&&i===2?1.28:1));
      }
    }
    return ids;
  });
  const loop=(g:number[][],j:number)=>[g[j][0],g[j+1][0],g[j+1][1],g[j+1][2],g[j][2],g[j][1]];
  for(let j=0;j<4;j++)faces.push(loop(grid[0],j).reverse());
  const rim=(g:number[][])=>[...g.map(row=>row[0]),g[4][1],...g.map(row=>row[2]).reverse(),g[0][1]];
  for(let r=1;r<grid.length;r++){
    const a=rim(grid[r-1]),b=rim(grid[r]);
    a.forEach((v,i)=>{
      if(i===3&&(r===4||r===5))return; // thumb socket
      const k=(i+1)%a.length;
      faces.push([v,a[k],b[k],b[i]]);
    });
  }
  const thumb=[grid[3][3][0],grid[3][4][0],grid[4][4][0],grid[5][4][0],grid[5][3][0],grid[4][3][0]];
  foxDigits.forEach(([bx,by,bz,length,radius],j)=>{
    let prev=j===4?thumb:loop(grid[grid.length-1],3-j);
    const base=1+j*3;
    const slices=[
      [.13,1.07,1.12],[.23,1.04,1],[.39,.93,.91],[.47,1.01,1.15],
      [.52,1.02,1.17],[.575,.91,.87],[.69,.85,.96],[.755,.91,1.13],
      [.81,.86,.94],[.92,.83,1.08],[.99,.62,1.2],[1.035,.26,1.04]
    ];
    for(const [k,[u,width,tone]] of slices.entries()){
      // Drop intermediate loops at distance, retain both knuckle crests.
      if((j===4?k===0:k===1)||(level<3&&[3,6,8].includes(k)))continue;
      const bone=u<.61?base:base+1;
      const blend=u<.61?T.MathUtils.smoothstep(u,.34,.61):T.MathUtils.smoothstep(u,.64,.87);
      const ring:number[]=[];
      for(let i=0;i<6;i++){
        const a=((j===4?6:7)-2*i)*Math.PI/6,x=Math.cos(a),y=Math.sin(a);
        const pad=radius*1000*width;
        // Sweep the thumb out from the palm before tapering into the pad.
        if(j===4){
          const flare=1-T.MathUtils.smoothstep(u,.18,.85);
          const thickness=radius*1000*(1.03-.21*u+.26*flare)*Math.min(1,width/.8);
          ring.push(point(bx*1000-9*flare-6+x*thickness,
            by*1000+2*flare+y*thickness,
            bz*1000-length*1000*u-2*flare-6*x*flare,1+.06*x+.12*u,bone,blend));
          continue;
        }
        ring.push(point(bx*1000+x*pad*1.34,
          by*1000+y*pad*1.03,
          bz*1000-length*1000*u-2*x*(1-u),tone*(1+.16*x-.06*y*y),bone,blend));
      }
      prev.forEach((v,i)=>faces.push([v,prev[(i+1)%6],ring[(i+1)%6],ring[i]]));
      prev=ring;
    }
    faces.push(prev);
  });
  return finishGlove(vertices,faces,side,leather);
}

export function finishGlove(vertices:Point[],faces:Face[],side:number,leather:number){
  const {points,triangles}=roundLeather(vertices,faces);
  if(side<0)triangles.reverse();
  const g=new T.BufferGeometry(),base=new T.Color(leather);
  const positions:number[]=[],color:number[]=[],skin:number[]=[],weights:number[]=[],paint:number[]=[],finish:number[]=[],uv:number[]=[];
  for(const p of points){
    const [x,y,z,tone]=p;
    positions.push(side*x*.001,y*.001,z*.001);
    color.push(base.r*tone*1.46,base.g*tone*1.35,base.b*tone*1.31);
    paint.push(LEATHER,.08,Math.max(0,tone-1),0);finish.push(.68,1);
    uv.push(...atlasUV(12,.033+.934*(y+55)/110,.54+.435*(z+116)/192));
    const bones=p.slice(4).map((w,i)=>({w,i})).sort((a,b)=>b.w-a.w).slice(0,4);
    const sum=bones.reduce((s,b)=>s+b.w,0);
    for(const b of bones){skin.push(b.i);weights.push(b.w/sum);}
  }
  g.setIndex(triangles);
  for(const [name,data,size] of [['position',positions,3],['color',color,3],['uv',uv,2],
    ['skinWeight',weights,4],['pilotPaint',paint,4],['finish',finish,2]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
  g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}
