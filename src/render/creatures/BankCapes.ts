import type { GeoAcc } from '../../world/Geo';
import { tri, type V3 } from './Sculpt';

type P=[number,number];

/** Map the embroidery onto the pleated back yoke. Coordinates run from
 * 0 to 100 along both axes. The bottom edge meets the moving train. */
export function bankCrest(a:GeoAcc,signal:boolean,at:(j:number,r:number)=>V3,cols:number,rows:number){
  const ink=signal?0x291636:0x0e243f;
  const thread=signal?0xffbf42:0xcfefef;
  const glow=signal?0xfff4bd:0x69eced;
  const point=([x,y]:P):V3=>{
    const u=x*(cols-1)/100,v=y*rows/100;
    const j=Math.floor(u),r=Math.floor(v),s=u-j,t=v-r;
    const l=at(j,r),h=at(j+1,r),b=at(j,r+1),c=at(j+1,r+1);
    const axis=(i:number)=>(l[i]*(1-s)+h[i]*s)*(1-t)+(b[i]*(1-s)+c[i]*s)*t;
    return [axis(0),axis(1),axis(2)+.006];
  };
  const span=(p:P,q:P)=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]);
  const sew=(paint:number,p:P,q:P,r:P)=>{
    // Split long stitches where they would cut through a fold.
    const size=Math.max(span(p,q),span(q,r),span(r,p));
    if(size>20){
      if(span(q,r)===size)[p,q,r]=[q,r,p];
      else if(span(r,p)===size)[p,q,r]=[r,p,q];
      const m:P=[(p[0]+q[0])/2,(p[1]+q[1])/2];
      sew(paint,p,m,r);sew(paint,m,q,r);return;
    }
    tri(a,point(p),point(q),point(r),paint);
  };
  const fill=(c:number,p:P,...rest:P[])=>{
    for(let i=1;i<rest.length;i++){
      const q=rest[i-1],r=rest[i];
      if((q[0]-p[0])*(r[1]-p[1])>(q[1]-p[1])*(r[0]-p[0]))sew(c,p,r,q);
      else sew(c,p,q,r);
    }
  };
  const star=(x:number,y:number,w:number)=>{
    fill(glow,[x,y-w],[x+w*.28,y-w*.22],[x,y+w],[x-w*.28,y+w*.22]);
    fill(glow,[x-w,y],[x,y-1.8],[x+w,y],[x,y+1.8]);
  };
  if(signal){
    // A shuttered light casting twin fans across the two banks.
    for(const s of [-1,1]){
      fill(thread,[50+s*10,42],[50+s*34,29],[50+s*34,38],[50+s*10,45]);
      fill(glow,[50+s*10,47],[50+s*34,45],[50+s*34,53],[50+s*10,50]);
    }
    fill(thread,[39,37],[50,24],[61,37]);
    fill(glow,[44,40],[56,40],[56,50],[44,50]);
    fill(ink,[40,53],[60,53],[60,57],[40,57]);
    fill(thread,[44,57],[56,57],[61,78],[39,78]);
  }else{
    // A lateen sail, a short jib, and a single star over the inlet.
    star(66,31,8);
    fill(thread,[49,22],[49,60],[24,60]);
    fill(glow,[53,36],[53,60],[74,60]);
    fill(ink,[19,63],[81,63],[70,75],[30,75]);
    fill(thread,[31,75],[69,75],[65,78],[35,78]);
  }
  for(let i=0;i<6;i++){
    const x=17+i*11,l=i%2?82:86,h=i%2?86:82;
    fill(glow,[x,l],[x+11,h],[x+11,h+4],[x,l+4]);
  }
}
