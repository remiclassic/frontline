import { TAU, hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import type { GeoAcc } from './Geo';

export const polar = (a:number, r:number, y:number, x=0, z=0):V3 =>
  [x+r*Math.cos(a), y, z+r*Math.sin(a)];

/** Leaf blades transmit skylight. Tilt the normals of their downward faces
 * towards the horizon to keep colour on the shadow side with no extra pass. */
export function leafLight(g:GeoAcc, start:number) {
  for(let i=start;i<g.nor.length;i+=9) {
    const ny=g.nor[i+1];
    if(ny>.42 || ny<-.999999)continue;
    const y=.24+.42*ny;
    const k=Math.sqrt((1-y*y)/(1-ny*ny));
    for(let j=i;j<i+9;j+=3) {
      g.nor[j]*=k;
      g.nor[j+1]=y;
      g.nor[j+2]*=k;
    }
  }
}

/** A gnarled bole with a splayed foot. Ring offsets spiral around a fixed
 * centre line between the planted point and the first fork. */
export function bole(g:GeoAcc, foot:V3, fork:V3, r:number, tip:number, bark:number, seed:number) {
  const count=8;
  let last:V3[]=[];
  for(const t of [0,.19,.58,1]) {
    const ring:V3[]=[];
    const h=foot[1]+(fork[1]-foot[1])*t;
    const swing=Math.sin(t*TAU)*r*.39;
    const x=foot[0]*(1-t)+fork[0]*t+swing*Math.cos(seed);
    const z=foot[2]*(1-t)+fork[2]*t+swing*Math.sin(seed);
    const width=(r*(1-t)+tip*t)*(t===0?1.46:t===.19?1.09:1);
    for(let j=0;j<count;j++){
      const a=j*TAU/count+seed+.82*t;
      ring.push(polar(a,width*(j%2?1.1:.9),h,x,z));
    }
    if(last.length)for(let i=0;i<count;i++){
      const j=(i+1)%count, tone=.72+hash2(seed,i)*.54;
      tri(g,last[i],ring[i],ring[j],bark,tone*(t===.19?.71:1));
      tri(g,last[i],ring[j],last[j],bark,tone*(i%2?.68:1.04));
      if((i%2)===0 || t===.19)continue;
      const a=last[i],b=ring[j],c=ring[i];
      const split:V3=[.73*c[0]+.27*b[0],.73*c[1]+.27*b[1],.73*c[2]+.27*b[2]];
      const ridge=polar(i*TAU/count+seed+.82*t+.031,width*1.13,h,x,z);
      tri(g,a,c,ridge,bark,tone*1.44);
      tri(g,a,ridge,split,bark,tone*.46);
      // Shelf fungi grow from the seam in the bark. Anchor each tier
      // to this particular face so it follows the bend of the trunk.
      if(t!==.58 || r<.26 || i!==1+2*(seed%4))continue;
      const angle=seed+(i+.19)*TAU/count+.31;
      for(let k=0;k<3;k++){
        const u=.26+k*.23, w=r*(k===1?.7:.44);
        const x=a[0]+(ridge[0]-a[0])*u, y=a[1]+(h-a[1])*u, z=a[2]+(ridge[2]-a[2])*u;
        const start=polar(angle,-w*.42,y,x,z), centre=polar(angle,w*.34,y+.29*w,x,z);
        const pt=(v:number)=>polar(angle+(v-2)*.86,w,y-(v%2)*.08*w,x,z);
        for(let j=0;j<4;j++) {
          const left=pt(j), right=pt(j+1);
          tri(g,centre,right,left,j%2?0xaa5933:0xcf8046);
          tri(g,start,left,right,0xe8b780);
        }
      }
    }
    last=ring;
  }
}

/** A tapering length of timber. Orient each section across the axis so even
 * horizontal roots and twigs have a round cross-section. Ends meet inside forks. */
export function limb(g:GeoAcc, p:V3, q:V3, width:number, end:number, color:number, n=4, cap?:number) {
  const dx=q[0]-p[0], dy=q[1]-p[1], dz=q[2]-p[2];
  const s=Math.hypot(dx,dz), len=Math.hypot(dx,dy,dz);
  if (len < 1e-5) return;
  const ux=s ? dz/s : 1, uz=s ? -dx/s : 0;
  const vx=dy*uz/len, vy=s/len, vz=-dy*ux/len;
  // Bury adjoining ends at the forks. A sharp change in the branch axis
  // otherwise opens a sliver of sky through the outside of the bend.
  const join=cap===undefined ? Math.min(0.12,0.54*end/len) : 0;
  const point=(v:V3,r:number,i:number):V3=>{
    const a=TAU*i/n, u=Math.cos(a)*r, w=Math.sin(a)*r;
    const inset=v===p?-join:join;
    return [v[0]+ux*u+vx*w+inset*dx,v[1]+vy*w+inset*dy,v[2]+uz*u+vz*w+inset*dz];
  };
  for(let i=0;i<n;i++) {
    const a=point(p,width,i), b=point(p,width,i+1);
    const c=point(q,end,i+1), d=point(q,end,i);
    const tone=0.77+hash2(i,n,54)*0.31;
    tri(g,a,b,c,color,tone);
    tri(g,a,c,d,color,tone*1.09);
    if(cap!==undefined) tri(g,q,d,c,cap);
    if(n>=7 && len>1.5 && width>0.15) {
      // Broken strips of raised bark follow the taper of the trunk. Keep
      // them on the near model only to avoid fine edges at a distance.
      const pointOnFace=(t:number,u:number):V3=>{
        const component=(k:number)=>{
          const lo=a[k]*(1-u)+b[k]*u, hi=d[k]*(1-u)+c[k]*u;
          const face=lo*(1-t)+hi*t, centre=p[k]*(1-t)+q[k]*t;
          return face+(face-centre)*0.031;
        };
        return [component(0),component(1),component(2)];
      };
      const t=0.23+hash2(i,n,5)*0.31, k=0.24+hash2(i,n,7)*0.43;
      const lo=pointOnFace(0.02,k-0.12), mid=pointOnFace(t,k+0.049), hi=pointOnFace(t+0.31,k-0.11);
      tri(g,lo,mid,hi,color,tone*0.71);
      tri(g,lo,pointOnFace(t-0.07,k+0.15),mid,color,tone*1.32);
    }
  }
}

/** The shoulders flare from the bole, twist over a knuckle and return
 * below grade. The final section stays buried even on a mild slope. */
export function roots(g:GeoAcc, wood:number, radius:number, seed:number, height=1, moss=0) {
  const start=g.col.length;
  for(let i=0; i<6; i++) {
    const ang=seed+i*TAU/6+.21*hash2(i,seed,56);
    const size=radius*(3.8+hash2(i,seed,11)*2.7);
    const bend=(i%2?1:-1)*(.14+.28*hash2(i,seed,35));
    const swell=.77+.49*hash2(seed,i,77);
    const shoulder=polar(ang,radius*.66,height*(.74+hash2(i,seed,2)*.46));
    const knee=polar(ang+bend,size*.41,swell*(.27+.49*radius));
    const heel=polar(ang-.32*bend,size*.81,swell*(.18+.29*radius));
    const end=polar(ang-.55*bend,size,-.22-size*.17);
    const edge=(p:V3,w:number,side:number)=>polar(ang+1.57,side*w*radius,-.17,p[0],p[2]);
    for(const side of [-1,1]){
      const a=edge(shoulder,.68,side), b=edge(knee,.77,side), c=edge(heel,.43,side);
      const tone=side>0?.78:1.15;
      const face=(p:V3,q:V3,r:V3,color:number,k:number)=>side>0?
        tri(g,p,r,q,color,k*tone):tri(g,p,q,r,color,k*tone);
      face(shoulder,knee,a,wood,1.11);
      face(a,knee,b,wood,.72);
      if(moss && i%2===0) {
        // A narrow strip follows the ridge and spills down the shaded
        // side. Keep the lower flanks bark-coloured where they meet soil.
        const lip=(p:V3,q:V3,t:number):V3=>[
          p[0]+(q[0]-p[0])*t,p[1]*(1-t*.84),p[2]+(q[2]-p[2])*t,
        ];
        const left=lip(knee,b,side<0?.41:.24),right=lip(heel,c,side<0?.22:.45);
        face(knee,heel,left,moss,1.18);
        face(left,heel,right,moss,1.32);
        face(left,right,b,wood,.86);
        face(b,right,c,wood,.91);
      }else {
        face(knee,heel,b,wood,1.23);
        face(b,heel,c,wood,.9);
      }
      face(heel,end,c,wood,.84);
    }
    if(i%2===0)limb(g,knee,polar(ang+1.7*bend,size*.87,-.25),radius*.43,.031,wood,3);
  }
  // Baked contact on each root, including on shadowless mobile presets.
  for(let j=start;j<g.col.length;j+=3)if(g.pos[j+1]<0) {
    g.col[j]*=.4;g.col[j+1]*=.44;g.col[j+2]*=.52;
  }
}
