import { ShapeUtils, Vector2 } from 'three/webgpu';
import { stitchMarks, type Stitch } from '../../../core/Stitches';
import type { GeoAcc } from '../../../world/Geo';
import { fine, loft, ring, shade, tri, type V3 } from '../Sculpt';

// Flatten the catalogue's little embroidered designs once, in their own
// 26-unit frame. No canvas, image textures or extra draw calls per badge.
type Facet = [Vector2,Vector2,Vector2,number];
const dies = new Map<string,Facet[]>();
function die(key:string) {
  const cached=dies.get(key);
  if(cached)return cached;
  const facets:Facet[]=[];
  const stream=stitchMarks[key].match(/[MLHVQCZA]|-?(?:\d+\.?\d*|\.\d+)/g)!;
  let i=0, op='', p=new Vector2(), path:Vector2[]=[];
  const number=()=>Number(stream[i++]);
  const point=()=>new Vector2(number(),number());
  const to=(q:Vector2)=>{path.push(q);p=q;};
  function end(closed:boolean){
    if(path.length<2)return;
    const open=key==='ring'||key==='globe'||key==='needle'||key==='chair'||key==='book'||key==='note';
    const filled=closed&&!open&&path.length>2;
    if(filled){
      for(const [a,b,c] of ShapeUtils.triangulateShape(path,[]))
        facets.push([path[a],path[b],path[c],0]);
    }
    // Short open paths over an enamel face are incised in a darker tone.
    const width=key==='paw'?1.42:open?.97:.71;
    const layer=filled||open?1:2;
    for(let k=0;k<path.length-(closed?0:1);k++){
      const a=path[k],b=path[(k+1)%path.length];
      const v=b.clone().sub(a).normalize().multiplyScalar(width);
      if(v.lengthSq()===0)continue;
      const n=new Vector2(-v.y,v.x);
      const start=a.clone().addScaledVector(v,-.33),finish=b.clone().addScaledVector(v,.33);
      const l=start.clone().sub(n),r=start.clone().add(n);
      const L=finish.clone().sub(n),R=finish.clone().add(n);
      facets.push([l,L,R,layer],[l,R,r,layer]);
    }
    path=[];
  }
  while(i<stream.length){
    if(/[A-Z]/.test(stream[i]))op=stream[i++];
    switch(op){
      case 'M': end(false);to(point());op='L';break;
      case 'L': to(point());break;
      case 'H': to(new Vector2(number(),p.y));break;
      case 'V': to(new Vector2(p.x,number()));break;
      case 'Z': end(true);break;
      case 'Q': case 'C': {
        const a=p,b=point(),c=point(),d=op==='C'?point():undefined;
        for(let k=1;k<=4;k++){
          const t=k/4,u=1-t;
          to(d?a.clone().multiplyScalar(u**3).addScaledVector(b,3*t*u*u).addScaledVector(c,3*t*t*u).addScaledVector(d,t**3)
            :a.clone().multiplyScalar(u*u).addScaledVector(b,2*t*u).addScaledVector(c,t*t));
        }
        break;
      }
      // The growth rings and globe use single, nearly closed circles.
      case 'A': {
        const radius=number(); i+=6;
        for(let k=1;k<=16;k++)to(new Vector2(Math.cos(k*Math.PI/8)*radius,Math.sin(k*Math.PI/8)*radius));
        break;
      }
      default:throw new Error('Unknown catalogue mark command '+op);
    }
  }
  end(false);
  dies.set(key,facets);
  return facets;
}

// Pass the local X, downward and outward axes as a surface so that the same
// mark sits on a breastplate, first-person cuff, or curved cloth yoke.
export type Surface=(u:number,v:number,h:number)=>V3;
export function inlay(a:GeoAcc,s:Stitch,at:Surface,reverse=false){
  const key=s.style[4],colors=[s.colors[3],s.colors[2],s.colors[1]];
  if(key==='poppy'||key==='claw'||key==='star')colors[0]=colors[1];
  if(key==='apple')colors[0]=0xef4741;
  if(['paw','lizard','candles','wheat','bell','apple','flag','acorn'].includes(key))colors[2]=s.colors[3];
  for(const [p,q,r,layer] of die(key)){
    const pos=(pt:Vector2)=>at(pt.x/13,pt.y/13,.025+layer*.022);
    const flip=(q.x-p.x)*(r.y-p.y)<(r.x-p.x)*(q.y-p.y);
    tri(a,pos(p),pos(flip!==reverse?r:q),pos(flip!==reverse?q:r),colors[layer]);
  }
}

/** A stepped bezel. The slightly deeper first ring sinks into the crown. */
export function seal(a:GeoAcc,s:Stitch,x:number,y:number,z:number,r:number,side=-1){
  const [,night,trim,enamel]=s.colors;
  const rim=(k:number,h:number)=>ring('z',[x,y,z+side*r*h],r*k,r*k,14);
  const lip=rim(.91,.13);
  // Two enamel notches remain visible on seals with a line-only emblem.
  loft(a,[rim(.98,-.46),rim(1,0),lip],(p,n)=>
    Math.abs(p.x-x)<.28*r&&Math.abs(p.y-y)>.69*r?enamel:n.y<-.3?shade(trim,.65):trim,{capStart:true});
  loft(a,[lip,rim(.9,.15)],night,{capEnd:true});
  if(fine())inlay(a,s,(u,v,h)=>[x+r*u*.91,y-r*v*.91,z+side*r*(.15+h)],side>0);
  else loft(a,[rim(.58,.15),rim(.49,.23)],enamel,{capEnd:true});
}

/** A leaf or folded feather with independent width and ridge directions. */
export function vane(a:GeoAcc,from:V3,tip:V3,across:V3,ridge:V3,color:number,flared=false){
  const ribs=(t:number,w:number)=>{
    const uv=(u:number,v:number):V3=>[
      from[0]*(1-t)+tip[0]*t+w*(u*across[0]+v*ridge[0]),
      from[1]*(1-t)+tip[1]*t+w*(u*across[1]+v*ridge[1]),
      from[2]*(1-t)+tip[2]*t+w*(u*across[2]+v*ridge[2])];
    return [uv(-1,0),uv(0,1),uv(1,0),uv(0,-.33)];
  };
  loft(a,[ribs(.28,flared?.58:1),ribs(flared?.77:.62,flared?1:.77)],
    (_,n)=>n.y>.42?shade(color,1.2):n.z>.33?shade(color,.78):color,{capStart:from,capEnd:tip});
}

/** Hollow brass orbit. Gaps are cut into the band rather than painted. */
export function orbit(a:GeoAcc,centre:V3,w:number,h:number,r:number,trim:number,breaks=0,slope=0){
  const n=fine()?36:18;
  const rib=(i:number):V3[]=>{
    const t=i/n*Math.PI*2,x=Math.sin(t),y=Math.cos(t);
    return [[-1,0],[0,1],[1,0],[0,-1]].map(([u,v])=>[
      centre[0]+(w+u*r)*x,centre[1]+(h+u*r)*y,centre[2]+v*r+x*slope]);
  };
  for(let j=0;j<n;j++){
    if(breaks&&j%Math.floor(n/breaks)===0)continue;
    loft(a,[rib(j),rib(j+1)],(_,normal)=>normal.y<-.2?shade(trim,.65):trim,
      {capStart:!!breaks,capEnd:!!breaks});
  }
}
