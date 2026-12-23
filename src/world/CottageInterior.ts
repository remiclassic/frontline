import { quad, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { SceneryBatch } from '../render/SceneryBatch';
import type { Frame } from './CampDetails';
import { strut } from './DistrictHouses';
import type { GeoAcc } from './Geo';

type Plane=(u:number,y:number,z:number)=>V3;
const oak=0x915637, dark=0x553528, honey=0xcd8951, thread=0xffce83;
const sides=[-1,1];

/** Finish the existing floor and door-side walls. Only a coordinate frame
 * is needed, no props, doors, light objects or colliders to register. All
 * faces go into the original shell's trim range, clear of the rear bay. */
export function cottageInterior(a:GeoAcc,f:Pick<Frame,'w'|'y0'>,w:number,d:number,h:number,
  dw:number,doorH:number,overhang:number,cloth:number,seed:number,region='valley') {
  const start=a.vertexCount;
  const hw=w/2-.35,hd=d/2-.35, glass=Math.min(.85,hd*.4);
  const p:Plane=(x,y,z)=>{
    const [u,v]=f.w(x,z);
    return [u,y+f.y0,v];
  };
  const panel=(q:Plane,x:number,y:number,z:number,w:number,h:number,ink:number)=>{
    quad(a,q(x-w/2,y-h/2,z),q(x+w/2,y-h/2,z),q(x+w/2,y+h/2,z),q(x-w/2,y+h/2,z),ink);
  };
  const diamond=(q:Plane,x:number,y:number,z:number,w:number,h:number,ink:number)=>{
    quad(a,q(x-w,y,z),q(x,y-h,z),q(x+w,y,z),q(x,y+h,z),ink);
  };
  const front:Plane=(u,y,v)=>p(u,y,v-hd);
  const finish=(q:Plane,l:number,r:number)=>{
    const n=Math.ceil((r-l)/.342), step=(r-l)/n;
    panel(q,(l+r)/2,.437,.006,r-l,.734,dark);
    for(let j=0;j<n;j++)panel(q,l+step*(j+.5),.458,.012,step-.013,.643,j%3===0?0x966445:0xa6714c);
    strut(a,q,l,.809,r,.809,.114,.076,oak);
    strut(a,q,l,.853,r,.853,.039,.082,honey);
    strut(a,q,l,.139,r,.139,.144,.074,dark);
    strut(a,q,l,h-.166,r,h-.166,.217,.13,dark);
  };
  const jamb=dw*.5+.093;
  for(const s of sides){
    const side:Plane=(u,y,v)=>p(s*(hw-v),y,s*u);
    finish(side,-hd,hd);
    finish(front,s<0?-hw:jamb,s<0?-jamb:hw);
    // Stops run outside the full glass aperture and beneath the loose pane.
    for(const k of sides) {
      const x=k*(glass+.078);
      strut(a,side,x,.916,x,2.21,.138,.099,oak);
      strut(a,side,k*(hd-.091),.077,k*(hd-.091),h-.062,.17,.136,dark);
      strut(a,side,k*(hd-.089),h-.862,k*(hd-.828),h-.132,.144,.095,oak);
    }
    strut(a,side,-glass-.226,.927,glass+.226,.927,.113,.17,honey);
    strut(a,side,-glass-.217,2.195,glass+.217,2.195,.156,.131,oak);
    strut(a,front,s*(hw-.064),h-.867,s*(hw-.803),h-.116,.147,.114,oak);
    strut(a,front,s*jamb,.079,s*jamb,doorH+.099,.156,.083,dark);
    strut(a,front,s*(jamb+.027),doorH-.107,s*(jamb+.027),doorH+.023,.22,.095,honey);
    const x=s*(jamb+hw)*.5, span=Math.min(1.185,(hw-jamb)*.672);
    if(s===(seed%2===0?1:-1)) {
      // Book ledge on the latch wall. A gilt title band lies across each
      // differently sized spine. Two bevelled oak brackets carry the ledge.
      const step=span/7;
      for(let i=0;i<7;i++){
        const u=x+(i-3)*step,t=.285+((i*3+seed)%5)*.038;
        strut(a,front,u,1.31,u,1.31+t,step-.007,.12,[cloth,0x406b71,0x973f38,0xd59a5e][i%4]);
        panel(front,u,1.31+t*.72,.126,step*.91,.027,thread);
      }
      for(const k of sides)strut(a,front,x+k*span*.342,1.03,x+k*span*.342,1.247,.102,.126,oak);
      strut(a,front,x-span*.567,1.261,x+span*.567,1.261,.103,.164,honey);
    } else {
      // The wool hangings have a regional design under the same gold sun.
      panel(front,x,1.592,.031,span*.849,1.146,cloth);
      for(const k of sides){
        panel(front,x+k*span*.373,1.593,.036,.022,1.118,thread);
        panel(front,x,1.592+.505*k,.037,span*.815,.026,thread);
      }
      const peak=(u:number,y:number,r:number,ink:number,z:number)=>
        tri(a,front(x+span*(u-r),1.246,z),front(x+span*(u+r),1.246,z),front(x+span*u,y,z),ink);
      if(region==='coast'||region==='ashwick') {
        panel(front,x,1.559,.043,.021,.644,thread);
        for(const k of sides) {
          const u=x+k*span*.274;
          const end=front(u,1.371,.047), top=front(x,1.855,.047), foot=front(x,1.371,.047);
          tri(a,foot,k===1?end:top,k===1?top:end,k===1?0xfac379:0xf6e6b1);
        }
        panel(front,x,1.292,.044,span*.589,.076,thread);
      } else if(region==='dust'||region==='kingsfall') {
        for(let j=0;j<8;j++){
          const petal=(u:number,r:number)=>front(x+Math.cos(u*Math.PI/4)*span*r,1.54+Math.sin(u*Math.PI/4)*r,.046);
          quad(a,petal(j,.065),petal(j-.47,.15),petal(j,.281),petal(j+.47,.15),thread);
        }
      } else {
        peak(-.074,1.811,.262,0xc28550,.041);
        peak(.164,1.636,.187,thread,.046);
        if(region==='frost'||region==='frostbite'||region==='alpine')
          tri(a,front(x-.162*span,1.648,.05),front(x+.005*span,1.648,.05),front(x-.074*span,1.812,.05),0xecf5ff);
      }
      diamond(front,x+.187*span,1.845,.044,span*.091,.113,thread);
      strut(a,front,x-span*.502,2.177,x+span*.502,2.177,.083,.084,oak);
    }
  }
  strut(a,front,-jamb-.145,doorH+.089,jamb+.145,doorH+.089,.161,.121,oak);
  strut(a,front,-jamb-.17,doorH+.18,jamb+.17,doorH+.18,.054,.135,honey);
  if(region==='alpine'&&h>=5) {
    // A short clerestory brings amber light into the tall timber lodge.
    strut(a,front,-hw,2.977,hw,2.977,.213,.132,honey);
    panel(front,0,3.659,.011,hw*1.43,1.381,dark);
    for(let j=-3;j<=3;j++){
      const x=hw*.2*j, start=a.vertexCount;
      panel(front,x,3.671,.018,hw*.182,1.071,0xffd17a);
      for(let i=start*3;i<a.col.length;i+=3)a.col[i]*=1.702;
      strut(a,front,x-hw*.093,3.797,x+hw*.093,3.797,.072,.071,oak);
    }
    for(const side of sides){
      for(let j=0;j<5;j++)panel(front,side*(hw+jamb)*.5,1.039+j*.374,.014,hw-jamb-.192,.36,j%2?0xb37953:0xa86642);
      strut(a,front,hw*side,3.008,hw*.72*side,4.212,.162,.107,oak);
    }
  }
  // Cross beams beneath the fixed section of the roof.
  for(const z of [-hd*.721,0,hd*.721])if(z+.105<hd-overhang) {
    const q:Plane=(u,y,v)=>p(u,y,z-.092+v);
    strut(a,q,-hw,h-.164,hw,h-.164,.177,.184,oak);
    panel((x,y,v)=>q(-x,y,v),0,h-.164,0,2*hw,.177,oak);
  }
  // Boards sit between the fixed slab and the rug in WorldBuilder.
  const floor:Plane=(x,z,y)=>p(x,y,-z);
  const rows=Math.ceil(hd*2/.367), pitch=2*hd/rows;
  const boards=region==='dust'?[0xca9368,0xcb9269,0xd7a27b,0xcc9b74]:[0xa87b57,0x9e6e4a,0xa07652,0xb28058];
  for(let j=0;j<rows;j++){
    const z=-hd+pitch*(j+.5), seam=((j*3+seed)%7-3)*hw*.2;
    for(const s of sides) {
      const end=s*hw, width=Math.abs(end-seam);
      panel(floor,(end+seam)/2,z,.078,width-.012,pitch-.012,boards[(j+s+2)%4]);
    }
  }
  const rx=Math.min(1.2,w*.18),rz=Math.min(.8,d*.15), center=d*.08;
  panel(floor,0,center,.097,2*rx-.034,2*rz-.034,cloth);
  for(const s of sides) {
    panel(floor,s*(rx-.084),center,.099,.039,rz*2-.118,thread);
    panel(floor,0,center+s*(rz-.084),.1,rx*2-.127,.041,thread);
    diamond(floor,s*rx*.585,center,.1,.138,.177,thread);
  }
  diamond(floor,0,center,.101,rx*.406,rz*.726,thread);
  diamond(floor,0,center,.103,rx*.36,rz*.635,shade(cloth,.74));
  diamond(floor,0,center,.105,rx*.112,rz*.226,thread);
  if(a instanceof SceneryBatch)a.markCladding(start);
}
