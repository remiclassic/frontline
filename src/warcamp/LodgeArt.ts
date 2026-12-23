import * as T from 'three/webgpu';
import {UNIT,GeoAcc} from '../world/Geo';
import {loft,ring,quad,type V3,transformSince} from '../render/creatures/Sculpt';
import {hash2} from '../core/math';
import {Architecture,finish} from './IronwildArchitecture';
import {architectureKit,ironwildPalette} from './IronwildKit';
import {shake} from './LodgeCuts';
import {artisanKit,shingle} from './IronwildArtisan';
import {turned,hewn} from './Heroic';

const oak=0x805535,heart=0x493125,brass=0xb78b49,gold=0xe4b661;
const {ink,iron,lit}=ironwildPalette;
const green=0x276343,ivory=0xead5af,pi=Math.PI,sides=[-1,1];
// Straight stock for buried courses and fine details. Save sculpted profiles for exposed cuts.
const stock=UNIT.box.clone();
const fir=[0x234532,0x376644,0x437955,0x548458,0x497951];
// The spring curve loses pitch continuously. Its derivative approaches zero
// near the outrigger, then turns up through the outermost tile courses.
const sweep=(u:number)=>6.895-.887*u+.039*u*u+.219*(u/4.25)**8;
const station=[0,.54,1.08,1.62,2.16,2.7,3.24,3.87,4.496,5.026];
const edge=station.map(sweep);

export function lodgeArt(a:GeoAcc){
  const kit=architectureKit(()=>a);
  const {b}=kit;
  const masonry=artisanKit(a,kit);
  function stone(...args:Parameters<typeof masonry.stone>){
    const first=a.vertexCount;
    masonry.stone(...args);
    const [x,y,z,l,h,d,seed]=args;
    // Skew the shoulders in local space. Keep bedding faces seated on the mortar.
    for(let i=first*3;i<a.pos.length;i+=3){
      const v=(a.pos[i+1]-y)/h, u=(a.pos[i]-x)/l;
      a.pos[i]+=l*v*.093*Math.sin(seed+z);
      a.pos[i+2]+=d*u*.082*Math.cos(x+seed);
      const value=.035+(.39*a.col[i]+.51*a.col[i+1]+.1*a.col[i+2])*(1.06+.093*Math.sin(seed+x));
      const moss=Math.abs(x)>2.57&&a.pos[i+1]<.22&&Math.sin(a.pos[i]*9+z)>0;
      a.col[i]=value*(moss?.71:1.28);
      a.col[i+1]=value*(moss?.96:1.19);
      a.col[i+2]=value*(moss?.37:.96);
    }
  }
  const bar=(x:number,y:number,z:number,l:number,h:number,d:number,c:number,r=0,style=finish.timber)=>
    b(x,y,z,l,h,d,c,r,stock,0,style);
  const pin=(x:number,y:number,z:number,r=.103)=>b(x,y,z,r,.096,r,gold,0,UNIT.cone4,pi/2,finish.brass);
  const line=(x:number,y:number,u:number,v:number,z:number,t:number,c:number)=>
    bar((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),t,t,c,Math.atan2(v-y,u-x));
  const turn=(n:number,x:number,y:number,z:number,yaw=0)=>
    transformSince(a,n,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
  function tier(n:number,l:0|1|2){if(a instanceof Architecture)a.tierSince(n,l)}
  function lamp(x:number,y:number,z:number,k=1){
    const n=a.vertexCount;
    b(0,0,0,.353,.398,.353,lit);
    b(0,-.311,0,.176,.146,.176,brass,0,UNIT.cone4,pi);
    pin(0,0,.204,.065);
    for(const s of sides){
      bar(0,s*.226,0,.459,.077,.459,iron);
      bar(0,s*.189,0,.412,.041,.412,gold);
      for(const t of sides)bar(.177*s,0,t*.177,.04,.425,.04,brass);
      line(-.162,.174*s,.162,-.174*s,.183,.022,brass);
    }
    turned(a,'y',0,.254,0,[[0,.353],[.125,.092],[.234,.052]],4,brass,pi/4);
    transformSince(a,n,new T.Matrix4().makeScale(k,k,k).setPosition(x,y,z));
  }
  function shell(){
    // Every wall follows the same eaves and closes into the continuous roof deck.
    for(const s of sides){
      bar(s*3.15,2.124,-5.225,.278,4.256,8.362,0x805034,0,finish.planks);
      bar(s*3.15,2.123,-1.016,.491,4.246,.563,heart);
      for(let i=0;i<station.length-1;i++){
        const step=station[i+1]-station[i],r=s*Math.atan2(edge[i+1]-edge[i],step);
        bar(s*(station[i]+step/2),(edge[i]+edge[i+1])/2,-4.966,step/Math.cos(r)+.111,.368,10.46,green,r,finish.roof);
      }
    }
    bar(0,2.135,-9.29,6.47,4.29,.26,0x794830,0,finish.planks);
    for(const z of [-.688,-9.336]){
      const shape=new T.Shape();
      shape.moveTo(-3.24,3.91);shape.lineTo(3.24,3.91);
      for(let i=6;i>=-6;i--)shape.lineTo(i*.54,edge[Math.abs(i)]);
      shape.closePath();
      const panel=new T.ExtrudeGeometry(shape,{depth:.29,bevelEnabled:false});
      b(0,0,z,1,1,1,0x254532,0,panel,0,finish.planks);
    }
    bar(0,3.926,-.467,6.55,.455,.571,heart);
    bar(-2.294,6.19,-7.33,.796,2.244,.845,0x776c67,0,finish.stone);
    b(0,5.591,.14,1.794,.255,1.794,green,0,UNIT.cyl,pi/2,finish.plain);
  }
  function roof(){
    for(const s of sides){
      for(let i=0;i<station.length-1;i++){
        const step=station[i+1]-station[i];
        const x=s*(station[i]+step/2),y=(edge[i]+edge[i+1])/2,r=s*Math.atan2(edge[i+1]-edge[i],step),l=step/Math.cos(r);
        bar(x,y+.193,-4.966,l+.132,.219,10.56,fir[1+i%3],r,finish.roof);
        for(const z of [.229,-10.178]){
          // Warp the hewn stock to the curve rather than leaving a kink at each joint.
          const from=a.vertexCount;
          b(x,y-.071,z,l+.136,.548,.64,oak,r,hewn(0,i,false,true));
          for(let k=from*3;k<a.pos.length;k+=3){
            const u=Math.min(5.1,Math.abs(a.pos[k]));
            const rise=sweep(u)-y-(u-Math.abs(x))*Math.tan(s*r);
            a.pos[k+1]+=rise;
            if(a.nor[k+1]>.18)a.col[k]+= .042;
          }
          bar(x,y+.224,z,l+.172,.161,.611,fir[2+i%3],r,finish.roof);
          if(i===8||i===4){
            b(x,y-.05,z,.422,.612,.721,brass,r,hewn(0,2,true,true));
            pin(x,y-.05,z+.389,.159);
          }
        }
        const n=a.vertexCount;
        for(let j=0;j<9+i%2;j++){
          const lo=Math.max(0,j-(i%2)*.5),hi=Math.min(9,j+1-(i%2)*.5),k=hash2(i,j,s*37);
          const first=a.vertexCount;
          b(x,y+.392+.087*k,.494-(lo+hi)*.594,l+.242+k*.069,.306+k*.057,(hi-lo)*1.188-.011,
            fir[1+Math.floor(k*3.99)],r-s*(.123+k*.066),j===0?shingle(i%4,s):shake(i+j,s),.055*(k-.5),finish.roof);
          // Shade the covered root and catch light along each exposed lip.
          for(let v=first*3;v<a.pos.length;v+=3){
            const run=(s*a.pos[v]-Math.abs(x))/step;
            const tone=run<-.26?.71:run>.31?1.56:1.19;
            a.col[v]*=tone;
            a.col[v+1]=a.col[v+1]*tone+.028;
            a.col[v+2]=a.col[v+2]*tone+.016;
          }
        }
        tier(n,2);
      }
      for(let j=0;j<10;j++)b(s*3.858,3.799,-.372-j*.989,1.569,.347,.268,heart,-s*.25,hewn(0,j,false,true));
    }
    for(let j=0;j<12;j++)b(0,7.215,.062-j*.872,.741,.483,.965,j%2?fir[2]:fir[1],0,stock,.072,finish.roof);
    for(const s of sides){
      line(0,6.691,s*2.71,4.559,.145,.126,0xb8783c);
      for(let j=0;j<3;j++){
        const u=.76+j*.817;
        pin(s*u,6.49-.764*u,.324,.083);
      }
    }
    b(0,7.266,.427,.614,1.038,.601,gold,0,UNIT.ico);
    for(let j=0;j<5;j++)stone(-2.294,5.86+j*.332,-7.33,.871,.358,.924,j);
    stone(-2.294,7.462,-7.33,1.056,.234,1.093,7);
    bar(-2.294,7.635,-7.33,.601,.217,.673,iron);
  }
  function seal(){
    const y=5.651;
    for(const s of sides){
      // Swept branches with forked tines. Slight changes in rake break mirror symmetry.
      const tine=(pts:number[][])=>{
        const curve=new T.CatmullRomCurve3(pts.map(([x,h,r])=>new T.Vector3(x,h,r)));
        const segments=pts.length===3?4:10;
        const rings=Array.from({length:segments+1},(_,i)=>{
          const t=i/segments,{x,y,z:r}=curve.getPoint(t);
          const tangent=curve.getTangent(t),angle=Math.atan2(s*tangent.x,tangent.y);
          const h=y+s*.046*Math.sin(x*3)+.04*(s-1)*t;
          return ring('y',[0,0,0],r,r*.86,6).map(([u,,v]):V3=>
            [s*x+u*Math.cos(angle),h-u*Math.sin(angle),.424+.112*Math.sin(x*3.5)+v]);
        });
        loft(a,rings,(p,n)=>Math.abs(p.x)<1.09?0xb18350:n.y>.29?0xffebbc:n.y<-.48?0xc8965d:0xf0cf97,{capEnd:true});
      };
      b(s*1.126,5.375,.264,.163,.423,.423,brass,s*.382,hewn(0,1,true,true));
      pin(s*1.125,5.375,.504,.113);
      tine([[.566,5.128,.267],[1.237,5.382,.206],[1.791,5.595,.168],[2.262,6.026,.12],[2.411,6.497,.088],[2.258+s*.118,6.873,.009]]);
      tine([[1.223,5.362,.154],[1.424,5.84,.088],[1.361+s*.067,6.234,.014]]);
      tine([[1.406,5.811,.081],[1.611,6.071,.046],[1.643,6.29+s*.104,.008]]);
      tine([[1.788,5.61,.124],[2.329,5.764,.088],[2.834+s*.063,5.96,.012]]);
      tine([[2.385,6.32,.098],[2.622,6.493,.054],[2.796,6.69,.009]]);
    }
    turned(a,'z',0,y,.401,[[-.284,.946],[-.106,1.044],[.038,1.049],[.126,.982],[.127,.871]],16,brass);
    turned(a,'z',0,y,.53,[[0,.978],[.073,.944],[.074,.829]],16,gold);
    turned(a,'z',0,y,.607,[[0,.862],[.039,.813]],16,green);
    for(let i=0;i<12;i++)pin(.939*Math.sin(i*pi/6),y+.939*Math.cos(i*pi/6),.637,.124);
    const pad=(x:number,h:number,l:number,d:number,r:number)=>{
      const section=(z:number,k:number)=>ring('z',[0,0,0],l*k*.5,d*k*.5,l>.5?16:10).map(([u,v]):V3=>{
        // Rounded toes and a single lobed heel, carved in relief.
        const arc=l>.5 ? .038*Math.cos(12*u)*Math.abs(v)/d : 0;
        return [x+u*Math.cos(r)-v*Math.sin(r),h+v*Math.cos(r)+u*Math.sin(r)+arc,z];
      });
      loft(a,[section(.634,.92),section(.728,1),section(.821,.83),section(.858,.55)],
        (p,n)=>n.y<-.46?0xc39460:n.y>.24?0xffebbd:ivory,{capEnd:true});
    };
    pad(0,5.374,.911,.611,0);
    for(const s of sides){
      pad(.194*s,5.948,.254,.43,-s*.092);
      pad(.469*s,5.746,.232,.364,s*.337);
    }
  }
  function pennant(x:number){
    const z=-.227,y=3.383;
    bar(x,y,z,1.012,.071,.078,brass);
    for(const s of sides){
      pin(x+s*.466,y,z,.128);
      const pt=(u:number,v:number):V3=>[x+s*u,y-v,z+.071*Math.sin(u*10)];
      const face=(l:V3,r:V3,d:V3,q:V3,c:number)=>s===1?quad(a,l,q,d,r,c):quad(a,l,r,d,q,c);
      face(pt(0,0),pt(.322,0),pt(.322,.85),pt(0,1.141),green);
      face(pt(.322,0),pt(.362,0),pt(.362,.857),pt(.322,.85),gold);
      face(pt(0,1.141),pt(.322,.85),pt(.362,.857),pt(0,1.209),gold);
      b(x+s*.143,y-.449,z+.129,.099,.224,.056,gold,s*-.536,UNIT.ico);
    }
    for(const v of [.351,.607])b(x,y-v,z+.118,.112,.226,.062,gold,0,UNIT.ico);
  }
  return {a,shell,roof,seal,bar,b,kit,line,pin,stone,tier,turn,lamp,pennant};
}
