import { TAU, hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { limb, polar, woodTri } from './Botany';
import { beginWood, endWood } from './WoodlandBark';
import { GeoAcc } from './Geo';

export const families = {
  Stone:'Flint|River pearl|Shale chip|Split flint|Ochre shard|Flagstone|Scree|Slate wedge|Fieldstone|Riven stone|Ledge|Greyback|Buried crown|Moss saddle|Old tooth|Green mantle|Split sisters|Shelf|Talus|High crag',
  Timber:'Windfall|Hollow heart|Lightning break|Root fan|Bough|Fork|Kindling|Sunken bole|Mossback|Bracket colony|Leafy fork|Driftwood',
  Stump:'Snag|Saw cut|Elder|Chimney|Moss collar|Root colony',
  Herb:'Bracken|Maidenhair|Fern bank|Clover|Dock|Bilberry|Ground ivy|Cushion moss|Sapling|Starwort|Wood anemone|Buttercup|Poppy|Violet|Dry sedge|Leaf spray',
  Fungi:'Honey|Chanterelle|Chestnut|Ivory|Bracket|Parasol|Mooncap|Inkcap',
  Litter:'Green leaves|Maple fall|Needles|Cone|Acorn|Bark peel|Twig|Root|Dry drift|Leaf mould|Loam'
};
export type Family=keyof typeof families;
export const catalog=/* @__PURE__ */ Object.entries(families).flatMap(([family,list])=>list.split('|').map((name,i)=>({family:family as Family,name,i})));
export const widths=[.065,.11,.14,.19,.27,.35,.38,.49,.62,.75,.86,1.1,1.38,1.6,1.8,2.1,2.6,3,3.6,4.2];
export const lengths=[3.6,2.8,2.3,3.3,1.2,1.55,.56,2.5,3,2.75,1.4,.72];
const {sin,cos}=Math;
export function specimen(family:Family,i:number,far=false,species='oak',snow=false) {
  const g=new GeoAcc(),rand=(j:number)=>hash2(i+12,j,645);
  const moss=snow?0xdce8ed:0x889d36;
  // Profiles run from the buried foot to the crown. Keep matching seams across rings.
  function shell(center:V3,rx:number,rz:number,h:number,profile:number[][],ink:number,n=far?5:10,stone=false) {
    let prev:V3[]=[];
    for(const [y,r,tone] of profile){
      const row:V3[]=Array.from({length:n},(_,j)=>{
        const a=TAU*j/n;
        const fault=rand(j+8), erosion=rand(j+21)-.5;
        const d=r*(stone?.79+.31*rand(j)+.075*sin(a*3+y)-.14*(fault<.19?1-y:0):1);
        return [center[0]+rx*(cos(a)*d+(stone?.24*y:0)),center[1]+h*(stone?y+r*(.32*erosion+.14*cos(a+i))*Math.min(1,2.2*y):y),center[2]+rz*sin(a)*d];
      });
      if(prev.length)for(let j=0;j<n;j++){
        const k=(j+1)%n, shade=tone*(stone?.8+.32*rand(j+6):1);
        const color=stone&&snow&&y>.84?moss:ink;
        if(stone&&!far&&y===.84&&rand(j+11)>.64){
          // A vein tapers across the face and stops under the weathered lip.
          const mix=(p:V3,q:V3,t:number):V3=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
          const a=mix(prev[j],prev[k],.56),b=mix(row[j],row[k],.21),c=mix(row[j],row[k],.27);
          tri(g,prev[j],row[j],b,color,shade);
          tri(g,prev[j],b,a,color,shade*.92);
          tri(g,a,b,c,0x514742,.8);
          tri(g,a,c,row[k],color,shade*1.16);
          tri(g,a,row[k],prev[k],color,shade);
          continue;
        }
        tri(g,prev[j],row[j],row[k],color,shade);
        tri(g,prev[j],row[k],prev[k],color,shade*.97);
      }
      prev=row;
    }
  }
  function pad(p:V3,r:number,c:number,aspect=.46){
    shell(p,r,r*.82,r*aspect,[[-.3,0,0],[0,1,.53],[.65,.79,.92],[1,0,1.23]],c,far?4:7);
  }
  function leaf(p:V3,a:number,r:number,rise:number,w:number,c:number){
    const m=polar(a,r*.46,p[1]+rise*.67+r*.12,p[0],p[2]),tip=polar(a,r,p[1]+rise,p[0],p[2]);
    for(const s of [-1,1]){
      const edge=polar(a+s*1.571,w,m[1]-w*.34,m[0],m[2]);
      const b=s>0?edge:m,d=s>0?m:edge;
      tri(g,p,b,d,c,.65);tri(g,tip,d,b,c,s>0?1.29:1);
      tri(g,p,d,b,c,.51);tri(g,tip,b,d,c,.8);
    }
  }
  function fungus(p:V3,r:number,j:number){
    const c=[0xcb7831,0xf38b28,0x944d2c,0xffe9bc,0xa95427,0xc94b48,0x54ebed,0x584144][j];
    const h=j===4?0:r*1.65;
    if(h)limb(g,p,[p[0]+r*.19,p[1]+h,p[2]],r*.27,r*.14,0xffddac,5);
    const cap:V3=[p[0]+r*.19,p[1]+h,p[2]];
    pad(cap,r,0xffdfab,.22);
    shell(cap,r,r*.82,r,[[.04,1,0],[.19,.94,.78],[j===4?.31:.62,.54,1.1],[j===1?.39:j===4?.39:.8,0,1.26]],c);
  }
  if(family==='Stone'){
    const w=widths[i],h=w*([2,5,10,12,17].includes(i)?.26:.48+.16*rand(4));
    const count=i===17?3:i===18?5:i===16||i===19?2:1;
    for(let k=0;k<count;k++){
      const layer=i===17,b=k===0?1:layer?1-k*.17:.33+.43*rand(k);
      const p:V3=[layer?k*w*.049:k?w*.45*cos(k*2.4):0,layer?k*h*.42:0,k&&!layer?w*.35*sin(k*2.4):0];
      const rows=far?[[-.36,.9,0],[.51,1,.7],[.9,.66,1],[1,0,1.16]]:
        [[-.4,.79,0],[.08,1,.58],[.32,1,.84],[.41,.983,.95],[.54,.936,1.06],[.84,.78,1],[.9,.72,1.21],[1,0,1.06]];
      shell(p,w*b*.51,w*b*(.37+rand(6)*.13),h*b*(layer?.67:1),rows,[0x9c9080,0xa89c8b,0xab926f,0x958e81][i%4],far?6:9+i%5,true);
    }
  } else if(family==='Timber'||family==='Stump'){
    const upright=family==='Stump', hollow=upright?i===3:i===1;
    const R=upright?[.29,.31,.49,.38,.34,.4][i]:[.25,.31,.23,.24,.073,.09,.033,.2,.24,.27,.07,.051][i];
    const H=upright?[.66,.43,.8,.62,.51,.57][i]:lengths[i],n=far?8:18;
    beginWood(g,species,i);
    const point=(t:number,j:number,r:number):V3=>{
      const a=TAU*j/n,d=R*r*(1+.09*sin(5*a+i)+.06*cos(7*a))*(upright?1+.54*(1-t)**6:1-.24*t);
      const split=upright&&i===1?0:Math.min(r,1)*R*(rand(j%n)-.4)*(i===0||i===2?1.14:.65);
      const y=t*H+(t===1?split:t===0?-split*.5:0);
      return upright?[cos(a)*d,y,sin(a)*d]:[y-H/2,R*((i===7?.46:.85)-.18*t)+cos(a)*d,-sin(a)*d+R*(.52+.38*sin(i))*sin(t*4.3)];
    };
    // Local axis Y rotates to X, radial X to Y and Z to -Z.
    function band(t:number,r:number,u:number,s:number,cut=0){
      for(let j=0;j<n;j++){
        const a=point(t,j,r),b=point(u,j,s),c=point(u,j+1,s),d=point(t,j+1,r);
        if(cut){tri(g,a,b,c,cut);tri(g,a,c,d,cut);}
        else {
          const green=(snow||i===8||upright&&i>=2)&&(!upright?cos(TAU*j/n)>.44:t<.33)&&rand(j)>.18;
          const paint=green&&!snow?0x778033:green?0xb7cdda:0x604438;
          woodTri(g,a,b,c,paint,.48+rand(j)*.74);woodTri(g,a,c,d,paint,.52+rand(j)*.79);
        }
      }
    }
    band(0,1,.3,.97);band(.3,.97,.79,1);band(.79,1,1,.94);
    if(!far)for(let j=0;j<n;j+=2){
      const a=point(.3,j,1.025),b=point(.3,j+1,1.03),tip=point(.79,j,.999);
      woodTri(g,a,tip,b,0x604438,.78+rand(j)*.56);
      if(!upright&&j%4===0){
        const end=point(1,j,1);
        end[0]+=R*(.32+rand(j));
        tri(g,point(.79,j,1),end,point(1,j+1,.94),0x996234);
        tri(g,point(1,j+1,.94),end,point(1,j,.63),0xe1a963);
      }
    }
    for(const t of upright?[1]:[0,1]){
      let r=.94;
      for(const s of hollow?[.78,.62]:far?[.8,0]:[.81,.68,.64,.42,.38,0]){
        band(t,t?r:s,t,t?s:r,r===.94?0x533629:s===.64||s===.38?0x98562a:0xe5ae67);r=s;
      }
      if(hollow){
        const v=t?.69:.31;
        if(t)band(t,.62,v,.51,0x40281f);
        if(t)band(v,.51,v,0,0x211814);
        else {band(v,.51,t,.62,0x40281f);band(v,0,v,.51,0x211814);}
      }
    }
    for(let k=0;k<(upright?7:i===3?6:i===6||i===11?0:2);k++){
      const a=k*2.4+i;
      const p:V3=upright?polar(a,R*.69,H*.49):[i===3?-H*.45:(k-.5)*H*.36,R*.87,R*.47];
      const q:V3=upright?polar(a,R*(1.72+rand(k)),-.035):[p[0]+R*(i===3?-1.4:1.63),R*(1.4+rand(k)*1.9),R*cos(a)*2.23];
      limb(g,p,q,R*.39,R*.095,0x604438,far?4:7,0xd9a064);
      if(!upright&&i===10)for(let j=0;j<6;j++)leaf(q,j*2.4,.17,.06,.051,0x87ab33);
    }
    endWood(g);
    if(upright&&i===5||!upright&&i===9)for(let k=0;k<5;k++)
      fungus(upright?polar(k*.48,R,H*.42+sin(k)*.12):[k*.12-.36,R*(1.25+.29*sin(k)),R*1.12],.083+.076*rand(k),4);
  } else if(family==='Fungi'){
    for(let j=0;j<(i===5?1:far?2:5);j++)fungus(polar(j*2.4,j*.049,-.012),i===5?.21:.043+.047*rand(j),i);
  }
  else if(family==='Herb'){
    const green=[0x98bd36,0x659638,0xb0cd44,0x519043,0x739f30,0x407341][i%6];
    if(i<3){
      for(let j=0;j<(far?5:i===2?13:8);j++){
        const a=j*2.4,L=[.58,.32,.74][i]*(.68+.5*rand(j));
        let p:V3=[0,-.03,0];
        const steps=far?3:7;
        for(let k=1;k<=steps;k++){
          const t=k/steps,q=polar(a,L*t*t,L*(1.7*t-1.23*t*t));
          if(far)leaf(p,a,L*(2*k-1)/9,q[1]-p[1],L*.105,green);
          else {
            limb(g,p,q,.007,.005,0x98af40,3);
            for(const s of [-1,1])leaf(p,a+s*.93,L*(.27-.15*t),L*(.19-.16*t),L*(.054-.03*t),t>.65?0xb5ce45:green);
          }
          p=q;
        }
      }
    }else for(let j=0;j<(far?4:i===5?23:10);j++){
      const a=j*2.4,p=polar(a,rand(j)*.19,-.018);
      if(i===7)pad(p,.11+rand(j)*.13,moss,.38);
      else if(i===3||i===6){
        const q:V3=[p[0],.049+rand(j)*.066,p[2]];
        limb(g,p,q,.005,.004,green,3);
        for(let k=0;k<3;k++)leaf(q,a+k*2.09,.068,.025,.034,green);
      }else if(i>=9&&i<=13&&j<4){
        const q=polar(a,.08,.21+rand(j)*.23,p[0],p[2]);
        limb(g,p,q,.008,.005,0x638722,4);
        for(let k=0;k<6;k++)leaf(q,k*1.047,.067,.018,.024,[0xffc6a3,0xfff9e5,0xffcf24,0xef4934,0xab7be8][i-9]);
        pad(q,.029,0xffad1b,.91);
      }else{
        if(i===8||i===15){
          const q:V3=i===8?[0,.08+j*.073,0]:[j*.064-.28,.053,0];
          if(!j)limb(g,i===8?[0,-.02,0]:[-.31,.04,0],i===8?[0,.78,0]:[.34,.055,0],.024,.007,0x654128,5);
          leaf(q,a,.22,.089,.068,green);
        }else leaf(p,a,.14+rand(j)*.19,(i===5?.52:.26)*rand(j)+.07,i===14?.012:.058,i===14?0xc7994c:green);
      }
    }
  }else{
    if(i===10)shell([0,.006,0],.41,.3,.012,[[-2,.96,0],[0,1,.6],[1,0,1]],0x65462c,13,true);
    else if(i===3||i===4){
      pad([0,.018,0],.033,0x9c5524,1.6);
      for(let j=0;j<(i===3?4:1);j++)pad([0,.053-j*.011,0],.035-j*.002,0x633725,.65);
    }else if(i>=5&&i<=7){
      beginWood(g,species,i);
      limb(g,[-.21,.015,0],[.05,.036,0],i===6?.013:.045,.021,0x563b25,5,0xb47840);
      limb(g,[.035,.032,0],[.24,.008,.07],.022,.009,0x563b25,4);
      endWood(g);
    }else for(let j=0;j<(far?4:14);j++)
      leaf(polar(j*2.4,.31*rand(j),.013+.009*rand(j+4)),j*.84,.121,.008,i===2?.004:.038,
        i===0?0x95a938:i===1?j%2?0xe6481e:0xff991b:i===2?0x9f7536:i===8?0xb57331:0x61492f);
  }
  if(family==='Stone'&&i>=13&&!snow){
    // Paint a broken, feathered mat over upward planes, continuous at shared vertices.
    const w=widths[i];
    for(let k=0;k<g.pos.length;k+=3){
      const x=g.pos[k]/w,y=g.pos[k+1]/w,z=g.pos[k+2]/w;
      const wet=.24*sin(13*x+i)+.19*cos(16*z+i)+.09*sin(39*x+29*z);
      const amount=Math.max(0,Math.min(.83,(y-.37)*3+wet));
      const light=.89+.28*wet;
      g.col[k]+=amount*(.34*light-g.col[k]);
      g.col[k+1]+=amount*(.419*light-g.col[k+1]);
      g.col[k+2]+=amount*(.051*light-g.col[k+2]);
    }
  }
  return g.build();
}
