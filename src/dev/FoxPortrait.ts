import * as T from 'three/webgpu';
import {atlasUV,type Chart} from './FoxAtlas';
import {foxEar} from './FoxEar';
import plume from './fox87/ear.json';
import {ruff} from './FoxAtelier';
import {FUR,EYE,HORN} from './FoxSculpt';

const V=T.Vector3,{sin,cos,PI,abs,min,max,pow,sqrt}=Math;
const smooth=T.MathUtils.smoothstep;
const bell=(x:number,r:number)=>Math.exp(-x*x/(r*r));
type Vec=T.Vector3;
type Sample={p:Vec,n:Vec,c:Vec,j?:number;chart?:Chart};
const dye=(hex:number)=>{const c=new T.Color(hex);return new V(c.r,c.g,c.b)};
const signPow=(x:number,e:number)=>Math.sign(x)*pow(abs(x),e);
function spline(a:number[],t:number){
  const i=min(a.length-2,Math.floor(t)),u=t-i;
  const l=a[max(0,i-1)],b=a[i],c=a[i+1],r=a[min(a.length-1,i+2)];
  return b+.5*u*(c-l+u*(2*l-5*b+4*c-r+u*(3*(b-c)+r-l)));
}

// Hand-shaped cheek envelope. Each row gives the swept profile at a
// different depth through the cheek, in half-section increments.
const cheekCage=[
  [0,0,0,0,0,0,0,0,0],
  [0,.18,.95,.24,1.16,.1,.48,.03,0],
  [0,.51,1.39,.41,1.28,.43,1.12,.14,0],
  [0,.19,.66,.63,.38,.66,.29,.08,0],
  [0,.04,.12,.15,.17,.14,.07,.02,0],
  [0,0,0,0,0,0,0,0,0]
];
function cheekProfile(t:number,h:number){
  return max(0,spline(cheekCage.map(row=>spline(row,min(8,max(0,(h-2)*2)))),min(5,max(0,t-.65))));
}
// Profile curves in millimetres, authored in the existing head socket frame.
// Split only where a pigment or lip boundary needs independent vertices.
export function portrait(part:string,level:number,paint:boolean,side=1,craft=false,cut=0,atlas=false,edition=0,earProfile=3){
  const brows:{i:number,up:Vec,down:Vec}[]=[];
  const organic=edition===7||edition===9;
  const clean=edition>=4;
  if(clean&&part==='ear')return foxEar(level,side,earProfile,organic);
  const g=new T.BufferGeometry(),pos:number[]=[],norm:number[]=[],color:number[]=[],tag:number[]=[],coat:number[]=[],jaw:number[]=[],indices:number[]=[];
  const sculpt=edition>=2;
  const density=cut===2&&part!=='eye'?[0,.64,.96,1.19,1.43]:[0,.64,1,1.33,1.82];
  const detail=cut===1&&part==='head'&&level===4?1.51:density[level];
  const count=(n:number)=>max(2,Math.round(detail*n));
  const orange=dye(0xe87829),cream=dye(0xffedcc),chin=dye(0xefd6af),dark=dye(0x3a1c19);
  const ink=dye(0x2e1415);
  const uv:number[]=[];
  function vertex({p,n,c,j=0,chart}:Sample,kind:number){
    if(atlas)uv.push(...(chart?atlasUV(...chart):atlasUV(6,.015,.015)));
    pos.push(p.x*.001,p.y*.001,p.z*.001);norm.push(n.x,n.y,n.z);color.push(c.x,c.y,c.z);
    tag.push(kind,0,0,kind===FUR?.93:0);coat.push(kind===EYE?.32:.81,1);jaw.push(0,-.031*j,.006*j);
  }
  // Orient each patch to its outward field, including the mirrored side.
  function patch(cols:number,rows:number,kind:number,fn:(u:number,v:number)=>Sample){
    const base=pos.length/3;
    const a=new V(),b=new V(),c=new V(),n=new V();
    function tri(i:number,j:number,k:number){
      a.fromArray(pos,3*i);b.fromArray(pos,3*j).sub(a);c.fromArray(pos,3*k).sub(a);
      const d=b.cross(c);if(d.lengthSq()<1e-20)return;
      if(d.dot(n.fromArray(norm,3*i))<0)indices.push(i,k,j);else indices.push(i,j,k);
    }
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      vertex(fn(j/cols,i/rows),kind);
      if(i&&j){
        const d=base+i*(cols+1)+j,l=d-1,t=d-cols-1;
        tri(t-1,t,l);tri(l,t,d);
      }
    }
  }
  function oval(o:Vec,r:Vec,c:Vec,kind:number,segments=14,exponent=1){
    patch(count(segments),count(segments*.55),kind,(u,v)=>{
      const a=u*PI*2,b=PI*(v-.5);
      const q=new V(sin(a)*cos(b),sin(b),cos(a)*cos(b));
      const n=q.clone().divide(r).normalize();
      const p=new V(...q.toArray().map(x=>signPow(x,exponent))).multiply(r).add(o);
      return {p,n,c:c.clone().multiplyScalar(.89+.21*n.y)};
    });
  }
  for(const s of [-1,1]){
    const outward=new V(s*.52,.22,-.83).normalize();
    const right=new V(s*.85,.07,.52).normalize(),up=new V().crossVectors(outward,right).multiplyScalar(-s).normalize();
    const origin=new V(s*71,part==='lid'?0:190,-93);
    const eyePoint=(x:number,y:number,d:number)=>origin.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(outward,d);
    const eyeNormal=(x:number,y:number)=>outward.clone().addScaledVector(right,x/67).addScaledVector(up,y/52).normalize();
    const dome=(x:number,y:number)=>organic?2.6-.0029*x*x-.0041*y*y:clean?7.25-.0034*x*x-.003*y*y:10-.0045*x*x-.007*y*y;
    function disc(x:number,y:number,w:number,h:number,d:number,tone:(r:number,v:number)=>Vec,rings:number){
      patch(count(24),rings,EYE,(u,r)=>{
        const dx=cos(2*PI*u)*w*r,dy=sin(2*PI*u)*h*r;
        return {p:eyePoint(x+dx,y+dy,dome(x+dx,y+dy)+(organic?.59:1)*d),n:eyeNormal(x+dx,y+dy),c:tone(r,dy/h),chart:w>12?[3,.5+.5*dx/w,.5-.5*dy/h]:undefined};
      });
    }
    if(part==='eye'){
      disc(-7,.1,organic?18:sculpt?17:15.6,sculpt?15.9:14.5,1.1,(r,y)=>dye(0xff9e16).lerp(dye(0x752709),smooth(y,-.35,.9)).lerp(ink,smooth(r,.81,1)),6);
      disc(-7,1,organic?11:clean?10:8.8,clean?11.5:10.4,2,()=>dye(0x210f13),3);
      disc(-7-s*4,7,3.25,2.6,2.6,()=>dye(0xfff8e3).multiplyScalar(2.3),2);
      disc(-7+s*6,-6,1.45,1.3,2.5,()=>dye(0xffcd74),1);
      if(!sculpt)patch(count(15),3,EYE,(u,v)=>{
        const x=-23+49*u,y=22+8*sin(u*PI)-2*u+v*(2+(craft?7:5)*sin(u*PI));
        return {p:eyePoint(x,y,1.8+(craft?4:2)*sin(PI*v)-.011*x*x),n:eyeNormal(x,y),c:dark};
      });
    }
    if(part==='lid'||part==='head'){
      const closed=part==='lid';
      const rim=(a:number)=>[32*cos(a),signPow(sin(a),organic?1.19:clean?.98:1.18)*(sin(a)>0?15:14)*(sculpt?1.12:1)+(organic?3.6:clean?2:sculpt?4:2.5)*cos(a)];
      patch(count(32),4,closed?FUR:EYE,(u,r)=>{
        const [a,b]=rim(PI*2*u),x=a*r*(closed?1.09:1),y=b*r*(closed?1.19:1)-(closed?2.4:0);
        return {p:eyePoint(x,y,dome(x,y)+(closed?5.9-r*r*1.3:0)),n:eyeNormal(x,y),chart:edition?[6,.5+x/70,.11-y/260]:undefined,c:closed?orange.clone().multiplyScalar(.97-.45*smooth(-y,11,17)):dye(0xffdfac).multiplyScalar(.58-.36*y/19)};
      });
      if(!closed){
        patch(count(32),4,FUR,(u,v)=>{
          const [x,y]=rim(PI*2*u);
          const k=1+(clean?.52:sculpt?.72:.48)*v;
          const d=organic?dome(x*k,y*k)+.6+1.5*sin(v*PI)-12*v**3:dome(x,y)+(clean?.15:1)+(clean?0:sculpt?1:2)*sin(v*PI)-v*v*(sculpt?30:15);
          return {p:eyePoint(x*k,y*k,d),n:eyeNormal(x*k,y*k),chart:edition?[6,.5+x/69,.04+.14*v]:undefined,c:dye(clean?0xd86927:0x9b421e).lerp(orange,v)};
        });
        for(const top of [1,-1])patch(count(22),3,EYE,(u,v)=>{
          const [x,y]=rim(PI*u*top);
          const w=(top===1?(clean?6.25:craft?7:5.5):clean?1.55:1.15)*(.35+.8*sin(u*PI));
          if(organic){
            const xx=x+3*(1-u)**9,yy=y+top*(v-.43)*w;
            return {p:eyePoint(xx,yy,dome(xx,yy)+1.47+1.22*sin(PI*v)-.72*v*v),
              n:eyeNormal(xx,yy),chart:[6,u,.035+.15*v],c:top>0?ink:dark};
          }
          return {p:eyePoint(x+(1-u)**9*6,y+top*(v-.34)*w,dome(x,y)+(clean?1.29:2.6)+sin(v*PI)*.8),n:eyeNormal(x,y),chart:edition?[6,u,.035+.15*v]:undefined,c:top>0?ink:dark};
        });
      }
    }
    if(part!=='head')continue;
    const sections=[
      [129,184,3,152,118,102],[115,234,72,156,113,89],[67,269,117,157,109,67],
      [9,288,131,157,104,60],[-48,258,122,148,104,62],[-89,224,100,140,116,69],
      [-120,184,78,133,119,73],[-159,159,61,132,105,78],[-192,150,42,132,105,86],
      [-210,141,18,130,111,99],[-216,133,.5,127,115,110]
    ];
    const curves=sections[0].map((_,i)=>sections.map(r=>r[i]));
    function surface(t:number,h:number){
      const [z,top,w,mask,lip,base]=curves.map(row=>spline(row,t));
      const f=smooth(t,5,9);
      const x=w*spline([0,.51,.84,1,.99,.89,.56,0],h);
      const y=spline([top,top-(top-mask)*.12,top-(top-mask)*.43,mask,mask*.46+lip*.54,lip,base+(lip-base)*.24,base],h);
      if(cut){
        // Pull the mask, cheek and jaw along one continuous profile. Each
        // swept ridge fades into the muzzle well behind the mouth corner.
        const sweep=bell(t-2.89,1.61)*smooth(t,0,1.35)*(1-smooth(t,4.1,5.75))
          *smooth(h,1.65,2.61)*(1-smooth(h,5.1,6.72));
        const band=h-.23*sin(t*1.24);
        const peaks= .72*bell(band-2.91,.41)+bell(band-3.81,.49)+.91*bell(band-4.97,.45);
        // Three swept cheek masses, each with a different height and exit
        // angle. Their roots and tips are samples of the same skull grid.
        const ridge=organic?
          .95*bell(t-2.68,1.13)*bell(h-2.76-.27*(t-2.6),.45)+
          1.12*bell(t-2.55,1.29)*bell(h-3.82+.19*(t-2.6),.45)+
          .79*bell(t-2.73,1.24)*bell(h-4.96+.39*(t-2.6),.48):0;
        const tufts=organic?ridge:clean?
          bell(t-2.8,1.32)*(1.21*bell(h-3.08+.32*(t-3),.68)+.59*bell(h-4.65+.24*(t-3),.66))
          :edition===3?cheekProfile(t,h):peaks**1.73*bell(t-2.87,1.12);
        const fan=sweep*((organic?20:23)*bell(h-3.7,1.61)+(organic?41*smooth(t,.45,2.54):clean?32:41)*tufts);
        const smile=clean?(8*bell(t-5.48,.85)-.7*bell(t-8.25,1.07)-5.3*bell(t-10,.93))*bell(h-5,.53):sculpt?6*bell(t-5.45,.81)*bell(h-5,.47):0;
        const cheek=sculpt?7*bell(h-3.75,.84)*bell(t-5.1,1.55):0;
        const surround=clean?-1.5*bell(z+93,41)*bell(y-186,34)+8*bell(z-42,59)*bell(y-214,43):0;
        const root=organic?bell(t-2.32,.97)*bell(h-1.62,.68):0;
        const nape=organic?bell(t-.96,1.02)*(bell(h-2.35,.79)+.84*bell(h-3.98,.8)+.58*bell(h-5.32,.63)):0;
        const offset=surround+cheek+fan+root*11+nape*5+(organic?5*f*bell(h-4,1.72):0)-7*bell(z+87,38)*bell(y-191,33)+6*f*bell(h-4,.86);
        const point=new V(s*(x*smooth(t,0,.26)+offset*smooth(x,0,12)),
          y+smile+(clean?19*bell(t-2.6,1.25)*bell(h-3,.93):0)+fan*(.05*cos(t*1.47)-.064*(h-3.8)+.105*tufts),z+fan*.32+7*bell(t,1.25)*sin(h*PI/7));
        if(organic){
          // The nape displacement used to reopen the two mirrored halves.
          // Lock the sagittal boundaries after all radial offsets.
          if(t===0||t===10||h===0||h===7)point.x=0;
          point.z+=12*smooth(t,5.55,9.6)+7*nape+ridge*18*smooth(t,.53,2.47);
          point.y+=8*root+3*bell(t-6.56,1.07)*bell(h,.94)-4*bell(t-7.3,1.34)*bell(h-6.18,1.1);
          const delta=point.clone().sub(origin);
          const ex=delta.dot(right),ey=delta.dot(up),d=delta.dot(outward);
          const radius=Math.hypot(ex/32,ey/16);
          if(d>-36&&radius<2){
            const seat=dome(ex,ey)-4+5.1*bell(radius-1.39,.27);
            point.addScaledVector(outward,(seat-d)*(1-smooth(radius,1.03,1.92))*smooth(d,-36,-18));
          }
        }
        return point;
      }
      return new V(s*(x-7*bell(z+87,38)*bell(y-191,33)+6*f*bell(h-4,.86)),y,z);
    }
    // Anchor the eyebrow directly on the cranium so it stays seated in profile.
    if(sculpt)patch(count(15),3,EYE,(u,v)=>{
      const h=.89+.96*u;
      const t=clean?4.89-.81*u-.25*sin(PI*u)-v*(.082+.16*sin(PI*u))
        :5.08-.96*u-.33*sin(PI*u)-v*(.055+.31*sin(PI*u));
      function seated(t:number){
        // Interpolate on the emitted triangles, including the diagonal.
        // The idealized spline can sit above coarse forehead polygons.
        const cols=count(30),rows=count(6*2.15);
        const x=t*cols/10,y=h*rows/3,i=Math.floor(x),j=Math.floor(y);
        const sample=(a:number,b:number)=>surface(a*10/cols,b*3/rows);
        const u=x-i,v=y-j;
        const p=u+v<=1?sample(i,j).multiplyScalar(1-u-v):sample(i+1,j+1).multiplyScalar(u+v-1);
        p.addScaledVector(sample(i+1,j),min(u,1-v)).addScaledVector(sample(i,j+1),min(v,1-u));
        return p;
      }
      const p=organic?seated(t):surface(t,h);
      if(organic)brows.push({i:pos.length,up:seated(t-.105).sub(p).multiplyScalar(.001),down:seated(t+.075).sub(p).multiplyScalar(.001)});
      const n=surface(t+.01,h).sub(surface(t,h)).cross(surface(t,h+.01).sub(surface(t,h))).multiplyScalar(-s).normalize();
      return {p:p.addScaledVector(n,organic?.49+.38*sin(PI*v):clean?1.38+.48*sin(PI*v):1.2+1.6*sin(PI*v)),n,c:clean?dye(0x6f3424):dark};
    });
    for(const [start,end,segments] of [[0,3,6],[3,5,4],[5,7,4]]){
      patch(count(cut?30:22),count(cut?segments*2.15:segments),FUR,(u,v)=>{
        const t=u*10,h=start+v*(end-start),p=surface(t,h);
        const along=surface(min(10,t+.01),h).sub(surface(max(0,t-.01),h));
        const across=surface(t,min(7,h+.01)).sub(surface(t,max(0,h-.01)));
        const n=along.cross(across).multiplyScalar(-s).normalize();
        if(cut){
          const dome=new V(p.x,(p.y-163)*1.3,p.z*.81).normalize();
          n.lerp(dome,.58*bell(h-3.5,2.2)*bell(t-2.7,1.9)).normalize();
          n.x*=smooth(abs(p.x),0,16);
          if(t<.22)n.set(0,(p.y-150)/92,1);
          n.normalize();
        }
        const f=smooth(t,5.35,8.8),j=start===5?f*(.72+.28*v):0;
        if(start===5)p.y-=(clean?.65:1.7)*f*(1-v);
        const c=(start===0?orange:start===3?cream:chin).clone();
        if(cut){
          const orbit=bell(p.z+93,36)*bell(p.y-198,26);
          const fringe=bell(h-3,.34)*(.54+.38*sin(t*4));
          if(start===0)c.lerp(cream,fringe*.56);
          if(start===3)c.lerp(orange,fringe*.34);
          c.multiplyScalar(1-.3*orbit+.077*sin(h*8+t*2)*bell(h-3,2)-.13*bell(h-5,1.1));
        }
        if(cut&&start===0)c.multiplyScalar(1-.11*bell(h-1.7,.72)*bell(t-4.8,1.3));
        if(craft&&start===0)c.multiply(new V(.94,.63,.43));
        if(paint)c.multiplyScalar(.88+.22*n.y+.15*bell(p.y-240,45)-.36*bell(p.z+92,45)*bell(p.y-190,28)+.032*cos(h*10+t));
        if(clean){
          if(start===0)c.copy(orange).multiply(new V(.96,.71,.55))
            .multiplyScalar(.91+.2*n.y-.19*bell(p.y-192,27)*bell(p.z+94,39)+.13*bell(p.y-227,17));
          else if(t<2)c.copy(cream).lerp(orange,1-smooth(t,.5,2)).multiplyScalar(.85);
          else c.copy(cream).multiplyScalar(.99+.14*n.y-.07*bell(h-5,1.2));
          if(h===3&&t<2)c.copy(orange).multiplyScalar(.89);
        }
        return {p,n,c,j,chart:[0,u,h/7]};
      });
    }
    patch(count(16),2,HORN,(u,v)=>{
      const t=clean?5.36+4.64*u:5.2+4.8*u,p=surface(t,5),f=smooth(t,5.2,8.8);
      p.x+=s*((clean?1.38:sculpt?1.45:.65)+.45*f)*(clean?1-smooth(t,9.5,10):1);p.y+=.58-v*((sculpt?1.42:.74)+1.86*f);
      if(clean){
        p.z-=2*smooth(t,8.85,9.9);
        if(u===1)p.x=0;
      }
      return {p,n:new V(s,-.2,-u).normalize(),c:dye(0x693129),j:v*f*.72};
    });
    if(paint&&level>=3)for(let i=0;i<3;i++){
      const p=surface(7.37+.28*i,3.86-.12*(i%2));
      p.x+=s*.65;
      oval(p,new V(1.05,1.25,1.45),dye(0xbd8757),FUR,5);
    }
    oval(new V(s*11,132,organic?-215:-227),new V(5,2.7,2),ink,HORN,8);
  }
  if(part==='head'){
    oval(new V(0,130,organic?-200:-212),new V(24,16,17),dye(0x341e20),HORN,18,.87);
    oval(new V(-6,141,organic?-210:-222),new V(6,1.6,2.8),dye(0x9c7060),HORN,8);
    oval(new V(0,52,19),new V(clean?75:80,100,clean?78:83),chin,FUR,16);
    if(cut){
      // One mantle of fur tucked into both the cranium and the collar.
      // Ridges share their roots and fade before the neck bends.
      patch(count(34),count(13),FUR,(u,v)=>{
        const a=u*2*PI,k=cos(a),l=sin(a),back=.5+.5*k;
        const flow=cos((organic?6:9)*a+v*2)*.5+.5;
        const spread=sin(PI*v)**2;
        const width=66+spread*(organic?38+flow**2*14:clean?40+flow*3:sculpt?41+flow*13:29+flow*8);
        const depth=62+spread*(clean?27+back*15:24+back*20+9*flow);
        const p=new V(l*width,(clean?15:31)+v*(clean?99+83*back:82+103*back)+spread*(flow-1)*14,13+k*(depth+(organic?spread*flow*10:0)));
        const n=new V(l,v-.49,k).normalize();
        const c=chin.clone().lerp(orange,smooth(back,.64,.89)*smooth(v,.21,.55))
          .multiplyScalar(.58+.32*v+.14*flow*spread);
        return {p,n,c,chart:[6,u,edition?1-.76*v:1-v]};
      });
    }else ruff(level,[orange,cream,chin],(p,n,c)=>{indices.push(pos.length/3);vertex({p:p.clone().multiplyScalar(1000),n,c},FUR)},true,craft);
  }
  if(part==='ear'){
    if(edition===3){
      // Authored insert in the ear socket, mirrored without changing the rig.
      const base=pos.length/3;
      for(const [x,y,z] of plume.positions){
        const c=dye(0x943d28).lerp(cream,smooth(y,0,82));
        vertex({p:new V(side*x,y,z),n:new V(side*x/38,y/145,-1).normalize(),
          c,chart:[2,.5+x/112,1-(y+18)/184]},FUR);
      }
      for(const [a,b,c] of plume.faces)indices.push(base+a,base+(side>0?b:c),base+(side>0?c:b));
    }else for(let k=0;k<(craft?5:3);k++)patch(count(5),count(6),FUR,(u,v)=>{
      const t=k>2?k===3?-.5:.5:k-1;
      const x=side*(t*12+(u-.5)*23*(1-v*v)+v*(t*10+8)+8*sin(PI*v));
      const y=4+((craft?99-k*7+t*7:88)-t*t*18)*v;
      return {p:new V(x,y,-16-(craft?11:10)*sin(PI*v)+7*(2*u-1)**2+2*v),n:new V(u-.5,.3,-1).normalize(),c:craft?dye(0x85382a).lerp(cream,.19+.76*v+.05*k):chin.clone().lerp(cream,v)};
    });
    const edge=(v:number)=>sqrt(1-v)*(.63+.64*sin(v*PI));
    for(const front of [true,false])patch(count(12),count(12),FUR,(u,v)=>{
      const t=2*u-1,x=side*(56*t*edge(v)+11*v*v),y=184*v-18;
      const z=-14+11*v*v+(front?(-17+23*(1-t*t)*sin(PI*v)):15+13*(1-t*t))*sqrt(1-v)*sqrt(1-t*t);
      const n=new V(x/62-(front?side*t*1.35*bell(t,.58):0),v*.3,front?-1:1).normalize();
      const inner=smooth(v,.12,.26)*(1-smooth(v,.75,.94))*(1-smooth(abs(t),.56,.74));
      const c=dye(0x251519).lerp(orange,1-smooth(v,.06,.35));
      if(front)c.lerp(dye(0x873732),inner).lerp(cream,inner*bell(t+.13,.32)*bell(v-.38,.23)*.42);
      return {p:new V(x,y,z),n,c,chart:[2,u,1-v]};
    });
  }
  if(atlas)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['color',color,3],['pilotPaint',tag,4],['finish',coat,2]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  if(part==='head')g.setAttribute('jawDelta',new T.Float32BufferAttribute(jaw,3));
  if(brows.length)g.userData.brows=brows;
  g.computeBoundingSphere();return g;
}

