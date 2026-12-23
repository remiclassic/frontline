import { socialFurniture } from './IronwildTavern';
import { hewn } from './Heroic';
import * as THREE from 'three/webgpu';
import { GeoAcc, release, UNIT } from '../world/Geo';
import { hash, quad, shade, transformSince, tri, type V3 } from '../render/creatures/Sculpt';

const oak=0x955030, honey=0xd48944, dark=0x452026, walnut=0x653123, brass=0xcd7732,
  gold=0xffcc70, cream=0xffedc3, wine=0xb42245, teal=0x136765, iron=0x2c2430;
const sides=[-1,1], pi=Math.PI, {sin,cos}=Math;
const flame=new THREE.Color(6,2.8,.54);

function rod(a:GeoAcc,p:V3,q:V3,width:number,color:number) {
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2];
  a.prim(UNIT.cyl6,p[0]+x/2,p[1]+y/2,p[2]+z/2,width,Math.hypot(x,y,z),width,color,
    Math.atan2(Math.hypot(x,z),y),Math.atan2(x,z));
}

// Soft contact shadows and amber light halos, each in one transparent draw.
class Pools {
  private pos:number[]=[];
  private tint:number[]=[];
  spot(x:number,y:number,z:number,rx:number,ry:number,opacity:number,vertical=false) {
    const point=(t:number,r:number)=>{
      this.pos.push(x+rx*cos(t)*r,y+(vertical?ry*sin(t)*r:0),z+(vertical?0:ry*sin(t)*r));
      this.tint.push(1,1,1,opacity*(1-r)**2);
    };
    for(let i=0;i<16;i++){
      const t=i*pi/8,u=t+pi/8;
      point(t,0);point(t,.33);point(u,.33);
      point(t,.33);point(t,1);point(u,1);
      point(t,.33);point(u,1);point(u,.33);
    }
  }
  mesh(glow:boolean) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.tint,4));
    return new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:glow?0xff7b1a:0x100814,
      vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,
      blending:glow?THREE.AdditiveBlending:THREE.NormalBlending}));
  }
}

// The cabin has its own light even on a wet night. Bake the falloff from
// the lamps, hearth and blue skylight once, without extra scene lights.
function bake(a:GeoAcc) {
  const lamps=[
    [1.2,.8,-3.94,2.7],[-4,2.24,-2.85,1.2],[-1.8,2.24,-2.85,1.2],
    [4.3,1.94,-3.91,1.75],[-3.8,2.45,1.65,1.7],[4.25,2.45,1.26,1.7],[0,2.92,.5,3],
  ];
  for(let i=0;i<a.pos.length;i+=3) {
    if(a.col[i]>1)continue; // pendant lamps and candle flames
    const x=a.pos[i],y=a.pos[i+1],z=a.pos[i+2],nx=a.nor[i],ny=a.nor[i+1],nz=a.nor[i+2];
    const sky=Math.max(0,.5+ny*.27+nz*.16-nx*.08);
    let light=0;
    for(const lamp of lamps) {
      const dx=lamp[0]-x,dy=lamp[1]-y,dz=lamp[2]-z,r2=dx*dx+dy*dy+dz*dz;
      light+=lamp[3]*Math.max(0,.14+(dx*nx+dy*ny+dz*nz)/Math.sqrt(.15+r2))/(.72+r2);
    }
    const edge=Math.max(0,Math.abs(x)-5,Math.abs(z)-4);
    const ambient=1-.42*Math.min(1,edge)*Math.max(0,1-y);
    a.col[i]*=(.14+sky*.37+light)*ambient;
    a.col[i+1]*=(.12+sky*.44+light*.72)*ambient;
    a.col[i+2]*=(.23+sky*.63+light*.38)*ambient;
  }
}

function candle(a:GeoAcc,glow:Pools,x:number,y:number,z:number) {
  a.prim(UNIT.cyl,x,y+.017,z,.154,.03,.154,brass);
  a.prim(UNIT.cyl,x,y+.088,z,.07,.147,.07,cream);
  a.prim(UNIT.ico,x,y+.197,z,.044,.095,.044,flame);
  glow.spot(x,y+.2,z+.035,.29,.38,.53,true);
}

function mug(a:GeoAcc,shadows:Pools,x:number,y:number,z:number,d=1) {
  shadows.spot(x,y+.002,z,.207,.194,.9);
  a.prim(UNIT.cyl,x,y+.111,z,.158,.221,.158,honey);
  for(const h of [.027,.169])a.prim(UNIT.cyl,x,y+h,z,.169,.025,.169,iron);
  for(const s of sides)a.box(x+.113*d,y+.107+.057*s,z,.106,.026,.028,brass);
  a.box(x+.16*d,y+.107,z,.027,.141,.032,brass);
  a.prim(UNIT.cyl,x,y+.217,z,.169,.045,.169,cream);
  for(let j=0;j<4;j++)a.prim(UNIT.ico,x+.044*cos(2*j),y+.239,z+.045*sin(2*j),.085,.06,.087,cream);
}

function acorn(a:GeoAcc,x:number,y:number,z:number,size:number) {
  a.prim(UNIT.ico1,x,y,z,.51*size,.65*size,.186*size,gold);
  a.prim(UNIT.ico1,x,y+.2*size,z+.03*size,.612*size,.34*size,.226*size,brass);
  rod(a,[x,y+.282*size,z],[x+.078*size,y+.463*size,z],.07*size,gold);
  for(const d of sides){
    for(let i=0;i<5;i++){
      const b=i*.13;
      a.prim(UNIT.ico,x+d*size*(.24+.18*sin(b*3)),y+size*(b-.29),z,
        .092*size,.205*size,.069*size,gold,0,0,d*(b-.3));
    }
  }
}

function windowBay(a:GeoAcc,x:number,z:number,yaw:number) {
  const start=a.vertexCount;
  // Moonlit panes, with the outlines of the distant firs behind the leading.
  a.box(0,2.24,.08,2.48,2.43,.12,dark);
  const from=a.vertexCount;
  quad(a,[-1.1,1.14,.155],[1.1,1.14,.155],[1.1,3.33,.155],[-1.1,3.33,.155],0xffffff);
  for(let i=from*3;i<a.pos.length;i+=3){
    const day=a.pos[i+1]<2;
    a.col[i]=day?.89:.051;a.col[i+1]=day?1.36:.225;a.col[i+2]=day?1.71:.55;
  }
  for(let k=0;k<12;k++) {
    const x=(k-5.5)*.18,height=.26+hash(k+50)*.91;
    for(let j=0;j<3;j++){
      const half=.128-j*.023,base=1.136+height*.22*j,h=1.14+height*(.51+j*.245);
      tri(a,[x-half,base,.164],[x+half,base,.164],[x,h,.164],0x2b4656);
    }
  }
  for(const s of sides){
    a.box(s*1.16,2.23,.164,.14,2.43,.126,oak);
    a.box(0,2.23+s*1.15,.17,2.61,.132,.24,honey);
  }
  for(let j=-3;j<4;j++)for(const s of sides) {
    const lo=Math.max(-1.1,-1.1+.55*j),hi=Math.min(1.1,1.1+.55*j);
    rod(a,[s*lo,2.24+lo-.55*j,.181],[s*hi,2.24+hi-.55*j,.181],.031,iron);
  }
  a.box(0,2.24,.203,.102,2.25,.132,walnut);
  a.box(0,2.24,.204,2.25,.099,.132,walnut);
  transformSince(a,start,new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0,z));
}

function bunting(a:GeoAcc){
  for(const s of sides)for(let i=0;i<11;i++) {
    const x=s*(i+.5)*.551,z=-2.99+.083*i;
    const h=(j:number)=>4.235-.526*sin(pi*j/11);
    const l=h(i),r=h(i+1),b=(l+r)/2-.588;
    rod(a,[x-.28*s,l,z-.043],[x+.28*s,r,z+.043],.026,honey);
    for(const [w,offset,color] of [[.251,0,gold],[.221,.009,[wine,teal,0xe18b2b][i%3]]]) {
      tri(a,[x-w,s>0?l:r,z-s*.04+offset],[x,b+offset*6,z+.043+offset],[x+w,s>0?r:l,z+s*.04+offset],color);
    }
    a.box(x,b+.386,z+.047,.131,.131,.018,gold,0,0,.785);
  }
}

function joinery(a:GeoAcc,glow:Pools) {
  a.box(0,-.13,0,13,.14,11,iron);
  a.box(0,4.81,0,13,.22,11,walnut);
  for(let i=0;i<36;i++) {
    const z=(i-17.5)*.3;
    for(let k=-2;k<=2;k++) {
      const x=k*3.1+.7*(i%2-.5);
      a.box(x,-.04,z,3.09,.08,.295,shade(oak,.83+hash(i*12+k)*.24));
      for(let j=0;j<3;j++) {
        const u=x+hash(i*7+k+j)*2.48-1.24,v=z+sin(i*k+j)*.095;
        tri(a,[u-.24,.001,v],[u+.11,.001,v+.007],[u+.29,.001,v],walnut);
      }
    }
  }
  for(const s of sides) {
    for(let j=0;j<18;j++) {
      const color=shade(walnut,.78+hash(j+6)*.25),y=.135+j*.266;
      a.box(0,y,5.53*s,13.2,.267,.28,color);
      a.box(6.53*s,y,0,.28,.267,11,color);
    }
    for(const z of [-3.18,.17,3.54])windowBay(a,s*6.39,z,-s*pi/2);
    for(const z of [-5.19,-1.55,1.87,5.18]) {
      const x=6.12*s;
      a.box(x,2.31,z,.36,4.7,.36,oak);
      for(const y of [.2,1,3.28,4.15])a.box(x,y,z,.41,.135,.411,brass);
      a.box(x-.68*s,3.79,z,.227,1.91,.241,oak,0,0,s*.86);
      if(s===1)a.box(0,4.39,z,12.74,.36,.351,oak);
    }
    a.box(0,.52,s*5.34,12.78,1.04,.14,dark);
    a.box(s*6.34,.52,0,.14,1.04,10.72,dark);
    a.box(0,.987,s*5.23,12.78,.11,.11,oak);
    a.box(s*6.23,.987,0,.11,.11,10.72,oak);
    for(let i=0;i<12;i++){
      const z=(i-5.5)*.878;
      a.box(s*6.25,.505,z,.072,.719,.718,walnut);
      a.box(s*6.211,.505,z,.015,.574,.573,dark);
      a.box(s*6.193,.505,z,.033,.15,.15,brass,pi/4);
    }
  }
  windowBay(a,4.33,-5.39,0);
  // Two strings of alternating guild colours over the bar and music corner.
  bunting(a);
  // Suspended brass hoops with individual candle cups.
  for(const [x,z,r,y] of [[-3.8,1.65,.563,2.72],[4.25,1.26,.563,2.72],[0,.5,.926,3.32]]) {
    rod(a,[x,4.77,z],[x,y+.821,z],.069,iron);
    for(let j=0;j<12;j++) {
      const p=j*pi/6,q=(j+1)*pi/6,u=x+r*cos(p),v=z+r*sin(p);
      rod(a,[u,y,v],[x+r*cos(q),y,z+r*sin(q)],.095,brass);
      if(j%3===0)rod(a,[u,y,v],[x,y+.821,z],.032,iron);
      if(j%2===0)candle(a,glow,u,y+.047,v);
    }
  }
}

function bar(a:GeoAcc,glow:Pools,shadows:Pools) {
  const x=-3.025;
  a.box(x,.478,-2.7,4.98,.956,.602,walnut);
  a.box(x,.956,-2.7,5.15,.148,.838,oak);
  a.box(x,.922,-2.274,5.15,.042,.02,gold);
  for(let j=0;j<5;j++){
    const u=x+(j-2)*.984;
    shadows.spot(u,.007,-2.57,1.62,1.08,.96);
    a.box(u,.494,-2.373,.896,.674,.068,honey);
    a.box(u,.494,-2.334,.819,.602,.028,oak);
    a.box(u,.494,-2.31,.307,.307,.036,walnut,0,0,.785);
    a.prim(UNIT.ico,u,.494,-2.277,.117,.117,.083,brass);
    if(j!==2)mug(a,shadows,u,1.031,-2.546,j%2?1:-1);
  }
  rod(a,[-5.53,.177,-2.18],[-.54,.177,-2.18],.065,brass);
  for(const s of sides){
    const u=x+2.301*s;
    rod(a,[u,.177,-2.42],[u,.177,-2.18],.064,brass);
    candle(a,glow,u,1.031,-2.798);
    // Brass pendant lights in glass cages.
    rod(a,[u,4.7,-2.69],[u,3.39,-2.69],.025,iron);
    a.prim(UNIT.cyl,u,3.16,-2.69,.226,.354,.226,flame);
    a.prim(UNIT.cone,u,3.432,-2.69,.535,.285,.535,brass);
    a.prim(UNIT.cyl,u,2.974,-2.69,.352,.081,.352,brass);
    glow.spot(u,3.16,-2.513,.592,.72,.46,true);
  }
  // Back bar: two rows of individually coloured bottles, flanked by tuns.
  a.box(x,1.51,-5.23,5.512,2.91,.215,dark);
  for(let j=0;j<3;j++){
    const y=1.058+j*.61;
    a.box(x,y,-4.94,5.514,.098,.59,oak);
    a.box(x,y+.02,-4.63,5.521,.018,.052,brass);
    if(j===2)break;
    for(let i=0;i<15;i++){
      const u=x+(i-7)*.202,v=-4.84+hash(i)*.106,b=y+.049;
      if(hash(i+53*j)>.89)continue;
      const tint=[0x347f57,0x972134,0x368894,0xc57026][(i+j*3)%4],h=.192+hash(i+21*j)*.123;
      a.prim(UNIT.cyl6,u,b+h/2,v,.133,h,.133,tint);
      a.prim(UNIT.cyl6,u,b+h*.51,v,.137,.095,.137,cream);
      a.prim(UNIT.cyl6,u,b+h+.069,v,.053,.142,.053,tint);
      a.prim(UNIT.cyl6,u,b+h+.141,v,.07,.042,.07,brass);
    }
  }
  for(const s of sides){
    const u=x+s*2.151;
    a.prim(UNIT.cyl16,u,1.691,-4.941,1.096,.69,1.096,oak,pi/2);
    a.prim(UNIT.cyl16,u,1.691,-4.568,1.108,.075,1.108,iron,pi/2);
    a.prim(UNIT.cyl16,u,1.691,-4.517,.978,.042,.978,honey,pi/2);
    a.prim(UNIT.cyl,u,1.45,-4.405,.111,.25,.111,brass,pi/2);
    a.prim(UNIT.cyl,u,1.45,-4.29,.075,.212,.075,gold);
    acorn(a,u,1.785,-4.486,.519);
    a.box(x+s*2.77,1.58,-4.951,.139,3.16,.675,walnut);
  }
  a.box(x,2.741,-4.907,5.667,.8,.408,walnut);
  a.box(x,2.741,-4.68,5.471,.617,.053,0x144547);
  for(const s of sides){
    a.box(x,2.741+s*.326,-4.632,5.594,.045,.094,brass);
    acorn(a,x+s*2.393,2.71,-4.624,.637);
  }
}

function lettering() {
  if(typeof document==='undefined')return;
  const board=document.createElement('canvas');
  board.width=1024;board.height=128;
  const ctx=board.getContext('2d');
  if(!ctx)return;
  ctx.font='bold 91px Georgia, serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.letterSpacing='6px';
  ctx.fillStyle='#ffdf93';
  ctx.fillText('THE COPPER ACORN',512,69,1004);
  const map=new THREE.CanvasTexture(board);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const material=new THREE.MeshBasicMaterial({map,alphaTest:.32});
  material.addEventListener('dispose',()=>map.dispose());
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.133,.517),material);
  sign.position.set(-3.025,2.741,-4.637);
  return sign;
}

function fireplace(a:GeoAcc,glow:Pools) {
  const x=1.2;
  a.box(x,2.35,-5.072,2.502,4.7,.612,0x503839);
  for(let j=0;j<8;j++)for(let i=0;i<4;i++){
    a.box(x+(i-1.5)*.622,2.09+j*.35,-4.751,.609,.332,.23,shade(0x85635a,.82+hash(j*4+i)*.27));
  }
  a.box(x,.708,-4.647,1.922,1.427,.43,0x311825);
  a.prim(UNIT.cyl16,x,.85,-4.609,1.82,.351,1.82,0x301422,pi/2);
  a.box(x,.109,-4.581,2.681,.218,1.361,0x987369);
  for(const s of sides){
    for(let i=0;i<3;i++)a.box(x+s*1.019,.325+i*.229,-4.49,.453,.219,.848,i%2?0x926451:0xa6755b);
    a.box(x+s*1.019,.905,-4.49,.537,.139,.936,0xd19b6b);
    candle(a,glow,x+s*.925,2.269,-4.185);
  }
  for(let i=0;i<13;i++){
    const t=(i+.5)*pi/13,u=x+1.034*cos(t),v=.969+.96*sin(t);
    a.box(u,v,-4.521,i===6?.576:.412,.251,i===6?1.059:.951,
      i===6?0xe1ba82:i%2?0xb68568:0x996c54,0,0,t);
  }
  a.box(x,2.15,-4.54,2.814,.237,.975,oak);
  a.box(x,2.095,-4.03,2.772,.048,.074,brass);
  a.prim(UNIT.cyl16,x,2.994,-4.581,1.398,.199,1.398,brass,pi/2);
  a.prim(UNIT.cyl16,x,2.994,-4.462,1.286,.084,1.286,0x63192f,pi/2);
  acorn(a,x,2.94,-4.414,1.18);
  for(let i=0;i<23;i++){
    const u=x+hash(i)*1.45-.725;
    a.prim(UNIT.ico,u,.283,-4.3+.267*hash(33+i),.224,.098,.207,i%3?0x441e24:0xff6d0e);
  }
  for(const s of sides) {
    rod(a,[x-.673,.361,-4.25],[x+.661,.38,-4.16+s*.134],.157,dark);
    a.prim(UNIT.cyl,x+s*.608,.446,-3.997,.059,.508,.059,iron);
    a.prim(UNIT.ico,x+s*.608,.729,-3.997,.113,.113,.113,brass);
  }
  rod(a,[x-.634,.433,-3.988],[x+.634,.433,-3.988],.043,iron);
  glow.spot(x,.759,-3.88,1.196,1.324,.956,true);
  glow.spot(x,.017,-3.94,1.92,1.927,.42);
}

function flames(index:number) {
  const a=new GeoAcc();
  for(let j=0;j<3;j++){
    const i=j*3+index,u=(i-4)*.142,h=(1.022-.131*Math.abs(i-4))*(.78+.3*hash(i));
    a.prim(UNIT.cone,u,h*.5,.01,.361,h,.277,new THREE.Color(4,.44,.021),.14,0,.154*cos(i));
    a.prim(UNIT.ico,u,.139,.083,.326,.431,.243,flame);
    a.prim(UNIT.cone,u,.27*h,.15,.219,.54*h,.185,flame,-.095,0,.133*sin(i));
    a.prim(UNIT.ico,u+.057,h+.063,.074,.03,.074,.03,flame);
  }
  return a.build();
}

function gameTable(a:GeoAcc,shadows:Pools,poker:boolean) {
  const x=poker?-3.8:4.25,z=poker?1.65:1.26,r=poker?1.23:.98;
  const disk=(y:number,w:number,h:number,tint:number)=>a.prim(UNIT.cyl16,x,y,z,w,h,w,tint);
  shadows.spot(x,.014,z,r*1.99,r*1.89,1);
  disk(.05,1.167,.099,walnut);
  disk(.12,.74,.079,brass);
  disk(.394,.513,.517,oak);
  disk(.652,r*1.793,.144,walnut);
  disk(.699,r*2,.123,honey);
  disk(.756,r*2.012,.027,brass);
  disk(.766,r*2,.048,walnut);
  disk(.784,r*2-.166,.018,gold);
  disk(.791,r*2-.195,.012,poker?teal:wine);
  for(let i=0;i<16;i++){
    const t=i*pi/8,d=r-.177;
    a.box(x+sin(t)*d,.799,z+cos(t)*d,.063,.002,.063,gold,0,t+.785);
  }
  for(const t of [-pi/2,pi/2,pi]){
    const u=x+sin(t)*(r+.38),v=z+cos(t)*(r+.38);
    shadows.spot(u,.014,v,.825,.808,.956);
    a.prim(UNIT.cyl,u,.057,v,.472,.106,.472,walnut);
    a.prim(UNIT.cyl,u,.246,v,.196,.412,.196,oak);
    a.prim(UNIT.cyl16,u,.363,v,.558,.073,.558,brass);
    a.prim(UNIT.cyl16,u,.427,v,.542,.066,.542,wine);
    for(let j=0;j<3;j++){
      const cx=x+sin(t+.142*j)*(r-.395),cz=z+cos(t+.142*j)*(r-.395);
      const chips=2+Math.floor(hash(5*j+t)*6);
      for(let k=0;k<chips;k++){
        a.prim(UNIT.cyl,cx,.806+.018*k,cz,.089,.017,.089,[honey,0xbd2740,cream][j]);
      }
    }
  }
  mug(a,shadows,x-r*.442,.799,z+r*.383);
  mug(a,shadows,x+r*.478,.799,z-r*.33,-1);
  if(poker)for(let i=0;i<5;i++){
    const u=x+(i-2)*.146;
    a.box(u,.803,z,.123,.008,.172,cream);
    a.box(u,.809,z,.048,.005,.048,i%2?iron:wine,0,.785);
    for(const s of sides)a.box(u+s*.043,.81,z+s*.065,.016,.004,.016,i%2?iron:wine,0,.785);
  } else for(const s of sides){
    const u=x+s*.166,v=z-.06*s;
    a.box(u,.882,v,.167,.167,.167,cream);
    a.prim(UNIT.cyl6,u,.968,v,.031,.006,.031,wine);
    for(const j of sides){
      a.prim(UNIT.cyl6,u+.043*j,.967,v+.043*j,.033,.006,.033,wine);
      if(s>0)a.prim(UNIT.cyl6,u-.043*j,.967,v+.043*j,.033,.006,.033,wine);
      a.prim(UNIT.cyl6,u+.042*j,.882,v+.086,.031,.006,.031,iron,pi/2);
    }
  }
}

const pianoX=4.33,keyWidth=.049;
function piano(a:GeoAcc,glow:Pools,shadows:Pools,ironwild=false) {
  const x=pianoX;
  shadows.spot(x,.006,-4.383,1.742,1.055,.87);
  shadows.spot(x,.006,-3.38,.837,.532,.75);
  a.box(x,.821,-4.494,1.921,1.62,.479,dark);
  a.box(x,.377,-4.25,1.812,.605,.094,oak);
  a.box(x,.36,-4.195,1.626,.498,.036,walnut);
  a.box(x,1.254,-4.236,1.889,.669,.119,walnut);
  a.prim(ironwild?hewn(0,3):UNIT.box,x,1.615,-4.415,2.027,.13,.671,oak);
  if(ironwild)for(const s of sides){
    a.prim(hewn(1,3),x+s*.925,.81,-4.33,.127,1.6,.38,oak);
    for(const h of [.13,.69,1.5])a.prim(hewn(1,1,true),x+s*.925,h,-4.33,.15,.075,.407,brass);
  }
  a.box(x,1.594,-4.072,1.981,.027,.041,gold);
  a.box(x,.736,-4.162,1.958,.094,.582,oak);
  a.box(x,.735,-3.867,1.889,.019,.039,brass);
  a.box(x,.81,-4.186,1.802,.116,.163,iron);
  for(let i=-14;i<22;i++){
    const u=x+(i-3.5)*keyWidth;
    if(i<0||i>7)a.box(u,.799,-3.984,keyWidth-.003,.036,.235,cream);
    if(i!==21&&(i+14)%7!==2&&(i+14)%7!==6)a.box(u+keyWidth/2,.83,-4.044,.03,.047,.139,iron);
  }
  for(const s of sides){
    const u=x+s*.909;
    a.box(u,.814,-4.134,.116,.137,.531,walnut);
    a.prim(UNIT.cyl,u,.365,-3.986,.113,.724,.113,oak);
    for(const y of [.09,.621])a.prim(UNIT.cyl,u,y,-3.986,.156,.123,.156,brass);
    a.box(u,1.242,-4.166,.086,.641,.071,honey);
    acorn(a,x+s*.635,1.204,-4.168,.438);
    candle(a,glow,x+s*.835,1.68,-4.266);
    a.box(x+.093*s,.071,-4.108,.044,.052,.269,gold);
    // Two pages of music on the brass ledge.
    const px=x+s*.184;
    a.box(px,1.248,-4.124,.354,.465,.029,cream);
    for(let j=0;j<3;j++) {
      const y=1.083+j*.136;
      for(let k=0;k<5;k++)a.box(px,y+k*.013,-4.107,.32,.003,.002,walnut);
      for(let k=0;k<6;k++){
        const u=px+(k-2.5)*.05,h=y+hash(k+j*12+s)*.049;
        a.prim(UNIT.ico,u,h,-4.103,.029,.023,.005,iron);
        a.box(u+.012,h+.027,-4.103,.005,.054,.004,iron);
      }
    }
    for(const d of sides)a.box(x+.382*s,.189,-3.419+d*.151,.069,.37,.069,oak);
    // Split the rear of the bench to leave a channel for the pianist's tail.
    a.box(x+.312*s,.372,-3.284,.283,.068,.152,brass);
    a.box(x+.312*s,.431,-3.284,.306,.058,.165,wine);
  }
  a.box(x,.969,-4.086,.873,.042,.185,honey);
  a.box(x,.372,-3.497,.907,.068,.276,brass);
  a.box(x,.431,-3.509,.932,.058,.286,wine);
}

function carpet(a:GeoAcc) {
  const z=1;
  const layer=(y:number,w:number,tint:number)=>a.box(0,y,z,w,.001,w,tint);
  layer(.003,4.304,0x782134);
  layer(.004,4.166,brass);
  layer(.005,4.086,0x1d4144);
  layer(.006,3.661,honey);
  layer(.007,3.593,0x83223c);
  for(let i=0;i<16;i++){
    const t=i*pi/8,base=i%2?1.09:1.571;
    const p=(d:number,k:number):V3=>[d*sin(t+k),.009,z+d*cos(t+k)];
    tri(a,p(.549,.187),p(.549,-.187),p(base,0),i%2?brass:honey);
    for(const s of sides){
      const u=(i-7.5)*.231;
      a.box(u,.009,z+s*1.932,.081,.001,.081,gold,0,pi/4);
      a.box(s*1.932,.009,z+u,.081,.001,.081,gold,0,pi/4);
      a.box(u,.003,z+s*2.204,.106,.002,.109,honey);
    }
  }
  a.prim(UNIT.cyl16,0,.01,z,1.162,.002,1.162,gold);
  a.prim(UNIT.cyl16,0,.012,z,1.073,.002,1.073,teal);
  const start=a.vertexCount;
  acorn(a,0,0,0,.912);
  transformSince(a,start,new THREE.Matrix4().makeRotationX(-pi/2).scale(new THREE.Vector3(1,1,.025)).setPosition(0,.017,z));
}

/** Local space, floor at zero, bar and instruments facing +Z. */
export class TavernRoom {
  readonly root=new THREE.Group();
  private fire:THREE.Mesh[]=[];
  private keys:THREE.Mesh<THREE.BoxGeometry,THREE.MeshBasicMaterial>[]=[];
  private note:THREE.Mesh;
  private lastNote=-1;
  private struck=-2;
  constructor(socialOnly=false){
    const a=new GeoAcc(),glow=new Pools(),shadows=new Pools();
    if(socialOnly){
      // Keep the animated keys, fingertip targets and bench in instrument space.
      this.root.rotation.y=-pi/2;
      this.root.position.set(.07,0,-1.43-pianoX);
      const decor=new GeoAcc();
      carpet(decor);
      transformSince(decor,0,new THREE.Matrix4().makeScale(.45,1,.45).setPosition(0,.026,-4.08));
      const start=decor.vertexCount;
      bunting(decor);
      transformSince(decor,start,new THREE.Matrix4().makeScale(.76,.91,1).setPosition(0,0,.5));
      const mesh=new THREE.Mesh(decor.build(),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
      this.root.updateMatrix();
      mesh.applyMatrix4(this.root.matrix.clone().invert());
      this.root.add(mesh);
    }else{
      joinery(a,glow);
      bar(a,glow,shadows);
      fireplace(a,glow);
      gameTable(a,shadows,true);
      gameTable(a,shadows,false);
      carpet(a);
    }
    piano(a,glow,shadows,socialOnly);
    bake(a);
    const material=new THREE.MeshBasicMaterial({vertexColors:true});
    this.root.name=socialOnly?socialFurniture.upright.id:'The Copper Acorn';
    this.root.add(new THREE.Mesh(a.build(),material),shadows.mesh(false),glow.mesh(true));
    const sign=socialOnly?undefined:lettering();
    if(sign)this.root.add(sign);
    for(let i=0;!socialOnly&&i<3;i++){
      const fire=new THREE.Mesh(flames(i),material);
      fire.position.set(1.2,.356,-4.257);
      this.fire.push(fire);
      this.root.add(fire);
    }
    const keyGeo=new THREE.BoxGeometry(keyWidth-.003,.036,.235);
    for(let i=0;i<8;i++){
      const key=new THREE.Mesh(keyGeo,new THREE.MeshBasicMaterial({color:cream}));
      key.position.set(pianoX+(i-3.5)*keyWidth,.799,-3.984);
      this.keys.push(key);
      this.root.add(key);
    }
    const note=new GeoAcc();
    // A copper outline keeps the floating note legible against the window.
    for(const offset of [0,.023]){
      const tint=offset?gold:dark,outline=offset?0:.027;
      note.prim(UNIT.ico1,0,0,offset,.128+outline,.087+outline,.038,tint,0,0,.45);
      note.box(.052,.107,offset,.021+outline,.238+outline,.025,tint);
      note.box(.104,.198,offset,.127+outline,.041+outline,.023,tint,0,0,-.432);
    }
    this.note=new THREE.Mesh(note.build(),material);
    this.note.visible=false;
    this.root.add(this.note);
  }
  tick(timeSeconds:number,pianoNote:number) {
    const t=timeSeconds;
    for(let i=0;i<this.fire.length;i++) {
      this.fire[i].scale.y=.87+.119*sin(7*t+i*2)+.09*sin(11*t-i);
      this.fire[i].rotation.z=.046*cos(6*t+i);
    }
    if(pianoNote!==this.lastNote){
      const prev=this.keys[this.lastNote],key=this.keys[pianoNote];
      if(prev){prev.position.y=.799;prev.material.color.set(cream);}
      if(key){
        key.position.y=.781;key.material.color.copy(flame);
        this.struck=t;
        this.note.position.x=pianoX+(pianoNote-3.5)*.153;
      }
      this.lastNote=pianoNote;
    }
    const age=t-this.struck;
    this.note.visible=t>0&&age>=0&&age<.83;
    if(this.note.visible){
      this.note.position.y=1.717+.49*age;
      this.note.position.z=-4.148;
      this.note.rotation.z=.22*sin(age*7);
      this.note.scale.setScalar(Math.min(1,(.83-age)*3));
    }
  }
  dispose() {
    this.root.removeFromParent();
    release(this.root);
    const owned=new Set<THREE.BufferGeometry|THREE.Material>();
    this.root.traverse(o=>{
      if(o instanceof THREE.Mesh){owned.add(o.geometry);owned.add(o.material);}
    });
    for(const item of owned)item.dispose();
  }
}
