import * as T from 'three/webgpu';
import {UNIT,type GeoAcc} from '../world/Geo';
import {architectureKit,ironwildPalette} from './IronwildKit';
import {finish} from './IronwildArchitecture';
import {gear as castGear} from './IronwildMechanics';
import {lodgeArt} from './LodgeArt';
import {turned} from './Heroic';
import {transformSince} from '../render/creatures/Sculpt';

const {iron,brass,steel}=ironwildPalette;
const sectors=new Map<string,T.BufferGeometry>();
// One casting in the XZ plane. Keep the tread flat and cut back both rims
// and the ends of the plate. Unit bounds keep the atlas projection local.
function casting(inner:number,outer:number,n:number){
  const key=[inner,outer,n].join('/');
  const cached=sectors.get(key);
  if(cached)return cached;
  const angle=Math.PI/n, span=2*outer*Math.sin(angle),depth=outer-inner*Math.cos(angle);
  const points:number[]=[];
  function ring(y:number,cut:number){
    const q=angle*(.982-cut),r=inner+cut*depth,R=outer-cut*depth;
    return [[-q,R],[q,R],[q,r],[-q,r]].map(([t,d])=>
      [Math.sin(t)*d/span,y,(Math.cos(t)*d-outer)/depth+.5]);
  }
  const low=ring(-.5,0),mid=ring(.24,0),top=ring(.5,.067);
  function face(a:number[],b:number[],c:number[],d:number[]){points.push(...a,...b,...c,...a,...c,...d)}
  face(top[0],top[1],top[2],top[3]);
  face(low[3],low[2],low[1],low[0]);
  for(const [a,b] of [[low,mid],[mid,top]])for(let i=0;i<4;i++){
    const j=(i+1)%4;
    face(a[i],a[j],b[j],b[i]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.computeVertexNormals();sectors.set(key,g);return g;
}

export function machineryV1(a:GeoAcc){
  const kit=architectureKit(()=>a),{b}=kit,art=lodgeArt(a);
  function race(inner:number,outer:number,n:number,y:number,h:number,colors:number[],band=1){
    const angle=Math.PI/n,depth=outer-inner*Math.cos(angle);
    for(let i=0;i<n;i++){
      const start=a.vertexCount;
      b(0,y,outer-depth/2,2*outer*Math.sin(angle),h,depth,colors[i%colors.length],0,
        casting(inner,outer,n),0,finish.steel,band);
      transformSince(a,start,new T.Matrix4().makeRotationY(2*i*angle));
    }
  }
  // Equal radius per tooth across both shafts. Offset the pinion by half a tooth.
  function gear(x:number,y:number,z:number,r:number,n:number,phase=0){
    const start=a.vertexCount;
    castGear(art,{radius:r+.084,bore:r*.653,teeth:n,thickness:.208,spokes:n/2,
      hub:r*.258,hubDepth:.326,bevel:.023,toothWidth:.48,spokeWidth:r*.144,seed:n,reinforced:true});
    transformSince(a,start,new T.Matrix4().makeRotationZ(phase).setPosition(x,y,z));
    turned(a,'z',x,y,z,[[-.47,.39*r],[-.19,.39*r],[-.146,.31*r],[-.08,.31*r]],12,iron);
  }
  function ram(x:number,y:number,z:number,h:number){
    for(const [t,len,d,c] of [[.5,1,.19,steel],[.28,.56,.35,iron],[.08,.09,.43,brass],[.55,.07,.4,brass],[.95,.1,.36,iron]])
      b(x,y+h*t,z,d,len*h,d,c,0,UNIT.cyl,0,finish.steel,1);
  }
  return {...kit,race,gear,ram};
}
