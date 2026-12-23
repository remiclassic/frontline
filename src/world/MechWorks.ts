import { Color, Matrix4, Vector3 } from 'three/webgpu';
import { TAU } from '../core/math';
import { MAT_METAL, MAT_STONE, type ColliderWorld } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import { spire, masonry } from './Keep';
import type { NavGrid } from './NavGrid';
import type { WonderSite } from './Wonders';
import { ARENA_PIECES, type ArenaPiece } from './maps/mechArenas';

const brass=0xce8941, gold=0xf4c768, bronze=0x824431, steel=0x39333b, shadow=0x211e28;
const ice=0xcddced, lapis=0x244360, stone=0x67758b;
const flame=new Color(3.45,1.3,.27), frost=new Color(.82,2.12,2.7);
const sides=[-1,1];
type Site=Omit<WonderSite,'vista'>;

/** Each piece contributes one solid footprint. The plinth runs below the
 * lowest corner on sloped ground. The art and navigation use the same top. */
function bastion(site:Site,col:ColliderWorld,nav:NavGrid,piece:ArenaPiece,snow:boolean) {
  const [x,z,w,d,h,kind]=piece,a=site.acc(x,z);
  const hw=w/2,hd=d/2,ground=site.h(x,z);
  let bottom=ground;
  for(const sx of sides) for(const sz of sides) bottom=Math.min(bottom,site.h(x+sx*hw,z+sz*hd));
  const y=ground+h;
  const base=bottom-1.2, wall=snow?stone:0x814b39,trim=snow?ice:brass,side=snow?lapis:steel;
  const lamp=snow?frost:flame;
  col.addBox(x,z,hw,hd,0,base,y,snow?MAT_STONE:MAT_METAL);
  nav.blockRect(x,z,hw,hd,0);
  a.box(x,(y+base)/2,z,w-.1,y-base,d-.1,wall)
    .box(x,y-.88,z,w+.24,1.7,d+.24,side)
    .box(x,y-.14,z,w+.42,.32,d+.42,trim)
    .box(x,ground+.6,z,w+.25,2,d+.25,side);
  // Recessed bays, ribbing and brass lamps on all four faces.
  for(let face=0;face<4;face++) {
    const t=face*Math.PI/2,c=Math.cos(t),s=Math.sin(t);
    const length=face%2?d:w,offset=face%2?hw:hd;
    const n=Math.max(2,Math.round(length/(kind==='bay'?8:5))),span=length/n;
    const box=(u:number,v:number,f:number,W:number,H:number,D:number,color:number|Color,angle=0)=>
      a.box(x+u*c+(offset+f)*s,y+v,z-u*s+(offset+f)*c,W,H,D,color,0,t,angle);
    for(let i=0;i<n;i++) {
      const u=(i+.5)*span-length/2;
      box(u,-h*.54,.02,span-.65,h*.71,.18,snow?lapis:steel);
      box(u,-h*.54,.14,span-.97,h*.65,.13,snow?0x495570:shadow);
      if(kind==='bay') {
        for(let j=0;j<6;j++)box(u,-2-j*1.24,.24,span-1.06,1.14,.11,side);
        for(const sign of sides)box(u+sign*span*.14,-4.8,.32,span*.27,.36,.18,trim,sign*.48);
      } else if(snow) {
        box(u,-h*.52,.22,.37,h*.39,.15,stone);
        box(u,-h*.37,.22,span*.4,.32,.18,stone);
        box(u,-h*.35,.29,.82,.82,.14,trim,Math.PI/4);
        box(u,-h*.35,.36,.45,.45,.1,lamp,Math.PI/4);
        box(u,-h*.68,.24,span*.4,.22,.13,ice);
        for(const sign of sides)box(u+sign*span*.13,-h*.61,.28,.13,h*.14,.14,brass,sign*.33);
      } else {
        box(u,-h*.48,.22,span*.74,h*.32,.13,kind==='tower'?flame:bronze);
        for(let j=-1;j<=1;j++)box(u,-h*(.48+j*.092),.33,span*.82,h*.054,.18,steel);
      }
      box(u,-1.24,.2,span*.74,.23,.15,lamp);
      box(u-span*.5,-h*.54,.13,.48,h*.95,.42,side);
      for(const v of [-1,-h+.87]) box(u-span*.5,v,.29,.58,.45,.31,trim);
    }
    if(kind==='pier') {
      // A pair of long, dovetailed hangings mark the central approach.
      for(const sign of sides){
        const x=sign*length*.26;
        box(x,-1.88,.46,3.8,.29,.22,brass);
        box(x,-6.48,.45,3.07,8.94,.16,snow?0x274e91:0x972724);
        for(const edge of sides) {
          box(x+edge*1.42,-6.48,.59,.12,8.94,.09,gold);
          box(x+edge*.84,-10.94,.45,1.29,1.29,.16,snow?0x274e91:0x972724,Math.PI/4);
        }
        const point=snow?Math.PI/4:0;
        for(let j=0;j<4;j++)box(x,-5.72,.63,2.55,.26,.2,gold,point+j*Math.PI/4);
        box(x,-5.72,.76,1.19,1.19,.13,brass,point);
        box(x,-5.72,.83,.64,.64,.14,lamp,point);
      }
      for(const v of [-2.5,-12.8,-15.9]){
        box(0,v,.42,length+.9,.64,.39,side);
        box(0,v-.24,.64,length+.89,.16,.12,trim);
        for(const sign of sides)box(sign*(length*.5-.3),v,.7,.38,.38,.12,gold,Math.PI/4);
      }
    }
  }
  if(kind==='tower') {
    if(snow) {
      const radius=Math.min(w,d)*.38;
      a.prim(UNIT.cyl,x,y+1.9,z,radius*1.91,3.9,radius*1.91,lapis,0,.3927);
      col.addCyl(x,z,radius*.92,y,y+4,MAT_STONE);
      for(let j=0;j<8;j++){
        const t=j*TAU/8;
        a.box(x+Math.sin(t)*radius*.89,y+1.95,z+Math.cos(t)*radius*.89,radius*.36,2,.21,flame,0,t);
      }
      spire(a,x,y+3.94,z,radius*1.21,Math.min(w,d)*1.03,masonry('snow'));
      for(const sx of sides) for(const sz of sides) {
        const px=x+sx*(hw-1.22),pz=z+sz*(hd-1.22);
        a.box(px,y+.87,pz,1.83,2,1.83,stone)
          .prim(UNIT.cone4,px,y+3.2,pz,3,3.1,3,ice,0,Math.PI/4);
      }
    } else {
      for(const sign of sides) {
        const px=x+sign*w*.21,r=Math.min(w,d)*.139,H=(sign*Math.sign(z)>0?1.32:2.07)*h;
        a.prim(UNIT.cyl16,px,y+H/2,z,2*r,H,2*r,bronze);
        col.addCyl(px,z,r,y,y+H,MAT_METAL);
        for(const f of [.05,.34,.63,.9,1]) {
          a.prim(UNIT.cyl16,px,y+H*f,z,2.37*r,.69,2.37*r,steel)
            .prim(UNIT.cyl16,px,y+H*f+.36,z,2.42*r,.17,2.42*r,brass);
        }
        a.prim(UNIT.cyl16,px,y+H+.49,z,r*1.91,.11,r*1.91,shadow);
        site.smoke(px,y+H+.55,z,'stack');
      }
    }
  }
  if(kind==='bay') {
    for(const s of sides){
      const pz=z+s*d*.33;
      a.prim(UNIT.cyl,x,y+4,pz,.38,8,.38,brass)
        .prim(UNIT.ico,x,y+8,pz,.9,1.3,.9,gold)
        .box(x,y+5.2,pz+2.57,.12,3.87,5.13,x<0?0x277a98:0xb34129)
        .box(x,y+5.3,pz+2.59,.2,1.67,1.67,gold,Math.PI*.25);
    }
  }
}

export function buildArena(site:Site,col:ColliderWorld,nav:NavGrid) {
  const snow=site.map.id==='starfrost';
  for(const piece of ARENA_PIECES[site.map.id])bastion(site,col,nav,piece,snow);
  // Relay boundaries follow the actual capture radius. Segments conform
  // individually to terrain so the raised central court has no floating trim.
  for(const {x,z,r} of site.map.objectives){
    const a=site.acc(x,z);
    for(let i=0;i<64;i++) {
      const t=i*TAU/64,c=Math.cos(t),s=Math.sin(t);
      const px=x+r*s,pz=z+r*c,y=site.h(px,pz);
      a.box(px,y+.03,pz,r*.087,.12,i%4===0?1.58:.44,i%4===0?gold:snow?lapis:steel,0,t);
      if(i%4===0)a.box(px,y+.105,pz,r*.058,.036,.99,snow?frost:flame,0,t);
    }
  }
  // Broad aprons beneath the starting ranks, with chevrons facing the exits.
  for (const {x,z} of site.map.hq) {
    const a=site.acc(x,z),y=site.h(x,z),f=-Math.sign(x),team=x<0?0x397ba1:0xb64b30;
    for(let i=-2;i<=2;i++) {
      for(let j=-3;j<=3;j++)a.box(x+6*i,y-.073,z+6*j,5.89,.19,5.89,(i+j)%2?steel:snow?stone:0x634b40);
      for(const s of sides) {
        a.box(x+6*i,y+.043,z+s*20.3,5.92,.05,.96,team);
        a.box(x+6*i,y+.07,z+s*1.6,.51,.05,3.61,gold,0,-s*f*.48);
      }
    }
  }
}

/** Rotating a ring about the local vertical keeps its orbit coaxial even
 * when the plane is tilted. Both mechanisms leave 10+ metres under the span. */
function orbit(a:GeoAcc,y:number,r:number,incline:number,planet:number,color:number) {
  const tilt=new Matrix4().makeRotationX(incline);
  const trans=new Matrix4().makeTranslation(0,y,0);
  for(let i=0;i<48;i++){
    const t=TAU*i/48;
    const m=new Matrix4().makeRotationY(t).multiply(new Matrix4().makeTranslation(0,0,r));
    const transform=trans.clone().multiply(tilt).multiply(m);
    a.add(UNIT.box,transform.clone().scale(new Vector3(r*.137,.37,.41)),i%4===0?gold:color);
    if(i%8===0)a.add(UNIT.ico,transform.clone().scale(new Vector3(1.04,1.04,1.04)),frost);
  }
  a.prim(UNIT.ico1,0,y-r*Math.sin(incline),r*Math.cos(incline),planet,planet,planet,color);
}

export function arenaSkyline(w:WonderSite) {
  const a=w.vista,snow=w.map.id==='starfrost',y=w.h(0,0)+19;
  if(snow) {
    // A suspended solar system with three inclined orbital bands.
    for(const side of sides){
      // Snow-covered spires frame the long axle, with luminous frost
      // crystals above the two fixed piers.
      for(const face of sides) {
        const x=face*3.28,z=side*22.5;
        a.box(x,y-.42,z,1.76,1.64,9.12,stone)
          .box(x,y+.43,z,1.87,.29,9.39,ice)
          .box(face*2.48,y+1.11,z,1.57,1.44,1.52,lapis,0,0,-face*.61);
        for(const edge of sides){
          const v=z+edge*3.57;
          a.prim(UNIT.cyl,x,y+1.53,v,1.48,2,1.48,lapis)
            .prim(UNIT.cyl,x,y+2.53,v,1.77,.36,1.77,gold)
            .prim(UNIT.ico,x,y+3.39,v,1.65,2.71,1.65,frost)
            .prim(UNIT.cone,x,y+6.02,v,2.28,3.06,2.28,ice);
        }
        // Cross hairs around the centre bearing.
        for(let j=0;j<8;j++){
          const t=TAU*j/8;
          a.box(face*2.3,y+2+Math.cos(t)*1.53,z+Math.sin(t)*1.53,.19,j%2?.92:1.34,.19,gold,t);
        }
      }
      a.box(0,y-1,side*19,3.1,1.8,10,lapis)
        .box(0,y-.05,side*19,3.45,.28,10.41,gold)
        .box(0,y+3,side*22.5,3.37,8.8,3.37,stone)
        .box(0,y+5.2,side*22.5,4.37,2.64,4.37,lapis)
        .box(0,y+3.89,side*22.5,4.67,.34,4.67,brass)
        .box(0,y+5.2,side*22.5,4.5,1.19,1.37,flame)
        .prim(UNIT.cyl,0,y+2,side*22.5,2.6,4,2.6,brass,0,0,Math.PI/2)
        .prim(UNIT.cyl,0,y+2,side*22.5,1.48,4.41,1.48,frost,0,0,Math.PI/2);
      spire(a,0,y+7.45,side*22.5,3.36,8.62,masonry('snow'));
    }
    a.prim(UNIT.cyl,0,y+2,0,.89,45,.89,brass,Math.PI/2)
      .prim(UNIT.ico1,0,y+2,0,6.52,6.52,6.52,flame);
    for(const [radius,angle,speed,size,color] of [[7.3,.89,.37,2.5,lapis],[10,-.74,-.28,3.2,bronze],[13,.48,.19,2.8,ice]]) {
      const first=a.vertexCount;
      orbit(a,y+2,radius,angle,size,color);
      w.move?.(first,(t,m)=>m.makeRotationY(speed*t));
    }
    return;
  }
  // Trussed overhead gantry and counterweighted pressure head.
  for(const side of sides) {
    // The two boiler houses feed the upper cylinder over the truss. All
    // of these runs sit above the press and its moving counterweights.
    const z=side*23;
    for(const face of sides){
      const x=face*2.47;
      a.prim(UNIT.cyl,x,y+8.44,z,3.67,4.53,3.67,bronze)
        .prim(UNIT.cyl,x,y+13.17,z,2.91,5.1,2.91,steel)
        .prim(UNIT.cyl,x,y+15.24,z,3.47,.91,3.47,flame)
        .prim(UNIT.cone,x,y+16.57,z,4.52,2.1,4.52,steel);
      for(const lift of [6.85,9.84,10.71,13.94,15.82]){
        const d=lift<11?4.04:3.55;
        a.prim(UNIT.cyl,x,y+lift,z,d,.34,d,brass);
      }
      a.prim(UNIT.cyl,x,y+8.24,side*14.55,1.49,16.91,1.49,bronze,Math.PI/2);
      for(let j=0;j<5;j++) {
        const v=side*(7.43+j*3.07);
        a.prim(UNIT.cyl,x,y+8.24,v,1.83,.41,1.83,brass,Math.PI/2)
          .box(x,y+6.47,v,.58,2.12,.58,steel);
      }
    }
    for(const lift of [0,5]) {
      a.box(side*3,y+lift,0,1.1,1.22,57,steel)
        .box(side*3,y+lift+.6,0,1.18,.19,57.23,brass);
    }
    for(let i=-5;i<5;i++) {
      a.box(side*3,y+2.5,i*5.6+2.8,.78,7,.74,bronze,i%2?.83:-.83);
      a.box(side*3.61,y+4.88,i*5.6+2.8,.36,.42,3.8,flame);
    }
    a.box(0,y+2,side*23,10.3,8,6.8,steel).box(0,y+6,side*23,11.2,.84,7.5,brass);
    for(const face of sides) {
      a.box(face*5.21,y+2.36,side*23,.28,5.5,5.28,bronze);
      for(let j=-2;j<=2;j++)a.box(face*5.4,y+2.36+j*.89,side*23,.25,.37,4.7,flame);
      for(const edge of sides)a.box(face*5.56,y+2.36,side*23+edge*1.15,.28,5.5,.26,steel);
    }
  }
  a.box(0,y+3,0,10,9,12,bronze);
  for(const lift of [0,6,8])a.box(0,y+lift,0,10.45,1.21,12.65,steel).box(0,y+lift+.63,0,10.51,.18,12.7,brass);
  for(const side of sides){
    const first=a.vertexCount,px=side*5.47,py=y+3;
    for(let i=0;i<24;i++){
      const t=i*TAU/24,c=Math.cos(t),s=Math.sin(t);
      a.box(px,py+4.8*c,4.8*s,.93,.97,1.37,brass,t)
        .box(px,py+5.46*c,5.46*s,.91,.63,.72,steel,t);
      if(i%3===0)a.box(px,py+2.4*c,2.4*s,.83,4.38,.65,gold,t);
    }
    a.prim(UNIT.cyl,px,py,0,2.54,1.58,2.54,steel,0,0,Math.PI/2)
      .prim(UNIT.cyl,px,py,0,1.67,1.71,1.67,flame,0,0,Math.PI/2);
    w.move?.(first,(t,m)=>{
      const u=t*side;
      m.makeRotationX(u).setPosition(0,py*(1-Math.cos(u)),-py*Math.sin(u));
    });
  }
  const first=a.vertexCount;
  a.prim(UNIT.cyl16,0,y-2,0,4.84,8,4.84,brass)
    .box(0,y-5,0,9,2,10,steel).box(0,y-4.81,0,9.12,.72,10.15,flame);
  w.move?.(first,(t,m)=>m.makeTranslation(0,-2.82*Math.pow(Math.sin(t),8),0));
}
