import {loft,quad,tri,type V3} from '../render/creatures/Sculpt';
import {hewn,turned} from './Heroic';
import {UNIT} from '../world/Geo';
import {BEAST_IDS} from '../core/Hunts';
import {ironwildPalette} from './IronwildKit';
import type {lodgeArt} from './LodgeArt';
import {finish} from './IronwildArchitecture';
import {supplyKit} from './IronwildSupply';
import {hash2} from '../core/math';

const {heart,oak,gold,brass,iron,ink}=ironwildPalette;
const green=0x144534,cream=0xffd78a,red=0xa42d23,sides=[-1,1],pi=Math.PI;

export function fittings({a,kit,bar,b,line,lamp,pin,stone}:ReturnType<typeof lodgeArt>){
  function board(x:number,z:number){
    for(const s of sides){
      b(x+s*1.022,1.106,z,.229,2.212,.269,oak,0,hewn(1,s,false,true));
      stone(x+s*1.022,.213,z,.311,.467,.336,3+s);
      bar(x+s*1.022,.773,z,.218,.164,.254,brass);
      b(x,2.313,z+s*.261,2.513,.126,.719,heart,0,UNIT.box,s*.528);
      for(let j=0;j<7;j++)b(x+(j-3)*.357,2.44+.028*hash2(j,s,7),z+s*.263,.354,.158,.762,j%2?green:0x35543c,0,UNIT.box,s*.528,finish.roof);
    }
    bar(x,1.425,z,2.056,1.271,.138,0x704227,0,finish.planks);
    for(const y of [.846,2.042])b(x,y,z+.076,2.324,.193,.241,oak,0,hewn(0,3,false,true));
    for(const [j,id] of BEAST_IDS.entries()){
      const u=x+(j-1)*.619;
      const slip=(dx:number,h:number,w=0):V3=>[u+dx+.045*(j-1)*(h-1.46),h,z+.151+w];
      const l=slip(-.262,1.109),r=slip(.262,1.091);
      quad(a,l,r,slip(.249,1.851),slip(-.247,1.87),j===1?0xffe9ba:cream);
      quad(a,l,slip(-.21,1.024,.058),slip(.194,1.026,.067),r,0xe7aa5f);
      for(const t of sides)pin(x+t*1.013,1.044+j*.393,z+.176,.073);
      pin(u,1.809,z+.181,.076);
      b(u+.15,1.152,z+.184,.101,.103,.04,red,0,UNIT.ico);
      for(let i=0;i<3;i++)bar(u-.045,1.149+i*.045,z+.166,.268-.039*i,.012,.018,heart);
      const tone=id==='frostfang'?0x3974a3:heart;
      for(const s of sides){
        if(id==='thornback')line(u+s*.096,1.506,u+s*.21,1.714,z+.175,.049,tone);
        if(id==='frostfang')b(u+s*.103,1.461,z+.174,.123,.316,.047,tone,pi+s*.151,UNIT.cone);
        if(id==='stonemaw')b(u+s*.107,1.503,z+.162,.149,.317,.04,tone,-s*.317,UNIT.ico);
      }
      b(u,1.543,z+.177,.277,.214,.067,tone,0,UNIT.ico);
    }
    bar(x-1.15,2.083,z+.134,.483,.083,.182,heart);
    lamp(x-1.281,1.75,z+.159,.688);
  }
  function desk(){
    const x=-2.348,z=-3.766;
    bar(x,.544,z,.946,.921,2.425,heart);
    b(x,1.039,z,1.116,.149,2.567,oak,0,hewn(2,5));
    for(const s of sides){
      bar(x+.51,.53,z+s*.591,.121,.662,1.031,oak);
      for(let j=0;j<3;j++)b(x+.592,.318+j*.221,z+s*.591,.082,.071,.111,gold,0,UNIT.ico);
      bar(x+s*.399,.531,z+1.214,.117,1,.104,brass);
    }
    bar(x,.823,z+1.248,.494,.596,.048,green,0,finish.cloth);
    bar(x,.538,z+1.275,.512,.046,.042,gold);
    const paper=(u:number,v:number,w:number,d:number,c:number,h:number)=>
      b(x+u,1.319-v*.357+h,z+v,w,.022,d,c,0,UNIT.box,.343,finish.plain);
    paper(0,0,.929,1.319,heart,0);
    paper(0,0,.848,1.232,cream,.021);
    for(let j=0;j<9;j++){
      const u=.232+.067*Math.sin(j*1.44),v=-.399+j*.093;
      paper(u,v,.156,.094,0x799060,.037);
      paper(u-.067,v,.037,.089,0x5997a2,.045);
      if(j%2===0)paper(u+.041,v,.062,.061,0x435e44,.05);
    }
    for(let j=0;j<12;j++){
      const v=-.463+j*.083,u=.162*Math.sin(j*.71);
      paper(u,v,.054,.039,j===11?red:0x92412a,.042);
      paper(-.261+.043*Math.sin(j),v,.095+.081*Math.sin(j),.069,0xaf9852,.039);
    }
    for(const v of [-.57,.56]){
      b(x,1.414-v*.357,z+v,.133,.927,.133,cream,pi/2,UNIT.cyl);
      b(x,1.414-v*.357,z+v,.143,.147,.143,red,pi/2,UNIT.cyl);
    }
    for(let j=0;j<3;j++)bar(x-.19,1.153+j*.101,z-.936,.425,.084,.378,j%2?red:green);
    b(x+.217,1.221,z-.917,.164,.218,.164,ink,0,UNIT.cyl);
    b(x+.256,1.487,z-.917,.122,.548,.062,cream,-.34,UNIT.ico);
    b(x+.202,1.139,z+.941,.288,.063,.288,brass,0,UNIT.cyl);
    b(x+.202,1.179,z+.941,.225,.028,.225,cream,0,UNIT.cyl);
    b(x+.202,1.203,z+.941,.043,.021,.19,red,0,UNIT.ico);
    lamp(-2.644,1.367,-2.817,.657);
  }
  function rack(){
    bar(2.681,.33,-4.077,.651,.551,3.161,heart);
    for(const y of [.126,.614])b(2.681,y,-4.077,.719,.124,3.256,oak,0,hewn(2,4,false,true));
    for(let j=0;j<3;j++){
      const z=-2.888-j*.509,h=.801+j*.077,flex=.106+j*.038;
      for(const s of sides){
        line(2.467,1.539,2.467-flex,1.539+s*h*.55,z,.082,oak);
        line(2.467-flex,1.539+s*h*.55,2.477,1.539+s*h*.779,z,.071,0xad632f);
        line(2.477,1.539+s*h*.779,2.683,1.539+s*h,z,.048,brass);
        line(2.683,1.539+s*h,2.625,1.539+s*h*1.08,z,.058,brass);
      }
      bar(2.66,1.539,z,.013,h*2,.014,cream);
      bar(2.466,1.539,z,.102,.263,.106,j===1?green:cream);
    }
    for(const y of [.761,1.255])bar(2.547,y,-3.391,.255,.087,1.584,brass);
    turned(a,'y',2.59,1.004,-4.45,[[-.388,.154],[-.268,.196],[.29,.221],[.378,.242]],8,green);
    for(const y of [.723,1.367])b(2.59,y,-4.45,.45,.081,.45,brass,0,UNIT.cyl);
    for(let j=-2;j<=2;j++){
      const x=2.59+.063*j,z=-4.47+.061*(j%2);
      bar(x,1.491,z,.026,.944,.026,oak,-j*.093);
      b(x+.043*j,1.942,z,.088,.211,.079,cream,-.093*j,UNIT.ico);
    }
    for(const z of [-4.918,-5.251]){
      bar(2.611,1.716,z,.064,2.377,.067,oak);
      b(2.611,2.963,z,.197,.553,.207,0xa6aaae,0,UNIT.ico);
    }
    for(const z of [-3.2,-4.24]){
      bar(2.265,.346,z,.239,.411,.571,0x60301e,0,finish.leather);
      bar(2.116,.433,z,.081,.184,.59,oak);
      b(2.061,.356,z,.044,.09,.092,gold,0,UNIT.ico);
    }
    for(let i=0;i<2;i++)for(let j=0;j<10;j++){
      const t=j*pi/5;
      bar(2.371+.19*Math.cos(t),.699+i*.047,-5.137+.19*Math.sin(t),.137,.047,.057,0xc69858);
    }
  }
  function expedition(){
    // A waxed canvas pack and strapped groundsheet on the desk's front end.
    const x=-2.524,z=-2.153;
    turned(a,'y',x,.081,z,[[0,.247,.161],[.102,.318,.227],[.556,.291,.201],[.681,.227,.145]],8,0x52613b,pi/8);
    b(x,.539,z+.137,.532,.313,.187,0x814224,0,hewn(0,3,false,true),0,finish.leather);
    b(x,.819,z,.251,.794,.254,0xaf7743,pi/2,UNIT.cyl);
    for(const s of sides){
      bar(x+s*.168,.407,z+.213,.061,.595,.061,heart);
      pin(x+s*.168,.479,z+.245,.08);
      b(x+s*.201,.819,z,.268,.067,.266,heart,pi/2,UNIT.cyl);
    }
    // Tied rations sit in the sheltered recess under the contract board.
    supplyKit(a,kit).sack(-4.516,.028,-1.029);
    // Brass-bound field chest at the log stack.
    b(-4.864,.309,-2.205,.798,.601,.593,heart,0,hewn(0,1,false,true));
    b(-4.864,.648,-2.205,.842,.227,.642,oak,0,hewn(0,3,false,true));
    for(const s of sides)bar(-4.864+s*.286,.411,-1.897,.07,.673,.075,brass);
    bar(-4.864,.546,-1.856,.134,.199,.077,gold);
    for(const side of sides){
      // Reeds at the seam instead of decal rods that float off skewed stone.
      for(let j=0;j<3;j++){
        const u=side*(2.76+.043*j);
        line(u,.032,u+side*(.103*j-.084),.244+.093*(j%2),-.158,.026,0x657e34);
      }
    }
    // Staggered flagstones share a level walking plane. The exposed dirt in
    // the joints is the existing lane surface, with no new collision boxes.
    const courses=[[-2.66,-1.57,-.72,.31,1.49,2.624],[-2.51,-1.83,-.98,-.02,.73,1.72,2.49],[-2.172,-1.31,-.37,.72,1.578,2.236]];
    courses.forEach((cuts,row)=>{
      for(let j=1;j<cuts.length;j++){
        const x=(cuts[j]+cuts[j-1])*.5,z=.025+.512*row;
        const l=(cuts[j]-cuts[j-1])*.492,d=.245+.031*hash2(j,row,94);
        const perimeter=[[-.96,-.69],[-.59,-.96],[.77,-1],[.98,-.46],[.96,.77],[.44,.96],[-.72,.99],[-1,.52]];
        const rim=(y:number,k:number)=>perimeter.map(([u,v],i):V3=>[
          x+u*l*k+.042*(hash2(i,j,row)-.5),y,z+d*v*k+.039*Math.sin(i+row+j)]);
        const h=.051-.008*row+.009*hash2(j,4,row);
        const top=[0x968677,0xa29786,0x86796f,0xafa08b][(j+row*2)%4];
        loft(a,[rim(-.06,1),rim(h-.032,.998),rim(h,.871)],(_,n)=>n.y>.91?top:n.y>.22?0xb9a68d:0x625345,{capEnd:true});
        if(Math.abs(x)>1.56)for(const s of sides){
          const u=cuts[j-1];
          tri(a,[u-.031,.037,z],[u+.032,.036,z],[u+.08*s,.15+.041*s,z+.029],0x667a36);
        }
      }
    });
  }
  function woods(){
    // Low mats of moss and divided fronds along the stone toes.
    for(const s of sides)for(let i=0;i<5;i++){
      const x=s*(2.86+.257*i),z=-.188+.184*Math.sin(i*3+s);
      b(x,.036,z,.549,.185,.372,i%2?0x556433:0x6b763f,0,UNIT.ico,0,finish.leaf);
      for(let j=0;j<4;j++){
        const angle=i+j*2.4,dx=Math.cos(angle),dz=Math.sin(angle);
        const leaf=(u:number,v:number):V3=>[x+.36*u*dx-v*dz,.068+(.36+.061*j)*u*(1.7-u),z+.33*u*dz+v*dx];
        for(const t of sides)for(const h of [.14,.37,.6]){
          tri(a,leaf(h,0),leaf(h+.21,t*.082),leaf(h+.38,0),j%2?0x718d36:0x405e29);
        }
      }
    }
    for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
      const x=-3.739-j*.163-i*.317;
      b(x,.19+.292*j,-2.961,.331,1.794,.331,heart,0,UNIT.cyl,pi/2);
      b(x,.19+.292*j,-2.055,.261,.02,.261,0xc2824d,0,UNIT.cyl,pi/2);
    }
    b(-4.584,.292,-2.575,.621,.566,.621,oak,0,UNIT.cyl);
    b(-4.584,.589,-2.575,.571,.039,.571,0xd89961,0,UNIT.cyl);
    for(const x of [-5.169,-3.581,3.593,3.967,-2.801,2.823]){
      const base=Math.abs(x)<3?-.38:-.682;
      for(let j=0;j<7;j++){
        const t=j*2.399,r=.238+.226*hash2(j,27,77),h=.168+.312*hash2(j,24,9);
        const leaf=(u:number,v:number):V3=>[x+r*u*Math.cos(t)-v*Math.sin(t),.052+h*(1.91*u-u*u*1.21),base+r*u*Math.sin(t)+v*Math.cos(t)];
        const c=j%2?0x527529:0x829935;
        for(const s of sides){
          const m=leaf(.514,.053*s);
          tri(a,leaf(0,0),m,leaf(.669,0),c);
          tri(a,leaf(.669,0),m,leaf(1,0),c);
          tri(a,leaf(.669,0),m,leaf(.652,.099*s),c);
        }
      }
      if(Math.abs(x)<3)continue;
      const z=x>0?-1.307:-.992;
      stone(x,.138,z,.639,.385,.552,Math.round(9*x));
      for(let j=0;j<6;j++){
        const k=hash2(j,13,Math.round(x*10)),u=x+.521*(k-.5);
        b(u,.268,z+.221,.119,.591,.111,j%2?0x729238:0x437230,j-3.2,UNIT.ico,0,finish.leaf);
        if(j%3===0){
          bar(u,.392,z+.288,.021,.731,.018,0x729238);
          for(let i=0;i<5;i++)b(u,.48+.07*i+k*.137,z+.293,.154-i*.02,.143,.124,i%2?0x9d73df:0x895ece,0,UNIT.ico,0,finish.plain);
        }
      }
    }
  }
  return {desk,board,rack,woods,expedition};
}
