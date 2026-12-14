import { GeoAcc, UNIT } from '../../world/Geo';
import { stampFurniture } from './Furniture';
import { FLOOR, DIRECTORIES, ROOMS } from './InnPlan';
import { InnArt, beam, oak, cedar, brass, gold, slate, linen, red, green, wine, glass, stone, both, pi, planks, rail, standard, flowerBox, landscape, hangingIvy } from './InnArt';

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
      a.box(x,top-.112,z,2,.215,run,cedar);
      a.box(x,top-.032,z,2,.064,run+.042,i%2?oak:0xb87d4a);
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
      a.box(u,y+k*half+.701,2,.126,.214,4.387,beam,Math.atan2(k?-half:half,4));
      a.box(u,y+k*half+1.894,2,.116,.113,4.422,oak,Math.atan2(k?-half:half,4));
    }
  }
  a.box(-10,y+half-.11,-1,4,.22,2,cedar);
  b.block(-10,y+half-.22,-1,4,.22,2);
  b.block(-10,y,2,.222,FLOOR,4);
  a.box(-10,y+half,3.91,.218,FLOOR,.231,beam);
  a.box(-10,y+half,.054,.193,FLOOR,.204,beam);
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
  for(let i=0;i<20;i++)a.box(-11.45+i*1.1,-.144,10,1.085,.252,.102,i%2?stone:0x937566);
  a.box(0,-.183,10.277,4.6,.114,.551,stone);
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
    }
    rail(a,9.92,y,4,3.9,true);
    b.block(-1,y,5.94,22,1.106,.205);
    b.block(9.92,y,4,.197,1.106,4);
    for(const u of i?[5.19,-5.76]:[-9.8,-1.94,8.58])flowerBox(a,u,y+.662,6.206,2.718);
    for(const u of i?[-6.15,2.592,8.664]:[-6.537,1.914,7.78]){
      landscape(detail,u,y+1.796,2.226,1.325,0,u<0);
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
    a.box(u,(roof+start)/2,5.93,.275,roof-start,.285,beam);
    b.block(u,start,5.93,.275,roof-start,.285);
    if(!start){
      a.box(u,.318,5.93,.457,.639,.465,stone);
      a.box(u,.674,5.93,.489,.084,.486,linen);
    }
    for(let i=1;i<=3;i++){
      const y=i*FLOOR;
      if(y<=start)continue;
      for(const s of both){
        if(u===-12&&s<0||u===10&&s>0)continue;
        a.box(u+s*.547,y-.694,5.941,.18,1.449,.224,cedar,0,0,-s*.806);
      }
      a.box(u,y-1.111,5.938,.366,.08,.362,brass);
      a.box(u,y-.448,6.011,.421,.393,.527,oak);
      if(i===1&&u!==-12)b.lamp(a,u,y-.839,6.338,.958);
    }
  }
  for(const y of [FLOOR,FLOOR*2,roof]){
    a.box(-1,y-.168,5.983,22.51,.376,.468,beam);
    a.box(-1,y+.03,6.056,22.48,.067,.387,oak);
    a.box(10,y-.164,-.5,.392,.344,13.451,beam);
    for(const x of [-12,-8,10]){
      a.box(x,y-.159,-.59,.379,.321,13.113,beam);
    }
    for(const x of [-6,-2,2,6,9.42]){
      detail.box(x,y-.278,-.48,.178,.181,12.95,beam);
      if(x!==9.42){
        detail.box(x,y-.449,4,.041,.311,.041,brass);
        b.lamp(detail,x,y-.758,4,.846);
        if(y>FLOOR){
          detail.box(x,y-.449,-2,.042,.311,.042,brass);
          b.lamp(detail,x,y-.761,-2,.84);
        }
      }
    }
    for(const z of [-6.965,-3.754,-.454,2]){
      for(const s of both){
        const x=s<0?-12.125:10.125;
        a.box(x,y-1.8,z,.189,3.64,.222,beam);
        if(z!==2)a.box(x,y-1.8,z+1.497,.163,4.474,.173,cedar,.775);
      }
    }
  }
  // Red and gold court colours above both outdoor tables.
  standard(a,-7.853,FLOOR*2-.201,6.401,1.313);
  standard(a,6.98,FLOOR*2-.201,6.401,1.293);
  for(const x of [-5.52,5.52]){
    const n=13,w=.419;
    for(let i=0;i<n;i++){
      const u=x+w*(i-6),c=i%2?linen:green;
      a.box(u,3.086,7.691,w,.101,3.817,c,.199);
      a.box(u,2.55,9.556,w,.321,.096,c);
      a.prim(UNIT.cyl6,u,2.411,9.557,w,.102,.313,c,pi/2);
    }
    for(const s of both){
      const u=x+s*2.532;
      a.box(u,1.344,9.412,.136,2.688,.142,beam);
      a.box(u,.195,9.412,.281,.389,.284,stone);
      b.block(u,0,9.412,.154,2.693,.154);
      a.box(u,2.956,7.666,.11,.123,3.794,beam,.199);
      b.lamp(a,u,2.118,9.552,.766);
    }
  }
  b.sign(a,0,3.219,6.401,4.772,.653,['THE GOLDEN FOX INN']);
  b.sign(detail,-9.983,2.847,4.147,3.09,.367,['RESIDENCES   ↑']);
  detail.box(-10,3.129,4.13,4,.231,.215,beam);
  // The entrance and both stair flights remain clear below the lintel.
  b.block(-10,2.586,4.147,3.19,.601,.213);
}

function ridge(a:GeoAcc,x:number,y:number,z:number,w:number,h:number,d:number,across=false){
  const yaw=across?pi/2:0;
  const slant=Math.atan2(h,w/2),length=Math.hypot(w/2,h);
  a.prim(UNIT.prism,x,y+h/2,z,w,h,d,linen,0,yaw);
  const ux=across?0:1,uz=across?-1:0;
  for(const s of both){
    const u=x+s*w/4*ux,v=z+s*w/4*uz;
    a.box(u,y+h/2,v,length+.557,.209,d+.635,slate,0,yaw,-s*slant);
    for(let j=0;j<8;j++){
      const t=(j+.5)/8-.5,advance=t*(length+.563);
      const offset=(advance*Math.cos(slant)+.109*Math.sin(slant))*s;
      const count=Math.ceil(d/1.47);
      for(let k=0;k<count;k++){
        const edge=(k+.5)/count-.5;
        a.box(u+offset*ux-edge*(d+.635)*uz,y+h/2-advance*Math.sin(slant)+.117*Math.cos(slant),
          v+offset*uz+edge*(d+.635)*ux,(length+.563)/8-.023,.071,(d+.635)/count-.025,
          [slate,0x3a5168,0x304457,0x465971][(j+3*k)%4],0,yaw,-s*slant);
      }
    }
    for(const t of both){
      a.box(u-uz*t*(d/2+.38),y+h/2,v+ux*t*(d/2+.38),length+.907,.351,.281,beam,0,yaw,-s*slant);
      for(const offset of [.16,.76,1.025]){
        a.box(x+ux*s*w/2*offset-uz*t*(d/2+.38),y+h*(1-offset),z+uz*s*w/2*offset+ux*t*(d/2+.38),.237,.408,.336,brass,0,yaw,-s*slant);
      }
    }
    a.box(x+ux*s*(w/2+.15),y-.047,z+uz*s*(w/2+.15),.285,.322,d+1.054,cedar,0,yaw);
  }
  a.box(x,y+h+.084,z,.282,.302,d+1.072,beam,0,yaw);
}

export function rooftop(b:InnArt,a:GeoAcc){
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
  ridge(a,2.18,y+.121,-.5,13.78,3.296,15.657,true);
  a.box(2.18,y+.036,-.5,15.695,.253,13.656,cedar);
  // Cross gable and pair of smaller illuminated dormers.
  ridge(a,.2,y+.05,4.78,6.91,2.971,3.537);
  a.box(.2,y+1.488,6.583,.209,2.864,.185,beam);
  for(const s of both){
    a.box(.2+1.075*s,y+.991,6.564,.145,2.034,.139,cedar);
    a.box(.2+1.889*s,y+.737,6.563,.124,2.014,.141,cedar,0,0,s*.71);
  }
  standard(a,.2,y+2.437,6.914,2.146);
  for(const x of [5.033,8.371]){
    a.box(x,y+1.08,4.913,1.852,2.124,2.061,cedar);
    a.box(x,y+1.321,5.962,1.205,1.193,.106,glass);
    a.box(x,y+1.321,6.022,.092,1.217,.083,beam);
    a.box(x,y+1.321,6.022,1.245,.094,.083,beam);
    ridge(a,x,y+2.012,4.928,2,.911,2.104);
  }
  a.box(4.22,y+2.842,-2.794,1.227,4.651,1.422,stone);
  a.box(4.22,y+4.943,-2.794,1.482,.281,1.645,linen);
  for(const t of both)a.prim(UNIT.cyl,4.22+t*.32,y+5.321,-2.794,.502,.641,.502,cedar);

  stampFurniture(a,'bench',-6.7,y,-2,-pi/2,1);
  b.block(-6.7,y,-2,.599,.46,1.631);
  flowerBox(a,-9,y,-6.411,4.916);
  flowerBox(a,-9,y,5.623,5.229);
  b.block(-9,y,-6.411,4.916,.506,.512);
  b.block(-9,y,5.623,5.229,.461,.512);
  b.sign(a,-9.888,y+1.488,-6.326,2.697,.421,['FOXGLOVE GARDEN']);
  for(const x of [-11.621,-6.482]){
    for(const z of [-6.48,-2.448]){
      a.box(x,y+1.422,z,.15,2.844,.151,beam);
      b.block(x,y,z,.15,2.848,.151);
      b.lamp(a,x,y+2.173,z+.177,.713);
    }
    a.box(x,y+2.797,-4.521,.205,.124,4.742,oak);
    hangingIvy(a,x,y+2.716,-2.366,8);
    hangingIvy(a,x,y+2.716,-5.195,5);
    flowerBox(a,x,y+2.817,-2.548,1.097);
  }
  for(let j=0;j<9;j++)a.box(-9.038,y+2.926,-6.593+j*.515,5.837,.163,.191,cedar);
  for(const s of both){
    a.box(-5.697,y+1.47,-.5+s*1.84,.181,2.08,.164,cedar);
    a.box(-5.697,y+1.13,-.5+s*2.76,.195,2.924,.164,cedar,s*.688);
    a.box(10.031,y+1.173,-.5+s*2.118,.145,2.31,.164,cedar);
  }
  a.box(-5.697,y+1.538,-.5,.183,3.078,.163,beam);
  a.box(10.031,y+1.538,-.5,.145,3.078,.163,beam);
  b.sign(a,10.203,y+1.333,-.5,4.338,.651,['THE GOLDEN FOX INN'],pi/2);
}
