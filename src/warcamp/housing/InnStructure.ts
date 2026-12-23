import {dressNormals,falloff} from '../IronwildBrushV1';
import {carving} from './FoxCarving';
import {tri,quad,loft,type V3} from '../../render/creatures/Sculpt';
import {hewn} from '../Heroic';
import {shingle} from '../IronwildArtisan';
import {cutBlock} from '../IronwildArchitecture';
import { GeoAcc, UNIT } from '../../world/Geo';
import { stampFurniture } from './Furniture';
import { FLOOR, DIRECTORIES, ROOMS } from './InnPlan';
import { InnArt, beam, oak, cedar, brass, gold, slate, linen, red, green, wine, glass, stone, both, pi, planks, rail, flowerBox, landscape, hangingIvy } from './InnArt';

const roof=3*FLOOR;
const half=FLOOR/2;
const H=FLOOR-.21;

/** The two flights meet on a full-width turn. The collider footprints
 * share their edges with the treads. A .18 rise allows for the character's
 * .34 m horizontal radius even at the leading edge of the next step. */
function stair(b:InnArt,a:GeoAcc,level:number){
  const y=FLOOR*level;
  const rise=half/10,run=.4;
  for(const k of [0,1]){
    const x=-11+2*k;
    for(let i=0;i<10;i++){
      const z=k?(i+.5)*run:4-(i+.5)*run,top=y+k*half+(i+1)*rise;
      a.prim(hewn(0,i,false,true),x,top-.112,z,2,.215,run,cedar);
      a.box(x,top-.044,z,2,.088,run+.042,i%2?oak:0xb87d4a);
      a.box(x,top-.029,z+(k?-1:1)*.214,1.875,.049,.02,brass);
      if(!level)a.box(x,(top-.145)/2,z,1.98,top-.145,run,cedar);
      b.block(x,level?top-.219:0,z,2,level?.219:top,run);
      if(i%2===0){
        a.box(x+(k?-1:1)*.919,top+.47,z,.074,.951,.112,beam);
        a.box(x+(k?-1:1)*.919,top+.755,z,.094,.08,.132,brass);
      }
    }
    for(const s of both){
      const u=x+s*.919;
      a.prim(hewn(2,k),u,y+k*half+.701,2,.149,.264,4.387,beam,Math.atan2(k?-half:half,4));
      a.prim(hewn(2,k),u,y+k*half+1.894,2,.18,.173,4.422,oak,Math.atan2(k?-half:half,4));
    }
  }
  a.box(-10,y+half-.11,-1,4,.22,2,cedar);
  b.block(-10,y+half-.22,-1,4,.22,2);
  b.block(-10,y,2,.222,FLOOR,4);
  a.prim(hewn(1,2),-10,y+half,3.91,.23,FLOOR,.25,beam);
  a.prim(hewn(1,4),-10,y+half,.054,.219,FLOOR,.239,beam);
  for(const z of [3.91,.054])for(const h of [.19,1.91,3.436])a.box(-10,y+h,z,.248,.073,.263,brass);
  b.lamp(a,-10,y+half+2.14,-1.609,.76);
  a.box(-10,y+half+2.48,-1.774,.08,.081,.551,beam);
  b.sign(a,-10,y+half+1.584,-1.851,1.984,.351,[['Rooms  201 · 202   →','Rooms  301 · 302   →','Roof garden   →'][level]]);
  landscape(a,-11.819,y+2.46,2,1.472,pi/2,level===1);
  for(const s of both){
    a.box(-10+1.643*s,y+half,-1.86,.177,FLOOR,.21,beam);
    a.box(-10+1.637*s,y+half+1.04,-1.85,.194,.136,.269,brass);
  }
}

export function structure(b:InnArt,a:GeoAcc,detail:GeoAcc){
  // Masonry plinth under the large ground floor. All three upper halls
  // have the same footprint, leaving a real hole behind the stair landing.
  a.box(-1,-.185,1.5,22,.252,17,stone);
  planks(detail,-1,0,1.5,22,17);
  b.block(-1,-.294,1.5,22,.294,17);
  for(let i=0;i<14;i++)a.prim(cutBlock(i),-12+(i+.5)*22/14,-.144,10,1.579,.28,.283,i%2?stone:0x877c6e);
  for(let i=-1;i<=1;i++)a.prim(cutBlock(i+2,false,true),1.532*i,-.183,10.277,1.532,.114,.551,0xb3a795);
  b.block(0,-.24,10.277,4.6,.114,.551);
  a.box(-10,roof/2,-2.07,4,roof,.192,linen);
  a.box(-12,roof/2,-.5,.24,roof,13,linen);
  a.box(-10,roof/2,-7,4,roof,.32,linen);
  a.box(-8,roof/2,1,.24,roof,6,linen);
  // Lath panels close off the space under the first risers only.
  a.box(-11,.803,-1,2,1.61,2,cedar);
  b.block(-11,0,-1,2,half,2);
  b.block(-10,0,-4.57,4,roof,5.22);
  b.block(-12,0,-.5,.23,roof,13);
  b.block(-8,0,1,.24,roof,6);
  for(let i=0;i<3;i++){
    stair(b,detail,i);
    const y=FLOOR*(i+1);
    const right=i===2?-6:10;
    for(const [left,r,z,d] of [[-12,right,5,2],[-8,right,3,2]]){
      const x=(left+r)/2,w=r-left;
      a.box(x,y-.136,z,w,.151,d,beam);
      planks(detail,x,y,z,w,d);
      b.block(x,y-.21,z,w,.21,d);
    }
    const directory=DIRECTORIES[i];
    const {x,z}=directory;
    b.sign(detail,x,directory.y+1.508,z,1.405,1.691,
      [['DIRECTORY','Golden Fox Inn','II    201 · 202','III   301 · 302','IV   Roof garden'],
       ['SECOND FLOOR','201   ·   202','Recruit’s Quarters','Orchard Apartment'],
       ['THIRD FLOOR','301   ·   302','Officer’s Residence','Crown Suite']][i]);
    for(const side of both)detail.box(x+side*.609,directory.y+.491,z-.075,.116,.982,.117,beam);
    b.block(x,directory.y,z,1.48,2.43,.244);
    if(i===2)continue;
    // Crimson stair runners with double-woven edging and a diamond at each landing.
    detail.box(.755,y+.012,3.927,16.879,.023,1.278,i?green:wine);
    for(const t of both){
      detail.box(.755,y+.026,3.927+t*.576,16.78,.006,.031,gold);
      detail.box(.755,y+.026,3.927+t*.524,16.78,.006,.022,brass);
    }
    for(let j=-3;j<=4;j++){
      detail.box(2*j,y+.027,3.927,.343,.007,.343,gold,0,pi/4);
      detail.box(2*j,y+.032,3.927,.237,.007,.237,i?green:red,0,pi/4);
    }
    for(const [l,r] of [[-12,-7.85],[-7.85,-3.89],[-3.89,0],[0,3.53],[3.53,6.98],[6.98,10]]){
      rail(a,(l+r)/2,y,5.94,r-l-.15);
      if(l===0||r===0){
        // Return the projecting sill to the guard without moving its collider.
        a.prim(carving('rail'),(l+r)/2,y+.092,6.566,r-l,.17,1.136,oak);
        for(const sign of both)a.prim(hewn(2,2,false,true),(l+r)/2+sign*1.04,y-.282,6.666,.236,.371,1.443,beam);
      }
    }
    if(i===0)for(const x of [-2.87,-1.24])
      a.prim(hewn(2,3,false,true),x,y+.49,6.599,.099,.148,1.385,beam);
    // A reading ledge below and a tea tray above. Both project out over
    // the guard so they leave the passage and all four door triggers clear.
    const shelfX=i?-1.917:1.83;
    detail.prim(carving('rail'),shelfX,y+1.119,6.157,1.238,.095,.661,oak);
    for(const side of both)detail.prim(hewn(2,2,false,true),shelfX+side*.423,y+.916,6.153,.106,.123,.632,beam,-.566);
    stampFurniture(detail,i?'teapot':'books',shelfX-.167,y+1.167,6.172,i?.16:-.193);
    stampFurniture(detail,'candle',shelfX+.331,y+1.167,6.178);
    const drape=i?1.49:-5.816;
    detail.box(drape,y+.808,6.088,1.104,.591,.054,i?wine:green);
    detail.box(drape,y+1.09,5.983,1.104,.051,.254,i?wine:green);
    for(const sign of both)detail.box(drape+sign*.441,y+.807,6.122,.042,.591,.012,0xc59a57);
    detail.box(drape,y+.837,6.128,.211,.211,.014,0xc59a57,0,0,pi/4);
    detail.box(drape,y+.837,6.139,.129,.129,.014,i?wine:green,0,0,pi/4);
    rail(a,9.92,y,4,3.9,true);
    b.block(-1,y,5.94,22,1.106,.205);
    b.block(9.92,y,4,.197,1.106,4);
    for(const u of i?[-6.15,2.592,8.664]:[-6.537,1.914,7.78]){
      landscape(detail,u,y+1.796,2.226,u<0?1.505:1.127,0,i===1?u>0:u<0);
    }
    for(const u of [-7.736,-1.547,1.019,9.733]){
      detail.box(u,y+1.681,2.214,.154,3.369,.127,beam);
      detail.box(u,y+.79,2.214,.169,.064,.168,brass);
    }
    for(const r of ROOMS.filter(r=>r.y===y))for(const s of both){
      const width=r.w/2-1.012,u=r.x+s*(1.012+width/2);
      const n=Math.ceil(width/.61);
      for(let j=0;j<n;j++){
        detail.box(u+width*((j+.5)/n-.5),y+.365,2.182,width/n-.02,.71,.066,j%2?cedar:oak);
      }
      detail.box(u,y+.743,2.219,width,.081,.084,beam);
    }
    stampFurniture(detail,'plant',9.271,y,2.86);
    b.block(9.271,y,2.86,.527,.78,.527);
  }
  // Ground-floor walls, panelling and framing.
  for(const [x,z,w,d] of [[1,-7,18,.28],[10,-.5,.28,13],[-8,-4.5,.26,5]]){
    a.box(x,H/2,z,w,H,d,linen);
    a.box(x,.469,z,w+.103,.937,d+.107,cedar);
    a.box(x,.979,z,w+.15,.092,d+.151,beam);
    b.block(x,0,z,w,H,d);
  }
  for(const u of [-12,-7.85,-3.89,0,3.53,6.98,10]){
    const start=u===0?FLOOR:0;
    b.block(u,start,5.93,.275,roof-start,.285);
    if(u&&u!==-12){
      const front=u===3.53||u===-3.89?7.381:6.816;
      a.box(u,3.012,front-.348,.108,.107,.834,beam);
      b.lamp(a,u,2.598,front,.917);
    }
  }
  for(const y of [FLOOR,FLOOR*2,roof]){
    a.box(-1,y-.19,5.97,22.38,.35,.49,beam);
    a.box(10,y-.164,-.5,.392,.344,13.451,beam);
    for(const x of [-12,-8,10]){
      a.box(x,y-.159,-.59,.379,.321,13.113,beam);
    }
    for(const x of [-6,-2,2,6,9.42]){
      detail.box(x,y-.278,-.48,.178,.181,12.95,beam);
      if(x!==9.42){
        const gallery=y>FLOOR;
        const u=gallery?(x===6?5.28:x===-6?-5.88:x):x;
        const v=gallery?5.57:4;
        detail.box(u,y-.435,v,.056,.32,.056,brass);
        b.lamp(detail,u,y-.864,v,gallery?1.024:.846);
        if(y>FLOOR){
          detail.box(x,y-.449,-2,.042,.311,.042,brass);
          b.lamp(detail,x,y-.761,-2,.84);
        }
      }
    }
    for(const z of [-6.965,-3.754,-.454,2]){
      for(const s of both){
        const x=s<0?-12.125:10.125;
        a.prim(hewn(1,4,false,true),x,y-1.8,z,.247,3.64,.313,beam);
        if(z!==2)a.box(x,y-1.8,z+1.497,.163,4.474,.173,cedar,.775);
      }
    }
  }
  for(const x of [-5.52,5.52]){
    for(const s of both){
      const u=x+s*2.532;
      a.prim(hewn(1,3),u,1.344,9.412,.311,2.688,.321,beam);
      a.prim(cutBlock(3),u,.254,9.412,.602,.508,.595,stone);
      a.box(u,.528,9.412,.393,.119,.401,brass);
      a.prim(hewn(2,2),u,2.337,9.068,.154,.168,.971,cedar,.77);
      b.block(u,0,9.412,.154,2.693,.154);
      a.prim(hewn(2,3),u,2.837,7.766,.157,.147,3.61,beam,.21);
      b.lamp(a,u,2.118,9.552,.766);
    }
  }
  // The flower troughs sit on the two projecting portal shoulders.
  // Leave the lettering and the line of sight down the aisle clear.
  for(const side of both){
    const x=side*3.531;
    a.prim(carving('rail'),x,3.516,7.29,1.243,.158,.91,beam);
    flowerBox(a,x,3.57,7.48,1.113);
    a.box(0,3.42+side*.507,7.812,5.51,.07,.081,gold);
  }
  b.sign(a,0,3.42,7.749,5.417,.94,['THE GOLDEN FOX INN']);
  b.sign(detail,-9.983,2.847,4.147,3.09,.367,['RESIDENCES   ↑']);
  detail.box(-10,3.129,4.13,4,.231,.215,beam);
  // The entrance and both stair flights remain clear below the lintel.
  b.block(-10,2.586,4.147,3.19,.601,.213);
}

// The underlay closes the underside. Reserve the full artisan bell profile
// for exposed eaves, with a clipped, pitched lip on each field tile.
// Field courses hide the back of the previous tile. Only dress the
// exposed lip and the short returns. Full bell cuts finish the last row.
function tileLip(side:number){
  const g=new GeoAcc();
  const rim=[[-.5,-.489],[.36,-.499],[.5,-.38],[.486,.416],[.421,.494],[-.5,.496]];
  for(let i=0;i<rim.length;i++){
    const [x,z]=rim[i],[u,v]=rim[(i+1)%rim.length];
    const top:V3=[x*side,.39+x*.22,z],next:V3=[u*side,.39+u*.22,v];
    tri(g,[0,.533,0],side>0?next:top,side>0?top:next,0xffffff);
    if(i===5)continue;
    const a=side>0?top:next,b=side>0?next:top;
    quad(g,a,b,[b[0],-.454,b[2]],[a[0],-.454,a[2]],0xffffff);
  }
  dressNormals(g,0,.88);
  return g.build();
}
const fieldTiles=[tileLip(-1),tileLip(1)];
function ridge(a:GeoAcc,tiles:GeoAcc,x:number,y:number,z:number,w:number,h:number,d:number,across=false){
  const yaw=across?pi/2:0,ux=across?0:1,uz=across?-1:0;
  const half=w/2,hero=!across&&w>4;
  const sag=across?.153:hero?.286:.106,kick=across?.064:hero?.097:.035;
  const length=Math.hypot(half,h),rows=Math.ceil(length/.813);
  // One section curve for the plaster, roof bed, bargeboard and slate.
  // A gentle hollow at mid-slope runs out into an upturned bell at the eave.
  const height=(t:number)=>y+h*(1-t)-4*sag*t*(1-t)+kick*t**4;
  const angle=(t:number)=>Math.atan2(-h-4*sag*(1-2*t)+4*kick*t**3,half);
  const end=1+(hero?.435:across?.37:.232)/half;
  const stations=hero?9:across?7:5;
  for(const side of both){
    const point=(t:number,v:number,rise=0):V3=>[
      x+side*ux*half*t-uz*v,height(t)+rise,z+side*uz*half*t+ux*v];
    const deck:V3[][]=[],front:V3[][]=[],back:V3[][]=[];
    for(let i=0;i<=stations;i++){
      const t=i/stations*end,lip=d/2+.349;
      deck.push([point(t,-lip,.052),point(t,lip,.052),point(t,lip,-.159),point(t,-lip,-.159)]);
      const r=(hero?.323:across?.284:.234)*(1+.137*Math.cos(pi*2*t));
      for(const sign of both){
        const v=sign*(lip+.033),depth=hero?.261:.211;
        const ring=[[.67,1],[-.64,1],[-1,.66],[-1,-.74],[-.62,-1],[.69,-1],[1,-.6],[1,.63]];
        (sign>0?front:back).push(ring.map(([u,k])=>point(t+u*r*Math.sin(-angle(t))/half,v+k*depth,u*r*Math.cos(angle(t)))));
      }
    }
    loft(a,deck,slate,{capEnd:true});
    for(const strip of [front,back]){
      loft(a,strip,(_,n)=>n.y<-.46?0x422317:n.y>.24?0xc08a4c:0x85502e,{capEnd:true});
    }
    // Carved reveal follows the rake, nested just inside its chamfer.
    if(!across){
      const groove:V3[][]=[];
      for(let i=0;i<=stations;i++){
        const t=end*i/stations,drop=hero?.152:.106;
        groove.push([[0,0],[.036,.042],[.076,0],[.035,-.035]].map(([u,v])=>
          point(t,d/2+.384+(hero?.26:.21)+v,-drop+u)));
      }
      loft(a,groove,(_,n)=>n.y>0?0xd09a54:0x67381b);
    }
    // The infill shares the curved seam. Opposite faces have opposite winding.
    for(const sign of both){
      const v=sign*d/2;
      for(let j=0;j<stations;j++){
        const t=j/stations,T=(j+1)/stations;
        const A=point(t,v),B=point(T,v);
        const base:V3=[x-uz*v,y,z+ux*v];
        tri(a,base,side===sign?B:A,side===sign?A:B,linen,.91-.16*t);
      }
      const last=point(1,v),foot:V3=[last[0],y,last[2]],base:V3=[x-uz*v,y,z+ux*v];
      tri(a,base,side===sign?foot:last,side===sign?last:foot,linen);
    }
    const count=Math.ceil((d+.635)/1.184);
    for(let j=0;j<rows;j++){
      const t=end*(j+.5)/rows,pitch=angle(t),lift=.157+.054*t*t;
      const rowSize=half*end/rows/Math.cos(pitch);
      for(let k=0;k<count+j%2;k++){
        const l=Math.max(0,k-.5*(j%2)),r=Math.min(count,k+1-.5*(j%2));
        const edge=((l+r)/2/count-.5)*(d+.635);
        const [X,Y,Z]=point(t-lift*Math.sin(pitch)/half,edge,lift*Math.cos(pitch)+.013*Math.sin(k*13+j));
        const first=tiles.vertexCount;
        tiles.prim(j===rows-1?shingle(2,side):fieldTiles[side>0?1:0],X,Y,Z,
          rowSize+.168,.211,(r-l)*(d+.635)/count-.009,
          [0x385d53,0x62907a,0x527e72,0x32524c,0x466d61][(j*3+k*7)%5],0,yaw,side*pitch);
        for(let b=3*first;b<tiles.pos.length;b+=3){
          const along=((tiles.pos[b]-X)*ux+(tiles.pos[b+2]-Z)*uz)*side;
          const f=along/rowSize,up=tiles.nor[b+1];
          const shade=(.96+.19*f-.29*falloff(f+.44,.34)+.12*falloff(f-.35,.24))*
            (.82+.25*Math.max(0,up));
          if(j<rows-1&&f>.28)tiles.pos[b+1]+=.014*Math.sin(11*k+j*4+side);
          for(let c=0;c<3;c++)tiles.col[b+c]*=shade;
        }
      }
    }
    for(const sign of both)for(const t of across?[.978]:[.072,end-.066]){
      const [X,Y,Z]=point(t,sign*(d/2+.384));
      a.prim(hewn(0,1,true,true),X,Y,Z,.291,hero?.803:across?.64:.577,hero?.616:.506,
        t<.2?gold:brass,0,yaw,side*angle(t));
    }
    if(across)for(let i=0;i<12;i++){
      const u=x+(i-5.5)*1.36;
      if(side<0&&Math.abs(u-.2)<3.61)continue;
      a.prim(hewn(2,i,false,true),u,y-.023,z+uz*side*(half-.241),.234,.247,1.674,oak,-side*.367);
    }
    const [X,Y,Z]=point(1,0,-.123);
    a.prim(hewn(2,3),X,Y,Z,.285,.322,d+1.054,cedar,0,yaw);
  }
  a.prim(shingle(3),x,y+h+.114,z,.676,.507,d+1.19,0x4d806e,0,yaw);
  if(!across){
    a.prim(hewn(2,2,true,true),x,y+h+.096,z+d/2+.498,.501,.504,.457,brass,0,0,pi/4);
    a.prim(UNIT.cyl6,x,y+h+.093,z+d/2+.748,.19,.106,.19,0x806342,pi/2);
  }
}

export function rooftop(b:InnArt,a:GeoAcc,tiles=new GeoAcc()){
  const y=roof;
  // The rear loggia roof belongs to the shell and is hidden along with
  // the attic when rotating the apartment cutaway.
  a.box(1,y-.413,-8.385,18.326,.218,2.992,beam);
  b.block(1,y-.528,-8.385,18.319,.286,2.991);
  a.box(1,y-.601,-9.519,18.355,.241,.218,cedar);
  for(let j=0;j<19;j++){
    const x=1+(j-9)*.981;
    a.box(x,y-.205,-8.389,.963,.22,3.155,slate,-.085);
    a.box(x,y-.374,-9.933,.98,.151,.134,oak);
  }
  for(const x of [-7.916,-4.81,-2.206,1,4.206,6.81,9.916]){
    for(const s of both){
      if((x< -7&&s<0)||(x>9&&s>0))continue;
      a.box(x+s*.319,y-.931,-9.522,.105,.916,.102,cedar,0,0,-s*pi/4);
    }
  }
  for(const [x,z,w,d] of [[2,-.5,16,13],[-7,-2.5,2,9],[-10,-4.5,4,5]]){
    a.box(x,y-.113,z,w,.219,d,beam);
    b.block(x,y-.21,z,w,.21,d);
  }
  planks(a,-10,y,-4.5,4,5);planks(a,-7,y,-2.5,2,9);
  // Guard the stair opening on all three exposed sides. Leave the last
  // flight clear from the south so a visitor can reach the garden on foot.
  for(const [x,z,len,side] of [[-10,-2.09,3.965,0],[-7.964,.989,6.103,1],[-10.995,4.061,1.849,0]]){
    rail(a,x,y,z,len,!!side);
    b.block(x,y,z,side?.144:len,1.072,side?len:.144);
  }
  for(const [x,z,len,side] of [[-11.931,-.5,13,1],[-9,-6.919,6,0],[-9,5.939,6,0]]){
    rail(a,x,y,z,len,!!side);
    b.block(x,y,z,side?.173:len,1.079,side?len:.173);
  }
  // Keep the pitched attic sealed, including the lower edge of the eaves.
  b.block(-5.81,y,-.5,.506,4.05,13.658);
  ridge(a,tiles,2.18,y+.121,-.5,13.78,3.296,15.657,true);
  a.box(2.18,y+.036,-.5,15.695,.253,13.656,cedar);
  // Cross gable and pair of smaller illuminated dormers.
  ridge(a,tiles,.2,y+.05,5.176,8.256,3.774,4.329);
  a.box(.2,y+1.488,7.375,.209,2.864,.185,beam);
  for(const s of both){
    a.box(.2+1.075*s,y+.991,7.356,.145,2.034,.139,cedar);
    a.box(.2+1.889*s,y+.737,7.355,.124,2.014,.141,cedar,0,0,s*.71);
  }

  for(const x of [5.033,8.371]){
    a.box(x,y+1.08,4.913,1.852,2.124,2.061,cedar);
    for(const row of both)for(const col of both){
      const start=a.vertexCount;
      a.box(x+.301*col,y+1.321+.297*row,5.959,.594,.589,.091,glass);
      for(let k=start*3;k<a.col.length;k+=3){
        a.col[k]=1.84+.21*row+.054*col;
        a.col[k+1]=.55+.192*row+.065*col;
      }
    }
    a.box(x,y+1.321,6.022,.112,1.217,.083,beam);
    a.box(x,y+1.321,6.022,1.245,.094,.083,beam);
    for(const side of both){
      a.prim(hewn(1,4),x+side*.694,y+1.32,6.071,.248,1.64,.307,beam);
      a.prim(hewn(0,1),x,y+1.321+side*.683,6.094,1.82,.231,.421,oak);
      a.prim(hewn(1,2),x+side*.53,y+.467,6.089,.209,.592,.226,beam,.48);
    }
    ridge(a,tiles,x,y+2.012,4.75,2.14,x<6?1.27:1.04,2.46);
  }
  a.box(4.22,y+2.842,-2.794,1.227,4.651,1.422,stone);
  a.box(4.22,y+4.943,-2.794,1.482,.281,1.645,linen);
  for(const t of both)a.prim(UNIT.cyl,4.22+t*.32,y+5.321,-2.794,.502,.641,.502,cedar);

  stampFurniture(a,'bench',-6.7,y,-2,-pi/2,1);
  // A padded back stays behind the existing seat transform.
  a.prim(hewn(2,3,false,true),-6.468,y+.662,-2,.122,.468,1.549,green);
  for(const q of both)a.box(-6.477,y+.666,-2+q*.661,.154,.463,.067,0xc49b58);
  a.prim(hewn(2,1,false,true),-6.465,y+.928,-2,.143,.097,1.621,oak);
  b.block(-6.7,y,-2,.599,.46,1.631);
  // The end of the existing planter doubles as a small garden tea shelf.
  a.prim(carving('girder'),-9,y+.23,-6.411,4.953,.463,.511,beam);
  flowerBox(a,-9.529,y+.423,-6.411,3.86);
  a.prim(carving('rail'),-7.069,y+.521,-6.411,1.021,.13,.552,oak);
  stampFurniture(a,'teapot',-7.08,y+.586,-6.411);
  stampFurniture(a,'books',-6.719,y+.586,-6.421,.197);
  for(const z of [-3.216,-5.426])hangingIvy(a,-11.469,y+2.773,z,7,pi/2);
  flowerBox(a,-9,y,5.623,5.229);
  b.block(-9,y,-6.411,4.916,.506,.512);
  b.block(-9,y,5.623,5.229,.461,.512);
  b.sign(a,-9.888,y+1.488,-6.326,2.697,.421,['FOXGLOVE GARDEN']);
  for(const x of [-11.621,-6.482]){
    for(const z of [-6.48,-2.448]){
      a.prim(hewn(1,3),x,y+1.422,z,.23,2.844,.23,beam);
      b.block(x,y,z,.15,2.848,.151);
      b.lamp(a,x,y+2.173,z+.177,.713);
    }
    a.prim(hewn(2,2),x,y+2.797,-4.521,.29,.24,4.742,oak);
    hangingIvy(a,x,y+2.716,-2.366,8);
    hangingIvy(a,x,y+2.716,-5.195,5);
    flowerBox(a,x,y+2.817,-2.548,1.097);
  }
  for(const u of [-11.62,-6.48])for(const v of [-6.48,-2.448])
    a.prim(hewn(0,3),u+(u<-9?.321:-.321),y+2.47,v,.986,.166,.175,cedar,0,0,u<-9?.73:-.73);
  for(let j=0;j<8;j++)a.prim(hewn(0,j),-9.038,y+2.926,-6.593+j*.586,5.96,.238,.227,cedar);
  for(const [u,n] of [[-10.786,6],[-8.367,4],[-7.205,7]])
    hangingIvy(a,u,y+2.972,-2.447,n);
  for(const s of both){
    a.box(-5.697,y+1.47,-.5+s*1.84,.181,2.08,.164,cedar);
    a.box(-5.697,y+1.13,-.5+s*2.76,.195,2.924,.164,cedar,s*.688);
    a.box(10.031,y+1.173,-.5+s*2.118,.145,2.31,.164,cedar);
  }
  a.box(-5.697,y+1.538,-.5,.183,3.078,.163,beam);
  a.box(10.031,y+1.538,-.5,.145,3.078,.163,beam);
  b.sign(a,10.203,y+1.333,-.5,4.338,.651,['THE GOLDEN FOX INN'],pi/2);
}
