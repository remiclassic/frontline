import { hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { limb, polar } from '../world/Botany';
import { GeoAcc } from '../world/Geo';

// Paint a continuous gradient along both sides. A shared upward normal
// keeps the back of a curled tip from turning black against the meadow.
function leaf(g:GeoAcc, root:V3, angle:number, reach:number, rise:number,
              arch:number, width:number, color:number, steps=3, curl=.13) {
  const [x,y,z]=root, c=Math.cos(angle),s=Math.sin(angle);
  const point=(t:number,side:number):V3=>{
    const arc=4*t*(1-t), w=width*(.14+.86*arc)*side;
    const d=reach*t*(.63+.37*t), bend=w+curl*reach*t*t;
    return [x+c*d-s*bend,y+rise*t+arch*arc+w*.27,z+s*d+c*bend];
  };
  const face=(a:V3,b:V3,d:V3,ta:number,tb:number,td:number)=>{
    const start=g.col.length;
    tri(g,a,b,d,color);tri(g,d,b,a,color);
    for(let k=start;k<g.col.length;k+=3){
      const i=(k-start)/3,t=i===0||i===5?ta:i===1||i===4?tb:td;
      const light=.36+t*.92;
      g.col[k]*=light*(.73+.44*t);g.col[k+1]*=light;g.col[k+2]*=.72+.37*t;
      g.nor[k]=.36*c;g.nor[k+1]=.933;g.nor[k+2]=.36*s;
    }
  };
  let l=point(0,-1),r=point(0,1);
  for(let j=1;j<steps;j++){
    const t=j/steps,v=(j-1)/steps;
    const along=width>reach*.13 ? 1-(1-t)**1.55 : t;
    const p=point(along,-1),q=point(along,1);
    face(l,r,p,v,v,t);face(r,q,p,v,t,t);
    l=p;r=q;
  }
  face(l,r,point(1,0),1-1/steps,1-1/steps,1);
}

export function tussock(far=false){
  const g=new GeoAcc();
  for(let i=0;i<(far?9:18);i++){
    const a=i*2.4,r=.24*Math.sqrt(hash2(i,32)),h=.19+.23*hash2(i,91)-r*.32;
    leaf(g,polar(a,r,-.025),a,.06+.66*r,h,.026,far?.043:.024,
      [0x709440,0x91ac4c,0xabc455][i%3],far?1:2);
  }
  return g.build();
}

export function rosette(g:GeoAcc,x:number,y:number,z:number,size:number,turn:number,red=false){
  const palette=red?[0x8c3449,0xb74852,0xd86859]:[0x427944,0x629648,0x8fb249];
  for(let i=0;i<17;i++){
    const t=i/17,a=turn+i*2.4, k=size*(.82+.26*hash2(i,23));
    leaf(g,[x,y-.018,z],a,k*(.81-.57*t),k*(.13+.65*t),k*(.16-.1*t),
      k*(red?.101:.076)*(1-.39*t),palette[i%3],4,.23*Math.sin(i));
  }
}

// Offset bells spiral around a leaning stem, closing into buds at the tip.
export function spires(g:GeoAcc,x:number,y:number,z:number,size:number,pigment:number){
  for(let i=0;i<5;i++){
    const a=i*2.4+x, h=size*(.58+i*.108);
    const at=(t:number)=>polar(a,size*(.13+.17*t),y+h*t,x,z);
    limb(g,at(0),at(1),size*.013,size*.005,0x598345,3);
    for(let j=0;j<12;j++){
      const t=.51+.042*j,b=a+j*2.4,p=at(t),r=size*(.059-.0027*j);
      const lip=(k:number)=>polar(k*1.047,r*.62,p[1]+r*(.56+.14*Math.cos(3.14159*k)),
        p[0]+Math.cos(b)*r*.8,p[2]+Math.sin(b)*r*.8);
      for(let k=0;k<6;k++){
        const u=lip(k),v=lip(k+1);
        tri(g,p,u,v,pigment,.66+j*.072);
        tri(g,v,u,p,0xffc8e4,.69);
      }
    }
  }
}

function canopy(g:GeoAcc,p:V3,r:number,seed:number,thin:boolean){
  const count=thin?10:26;
  for(let j=0;j<count;j++){
    const a=j*2.4+seed,t=j/count,k=r*(.82+.33*hash2(seed,j));
    const color=[0x396b3c,0x52863f,0x669849,0x88ac51][Math.floor(t*3.95)];
    leaf(g,p,a,k*(1-.65*t*t),k*(t-.28),.27*k,k*(thin?.29:.146),
      color,thin?2:4,.24*Math.cos(j));
  }
}

function fern(g:GeoAcc,thin:boolean){
  for(let i=0;i<7;i++){
    const a=i*2.4,r=.53+.31*hash2(i,32),h=.44+.19*hash2(i,59);
    if(thin){
      leaf(g,[0,-.04,0],a,r,h*.54,.34,.136,0x619446,2);
      continue;
    }
    const stem=(t:number)=>polar(a,r*t,h*t*(3-2.46*t)-.04);
    for(let j=0;j<7;j++){
      const t=(j+1)/7, p=stem(t);
      limb(g,stem(j/7),p,.012-.006*t,.011-.006*t,0x668b3d,3);
      const length=.09+.16*Math.sin(3*t);
      for(const sign of [-1,1]){
        leaf(g,p,a+sign*(1.16-.64*t),length,.065-.13*t,.034,
          length*.201,j<3?0x427c42:0x76a64d,2,.12*sign);
      }
    }
  }
}

// Neutral petals take the per-instance colour of the garden or wildflower drift.
function flowers(g:GeoAcc,thin:boolean){
  for(let i=0;i<(thin?2:4);i++){
    const a=i*2.4,h=.51-i*.057,p=polar(a,.19+.03*i,h);
    limb(g,polar(a,.082,-.045),p,.012,.007,0x517536,3);
    const n=thin?5:7;
    for(let j=0;j<n;j++){
      const turn=a+j*2*Math.PI/n;
      leaf(g,p,turn,.099,.042+.024*Math.sin(turn),-.007,thin?.07:.046,
        j%2?0xffeade:0xfffbeb,thin?1:2,0);
    }
    limb(g,p,[p[0],h+.028,p[2]],.036,.024,0xf4a326,5,0xffda49);
  }
}

export function campPlant(type:'bush'|'sapling'|'reed'|'flower'|'fern',thin:boolean){
  const g=new GeoAcc();
  if(type==='fern')fern(g,thin);
  else if(type==='flower')flowers(g,thin);
  else if(type==='reed'){
    for(let i=0;i<(thin?7:15);i++){
      const a=i*2.4;
      leaf(g,polar(a,.19,-.07),a,.18+.29*hash2(i,16),.62+.83*hash2(i,31),
        .15,.039,i%2?0x81a04c:0x648745,thin?1:3);
    }
    for(let i=0;i<2;i++){
      const p=polar(i*3,.16,1.18+i*.23);
      limb(g,[0,-.04,0],p,.022,.012,0x708944,3);
      limb(g,p,[p[0]+.02,p[1]+.26,p[2]],.046,.031,0x945030,5,0xdfb56f);
    }
  }else{
    const tree=type==='sapling';
    if(tree)limb(g,[0,-.12,0],[0,1.21,0],.043,.015,0x684332);
    for(let i=0;i<(tree?4:7);i++){
      const p=polar(i*2.4,tree?.21:i===6?0:.46,tree?.56+.21*i:.28+.077*i);
      limb(g,[0,tree?p[1]-.32:-.12,0],p,.031,.013,0x684332,3);
      canopy(g,p,tree?.364:.516,i+13,thin);
    }
  }
  return g.build();
}
