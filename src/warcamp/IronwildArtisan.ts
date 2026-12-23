import * as T from 'three/webgpu';
import {UNIT, type GeoAcc} from '../world/Geo';
import {architectureKit,ironwildPalette} from './IronwildKit';
import {canopy} from './IronwildCloth';
import {finish} from './IronwildArchitecture';
import {hewn,turned} from './Heroic';
import {furnishings} from './IronwildProps';

// Convex eight-sided sections. A station specifies height, half-width,
// half-depth, corner cut and lateral offset. Coordinates are in unit space.
type Station=[number,number,number,number,number];
const cache=new Map<string,T.BufferGeometry>();
function chisel(key:string,stations:Station[],axis=1){
  const old=cache.get(key);
  if(old)return old;
  const points:number[]=[];
  const rings=stations.map(([t,w,d,c,shift])=>
    [[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c],[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c]]
      .map(([u,v])=>axis===1?[u+shift,t,-v]:axis===2?[u+shift,v,t]:[t,u+shift,v]));
  for(let j=1;j<rings.length;j++)for(let i=0;i<8;i++){
    const a=rings[j-1],b=rings[j],k=(i+1)%8;
    points.push(...a[i],...a[k],...b[i],...b[i],...a[k],...b[k]);
  }
  const a=rings[0],b=rings[rings.length-1];
  for(let i=1;i<7;i++)points.push(...a[0],...a[i+1],...a[i],...b[0],...b[i],...b[i+1]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.computeVertexNormals();cache.set(key,g);return g;
}

// Neck, lip, notch, tail kick. Two field cuts, bell eave, ridge,
// clipped corner and pierced-looking flared verge shoe.
const cuts=[[.462,.493,.061,0],[.476,.489,.134,-.043],[.451,.5,.073,.203],
  [.36,.489,.19,.08],[.471,.41,.178,-.065],[.37,.5,.13,.126]];
export function shingle(id:number,side=1){
  const [neck,lip,notch,kick]=cuts[id];
  const sections:Station[]=[[-.5,.337,neck,.11,0],[.394,.491,lip,notch,0],[.5,.327,lip-.041,notch,kick]];
  if(side<0){sections.reverse();for(const p of sections)p[0]*=-1;}
  return chisel('tile'+id+':'+side,sections,id===3?2:0);
}
export const tenon=()=>chisel('tenon',[[-.5,.48,.49,.084,0],[-.349,.5,.5,.07,0],
  [-.31,.434,.443,.058,0],[.29,.462,.46,.072,-.012],[.39,.5,.5,.074,0],[.5,.466,.462,.09,0]]);
export const ferrule=()=>chisel('shoe',[[-.5,.444,.433,.09,0],[-.359,.5,.5,.11,0],[.406,.5,.5,.116,0],[.5,.4,.422,.073,0]],2);
const {heart,iron,brass,gold,oak}=ironwildPalette;
export function artisanKit(a:GeoAcc,kit:ReturnType<typeof architectureKit>){
  const {b,disc,rod}=kit;
  const props=furnishings(a,kit);
  function stone(x:number,y:number,z:number,l:number,h:number,d:number,seed:number){
    const i=Math.abs(seed)%4;
    const shape=chisel('pier'+i,[[-.5,.427,.444,.097,0],[-.34,.495,.49,.063+.018*i,-.009],
      [.32,.48,.501,.131-.022*i,.011],[.5,.409,.421,.078,.029-i*.021]]);
    const start=a.vertexCount;
    b(x,y,z,l,h*.975,d,[0x93869d,0xb29c99,0x736983,0xa997a4][i],(i-1.47)*.023,shape,0,finish.stone);
    for(let k=3*start;k<a.pos.length;k+=3){
      const top=a.nor[k+1];
      const f=top<-.16?.245:top>.24?1.31:.746+.54*(a.pos[k+1]-y)/h;
      if(top>.24){
        // Light catches the broken shoulder, falling off toward mortar.
        const edge=top<.98?.081:.026;
        a.col[k]+=edge;a.col[k+1]+=edge*.78;a.col[k+2]+=edge*.49;
      }
      a.col[k]*=f;a.col[k+1]*=f;a.col[k+2]*=f*1.097;
    }
  }
  function lantern(){
    kit.hangingLamp(0,0,0);
    turned(a,'y',0,0,0,[[.235,.26],[.27,.252],[.349,.109],[.382,.081]],6,heart);
    turned(a,'y',0,0,0,[[-.36,.026],[-.289,.126],[-.254,.226]],6,brass);
    for(const s of [-1,1])rod(s*.114,.192,-s*.114,-.19,.176,.019,brass);
    disc(0,0,.19,.065,.042,gold);
  }
  function barrel(x:number,z:number,r:number,h:number){
    props.barrel(x,z,r,h);
    for(const [y,w] of [[.455,1],[.895,.91]]){
      b(x,.043+y*h,z+r*w,.177,.179,.081,brass,0,ferrule());
      disc(x,.043+y*h,z+r*w+.058,.079,.064,iron);
    }
    turned(a,'y',x,h+.052,z,[[-.026,r*.796],[.023,r*.829],[.048,r*.72]],12,oak);
    disc(x+.18,h*.718,z+r*.921,.107,.099,heart);
  }
  function garden(x:number,y:number,z:number,w:number,count:number,trailing=false){
    b(x,y,z,w,.251,.48,heart,0,hewn(0,3));
    b(x,y+.098,z+.211,w+.058,.057,.123,brass);
    const blade=chisel('blade',[[-.5,.017,.019,.01,0],[.091,.494,.44,.156,.014],[.5,.143,.17,.076,-.042]]);
    for(let j=0;j<count;j++){
      const u=x+w*((j+.5)/count-.5),v=y+[.313,.421,.36,.457,.302][j];
      for(let k=0;k<4;k++)b(u+.097*(k-1.5),v-.134,z+.26,.213,.41,.123,
        [0x345120,0x789127,0x21441f,0x577b25][k],k*1.74,blade,0,finish.leaf);
      for(let n=0;n<2;n++){
        const xx=u+.103*n,yy=v-.112*n,zz=z+.35+.044*n;
        for(let t=0;t<5;t++){
          const angle=1.257*t+j;
          b(xx-.078*Math.sin(angle),yy+.078*Math.cos(angle),zz,.114,.164,.086,
            [0xff90a8,0xffdbb1,0xe94b85][(j+n)%3],angle,UNIT.ico,.39,finish.plain);
        }
        disc(xx,yy,zz+.056,.076,.061,gold);
      }
    }
    if(trailing)for(let j=0;j<7;j++){
      const u=x+Math.sign(x)*(.49+.093*Math.sin(.91*j));
      b(u,y-.121*j,z+.37,.192,.324,.124,j%2?0x3f672b:0x799328,Math.PI+.72*(j%2?1:-1),blade,0,finish.leaf);
    }
  }
  function valance(){
    // Hide the rail behind the cloth even at the deepest point of its sag.
    const fittings={...kit,b:(...args:Parameters<typeof b>)=>{
      if(args[3]>5){args[1]-=.137;args[2]-=.128;}
      b(...args);
    }};
    canopy(a,fittings,11,0x9b142b);
  }
  return {stone,lantern,barrel,garden,valance};
}
