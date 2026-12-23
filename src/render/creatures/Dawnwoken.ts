import type { BufferGeometry } from 'three/webgpu';
import type { GeoAcc } from '../../world/Geo';
import { fin, fine, loft, ring, shade, tri, type V3 } from './Sculpt';

const bone=0xe9e0c1, root=0x808f88, midnight=0x142131, jade=0x1e8d88, fire=0x69ffdc;
export const ashFur={
  fur:0x6c8987,furL:0xadc5b7,furD:0x283c45,white:bone,whiteD:0xb2b6a1,
  dark:midnight,nose:0x111521,iris:fire,inner:jade,
};

// Preserve species markings and baked shading on the moving parts. Only the
// colours differ, so the normal character can keep using the source geometry.
const variants=new WeakMap<BufferGeometry,BufferGeometry>();
export function ashen(source:BufferGeometry) {
  const cached=variants.get(source);
  if(cached)return cached;
  const result=source.clone(), c=result.attributes.color;
  for(let i=0;i<c.count;i++) {
    const light=.43*c.getX(i)+.46*c.getY(i)+.11*c.getZ(i);
    c.setXYZ(i,.008+.57*light,.024+1.14*light,.037+1.02*light);
  }
  variants.set(source,result);
  return result;
}

// A pointed ghost flame cut into the circlet and breastplate.
function flame(a:GeoAcc,x:number,y:number,z:number,w:number) {
  const at=(u:number,v:number,d:number):V3=>[x+w*u,y+w*v,z-w*d];
  const top=at(.22,1.54,0), left=at(-.76,-.14,0), foot=at(0,-1.02,0),
    right=at(.81,-.14,0), center=at(0,.1,.52);
  tri(a,left,top,center,fire,2.6);
  tri(a,top,right,center,jade,2);
  tri(a,right,foot,center,fire,1.8);
  tri(a,foot,left,center,0xe2fff9,2.1);
}

/** Broken bone tines. A dark lining turns back against the skull below
 * the band, leaving long ears, antlers and the owl's hood clear. */
export function circlet(a:GeoAcc,y:number) {
  const band=(dy:number,r:number)=>ring('y',[0,y+dy,0],.14*r,.151*r,16,
    {lift:(_,t)=>-.018*Math.cos(2*t)});
  loft(a,[band(-.041,.53),band(-.004,1),band(.02,1.01),band(.041,.83)],
    (_,n)=>n.y<-.2?midnight:0x254454,{capEnd:[0,y+.05,0]});
  loft(a,[band(-.001,1.01),band(.009,1.027)],root);
  for(const s of [-1,1]) {
    const rim=(x:number,h:number,z:number,r:number)=>ring('y',[x*s,y+h,z],r,r*.72,6);
    loft(a,[rim(.036,.008,-.123,.037),rim(.075,.043,-.118,.026),rim(.111,.069,-.079,.018)],
      (_,n)=>n.y<-.21?root:bone,{capEnd:[s*.118,y+(s>0?.132:.099),-.048]});
    if(fine())fin(a,[.053*s,y+.023,-.132],[.084*s,y+.043,-.115],
      [.055*s,y+.087,-.14],.017,root);
  }
  flame(a,0,y+.028,-.159,.032);
  // Broken teeth over the nape face the chase camera.
  for(let i=-2;i<=2;i++) {
    const x=i*.041,z=.148-i*i*.006;
    fin(a,[x-.02,y+.012,z],[x+.02,y+.012,z],
      [x*1.1,y+.067-Math.abs(i)*.014,z-.005],.019,i?bone:fire);
  }
}

/** A splintered collar above the pauldron with a visible trail of green
 * behind it. Each shard has its own dark underside. */
export function boneMantle(a:GeoAcc,s:number,edge:number) {
  for(let j=0;j<3;j++) {
    const x=edge-.103+.029*j,z=(j-1)*.073;
    const base=ring('y',[s*x,.511,z],.043,.044,6);
    const knuckle=ring('y',[s*(x+.036),.592-j*.008,z+.021],.029,.032,6);
    loft(a,[base,knuckle],(_,n)=>n.z>.43?root:j===1?bone:0xb7c6b2,
      {capEnd:[s*(x+.069+j*.031),.669-j*.018,z+.062]});
    fin(a,[s*(x-.023),.53,z+.049],[s*(x+.034),.542,z+.046],
      [s*(x+.112),.6-j*.04,z+.128],.024,j===1?fire:jade);
  }
}

/** A fitted cuirass, with the ribs curving around the sides of the breast.
 * Front and back markings are baked into their existing character part. */
export function bonePlate(a:GeoAcc,span:number,depth:number) {
  const rib=(y:number,t:number,w:number)=>ring('y',[0,y,0],span*w+.017,depth*t+.026,12);
  loft(a,[rib(.105,1,.94),rib(.238,1.12,1),rib(.389,1.02,1),rib(.468,.93,.97)],
    (_,n)=>n.z<-.66?midnight:0x26414a,{capEnd:true});
  for(const s of [-1,1])for(let j=0;j<4;j++) {
    const y=.368-j*.059, w=span*(1-j*.04);
    const row=(x:number,h:number,z:number,r:number)=>ring('x',[s*x*w,y+h,-depth*(z+.036*j)-.034],r,r*.69,6);
    loft(a,[row(.046,.017,1,.017),row(.42,-.002,.96,.019),row(.707,-.033,.715,.013)],
      (_,n)=>n.y<-.35?root:shade(bone,1-j*.063),{capStart:true,capEnd:[s*w*.954,y-.019,-depth*.35]});
  }
  const z=-depth-.055;
  loft(a,[ring('z',[0,.36,z+.031],.078,.087,8),ring('z',[0,.36,z],.06,.078,8)],
    (_,n)=>n.z<-.85?midnight:root,{capEnd:true});
  flame(a,0,.352,z-.003,.047);
  for(let j=0;j<5;j++) {
    const y=.421-j*.065,z=depth*(j<2?1.02:1.1)+.032;
    const vertebra=(d:number,w:number)=>ring('z',[0,y,z+d],w,.033,4);
    loft(a,[vertebra(-.035,.052),vertebra(.004,.048),vertebra(.013,.021)],
      (c,n)=>n.z>.89?fire:n.y>.02?bone:root,{capEnd:[0,y,z+.018]});
  }
}

// Inlay on the fixed shoulder yoke. Its vertices follow the actual pleats
// rather than cutting across the surface from one side to the other.
export function mantleMark(a:GeoAcc,point:(col:number,row:number)=>V3,cols:number) {
  const mid=(cols-1)/2;
  const at=(i:number,j:number,d:number):V3=>{
    const [x,y,z]=point(mid+i,j);
    return [x,y,z+d];
  };
  for(const s of [-1,1]) {
    const crest=at(0,0,.009), wing=at(s,1,.009), peak=at(0,1,.021), foot=at(0,2,.012);
    tri(a,crest,s>0?peak:wing,s>0?wing:peak,fire,1.65);
    tri(a,foot,s>0?wing:peak,s>0?peak:wing,s>0?jade:bone);
    const tip=at(2*s,0,.01);
    tri(a,wing,s>0?tip:crest,s>0?crest:tip,root);
  }
}
