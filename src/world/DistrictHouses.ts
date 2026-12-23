import { Color } from 'three/webgpu';
import { quad, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { SceneryBatch } from '../render/SceneryBatch';
import { UNIT, type GeoAcc } from './Geo';

// Each trade has a different section. A long warehouse loft takes a hoist,
// the corner house has a projecting oriel and the inn gets twin attic rooms.
const plans = [
  {height:2.73, floors:2, bays:2, roof:'gable', pitch:1.05, jetty:2.86, slope:1.14, glass:.513},
  {height:3.17, floors:1, bays:3, roof:'wing', pitch:.87, jetty:3.48, slope:1.45, glass:.421},
  {height:2.82, floors:2, bays:2, roof:'wing', pitch:.92, jetty:3.03, slope:.78, glass:.526},
  {height:3.20, floors:1, bays:3, roof:'twin', pitch:1.05, jetty:3.57, slope:1.13, glass:.536},
  {height:2.72, floors:1, bays:2, roof:'ridge', pitch:.71, jetty:2.58, slope:.74, glass:.419},
  {height:2.96, floors:1, bays:3, roof:'loft', pitch:.88, jetty:2.93, slope:.87, glass:.492},
  {height:2.75, floors:1, bays:2, roof:'gable', pitch:.73, jetty:3.04, slope:1.053, glass:.452},
  {height:3.12, floors:1, bays:3, roof:'ridge', pitch:1.24, jetty:3.28, slope:1.391, glass:.51},
  {height:3.22, floors:2, bays:3, roof:'gable', pitch:.86, jetty:3.40, slope:.94, glass:.54},
  {height:2.86, floors:1, bays:2, roof:'wing', pitch:1.11, jetty:3.07, slope:.93, glass:.437},
  {height:3.04, floors:1, bays:2, roof:'twin', pitch:.94, jetty:3.40, slope:.975, glass:.565},
  {height:3.31, floors:1, bays:2, roof:'gable', pitch:.92, jetty:3.16, slope:.84, glass:.433},
] as const;

const sides=[-1,1], wood=0x663d2c, dark=0x3f2823, trim=0xb97942;
const warm=new Color(1.57,.78,.23);
type Point=(u:number,h:number,v:number)=>V3;

/** A roof frame can run parallel or normal to the street. The sloping
 * courses and their shadow lips are optional. The closed attic and verge
 * boards remain solid even at the coarsest draw distance. */
function pitched(a:GeoAcc,p:Point,yaw:number,w:number,h:number,d:number,roof:number,wall:number) {
  const rise=w/2+.19, run=h/rise;
  const face=d/2+.27;
  for(const s of sides) {
    const q=(u:number,y:number,v:number)=>p(s*u,y,s*v);
    tri(a,q(-rise,0,face-.15),q(rise,0,face-.15),q(0,h,face-.15),wall);
    quad(a,q(0,h,face),q(rise,0,face),q(rise,0,-face),q(0,h,-face),shade(roof,.65));
    quad(a,q(0,h,-face),q(rise,0,-face),q(rise,0,face),q(0,h,face),dark);
    a.box(...q(rise,.015,0),.16,.23,face*2+.1,dark,0,yaw);
    for(const r of sides) {
      a.box(...q(r*rise*.5,h*.5,face),Math.hypot(rise,h)+.19,.185,.17,wood,0,yaw,-s*r*Math.atan(run));
    }
    const start=a.vertexCount;
    const rows=Math.max(2,Math.ceil(h/.68)), cols=Math.ceil(d/1.36);
    for(let j=0;j<rows;j++) {
      const u=rise*j/rows, v=rise*(j+1)/rows;
      for(let k=0;k<cols;k++) {
        const z=face*(1-2*k/cols)-.009, end=face*(1-2*(k+1)/cols)+.009;
        const color=shade(roof,[.94,1.03,1,.99,1.06][(j*3+k)%5]);
        quad(a,q(u,h-u*run+.02,z),q(v,h-v*run+.084,z),q(v,h-v*run+.084,end),q(u,h-u*run+.02,end),color);
      }
      quad(a,q(v,h-v*run+.084,face),q(v,h-v*run,face),q(v,h-v*run,-face),q(v,h-v*run+.084,-face),shade(roof,.73));
    }
    if(a instanceof SceneryBatch)a.markCladding(start);
  }
  a.box(...p(0,h+.064,0),.21,.19,face*2+.34,shade(roof,1.15),0,yaw);
}

/** A framed reveal with a recessed, divided light. The return faces can
 * use the same construction by supplying a different wall frame. */
type Light='sky'|boolean;
function sash(a:GeoAcc,p:Point,w:number,h:number,lit:Light,shutter:number,style:'plain'|'cross'|'diamond'|'guild'|'leaded'='cross') {
  const r=w/2,t=h/2;
  const panel=(x:number,y:number,z:number,b:number,v:number,color:number)=>{
    quad(a,p(x-b,y-v,z),p(x+b,y-v,z),p(x+b,y+v,z),p(x-b,y+v,z),color);
  };
  panel(0,0,.022,r+.135,t+.137,dark);
  const first=a.vertexCount;
  panel(0,0,.044,r,t,lit==='sky'?0xaccbdf:lit?0xffcc77:0x476573);
  const bottom=p(0,-t,0)[1];
  for(let i=first*3;i<a.col.length;i+=3) {
    if(lit===true)warm.toArray(a.col,i);
    // Lantern light falls away toward the top rail. Dark windows catch
    // cooler light from the sky in the top half instead.
    const upper=a.pos[i+1]>bottom+.1;
    const brightness=lit==='sky'?(upper?1:.248):upper===lit?.57:1;
    for(let j=0;j<3;j++)a.col[i+j]*=brightness;
  }
  const edge=[[-r,-t],[r,-t],[r,t],[-r,t]];
  const bevel=(i:number,z:number,offset:number)=>{
    const [u,v]=edge[i%4];
    return p(u+Math.sign(u)*offset,v+Math.sign(v)*offset,z);
  };
  const start=a.vertexCount;
  if(style!=='plain')for(let i=0;i<4;i++) {
    quad(a,bevel(i,.044,0),bevel(i,.139,.041),bevel(i+1,.139,.041),bevel(i+1,.044,0),i===0?trim:wood);
    quad(a,bevel(i,.139,.041),bevel(i,.139,.13),bevel(i+1,.139,.13),bevel(i+1,.139,.041),dark);
    quad(a,bevel(i,.139,.13),bevel(i,.006,.13),bevel(i+1,.006,.13),bevel(i+1,.139,.13),wood);
  }
  if(style==='leaded') {
    // Diagonal lead cames. Clip the crossing strips against the frame
    // instead of overhanging the plaster at the outside corners.
    const cuts=3, half=.019;
    for(const s of sides)for(let j=1-cuts;j<cuts;j++){
      const y=j*2/cuts, l=Math.max(-1,-1-y), u=Math.min(1,1-y);
      const at=(x:number,d:number)=>p(x*r,s*(x+y)*t+d,.097);
      quad(a,at(l,-half),at(u,-half),at(u,half),at(l,half),0x573327);
    }
    panel(0,0,.106,.041,t,dark);
    panel(0,t*.51,.111,r,.046,wood);
  } else if(style==='diamond') {
    // A diamond in each half light, with lead cames terminating at the
    // edges of the frame. The emissive pane behind stays at far distance.
    panel(0,0,.092,.038,t,dark);
    for(const k of sides)for(const s of sides) {
      const x=k*r*.5;
      const line=(u:number,v:number)=>p(x+s*u*r*.5,s*v*t,.099);
      quad(a,line(-1,.039),line(-1,-.039),line(0,.922),line(0,1),wood);
      quad(a,line(0,1),line(0,.922),line(1,-.039),line(1,.039),wood);
    }
  } else {
    if(style==='guild')for(const s of sides)panel(s*r*.343,0,.089,.037,t,dark);
    else panel(0,0,.089,.039,t,wood);
    panel(0,t*.21,.096,r,.038,wood);
  }
  if(shutter)for(const s of sides) {
    const x=s*(r+.303);
    panel(x,0,.071,.161,t,shutter);
    for(const k of sides)panel(x,k*t*.69,.086,.159,.052,dark);
  }
  if(a instanceof SceneryBatch)a.markCladding(start);
}

// Oriel windows cant out from the wall on a continuous timber skirt.
// The three facets have real glass on the returns, visible down the street.
// Both profiles stay in the base mesh so a missing trim cannot open a hole.
function oriel(a:GeoAcc,p:Point,span:number,h:number,roof:number,paint:number,lit:boolean) {
  const shoulder=span*.41, throat=shoulder*.566;
  const apron=.66, rail=h-.49;
  const side=shoulder-throat, reach=.82;
  const profile=[[-shoulder,-.02],[-throat,reach],[throat,reach],[shoulder,-.02]];
  const point=(i:number,y:number,r=1)=>p(r*profile[i][0],y,r*profile[i][1]);
  const shell=(lower:number,upper:number,k:number,l:number,ink:number)=>{
    for(let i=0;i<3;i++)quad(a,point(i,lower,k),point(i+1,lower,k),point(i+1,upper,l),point(i,upper,l),ink);
  };
  quad(a,point(0,.177,.72),point(3,.177,.72),point(2,.177,.72),point(1,.177,.72),dark);
  shell(.177,.443,.72,1,wood);
  shell(.443,.59,1,1,paint);
  shell(.59,apron,1,1.07,trim);
  shell(apron,apron+.067,1.07,1.07,dark);
  shell(apron+.067,apron+.091,1.07,1,wood);
  shell(apron+.091,rail,1,1,dark);
  shell(rail,rail+.107,1,1.12,dark);
  shell(rail+.107,rail+.163,1.12,1.12,trim);
  shell(rail+.163,rail+.217,1.12,1.14,dark);
  shell(rail+.217,h+.126,1.14,.18,roof);
  quad(a,point(0,h+.126,.18),point(1,h+.126,.18),point(2,h+.126,.18),point(3,h+.126,.18),roof);
  for(let i=0;i<3;i++){
    const sidePane=i!==1;
    const width=sidePane?Math.hypot(side,reach+.02):2*throat;
    const [x,z]=profile[i], [X,Z]=profile[i+1];
    const frame:Point=(u,y,v)=>p((x+X)/2+((X-x)*u-(Z-z)*v)/width,
      (rail+apron+.091)/2+y,(z+Z)/2+((Z-z)*u+(X-x)*v)/width);
    sash(a,frame,width-.281,rail-apron-.283,lit||sidePane?true:'sky',0,sidePane?'plain':'leaded');
  }
}

// A post or strut let into an existing wall only needs three exposed planes.
// Highlights run down the edge facing the open street.
export function strut(a:GeoAcc,p:Point,x:number,y:number,X:number,Y:number,w:number,d:number,ink:number) {
  const len=Math.hypot(X-x,Y-y), r=w/(2*len);
  const u=(y-Y)*r,v=(X-x)*r;
  const q=(i:number,k:number,z:number)=>p((i?X:x)+k*u,(i?Y:y)+k*v,z);
  quad(a,q(0,-1,d),q(1,-1,d),q(1,1,d),q(0,1,d),ink);
  quad(a,q(0,1,d),q(1,1,d),q(1,1,0),q(0,1,0),shade(ink,.55));
  quad(a,q(0,-1,0),q(1,-1,0),q(1,-1,d),q(0,-1,d),shade(ink,.74));
}

// Plaster receives a broad soft band beneath the roof. This goes behind the
// timber and casements and remains when running without dynamic shadows.
function plasterShade(a:GeoAcc,p:Point,width:number,h:number,wall:number) {
  const begin=a.vertexCount;
  quad(a,p(-width/2,h-.81,.006),p(width/2,h-.81,.006),p(width/2,h,.006),p(-width/2,h,.006),wall);
  const floor=p(0,h-.81,0)[1];
  for(let i=begin*3;i<a.pos.length;i+=3) {
    const k=a.pos[i+1]>floor+.1?.255:.836;
    for(let j=0;j<3;j++)a.col[i+j]*=k;
  }
}

// Folded leaves drape down the outer post of the house beneath a sill.
// Side sprigs terminate at different heights, with a small floral spray.
function cascade(a:GeoAcc,p:Point,paint:number) {
  const start=a.vertexCount;
  for(const s of [-2,-1,0,1,2]) {
    const count=s===0?11:s===1?5:s===-1?7:3;
    for(let i=0;i<count;i++) {
      const u=s*(.184+.015*i)+Math.sin(i*1.46+s)*.056;
      const y=.147-i*.119+s*.029, side=(i+s)%2===0?1:-1;
      const w=.304-i*.015, z=.09+Math.sin(i*1.89)*.031+(s===0?.12:0);
      const stem=p(u,y,z),tip=p(u+side*w,y-w*1.22,z+.108);
      const left=p(u+side*w*.32-w*.61,y-w*.37+side*w*.29,z+.13);
      const right=p(u+side*w*.32+w*.61,y-w*.37-side*w*.29,z+.143);
      const green=[0x87a732,0x487635,0x6d9b3b,0x93b541][(i+s+4)%4];
      tri(a,stem,left,tip,green);
      tri(a,stem,tip,right,green,.67);
      if(i%3===0) {
        const x=u+.06, t=y-.078;
        quad(a,p(x-.107,t,z+.153),p(x,t-.12,z+.178),p(x+.107,t,z+.158),p(x,t+.12,z+.161),paint);
        tri(a,p(x-.056,t,z+.187),p(x+.033,t-.048,z+.19),p(x+.047,t+.048,z+.193),0xffdaa4);
      }
    }
  }
  if(a instanceof SceneryBatch)a.markCladding(start);
}

/** Centre of shop front at pavement height. +Z faces the road.
 * The shop beneath is a separate module so alleys can pass under a room.
 * Returns the height of the load-bearing wall above the pavement. */
export function districtHouse(a:GeoAcc,x:number,y:number,z:number,yaw:number,width:number,depth:number,variant:number,region:string) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const p:Point=(u,h,v)=>[x+c*u+s*v,y+h,z-s*u+c*v];
  const box=(u:number,h:number,v:number,w:number,t:number,d:number,color:number,rx=0,rz=0)=>
    a.box(...p(u,h,v),w,t,d,color,rx,yaw,rz);
  const valley=region==='valley', market=region==='kingsfall', canal=region==='ashwick';
  const carved=region!=='dust';
  const plan=plans[variant], base=3.18, half=width/2;
  const storey=valley?plan.jetty:plan.height;
  const top=base+storey*plan.floors;
  const snow=region==='frost'||region==='frostbite'||region==='alpine';
  const dry=region==='dust', dock=region==='coast'||region==='ashwick';
  const wall=(region==='alpine'?[0xdca16d,0xad6c43,0xc9905a,0xe9c791]:
    region==='frostbite'?[0xdab389,0xb48068,0xc7af95,0xe5d6bd]:
    snow?[0xc19268,0xe1d4bf,0xb07e56,0x9c6a49]:dry?[0xc89964,0xe7be8c,0xdcab72,0xf2d39a]:
    canal?[0xf5dfb6,0xf6d3ab,0xeac4a3,0xd9a06f]:dock?[0xe7d5b5,0xc6d7cb,0xf5d4ab,0xe0b78d]:
    market?[0xeecca2,0xd9a473,0xf3dcb4,0xe4bc9d]:
    carved?[0xceaf8f,0xe5c69d,0xebcea5,0xddaf84]:
    [0xebc99a,0xeaceaf,0xd7b48e,0xf3d7b2])[variant%4];
  const roof=snow?[0xe0ecf9,0xbacedf,0xd3e5f0][variant%3]:canal?[0x2c4967,0x384363,0x983f35][variant%3]:
    dock?[0x2a455c,0x35736b,0x774438][variant%3]:market?[0x763439,0x3c4d68,0x8c3d33][variant%3]:
    carved?[0x394d65,0xa55442,0x456773,0x4c6079,0x623c3c,0x385c73,0x984437,0x634762,0x764138,0x405779,0x4e6478,0x744647][variant]:
    [0x38465e,0x63373b,0x415263,0x50444c,0x774139][variant%5];
  const paint=region==='alpine'?0x9a3228:snow?0x304c7c:dry?0x196e67:canal?0x295183:
    dock?0x236077:market?0x992436:[0x32665a,0x874332,0x525e7b][variant%3];
  const bays=width<5.6?2:plan.bays, span=width/bays;
  let face=0;
  for(let level=0;level<plan.floors;level++) {
    const bottom=base+level*storey, h=storey, mid=bottom+h/2;
    const step=carved?(level===0?.34+.068*(variant%4):.284):level===0?(plan.floors===2?.21:.33):.19;
    face+=step;
    const back=-depth, length=depth+face, center=(face-depth)/2;
    // Reverse the normal bottom-to-top shade ramp on plaster. Roofs and
    // the next floor cast a graduated shadow even with shadow maps off.
    box(0,mid,center,width,h,length,wall,Math.PI);
    box(0,bottom+.064,center,width+.16,.24,length+.24,dark);
    box(0,bottom+h-.143,center,width+.13,.247,length+.18,wood);
    box(0,bottom+.281,face,width,.084,.152,trim);
    const frame:Point=(u,v,d)=>p(u,bottom+v,face+d);
    const oak=[0x754029,0x593226,0x84442b,0x663520][variant%4];
    if(carved) {
      plasterShade(a,frame,width,h,wall);
      // Two overlapping boards under the eave and the jettied floor.
      strut(a,frame,-half-.1,h-.154,half+.1,h-.154,.128,.302,dark);
      strut(a,frame,-half-.093,h-.104,half+.093,h-.104,.058,.311,trim);
      strut(a,frame,-half,.157,half,.157,.135,.205,oak);
    }
    for(const sign of sides) {
      box(sign*(half-.052),mid,back,.19,h,.189,dark);
      box(sign*half,bottom+.68,center,.099,.142,length,wood);
      // The alley side carries a casement and two corner braces.
      const sideFrame:Point=(u,v,t)=>p(sign*(half+t),mid+v,center-sign*u);
      sash(a,sideFrame,.89,1.29,level===0&&sign===1?true:valley?false:'sky',0,
        valley?'plain':dry?'leaded':snow?'diamond':'guild');
      if(!valley) {
        const begin=a.vertexCount;
        strut(a,sideFrame,-.782,-.749,.782,-.749,.15,.282,dry?0xc16a3a:wood);
        strut(a,sideFrame,-.767,.734,.767,.734,.132,.289,dry?0x216364:paint);
        if(snow)strut(a,sideFrame,-.772,-.682,.772,-.682,.085,.296,0xf1faff);
        if(a instanceof SceneryBatch)a.markCladding(begin);
        if((canal||market)&&!level) cascade(a,(u,y,v)=>sideFrame(u-.4,y-.704,v+.232),canal?0x9c87f3:0xf77396);
      }
      for(const k of sides) {
        box(sign*half,bottom+h-.78,center+k*(length/2-.52),.14,1.55,.146,wood,-k*.61);
      }
    }
    for(let i=0;i<=bays;i++) {
      const u=(i-bays/2)*(width-.15)/bays;
      box(u,mid,face,carved?.235:.195,h,carved?.32:.24,dark);
      if(carved){
        // Section through the post, with a protruding corbel and collar.
        box(u,bottom-.162,face-.142,.192,.195,step+.46,oak,-.63);
        strut(a,frame,u-.174,h-.357,u+.174,h-.357,.166,.216,oak);
        if(i===0||i===bays)strut(a,frame,u-.145,.423,u+.145,.423,.123,.196,trim);
      } else box(u,bottom-.19,face-.159,.197,.177,.676,wood,-.739);
      if(i===bays)continue;
      const m=(i-(bays-1)/2)*span;
      sash(a,(u,v,t)=>p(m-u,mid+v,back-t),.85,h*.408,i===0,0,'plain');
      const canted=carved && level===0 && (region!=='alpine'&&(variant===6&&i===0 || variant===5&&i===bays-1) || variant===2&&i===0 || variant===1&&i===1);
      if(canted) {
        oriel(a,(u,v,d)=>frame(m+u,v,d),span,h,roof,paint,variant!==1);
        if((variant===6||variant===5||market||canal)&&!snow){
          const x=m-span*.124;
          box(x,bottom+.593,face+.906,.98,.222,.309,oak);
          cascade(a,(u,v,t)=>frame(x+u,.659+v,1.008+t),variant===6?0xe75883:0xc48bfb);
        }
        continue;
      }
      const bay=dry&&((variant===2&&i===0)||(variant===1&&i===1));
      const pane=carved?Math.min(span*(variant===3?.51:variant===6?.407:.48),1.384):Math.min(span*.6,1.45);
      const offset=face+(bay?.42:0);
      if(bay) {
        box(m,mid,face+.19,span-.31,h-.38,.46,shade(wall,.9));
        for(const k of sides)box(m+k*(span/2-.206),mid,offset,.112,h-.41,.126,wood);
        box(m,bottom+h-.183,offset-.115,span-.076,.19,.75,dark);
      }
      const shutters=!bay&&span>2.34&&variant!==4&&variant!==11&&(!carved||variant===6||variant===0||variant===9);
      const style=dry?'leaded':snow&&variant%2===0?'diamond':carved&&[3,5,6,7].includes(variant)?'leaded':
        variant===3||variant===0||variant===5?'diamond':bay||variant===8?'guild':'cross';
      const glass=h*(carved?plan.glass:.492);
      const sill=mid-glass/2;
      const light:Light=(variant+level+i)%3!==1?true:'sky';
      sash(a,(u,v,t)=>p(m+u,mid+.104+v,offset+t),pane,glass,light,shutters&&!dry?paint:0,style);
      if(carved){
        const start=a.vertexCount;
        const ledge=sill-bottom, r=pane*.5+.19;
        const head=h*.5+.257+glass*.5;
        const jamb=variant===4||variant===8||variant===7?0xc2a68b:oak;
        strut(a,frame,m-r-.106,head,m+r+.106,head,.146,.271,jamb);
        for(const k of sides) {
          const col=m+r*k;
          strut(a,frame,col,ledge,col,head,.133,.18,jamb);
          if(!shutters && span>2.25 && variant!==8)
            strut(a,frame,m+k*(span*.5-.082),ledge+.073,col,head-.069,.151,.108,oak);
          if(variant%3!==2&&variant!==3)
            strut(a,frame,m+k*r*.72,.218,m+(variant%3===0?0:k*r*.288),ledge-.026,.143,.11,wood);
        }
        if(a instanceof SceneryBatch)a.markCladding(start);
      }
      if(dry) {
        // A shallow pierced arch of alternating terracotta and cream
        // stone protects each light from the high sun in the canyon.
        const radius=pane*.5+.073, spring=mid+h*.095;
        for(const k of sides)box(m+k*(radius+.065),mid-.112,offset+.142,.178,h*.396,.204,0xf0c47e);
        const start=a.vertexCount;
        for(let j=0;j<9;j++) {
          const arch=(i:number,r:number,t:number)=>p(m+(radius+r)*Math.cos(i*Math.PI/9),
            spring+(h*.222+r)*Math.sin(i*Math.PI/9),offset+t);
          quad(a,arch(j,.188,.266),arch(j+.98,.188,.266),arch(j+.98,0,.266),arch(j,0,.266),j%2===0?0xf4d297:0xbe6437);
          quad(a,arch(j,0,.266),arch(j+.99,0,.266),arch(j+.99,0,.139),arch(j,0,.139),0x884429);
        }
        // A carved turquoise spandrel below the sandstone arch.
        const y=sill-.282, r=Math.min(.142,(sill-bottom-.378)*.39);
        const q=(u:number,v:number,z:number)=>p(m+u,y+v,offset+z);
        quad(a,q(-radius,-r,.142),q(radius,-r,.142),q(radius,r,.142),q(-radius,r,.142),paint);
        for(let j=-2;j<=2;j++) {
          const x=j*radius*.37;
          quad(a,q(x-r,0,.154),q(x,-r,.154),q(x+r,0,.154),q(x,r,.154),0xffd078);
        }
        if(a instanceof SceneryBatch)a.markCladding(start);
      }
      if(carved&&variant===8)strut(a,frame,m-pane*.5-.24,sill-bottom-.042,m+pane*.5+.24,sill-bottom-.042,.153,.296,0xa98162);
      else box(m,sill-.042,offset+.11,pane+(carved?.451:.404),.135,.386,wood);
      if(snow)box(m,sill+.036,offset+.2,pane+.484,.089,.27,0xe4f5fc);
      if(!carved || variant%3===2)box(m,bottom+.512,offset+.048,Math.hypot(span*.59,.49),.128,.088,wood,0,(i%2?1:-1)*Math.atan(.49/(span*.59)));
      if(!snow&&!dry&&level===0&&i===0&&[0,1,10].includes(variant)) {
        const post=m-.34*pane;
        box(post,sill-.14,offset+.193,.928,.219,.338,dark);
        cascade(a,(u,v,t)=>p(post+u,sill+v,offset+.315+t),variant%2===0?0xff7194:0xbe89fe);
      }
    }
  }

  if(variant===10 || carved && variant===3 || region==='alpine'&&[5,6,11].includes(variant)||canal&&variant===7) {
    // A walkout over the tenement entrance. Individual staves are
    // short-lived details, its coping and floor read from across the square.
    const extent=half*(variant===3?.874:.692);
    box(0,base+.084,face+.397,2*extent+.19,.177,.942,dark);
    box(0,base+.956,face+.805,2*extent+.21,.116,.16,wood);
    for(const k of sides) {
      box(k*extent,base+.956,face+.398,.143,.122,.769,wood);
      box(k*extent,base+.568,face+.803,.146,1.034,.149,dark);
      box(k*extent,base+.784,face+.821,.17,.074,.181,trim);
      box(k*extent,base-.187,face+.41,.178,.162,.947,wood,-.603);
    }
    if(carved){
      const rail:Point=(u,h,v)=>p(u,base+h,face+.805+v);
      const n=snow?7:4;
      if(snow)box(0,base+1.035,face+.805,2*extent+.225,.069,.223,0xf2fbff);
      const start=a.vertexCount;
      for(let i=0;i<n;i++){
        const l=(2*i/n-1)*extent,r=(2*(i+1)/n-1)*extent;
        if(variant===3){
          // Carved saltire balustrade on the long gallery of the inn.
          strut(a,rail,l,.191,r,.941,.099,.059,wood);
          strut(a,rail,l,.941,r,.191,.096,.094,paint);
        }else{
          // Split slats around a lozenge-shaped opening.
          for(const side of sides){
            const edge=side<0?l:r, mid=(r+l)*.5;
            const end=side<0?mid-.04:mid+.04;
            const front=(u:number,y:number)=>rail(u,y,.043);
            const cut=(y:number,k:number)=>front(end+side*k,y);
            const low=side>0?.92:.17, high=1.09-low;
            quad(a,front(edge,low),cut(low,0),cut(.545,.187),front(edge,.545),paint);
            quad(a,front(edge,.545),cut(.545,.187),cut(high,0),front(edge,high),paint);
          }
        }
        if(i)strut(a,rail,l,.163,l,.996,.091,.116,dark);
      }
      if(a instanceof SceneryBatch)a.markCladding(start);
    }else{
      const spans=Math.round(extent/.2);
      for(let i=1;i<spans;i++)box(extent*(i*2/spans-1),base+.532,face+.805,.078,.746,.078,paint);
    }
  }
  const frontGable=plan.roof==='gable', center=(face-depth)/2;
  if(dry) {
    // Wind towers and shaded roof terraces replace enclosed attics.
    const ochre=0xb95e39, cornice=0xf3cc88;
    box(0,top+.079,center,width+.44,.235,depth+face+.56,cornice);
    for(const sign of sides) {
      const lip=sign===1?face:-depth;
      box(0,top+.431,lip,width,.547,.256,wall);
      box(sign*(half-.105),top+.43,center,.224,.542,depth+face,wall);
      box(0,top+.742,lip,width+.11,.093,.348,ochre);
      box(0,top+.314,lip,width+.14,.121,.291,paint);
      for(let i=-2;i<=2;i++)box(i*width*.193,top+.556,lip,width*.126,.138,.284,0xae6037);
      for(const k of sides)box(k*(half-.18),top+.718,lip,.451,.669,.468,cornice);
    }
    const n=Math.floor(width/.73);
    for(let i=0;i<n;i++)box((i-(n-1)/2)*.73,top-.171,face+.137,.151,.186,.624,wood);
    if(variant===8||variant===2||variant===6) {
      const radius=Math.min(width*.314,depth*.422);
      a.prim(UNIT.cyl,...p(0,top+.748,center),radius*2.02,1.22,radius*2.02,wall);
      a.prim(UNIT.cyl,...p(0,top+1.32,center),radius*2.16,.229,radius*2.16,ochre);
      a.prim(UNIT.dome,...p(0,top+1.424,center),radius*2,radius*2,radius*2,0x1a626b);
      for(let i=0;i<12;i++){
        const rib=(j:number,k:number):V3=>{
          const a=(i+k)*Math.PI/6,b=j*Math.PI/10,r=(radius+.022)*Math.cos(b);
          return p(Math.sin(a)*r,top+1.424+(radius+.019)*Math.sin(b),center+Math.cos(a)*r);
        };
        for(let j=0;j<5;j++)quad(a,rib(j,0),rib(j,.072),rib(j+1,.072),rib(j+1,0),0xffc768);
      }
      a.prim(UNIT.cone,...p(0,top+1.64+radius,center),.41,.858,.41,0xfbc057);
    } else if(variant!==11) {
      const u=width*.247;
      box(u,top+1.63,center,1.29,3.19,1.31,wall);
      box(u,top+2.64,center,1.36,1.101,1.36,dark);
      for(const k of [-1,0,1])box(u+.597*k,top+2.64,center,.17,1.226,1.473,wall);
      box(u,top+3.291,center,1.782,.249,1.79,ochre);
      box(u,top+3.455,center,1.59,.091,1.59,cornice);
    }
    return top;
  }
  const pitch=valley?plan.slope:snow?plan.pitch*1.19:canal?plan.pitch*1.28:market?plan.slope:plan.pitch;
  const height=Math.min(snow||canal?4.25:3.6,(frontGable?width:depth+face)*pitch*.5);
  if(frontGable) {
    pitched(a,(u,h,v)=>p(u,top+h,center+v),yaw,width,height,depth+face,roof,wall);
    sash(a,(u,h,v)=>p(u,top+height*.36+h,face+.12+v),.83,Math.min(1.01,height*.45),true,0);
    for(const k of sides) {
      box(k*width*.23,top+height*.238,face+.178,.164,height*.493,.164,wood);
      box(k*width*.239,top+height*.225,face+.197,Math.hypot(width*.243,height*.404),.175,.146,dark,0,-k*Math.atan(height*.404/(width*.243)));
    }
    if(carved){
      const inset:Point=(u,h,v)=>p(u,top+h,face+.135+v);
      const tip=height*.935;
      // Pegged king post with twin bargeboards and a projecting ridge cap.
      strut(a,inset,0,height*.533,0,height+.154,.167,.26,wood);
      strut(a,inset,-width*.212,height*.564,width*.212,height*.564,.125,.112,dark);
      for(const k of sides) {
        strut(a,inset,0,tip,k*(half+.17),-.16,.194,.276,wood);
        strut(a,inset,0,tip+.083,k*(half+.17),-.084,.062,.284,trim);
        strut(a,inset,k*width*.143,height*.561,0,tip-.177,.133,.164,dark);
      }
      if(variant===6||variant===11){
        for(const k of sides) {
          strut(a,inset,k*half*.924,-.143,k*half*.924,.175,.225,.296,wood);
          strut(a,inset,k*half*.697,.01,k*half*.697,height*.275,.174,.163,wood);
          box(k*half*.868,top-.188,face+.193,.21,.186,.554,dark);
          box(k*half*.868,top-.417,face+.111,.14,.138,.675,wood,-.811);
        }
        a.prim(UNIT.ico,...inset(0,tip+.126,.237),.346,.458,.36,0xe6a344,0,yaw);
      }
    }
    if(variant===11) {
      // Storehouse lifting beam and suspended block.
      box(0,top+height*.676,face+.49,.21,.21,1.53,dark);
      box(0,top+height*.676-.334,face+1.102,.081,.689,.081,trim);
      box(0,top+height*.676-.746,face+1.102,.246,.27,.226,wood);
    }
  } else {
    pitched(a,(u,h,v)=>p(v,top+h,center-u),yaw+Math.PI/2,depth+face,height,width,roof,wall);
    const towers=plan.roof==='twin'?[-width*.237,width*.237]:plan.roof==='wing'?[width*.142]:
      plan.roof==='loft'?[0]:carved&&variant===7?[-width*.192]:[];
    for(const u of towers) {
      const w=plan.roof==='wing'?width*.553:carved&&variant===5?width*.512:Math.min(width*.37,2.47);
      const reach=face+.465-center;
      box(u,top+.359,center+reach/2,w,.974,reach,wall);
      const gableRise=w*(carved&&variant===5?.345:carved&&variant===7?.637:carved&&variant===1?.696:.483);
      pitched(a,(x,h,v)=>p(u+x,top+.846+h,center+reach/2+v),yaw,w,gableRise,reach,roof,wall);
      box(u,top+.47,face+.522,1.008,.894,.13,wood);
      sash(a,(x,h,v)=>p(u+x,top+.635+h,face+.585+v),.769,.842,true,0);
      for(const sign of sides)box(u+sign*(w*.5-.093),top+.372,face+.519,.139,1.036,.146,dark);
      box(u,top-.093,face+.445,w+.25,.214,.589,dark);
      if(carved&&plan.roof!=='twin') {
        const inset:Point=(x,h,z)=>p(u+x,top+h,face+.59+z);
        for(const k of sides)strut(a,inset,0,.851+gableRise,k*(w*.5+.21),.811,.083,.244,variant===7?0xda9a46:trim);
        strut(a,inset,0,1.219,0,.982+gableRise,.115,.161,wood);
      }
    }
  }
  if(snow) {
    const length=frontGable?depth+face+.54:width+.54;
    for(const k of sides) {
      const edge=(u:number,h:number)=>frontGable?p(k*(half+.21),h,center+u):p(u,h,center+k*((depth+face)*.5+.21));
      a.box(...edge(0,top+.11),length,.14,.26,0xdeedf7,0,frontGable?yaw+Math.PI/2:yaw);
      const first=a.vertexCount;
      for(let j=0;j<8;j++) {
        const u=length*(j/8-.46), tip=edge(u-.026,top-.149-.344*((j*7+variant)%5)/5);
        const l=edge(u-.061,top+.078),r=edge(u+.061,top+.078);
        tri(a,l,r,tip,0xafd9ee);tri(a,r,l,tip,0xd4e8ef);
      }
      if(a instanceof SceneryBatch)a.markCladding(first);
    }
  }
  if(valley&&variant===4){
    // Blacksmith's roof vent. A pair of overlapping flues of unequal
    // height emerges above the long low ridge, each on its own masonry base.
    for(const k of sides){
      const x=width*.243+k*.462, z=face-.756, peak=top+height+(k<0?1.23:2.176);
      box(x,(top+peak)/2,z,.821,peak-top,.883,0x936558);
      box(x,peak-.442,z,.929,.182,.965,0x653d37);
      box(x,peak-.238,z,.866,.218,.93,0xc38364);
      box(x,peak-.053,z,.978,.218,1.011,dark);
      a.prim(UNIT.cyl,...p(x,peak+.388,z),.683,.703,.683,0x34303d);
      a.prim(UNIT.cyl,...p(x,peak+.59,z),.78,.114,.78,0xd79651);
      a.prim(UNIT.cyl,...p(x,peak+.764,z),.85,.149,.85,0x543c3a);
    }
    // A framed casement in each exposed gable end.
    for(const k of sides) {
      const end:Point=(u,h,v)=>p(k*(half+.124+v),top+h,center-k*u);
      sash(a,(u,h,v)=>end(u,h+.498,v),.866,.617,true,0,'guild');
      for(const j of sides)strut(a,end,0,height-.154,j*(depth+face)*.5,0,.207,.212,wood);
      strut(a,end,0,.921,0,height,.172,.129,trim);
    }
    return top;
  }
  const chimney=variant===4||variant===6?.82:.551;
  const flue=(variant%2?1:-1)*width*.276, flueTop=top+height+(variant===4?1.91:.588);
  box(flue,(top+flueTop)/2,-depth*.665,chimney,flueTop-top,chimney,0x937568);
  box(flue,flueTop,-depth*.665,chimney+.179,.198,chimney+.179,0x614842);
  box(flue,flueTop+.151,-depth*.665,chimney*.71,.156,chimney*.71,dark);
  return top;
}
