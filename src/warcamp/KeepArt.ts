import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { KeepPlan, height, pitch, rooms, type Room } from './KeepPlan';

const gold=0xf1b84f, bronze=0xa56632, ink=0x271f31,oak=0x774532,wood=0x482532,
  silk=0xab1636, ivory=0xffdeb0, sea=0x197b80, steel=0x8691a7,leaf=0x47905a;
const glow=new T.Color(4,1.65,.34), sides=[-1,1];
const facing=new T.PlaneGeometry().toNonIndexed();
const brassLight=new T.Color(2.4,1.01,.19);
const palette=[0x534866,0x676076,0x957975,0xab8b82,0xa07565,0x736675,0x716178];
export function buildKeep(plan:KeepPlan,emit:(a:GeoAcc,r:Room,detail:boolean,lock?:string)=>void){
 for(const r of rooms){
  const {level:l,i,name,x:X,z:Z}=r,Y=height(l),stone=palette[l+2],high=l>=3;
  const cloth=l<0?0x403564:l===2?sea:silk;
  let a=new GeoAcc();
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number|T.Color,roll=0,yaw=0)=>
    a.box(X+x,Y+y,Z+z,w,h,d,c,0,yaw,roll);
  const shape=(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,c:number|T.Color)=>
    a.prim(g,X+x,Y+y,Z+z,w,h,d,c);
  const cyl=(x:number,y:number,z:number,w:number,h:number,c:number|T.Color)=>shape(UNIT.cyl,x,y,z,w,h,w,c);
  const gem=(x:number,y:number,z:number,w:number,h:number,c:number|T.Color)=>shape(UNIT.ico,x,y,z,w,h,w,c);
  const block=(x:number,y:number,z:number,w:number,h:number,d:number,lock?:string)=>
    plan.blocks.push({x:X+x,y:Y+y,z:Z+z,w,h,d,lock});
  const solid=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{
    box(x,y,z,w,h,d,c);block(x,y,z,w,h,d);
  };
  const use=(x:number,z:number,name:string,action:string)=>plan.uses.push({room:r,x:X+x,y:Y,z:Z+z,name,action});
  const pillar=(x:number,z:number,h=5.35)=>{
    cyl(x,h/2,z,.52,h,stone);
    for(const y of [.17,.45,h-1,h-.48,h-.19])cyl(x,y,z,y===.45||y===h-1?.62:.85,.23,y===.45||y===h-1?gold:ivory);
    block(x,1.6,z,.73,3.2,.73);
    if(i===1||!i){
      for(const y of [.64,h-1.24])cyl(x,y,z,.57,.09,bronze);
      for(const s of sides)box(x,1.69,z+s*.271,.19,.19,.044,gold,.785);
    }
  };
  const arch=(x:number,z:number,radius:number,side=false)=>{
    for(const s of sides)for(let j=0;j<8;j++){
      const t=(j+.5)*Math.PI/16,u=s*radius*Math.cos(t),y=2.68+1.99*Math.sin(t);
      const angle=s*Math.atan2(radius*Math.sin(t),1.99*Math.cos(t));
      a.box(X+x+(side?0:u),Y+y,Z+z+(side?u:0),.34,Math.hypot(radius*Math.sin(t),2*Math.cos(t))*.205,.45,
        j===7?gold:j%2?ivory:0xd4ac91,0,side?-Math.PI/2:0,angle);
    }
  };
  const wall=(x:number,z:number,len:number,side=false,door=false,open=high)=>{
    const span=(u:number,y:number,w:number,h:number,d:number,c:number,collide=true)=>{
      const px=x+(side?0:u),pz=z+(side?u:0);
      box(px,y,pz,side?d:w,h,side?w:d,c);
      if(collide)block(px,2.65,pz,side?d:w,5.3,side?w:d);
    };
    if(door){
      for(const s of sides){
        const w=len/2-1.48;
        span(s*(1.48+w/2),open?.48:2.75,w,open?.96:5.5,.31,stone);
        pillar(x+(side?0:s*1.58),z+(side?s*1.58:0));
      }
      if(!open)span(0,5.1,3,.8,.31,stone,false);
      arch(x,z,1.58,side);
    }else{
      span(0,open?.46:2.75,len,open?.92:5.5,.3,stone);
      // Thin offset faces keep the mortar visible on both sides without
      // building six faces and a collider for every individual stone.
      if(!open)for(let row=0;row<8;row++){
        const step=len/Math.ceil(len/1.28);
        for(let edge=-(row%2)*step*.5;edge<len-.01;edge+=step){
          const lo=Math.max(0,edge),hi=Math.min(len,edge+step),u=(lo+hi-len)/2;
          const tone=new T.Color(stone).multiplyScalar(.88+.16*Math.sin(row*53+edge*17+X)+.22*Math.sin(Math.PI*row/8));
          for(const s of sides)a.prim(facing,X+x+(side?s*.153:u),Y+.55+row*.563,Z+z+(side?u:s*.153),
            hi-lo-.024,.54,1,tone,0,side?s*Math.PI/2:s<0?Math.PI:0,0,.11);
        }
      }
      for(const y of open?[.91]:[.22,4.83,5.16])span(0,y,len,.16,.44,y===4.83?bronze:ivory,false);
      if(open)for(let j=1;j<len;j+=2)span(j-len/2,1.24,.93,.64,.41,stone,false);
    }
  };
  const carpet=(x:number,z:number,w:number,d:number)=>{
    for(const [j,c] of [wood,gold,cloth].entries())box(x,.021+j*.009,z,w-j*.13,.015,d-j*.13,c);
    for(const s of sides)for(let j=1;j<d;j++)box(x+s*(w/2-.25),.052,z+j-d/2,.12,.012,.12,gold,0,.785);
    if(w>3)for(const s of sides){
      box(x+s*(w/2-.405),.054,z,.027,.012,d-.29,bronze);
      for(let j=0;j<9;j++)box(x+j*.21-.84,.039,z+s*d/2,.074,.025,.23,ivory);
    }
  };
  const banner=(x:number,z:number,y=3.22)=>{
    box(x,y,z,1.48,3,.09,gold);box(x,y,z,1.37,2.87,.12,cloth);
    box(x,y+1.58,z,1.8,.1,.16,gold);
    for(const s of sides){
      box(x+s*.21,y-.13,z+.09,.17,.76,.08,gold,-s*.64);
      for(let k=0;k<5;k++)box(x+s*(.12+k*.107),y-1.06+.024*k*k,z+.085,.083,.21,.036,gold,-s*(1.15-.23*k));
      gem(x+s*.86,y+1.58,z,.19,.21,gold);
      box(x+s*.32,y+.59,z+.09,.19,.36,.09,gold,-s*.34);
    }
    box(x,y+.51,z+.1,.79,.18,.08,gold);box(x,y+.73,z+.1,.27,.27,.09,gold,.785);
  };
  const glass=(x:number,z:number,w=1)=>{
    box(x,2.72,z,w*1.75,3.97,.18,ink);
    for(let k=-2;k<=2;k++){
      const h=3.57-Math.abs(k)*.42;
      box(x+k*w*.31,.97+h/2,z+.11,w*.275,h,.08,[0x277cc2,0x25c8d3,0xffae43,0xd84659,0x7551d7][k+2]);
    }
    for(let j=0;j<3;j++)box(x,1.55+j*.9,z+.17,1.7*w,.06,.08,bronze);
    box(x,2.72,z+.2,.87,.87,.09,gold,.785);box(x,2.72,z+.26,.57,.57,.08,glow,.785);
    for(const s of sides){
      box(x+s*w*.85,2.31,z+.11,.11,3,.29,ivory);
      box(x+s*w*.45,4.16,z+.12,.13,1.34,.28,ivory,s*.78);
      for(const v of [1.51,3.91])box(x+s*.29*w,v,z+.19,.49,.055,.045,gold,-s*.83);
    }
    gem(x,4.69,z+.12,.28,.38,gold);
    box(x,.85,z,2*w,.19,.63,ivory);
  };
  const shelf=(x:number,z:number)=>{
    solid(x,1.85,z,2.36,3.7,.52,wood);
    for(let k=0;k<6;k++){
      box(x,.22+k*.57,z+.24,2.4,.088,.46,oak);
      for(let j=0;j<11;j++){
        const h=.31+((j*11+k*3)%5)*.036;
        box(x-1+j*.2,.27+k*.57+h/2,z+.32,.174,h,.25,[silk,sea,bronze,steel,oak][(k+j*3)%5]);
        box(x-1+j*.2,.34+k*.57,z+.454,.156,.023,.01,gold);
      }
    }
  };
  const tiles=(x:number,z:number,w:number,d:number)=>{
    box(x,-.14,z,w,.25,d,ink);
    for(let k=0;k<d;k++)for(let j=0;j<w;j++){
      box(x-w/2+j+.5,-.023,z-d/2+k+.5,.989,.046,.989,new T.Color(stone).multiplyScalar(.65+((j*17+k*31+j*k)%11)*.028));
    }
    if(!high)box(x,5.39,z,w,.2,d,wood);
  };
  if(!i){
    for(const s of sides){
      tiles(3.5*s,0,3,16);tiles(1*s,6,2,4);tiles(s,-6,2,4);
      solid(1.79*s,2.75,0,.42,5.5,8,stone);
      for(let j=-3;j<=3;j+=3) pillar(1.85*s,j);
      for(const z of [-4,4])wall(5*s,z,8,true,true);
    }
    wall(0,-8,10,false,true);wall(0,8,10,false,l===0,false);
    if(l===0){
      tiles(0,11.5,6,7);
      wall(0,15,6,false,false,false);
      arch(0,11.4,2.74);
      carpet(0,11.42,2.57,6.8);
      for(const s of sides){
        wall(s*3,11.5,7,true);
        pillar(2.71*s,11.4);
        box(.72*s,1.76,14.75,1.42,3.52,.24,oak);
        for(const y of [.4,1.8,3.1])box(.72*s,y,14.58,1.41,.12,.13,gold);
      }
      use(0,14.5,'Return to the War Table','exit');
    }else if(!high){
      for(const x of [-2.9,0,2.9])box(x,2.75,7.76,1.48,3.55,.18,cloth);
    }
    if(l<4){
      for(let j=0;j<28;j++){
        const z=4-(j+.5)*8/28,y=pitch*(j+1)/28;
        box(0,y-.21,z,3.3,.42,.29,ivory);
        box(0,y-.099,z,1.89,.221,.302,cloth);
        for(const s of sides)box(.93*s,y+.01,z,.06,.019,.306,gold);
      }
      for(const s of sides)a.box(X+1.47*s,Y+3.59,Z,.1,.11,9.72,gold,.602);
    }else solid(0,.58,4.56,3.2,1.16,.22,stone);
    if(l===-2)solid(0,2,-4.12,3.2,4,.22,stone);
    for(const z of [-4,4])arch(0,z,1.68);
    for(const x of [-3.46,3.46])carpet(x,0,2.12,15.7);
  }else if(i===1){
    tiles(0,0,20,12);
    wall(0,-6,20);
    for(const s of sides){
      wall(10*s,0,12,true);wall(7.5*s,6,5);
      for(const z of [-4,0,4])pillar(4.22*s,z);
      if(!high){
        for(const x of [3.4,8.3])banner(x*s,-5.71);
        if(l>=0)for(const x of [1.15,5.78])glass(x*s,-5.73,1.17);
        else for(let j=0;j<6;j++)for(let k=0;k<5;k++){
          const u=s*(.85+j*1.57),v=1+k*.73;
          box(u,v,-5.69,1.48,.66,.23,ink);
          box(u,v,-5.55,1.21,.48,.09,stone);
          box(u,v,-5.49,.35,.1,.06,bronze);
        }
      }
    }
    for(const z of [-4,0,4]){
      arch(0,z,4.22);
      if(!high)box(0,5,z,20,.42,.41,oak);
    }
    carpet(0,0,3.89,11.86);
  }else{
    tiles(0,0,8,8);
    if(Math.abs(X)===17){
      wall(-Math.sign(X)*4,0,8,true,true);
      wall(Math.sign(X)*4,0,8,true);
    }
    if(i<6)wall(0,-4,8,false,name==='Escape tunnel');
    else {wall(0,4,8,false,name==='Loggia');wall(0,-4,8);}
    if(!high){
      for(const s of sides){
        for(const z of [-3.51,3.51])solid(3.6*s,2.65,z,.25,5.3,.38,oak);
        box(2.96*s,4.47,0,.23,2.26,.38,bronze,-s*.74);
      }
      for(const z of [-3.51,0,3.51])box(0,5.05,z,8,.4,.36,oak);
    }
    if(high&&[3,4,7,8].includes(i)){
      box(0,5.36,0,8,.25,8,wood);
      for(const x of [-3.4,3.4])for(const z of [-3.41,3.41])pillar(x,z);
    }
    const lock=({ 'Hidden vault':'vault','Treasury':'trust','Escape tunnel':'seal','Prison cells':'key'} as Record<string,string>)[name];
    if(lock){
      const x=-Math.sign(X)*4;
      block(x,2.35,0,.44,4.7,2.96,lock);
      emit(a,r,false);a=new GeoAcc();
      for(let j=-5;j<=5;j++)box(x,2.31,j*.26,.34,4.62,lock==='key'?.11:.27,lock==='key'?steel:wood);
      for(const y of [.41,2,3.61])box(x,y,0,.47,.12,2.96,gold);
      if(lock==='vault'){
        for(let k=0;k<6;k++){
          box(x+.23,.32+k*.62,0,.48,.09,2.85,oak);
          for(let j=-6;j<=6;j++)box(x+.25,.61+k*.62,j*.205,.4,.46,.18,[bronze,sea,silk][(j+6+k)%3]);
        }
      }
      emit(a,r,false,lock);a=new GeoAcc();
      use(x,0,({vault:'Pull the gilt volume',trust:'Show faction seal',seal:'Turn the sun disc',key:'Open the cells'})[lock]!,lock);
    }
  }
  emit(a,r,false);a=new GeoAcc();

  const candle=(x:number,y:number,z:number)=>{
    cyl(x,y+.16,z,.12,.32,ivory);gem(x,y+.4,z,.13,.27,glow);
  };
  const chandelier=(x:number,z:number,n:number)=>{
    cyl(x,4.6,z,.068,1.4,bronze);
    cyl(x,3.94,z,.32,.52,gold);
    for(let j=0;j<n;j++){
      const q=j*2*Math.PI/n,u=Math.sin(q),v=Math.cos(q),rad=n/7;
      box(x+u*rad/2,3.75,z+v*rad/2,.085,.115,rad,bronze,0,q);
      const angle=q+Math.PI/n;
      box(x+Math.sin(angle)*rad*Math.cos(Math.PI/n),3.74,z+Math.cos(angle)*rad*Math.cos(Math.PI/n),
        2*rad*Math.sin(Math.PI/n)+.02,.142,.072,gold,0,angle);
      if(j%2===0){
        cyl(x+u*rad,3.59,z+v*rad,.026,.29,bronze);
        gem(x+u*rad,3.37,z+v*rad,.137,.29,l<0?0x73dfef:brassLight);
      }
      cyl(x+u*rad,3.76,z+v*rad,.25,.16,gold);
      candle(x+u*rad,3.83,z+v*rad);
    }
  };
  const table=(x:number,z:number,w=3,d=1.25)=>{
    block(x,.5,z,w,1,d);
    for(const s of sides)for(const t of sides)box(x+s*(w/2-.18),.47,z+t*(d/2-.18),.18,.94,.18,wood);
    box(x,.92,z,w,.19,d,oak);box(x,.86,z,w+.02,.043,d+.02,bronze);
    candle(x-w*.36,1.02,z);
  };
  const supper=(x:number,z:number,n:number)=>{
    table(x,z,1.74,n*1.34);
    box(x,1.04,z,.62,.039,n*1.35,cloth);
    for(let j=0;j<n;j++){
      const v=z+(j-(n-1)/2)*1.34;
      for(const s of sides){
        cyl(x+s*.58,1.052,v,.46,.055,ivory);
        gem(x+s*.58,1.17,v,.29,.23,j%2?bronze:leaf);
        cyl(x+s*.47,1.18,v-.38,.14,.31,gold);
        solid(x+s*1.32,.32,v,.62,.64,.64,wood);
        box(x+s*1.57,.77,v,.11,1.04,.64,cloth);
      }
      if(j%2)candle(x,1.08,v);
    }
  };
  const fire=(x:number,z:number)=>{
    solid(x,1.45,z,2.94,2.9,1.07,stone);
    box(x,1.24,z+.54,2.34,2.17,.1,ink);
    box(x,2.83,z,3.29,.26,1.48,ivory);
    for(const s of sides){
      box(x+s*1.31,1.35,z+.58,.28,2.6,.33,bronze);
      for(const y of [.24,2.32,2.57])box(x+s*1.31,y,z+.61,.42,.13,.4,ivory);
    }
    for(let j=-4;j<=4;j++){
      const q=j*.29;
      box(x+1.22*Math.sin(q),1.63+.84*Math.cos(q),z+.66,.365,.28,.26,j===0?gold:stone,-q);
    }
    for(let j=-2;j<=2;j++)box(x+j*.41,.24,z+.92,.09,.42,.09,ink);
    box(x,.32,z+.92,2.17,.079,.08,bronze);
    block(x,.61,z+.74,2.19,1.22,.54);
    for(let j=-3;j<=3;j++)gem(x+j*.28,.62,z+.68,.49,1.1+.51*Math.cos(j*4),j%2?glow:0xff5312);
    for(const s of sides)candle(x+s,2.97,z);
    use(x,z+1,'Tend the hearth','fire');
  };
  const statue=(x:number,z:number)=>{
    solid(x,.41,z,1.36,.82,1.36,ink);box(x,.85,z,1.42,.11,1.42,gold);
    gem(x,1.66,z,1.12,1.89,ivory);gem(x,2.64,z,1.34,1.18,ivory);
    gem(x,2.47,z+.49,.69,.51,gold);gem(x,2.55,z+.8,.22,.16,ink);
    for(const s of sides){
      shape(UNIT.cone,x+s*.47,3.13,z,.55,.91,.58,ivory);
      gem(x+s*.29,2.72,z+.49,.14,.18,sea);cyl(x+s*.33,1.41,z+.35,.28,1.05,ivory);
    }
  };
  const plant=(x:number,z:number)=>{
    cyl(x,.43,z,.96,.86,bronze);block(x,.45,z,1,.9,1);
    for(let j=0;j<9;j++)gem(x+.38*Math.sin(j*4),1.24+j*.126,z+.38*Math.cos(j*4),1.04,1.47,j%2?leaf:0x84b64b);
    for(let j=0;j<5;j++)gem(x+.66*Math.sin(j*4),1.6+j*.18,z+.66*Math.cos(j*4),.31,.31,j%2?gold:silk);
  };
  const cache=(x:number,z:number)=>{
    solid(x,.55,z,1.6,1.1,.87,oak);
    for(const s of [-1,0,1])box(x+s*.57,.55,z,.13,1.17,.94,gold);
    box(x,.72,z,1.67,.08,.98,bronze);
    for(const s of sides)box(x+s*.34,.36,z+.44,.52,.46,.036,wood);
    box(x,.66,z+.51,.25,.25,.09,gold,.785);gem(x,.68,z+.58,.094,.112,ink);
    for(const s of sides)for(const t of sides)box(x+s*.7,.13,z+t*.39,.21,.22,.18,bronze);
  };
  const rack=(x:number,z:number)=>{
    solid(x,1.12,z,2.41,2.24,.49,wood);
    for(const s of [-1,0,1]){
      cyl(x+s*.76,1.5,z+.32,.07,2.97,gold);
      box(x+s*.76,1.26,z+.41,.74,.74,.08,gold,.785);
      box(x+s*.76,1.26,z+.46,.61,.61,.08,s===0?sea:silk,.785);
      gem(x+s*.76,1.26,z+.54,.19,.19,ivory);
    }
  };
  const desk=()=>{
    table(0,-2.17,3.68);
    for(let j=0;j<4;j++)box(.7*j-.72,1.034+.017*j,-2.17,.66,.026,.87,ivory,0,j*.24);
    for(let j=0;j<3;j++)box(1.34,1.11+j*.14,-2.17,.63,.13,.76,[wood,sea,silk][j]);
    cyl(-1,1.14,-1.81,.17,.19,ink);cyl(-1,1.23,-1.81,.18,.04,gold);
    box(-.88,1.5,-1.81,.027,.74,.025,gold,-.39);
    box(-.78,1.72,-1.81,.125,.43,.042,ivory,-.39);
    for(let j=0;j<6;j++)box(-.72,1.055,-2.4+j*.09,.44-j%3*.059,.007,.014,wood);
    cyl(-.55,1.066,-1.86,.13,.036,silk);
  };
  if(!high&&i!==1){
    if(!i){for(const x of [-3.45,3.45])chandelier(x,0,5);}
    else{
      chandelier(0,.6,6);
      if(l>=0)glass(0,-3.73);
      else banner(0,-3.72);
      if(l>0||i%2)carpet(0,.2,3.28,5.94);
    }
  }
  if(i===1){
    if(!high)for(const s of sides){
      for(const z of [-2,2])arch(4.22*s,z,2,true);
      for(const x of [2.8,5.4,8.5]){
        box(s*x,5.14,0,.21,.3,11.78,oak);
        box(s*x,4.985,0,.061,.033,11.78,gold);
      }
      for(const z of [-4,0,4]){
        box(s*4.22,4.67,z,.15,.15,1.03,bronze);
        gem(s*4.22,4.36,z+.43,.32,.47,brassLight);
      }
    }
    if(!high)for(const x of [-5.9,0,5.9])chandelier(x,0,x?8:13);
    switch(l){
      case -2:
        for(const s of sides){
          statue(s*2.65,-4.13);
          for(let j=-1;j<=1;j++){
            const x=s*6.62,z=j*3.42;
            solid(x,.51,z,3.47,1.02,1.51,ink);
            box(x,1.08,z,3.68,.19,1.68,stone);
            for(const t of sides){box(x+t,1.19,z,.15,.08,1.67,gold);candle(x+t*1.46,1.18,z);}
          }
        }
        for(let j=0;j<12;j++){
          const q=Math.PI*j/6;
          box(Math.sin(q)*1.42,2.91+Math.cos(q)*1.42,-5.29,.77,.12,.19,j%3?bronze:gold,-q);
          gem(Math.sin(q)*1.19,2.91+Math.cos(q)*1.19,-5.18,.16,.16,new T.Color(.34,1.83,2.8));
        }
        for(const s of sides)for(let k=0;k<3;k++)candle(s*(1.12+.3*k),.1,-4.32+.19*k);
        cache(0,-4.53);use(0,-3.7,'Face the Hollow Choir','choir');break;
      case -1:
      case 2:
        for(const s of sides){
          cyl(s*6.79,.4,0,4.37,.8,ivory);cyl(s*6.79,.82,0,4.03,.08,0x258fbb);block(s*6.79,.42,0,4.3,.84,4.3);
          cyl(s*6.79,1.41,0,.37,1.17,gold);cyl(s*6.79,2,0,1.92,.17,bronze);
          for(let j=-2;j<=2;j++)if(l===2)plant(s*(j%2?8.64:3.1),j*2.18);
        }
        statue(0,-4.52);use(0,-3.46,l===2?'Gather winter mint':'Draw clear water',l===2?'mint':'water');break;
      case 0:
        for(const s of sides){supper(6.77*s,0,6);statue(s*2.54,-4.29);}
        fire(0,-5.29);use(5.1,1,'Join the seasonal feast','feast');break;
      case 1:
        for(const s of sides){
          statue(s*2.69,-3.4);banner(6.83*s,-4.89,3);
          for(let j=-1;j<=1;j++)rack(6.76*s,3.3*j);
        }
        for(let j=0;j<3;j++)solid(0,.08+.16*j,-3.84,4.3-.62*j,.16,3.26-.56*j,j%2?gold:ivory);
        box(0,2.35,-4.47,1.91,3.74,.34,gold);box(0,2.32,-4.24,1.57,3.43,.23,silk);
        for(let j=-2;j<=2;j++)shape(UNIT.cone,j*.38,4.38-Math.abs(j)*.21,-4.45,.51,1.03,.51,gold);
        box(0,.91,-3.93,1.8,.87,1.41,silk);
        for(const s of sides){
          box(s*.91,1.22,-3.85,.27,1.3,1.55,gold);
          gem(s*.91,1.84,-3.17,.39,.45,bronze);
          box(s*.74,2.79,-4.092,.033,2.55,.058,gold);
          for(let k=0;k<8;k++)gem(s*.73,1.68+k*.31,-4.05,.081,.083,ivory);
          for(let k=0;k<5;k++)box(s*(.17+.1*k),2.32+k*.1,-4.04,.088,.24,.074,gold,-s*.82);
          box(s*.25,3.31,-4.04,.14,.7,.08,gold,-s*.79);
        }
        box(0,3.6,-4.04,.89,.16,.09,gold);
        box(0,3.31,-3.97,.24,.24,.1,sea,.785);
        box(0,1.16,-3.19,1.61,.06,.06,gold);
        use(0,-1.94,'Take the roll of honour','oath');break;
      default: for(const s of sides){statue(6*s,-4);rack(7*s,3);}
        table(0,-3);use(0,-2,'Survey the valley','map');
    }
  }else if(i>1)switch(name){
    case 'Escape tunnel':
      tiles(0,-10,4,12);
      for(const s of sides)wall(s*2,-10,12,true);
      for(const z of [-6,-10,-14]){
        arch(0,z,1.69);
        for(const s of sides){
          pillar(s*1.69,z);
          box(s*1.36,1.54,z,.39,.16,.29,bronze);
          candle(s*1.32,1.62,z);
        }
      }
      wall(0,-16,4);
      for(const s of sides)box(s*.49,1.82,-15.61,.12,3.64,.14,oak);
      for(let j=0;j<9;j++)box(0,.3+j*.39,-15.61,1.15,.1,.18,bronze);
      cache(-2.37,2.7);cache(2.37,2.7);
      use(0,-15.2,'Climb out to the forecourt','escape');break;
    case 'Royal library':case 'Archives':case 'Study':
      for(const x of [-2.52,2.52])shelf(x,-3.41);
      if(name==='Royal library'){
        for(const x of [-2.52,0,2.52])shelf(x,3.25);
        for(const s of sides){
          box(s*2.85,4.11,-3.32,2.16,.26,.66,bronze);
          for(let j=0;j<6;j++)box(s*(1.97+j*.34),4.54,-3.28,.29,.65,.42,j%2?sea:wood);
        }
        for(const s of sides)solid(-2.36+s*.36,2,-2.64,.09,4,.14,oak);
        for(let j=0;j<10;j++)box(-2.36,.21+j*.39,-2.64,.79,.084,.15,gold);
      }
      desk();use(0,-1,'Read the register','read');break;
    case 'Commander':case 'Guard station':case 'Questioning':case 'Embassy':case 'Command lookout':case 'Observation':
      desk();if(!high)banner(2.57,-3.69);
      use(0,-1,'Examine dispatches',name==='Commander'?'board':name==='Guard station'?'order':name==='Questioning'?'clue':'map');break;
    case 'War council':
      table(0,-1.86,4.7,2.46);box(0,1.035,-1.86,4,.046,2.14,sea);
      for(let j=0;j<19;j++)gem(Math.sin(j*8)*1.61,1.12,-1.84+.73*Math.cos(j*2),.54,.31,j%3?leaf:gold);
      for(const s of sides)for(let j=0;j<3;j++){
        const x=s*(.52+j*.54),z=-2.4+j*.51;
        cyl(x,1.43,z,.04,.71,gold);
        box(x+s*.14,1.66,z,.29,.19,.04,s<0?silk:sea);
        gem(x,1.82,z,.09,.09,gold);
      }
      use(0,-.39,'Campaign operations','command');
      use(2.3,-1.63,'Open the world map','map');break;
    case 'Kitchens':case 'Smithy':case 'Scullery':
      fire(-2,-3.24);table(1.74,-2.29,2.64);
      for(let j=0;j<5;j++){
        const x=.89+j*.41;
        cyl(x,3.98,-2.68,.028,2.5,ink);
        if(name==='Kitchens'){
          for(const s of sides)gem(x+s*.068,2.53,-2.68,.161,.54,j%2?leaf:0xb54124);
          cyl(x,2.78,-2.68,.18,.074,bronze);
          gem(x,1.18,-2.04,.33,.29,[leaf,0xe2a53b,0xdf4922,0xb84936,leaf][j]);
        }else{
          cyl(x,1.21,-2.2,.35,.35,name==='Smithy'?steel:bronze);
          a.prim(UNIT.cyl,X+x,Y+2.51,Z-2.68,.34,.1,.34,name==='Smithy'?ink:bronze,Math.PI/2);
          box(x,2.79,-2.68,.061,.32,.06,wood);
        }
      }
      if(name==='Smithy'){
        cache(-2.4,2.74);use(-2.4,2.3,'Collect a field repair kit','repair');
        cyl(2.48,.33,2.56,1.19,.66,oak);block(2.48,.61,2.56,1.45,1.22,1.12);
        box(2.48,.74,2.56,.94,.18,.67,ink);box(2.48,.96,2.56,.55,.35,.46,steel);
        box(2.48,1.21,2.56,1.39,.26,.58,ink);box(2.48,1.35,2.56,1.39,.06,.58,steel);
      }
      if(name==='Kitchens'){
        solid(-2.26,.81,2.65,2.47,1.62,1.72,stone);shape(UNIT.dome,-2.26,1.61,2.65,2.49,1.49,1.72,oak);
        cyl(-2,1.18,-2.17,1.32,.67,ink);cyl(-2,1.52,-2.17,1.2,.03,bronze);
        cyl(-2,1.49,-2.17,1.4,.097,steel);
        for(const s of sides){
          box(-2+s*.75,1.31,-2.17,.23,.11,.21,bronze);
          box(-2+s*.51,.56,-2.17,.096,.81,.12,ink,-s*.18);
        }
        for(let j=0;j<7;j++)gem(-2+.4*Math.cos(j*2),1.56,-2.17+.33*Math.sin(j*2),.15,.12,j%2?leaf:ivory);
        box(-1.76,1.82,-2.28,.072,.87,.067,oak,-.48);
        box(1.79,1.044,-2.06,2.14,.071,.63,0xbd7a41);
      }else if(name==='Scullery'){
        for(const x of [-2.53,2.53]){
          block(x,.41,2.56,1.64,.82,1.64);cyl(x,.42,2.56,1.64,.84,oak);
          cyl(x,.84,2.56,1.52,.036,0x5095ae);
          for(const y of [.19,.7])cyl(x,y,2.56,1.68,.08,steel);
        }
      }
      use(1.73,-1,name==='Smithy'?'Work the forge':name==='Kitchens'?'Cook the house broth':'Fill the kettle',name==='Smithy'?'workshop':name==='Kitchens'?'cook':'water');break;
    case 'Prison cells':
      for(const s of sides){
        solid(s*2.41,.28,-2.59,1.85,.56,1.46,wood);
        box(s*2.41,.61,-2.59,1.76,.14,1.34,0xb18a49);
        for(let j=0;j<6;j++)box(s*(1.2+.43*j),2.36,-1.41,.077,4.72,.08,ink);
        solid(s*2.31,1.18,-1.41,2.36,.14,.15,steel);
        box(s*2.31,3.22,-1.41,2.36,.14,.15,steel);
        for(let k=0;k<4;k++)box(s*2.13+k*.12,2.16,-3.81,.034,.43,.033,ivory,.08);
        box(s*2.13+.17,2.19,-3.81,.63,.035,.035,ivory,.48);
      }
      use(1.97,-.32,'Escort the missing clerk','rescue');break;
    case 'Barracks':case 'Guest rooms':case 'Royal chambers':case 'Servants’ beds':case 'Officers':case 'Attendants':
      for(const s of sides){
        solid(s*2,.37,-2.06,1.91,.74,2.87,oak);
        box(s*2,.78,-2.06,1.91,.23,2.79,ivory);box(s*2,.92,-1.69,1.93,.16,1.98,cloth);
        box(s*2,1,-3.04,1.4,.28,.66,ivory);
        box(s*2,1.014,-1.21,1.94,.027,.12,l===2?gold:ivory);
        box(s*2,1.024,-1.39,1.94,.028,.041,bronze);
        box(s*2,.93,-3.52,2.01,1.83,.19,wood);
        box(s*2,1.75,-3.5,2.13,.096,.29,bronze);
        if(l===2){
          for(const t of sides){
            const x=s*2+t*.92;
            cyl(x,1.73,-.74,.11,3.46,gold);
            gem(x,3.68,-.74,.22,.34,gold);
            for(let j=0;j<4;j++)box(x-t*.089*j,2.83+j*.14,-.79,.14,1.34-j*.25,.16,j%2?0x20535b:sea,-t*.13);
            cyl(x,2.37,-.73,.27,.11,gold);
          }
          box(s*2,3.51,-2.06,2.11,.21,3.07,cloth);
          box(s*2,3.39,-.51,2.11,.092,.092,gold);
        }
      }
      solid(0,.41,-2.89,1.04,.82,.83,oak);candle(.26,.82,-2.79);
      for(let j=0;j<2;j++)box(-.19,.89+j*.137,-2.95,.48,.124,.54,j?sea:wood,0,j*.18);
      cache(2.51,2.78);
      use(1.97,-.32,'Rest by the bed','rest');break;
    case 'Hall of heroes':case 'Armory':case 'Archers':case 'Guardroom':case 'Watchtower':case 'Field stores':case 'Sentry post':
      for(const s of sides)rack(s*2,-3.17);
      if(!high)statue(2.68,2.62);
      use(1.92,-2,'Inspect equipment',name==='Hall of heroes'?'hall':'armory');break;
    case 'Private dining':supper(0,-2.18,2);use(0,-.51,'Sit for supper','rest');break;
    case 'Chapel':case 'Buried chapel':case 'Moon shrine':case 'Vigil':case 'Ossuary':case 'Catacombs':case 'Seal chamber':
      for(const s of sides){statue(s*2.53,-2.78);candle(s*2.53,.94,-2.19);}
      table(0,-2.47,2.22);
      if(name==='Moon shrine'||name==='Seal chamber'){
        const moon=name==='Moon shrine';
        a.prim(UNIT.cyl16,X,Y+2.68,Z-3.27,1.42,.12,1.42,moon?0x99eaff:glow,Math.PI/2);
        if(moon)a.prim(UNIT.cyl16,X+.24,Y+2.83,Z-3.18,1.23,.11,1.23,ink,Math.PI/2);
        else for(let j=0;j<12;j++){
          const q=j*Math.PI/6;
          box(.98*Math.sin(q),2.68+.98*Math.cos(q),-3.24,.11,.39,.07,gold,-q);
        }
      }
      use(0,-1.42,'Touch the inscription',name==='Moon shrine'?'moon':name==='Seal chamber'?'sun':name==='Catacombs'?'shade':'read');break;
    case 'Hidden vault':case 'Treasury':case 'Evidence':case 'Dressing room':
      for(const s of sides){cache(2*s,-2.72);shelf(2.55*s,-3.53);}
      use(1.97,-1.84,'Inspect the coffer',name==='Evidence'?'evidence':name==='Dressing room'?'tailor':'loot');break;
    case 'Bell tower':
      for(const s of sides)pillar(2*s,-2);
      box(0,4.78,-2,4.61,.37,.41,oak);
      for(const [y,w,h,c] of [[4.53,.64,.51,ink],[4.29,1.21,.31,gold],[4,1.52,.38,bronze],[3.54,1.67,.64,bronze],[3.16,1.81,.17,gold],[2.94,1.97,.34,bronze],[2.71,2.32,.22,gold]])cyl(0,y,-2,w,h,c);
      gem(0,2.42,-2,.46,.57,ink);
      box(0,3.52,-1.13,.5,.5,.08,gold,.785);
      use(0,-1.6,'Ring the watch bell','bell');break;
    case 'Beacon':case 'Flag tower':case 'West gallery':case 'East gallery':case 'East walk':case 'West walk':case 'West view':case 'East view':case 'Loggia':
      for(const s of sides){
        if(!high)plant(s*2.62,-2.77);
        else {cyl(s*2.62,2.58,-2.77,.11,5.16,gold);banner(s*2.62,-2.66);}
      }
      if(name==='East view'){gem(3,.67,3,.43,.64,glow);use(3,3,'Take the sunstone','stone');}
      if(name==='Loggia'){
        tiles(0,10,4,12);
        wall(0,16,8,false,true);
        for(const s of sides){
          wall(s*2,10,12,true);
          wall(s*4,19,6,true,false,true);
          for(const z of [7,10,13])pillar(s*1.74,z);
        }
        carpet(0,10,2,11.92);
        box(0,-.14,19,8,.28,6,ivory);
        wall(0,22,8,false,false,true);
      }
      if(name==='Beacon'){cyl(0,.81,-2,1.18,1.62,ink);gem(0,2,-2,1.23,1.62,glow);block(0,1,-2,1.3,2,1.3);use(0,-1,'Light the signal','bell');}
      break;
    default:
      for(let j=0;j<5;j++){
        const x=-2.64+j*1.32;
        cyl(x,.74,-2.8,1.17,1.48,oak);block(x,.74,-2.8,1.17,1.48,1.17);
        for(const y of [.21,1.21,1.47])cyl(x,y,-2.8,1.21,.087,bronze);
        if(name==='Pantry'||name==='Food stores'){
          for(let k=0;k<8;k++)gem(x+.33*Math.cos(k*2),1.58+.12*(k%2),-2.8+.33*Math.sin(k*2),.38,.39,[leaf,silk,0xe29937][j%3]);
        }else if(name==='Wine cellar'){
          for(const s of sides){
            cyl(x+s*.21,1.74,-2.81,.23,.51,0x17443b);cyl(x+s*.21,2.06,-2.81,.11,.18,sea);
            cyl(x+s*.21,1.73,-2.81,.24,.19,ivory);cyl(x+s*.21,2.17,-2.81,.12,.069,bronze);
          }
        }
      }
      for(const x of [-2,2])cache(x,2.71);
      use(0,-1.8,'Inspect supplies',name==='Pantry'?'recipe':name==='Supply gate'?'market':'stores');
  }
  emit(a,r,true);
 }
}
