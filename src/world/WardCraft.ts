import { Color } from 'three/webgpu';
import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import type { WardStyle } from './WardMasonry';
import type { DistrictSite } from './District';
import { UNIT, type GeoAcc } from './Geo';
import { plane } from './Palace';

const sides=[-1,1], gold=0xe9a338, slate=0x343145, bronze=0x875430;
const lamp=new Color(2.23,1.16,.37);

/** The arched soffit follows the fixed shoulders of each existing gate.
 * The open centre clears the bell, winch, ladders and moving bridge. */
export function coronationArc(w:DistrictSite,p:WardStyle) {
  const gates=w.map.props.filter(g=>g.k==='gatehouse');
  for(const [index,{x,z}] of gates.entries()) {
    const a=w.acc(x,z), h=(p.snow?25:p.dune?18:21)+1.45*index;
    const at=plane(x+1,w.h(x,z),z,-Math.PI/2);
    const rise=p.snow?11.3:p.dune?6.3:7.4;
    const edge=(i:number,b:number,d:number)=>{
      const t=(i-10)*Math.PI/20;
      return at((10.38+b)*Math.sin(t),h-rise-1.87+(rise+b)*Math.cos(t),d);
    };
    for(let j=0;j<20;j++){
      const shade=j%2?p.cap:p.stone;
      quad(a,edge(j,0,1.32),edge(j,0,-1.32),edge(j+1,0,-1.32),edge(j+1,0,1.32),p.roof);
      for(const s of sides){
        const i=s>0?j:j+1,k=i+s,d=1.32*s;
        quad(a,edge(i,0,d),edge(k,0,d),edge(k,1.02,d),edge(i,1.02,d),shade);
        quad(a,edge(i,1.02,d),edge(k,1.02,d),edge(k,1.29,d),edge(i,1.29,d),p.snow?0x86bfd4:gold);
      }
      quad(a,edge(j,1.29,1.32),edge(j+1,1.29,1.32),edge(j+1,1.29,-1.32),edge(j,1.29,-1.32),p.cap);
    }
    if(p.dune){
      // The sun's sixteen cast rays sit against a turquoise enamel dial.
      for(let i=0;i<16;i++){
        const pt=(n:number,r:number)=>at(Math.sin(n*Math.PI/8)*r,h+4.5+Math.cos(n*Math.PI/8)*r,-.36);
        tri(a,pt(i,1.72),pt(i+1,3.43),pt(i,3.43),i%2?p.roof:0x0f4a50);
        tri(a,pt(i,1.72),pt(i+1,1.72),pt(i+1,3.43),p.roof);
        a.prim(UNIT.ico,...pt(i,i%2?5:6.17),.68,.66,.66,i%2?gold:lamp);
      }
    }else if(!p.snow){
      for(const k of sides){
        for(let i=0;i<7;i++){
          const u=(i+1.2)*k;
          a.prim(UNIT.ico,...at(u,h+5.55+.45*Math.abs(u),1.42),2.51,2.34,2.1,i%2?0xcd611c:0xed9b23);
          a.prim(UNIT.ico,...at(u,h+6.87+.45*Math.abs(u),1.38),2.31,1.77,1.89,i%3?0xe4b934:0xc4771a);
        }
      }
    }
  }
}

/** Keep the bases in the surveyed footprint. The face projects 18 cm,
 * with narrow shadow returns beneath the stone of the lantern storey. */
export function pierCraft(a:GeoAcc,id:string,p:WardStyle,x:number,y:number,z:number,
  r:number,top:number,yaw:number,crown:boolean) {
  const height=top-y-4.82;
  const at=plane(x,y,z,yaw);
  for(let i=0;i<4;i++){
    const theta=yaw+i*Math.PI/2;
    const q=plane(x,y,z,theta),Y=height+.83;
    a.box(...q(r-.18,Y/2+.36,r-.11),.57,Y-.72,.64,p.cap,0,theta);
    a.box(...q(r-.18,Y-.19,r-.11),.79,.46,.86,p.volcanic?bronze:p.cap,0,theta);
    for(const k of sides){
      const u=r*.42*k;
      const strip=(v:number,H:number,w:number,d:number,c:number)=>{
        const b=(du:number,h:number)=>q(u+du,v+h,r+d);
        quad(a,b(-w,0),b(w,0),b(w,H),b(-w,H),c);
      };
      strip(Y+.6,2.07,.052,.076,slate);
      strip(Y+1.47,.103,r*.218,.08,slate);
    }
  }
  if(!crown)return;
  if(id==='greywatch'){
    // The high pass is marked by a horned crest. Northern roofs are
    // broad and blunt here, in contrast to the steep icefield spires.
    a.box(x,top+.59,z,2*r+.43,1.23,2*r+.43,slate,0,yaw);
    a.box(x,top+1.23,z,2*r+.62,.32,2*r+.62,gold,0,yaw);
    a.prim(UNIT.cone4,x,top+2.89,z,3.26*r,3.08,3.26*r,p.roof,0,yaw+Math.PI/4);
    for(const k of sides){
      const arc=[[.72,1,.35],[1.24,1.68,.34],[1.43,3.22,.17],[1.26,4.47,.014]];
      const pt=(i:number,j:number)=>{
        const [u,h,t]=arc[i];
        return at((u+t*Math.sin(j*Math.PI/3))*r*k,top-y+h,t*r*Math.cos(j*Math.PI/3));
      };
      for(let i=0;i<3;i++)for(let j=0;j<6;j++){
        quad(a,pt(i,j),pt(i,j+k),pt(i+1,j+k),pt(i+1,j),i===0?bronze:gold);
      }
    }
  }else if(id==='twinfang'){
    // Stepped sandstone caps, with sunlit ribs following the inward rake.
    for(let j=0;j<3;j++){
      const d=r*(2-.4*j);
      a.box(x,top+.55+1.11*j,z,d,1.13,d,p.stone,0,yaw);
      a.box(x,top+1.07+1.11*j,z,d+.32,.21,d+.32,p.cap,0,yaw);
    }
    a.prim(UNIT.cone4,x,top+4.47,z,2*r,2.31,2*r,bronze,0,yaw+Math.PI/4);
    a.prim(UNIT.ico,x,top+5.74,z,.87,1.59,.87,gold);
  }else if(id==='oakheart'){
    const h=top+r*2.51;
    a.box(x,h+1.29,z,.13,3.66,.13,bronze);
    for(let j=0;j<5;j++){
      const pt=(i:number,k:number):V3=>[x+Math.sin(i*1.6)*.49,h+3-.076*i-k*(1.58-.129*i),z+i*.95];
      const c=j===0?gold:p.cloth;
      for(const k of sides){
        const n=k>0?j:j+1;
        quad(a,pt(n,0),pt(n,1),pt(n+k,1),pt(n+k,0),c);
      }
    }
  }else if(p.eclipse){
    for(const j of sides)for(const k of sides){
      const [X,,Z]=at(r*.86*j,0,r*.86*k);
      a.box(X,top+1.31,Z,.68,2.84,.68,p.cap,0,yaw);
      a.prim(UNIT.cone4,X,top+4.51,Z,1.35,3.83,1.35,p.roof,0,yaw+Math.PI/4);
      a.prim(UNIT.ico,X,top+6.49,Z,.31,.69,.31,gold);
    }
  }
}

type Surface=(u:number,v:number,d?:number)=>V3;
/** The inner curve of each walkway remains clear. Only the roof,
 * parapet and key stone change from one district to another. */
export function spanCraft(a:GeoAcc,id:string,p:WardStyle,pt:Surface,r:number,d:number,h:number,yaw:number){
  if(id==='frostwatch'){
    for(const s of sides){
      a.box(...pt(0,h+.61,s*d),r*2,.36,.75,p.cap,0,yaw);
      for(let i=-6;i<=6;i++) {
        const u=r*i*.113,H=.72+(1+Math.sin(i*9.4+u))*1.07;
        a.prim(UNIT.cone4,...pt(u,h+.61-H*.5,s*(d+.25)),.59,H,.57,i%2?0x9fc8dc:0xc9e4f7,Math.PI,yaw);
      }
    }
  }else if(id==='mourning'){
    // An enclosed bell passage, with dark slate eaves and small lit gables.
    const run=2*r-2.1*d;
    a.prim(UNIT.prism,...pt(0,h+3.42),2*d+1.78,3.45,run,p.roof,0,yaw+Math.PI/2);
    a.box(...pt(0,h+1.49),run,.53,d*2+1.51,slate,0,yaw);
    a.box(...pt(0,h+5.06),run,.23,.39,bronze,0,yaw);
    for(const s of sides)for(const k of [-1,0,1]){
      const x=run*k*.32;
      a.box(...pt(x,h+2.67,d*s),1.56,1.81,.7,p.stone,0,yaw);
      a.box(...pt(x,h+2.69,(d+.38)*s),.86,1.16,.16,k?lamp:slate,0,yaw);
      a.prim(UNIT.prism,...pt(x,h+3.98,d*s),2.02,1.43,1.17,slate,0,yaw);
    }
    // A single lantern frame carries the hanging bell over the channel.
    const [X,,Z]=pt(0,h);
    if(Math.abs(X)<8 && Z<0){
      a.box(X,h+4.23,Z,6.73,2.13,5.71,p.stone,0,yaw);
      for(const i of sides)for(const j of sides){
        a.box(...pt(i*2.51,h+8.12,j*1.93),.61,6.21,.61,p.cap,0,yaw);
        a.prim(UNIT.cone4,...pt(i*2.51,h+12.81,j*1.93),1.65,3.77,1.65,slate,0,yaw+Math.PI/4);
      }
      for(const H of [5.43,11.18]){
        a.box(X,h+H,Z,6.92,.64,5.76,p.cap,0,yaw);
        a.box(X,h+H+.31,Z,7.07,.21,5.91,bronze,0,yaw);
      }
      a.prim(UNIT.cone4,X,h+14.85,Z,8.92,6.92,8.92,p.roof,0,yaw+Math.PI/4);
      a.prim(UNIT.ico,X,h+18.21,Z,.93,1.79,.93,gold);
      a.prim(UNIT.cyl6,X,h+10.33,Z,.41,1.74,.41,slate);
      a.prim(UNIT.dome,X,h+8.77,Z,2.79,2.41,2.79,bronze);
      a.prim(UNIT.cyl,X,h+8.01,Z,2.79,1.65,2.79,bronze);
      a.prim(UNIT.cyl,X,h+7.32,Z,3.49,.39,3.49,gold);
      a.prim(UNIT.ico,X,h+6.99,Z,.9,1.06,.9,lamp);
    }
  }else if(p.eclipse||p.volcanic||id==='oakheart'){
    for(const k of sides){
      a.box(...pt(0,h+.32,k*d),1.97,2.92,.71,p.cap,0,yaw);
      a.box(...pt(0,h+.39,k*(d+.42)),1.11,1.11,.21,slate,0,yaw,Math.PI/4);
      a.box(...pt(0,h+.39,k*(d+.55)),.73,.73,.14,p.volcanic?new Color(3.8,.59,.09):lamp,0,yaw,Math.PI/4);
      if(p.volcanic)for(const sign of sides){
        a.box(...pt(.48*r*sign,h+.52,k*(d+.025)),.96*r,.26,.12,new Color(3.1,.47,.07),0,yaw);
      }
    }
  }
}
