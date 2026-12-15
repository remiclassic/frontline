import { frostSkyline } from './FrostfallSkyline';
import { winterRoads } from './FrostfallRoads';
import { frozenMile } from './FrozenMile';
import { Color } from 'three/webgpu';
import type { FrostWorks } from './FrostfallWorks';
import { MAT_METAL, MAT_WOOD } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import { Finish, finish, hangingLamp, snowBank, tarpaulin, winterElm, winterSpruce } from './FrostfallStreetArt';

const iron=0x455769, ink=0x203047, shadow=0x637991, steel=0x839bab;
const ice=0xbccfdf, snow=0xf2f7fc, cream=0xf4dfab, wood=0x975935, pine=0x623a2c;
const gold=0xffba38, rust=0xa44334, teal=0x27766d;
const lamp=new Color(2.84,1.35,.38),fire=new Color(3.48,.66,.19);
const signs=[-1,1];

function cable(a:GeoAcc,x:number,y:number,z:number,width:number,sag:number,lights=false){
  const h=(t:number)=>y-4*sag*t*(1-t);
  for(let i=0;i<12;i++){
    const u=x+width*(i/12-.5),top=h(i/12),dy=h((i+1)/12)-top;
    a.box(u+width/24,top+dy/2,z,Math.hypot(width/12,dy)+.015,.07,.07,ink,0,0,Math.atan2(dy,width/12));
    if(lights && i%2===1)hangingLamp(a,u,top,z,.5+.073*(i%3));
    else if(lights && i){
      a.box(u,top-.18,z,.046,.36,.046,ink);
      a.prim(UNIT.ico1,u,top-.48,z,.24,.36,.24,lamp);
      a.prim(UNIT.cyl6,u,top-.31,z,.21,.11,.21,pine);
    }
  }
}

/** The yard opens north, with sightlines from the entry to the courier
 * and both station ramps. The inhabitants are sheltering under old tram
 * roofs hung with quilts and strands of battery-powered lanterns. */
function lanternYard(city:FrostWorks){
  const {world,nav,acc}=city;
  const a=acc(0,114);
  for(const s of signs) {
    const x=s*13.5;
    const tint=s<0?rust:teal;
    // Shelters with open counters facing the yard and clear avenues on
    // both sides so the guards can take the short route to either gate.
    nav.blockRect(x,118,4.65,4.4,0);
    world.box(x+s*3.7,8,118,.42,4.73,9.22,0,pine,true,MAT_WOOD);
    world.box(x,8,122.6,7.83,4.73,.38,0,wood,true,MAT_WOOD);
    world.box(x,8,113.4,7.83,1.24,.38,0,wood,true,MAT_WOOD);
    world.box(x,12.65,118,9.7,.29,11.13,0,ink);
    a.box(x,13.06,118,9.72,.54,11.28,snow);
    for(const j of signs) {
      world.box(x-s*3.68,8,118+j*4.54,.4,4.68,.43,0,wood,true,MAT_WOOD);
      for(const t of [8.4,11.8])a.box(x-s*3.68,t,118+j*4.54,.54,.34,.54,iron);
      a.box(x+s*3.46,10.54,118+j*2.19,.12,1.95,3.12,lamp);
      a.box(x+s*3.35,10.54,118+j*2.19,.14,2.15,.15,pine);
    }
    const cloth=s<0?Finish.Wine:Finish.Teal;
    tarpaulin(city,s*10.65,118,12.76,10.6,-s*4.4,1.37,cloth);
    a.box(s*6.34,11.16,118,.13,.14,10.84,pine);
    for(const t of signs){
      const v=118+t*4.54;
      a.box(s*8.04,11.66,v,3.78,.13,.16,wood,0,0,s*.29);
      a.box(s*8.09,10.82,v,3.55,.09,.13,pine,0,0,-s*.21);
      hangingLamp(a,s*6.35,11.19,v,.72);
      snowBank(a,s*9.85,8.01,v,2.1,1.44,.36);
    }
    hangingLamp(a,s*6.35,11.19,118,.54);
    world.box(x-s*3.66,8,118,1.5,1.15,5.5,0,tint,true,MAT_WOOD);
    a.box(x-s*3.66,9.19,118,1.79,.15,5.83,cream);
    const face=s*9.06;
    finish(city,Finish.Oak,[face,9.13,115.25],[face,9.13,120.75],[face,8,120.75],[face,8,115.25]);
    for(let j=0;j<4;j++){
      const v=116+j*.95,u=8.93*s;
      finish(city,j===1?Finish.Canvas:cloth,[u,9.25,v],[u,9.25,v+.96],[u,8.27+j*.04,v+.96],[u,8.24+j*.04,v]);
    }
    finish(city,Finish.Wood,[s*9.8,12.59,122.39],[s*17.2,12.59,122.39],[s*17.2,8,122.39],[s*9.8,8,122.39]);
    for(let i=0;i<9;i++)a.box(s*(10.41+i*.77),11.16,122.28,.44,1.53+(i%4)*.33,.13,
      [ink,teal,wood,rust,cream][i%5],0,0,.05*Math.sin(i*6));
    for(let i=0;i<5;i++){
      const z=115.84+i*.75;
      a.box(x-s*3.86,9.43,z,.93,.36,.64,wood);
      for(const j of signs)a.prim(UNIT.ico,x-s*(3.86+j*.17),9.67,z,.36,.34,.34,s<0?rust:gold);
    }
    // A warm notice board just inside the gateway.
    world.box(s*6.72,8,105.56,.41,6.37,.47,0,wood,true,MAT_WOOD);
    a.box(s*6.72,12.68,105.56,2.02,.33,.68,pine);
    a.box(s*6.72,14.41,105.56,.81,.24,.8,snow);
    a.box(s*6.72,11,105.77,2.97,2.22,.23,tint);
    for(let i=-1;i<2;i++)a.box(s*6.72+i*.73,11.13+i*.14,105.93,.58,1.02,.06,cream,0,0,.12*i);
    // Braziers and coal smoke. Keep the centre lane free.
    world.cyl(s*4.86,8,108,.61,1.18,pine,true,MAT_METAL);
    nav.blockRect(s*4.86,108,.61,.61,0,false);
    for(const h of [8.2,8.94,9.16])a.prim(UNIT.cyl,s*4.86,h,108,1.29,.14,1.29,iron);
    for(let j=-1;j<=1;j++){
      a.prim(UNIT.ico,s*4.86+j*.27,9.38,108,.65,1.5-.64*Math.abs(j),.68,fire,0,0,.33*j);
      a.prim(UNIT.ico,s*4.86+j*.26,9.59,108.1,.42,1-.24*Math.abs(j),.57,lamp,0,0,-.15*j);
    }
    world.smokers.push({x:s*4.86,y:9.74,z:108,kind:'chimney'});
    world.pendants.push({x:s*4.86,y:9.34,z:108,fire:true});
    // Short protective breastworks taper toward the north road.
    for(let i=0;i<3;i++){
      const u=s*(10+i*3.18),z=106-i*.85;
      world.box(u,8,z,3.28,1.38,.86,s*.25,iron);
      nav.blockRect(u,z,1.64,.43,s*.25,false);
      a.box(u,9.44,z,3.33,.19,1.05,snow,0,s*.25);
      for(let j=-1;j<=1;j++)a.box(u+j*.92,8.91,z+.48-j*.23*s,.36,.62,.22,gold,0,s*.25,-.36*s);
    }
    // Old tram whistle towers beyond the rear wall.
    world.box(s*6.8,8,131,12,2,.82,0,pine);
    nav.blockRect(s*6.8,131,6,.41,0);
    a.box(s*6.8,10,131,12,.23,1.1,snow);
    world.cyl(s*11,8,131,.62,8,iron);
    a.prim(UNIT.cyl16,s*11,15.74,131,1.57,1.87,1.57,lamp);
    a.prim(UNIT.cone,s*11,17.28,131,2.39,1.52,2.39,teal);
  }
  cable(a,0,14.05,105.56,13.44,1.19,true);
  cable(a,0,12.51,121,19.49,1.27,true);
  cable(a,0,15.12,131,22,3.8,true);
  // Snow-dusted wooden boards connect the camps and the secure courier.
  for(let i=0;i<22;i++){
    const z=105+i*.69,w=2.635+(i%3)*.08;
    a.box(0,8.015,z,w*2,.05,.65,i%3?wood:0xb07c5c);
    const fy=(i%5)/6;
    finish(city,i%3?Finish.Wood:Finish.Oak,[-w,8.049,z-.322],[w,8.049,z-.322],[w,8.049,z+.322],[-w,8.049,z+.322],0,fy,1,fy+.165);
  }
  for(const s of signs)for(let i=0;i<8;i++){
    const t=Math.sin(i*2.19+s*4.9);
    snowBank(a,s*(2.9+t*.28),8.02,105.3+i*1.92,1.79+.61*t,2.67+.73*t,.22+.14*t,t*.31);
  }
  for(const s of signs){
    // Barrels and suitcases left in the last evacuation queues.
    snowBank(a,s*11,8.07,106,7.11,3.68,.87,s*.24);
    snowBank(a,s*6.78,8.03,105.56,3.49,3.17,.59);
    for(let i=0;i<3;i++){
      const u=s*(8.41+i*1.02);
      a.box(u,8.49,107,1,.96,.62,i%2?wood:teal);
      for(const j of signs)a.box(u+j*.28,8.49,107,.081,.99,.65,cream);
      a.box(u,8.99,107,.28,.12,.19,pine);
    }
    for(let i=0;i<8;i++)a.box(s*(3.5+i*.43),8.05,108.3+i*.29,.21,.026,.42,steel,0,.87+.16*(i%2));
    a.box(s*6.72,11.03,105.71,3.15,2.41,.13,pine);
    for(let i=0;i<10;i++)a.box(s*6.72+(i%3-1)*.7,10.3+i*.16,105.99,.4,.058,.019,i%3?rust:ink,0,0,.13);
  }
}

/** Long abandoned evacuation wagons and delivery vans. */
function vehicle(city:FrostWorks,x:number,z:number,yaw:number,type:'bus'|'medic'|'van'){
  const {world,nav,acc}=city;
  const a=acc(x,z),c=Math.cos(yaw),s=Math.sin(yaw);
  const bus=type==='bus',med=type==='medic',paint=bus?rust:med?cream:0x698175;
  const l=bus?10:6,w=bus?3.18:2.71,h=bus?3.41:2.63;
  const piece=(u:number,y:number,v:number,b:number,t:number,d:number,col:number)=>
    a.box(x+u*c+v*s,8+y,z-u*s+v*c,b,t,d,col,0,yaw);
  const p=(u:number,y:number,v:number):[number,number,number]=>[x+u*c+v*s,8+y,z-u*s+v*c];
  world.box(x,8.38,z,w,h-.38,l,yaw,paint,true,MAT_METAL);
  nav.blockRect(x,z,w/2,l/2,yaw);
  piece(0,h+.027,0,w+.11,.13,l+.06,snow);
  snowBank(a,x,8+h+.05,z,w+.16,l+.42,.41,yaw);
  piece(0,.71,0,w+.14,.27,l+.19,ink);
  for(const j of signs){
    piece(0,h-.94,j*l/2,w-.33,1.22,.13,ink);
    const front=j*(l/2+.081),U=j*(w/2+.073),L=l/2-.04;
    piece(0,h-.94,front,.082,1.26,.07,iron);
    const win=w*.5-.21;
    finish(city,Finish.Glass,p(-win,h-.36,front),p(-.05,h-.36,front),p(-.05,h-1.49,front),p(-win,h-1.49,front));
    for(let i=0;i<3;i++)piece(0,.97+i*.085,front,1.17,.034,.072,steel);
    piece(j*(w*.5+.23),h-.78,l*.5-.36,.51,.064,.09,ink);
    piece(j*(w*.5+.47),h-.67,l*.5-.36,.24,.39,.12,steel);
    piece(j*(w*.5+.47),h-.67,l*.5-.43,.19,.32,.04,ink);
    for(let i=0;i<3;i++){
      const lo=(i/1.5-1)*L,hi=lo+L/1.5;
      finish(city,bus?Finish.Brick:med?Finish.Sheet:Finish.Bus,p(U,1.21,lo),p(U,1.21,hi),p(U,.53,hi),p(U,.53,lo));
    }
    const center=bus?-.82:-1,width=bus?.66:1.21;
    finish(city,bus?Finish.Transit:med?Finish.Medic:Finish.Freight,
      p(U,h-.35,center+j*width),p(U,h-.35,center-j*width),p(U,1.52,center-j*width),p(U,1.52,center+j*width));
    const v=bus?j*2.37:1.87;
    finish(city,Finish.Glass,p(U,h-.45,v-.64),p(U,h-.45,v+.64),p(U,h-1.25,v+.64),p(U,h-1.25,v-.64));
    piece(j*w/2,1.37,0,.13,.27,l+.09,med?rust:gold);
    for(const side of signs){
      const u=j*(w/2-.06),v=side*(l/2-1.17);
      a.prim(UNIT.cyl,x+u*c+v*s,8.54,z-u*s+v*c,1.13,.49,1.13,ink,0,yaw,Math.PI/2);
      for(const [offset,r,col] of [[.28,.68,iron],[.32,.46,steel],[.37,.22,shadow]]){
        const [X,Y,Z]=p(u+j*offset,.54,v);
        a.prim(UNIT.cyl6,X,Y,Z,r,.1,r,col,0,yaw,Math.PI/2);
      }
      piece(j*w*.34,1.04,side*l/2,.34,.33,.14,side===1?cream:rust);
    }
    if(bus)for(let i=0;i<6;i++)piece(j*w/2,h-.95,i*1.58-3.97,.12,1.19,1.39,i%3?ink:iron);
    else piece(j*w/2,h-.76,1.87,.12,1.09,1.86,iron);
    if(med)for(const v of signs)piece(j*w/2,1.94,-1,.11,v===1?.32:1.11,v===1?1.11:.32,rust);
    const [X,Y,Z]=p(j*w*.44,.06,j*l*.38);
    snowBank(a,X,Y,Z,2.3,3.46,.6+.21*j,yaw);
  }
}

function checkpoint({world,acc,nav}:FrostWorks,x:number,z:number){
  const a=acc(x,z);
  for(const s of signs){
    const u=x+s*7;
    nav.blockRect(u,z,1.7,1.7,0);
    world.box(u,8,z,3.44,5.62,3.49,0,teal);
    a.box(u,12,z,3.62,1.83,3.64,ink);
    a.box(u,13.93,z,4.42,.77,4.42,snow);
    a.box(u,12,z+1.84,2.91,1.36,.08,lamp);
    for(const j of [-1,0,1])a.box(u+j*.91,12,z+1.93,.11,1.61,.12,iron);
    a.prim(UNIT.cyl,u,14.79,z,.31,1.18,.31,iron);
    a.prim(UNIT.cyl,u,15.37,z,.62,.59,.62,fire);
  }
  a.box(x,13.84,z,12.2,.77,1.14,iron);
  a.box(x,14.36,z,11.51,.28,1.21,snow);
  for(const s of signs)for(let k=0;k<5;k++)a.box(x+s*(.74+k),13.84,z+.65,.41,.63,.09,gold,0,0,s*.46);
}

function roads({world,col,nav,acc,random}:FrostWorks){
  const lanes=[-150,-100,-50,0,50,100,150];
  for(const x of lanes){
    if(x)for(let j=-14;j<=14;j++)acc(x,j*9).box(x,8.026,j*9,.16,.032,3.89,cream);
    for(const z of [-100,-50,0,50,100]){
      const a=acc(x,z);
      if(x!==0){
        for(let i=-3;i<=3;i++)a.box(x+i*1.1,8.029,z+7,.67,.037,2.68,i%3?cream:ice);
        for(const i of signs){
          a.box(x+12*i,8.013,z,.1,.05,7.88,gold);
          a.box(x+19*i,8.023,z,4.27,.04,.19,cream);
        }
      }
      if(x===0)continue;
      const dx=x+8,dz=z+8;
      col.addCyl(dx,dz,.18,8,15,MAT_METAL);
      a.prim(UNIT.cyl,dx,11.52,dz,.33,7.04,.33,iron);
      a.prim(UNIT.cyl,dx,8.41,dz,.71,.82,.71,ink);
      a.box(dx-1.21,14.91,dz,3.21,.27,.47,iron);
      a.box(dx-2.16,14.69,dz,1.33,.21,.36,random()<.47?lamp:steel);
      a.box(dx,12.1,dz,1.77,.89,.56,teal);
      a.box(dx-1.21,15.11,dz,3.27,.15,.49,snow);
      a.box(dx-.77,14.23,dz,2,.13,.16,ink,0,0,-.68);
      if((x/50+z/50)%3===0)hangingLamp(a,dx-2.72,14.84,dz,.67);
      for(const s of signs)a.box(dx,12.1,dz+s*.3,1.34,.1,.1,cream);
      if(x!==150 && x!==-50 && random()<.68)cable(a,dx+25,14.8,dz,50,2.2+random()*1.1);
      // Snow-covered dividers are grouped beside the road, below windows.
      if(random()<.57){
        world.box(x-7,8,z-8,6.4,1.17,.67,0,shadow);
        nav.blockRect(x-7,z-8,3.2,.34,0,false);
        a.box(x-7,9.19,z-8,6.54,.19,.81,snow);
        for(let j=-2;j<=2;j++)a.box(x-7+j,8.71,z-7.63,.42,.75,.14,gold,0,0,.42);
      }
    }
  }
  for(const x of [-157,-107,-57,-8,8,57,107,157])for(const z of [-80,-30,20,70]) {
    if(random()<.29)continue;
    const size=.52+.52*random();
    const bare=random()<.43,angle=random()*6;
    if(bare)winterElm(acc(x,z),x,z,size,angle);
    else winterSpruce(acc(x,z),x,z,size,angle);
    col.addCyl(x,z,.23*size,8,8+size*4,MAT_WOOD);
    snowBank(acc(x,z),x,8.08,z,3.78,3.56,.53);
  }
}

function perimeter(city:FrostWorks) {
  const {world,acc,nav,random,plant}=city;
  for(const s of signs)for(const horizontal of [false,true]){
    const yaw=horizontal?0:Math.PI/2;
    for(let i=horizontal?-8:-14;i<=8;i++){
      const x=horizontal?22*i:184*s,z=horizontal?(s===1?172:-280):20*i;
      const a=acc(x,z);
      const arcade=!horizontal&&s<0&&Math.abs(z)<=100;
      if(!arcade){
        world.box(x,8,z,horizontal?22:20,6,4,yaw,iron);
        nav.blockRect(x,z,horizontal?11:10,2,yaw,false);
        a.box(x,14.12,z,horizontal?22:20,.31,4.5,snow,0,yaw);
        a.box(x,11.36,z,2.1,7.13,5.4,shadow,0,yaw);
        a.box(x,14.13,z,.97,.67,5.62,rust,0,yaw);
      }
      // Rail viaduct along the cordon. Piers rise behind the snow banks.
      const width=horizontal?22:20;
      a.box(x,14.62,z,width,.47,4.8,ink,0,yaw);
      a.box(x,15.08,z,width,.55,3.71,steel,0,yaw);
      a.box(x,16.31,z,width,.17,2.26,iron,0,yaw);
      for(let j=-3;j<=3;j++)a.box(x+(horizontal?j*2.75:0),15.88,z+(!horizontal?j*2.5:0),.13,.97,2.2,iron,0,yaw);
      const treeX=horizontal?x+5:x-s*7,treeZ=horizontal?z-s*7:z+5;
      if(i%3!==0)plant('snowpine',treeX,7.85,arcade?z+9:treeZ,.85+random(),1,random()*6,.9,.98,1);
    }
  }
  frostSkyline(city);
}

export function buildFrostfallStreets(city:FrostWorks){
  roads(city);
  winterRoads(city);
  lanternYard(city);
  perimeter(city);
  frozenMile(city);
  checkpoint(city,-100,107);
  checkpoint(city,100,109);
  vehicle(city,-91,94,.33,'medic');
  vehicle(city,-40,92,-1.31,'bus');
  vehicle(city,43,92,1.46,'van');
  vehicle(city,-9,98,.94,'medic');
  vehicle(city,58,30,.32,'bus');
  vehicle(city,-92,-22,.18,'van');
  vehicle(city,-35,-57,1.3,'medic');
  vehicle(city,113,6,1.05,'bus');
  vehicle(city,10,-95,.95,'van');
  vehicle(city,-83,-94,1.45,'bus');
  // Salvage dragged into a beacon ring at the edge of the north road.
  const a=city.acc(-100,-100);
  for(let i=0;i<24;i++){
    const t=i*Math.PI/12;
    a.box(-100+6*Math.sin(t),8.043,-100+6*Math.cos(t),1.23,.047,.38,i%3?cream:gold,0,t);
  }
  for(const j of signs)a.box(-100+j*1.49,8.043,-100,.54,.047,5,cream);
  a.box(-100,8.043,-100,2.49,.047,.54,cream);
}
