import * as T from 'three/webgpu';
import {type GeoAcc,UNIT} from '../world/Geo';
import {loft,tri,transformSince,type V3} from '../render/creatures/Sculpt';
import {hewn,turned} from './Heroic';
import {finish,Architecture} from './IronwildArchitecture';
import {ferrule,shingle} from './IronwildArtisan';
import {shake} from './LodgeCuts';
import {machineryV1} from './IronwildMachinery';
import {ironwildPalette} from './IronwildKit';

const {iron,ink,brass,steel}=ironwildPalette;
const timber=0x60392b,edge=0x997044,copper=0x985437,pi=Math.PI,sides=[-1,1];
// Orthographic support polygons from the Siege MechView in the seated pose.
// Each outline follows one actual carriage, shoulder, gauntlet or leg mesh.
const siege=[
  [[117,390],[112,496],[75,545],[20,560],[-75,545],[-112,496],[-117,384],[-104,310],[-52,236],[-26,234],[52,236],[104,310]],
  [[197,481],[197,555],[181,569],[162,579],[108,569],[93,555],[92,408],[119,318],[171,318]],
  [[184,248],[179,346],[114,350],[105,295],[108,208],[122,190],[167,190]],
  [[-92,403],[-93,555],[-108,569],[-127,579],[-181,569],[-197,555],[-171,318],[-119,318]],
  [[-95,308],[-95,351],[-115,363],[-145,368],[-195,351],[-195,294],[-145,276],[-95,294]],
  [[113,230],[102,268],[93,274],[-49,282],[-93,274],[-102,268],[-113,230],[-108,220],[-74,211],[108,220]],
  [[131,173],[129,251],[115,274],[53,274],[39,251],[37,207],[37,173],[54,144],[84,132],[114,144],[131,173]],
  [[131,65],[118,170],[53,174],[37,71],[37,35],[54,31],[127,32]],
  [[147,5],[135,55],[60,59],[42,55],[32,42],[24,26],[24,5],[41,0],[147,5]],
  [[-37,170],[-50,270],[-115,273],[-131,177],[-114,139],[-80,129],[-54,139]],
  [[-37,65],[-50,163],[-115,167],[-131,71],[-131,29],[-114,25],[-41,26]],
  [[-24,5],[-32,42],[-42,55],[-56,59],[-135,55],[-147,26],[-147,5],[-135,0],[-24,5]]];

// Only the crown and bevel are exposed above the continuous joint bed.
// Eight-sided split plans share eight cached variants, 22 triangles each.
const paving=new Map<number,T.BufferGeometry>();
function flagstone(id:number){
  const old=paving.get(id);
  if(old)return old;
  const cut=.043+.015*(id%6);
  const plan=[[.5-cut,.5],[.5,.42],[.5,-.381],[.401,-.5],[-.433,-.5],[-.5,-.5+cut],[-.5,.431],[-.419,.5]];
  // A single planar face has one normal across its entire triangle fan.
  // Confine chips and width variations to the bevel rather than the crown.
  const top=plan.map(([x,z],j)=>[x*(j===id?.911:.965),.48,z*(j===(id+3)%8?.87:.948)]);
  const skirt=plan.map(([x,z])=>[x,.282,z]);
  const data:number[]=[];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    data.push(...skirt[i],...skirt[j],...top[j],...skirt[i],...top[j],...top[i]);
    if(i>0&&i<7)data.push(...top[0],...top[i],...top[j]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));
  g.computeVertexNormals();
  paving.set(id,g);return g;
}

export function forgeV3(a:GeoAcc){
  const kit=machineryV1(a),{b,rod,disc,gear}=kit;
  const tier=(from:number,l:0|1|2)=>{if(a instanceof Architecture)a.tierSince(from,l)};
  const move=(from:number,x:number,y:number,z:number,rx=0,ry=0)=>
    transformSince(a,from,new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,0,'YXZ')).setPosition(x,y,z));

  // The split timbers swell around the mortises. Keep the shaft asymmetric,
  // but use the same flat seats for the load shoes on both sides.
  function plinth(x:number,z:number,id:number){
    b(x,.472,z,1.319,1.477,1.349,id%2?0x878380:0x807e77,0,hewn(1,0,true),0,finish.stone,0);
  }
  function pier(x:number,z:number){
    const n=a.vertexCount;
    b(x,4.55,z,1.06,8.6,1.18,timber,0,hewn(1,x+z>0?4:7));
    for(let i=n*3;i<a.pos.length;i+=3){
      const h=a.pos[i+1],bulge=1+.17*Math.max(0,1-Math.abs(h-1.21)/1.9)+.12*Math.max(0,h-7.1);
      a.pos[i]=x+(a.pos[i]-x)*bulge;
    }
    b(x,7.83,z,1.46,1.18,1.43,0x4a2b27,0,hewn(1,3));
    b(x,1.16,z,1.35,.32,1.38,iron,0,hewn(1,0,true));
    b(x,7.29,z,1.31,.5,1.41,iron,0,hewn(1,0,true));
  }

  // Hip the front courses towards the viewer. Apply the same deformation
  // and inverse transpose to the underlay, split slate, ridge and rafters.
  function roof(detail:boolean){
    const first=a.vertexCount;
    for(const s of sides){
      if(!detail){
        for(const [v,d] of [[-1.36,5.96],[2.16,1.08],[3.24,1.08],[4.32,1.08]]){
          b(2.42*s,10.19,v,5.46,.362,d,0x193341,-s*.422,UNIT.box,0,finish.roof);
          b(4.77*s,9.05,v,.49,.72,d,0x4d2c24,0,hewn(2,2));
        }
        for(const v of [-4.22,4.77])b(2.43*s,10.13,v,5.59,.737,.68,timber,-s*.422,hewn(0,3));
      }else{
        for(let i=0;i<6;i++){
          const d=.437+i*.835;
          // Shared course boundaries vary by row without exposing the deck.
          const seam=(j:number)=>-4.454+j*1.049+(j===0||j===9?0:.143*Math.sin(j*2.67+i*4.1));
          for(let j=0;j<9;j++){
            const v=(seam(j)+seam(j+1))*.5;
            const k=Math.sin(5.17*j+3.12*i+.4*s);
            b(s*d,11.69-d*.449+.032*k,v,1.21+.084*k,.383+.044*k,seam(j+1)-seam(j)+.062,
              [0x28505d,0x335c65,0x254653,0x34525d][(i*11+j*3+i*j)%4],-s*(.542+.021*k),
              j===8||i===5?shingle((i+j)%2,s):shake(i+j,s),.021*k,finish.roof,1);
          }
        }
        for(const v of [-3.67,-1.84,0,1.61,3.52])
          b(s*2.46,9.92,v,5.42,.359,.32,timber,-s*.422,hewn(0,4,true,true));
        for(const d of [3.55,4.74]){
          const h=11.22-d*.449;
          b(d*s,h,4.79,.62,.89,.858,iron,-s*.422,hewn(0,2,true));
          b(d*s,h,5.206,.44,.65,.119,brass,-s*.422,ferrule());
          disc(d*s,h,5.284,.205,.146,steel);
        }
        b(2.43*s,9.912,5.051,5.38,.092,.089,edge,-s*.422,UNIT.box,0,finish.brass);
      }
    }
    if(detail)for(let i=0;i<11;i++)b(0,11.68,-4.05+i*.886,.82,.66,1.015,i%5?iron:brass,0,shingle(3));
    for(let i=first*3;i<a.pos.length;i+=3){
      const x=a.pos[i],v=Math.max(0,a.pos[i+2]-1.62);
      const lift=.661*(1-Math.abs(x)/5);
      a.pos[i+1]+=lift*(1-v/3.42);
      const slope=.432-.071*Math.abs(x);
      a.pos[i+1]-=v*slope;
      const nx=a.nor[i]+(.132*(1-v/3.42)-.071*v)*Math.sign(x)*a.nor[i+1],ny=a.nor[i+1],nz=a.nor[i+2]+(v>0?slope+lift/3.42:0)*ny;
      const len=Math.hypot(nx,ny,nz)||1;
      a.nor[i]=nx/len;a.nor[i+1]=ny/len;a.nor[i+2]=nz/len;
    }
  }

  // Sweep an octagonal section along a bent pipe or a tapered lifting hook.
  function sweep(path:number[][],z:number,c:number,n=8){
    const sections=path.map(([x,y,r],i)=>{
      const p=path[Math.max(i-1,0)],q=path[Math.min(i+1,path.length-1)];
      const t=Math.atan2(q[1]-p[1],q[0]-p[0]);
      return Array.from({length:n},(_,j):V3=>{
        const angle=2*pi*(j+.5)/n,u=r*Math.cos(angle);
        return [x-Math.sin(t)*u,y+Math.cos(t)*u,z+r*Math.sin(angle)];
      });
    });
    loft(a,sections,c,{capStart:true,capEnd:true});
  }

  function drive(){
    // A single gear train on a recessed bed, with the return header on the right.
    b(0,4.98,-2.954,6.97,5.76,.276,0x392c2b,0,ferrule(),0,finish.planks);
    for(const s of sides){
      b(s*3.04,4.76,-2.817,.49,6.11,.444,timber,0,hewn(1,6));
      b(s*2.2,1.468,-2.73,.38,2.47,.538,iron,0,hewn(1,0,true));
      for(const h of [.59,2.188])disc(s*2.2,h,-2.425,.199,.117,brass);
    }
    b(-1.137,5.43,-2.732,3.555,3.64,.356,iron,0,ferrule());
    disc(-1.32,5.548,-2.55,3.021,.14,ink);
    gear(-1.32,5.548,-2.28,1.32,16);
    gear(.66,5.548,-2.28,.66,8,pi/8);
    for(const x of [-1.32,.66]){
      disc(x,5.548,-2.051,.431,.207,iron);
      disc(x,5.548,-1.943,.234,.091,edge);
    }
    b(.68,5.48,-2.688,1.788,2.41,.43,iron,0,ferrule());
    b(-1.35,3.345,-2.715,2.47,1.15,.458,iron,0,ferrule());
    for(let i=0;i<4;i++)b(-1.35,3.061+.19*i,-2.455,1.92,.094,.148,ink);
    kit.ram(2.622,.33,-2.447,3.285);
    sweep([[2.67,6.61,.228],[2.13,6.61,.228],[1.86,6.51,.228],[1.697,6.283,.228],
      [1.67,6,.228],[1.67,3.97,.228],[1.593,3.66,.228],[1.355,3.493,.228],
      [.654,3.493,.228],[.4,3.391,.228],[.306,3.165,.228],[.306,2.167,.228]],-2.414,0x526061,10);
    for(const [x,h,r] of [[1.67,5.947,0],[1.67,4.13,0],[.306,2.707,0],[1.056,3.493,pi/2],[2.297,6.61,pi/2]]){
      b(x,h,-2.414,.612,.244,.612,brass,r,UNIT.cyl);
      b(x,h,-2.414,.626,.086,.626,iron,r,UNIT.cyl);
    }
    sweep([[2.623,3.32,.135],[2.623,5.167,.135],[2.55,5.387,.135],[2.351,5.453,.135],[1.682,5.453,.135]],-2.418,copper);
    b(2.77,6.61,-2.671,.52,.79,.742,iron,0,ferrule());
    b(0,1.29,-2.763,4.33,2.108,.668,0x514958,0,ferrule(),0,finish.iron);
    b(0,1.279,-2.431,3.923,1.62,.305,ink,0,ferrule());
    b(0,1.274,-2.276,3.62,1.126,.064,new T.Color(1.91,.491,.049),0,UNIT.box,0,finish.plain,0);
    for(let j=-7;j<=7;j++)b(j*.242,1.274,-2.219,.119,1.278,.177,iron,0,hewn(1,0,true,true),0,finish.iron,0);
    for(const h of [.59,1.977])b(0,h,-2.254,3.962,.174,.224,0x885132,0,hewn(0,0,true,true),0,finish.copper);
  }

  function serviceHoist(){
    // Parked on the front header, forward of the travelling rig.
    const from=a.vertexCount;
    b(0,7.342,2.387,6.842,.626,.547,iron,0,hewn(0,4,true));
    b(0,7.1,2.4,6.84,.123,.643,brass);
    const x=1.675;
    for(const s of sides){
      b(x+.48*s,7.263,2.748,.234,.998,.608,iron,0,hewn(1,0,true));
      disc(x+.48*s,7.49,3.043,.206,.108,brass);
    }
    turned(a,'x',x,7.162,2.696,[[-.74,.16],[-.59,.16],[-.53,.335],[.53,.335],[.59,.16],[.74,.16]],10,copper);
    turned(a,'z',x,7.142,2.99,[[-.206,.413],[-.146,.53],[.126,.53],[.172,.449]],10,0x394245);
    disc(x,7.142,3.157,.79,.19,0x806443);
    disc(x,7.142,3.257,.537,.067,ink);
    disc(x,7.142,3.316,.286,.139,edge);
    for(const s of sides)for(let j=0;j<9;j++){
      const u=x+s*.304,h=6.803-j*.216;
      if(j%2)b(u,h,2.974,.069,.332,.135,steel,0,UNIT.cyl6);
      else{
        const loop=Array.from({length:9},(_,i)=>[u+.082*Math.cos(i*pi/4),h+.154*Math.sin(i*pi/4),.045]);
        sweep(loop,2.974,0x566064,4);
      }
    }
    b(x,4.872,2.974,.831,.53,.41,iron,0,ferrule());
    disc(x,4.885,3.175,.429,.153,brass);
    disc(x,4.885,3.278,.202,.09,ink);
    sweep([[x,4.72,.139],[x,4.504,.139],[x-.264,4.224,.134],[x-.302,4.023,.123],
      [x-.18,3.815,.112],[x+.059,3.765,.098],[x+.27,3.904,.083],[x+.313,4.159,.028]],2.974,0x596465);
    // The extended Siege gauntlets sweep forward to z=2.381.
    move(from,0,0,.62);
    tier(from,1);
  }

  function plans(){
    const n=a.vertexCount;
    b(0,0,0,1.704,1.89,.174,timber,0,ferrule());
    b(0,0,.095,1.423,1.608,.029,0x193b65,0,UNIT.box,0,finish.plain);
    for(const s of sides){
      b(.769*s,0,.071,.186,1.856,.199,timber,0,hewn(1,3));
      b(0,.852*s,.071,1.685,.149,.203,timber,0,hewn(0,1));
      for(const t of sides){
        b(.751*s,.816*t,.147,.275,.258,.122,brass,0,ferrule());
        disc(.751*s,.816*t,.217,.088,.058,iron);
      }
      b(s*.574,-.31,-.191,.114,1.487,.142,iron,0,hewn(1,0,true,true),.212);
      b(s*.572,0,.116,.009,1.482,.007,0x9cbdcf);
    }
    for(const outline of siege)outline.forEach(([x,y],i)=>{
      const [u,v]=outline[(i+1)%outline.length];
      rod(x*.00227,y*.00227-.649,u*.00227,v*.00227-.649,.122,.012,0xffefbf);
    });
    for(let i=0;i<11;i++)b(.577,.637-i*.127,.121,i%5?.062:.152,.013,.008,0xa2d6ed);
    for(const h of [-.688,.722])b(0,h,.121,1.252,.011,.008,0xd7e5ea);
    b(0,-.968,.108,1.792,.136,.49,timber,0,hewn(0,7));
    for(const t of [-1,1])b(t*.617,-.88,.269,.122,.69,.122,0xe2ca9a,pi/2,UNIT.cyl);
    b(.48,-.458,.184,.071,.777,.061,brass,-.307,UNIT.box,0,finish.brass);
    move(n,-3.646,2.382,4.118,-.174,.135);
    tier(n,2);
  }

  function yard(lane:number){
    // Bed every course in a continuous dark mortar field. Top edges reach
    // their full width above ground so paving joints stay narrow.
    const n=a.vertexCount;
    for(let row=0;row<5;row++){
      let x=-4.354;
      const end=row<2?4.211:lane+2.981,v=3.971+row*1.217;
      b((x+end)/2,-.06,v,end-x,.144,1.231,0x463e42,0,UNIT.box,0,finish.plain);
      for(let i=0;x<end-.015;i++){
        const step=1.745+.374*Math.sin(4.22*i+row*2.45);
        const d=x+step+.698>end?end-x:step;
        b(x+d*.5,-.05,v,d-.009,.201,1.208,[0x737574,0x89847b,0x797e80,0x817f79][(row*3+i)%4],
          0,flagstone((row*3+i)%8),0,finish.stone);
        if((row*3+i)%7===2){
          // Two tapered mineral strokes on the common flat crown.
          const h=.0477,edge=x+d*.476;
          tri(a,[edge,h,v-.458],[edge+.022,h,v-.458],[edge-.113,h,v-.236],0x625c56);
          tri(a,[edge-.108,h,v-.254],[edge-.034,h,v-.117],[edge-.123,h,v-.239],0x625c56);
        }
        x+=d;
      }
    }
    tier(n,0);
    for(const [x,z] of [[-4.19,3.68],[3.946,3.801],[4.137,6.711],[10.014,6.645],[-3.832,5.313]]){
      kit.stone(x,.085,z,.37,.272,.302,5);
      if(x<0||x>9){
        // Folded leaflets follow a bowed stem outside the working surfaces.
        for(const t of sides)for(let k=1;k<6;k++){
          const f=k/6,u=x+.42*t*f,h=.098+.31*f*(2-f);
          const v=z+.19*f,w=.13*(1-f*.66);
          for(const side of sides){
            const tip:V3=[u+t*.104,h+.033,v+side*w];
            const root:V3=[u,h,v],next:V3=[u+.086*t,h+.056*(1-f),v+.032];
            tri(a,root,t===side?tip:next,t===side?next:tip,k%2?0x60833c:0x456637);
          }
        }
      }
      for(let j=0;j<4;j++){
        const w=.105+.052*j,t=(j%2?1:-1);
        b(x+t*w,.153,z+.076*j,.067,.369,.08,0x4e6639,t*-.941,UNIT.cone4,0,finish.leaf);
        if(j===3&&x<0)b(x+t*.367,.274,z+.226,.078,.109,.083,0x8761a8,0,UNIT.ico,0,finish.plain);
      }
      b(x-.076,.094,z,.414,.107,.339,0x4b5834,0,UNIT.ico,0,finish.leaf);
      for(let j=0;j<7;j++){
        const h=.183+.117*Math.cos(2*j);
        b(x+.067*(j-3),.074+h*.41,z+.13*Math.sin(j),.078,h,.085,j%2?0x698038:0x465632,(3-j)*.253,UNIT.cone4,0,finish.leaf);
      }
    }
  }
  // Crown and mask use the same half-silhouette as the camp standards.
  function stamp(x:number,h:number,z:number,size:number){
    const first=a.vertexCount;
    for(const t of sides){
      const pt=(u:number,v:number):V3=>[x+u*t*size,h,z+(v-.532)*size];
      for(const [u,v,j,k,l,m] of [[0,.469,.344,.469,0,.96],[.337,.243,.27,.558,.042,.49],
        [0,.104,.095,.237,0,.237],[0,.24,.189,.157,.122,.263],[0,.232,0,.267,.137,.261],
        [0,.295,.106,.295,.086,.331],[0,.295,0,.33,.086,.331],[.211,.547,.059,.599,.115,.646]]){
        const eye=v===.547;
        const p=pt(u,v),q=pt(j,k),r=pt(l,m);
        if(eye)p[1]=q[1]=r[1]=h+.001;
        const reverse=t*((j-u)*(m-v)-(k-v)*(l-u))>0;
        tri(a,p,reverse?r:q,reverse?q:r,eye?ink:0xbb8344);
      }
    }
    tier(first,1);
  }

  return {...kit,stamp,plinth,pier,foundryRoof:roof,drive,serviceHoist,plans,yard};
}
