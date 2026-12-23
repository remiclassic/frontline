import { markStreet } from '../render/StreetDetail';
import {reliefs} from './IronwildReliefs';
import {hewn,heroic,turned} from './Heroic';
import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { CULTURE } from '../render/creatures/Culture';
import { hash2 } from '../core/math';
import { Architecture, cutBlock, finish } from './IronwildArchitecture';

const oak=0x856044, heart=0x544035, dark=0x342a29, ink=0x201e26, iron=0x494651,
  steel=0xa4a3a4, brass=0xad7436, gold=0xe1a14b, red=CULTURE.nwc.primary;
const hot=new T.Color(1.82,.32,.036), lit=new T.Color(1.732,.975,.238);
const sides=[-1,1], pi=Math.PI;
type Paint=number|T.Color;

export const ironwildPalette={oak,heart,dark,ink,iron,steel,brass,gold,red,hot,lit};

// The caller owns the batch and local basis. A target getter lets animated
// fittings and static walls share dimensions, colors and primitive templates.
export function architectureKit(target:()=>GeoAcc){
  function surface(c:Paint){
    if(typeof c!=='number')return finish.plain;
    if(c===iron||c===ink)return finish.iron;
    if(c===brass||c===gold)return finish.brass;
    if(c===steel)return finish.steel;
    if(c===red||c===0x992128)return finish.cloth;
    if(c===0x725642||c===0x635249)return finish.plaster;
    if(c===0x654036||c===0x57362c)return finish.planks;
    if(c===0x502d27)return finish.leather;
    return finish.timber;
  }
  const b=(x:number,y:number,z:number,l:number,h:number,d:number,c:Paint,r=0,g=UNIT.box,rx=0,
           style:number=surface(c),band?:number)=>{
    const a=target();
    if(g===UNIT.box && Math.max(l,h,d)>1.32 && Math.min(l,h,d)>.18 && style===finish.timber){
      g=hewn(l>=h&&l>=d?0:h>=d?1:2,Math.round(x*13+y*17+z*29));
    }
    if(a instanceof Architecture)a.part(g,x,y,z,l,h,d,c,rx,r,style,band);
    else a.prim(g,x,y,z,l,h,d,c,rx,0,r);
  };
  function stone(x:number,y:number,z:number,l:number,h:number,d:number,seed:number){
    const k=hash2(seed,156,17);
    b(x,y,z,l,h,d,[0x948b87,0x79747a,0x908986,0x6c6871][Math.floor(k*4)],(k-.5)*.038,
      cutBlock(seed),0,finish.stone);
  }
  const rod=(x:number,y:number,X:number,Y:number,z:number,k:number,c:Paint)=>
    b((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),k,k,c,Math.atan2(Y-y,X-x));
  const disc=(x:number,y:number,z:number,d:number,t:number,c:Paint)=>
    b(x,y,z,d,t,d,c,0,d<.115?UNIT.ico:d>.86?UNIT.cyl16:UNIT.cyl,pi/2);
  function strap(x:number,y:number,z:number,l:number,h:number,d:number){
    const w=l*1.27,H=h*1.22,D=d+(d>.9?.17:d*.55);
    b(x,y,z,w,H,D,iron,0,hewn(1,0,true,w<.56));
    b(x,y,z+D*.475,w*.81,H*.7,.053,ink);
    for(const s of sides){
      b(x,y+s*H*.416,z,w*.96,H*.13,D*.97,steel);
      disc(x+s*w*.31,y,z+D*.5+.022,.113,.097,gold);
    }
  }
  function beam(x:number,y:number,z:number,l:number,h:number,d:number){
    const vertical=h>l,main=h>3.9||l>9;
    const k=main?heroic.massMultiplier:1.36;
    b(x,y,z,vertical?l*k:l,vertical?h:h*k,d*(d>1?1:heroic.structuralDepth),oak,0,
      hewn(vertical?1:0,Math.round(x*14+y*5+z*19)));
  }
  function hangingLamp(x:number,y:number,z:number){
    const batch=target(),glass=batch.col.length;
    turned(batch,'y',x,y,z,[[-.22,.104],[-.132,.176],[.155,.192],[.224,.145]],6,0xffcc66,pi/6);
    for(let j=glass;j<batch.col.length;j+=3){
      batch.col[j]=1.683;batch.col[j+1]=.786;batch.col[j+2]=.157;
    }
    for(let i=0;i<6;i++){
      const t=i*pi/3+pi/6;
      b(x+.184*Math.sin(t),y,z-.184*Math.cos(t),.038,.45,.038,iron);
    }
    for(const t of sides){
      b(x,y+t*.243,z,.424,.086,.424,iron,0,UNIT.cyl);
      b(x,y+t*.201,z,.395,.038,.395,brass,0,UNIT.cyl);

    }
    turned(target(),'y',x,y,z,[[.255,.26],[.304,.247],[.363,.144],[.449,.074]],6,brass,pi/6);
    turned(target(),'y',x,y,z,[[-.375,.053],[-.305,.139],[-.278,.217]],6,iron);
    b(x,y-.34,z,.167,.164,.167,brass,0,UNIT.ico);
    b(x,y+.49,z,.082,.137,.08,iron);
    b(x,y+.544,z-.163,.087,.082,.394,iron);
    disc(x,y+.544,z-.333,.183,.092,brass);
  }
  // The diamond panes share the same clipped lead pattern around the canted returns.
  function casement(width:number,h:number,leaded=true,cool=false){
    b(0,0,0,width+.224,h+.25,.226,dark);
    const cols=width>1?2:1;
    for(let j=0;j<cols;j++){
      const x=((j+.5)/cols-.5)*width;
      b(x,0,.127,width/cols-.027,h,.067,cool?(j?0x8288a1:0x777d97):j?new T.Color(1.806,.974,.273):lit);
      b(x,h*.332,.171,width/cols-.02,h*.272,.022,cool?0x535979:new T.Color(1.588,.707,.124));
    }
    for(const s of sides){
      b(s*(width+.126)/2,0,.131,.161,h+.297,.271,heart,0,hewn(1,s));
      b(0,s*(h+.151)/2,.104,width+.446,.192,.448,oak,0,hewn(0,s+3));
      disc(s*(width+.113)/2,-h/2,.285,.082,.064,gold);
      if(leaded){
        const pitch=width/Math.max(1,Math.round(width/.62));
        for(let j=-4;j<=4;j++){
          const c=j*pitch,lo=Math.max(-width/2,-h/2-c),hi=Math.min(width/2,h/2-c);
          if(hi-lo>.02)rod(lo,s*(lo+c),hi,s*(hi+c),.191,.032,dark);
        }
      }
    }
    b(0,h*.192,.225,width,.064,.081,heart);
    if(cols>1||!leaded)b(0,0,.222,.064,h,.079,heart);
  }

  function windowBay(x:number,y:number,z:number){
    b(x,y,z,.99,1.12,.19,dark);
    b(x,y,z+.072,.81,.93,.08,lit);
    b(x,y+.389,z+.146,.813,.142,.02,new T.Color(1.45,.647,.095));
    b(x,y-.405,z+.146,.817,.102,.02,new T.Color(1.68,.752,.108));
    b(x,y,z+.16,.076,1,.08,heart);
    b(x,y+.1,z+.16,.86,.074,.08,heart);
    for(const t of sides)b(x+t*.427,y,z+.168,.051,.971,.056,brass);
    for(const s of sides){
      b(x+s*.565,y,z+.163,.255,1.12,.374,oak,0,hewn(1,s+4));
      for(const t of sides)b(x+s*.565,y+t*.33,z+.19,.2,.062,.06,iron);
      b(x,y+s*.57,z+.09,1.46,.195,.55,s<0?oak:iron);
    }
  }
  // A continuous under-roof keeps the silhouette closed after slates drop out.
  function roof(half:number,peak:number,slope:number,front:number,back:number,rows:number,seed=0,profile:boolean|'gable'|'cross'|'awning'|'store'|'dormer'=false){
    const teal=!!profile,small=profile==='awning',cross=profile==='cross'||profile==='store',indigo=profile==='store'||profile==='dormer';
    const colors=indigo?[0x303453,0x404064,0x383957,0x36355b,0x494766]:small?[0x962433,0x812432,0xb6373b,0x722537,0x98293a]:teal?[0x26505c,0x326777,0x386279,0x244759,0x457583]:[0x39495b,0x475768,0x516173,0x38455a,0x566579];
    const depth=front-back,mid=(front+back)/2,angle=Math.atan(slope),step=half/rows;
    const n=Math.ceil(depth/.76),pitch=depth/n;
    for(const s of sides){
      const r=-s*angle;
      b(s*half/2,peak-half*slope/2,mid,half/Math.cos(r),.36,depth,0x34465d,r,UNIT.box,0,finish.roof,0);
      for(let i=0;i<rows;i++){
        const shift=i%2*.5;
        for(let j=0;j<n+shift;j++){
          const k=hash2(i+23,j+11,rows+s+seed),u=(i+.51)*step;
          const edge=(m:number)=>Math.max(0,Math.min(n,m-shift+.083*(hash2(m,i,12)-.5)));
          const left=edge(j)*pitch,right=edge(j+1)*pitch;
          b(s*u,peak-u*slope+.263+k*.092,front-(left+right)*.5+(j===0?k*.183:0),
            step/Math.cos(r)+.127+k*.084,.147+k*.06,right-left-.008,
            colors[Math.floor(k*4.99)],
            r-s*(.086+k*.104),cutBlock(i*17+j+seed,true),(k-.5)*.078,teal?finish.roof:finish.slate,1);
        }
      }
      for(const z of half<4&&!cross?[front]:[front,back]){
        b(s*half/2,peak-half*slope/2,z,half/Math.cos(r)+.36,.685,.46,dark,r);
        b(s*half/2,peak-half*slope/2+.064,z+.09,half/Math.cos(r)+.36,.544,.592,oak,r,hewn(0,seed+s));
        b(s*half/2,peak-half*slope/2+ .32,z+.091,half/Math.cos(r)+.295,.081,.61,gold,r);
        for(const q of indigo?[.95]:small?[.94]:teal?[.56,.958]:[.16,.72,.97]){
          b(s*half*q,peak-half*q*slope+.05,z+.135,.577,.896,.874,teal||q===.72?brass:iron,r,reliefs.buckle);
          for(const t of sides){
            const u=half*q+t*.108;
            disc(s*u,peak-u*slope+.05,z+.586,.137,.149,teal?iron:gold);
          }
        }
      }
      // The courses curl over the front timber instead of ending flush.
      for(let i=0;i<rows;i++){
        const k=hash2(i,s,54),u=(i+.505)*step;
        b(s*u,peak-u*slope+.392+.053*k,front+.14+k*.046,
          step/Math.cos(r)+.067,.121+k*.054,.62+k*.095,indigo?0x3d4064:small?0xa12e39:teal?0x36677a:0x475572,
          r-s*(.064+.105*k),reliefs.shakes[(i+seed+(s+1))%3],.117+.069*k,teal?finish.roof:finish.slate,1);
      }
      b(s*half,peak-half*slope-.09,mid,.38,.43,depth,heart);
      if(half>5){
        // Flatter bell-cast skirt returning over the side windows.
        const y=peak-half*slope,lip=half+.328;
        b(s*(half-.19),y-.216,mid,1.248,.164,depth+.23,dark,-s*.195);
        for(let i=0;i<n;i++){
          const k=hash2(i,s,18);
          b(s*(half-.19),y-.076+k*.051,front-(i+.5)*pitch,1.23+k*.079,.172,pitch+.025,
            teal?colors[i%5]:i%3?0x465674:0x354662,-s*.168,cutBlock(i,true),0,teal?finish.roof:finish.slate,1);
        }
        b(s*lip,y-.395,mid,.24,.286,depth+.21,heart,0,hewn(2,s));
        for(const z of [front+.115,back-.115]){
          b(s*(half-.164),y-.161,z,1.392,.391,.35,oak,-s*.173,hewn(0,s));
          b(s*lip,y-.266,z,.316,.482,.449,brass,-s*.173,hewn(0,0,true));
        }
      }
      for(let j=0;j<n;j++){
        const x=half-.31;
        if(profile==='cross'&&s<0&&Math.abs(front-(j+.5)*pitch)<3.06)continue;
        b(s*x,peak-x*slope-.398,front-(j+.5)*pitch,1.16,.315,.338,heart,r);
      }
    }
    b(0,peak+.17,mid,.58,.591,depth+.61,heart);
    for(let j=0;j<=n;j+=2)b(0,peak+.19,front-j*pitch,.693,.703,.226,brass);
    if(teal&&half<4&&profile!=='gable')return;
    b(0,peak+.604,front+.232,.993,1.259,.891,gold,0,reliefs.crown);
    b(0,peak+.098,front+.324,.86,.78,.478,ink,0,reliefs.socket);
    b(0,peak+.088,front+.451,.717,.667,.363,brass,0,reliefs.socket);
    disc(0,peak+.07,front+.655,.171,.168,iron);
  }
  function arch(x:number,y:number,z:number,r:number,depth:number){
    for(let j=0;j<11;j++){
      const theta=(j+.5)*pi/11;
      b(x+r*Math.cos(theta),y+r*Math.sin(theta),z,r*.278,j===5?.528:.395,depth,
        j%2?0x847577:0x655967,theta-pi/2,cutBlock(31+j),0,finish.stone);
    }
    for(const side of sides)for(let i=0;i<3;i++)stone(x+side*r,y-.145-i*.283,z,.306,.281,depth,9+i);
  }
  function garden(x:number,y:number,z:number,width:number,count:number,trailing=false){
    b(x,y,z,width,.213,.45,oak,0,hewn(0,count));
    for(const s of sides)b(x+s*width*.398,y-.068,z,.12,.326,.487,brass);
    const first=target().vertexCount;
    for(let j=0;j<count;j++){
      const k=hash2(j,count,x>0?15:21),u=x+width*((j+.5)/count-.5),v=y+.167+.221*k+.052*Math.sin(7*j);
      b(u,y+.163,z+.172,.371,.317,.36,0x445528,0,UNIT.ico,0,finish.plain,1);
      for(let n=0;n<6;n++){
        const r=hash2(j,n,x>0?count:count+1),d=n<2?-.326*r:.066;
        b(u+.167*Math.sin(4*n),v+d-.095,z+.159+r*.103,.205,.279+.244*r,.139,
          [0x445e1c,0x7a9125,0x2b431b][n%3],r*2-1,UNIT.ico,0,finish.plain,1);
      }
      for(let t=0;t<5;t++){
        const angle=t*1.257;
        b(u+.083*Math.sin(angle),v+.079*Math.cos(angle),z+.29+.042*k,.189,.176,.162,
          [0xffb2bf,0xe76691,0xffdec2,0xf480ab][j%4],angle,UNIT.ico,0,finish.plain,t<2?1:2);
      }
      disc(u,v,z+.354,.089,.069,0xffda81);
      if(trailing&&j%3===1){
        for(let t=0;t<4+Math.round(k*3);t++){
          const r=Math.sin(t*.93+j);
          b(u+.087*r,y+.172-.106*t,z+.301,.042,.187,.04,0x465920,r*.58,UNIT.box,0,finish.plain,2);
          b(u+.087*r+.066*(t%2?1:-1),y+.112-.106*t,z+.327,.16,.224,.076,
            t%2?0x7d9625:0x4b7825,t%2?.88:-.93,UNIT.ico,0,finish.plain,1);
        }
      }
    }
    if(trailing)markStreet(target(),first,'flower',y-.65,.051);
  }
  return {casement,garden,b,rod,disc,strap,beam,stone,windowBay,roof,arch,hangingLamp};
}
