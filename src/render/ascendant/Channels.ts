import {CatmullRomCurve3,Vector3} from 'three/webgpu';
import {GeoAcc} from '../../world/Geo';
import {mix,tri,type V3} from '../creatures/Sculpt';
import {lerp,polyDist,vnoise} from '../../core/math';
import {ground as elevation, point,type Land} from './Coasts';

type Corner={p:V3;distance:number};

/** Cut shorebound paths into the actual triangles of the land. Subdivide
 * only the faces near a path so a small tributary can't disappear between
 * two high vertices. The same facets carry the water down the cliff. */
export function channels(ground:GeoAcc,layer:GeoAcc,ways:number[][][],kind:'river'|'lava'|'road'){
  if(!ways.length)return [];
  const paths=ways.map(line=>{
    const curve=new CatmullRomCurve3(line.map(([u,v])=>{
      const [x,z]=point(u,v);
      return new Vector3(x,0,z);
    }));
    return curve.getSpacedPoints(Math.ceil(curve.getLength()/.64)).map(p=>[p.x,p.z]);
  });
  const fire=kind==='lava',road=kind==='road';
  const width=road?.18:fire?.25:.38;
  const pos=ground.pos;
  const end=pos.length;
  const height=road?.071:.029;
  function vertex(p:V3):Corner{
    const d=polyDist(paths,p[0],p[2]);
    const w=road?width:width*(.73+.63*vnoise(p[0]*.75,p[2]*.75,8));
    return {p,distance:d-w};
  }
  function midpoint(a:Corner,b:Corner){
    return vertex([(a.p[0]+b.p[0])/2,(a.p[1]+b.p[1])/2,(a.p[2]+b.p[2])/2]);
  }
  function patch(a:Corner,b:Corner,c:Corner,depth:number){
    const d=Math.min(a.distance,b.distance,c.distance);
    if(d>(1.9/(1<<depth)))return;
    if(depth<2){
      const u=midpoint(a,b),v=midpoint(b,c),w=midpoint(c,a);
      patch(a,u,w,depth+1);patch(u,b,v,depth+1);patch(w,v,c,depth+1);patch(u,v,w,depth+1);
      return;
    }
    if(d>=0)return;
    const edge=[a,b,c],face:V3[]=[];
    for(let i=0;i<3;i++){
      const u=edge[i],v=edge[(i+1)%3];
      if(u.distance<0)face.push(u.p);
      if((u.distance<0)===(v.distance<0))continue;
      const t=u.distance/(u.distance-v.distance);
      face.push([lerp(u.p[0],v.p[0],t),lerp(u.p[1],v.p[1],t),lerp(u.p[2],v.p[2],t)]);
    }
    const deep=Math.min(1,-d/width);
    const foam=Math.min(1,Math.max(0,(.58-normalY)*2));
    const tone=road?0xf3d494:fire?mix(0xe33704,0xffbb12,deep):
      mix(mix(0x60d1be,0x10658e,deep),0x81e7f6,foam);
    for(let i=2;i<face.length;i++)tri(layer,face[0],face[i-1],face[i],tone);
  }
  function read(i:number){
    return vertex([pos[i],pos[i+1]+height,pos[i+2]]);
  }
  let normalY=1;
  for(let i=0;i<end;i+=9){
    const a=read(i);
    if(a.distance>2)continue;
    normalY=ground.nor[i+1];
    patch(a,read(i+3),read(i+6),0);
  }
  return paths;
}

// Build stone piers and timber decks where a road actually crosses a river.
export function bridges(a:GeoAcc,land:Land,roads:number[][][],rivers:number[][][]){
  for(const road of roads)for(let i=1;i<road.length;i++){
    const [x,z]=road[i-1],dx=road[i][0]-x,dz=road[i][1]-z;
    for(const river of rivers)for(let j=1;j<river.length;j++){
      const [p,q]=river[j-1],u=river[j][0]-p,v=river[j][1]-q;
      const det=dx*v-dz*u;
      if(Math.abs(det)<1e-6)continue;
      const t=((p-x)*v-(q-z)*u)/det,s=((p-x)*dz-(q-z)*dx)/det;
      if(t<0||t>=1||s<0||s>=1)continue;
      const cx=x+t*dx,cz=z+t*dz,angle=Math.atan2(dx,dz);
      const step=(d:number,side:number):V3=>{
        const X=cx+Math.sin(angle)*d+Math.cos(angle)*side;
        const Z=cz+Math.cos(angle)*d-Math.sin(angle)*side;
        return [X,elevation(land,X,Z)+.135+.14*(1-d*d),Z];
      };
      for(let k=-5;k<=5;k++){
        const d=k*.177;
        a.box(...step(d,0),.68,.106,.19,k%2?0x9c5c2a:0xb47741,0,angle);
        for(const sign of [-1,1]){
          const [X,Y,Z]=step(d,.297*sign);
          if(k%3===0)a.box(X,Y,Z,.092,.61,.092,0x5c3e2b,0,angle);
          a.box(X,Y+.246,Z,.064,.067,.22,0x6b3924,0,angle);
        }
      }
    }
  }
}
