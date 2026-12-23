import { Color } from 'three/webgpu';
import { hash2, polyDist } from '../core/math';
import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import type { DistrictSite } from './District';
import { type GeoAcc, UNIT } from './Geo';
import { masonry, spire } from './Keep';
import { gonfalon } from './WonderCraft';
import { pierCraft, spanCraft } from './WardCraft';

const glass=new Color(1.98,.92,.29), fire=new Color(2.09,.32,.06);
const gold=0xfbbb4a, dark=0x372d3a;
const sides=[-1,1];

function stoneStyle(site:DistrictSite){
  const id=site.map.id;
  const lagoon=id==='capital'||id==='sunspire', dune=id==='sunstone'||id==='twinfang';
  const eclipse=id==='mourning'||id==='ravenspike', volcanic=id==='emberfall';
  const p=masonry(site.map.weather.precip);
  if(lagoon)Object.assign(p,{stone:0xeac598,cap:0xfff3d1,cloth:0x0c5754,roof:id==='capital'?0x237169:0xaf4632});
  if(dune)Object.assign(p,{cloth:0x9c2724,stone:id==='sunstone'?0xcf9352:0xaf6041,roof:id==='sunstone'?0x1f645e:0x833527});
  if(eclipse)Object.assign(p,{stone:id==='mourning'?0x655565:0x595462,cap:0x92888c,cloth:id==='mourning'?0x452447:0x681925,roof:0x302537});
  if(id==='greywatch')Object.assign(p,{stone:0x64778b,roof:0x194462,cap:0xb1bec3});
  if(volcanic)Object.assign(p,{stone:0x4c3b42,cap:0x986253,cloth:0x931d1d,roof:0x30212b});
  return {...p,volcanic,eclipse,dune,lagoon,snow:site.map.weather.precip==='snow'};
}
export type WardStyle = ReturnType<typeof stoneStyle>;
export type Plot = [number,number];
type Paint = Color|number;

/** A low-poly dome with an upright lantern and six brass ribs. */
export function cupola(a:GeoAcc,x:number,y:number,z:number,r:number,tile:number){
  for(let i=0;i<12;i++){
    const p=(j:number,k:number,delta=0):V3=>{
      const h=j*Math.PI/8, t=(k+delta)*Math.PI/6, R=delta?r*1.027:r;
      return [x+R*Math.cos(h)*Math.sin(t),y+R*1.11*Math.sin(h),z+R*Math.cos(h)*Math.cos(t)];
    };
    for(let j=0;j<4;j++){
      quad(a,p(j,i),p(j,i+1),p(j+1,i+1),p(j+1,i),tile);
      if(i%2===0)quad(a,p(j,i,-.055),p(j,i,.055),p(j+1,i,.055),p(j+1,i,-.055),gold);
    }
  }
  a.prim(UNIT.cyl,x,y,z,2.12*r,.12*r,2.12*r,gold);
  a.prim(UNIT.ico,x,y+r*1.12,z,.39*r,.78*r,.39*r,gold);
}

export function ward(site:DistrictSite){
  const p=stoneStyle(site);
  const {h,acc,solid,reserve}=site;
  const stripe=p.volcanic?0xba502c:p.snow?p.cap:gold;
  const ink=p.eclipse?0x231f2c:p.volcanic?0x271421:dark;
  const usable=(x:number,z:number,r:number)=>{
    if(h(x,z)<.45 || polyDist(site.map.roads,x,z)<r+4.4 || polyDist(site.map.trenches,x,z)<r+3.7)return false;
    return site.clear(x,z,r*2+1.44,r*2+1.44,0);
  };
  // Slide a whole support along its terrace if an authored supply point
  // occupies the first landing. Never move an interactive map object.
  function plot(x:number,z:number,r:number):Plot|undefined {
    for(const [dx,dz] of [[0,0],[-2,0],[2,0],[0,2],[0,-2],[-4,0],[4,0],[0,4],[0,-4],[-4,-3],[4,3],[-4,3],[4,-3]]) {
      if(usable(x+dx,z+dz,r))return [x+dx,z+dz];
    }
  }
  /** Roof terrace with recessed window bays and a corner pavilion. */
  function watch([x,z]:Plot, top:number, r:number, yaw:number, crown:boolean, links:Plot[]){
    const a=acc(x,z), y=h(x,z), D=r*2;
    const floor=Math.min(y,...sides.flatMap(j=>sides.map(k=>h(x+j*r,z+k*r))))-.31;
    const box=(v:number,size:number,H:number,col:Paint)=>a.box(x,v,z,size,H,size,col,0,yaw);
    box((top+floor)/2,D,top-floor,p.stone);
    solid(x,floor,z,D,top-floor,D,yaw);
    reserve(x,z,r+.42,r+.42,yaw);
    for(const [height,w,H,col] of [[y+.13,.31,.98,ink],[y+.68,.4,.19,p.cap],[y+.91,.16,.26,p.cap],
      [top-3.8,.15,.35,p.cap],[top-.86,.6,.52,ink],[top-.48,.86,.33,p.cap],[top-.1,.89,.23,stripe]] as const){
      box(height,D+w,H,col);
    }
    const peak=top-2.25;
    pierCraft(a,site.map.id,p,x,y,z,r,top,yaw,crown);
    for(let j=0;j<4;j++){
      const t=yaw+j*Math.PI/2,c=Math.cos(t),s=Math.sin(t);
      const v=(u:number,Y:number,d:number):V3=>[x+u*c+d*s,Y,z-u*s+d*c];
      for(const side of sides){
        const u=side*r*.42,b=r*.26;
        const panel=(k:number,H:number,f:number,col:Paint)=>{
          const point=(dx:number,dy:number)=>v(u+dx,peak+dy,r+f);
          const gain=typeof col==='number'?1:col.r;
          const paint=typeof col==='number'?col:col.clone().multiplyScalar(1/gain).getHex();
          tri(a,point(-k,-H),point(k,-H),point(k,H),paint,gain);
          tri(a,point(-k,-H),point(k,H),point(-k,H),paint,gain);
          tri(a,point(-k,H),point(k,H),point(0,H+k),paint,gain);
        };
        panel(b,1.08,.03,ink);
        panel(b*.61,.87,.052,p.volcanic?fire:(side===1&&j===1||!crown&&j===3)?ink:glass);
        a.box(...v(side*(r-.18),peak,r+.05),.34,2.39,.37,p.cap,0,t);
      }
      if(links.some(([u,v])=>((u-x)*s+(v-z)*c)/Math.hypot(u-x,v-z)>.67))continue;
      if(p.dune&&j%2)continue;
      if(j!==0 && j!==2 && links.every(([u,v])=>Math.abs((u-x)*s+(v-z)*c)/Math.hypot(u-x,v-z)>.67))continue;
      const span=top-y-5.21;
      if(span>3.7)gonfalon(a,v(0,top-4.16,r+.14),t,r*1.25,Math.min(span,r*3.12),p.cloth,p.eclipse?'spire':p.snow?'star':p.lagoon?'sprig':'wheel');
    }
    if(crown&&(site.map.id==='greywatch'||site.map.id==='twinfang'))return;
    if(!crown){
      for(const j of sides)for(const k of sides){
        a.box(x+r*j*.78,top+.39,z+r*k*.78,r*.49,.84,r*.49,p.cap);
      }
    }else if(p.lagoon||p.dune)cupola(a,x,top,z,r*1.1,p.roof);
    else if(p.volcanic){
      for(const k of [-1,0,1]){
        const H=k?2*r:3*r;
        a.prim(UNIT.cone4,x+k*r*.72,top+H*.5,z,r,H,r,k?ink:fire,.02,yaw,-k*.11);
      }
    }else spire(a,x,top,z,r*1.56,r*(p.eclipse?4.6:2.53),p);
  }
  /** Stone span between fixed footings. The undercroft stays open to
   * infantry and vehicles. Three ceiling bands follow the rise of the arch. */
  function span([x,z]:Plot,[x2,z2]:Plot,deck:number,width:number){
    const X=(x+x2)*.5,Z=(z+z2)*.5,yaw=Math.atan2(z-z2,x2-x),c=Math.cos(yaw),s=Math.sin(yaw);
    const a=acc(X,Z), R=Math.hypot(x2-x,z2-z)*.5, D=width*.5;
    const pt=(u:number,v:number,d=0):V3=>[X+c*u+s*d,v,Z-s*u+c*d];
    const H=deck-1.6, rise=Math.min(R*.86,p.eclipse?8:5.8);
    const n=p.dune?9:12, point=(i:number,d:number,b=0)=>{
      const t=i*Math.PI/n-Math.PI/2;
      return pt((R+b)*Math.sin(t),H-rise+(rise+b)*(p.eclipse?1-Math.abs(Math.sin(t))**1.48:Math.cos(t)),d);
    };
    for(let i=0;i<n;i++){
      quad(a,point(i,D),point(i,-D),point(i+1,-D),point(i+1,D),ink);
      for(const side of sides){
        const d=D*side, j=i+(side<0?1:0), k=j+side;
        const apex=(i:number):V3=>{const [x,,z]=point(i,d);return [x,deck,z]};
        quad(a,point(j,d),point(k,d),apex(k),apex(j),p.stone);
        const f=(D+.092)*side;
        quad(a,point(j,f),point(k,f),point(k,f,.57),point(j,f,.57),i%3?p.cap:p.stone);
        quad(a,point(j,d),point(k,d),point(k,f),point(j,f),ink);
        quad(a,point(j,f,.57),point(k,f,.57),point(k,d,.57),point(j,d,.57),p.cap);
      }
    }
    a.box(...pt(0,deck),2*R,.55,width+.37,p.cap,0,yaw);
    a.box(...pt(0,deck+.41),2*R,.36,width+.32,stripe,0,yaw);
    a.box(...pt(0,deck+.94),2*R,.79,width,p.stone,0,yaw);
    if(site.map.id!=='mourning')for(const side of sides) {
      const m=Math.max(3,Math.round(R*(p.dune?.7:1)));
      for(let j=1;j<m;j++){
        const u=R*(2*j/m-1);
        if(p.lagoon||p.dune){
          a.box(...pt(u,deck+1.78,side*(D-.24)),.397,1.54,.41,p.cap,0,yaw);
        }else a.box(...pt(u,deck+1.91,side*(D-.27)),.98,1.34,.69,p.snow?p.cap:p.stone,0,yaw);
      }
    }
    if(p.lagoon||p.dune){
      a.prim(UNIT.prism,...pt(0,deck+3.39),width+1.43,1.88,2*R,p.roof,0,yaw+Math.PI/2);
      a.box(...pt(0,deck+2.44),2*R,.29,width+1.14,p.cap,0,yaw);
    }
    spanCraft(a,site.map.id,p,pt,R,D,deck,yaw);
    for(const j of [-1,0,1]){
      const floor=H-(j?rise*(p.eclipse?.51:.295):0);
      solid(...pt(j*R*2/3,floor),2*R/3,deck+1.34-floor,width,yaw);
    }
  }
  /** Continuous group with independent levels for curved contour lines. */
  function gallery(points:Plot[],height:number,r:number,yaw:number,roofEvery=2){
    const line=points.map(([x,z])=>plot(x,z,r*1.26)).filter((q):q is Plot=>!!q);
    const bases=line.map(q=>h(...q));
    const levels=line.map((q,i)=>{
      let level=bases[i];
      if(i)level=Math.max(level,h((q[0]+line[i-1][0])/2,(q[1]+line[i-1][1])/2),bases[i-1]);
      return level+height;
    });
    for(let i=0;i<line.length;i++){
      const q=line[i], b=line[i-1];
      const crest=(i%roofEvery===0);
      const lift=crest?3.16+(i===0?.57:i%3===0?1.28:0):1.91;
      watch(q,Math.max(levels[i],levels[i+1]??0)+r*lift,r,yaw,crest,
        [b,line[i+1]].filter(Boolean));
      if(!b)continue;
      const spanLength=Math.hypot(q[0]-b[0],q[1]-b[1]);
      if(spanLength<2*r+2 || spanLength>42)continue;
      const blocked=site.shells.some(({x,z,w,d})=>{
        const t=Math.max(0,Math.min(1,((x-b[0])*(q[0]-b[0])+(z-b[1])*(q[1]-b[1]))/(spanLength**2)));
        return Math.hypot(x-b[0]-t*(q[0]-b[0]),z-b[1]-t*(q[1]-b[1]))<Math.hypot(w,d)/2+r;
      });
      if(!blocked)span(b,q,levels[i],1.51*r);
    }
  }
  /** Mosaic on the actual height field. Gaps between courses remain open
   * to the existing terrain. Do not bridge depressions, water or trenches. */
  function walk(x:number,z:number,w:number,d:number,yaw:number,step=1.84) {
    const n=Math.ceil(w/step), m=Math.ceil(d/step), u=w/n, v=d/m;
    const c=Math.cos(yaw),s=Math.sin(yaw),a=acc(x,z);
    const point=(i:number,j:number,lift=0):V3=>{
      const X=x+(i-n/2)*u*c+(j-m/2)*v*s,Z=z-(i-n/2)*u*s+(j-m/2)*v*c;
      return [X,h(X,Z)+.054+lift,Z];
    };
    reserve(x,z,w/2,d/2,yaw);
    site.path(x,z,(Math.abs(c)*w+Math.abs(s)*d)/2,(Math.abs(c)*d+Math.abs(s)*w)/2);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const edge=i===0||i===n-1, inlay=edge&&j%3===1;
      const A=point(i+.013,j+.013), B=point(i+.013,j+.987), C=point(i+.987,j+.987), E=point(i+.987,j+.013);
      const ground=[A[1],B[1],C[1],E[1]];
      if(Math.min(...ground)<.44 || Math.max(...ground)-Math.min(...ground)>.6)continue;
      const tone=hash2(i,j,52);
      const hue=edge?(p.lagoon?p.cloth:p.dune?p.roof:p.stone):
        p.snow?(tone<.41?0xdce3ef:0xc6cddd):p.lagoon?(tone<.36?0xf1d9b2:0xdac1a7):
        p.dune?(tone<.38?0xab7559:0xc89367):tone<.5?0x624f59:0x6e6064;
      quad(a,A,B,C,E,hue);
      if(inlay)quad(a,point(i+.5,j+.12,.014),point(i+.145,j+.5,.014),point(i+.5,j+.88,.014),point(i+.855,j+.5,.014),stripe);
    }
  }
  return {p,usable,plot,watch,gallery,walk};
}
