import {dressNormals,finishRange,falloff,ironwildBrushV1 as brush} from '../IronwildBrushV1';
import {Architecture,finish,cutBlock} from '../IronwildArchitecture';
import {architectureKit} from '../IronwildKit';
import {carving} from './FoxCarving';
import {ferrule} from '../IronwildArtisan';
import {hewn} from '../Heroic';
import {markStreet} from '../../render/StreetDetail';
import {loft,quad,shade,type V3} from '../../render/creatures/Sculpt';
import {UNIT,type GeoAcc} from '../../world/Geo';
import {fox,beam,oak,cedar,brass,gold,both,flowerBox,standard,walnut,iron} from './InnArt';
import {FLOOR} from './InnPlan';

// Flat centre band with rolled upper and lower edges. The stepped
// shoulder catches a cool highlight even in the shadow of a balcony.
function strap(shell:GeoAcc,x:number,y:number,z:number,width:number,depth:number){
  const profile=[[.37,.5],[-.37,.5],[-.5,.336],[-.5,-.34],[-.37,-.5],[.37,-.5],[.5,-.34],[.5,.336]];
  const bands=[[-.117,.92],[-.083,1],[.076,.992],[.111,.911]];
  loft(shell,bands.map(([h,scale])=>profile.map(([u,v]):V3=>
    [x+width*u*scale,y+h+.006*Math.sin(x+u*7+v),z+depth*v*scale])),
    (_,n)=>n.y>.34?0xf2c481:n.y<-.34?0x573c2b:0xa17a48);
  for(const sign of both)shell.prim(UNIT.cyl6,x+sign*width*.238,y,z+depth*.496,.084,.048,.084,0xeab976,Math.PI/2);
}

// Sweep a chamfered section along the grain. Ends bury in the post
// and lintel, so no internal end caps or overlapping segment joints.
function knee(a:Architecture,x:number,y:number,z:number,side:number,reach:number,drop:number,weight:number){
  const first=a.vertexCount;
  const rings:V3[][]=[];
  const steps=weight<1?3:6;
  const bend=weight<1?.67:weight>1.2?.12:.32;
  for(let j=0;j<=steps;j++){
    const t=j/steps,q=1-t;
    const u=.12+reach*(bend*t+(1-bend)*t*t),v=.19+drop*(bend*q+(1-bend)*q*q);
    const dx=reach*(bend+2*(1-bend)*t),dy=drop*(bend+2*(1-bend)*q),len=Math.hypot(dx,dy);
    const w=weight*(.162+.124*(2*t-1)**2),d=weight*(.21+.064*q);
    rings.push([[1,.66],[.68,1],[-.68,1],[-1,.66],[-1,-.66],[-.68,-1],[.68,-1],[1,-.66]]
      .map(([h,k]):V3=>[x+side*(u-h*w*dy/len),y-v+h*w*dx/len,z+k*d]));
  }
  loft(a,rings,(_,n)=>n.y<-.68?beam:n.z>.72?0xb17540:n.z>.28?0xd99b51:0x624733);
  dressNormals(a,first);
  finishRange(a,first,'timber',brush);
  for(let i=3*first;i<a.pos.length;i+=3){
    const u=Math.abs(a.pos[i]-x),v=y-a.pos[i+1];
    const shade=1-.33*falloff(u,.65)-.29*falloff(v,.49)+.064*a.nor[i+2];
    for(let k=0;k<3;k++)a.col[i+k]*=shade;
  }
  a.tierSince(first,0);
}

// All sizes in gallery-local metres. The inner edge stays behind the guard.
export function arcade(shell:GeoAcc){
  const a=new Architecture(true),{b,disc}=architectureKit(()=>a);

  const posts=[-12,-7.85,-3.89,0,3.53,6.98,10];
  // The centre oriel is carried by the two portal posts. Flank brackets
  // remain behind it. The original continuous guard is on the walk line.
  for(const [j,x] of posts.entries()){
    const corner=j===0||j===6,portal=j===2||j===4,main=corner||portal;
    const width=corner?.987:portal?.91:x===0?.596:.514;
    const depth=corner?.897:portal?.91:.512;
    const baseZ=corner?6.25:portal?6.393:6.038;
    if(x){
      // Unmapped local stone keeps the artisan trim's violet pigment off
      // these shaded feet. Only the major piers have a separate capstone.
      const span=width+(main?.398:.305);
      const stoneStart=shell.vertexCount;
      shell.prim(cutBlock(j+6),x,main?.358:.315,baseZ,span,main?.776:.653,main?1.163:.794,0x958978);
      if(main){
        shell.box(x,.706,baseZ,span-.21,.105,.948,0x665e53);
        shell.prim(cutBlock(j+2),x,.861,baseZ,span-.168,.391,1.056,0xad9f8b);
      }
      for(let i=stoneStart*3;i<shell.pos.length;i+=3){
        const h=shell.pos[i+1],n=shell.nor[i+1];
        const tone=(n>.31?1.19:1)-.23*Math.max(0,1-Math.abs(h-.675)/.136);
        for(let k=0;k<3;k++)shell.col[i+k]*=tone;
      }
    }
    for(let i=x?1:2;i<=3;i++){
      const y=FLOOR*i,z=baseZ+.045*(i-1);
      const first=shell.vertexCount;
      // Plain structural surfaces share the existing lamplit shell. Keep
      // textile movement and the painted fittings in the Ironwild batch.
      shell.prim(carving(corner?'pier':portal?'portal':'mullion'),x,y-1.8,z,width,3.654,depth,
        main?0x895936:0x714a32);
      for(let k=3*first;k<shell.pos.length;k+=3){
        const band=shell.nor[k+2]>.3&&shell.nor[k+2]<.94?1.37:1;
        const grain=.988+.068*Math.sin(14*(shell.pos[k]-x)+shell.pos[k+1]*1.76+j);
        const f=grain*band*(1-.32*Math.max(0,1-Math.abs(shell.pos[k+1]-y+.47)/.65));
        for(let t=0;t<3;t++)shell.col[k+t]*=f;
      }
      if(main){
        strap(shell,x,y-1.22,z,width+.024,depth+.07);
        if(i===1)shell.prim(ferrule(),x,1.027,z,width+.06,.139,depth+.085,portal?brass:0x413a30);
      }
      for(const side of both){
        const next=posts[j+side];
        if(next===undefined)continue;
        const gateway=i===1&&next===0;
        const span=Math.abs(x-next);
        const reach=gateway?span*.774:portal&&next===0?span*.604:corner?span*.53:main?span*.428:span*.313;
        knee(a,x,y,z,side,reach,gateway?1.42:corner?1.56:portal?1.22:.895,
          gateway?1.34:corner?1.17:portal?1.05:.757);
      }
    }
  }
  for(let i=1;i<=3;i++){
    const y=i*FLOOR,z=6.039+.066*i;
    // Interrupted belt course with projecting shoulders and long through-tenons.
    for(const [left,right,front] of [[-12.44,-3.85,z],[-4.328,3.958,z+.575],[3.51,10.456,z]]){
      const centre=(left+right)/2,span=right-left,projecting=front>z;
      shell.prim(carving('girder'),centre,y-.209,front,span,projecting?.719:.512,projecting?1.173:.683,0x8b5e3c);
      b(centre,y+.019,front+(projecting?.442:.216),span+.063,.119,.36,oak,0,hewn(0,i,false,true),0,finish.timber,0);
      if(projecting)b(centre,y-.492,front+.36,span-.14,.146,.483,beam,0,hewn(0,i,false,true),0,finish.timber,0);
    }
    for(const x of [-12,-3.89,3.53,10]){
      const corner=Math.abs(x)>9,end=z+(corner?.614:.734);
      b(x,y-.213,z+.12,corner?.968:.847,.623,2*(end-z-.12),cedar,0,hewn(2,i),0,finish.timber,0);
      // The girder projects past the posts. Its shoe and pins sit on
      // the actual end grain, clear of the broad centre fascia.
      const face=corner?end:Math.max(end,z+1.178);
      const shoe=shell.vertexCount;
      shell.prim(ferrule(),x,y-.228,face,.926,.389,.149,brass);
      finishRange(shell,shoe,'brass',brush);
      for(const sign of both)disc(x+sign*.256,y-.227,face+.082,.106,.063,0xffc465);
    }
    if(i<3)for(const x of i===2?[5.26,-5.91]:[-9.63,-2.07,8.52]){
      const front=Math.abs(x)<3?7.226:6.38;
      const width=x<-8?3.068:x<0?2.309:2.69;
      const start=a.vertexCount;
      a.prim(hewn(0,4,false,true),x,y+.736,front,width,.367,.55,cedar);
      a.tierSince(start,0);
      const leaves=a.vertexCount;
      flowerBox(a,x,y+.59,front,width,true);
      markStreet(a,leaves,'flower',y+.89,.047);
      a.tierSince(leaves,1);
    }
  }
  for(const x of [-7.85,6.98,.2]){
    const start=a.vertexCount,w=x===.2?2.26:1.62,y=x===.2?13.87:7.13;
    standard(a,x,y,x===.2?8.19:6.88,w);
    a.banner(start,x,y,w);a.tierSince(start,0);
  }
  for(const center of [-5.52,5.52]){
    const start=a.vertexCount;
    for(let i=0;i<9;i++){
      const x=center+(i-4)*.661,c=i%2?0xffe8b3:0x39734c;
      // IronwildCloth canopy convention: sag across the bay, a separate
      // tension ripple per breadth and a rounded turn at the sewn hem.
      const p=(u:number,t:number,drop=0):V3=>{
        const ripple=Math.cos(Math.PI*u)*(1+.087*Math.sin(1.7*i)),tension=Math.cos((i+u-4)*.43);
        const sag=(.181+.078*tension)*Math.sin(Math.PI*t);
        return [x+.661*u,3.54-.79*t-sag-drop-.044*ripple*t,
          6.1+3.49*t+.055*ripple*t+.036*Math.sin(drop*9)];
      };
      for(let k=0;k<4;k++){
        const l=k/4,r=(k+1)/4;
        for(const u of [-.5,-.25,0,.25]){
          const pigment=shade(c,(.938+.117*Math.cos((u+.2)*Math.PI*2))*(.79+.27*Math.sin((k+.25)*.51)));
          quad(a,p(u,l),p(u,r),p(u+.25,r),p(u+.25,l),pigment);
        }
        quad(a,p(.5,l,.064),p(.5,r,.064),p(-.5,r,.064),p(-.5,l,.064),i%2?0xbca17b:0x324934);
        if(!i||i===8){
          const u=i?.5:-.5;
          const q=[p(u,l),p(u,r),p(u,r,.064),p(u,l,.064)];
          if(i)q.reverse();
          quad(a,q[0],q[1],q[2],q[3],c);
        }
      }
      for(let k=0;k<4;k++){
        const u=k/4-.5,v=u+.25,h=(n:number)=>.167+.14*Math.cos(Math.PI*n);
        const panel=(l:number,r:number,L:number,R:number,color:number)=>{
          const q=[p(u,1,l),p(u,1,L),p(v,1,R),p(v,1,r)];
          quad(a,q[0],q[1],q[2],q[3],color);
          quad(a,q[3],q[2],q[1],q[0],color);
        };
        panel(0,0,.042,.042,shade(c,.695));
        panel(.042,.042,h(u),h(v),shade(c,.91+.13*Math.sin(k*.98)));
        panel(h(u),h(v),h(u)+.041,h(v)+.041,0xd5ae69);
      }
    }
    dressNormals(a,start,.956);
    finishRange(a,start,'canvas',brush);
    a.weave(start,center,2.2);markStreet(a,start,'cloth',3.52,.035);a.tierSince(start,0);
    b(center,2.684,9.49,6.04,.148,.127,beam,0,hewn(0,3),0,finish.timber,0);
  }
  // The sign's lettering stays in the inn-wide type atlas.
  const signStart=a.vertexCount;
  b(0,3.42,7.04,5.76,1.21,.406,cedar,0,hewn(0,1),0,finish.timber,0);
  for(const s of both){
    b(2.81*s,3.42,7.04,.856,.862,.398,cedar,Math.PI/4,ferrule(),0,finish.timber,0);
    b(2.81*s,3.42,7.27,.646,.646,.135,brass,Math.PI/4,ferrule());
    disc(2.84*s,3.42,7.366,.157,.118,gold);
    b(1.14*s,4.132,7.045,2.38,.31,.331,cedar,-s*.297,hewn(0,1));
    b(1.14*s,4.232,7.216,2.38,.094,.093,brass,-s*.297);
    b(s*2.27,3.55,6.773,.221,.25,1.074,beam,0,hewn(2,1));
  }
  disc(0,4.279,7.06,1.41,.344,brass);disc(0,4.279,7.234,1.272,.14,walnut);
  const crest=a.vertexCount;
  fox(a,0,4.279,7.331,1.172);a.tierSince(crest,0);
  for(let j=signStart;j<a.vertexCount;j++)a.pos[j*3+2]+=.467;
  // Contact under lintels and returns.
  for(let i=0;i<a.vertexCount;i++){
    const h=a.pos[3*i+1],phase=h%FLOOR;
    const shade=1-.32*Math.max(0,1-h/.46)-.23*Math.max(0,1-Math.abs(phase-2.99)/.42);
    for(let k=0;k<3;k++)a.col[3*i+k]*=shade;
  }
  a.indirect((_x,y,z)=>z>6?.224+.242*Math.max(0,1-Math.abs(y%FLOOR-2.8)):.049);
  const mesh=a.mesh();mesh.name='Golden Fox · carved galleries';
  return mesh;
}
