import { Color } from 'three/webgpu';
import { quad, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { SceneryBatch } from '../render/SceneryBatch';
import { FINISH } from './Finishes';
import { cascade } from './Orchard';
import { type GeoAcc, UNIT } from './Geo';

const [dark,oak,honey]=FINISH.timber, [iron,steel,silver]=FINISH.iron;
const gold=0xffbd56, cream=0xffe0a6, sides=[-1,1];
const glass=new Color(2.39,.986,.207), fire=new Color(2.11,.41,.04);

// Local building coordinates. The foundation and the load-bearing wall are
// owned by the district. All trading bays share its mesh and LOD distances.
function frame(a:GeoAcc,x:number,y:number,z:number,yaw:number,width:number,variant:number,cloth:number,ice:boolean) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const p=(u:number,h:number,t:number):V3=>[x+u*c+t*s,y+h,z+t*c-u*s];
  const box=(u:number,h:number,t:number,w:number,b:number,d:number,color:number|Color,rx=0,rz=0)=>
    a.box(...p(u,h,t),w,b,d,color,rx,yaw,rz);
  const panel=(u:number,h:number,t:number,w:number,b:number,color:number)=>
    quad(a,p(u-w/2,h-b/2,t),p(u+w/2,h-b/2,t),p(u+w/2,h+b/2,t),p(u-w/2,h+b/2,t),color);
  const detail=(start:number)=>{if(a instanceof SceneryBatch)a.markCladding(start)};
  // Put signs on the same corner along a block to keep them from overlapping.
  const pier=width/2-.238, sign=c>=0?-pier:pier;
  return {a,p,box,panel,detail,yaw,width,variant,cloth,pier,sign,ice};
}
type Bay=ReturnType<typeof frame>;

/** The painted shield is perpendicular to the shop so its emblem reads
 * along either approach. Gilt wheat, fruit, cup, anvil or house diamond. */
function hangingSign({a,p,box,sign:x,variant,cloth,detail}:Bay) {
  box(x,2.91,1.09,.148,.149,1.775,dark);
  box(x,2.727,.776,.115,.121,.861,oak,-.47);
  for(const z of [.564,1.99])box(x,2.91,z,.193,.184,.116,gold);
  for(const d of [1.177,1.791])box(x,2.656,d,.052,.433,.051,iron);
  const start=a.vertexCount;
  for(const side of sides) {
    const pt=(u:number,v:number,d:number)=>p(x+side*d,v+2.166,1.483-side*u);
    const ring=(i:number,r:number,d:number)=>pt(Math.cos(i*.785398+.3927)*.538*r,Math.sin(i*.785398+.3927)*.406*r,d);
    for(let i=0;i<8;i++){
      quad(a,ring(i,1,0),ring(i+1,1,0),ring(i+1,1,.065),ring(i,1,.065),dark);
      quad(a,ring(i,1,.065),ring(i+1,1,.065),ring(i+1,.891,.065),ring(i,.891,.065),gold);
      tri(a,pt(0,0,.065),ring(i,.891,.065),ring(i+1,.891,.065),shade(cloth,.64));
    }
    const stamp=(u:number,h:number)=>pt(u,h,.073);
    for(const t of sides) {
      const cut=(x:number,y:number,u:number,v:number,h:number,k:number)=>{
        const b=stamp(t*u,v),d=stamp(t*h,k),flip=t*((u-x)*(k-y)-(h-x)*(v-y))<0;
        tri(a,stamp(t*x,y),flip?d:b,flip?b:d,gold);
      };
      if(variant===6) {
        for(let j=0;j<3;j++)cut(0,.123*j-.221,.018,.123*j-.13,.178,.123*j-.049);
        cut(0,.076,.052,.159,0,.273);
      } else if(variant===5) {
        cut(0,.097,.2,.123,.159,-.103);cut(0,.097,0,-.207,.159,-.103);
        cut(0,.144,.177,.226,.117,.136);
      } else if(variant===3) {
        cut(0,.104,.187,.104,.122,-.171);cut(0,.104,0,-.171,.122,-.171);
        cut(0,.151,.194,.151,.1,.238);
      } else if(variant===4) {
        cut(0,.129,.294,.129,0,-.105);cut(0,.073,.194,-.165,0,-.165);
      } else if(variant===2) {
        cut(0,.167,.065,.163,0,-.074);cut(0,.138,.05,.104,.181,-.167);
        cut(0,.096,.181,-.167,0,-.167);cut(0,.231,.089,.181,0,.181);
      } else if(variant===1) {
        cut(.173,.203,.158,.12,-.15,-.152);
        cut(.122,-.096,.263,-.167,.153,-.209);cut(.122,-.096,.263,-.167,.211,-.071);
      } else {
        cut(0,.223,.178,0,.077,0);cut(0,-.223,.178,0,.077,0);
        cut(.202,0,.291,.042,.291,-.042);
      }
    }
  }
  detail(start);
}

/** A bowed canvas skin with a scalloped, two-sided free edge. The broad
 * stripes stay in the coarse batch even if the small bolts are culled. */
function sunshade({p,box,a,width,cloth,variant,ice}:Bay) {
  const run=width-1.054, n=2*Math.round(run/.96)+1;
  const end=variant===6?1.908:variant===2?1.59:1.78;
  box(0,2.374,end-.054,run+.165,.066,.081,dark);
  for(const t of sides)box(t*(run/2-.048),2.546,(end+.24)/2,.072,.085,end-.129,oak,.255);
  for(let j=0;j<n;j++){
    const l=(j/n-.5)*run,r=((j+1)/n-.5)*run;
    const shadeColor=j%2?(ice?0xecf3ff:variant===1||variant===5?shade(cloth,1.17):cream):cloth;
    const a0=p(l,3.059,.175),b0=p(r,3.059,.175),a1=p(l,2.598,end*.54),b1=p(r,2.598,end*.54);
    const a2=p(l,2.42,end),b2=p(r,2.42,end),a3=p(l,2.277,end+.031),b3=p(r,2.277,end+.031);
    const fabric=(l:V3,r:V3,h:V3,k:V3,c:number)=>{
      quad(a,l,r,h,k,shade(c,.76));quad(a,k,h,r,l,c);
    };
    fabric(a0,b0,b1,a1,shadeColor);
    fabric(a1,b1,b2,a2,shadeColor);
    fabric(a2,b2,b3,a3,shade(shadeColor,.89));
    const tip=p((l+r)/2,2.172,end+.064);
    tri(a,a3,tip,b3,shadeColor);tri(a,b3,tip,a3,shadeColor);
  }
}

/** One trailing flowering vine wraps the timber corner, not the glazing.
 * Folded leaves and petals are a single removable group in the batch. */
function trail({a,p,detail,sign:x}:Bay) {
  const start=a.vertexCount;
  for(let k=0;k<13;k++){
    const t=k%2?1:-1, u=x+.046*Math.cos(k*1.17), y=2.94-.099*k;
    const root=p(u,y,.476), tip=p(u+t*.178,y-.257,.592), ridge=p(u+t*.087,y-.084,.664);
    const left=p(u-.089+t*.061,y-.118,.567), right=p(u+.079+t*.061,y-.118,.567);
    const color=k%3?0x86a626:0x547f32;
    tri(a,left,tip,ridge,color,.79);tri(a,left,ridge,root,color,.79);
    tri(a,right,root,ridge,color);tri(a,right,ridge,tip,color);
    if(k%3===1)for(let j=0;j<5;j++) {
      const pt=(angle:number,r:number)=>p(u+t*.072+r*Math.cos(angle),y-.103+r*Math.sin(angle),.67+r*.363);
      tri(a,pt(0,0),pt(1.257*j,.127),pt(1.257*j+.93,.113),k%2?0xff8aae:0xffe69e);
    }
  }
  detail(start);
}

function light({box,sign,a,p,yaw}:Bay) {
  const x=-sign;
  box(x,2.817,.649,.121,.113,.832,dark);
  box(x,2.589,.872,.052,.435,.052,iron);
  a.prim(UNIT.cone4,...p(x,2.342,.872),.637,.23,.637,iron,0,yaw+Math.PI/4);
  box(x,2.062,.872,.306,.385,.306,glass);
  box(x,1.845,.872,.39,.084,.39,iron);
  box(x,1.773,.872,.158,.079,.158,gold);
  for(const t of sides)for(const v of sides)box(x+t*.149,2.039,.872+v*.149,.038,.386,.038,oak);
}

/** Rope baskets hung under the beam just behind the hanging shield. A
 * faceted bowl and two drifts of flowers hide the join at the post. */
function flowers({a,p,sign:post,variant,box,detail}:Bay) {
  const sign=post-Math.sign(post)*.217;
  box(sign,2.725,.692,.087,.081,.779,oak);
  const start=a.vertexCount;
  const anchor=(i:number,w:number,y:number)=>p(sign+w*Math.sin(i*Math.PI/4),y,.849+w*Math.cos(i*Math.PI/4));
  for(let j=0;j<8;j++){
    const root=anchor(j,.246,1.653),left=anchor(j,.149,1.422);
    quad(a,left,anchor(j+1,.149,1.422),anchor(j+1,.246,1.653),root,j%2?0xc28548:0x986134);
    tri(a,left,p(sign,1.422,.849),anchor(j+1,.149,1.422),dark);
    if(j%2===0) {
      const u=anchor(j,.022,2.725);
      quad(a,root,anchor(j+.142,.246,1.653),u,p(sign,2.725,.849),honey);
      quad(a,p(sign,2.725,.849),u,anchor(j+.142,.246,1.653),root,honey);
    }
    const tip=anchor(j+.184,.439,1.474+.109*(j%3)),top=anchor(j,.332,1.747);
    const center=anchor(j,.06,1.728);
    tri(a,center,top,anchor(j+1,.332,1.747),0x799d29);
    tri(a,root,tip,top,0x456a21);tri(a,top,tip,anchor(j+1,.332,1.747),0x8bb639);
    if(j===4)continue;
    const pt=(h:number,v:number,d:number)=>p(sign+Math.sin(j*Math.PI/4)*d+h,1.752+v+(j%2)*.079,.849+Math.cos(j*Math.PI/4)*d);
    for(let k=0;k<5;k++){
      const t=k*Math.PI*.4, petal=(s:number)=>pt(.107*Math.cos(s),.107*Math.sin(s),.337);
      const c=pt(0,0,.273),l=petal(t),r=petal(t+.983), color=j%3?(variant===3?0xb78bef:0xe56093):cream;
      tri(a,c,l,r,color);tri(a,c,r,l,color);
    }
  }
  detail(start);
}

// A blackened vaulted oven, a lower marble worktop and two tiers of
// bread. The arch shares its stone cuts with the neighbouring inn door.
function bakehouse(b:Bay,span:number) {
  const {a,p,box,panel,detail}=b;
  const x=-span*.26, r=Math.min(.614,span*.147);
  box(x,1.14,.296,r*2+.55,2.28,.431,0x8e4d39);
  box(x,2.288,.325,r*2+.716,.124,.568,0xbc7b52);
  box(x,1.027,.647,r*2+.58,.186,.986,0x966957);
  box(x,1.177,.584,r*2+.53,.114,.693,0xe2bb87);
  panel(x,1.307,.523,r*2,.21,0x4d1c1d);
  for(const t of sides)box(x+t*(r+.091),1.308,.53,.171,.212,.334,0xbb7450);
  arch(b,x,1.41,r,.702,0xe69254);
  const rack=span*.198,w=span*.556;
  for(const t of sides)box(rack+t*w/2,1.355,.43,.089,.876,.553,oak);
  for(let j=0;j<2;j++){
    box(rack,1+j*.51,.631,w,.108,.795,honey,.147);
    box(rack,1.063+j*.51,1.016,w,.152,.072,oak);
  }
  const first=a.vertexCount;
  for(let j=0;j<10;j++) {
    const pt=(k:number,l:number,z:number)=>p(x+Math.cos(k*Math.PI/10)*l,1.41+Math.sin(k*Math.PI/10)*l,z);
    tri(a,p(x,1.41,.524),pt(j,r,.524),pt(j+1,r,.524),0x391a21);
    tri(a,p(x,1.41,.528),pt(j,r*.76,.528),pt(j+1,r*.76,.528),0xaf3723);
    const u=x+r*(j-4.5)/5;
    tri(a,p(u-.081,1.23,.556),p(u+.08,1.23,.556),p(u-.057,1.437+(j%3)*.081,.556),j%2?0xff8d1b:0xffda53);
  }
  // A cut crust with three slashes, built on a five section loaf.
  for(let row=0;row<2;row++)for(let j=0;j<5;j++){
      const u=rack+w*(j-2)/5, y=1.195+row*.51, z=.712;
    const at=(i:number,h:number,d:number)=>p(u+Math.sin(i*Math.PI/3)*w*.092*h,
      y+Math.cos(i*Math.PI/3)*.171*h-.12*d,z+d);
    const crust=row?0xe69338:0xffb54c;
    for(let i=0;i<6;i++){
      quad(a,at(i,.62,-.36),at(i,1,.2),at(i+1,1,.2),at(i+1,.62,-.36),crust);
      tri(a,at(i,1,.2),at(i,0,.365),at(i+1,1,.2),shade(crust,.86));
    }
    for(let n=0;n<3;n++) {
      const d=n*.143-.175,h=.87+d*.68;
      quad(a,at(5.32,h,d),at(5.32,h,d+.033),at(6.57,h+.058,d+.101),at(6.57,h+.058,d+.066),cream);
    }
  }
  detail(first);
}

// A greengrocer's stepped bushels. Recess the two end baskets on raised
// blocks so their rims and fruit piles read in silhouette from down the lane.
function greengrocer(b:Bay,span:number) {
  const {a,p,box,detail}=b;
  const r=Math.min(.523,span*.119);
  for(const t of sides)box(t*span*.37,1.033,.578,r*1.52,.214,.72,oak);
  box(0,2.185,.438,span*.624,.07,.078,honey);
  const first=a.vertexCount;
  for(let j=0;j<4;j++){
    const outer=j===0||j===3,x=span*(j-1.5)*.247,y=outer?1.137:.93,z=outer?.566:.787;
    const rim=(i:number,k:number,h:number)=>p(x+Math.sin(i*.7854)*k*r,y+h,z+Math.cos(i*.7854)*k*r);
    for(let i=0;i<8;i++){
      const band=(lo:number,hi:number,u:number,v:number,c:number)=>
        quad(a,rim(i,u,lo),rim(i+1,u,lo),rim(i+1,v,hi),rim(i,v,hi),c);
      band(0,.278,.71,.95,i%2?0x97582b:0xbf7541);
      band(.278,.354,1,1,0xf2b451);
      tri(a,rim(i,1,.354),rim(i+1,1,.354),p(x,y+.311,z),dark);
    }
    for(let k=0;k<9;k++) {
      const t=k*2.4, d=k<6?r*.625:r*.261;
      const u=x+Math.sin(t)*d,h=y+(k<6?.35:.501),v=z+Math.cos(t)*d;
      const at=(i:number,f:number,l:number)=>p(u+Math.sin(i*1.25664)*r*f,h+l,v+Math.cos(i*1.25664)*r*f);
      const c=[0xf33726,0x9ecb36,0xffad16,0xbd2234][j];
      for(let i=0;i<5;i++){
        const a0=at(i,.354,.067),b0=at(i+1,.354,.067);
        quad(a,at(i,.245,-.076),at(i+1,.245,-.076),b0,a0,shade(c,.75));
        tri(a,a0,b0,p(u,h+.168,v),k%2?c:shade(c,1.2));
      }
      tri(a,p(u-.029,h+.149,v),p(u+.17,h+.22,v),p(u+.045,h+.226,v-.04),0x669628);
    }
  }
  for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++) {
    const u=j*span*.1+.053*k,l=1.63+j%2*.1;
    const tip=p(u+.036*k,l-.127,.521),root=p(j*span*.1,2.215,.435);
    for(const t of sides){
      const mid=p(u+t*.076,l+.156,.561);
      tri(a,mid,root,tip,t>0?0x4d811e:0x9bb531);
      tri(a,mid,tip,root,t>0?0x9fb643:0x4c7815);
    }
  }
  detail(first);
}

function goods(b:Bay,span:number) {
  const {variant,a,p,yaw,box,panel,cloth,detail}=b;
  box(0,.448,.578,span,.894,.77,0x663821);
  box(0,.064,.57,span+.104,.151,.864,dark);
  box(0,.874,.616,span+.148,.112,.923,honey);
  const start=a.vertexCount;
  const count=Math.ceil(span/.32);
  for(let j=0;j<count;j++)panel(span*((j+.5)/count-.5),.482,.97,span/count-.018,.666,j%2?0x965330:oak);
  panel(0,.541,.978,.769,.613,cloth);
  panel(0,.354,.985,.769,.051,gold);
  tri(a,p(-.385,.243,.978),p(0,.106,.978),p(.385,.243,.978),cloth);
  detail(start);
  for(const t of sides)box(t*(span/2-.146),.452,.977,.121,.83,.107,dark);
  if(variant===6)bakehouse(b,span);
  else if(variant===5)greengrocer(b,span);
  else if(variant===1) {
    const colors=[cloth,0xba354f,0xf1c465,0x536398,0x38a482];
    box(0,2.067,.272,span,.083,.132,honey);
    for(let j=0;j<5;j++){
      const u=(j-2)*span/5,c=colors[j];
      box(u,1.643,.306,span*.155,.944,.086,c);
      panel(u,1.356,.357,span*.155,.053,gold);
      a.prim(UNIT.cyl6,...p(u,1.067,.748),.303,.668,.303,colors[(j+2)%5],Math.PI/2,yaw);
      a.prim(UNIT.cyl6,...p(u,1.067,1.078),.129,.042,.132,honey,Math.PI/2,yaw);
    }
  } else if(variant===2) {
    box(0,1.308,.299,span*.457,.093,.473,oak);
    const start=a.vertexCount;
    for(let j=0;j<9;j++){
      const tier=j>5, x=tier?(j-7)*span/7:(j-2.5)*span/6,h=j%2?.398:.532;
      const y=tier?1.35:.928,z=tier?.339:.717,color=[0x2b9185,0x853d7b,0xca772c][j%3];
      const pt=(i:number,v:number,r:number)=>p(x+r*Math.sin(i*Math.PI/3),y+h*v,z+r*Math.cos(i*Math.PI/3));
      for(let i=0;i<6;i++){
        const band=(v:number,w:number,r:number,s:number,c:number)=>
          quad(a,pt(i,v,r),pt(i+1,v,r),pt(i+1,w,s),pt(i,w,s),c);
        band(0,.665,.147,.164,color);
        band(.665,.866,.164,.067,shade(color,1.21));
        band(.866,1,.067,.069,honey);
        tri(a,pt(i,1,.069),pt(i+1,1,.069),pt(i,1,0),honey);
      }
      panel(x,y+h*.336,z+.163,.156,.127,cream);
    }
    detail(start);
  } else {
    // Tailored breastplates and shoulder caps on wood stands.
    for(const t of sides) {
      const x=t*span*.238;
      box(x,1.426,.571,.134,1.048,.135,honey);
      box(x,1.634,.571,.747,.087,.117,oak);
      a.prim(UNIT.ico,...p(x,1.452,.584),.721,.796,.555,silver,0,yaw);
      for(const v of sides)a.prim(UNIT.ico,...p(x+v*.361,1.662,.587),.303,.344,.446,steel,0,yaw);
      box(x,1.193,.58,.546,.151,.427,oak);
      panel(x,1.182,.797,.142,.115,gold);
    }
  }
}

/** Radial voussoirs. The shadowed soffit has actual depth along the inner rim. */
function arch({a,p,detail}:Bay,x:number,h:number,r:number,z:number,color:number) {
  const start=a.vertexCount;
  for(let i=0;i<9;i++){
    const pt=(j:number,radius:number,d:number)=>p(x+Math.cos(j*Math.PI/9)*radius,h+Math.sin(j*Math.PI/9)*radius,d);
    const outer=r+(i===4?.263:.17),front=z+(i===4?.048:0);
    quad(a,pt(i,r,front),pt(i,outer,front),pt(i+.981,outer,front),pt(i+.981,r,front),i%2?shade(color,.885):color);
    quad(a,pt(i,r,.078),pt(i,r,front),pt(i+1,r,front),pt(i+1,r,.078),shade(color,.62));
    quad(a,pt(i,outer,front),pt(i,outer,.078),pt(i+1,outer,.078),pt(i+1,outer,front),color);
  }
  detail(start);
}

function forge(b:Bay) {
  const {a,p,box,panel,yaw,width}=b, x=-width*.141;
  box(x,1.491,.143,1.788,2.978,.243,steel);
  box(x,.388,.412,1.882,.774,.808,0x674341);
  box(x,.809,.439,1.989,.125,.877,iron);
  box(x,1.175,.287,1.157,.651,.129,0xa93c18);
  for(const t of sides)box(x+t*.702,1.098,.322,.266,.622,.568,0x9e6152);
  arch(b,x,1.402,.567,.611,0xb97451);
  for(let i=-2;i<=2;i++) {
    a.prim(UNIT.cone,...p(x+i*.176,1.118,.503),.299,.984-.219*Math.abs(i),.285,i%2?fire:glass,0,yaw,.135*i);
    box(x+i*.187,.938,.722,.069,.247,.059,iron);
  }
  box(x,.938,.732,1.113,.074,.086,iron);
  // Bonded courses and a pair of flanking iron pilasters frame the flue.
  for(let i=0;i<3;i++)for(let j=-1;j<=1;j++){
    panel(x+j*.626,.129+i*.256,.826,.604,.237,(i+j)%2?0x965142:0x743b36);
  }
  for(const t of sides)box(x+t*.831,1.937,.31,.148,2.057,.277,iron);
  box(x,2.417,.27,1.751,.171,.312,iron);
  box(x,2.353,.313,1.682,.034,.306,honey);
  const u=width*.239;
  a.prim(UNIT.cyl,...p(u,.334,.652),.73,.669,.73,oak,0,yaw);
  box(u,.725,.645,.532,.154,.4,steel);
  box(u,.881,.645,.329,.216,.284,iron);
  box(u,1.043,.648,.79,.163,.332,steel);
  box(u,1.129,.648,.842,.031,.357,silver);
  // A wheelwright's rack of waiting hoops on the wall over the block.
  const start=a.vertexCount;
  for(const t of sides)for(let j=0;j<9;j++){
    const at=(i:number,r:number)=>p(u+t*.262+Math.sin(i*.69813)*r,1.913+Math.cos(i*.69813)*r,.122);
    quad(a,at(j,.259),at(j+1,.259),at(j+1,.335),at(j,.335),t===1?silver:honey);
  }
  b.detail(start);
}

function entrance(b:Bay) {
  const {variant,pier,box,panel,cloth,width,a,p,yaw}=b;
  const cargo=variant===11, inn=variant===3;
  const r=cargo?Math.min(1.645,pier-.343):inn||variant===8?.974:.733;
  const h=cargo?2.573:2.547-r;
  for(const t of sides) {
    box(t*r*.507,h/2,.183,r*.979,h,.191,inn?0x682d21:oak);
    box(t*(r+.099),h/2,.205,.204,h,.392,0xab9482);
    for(const y of [.398,h-.351])box(t*r*.624,y,.313,r*.736,.077,.072,iron);
    box(t*.162,.921,.337,.086,.192,.106,gold);
    const start=a.vertexCount;
    for(let i=1;i<=4;i++)panel(t*r*i/5,h*.5,.281,.018,h,dark);
    for(const y of [.398,h-.351])panel(t*r*.428,y,.354,.035,.041,silver);
    b.detail(start);
    if(cargo) {
      box(t*r/2,h/2,.338,Math.hypot(r,h)-.173,.134,.104,honey,0,-t*Math.atan2(h,r));
    } else {
      const u=t*(pier+r)/2, span=pier-r-.579;
      if(span>.286){
        box(u,1.519,.148,span,.925,.179,0xffb54e);
        box(u,1.519,.266,.058,.931,.077,dark);
        box(u,1.598,.263,span,.067,.077,dark);
        box(u,1.016,.241,span+.159,.114,.357,oak);
        box(u,2.16,.174,span,.219,.17,cloth);
        for(const dir of sides)box(u+dir*span*.485,1.49,.196,.108,1.239,.246,oak);
        if(inn) {
          a.prim(UNIT.cyl,...p(u,.452,.649),.693,.914,.693,oak,0,yaw);
          for(const y of [.172,.727])a.prim(UNIT.cyl,...p(u,y,.649),.704,.091,.704,iron,0,yaw);
        }
      }
    }
  }
  if(cargo)box(0,h,.212,2*r+.514,.212,.385,dark);
  else {
    for(let i=0;i<9;i++){
      const edge=(j:number)=>p(Math.cos(j*Math.PI/9)*r,h+Math.sin(j*Math.PI/9)*r,.146);
      tri(a,p(0,h,.146),edge(i),edge(i+.934),0xffb344);
    }
    arch(b,0,h,r,.402,0xc5ac94);
    panel(0,h,.298,r*2,.132,dark);
  }
  box(0,.068,.392,2*r+.535,.132,.768,0x95818a);
  if(!cargo)box(0,.048,.89,2*r+.836,.083,.31,0xb19880);
  if(inn&&pier>2.13) {
    const u=(r+pier)/2;
    for(const side of sides)box(u+side*.413,.237,1.345,.137,.462,.45,oak);
    for(const d of [1.202,1.492])box(u,.477,d,1.247,.118,.256,honey);
  }
}

function jambs(b:Bay) {
  const {box,p,pier,variant,ice,sign,a,yaw}=b;
  const stone=[0,2,3,4,6,8,9,11].includes(variant);
  for(const t of sides) {
    const u=t*pier;
    if(stone){
      // Alternate headers and stretchers. A dark reveal sits behind the
      // ashlar, leaving a visible shadow seam even in the unshadowed LOD.
      box(u,1.516,.256,.414,2.188,.501,0x675353);
      for(let i=0;i<6;i++) {
        const header=(i+variant)%2;
        box(u-t*(header?.053:0),.637+i*.35,.295,header?.564:.429,.335,.481,
          (i+variant)%3?0xb39c87:0xd3b89b);
      }
      box(u,2.58,.294,.592,.092,.597,0xe3c496);
      box(u,.275,.273,.61,.362,.636,0x8b7973);
    } else {
      for(const h of [.569,2.47])box(u,h,.256,.368,.119,.502,iron);
      box(u,1.522,.486,.17,1.75,.036,honey);
    }
    if(t===Math.sign(sign)&&!ice&&[0,2,3,5,10].includes(variant))
      cascade(a,...p(u,3.014,.619),variant===5?.76:1.166,yaw,1.295,variant%2?'lilac':'apple');
  }
}

/** Variant order follows the district house plans. Merchandise, lamps and
 * signboards are visual assemblies. No new interactive or collision objects. */
export function districtShop(a:GeoAcc,x:number,y:number,z:number,yaw:number,width:number,variant:number,region:string) {
  const ice=['frost','frostbite','alpine','frostwatch','frostfall','shatterpeaks'].includes(region);
  const cloth=ice?[0x305584,0x4c689e][variant%2]:
    ['coast','medcoast','ashwick','sunspire'].includes(region)?[0xcd6757,0x187977][variant%2]:
    ['dust','twinfang','sunstone'].includes(region)?[0xab3628,0xc67926,0x983429][variant%3]:
    [0x923348,0x304e87,0x735286,0x8f2536,0x773e2a,0x146c58,0xb52a38,0x2f5268,0x9e2636,0x792637,0x4e724e,0x86542c][variant];
  const b=frame(a,x,y,z,yaw,width,variant,cloth,ice),{box,pier,panel}=b;
  const counter=variant===1||variant===2||variant>=5&&variant<=7;
  box(0,1.551,.039,width-.077,3.091,.078,0x49302a);
  panel(0,2.674,.084,width-.084,.601,0x2e1f24);
  box(0,3.022,.277,width,.31,.541,dark);
  box(0,2.877,.281,width,.078,.578,oak);
  for(const t of sides) {
    const u=t*pier;
    box(u,1.48,.249,.318,2.962,.47,oak);
    box(u,.185,.279,.432,.383,.545,FINISH.slate[1]);
    box(u,.414,.279,.461,.092,.557,FINISH.limestone[1]);
    box(u,2.664,.287,.43,.116,.56,honey);
    box(u-t*.438,2.554,.227,1.146,.176,.294,oak,0,-t*.688);
  }
  jambs(b);
  if(counter) {
    sunshade(b);
    const span=Math.min(5.176,width-1.123);
    if(variant!==1&&variant!==6)for(const t of sides) {
      box(t*span*.344,1.879,.144,.689,.811,.128,0xe69238);
      box(t*span*.344,1.879,.237,.064,.811,.063,dark);
      box(t*span*.344,1.935,.237,.689,.066,.061,dark);
    }
    goods(b,span);
  } else if(variant===4)forge(b);
  else entrance(b);
  if(counter||variant===3||variant===4||variant===9)hangingSign(b);
  light(b);
  if(variant!==4&&variant!==11&&!ice) {
    trail(b);
    if(variant===0||variant===3||variant===10)flowers(b);
  }
}
