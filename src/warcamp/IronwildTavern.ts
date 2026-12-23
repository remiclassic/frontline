import {Architecture,finish} from './IronwildArchitecture';
import {GeoAcc,UNIT} from '../world/Geo';
import {loft,ring,type V3} from '../render/creatures/Sculpt';
import {turned,hewn} from './Heroic';
import {architectureKit,ironwildPalette} from './IronwildKit';

const {oak,heart,brass,gold,iron,dark,lit}=ironwildPalette;
const sides=[-1,1],copper=0xc5642d,verdigris=0x326c60,pi=Math.PI;

// Versioned fittings for any venue using the standard trestle and upright.
export const socialFurniture={
  cards:{id:'ironwild.social.cards.v1',felt:0x126761},
  dice:{id:'ironwild.social.dice.v1',felt:0x922440},
  upright:{id:'ironwild.social.upright.v1',width:2.02,depth:.55,height:1.74},
} as const;

export function tavernKit(a:GeoAcc,kit:ReturnType<typeof architectureKit>){
  const {b,rod,disc}=kit;
  function hoop(x:number,y:number,z:number,r:number,c:number,aspect=1){
    const rings=Array.from({length:12},(_,i)=>{
      const q=i*pi/6;
      return ring('x',[0,0,0],r*.17,r*.17,5).map(([,u,v]):V3=>
        [x+(r+u)*Math.cos(q),y+(r+u)*aspect*Math.sin(q),z+v]);
    });
    loft(a,[...rings,rings[0]],c);
  }
  function leaf(s:number){
    // Lobed blade folded along the midrib. Cut a second, smaller leaf behind each one.
    for(const back of [true,false]){
      const blade=(t:number,u:number,h:number):V3=>[
        s*(.305+t*(back?.737:1.014)-u*(back?.86:.55)),
        -.583+t*(back?.912:.537)+u*(back?.563:1),h+(back?-.084:0)+.118*Math.sin(t*pi)];
      const points=[0,.091,.19,.253,.303,.414,.488,.544,.663,.736,.789,.88,.937,1];
      loft(a,points.map((t,i)=>{
        const w=[.009,.148,.157,.058,.265,.284,.067,.271,.279,.065,.178,.165,.118,.006][i]*(back?.73:1);
        return [blade(t,-w,.016),blade(t,0,.111),blade(t,w,.022),blade(t,0,-.055)];
      }),(_,n)=>n.y>.25?0xc8af36:n.z>.19?back?0x31541a:0x797f17:0x203819,{capStart:true,capEnd:true});
      if(!back){
        rod(s*.34,-.562,s*1.231,-.087,.172,.034,0x493b1a);
        for(const t of [.27,.531,.739])for(const j of sides){
          const [x,y]=blade(t,0,0),[u,v]=blade(t+.113,j*.135,0);
          rod(x,y,u,v,.154,.023,0x5c481b);
        }
      }
    }
  }
  function acorn(){
    const metal=(rings:number[][],tone:number,n=16)=>{
      const i=a.pos.length;
      turned(a,'y',0,0,0,rings,n,tone);
      // Broad reflected strips of firelight and sky, baked in local space.
      for(let k=i;k<a.pos.length;k+=3){
        const radius=Math.hypot(a.pos[k],a.pos[k+2])||1;
        const x=a.pos[k]/radius,y=a.pos[k+1],z=a.pos[k+2]/radius;
        const glint=Math.pow(Math.max(0,z*.93-x*.366),28);
        const rim=Math.pow(Math.abs(x),6);
        const shade=(.336+.41*z+.226*x)*(y<.14?.435+Math.min(.73,1.62*(.14-y)):1);
        a.col[k]=a.col[k]*shade+.935*glint+.307*rim;
        a.col[k+1]=a.col[k+1]*shade+.388*glint+.134*rim;
        a.col[k+2]=a.col[k+2]*shade+.131*glint+.098*rim;
      }
    };
    metal([[-.739,.006],[-.632,.089],[-.536,.223],[-.391,.358],[-.189,.441],[.011,.467],[.139,.446]],0xef7728);
    metal([[-.632,.094],[-.538,.231],[-.498,.265]],0xffae46);
    metal([[.047,.479],[.106,.564],[.16,.571],[.198,.546]],0x59251f);
    metal([[.103,.571],[.124,.584],[.149,.576]],0xf2a243);
    metal([[.151,.561],[.253,.542],[.446,.438],[.581,.237],[.633,.085]],0x59241a);
    for(let tier=0;tier<2;tier++){
      const count=tier?8:10;
      for(let j=0;j<count;j++){
        const q=(j+tier*.5)*2*pi/count;
        const point=(u:number,y:number,r:number):V3=>[u*Math.cos(q)+r*Math.sin(q),y,r*Math.cos(q)-u*Math.sin(q)];
        const row=(u:number,y:number,r:number)=>[point(-u,y,r),point(0,y+.007,r+.052),point(u,y,r),point(0,y,r-.064)];
        const sections=tier?[row(.013,.331,.58),row(.192,.506,.441),row(.092,.599,.215),row(.016,.639,.064)]:
          [row(.012,.159,.611),row(.166,.321,.562),row(.116,.421,.456),row(.015,.508,.354)];
        const lip=sections[0];
        sections.splice(1,0,lip.map(([x,y,z],i):V3=>[x*1.036,y+.031,z*1.036]));
        loft(a,sections,(p,n)=>n.y<-.21?0x3a1421:p.y<lip[0][1]+.037?0xffc45b:n.x<-.37?0xe99839:n.z>.71?0xc95623:0x86301a,{capEnd:true,capStart:true});
      }
    }
    metal([[.576,.162],[.628,.139],[.656,.099]],verdigris,9);
    loft(a,[[0,.596,.098],[.131,.711,.096],[.146,.826,.091],[.063,.944,.11],[-.061,.984,.097],[-.154,.917,.066],[-.152,.857,.037]].map(([x,y,r])=>ring('y',[x,y,.045],r,r,8)),(_,n)=>n.x<-.26?0xffad53:0x9f4423,{capEnd:true});
  }

  function mug(x:number,y:number,z:number,wood=false){
    const body=wood?[[0,.086],[.043,.106],[.134,.118],[.221,.094]]
      :[[0,.121],[.032,.128],[.174,.093],[.221,.104]];
    turned(a,'y',x,y,z,body,9,wood?oak:copper);
    for(const h of [.039,.199])b(x,y+h,z,wood?.222:h<.1?.263:.21,.028,wood?.222:h<.1?.263:.21,wood?iron:gold,0,UNIT.cyl);
    hoop(x+.119,y+.117,z,wood?.062:.076,wood?heart:brass,wood?1.27:1.05);
    b(x,y+.219,z,.182,.021,.182,0xffde96,0,UNIT.cyl);
  }
  function bottle(x:number,y:number,z:number,c:number,jug=false){
    const r=jug?.145:.079;
    turned(a,'y',x,y,z,[[0,r*.78],[.046,r],[.228,r],[.31,.041],[.401,.043],[.41,.059],[.444,.058]],8,c);
    b(x,y+.455,z,.078,.046,.078,oak,0,UNIT.cyl);
    b(x,y+.132,z,2.026*r,.071,2.026*r,jug?brass:0xe4be75,0,UNIT.cyl);
    if(jug)hoop(x+.131,y+.215,z,.073,c,1.57);
  }
  function dish(x:number,y:number,z:number,c:number){
    if(c===brass){
      // A raised lip and two ears distinguish the serving tray from the wooden plates.
      turned(a,'y',x,y,z,[[0,.302,.174],[.028,.351,.207],[.068,.367,.22],[.073,.345,.203],[.038,.311,.181]],12,c);
      for(const t of sides)hoop(x+t*.342,y+.091,z,.059,c,.76);
      for(const s of sides)b(x+.112*s,y+.112,z,.198,.135,.157,s>0?0xa74325:0xe29b43,.21*s,UNIT.ico);
      return;
    }
    turned(a,'y',x,y,z,[[0,.202],[.034,.261],[.074,.291],[.085,.267],[.053,.233]],12,c);
    for(const s of sides)b(x+.089*s,y+.105,z,.163,.119,.279,s>0?0xd68232:0xb32f34,.29*s,UNIT.ico);
  }
  function basket(x:number,y:number,z:number,logs=false){
    turned(a,'y',x,y,z,[[0,.235],[.084,.26],[.29,.303]],10,oak);
    for(const h of [.08,.263])b(x,y+h,z,.521+h*.42,.041,.521+h*.42,heart,0,UNIT.cyl);
    for(let j=0;j<6;j++){
      const q=j*pi/3;
      b(x+.151*Math.sin(q),y+(logs?.43:.307),z+.149*Math.cos(q),.16,logs?.589:.157,.159,
        logs?0x854827:j%2?0xa52437:0xdd9330,.31*Math.sin(q),logs?UNIT.cyl6:UNIT.ico,.25*Math.cos(q));
    }
    if(!logs)hoop(x,y+.288,z,.264,heart);
  }
  function pot(x:number,y:number,z:number){
    const ceramic=a.vertexCount;
    turned(a,'y',x,y,z,[[0,.137],[.073,.209],[.179,.224],[.268,.17],[.295,.211]],10,iron);
    if(a instanceof Architecture)a.paint(ceramic,10,(u,v)=>[(u-x)/.45,(v-y-.15)/.3]);
    for(const s of sides)hoop(x+s*.219,y+.203,z,.059,brass);
    b(x,y+.303,z,.379,.024,.379,copper,0,UNIT.cyl);
  }
  function candle(x:number,y:number,z:number){
    turned(a,'y',x,y,z,[[0,.112],[.036,.124],[.074,.044],[.155,.041],[.18,.083]],8,brass);
    b(x,y+.24,z,.091,.149,.091,0xffdf99,0,UNIT.cyl);
    b(x,y+.374,z,.068,.144,.077,lit,.09,UNIT.ico);
  }
  function spoon(x:number,y:number,z:number){
    rod(x,y,x+.281,y,z,.031,oak);
    b(x+.321,y,z,.123,.045,.082,oak,0,UNIT.ico);
  }
  function table(compact=false){
    if(compact){
      // Preserve every seat on touch devices with solid trestles and
      // unbroken boards instead of the pegged, multi-piece desktop model.
      for(const s of sides){
        b(s*1.068,.396,0,.18,.681,.864,heart);
        b(0,.475,.983*s,2.563,.134,.439,oak);
        for(const t of sides)b(s*.963,.224,.983*t,.183,.392,.31,heart);
      }
      b(0,.79,0,2.764,.115,1.105,oak);
      return;
    }
    for(const s of sides){
      b(s*1.29,.773,0,.128,.163,1.136,heart,0,hewn(2,4,true,true));
      b(s*1.091,.379,0,.137,.456,.854,oak,0,hewn(1,6));
      for(const t of sides)b(s*1.111,.637,t*.468,.121,.213,.117,brass);
    }
    for(const s of sides){
      for(const t of sides){
        b(.984*s,.391,.367*t,.164,.716,.163,heart,-s*.076,hewn(1,4));
        b(.963*s,.224,.983*t,.183,.392,.31,heart,0,hewn(1,1));
        b(.963*s,.074,.983*t,.221,.089,.336,iron);
      }
      b(0,.475,.983*s,2.563,.134,.439,oak,0,hewn(0,2));
      b(0,.617,.43*s,2.53,.199,.139,heart);
      for(const t of sides)disc(t*1.032,.637,s*.517,.086,.043,brass);
    }
    for(let j=-1;j<=1;j++)b(0,.79,j*.37,2.764,.115,.365,oak,0,hewn(0,j+4));
    b(0,.281,0,2.019,.131,.145,heart);
  }
  function counter(x:number,y:number,z:number,d:number,h:number,tint:number){
    b(x,y,z,d,h,d,tint,0,UNIT.cyl);
  }
  // Social trestle v1. Coordinates are relative to the table, before rotation.
  function gameMat(kind:'cards'|'dice'){
    const cards=kind==='cards';
    b(0,.857,0,1.56,.018,.95,brass);
    b(0,.87,0,1.514,.012,.908,socialFurniture[kind].felt,0,UNIT.box,0,finish.cloth);
    if(cards){
      b(0,.878,0,.014,.004,.89,brass);
      for(const side of [-1,1]){
        for(let j=0;j<(side===1?5:2);j++){
          const x=side*(.14+j*.12);
          b(x,.882,0,.106,.009,.168,0xffeac1);
          b(x,.889,0,.04,.005,.04,j%2?iron:0xb21c34,0,UNIT.box,0);
        }
        for(let j=0;j<4;j++)counter(side*.46,.89+j*.022,.259,.081,.021,j%2?brass:iron);
      }
    }else for(const side of [-1,1]){
      const x=side*.24;
      b(x,.95,0,.144,.144,.144,0xffe5b4);
      for(const d of [-1,1])for(const t of [-1,1])counter(x+d*.039,1.024,t*.039,.023,.006,iron);
      if(side>0)counter(x,1.024,0,.023,.006,iron);
    }
  }
  return {gameMat,acorn,leaf,hoop,mug,bottle,dish,pot,basket,candle,spoon,table};
}
