import {Color} from 'three/webgpu';
import {mulberry32} from '../core/math';
import type {V3} from '../render/creatures/Sculpt';
import {frostBridges,frostBuildings,frostWalks} from './Frostfall';
import {frostLantern,stationClock} from './FrostfallArchitecture';
import {Art,type Band,type StreetBatch,type StreetSheet} from './FrostSceneArt';
import {MAT_METAL} from './Colliders';
import {UNIT} from './Geo';
import type {FrostWorks} from './FrostfallWorks';

const signs=[-1,1];
const iron=0x273341,gold=0xb4864f,soot=0x232632,snow=0xe0eaf0,oxblood=0x8e4336;
const light=new Color(2.71,1.36,.45);
type Axis=(u:number,y:number,v:number)=>V3;

function basis(x:number,z:number,across:boolean):Axis{
  return across?(u,y,v)=>[x+u,y,z+v]:(u,y,v)=>[x-v,y,z+u];
}

/** The top row stays threaded onto its arm. Increase lateral movement
 * toward the hem, where the last few folds of canvas pull apart. */
function banner(f:StreetBatch,p:Axis,x:number,y:number,z:number,w:number,h:number,id:Art,s:number){
  const n=5,m=3;
  function point(i:number,j:number){
    const u=i/n,t=j/m,flutter=Math.sin(13*u+1.41*t+x);
    return p(x+s*((u-.5)*w+t*t*.27),y-h*t-.048*Math.sin(Math.PI*u),
      z+s*(.04+.18*t+.28*t*t+.087*flutter*(t+.32)));
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)
    f.quad(id,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),0,
      i%2?1.28:1.49,i/n,j/m,(i+1)/n,(j+1)/m);
}

/** Sagging wire ribbon viewed from both sides. The second face is
 * horizontal, so it remains visible from directly underneath. */
function lead(f:StreetBatch,a:V3,b:V3,sag:number,size:number,band:Band,slack=0){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1;
  const nx=dz/len,nz=-dx/len,segments=len<8?5:9;
  function point(i:number,vertical:number,lateral:number):V3{
    const t=i/segments,d=4*t*(1-t);
    const sway=d*slack+size*lateral;
    return [a[0]+dx*t+nx*sway,a[1]+(b[1]-a[1])*t-sag*d+size*vertical,a[2]+dz*t+nz*sway];
  }
  for(let i=0;i<segments;i++){
    f.quad(Art.Rust,point(i,1,0),point(i+1,1,0),point(i+1,0,0),point(i,0,0),band,.18);
    if(band===0)f.quad(Art.Rust,point(i,.5,-.5),point(i+1,.5,-.5),point(i+1,.5,.5),point(i,.5,.5),1,.18);
  }
}

function suspension(city:FrostWorks,sheet:StreetSheet){
  const rng=mulberry32(3186);
  for(const b of [...frostBridges,...frostWalks]){
    const {x,z,w,d}=b,across='across' in b&&b.across;
    const a=city.acc(x,z),f=sheet.at(x,z),p=basis(x,z,across);
    const y='floor' in b?b.y:8+4*b.a.levels;
    const h=y>15?1.34:.86,width=across?w:d,span=across?d:w,n=Math.ceil(width/2.48);
    const mark=x< -184?Art.Wings:z< -88?Art.Beacon:Art.Star;
    for(const sign of signs){
      const face=sign*(span/2+.101),top=y-.31;
      // Web plates and rivets hang beneath the actual traversable deck.
      // Never overlap the rail where a player can lean out and aim.
      for(let i=0;i<n;i++){
        const u=width*(i/n-.5),v=u+width/n;
        f.quad(Art.Girder,p(u,top,face),p(v,top,face),p(v,top-h,face),p(u,top-h,face),0,1.22);
        if(rng()>.39)f.quad(Art.Ice,p(u,y-.085,face+.068*sign),p(v,y-.085,face+.068*sign),
          p(v,y-.77,face+.068*sign),p(u,y-.77,face+.068*sign),1,1.61);
      }
      a.box(...p(0,top-h,face),across?width:.18,.142,across?.18:width,iron);
      if(y>15){
        for(const t of signs){
          const u=t*width*.3;
          banner(f,p,u,y-.18,face+sign*.14,1.91,3.24+rng()*1.23,mark,sign);
          a.box(...p(u,y-.137,face+sign*.16),across?2.3:.22,.13,across?.22:2.3,gold);
          a.box(...p(u,y-.059,face+sign*.16),across?2.33:.26,.067,across?.26:2.33,snow);
        }
        lead(f,p(-width*.5,top,face),p(width*.5,top,face),1.98,.073,1,.31);
        a.box(...p(0,top-h-.084,face),across?1.73:.097,.083,across?.097:1.73,light);
      }
    }
  }
}

function feeders(city:FrostWorks,sheet:StreetSheet){
  const rnd=mulberry32(11553);
  for(const b of frostBuildings){
    for(const across of [true,false]){
      const next=frostBuildings.find(o=>across?o.z===b.z&&o.x>b.x&&o.x-b.x<=50:o.x===b.x&&o.z-b.z===50);
      if(!next)continue;
      const half=across?b.w*.5:b.d*.5,end=across?next.w*.5:next.d*.5;
      const off=across?-6-rnd()*1.69:4.31+rnd()*3.93;
      const p=basis(b.x,b.z,across),distance=across?next.x-b.x:next.z-b.z;
      const h1=8+4*Math.min(b.levels,across?3:2)-.49;
      const h2=8+4*Math.min(next.levels,across?3:2)-.52;
      // Small bracket and two climbing ceramic insulators on each wall.
      const l=p(half+.48,h1,off),r=p(distance-end-.48,h2,off);
      const f=sheet.at((l[0]+r[0])*.5,(l[2]+r[2])*.5);
      for(const [u,y,v] of [l,r]){
        const a=city.acc(u,v);
        a.box(u,y,v,across?1.19:.18,.237,across?.18:1.19,iron);
        a.box(u,y+.237,v,.245,.307,.245,gold);
      }
      const sag=Math.min(h1,h2)<13?1.18:2.18+rnd()*1.52;
      lead(f,l,r,sag,.073,0,.28);
      lead(f,p(half+.48,h1+.34,off),p(distance-end-.48,h2+.34,off),sag*.73,.036,1,.64);
      lead(f,l,r,sag*1.28,.043,1,-.32);
      if(Math.min(h1,h2)>15){
        const m=(distance-end+half)/2,h=(h1+h2)*.5-sag+.018,v=off+.28;
        const [x,_,z]=p(m,h,v);
        const a=city.acc(x,z);
        a.prim(UNIT.ico,x,h-.51,z,.33,.396,.33,light);
        a.box(x,h-.12,z,.073,.36,.073,iron);
        a.prim(UNIT.cone4,x,h-.29,z,.58,.23,.58,iron);
        if(rnd()<.44)lead(f,l,p(m,h,v),1.89,.057,2,-.16);
      }
    }
  }
}

/** Cast standards built into station parapets and the backs of curbs.
 * Keep the embroidered markers beside the sightline through each gate. */
function standards(city:FrostWorks,sheet:StreetSheet){
  const rows:[number,number,boolean,number,number,Art][]=[
    [0,-75.6,true,4.81,9.08,Art.Star],[0,-114.9,true,4.81,9.08,Art.Beacon],
    [0,72.2,true,4.81,9.08,Art.Star],[0,-224.9,true,4.81,9.08,Art.Beacon],
    [21.1,50,false,7.58,8.07,Art.Star],[-31.6,50,false,7.58,8.07,Art.Star],
    [50,-110.1,true,7.47,8.07,Art.Beacon],[-50,-164,true,7.52,8.07,Art.Beacon],
    [-244,58,true,7.51,8.07,Art.Wings],
  ];
  for(const [x,z,across,r,base,mark] of rows){
    const p=basis(x,z,across),a=city.acc(x,z),f=sheet.at(x,z);
    const top=base+(base>9?5.72:6.59);
    if(across && base>9 && mark===Art.Star)stationClock(a,x,top,z);
    for(const s of signs){
      const [u,,v]=p(r*s,0,0),arm=(r-1.37)*s,side=across?1:-1;
      a.prim(UNIT.cyl6,u,(base+top)/2,v,.262,top-base,.262,iron);
      a.prim(UNIT.cyl6,u,base+.52,v,.52,1.06,.52,iron);
      for(const h of [base+.31,base+1.09,top-.21,top+.18])a.prim(UNIT.cyl6,u,h,v,.441,.146,.441,gold);
      a.prim(UNIT.ico,u,top+.44,v,.37,.69,.37,iron);
      if(base<9)city.col.addCyl(u,v,.22,8,top,MAT_METAL);
      a.box(...p(arm,top,0),across?3.41:.15,.17,across?.15:3.41,iron);
      a.box(...p(arm,top+.096,0),across?3.41:.17,.072,across?.17:3.41,snow);
      a.box(...p((r-.47)*s,top-.47,0),across?1.56:.13,.117,across?.13:1.56,oxblood,across?0:s*.78,0,across?-s*.78:0);
      banner(f,p,(r-1.18)*s,top-.19,0,1.75,s===1?3.54:4.06,mark,side);
      const lamp=(r-2.73)*s;
      frostLantern(a,...p(lamp,top,0),1.17);
      // Brass cage fitted to the glowing glass, visible from underneath.
      for(const dy of [.86,1.19])
        a.prim(UNIT.cyl6,...p(lamp,top-dy,0),.674,.041,.674,soot);
      for(let i=0;i<6;i++){
        const q=i*Math.PI/3;
        a.box(...p(lamp+.315*Math.sin(q),top-1.02,.315*Math.cos(q)),.038,.73,.038,soot);
      }
      a.prim(UNIT.ico,...p(lamp,top-1.642,0),.163,.284,.163,gold);
      a.box(...p((r-1.18)*s,top-.189,0),across?1.964:.11,.089,across?.11:1.964,gold);
      if(base<9){
        const size=s===1?1.2:1.72;
        a.prim(UNIT.ico,u,8.11,v,size,.64,1.21,snow);
      }
    }
    lead(f,p(-r,top+.17,0),p(r,top+.17,0),.49,.05,1);
  }
  // Follow the outer edge of the rail cutting, linking the old brackets.
  for(const s of signs){
    const u=s*4.81,f=sheet.at(u,-94);
    for(const [slack,sag] of [[-.31,1.23],[.22,2.07],[.04,.58]]){
      lead(f,[u,14.97,-75.6],[u,15.91,-98],sag,.046,1,slack);
      lead(f,[u,15.91,-98],[u,14.97,-114.9],sag,.052,1,slack);
    }
  }
}

export function overhead(city:FrostWorks,sheet:StreetSheet){
  suspension(city,sheet);
  feeders(city,sheet);
  standards(city,sheet);
}
