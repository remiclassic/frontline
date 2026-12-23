import { Color, Mesh, TorusGeometry, type Group } from 'three/webgpu';
import { worldMat } from '../../render/Look';
import { smoothstep } from '../../core/math';
import { encodeSculpt, SCULPT_N } from '../Layout';
import type { MapDef } from '../MapDef';
import type { buildSunspire } from '../Sunspire';
import { MAT_WOOD, type ColliderWorld, type Collider } from '../Colliders';
import { UNIT, GeoAcc } from '../Geo';

export function understep(base:MapDef):MapDef {
  // Match the surface HQs at the edges. The actual height field drops forty
  // metres through both portals, so footsteps, driving and AI see the descent.
  const grade=new Float32Array(SCULPT_N*SCULPT_N);
  for(let j=0;j<SCULPT_N;j++)for(let i=0;i<SCULPT_N;i++){
    const x=700*(i/(SCULPT_N-1)-.5),z=700*(j/(SCULPT_N-1)-.5);
    grade[j*SCULPT_N+i]=-40*(1-smoothstep(115,250,Math.abs(x)))*(1-smoothstep(135,253,Math.abs(z)));
    const shelf=(smoothstep(121,136,-z)*13+smoothstep(153,168,-z)*12)
      *(1-smoothstep(181,240,-z))*(1-smoothstep(91,151,Math.abs(x)));
    grade[j*SCULPT_N+i]+=shelf*smoothstep(4,16,Math.abs(x));
  }
  return {...base,id:'understep',name:'Understep',size:700,biome:'Great Tundra',
    description:'Descend from the snow line past the freight shaft. Carry the market, cross the hot springs and follow the rail viaduct to the lake.',
    modes:['conquest','koth','tdm','sandbox'],vehicles:['rover','medic','truck'],
    terrain:{seed:7571,base:44,amp:0,detail:0,freq:.01,border:97,siteMin:44,siteMax:44,
      sculpt:encodeSculpt(grade),peakLine:29,ponds:[{x:0,z:-45,r:33,depth:3},
        {x:58,z:-54,r:13,depth:.48},{x:93,z:-65,r:12,depth:.51}]},
    hq:[{x:-302,z:0},{x:302,z:0}],
    objectives:[{id:'A',name:'Surface Station',x:-225,z:0,site:'outpost',r:18},
      {id:'B',name:'Freight Shaft',x:-90,z:0,site:'compound',r:20,raise:-40},
      {id:'C',name:'Winter Market',x:0,z:21,site:'court',r:23,raise:-40},
      {id:'D',name:'Thermal Gardens',x:85,z:-22,site:'compound',r:20,raise:-40},
      {id:'E',name:'Lower City',x:0,z:-115,site:'village',r:21,raise:-40}],koth:2,
    roads:[[[-302,0],[-225,0],[-90,0],[-49,0],[0,21],[54,0],[85,-22],[137,0],[302,0]],
      [[-90,0],[-61,-22],[-61,-91],[0,-115],[54,-104],[85,-22]],
      [[-111,0],[-85,65],[0,73],[81,64],[133,0]],[[0,21],[0,73]]],
    fields:[],trenches:[],groves:[{x:0,z:0,r:284,clear:true}],
    props:[{k:'crates',x:-84,z:10,s:4},{k:'depotcrate',x:-80,z:-11},{k:'aidpost',x:71,z:-17},
      {k:'crates',x:12,z:-119,s:3},{k:'barrels',x:14,z:29,s:4}],
    palette:{...base.palette,grassA:0x6d6560,grassB:0x81756e,dirt:0x9d8465,rock:0x484358,
      dry:0x867461,village:0x968878,depot:0x817465,wet:0x3b595d,peak:0xe9f2ff},
    water:{color:0x198895,opacity:.89},
    lighting:{sun:0xffdaaa,sky:0xb4cbf2,fog:.92,exposure:1.07,snow:0},
    weather:{allowed:['clear','fog','overcast'],default:'clear',time:'afternoon',precip:'rain'},
    vegetation:{...base.vegetation,lone:.002,forest:.9,bushes:0,rocks:0,grass:0}};
}

const stone=0x655e63, trim=0xa99a84, iron=0x353e4e, cedar=0x753e25, brass=0xd99140;
const glass=new Color(1.94,1.02,.28),light=new Color(1.77,1.87,.71),sides=[-1,1];

const lifts=new WeakMap<ColliderWorld,Collider>();
const railLifts=new WeakMap<ColliderWorld,Collider[]>();
export function railwayLevel(time:number){
  const t=time%42;
  return 4.08+22.92*smoothstep(4,17,Math.min(t,42-t));
}
export function freightLevel(time:number){
  const t=time%30;
  return 4.12+11.88*smoothstep(3,12,Math.min(t,30-t));
}
export function stepUnderstep(col:ColliderWorld,time:number){
  const c=lifts.get(col);
  if(c){c.y1=freightLevel(time);c.y0=c.y1-.44;}
  for(const lift of railLifts.get(col)??[]){
    lift.y1=railwayLevel(time);lift.y0=lift.y1-.44;
  }
}

export function buildUnderstep(...[{acc,h,smoke},col,nav,_dyn,group]:[...Parameters<typeof buildSunspire>,Group]){
  function solid(x:number,z:number,w:number,d:number,top:number,paint:number,bottom=h(x,z)-1){
    acc(x,z).box(x,(bottom+top)*.5,z,w,top-bottom,d,paint);
    col.addBox(x,z,w/2,d/2,0,bottom,top,paint===cedar?MAT_WOOD:undefined);
    if(bottom<=h(x,z)+.35)nav.blockRect(x,z,w/2,d/2,0);
  }
  // Partition the ceiling by the same local batches as the streets below.
  // Narrow shafts let the sky reach the lake and the glasshouses.
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const x=i*40,z=j*40;
    if((i===0&&j===-1)||(i===2&&j===-2))continue;
    const a=acc(x,z),bottom=58+6*Math.sin(i*5+j*2);
    solid(x,z,40,40,70,stone,bottom);
    a.box(x,70.6,z,40,1.3,40,0xe2ebfa);
    for(let k=0;k<6;k++){
      const u=x+13*Math.sin(k*5+i),v=z+14*Math.cos(k*4+j);
      a.prim(UNIT.ico,u,bottom,v,27,13+7*Math.cos(k+j),28,k%2?0x524e59:stone);
      a.prim(UNIT.cone4,u,bottom-5,v,8,17+6*Math.sin(k+i),9,0x524e59,Math.PI,k);
    }
  }
  for(const s of sides){
    for(let j=-4;j<=4;j++){
      const x=180*s,z=j*40;
      if(j!==0){
        const a=acc(x,z);
        solid(x,z,14,39,62,stone,h(x,z)-13);
        a.prim(UNIT.ico,x,39,z,29,56,58,0x53515b);
      }
      if(Math.abs(j)<4){
        solid(j*40,s*179,40,13,61,stone,1);
        acc(j*40,s*179).prim(UNIT.ico,j*40,28,s*179,62,63,32,0x53515b);
      }
    }
    for(const x of [-124,-42,43,125])for(const z of [s*32,s*111]){
      const a=acc(x,z);
      solid(x,z,6,6,61,stone);
      a.prim(UNIT.cyl,x,31,z,9,58,9,0x82746b);
      for(const y of [9,12,39,43,46])a.prim(UNIT.cyl,x,y,z,10,1,10,trim);
      a.prim(UNIT.cone,x,51,z,32,24,32,stone,Math.PI);
      a.box(x,30,z+4.4,3.5,12,.18,0x9f2927);
      for(const t of sides)a.box(x+t*.8,30,z+4.55,.25,4,.2,brass,0,0,t*.45);
    }
  }
  function house(x:number,z:number,floors:number,index:number){
    const a=acc(x,z),y=h(x,z),top=y+floors*4.1;
    solid(x,z,12,10,top,index%2?cedar:0x945732,y-3);
    a.prim(UNIT.prism,x,top+2.7,z,14.3,5.5,12,iron);
    for(const s of sides){
      a.box(x,top+1.67,z+s*6,1.84,2.36,.22,glass);
      a.box(x,top+1.67,z+s*6.14,.16,2.42,.16,cedar);
      for(const t of sides)a.box(x+t*3.48,top+2.79,z+s*6.22,9.19,.47,.47,brass,0,0,-t*.66);
      a.box(x,y+1.67,z+s*5.31,2.08,3.3,.52,0x443135);
      for(const t of sides)a.box(x+t*.91,y+1.64,z+s*5.57,.17,3.29,.2,brass);
      a.box(x+s*3.5,top+2.8,z,9,.44,12.6,0x48302a,0,0,-s*.66);
      a.box(x+s*4.4,top+3.2,z+1,1.3,6,1.3,stone);
      for(let j=0;j<floors;j++){
        const v=y+j*4.1;
        a.box(x,v+.14,z,13,.43,12,0x412828);
        for(const t of sides){
          a.box(x+s*6.11,v+2.45,z+t*2.22,.33,1.84,2.59,glass);
          a.box(x+s*6.33,v+2.45,z+t*2.22,.16,1.9,.14,cedar);
          a.box(x+s*6.33,v+2.45,z+t*2.22,.16,.16,2.77,cedar);
          a.box(x+s*6.22,v+3.6,z+t*2.22,.97,.17,3.9,iron);
        }
        for(let k=-2;k<=2;k++){
          a.box(x+k*2.3,v+2.32,z+s*5,1.44,1.62,.13,(j+k+index)%4?glass:0x553937);
          a.box(x+k*2.3,v+2.32,z+s*5,.12,1.7,.23,cedar);
          a.box(x+k*2.3,v+2.32,z+s*5,1.52,.12,.23,cedar);
        }
        a.box(x,v+1.12,z+s*5.79,12,.14,.14,brass);
        for(let k=-4;k<=4;k++)a.box(x+k*1.44,v+.68,z+s*5.79,.13,.94,.13,cedar);
        for(const t of sides)a.box(x+t*5.8,v+2,z+s*5,.56,4.2,.56,0x462926);
      }
    }
    if(index%4===0)smoke(x+4.4,top+6.4,z+1,'chimney');
  }
  for(const s of sides){
    for(let j=0;j<6;j++){
      house(s*(55+j*14),-76,2+j%4,j);
      house(s*(22+j*14),48,2+(j*3)%5,j+1);
      house(s*(11+j*14),-142,4+j%4,j+2);
    }
    for(let j=0;j<3;j++)house(s*76,12+j*11.5,2+j,j);
    for(let j=0;j<4;j++)house(s*(21+j*13),-114-j,2+(j%3),j);
    for(let j=0;j<3;j++)house(s*(24+j*12),-151,5+j,j+5);
    for(let j=0;j<2;j++)house(s*(40+j*13),s<0?13:-16,2+j,j);
    for(let j=0;j<3;j++)house(s*(22+j*12),-75,2+j,j+1);
    for(let j=0;j<4;j++){
      const x=s*(25+j*11),z=-65,y=h(x,z),a=acc(x,z);
      for(let k=0;k<14;k++){
        const u=x+Math.cos(k)*6,v=z+Math.sin(k)*4,g=h(u,v);
        a.prim(UNIT.ico,u,g-.45,v,3.73,3.42,3.86,stone,0,k);
      }
      a.prim(UNIT.cyl,x,y+1.47,z,.43,4.31,.43,cedar);
      a.box(x,y+3.51,z,.71,.99,.71,glass);
      a.prim(UNIT.cone4,x,y+4.15,z,1.36,.72,1.36,iron);
    }
  }
  // Railway across the lake. The four central piers straddle the deep pool.
  for(const s of sides){
    for(let j=0;j<14;j++){
      const x=s*(17+5*j),p=acc(x,-137);
      const v=h(x,-137);
      p.prim(UNIT.ico1,x,v-8,-135,7,15.8,6.7,j%2?stone:0x695356,.09,j);
      p.prim(UNIT.ico1,x,v-1,-135,7.4,2.26,5.2,0x5e7542,.17,j);
      for(let k=0;k<4;k++)p.prim(UNIT.ico1,x+k-2,v+.63,-135+.57*Math.sin(k+j),2.61,2.33,2.3,k%2?0xc27328:0xe6ac4e);
      if(j%4===1){
        p.prim(UNIT.cyl6,x,v+1,-135,.5,6,.5,cedar);
        p.prim(UNIT.ico1,x,v+4,-135,4.33,5.11,4,0xb67536);
      }
    }
  }
  for(let i=-5;i<=5;i++){
    const x=i*20,z=-89,a=acc(x,z);
    if(i===0){
      for(const side of sides)solid(side*5,z,2,6,26,stone);
      solid(x,z,10,6,26,stone,18);
    }else solid(x,z,3,6,26,stone);
    a.box(x,23,z,4.5,1,7,trim);
    a.box(x,20,z+3.15,2.75,7.4,.15,0x8f3037);
    for(const t of sides){
      a.box(x+t*.43,20,z+3.32,.16,2.92,.18,brass,0,0,t*.4);
      a.box(x+t*1.29,20,z+3.31,.1,7.4,.13,brass);
    }
    if(i===5)continue;
    solid(x+10,z,20,7,27,trim,25);
    for(let j=0;j<11;j++){
      const t=(j+.5)*Math.PI/11;
      a.box(x+10+9*Math.cos(t),16+9*Math.sin(t),z,3.5,2.74,6,stone,0,0,t);
    }
    for(const s of sides){
      a.box(x+10,27.28,z+s*1.1,20,.4,.28,iron);
      const gap=s<0&&Math.abs(x+10)===90;
      if(!gap)a.box(x+10,28.36,z+s*3.25,20,.17,.22,brass);
      else for(const t of sides)a.box(x+10+t*7.5,28.36,z+s*3.25,5,.17,.22,brass);
      for(let k=0;k<10;k++)if(!gap||Math.abs(k-5)>2)a.box(x+k*2,27.68,z+s*3.25,.18,1.41,.18,iron);
    }
    if(i>=-3&&i<1){
      col.addBox(x+10,z,9,2,0,27,31.8,MAT_WOOD);
      a.box(x+10,29.4,z,18,4,4,0x873729).box(x+10,31.6,z,19,.51,4.5,iron);
      for(let j=0;j<8;j++)a.box(x+3+j*2,30,z+2,1.48,1.48,.22,glass);
      for(const j of [3,5,15,17])a.prim(UNIT.cyl,x+j,27.67,z+1.82,1.51,.44,1.51,iron,Math.PI/2);
      if(i===0){
        a.prim(UNIT.cyl,x+16,32.33,z,1.26,2.91,1.26,iron);
        smoke(x+16,34,z,'chimney');
      }
    }
  }
  // City market stalls. Leave a broad avenue between the awnings.
  for(const s of sides)for(let j=-3;j<=3;j++){
    if(!j)continue;
    const x=j*8,z=21+s*8,y=h(x,z),a=acc(x,z);
    solid(x,z,6,2,y+1,cedar);
    for(const t of sides)a.box(x+t*2.8,y+1.9,z,.23,4,.23,cedar);
    for(let k=-3;k<=3;k++){
      a.box(x+k*.95,y+3.68,z,.95,.21,4,k%2?0xb84429:0xf4b856,s*.19);
      for(let p=-1;p<=1;p++)a.prim(UNIT.ico,x+k*.75,y+1.26,z+p*.46,.65,.64,.59,
        [0xd84927,0xa4ae28,0xee9226][Math.abs(k+j)%3]);
    }
    a.box(x,y+2.84,z,.56,.78,.56,glass);
    for(const t of sides){
      a.box(x,y+1.43,z+t*.89,6,.14,.16,brass);
      for(let j=-2;j<=2;j++)a.box(x+j*1.32,y+.7,z+1.03*t,.17,1.47,.12,0x4b2b23);
      a.box(x+t*2.44,y+2.53,z,.21,.2,2.16,cedar,s*.65);
    }
  }
  for(const s of sides){
    // Two-tier glasshouses overlook the steaming pools.
    const x=83+s*14,z=-39,a=acc(x,z);
    solid(x,z,20,7,12,0x556f40,2);
    for(let i=-4;i<=4;i++){
      a.box(x+i*2.14,9,z,1.94,4.45,7.24,light);
      a.prim(UNIT.ico,x+i*2.14,7,z+3.74,2.66,3,1.23,0x769336);
    }
    a.prim(UNIT.prism,x,14,z,9,4.2,21,0xb9ddd3,0,Math.PI/2);
    for(let j=-4;j<=4;j++)a.box(x+j*2.25,10,z,.24,5,7.7,iron);
    smoke(s<0?58:93,.4,s<0?-54:-65,'steam');
    const u=-90+s*6;
    solid(u,-15,2,2,53,iron);
    acc(u,-15).prim(UNIT.cyl16,u,49,-15,7,1.2,7,brass,Math.PI/2);
    for(let j=0;j<9;j++)acc(u,-15).box(u,8+j*5,-14.1,1.3,.27,1.3,trim);
    const px=-225,pz=s*11,v=h(px,pz);
    solid(px,pz,23,5,v+.25,trim);
    solid(px,pz,25,7,v+5,iron,v+4.6);
    for(let j=-2;j<=2;j++)solid(px+j*5,pz,.54,.54,v+4.6,iron);
  }
  // A public terrace runs between the two winter gardens, with a stair on
  // each end. The lower route remains open between the stone arcades.
  solid(83,-32,52,6,10,trim,9.4);
  for(let j=0;j<7;j++){
    const x=59+j*8,p=acc(x,-32);
    solid(x,-32,1.55,5.5,9.4,stone);
    for(const v of [4.44,6.7,9.19])p.box(x,v,-32,1.93,.41,5.83,trim);
    if(j<6){
      for(let k=0;k<12;k++){
        const t=Math.PI*(k+.5)/12;
        p.box(x+4+3.6*Math.cos(t),6.45+2.95*Math.sin(t),-32,.87,1.01,5.6,k%2?trim:stone,0,0,t);
      }
      p.box(x+4,11.26,-29.2,8,.17,.2,brass);
      for(let k=0;k<8;k++)p.box(x+k,10.61,-29.2,.15,1.28,.2,cedar);
    }
    p.box(x,11.11,-29.2,.34,2.2,.34,iron);
    p.prim(UNIT.cyl,x,12.39,-29.2,.67,.98,.67,glass);
    p.prim(UNIT.cone4,x,13.07,-29.2,1.27,.52,1.27,iron);
  }
  for(const s of sides){
    const x=83+14*s,p=acc(x,-39);
    for(let i=0;i<24;i++){
      const v=10-i*.25,z=-28.75+.5*i,u=83+s*21;
      solid(u,z,3.7,.5,v,i%3?cedar:trim,v-.39);
      for(const t of sides){
        p.box(u+t*1.74,v-.43,z,.32,.44,.68,iron,.464);
        if(i%8===0)solid(u+t*1.74,z,.41,.41,v-.22,cedar,3.8);
        p.box(u+t*1.82,v+1.04,z,.14,.17,.6,brass,.464);
        if(i%3===0)p.box(u+t*1.82,v+.5,z,.2,1.27,.22,iron);
      }
    }
    for(let j=0;j<10;j++){
      const u=x-9+j*2;
      p.box(u,11.52,-35.28,1.72,1.41,.16,glass);
      p.box(u,11.52,-35.14,1.77,.11,.12,cedar);
      p.box(u,11.52,-35.14,.11,1.43,.12,cedar);
      for(const t of sides){
        p.box(u,14.2,-39+2.23*t,1.73,.08,5.86,j%3?0x95bfbe:0xc9dada,t*.761);
        for(let k=1;k<4;k++)p.box(u,16.32-k*1.06,-39+t*k*1.11,2.04,.12,.12,iron);
      }
      p.box(u,10.8,-35.14,.2,3.12,.19,iron);
      for(const t of sides){
        p.box(u,14,-39+2.23*t,.21,.26,6.31,iron,t*.761);
        p.box(u,11.8,-39+t*3.93,2.11,.25,.32,brass);
      }
      p.prim(UNIT.ico1,u,10.22,-34.46,2.07,.92,1.14,0x46652c);
      for(let k=0;k<5;k++){
        const v=10.58+.28*Math.sin((k+1)*(j+3)),w=-34.45+.21*Math.sin(17*k+j);
        p.prim(UNIT.ico,u-.87+k*.41,v,w,.62,.92,.83,k%2?0x82b94c:0x649838,0,j*.73,k*.73);
        p.prim(UNIT.ico,u-.87+k*.41,v+.41,w+.14,.39,.41,.43,k%2?0xe55523:0xf5ad25);
      }
    }
    p.box(x,16,-39,21,.34,.4,iron);
    p.box(x,10.2,-34.5,20,.66,1.16,cedar);
    col.addBox(x,-34.5,10,.58,0,10,10.53,MAT_WOOD);
  }
  solid(-90,-15,14,2,47,iron,45);
  const cage=new GeoAcc();
  cage.box(0,-.22,0,10,.44,8,cedar);
  for(const s of sides){
    cage.box(s*4.82,1.18,0,.19,.23,8,brass);
    for(let j=-3;j<=3;j++)cage.box(s*4.82,.6,j,.13,1.22,.13,iron);
  }
  const deck=new Mesh(cage.build(),worldMat);
  // Twin winding houses carry passengers from Lower City to the viaduct.
  // Both cages stop level with the platform, including its widened rail gap.
  const trainDecks:Mesh[]=[],wheels:Mesh[]=[],railFloors:Collider[]=[];
  const windingLines:Mesh[]=[];
  const rim=new TorusGeometry(2.68,.24,8,36).toNonIndexed();
  for(const side of sides){
    const x=side*90,z=-96.5,p=acc(x,z);
    const cabin=new Mesh(cage.build(),worldMat);
    cabin.position.set(x,railwayLevel(0),z);
    trainDecks.push(cabin);group.add(cabin);
    railFloors.push(col.addBox(x,z,5,4,0,3.64,4.08,MAT_WOOD));
    solid(x,z,13,.87,35,iron,34.1);
    for(const t of sides){
      const u=x+5.65*t;
      const line=new GeoAcc();
      for(const dz of [-.12,.12])line.prim(UNIT.cyl6,0,.5,dz,.14,1,.14,brass);
      const strand=new Mesh(line.build(),worldMat);
      strand.position.set(x+4.78*t,4.08,z+.74);
      windingLines.push(strand);group.add(strand);
      solid(u,z,1.16,1.69,35,iron);
      p.prim(UNIT.cyl,u,18,z+1,.31,34,.31,brass);
      for(let i=0;i<8;i++){
        p.prim(UNIT.cyl,u,4.58+i*4,z,2.51,.61,2.51,trim);
        p.prim(UNIT.cyl6,u,5.21+i*4,z+1.06,.65,1.34,.65,glass);
      }
      const winch=new GeoAcc();
      winch.prim(rim,0,0,0,1,1,1,brass);
      winch.prim(UNIT.cyl16,0,0,0,1.1,1.4,1.1,iron,Math.PI/2);
      for(let k=0;k<12;k++){
        const theta=k*Math.PI/6;
        winch.box(Math.cos(theta)*1.45,Math.sin(theta)*1.45,0,2.6,.17,.42,cedar,0,0,theta);
        winch.prim(UNIT.ico,Math.cos(theta)*2.58,Math.sin(theta)*2.58,.22,.28,.28,.25,trim);
      }
      const m=new Mesh(winch.build(),worldMat);
      m.position.set(x+t*3,34.5,z+.75);
      wheels.push(m);group.add(m);
    }
  }
  railLifts.set(col,railFloors);
  deck.position.set(-90,freightLevel(0),-15);
  group.add(deck);
  const cable=new GeoAcc();
  for(const s of sides)cable.box(s*4.8,.5,0,.17,1,.17,brass);
  const ropes=new Mesh(cable.build(),worldMat);
  ropes.position.set(-90,deck.position.y,-15);
  group.add(ropes);
  lifts.set(col,col.addBox(-90,-15,5,4,0,3.68,4.12,MAT_WOOD));
  for(const s of sides){
    const p=acc(-90,-15);
    for(let j=0;j<9;j++){
      p.box(-90+s*6,6.5+j*4.4,-15,2.73,.46,3.1,brass);
      p.box(-90+s*6,7+j*4.4,-13.79,1.61,.67,.37,glass);
      for(const t of sides)p.box(-90+s*6,8.7+j*4.4,-15,.24,5.35,.25,brass,t*.63);
    }
    for(let k=0;k<=4;k++)p.box(-90+s*5.19,10,-19+k*2,.29,13,.31,iron);
    for(let k=0;k<4;k++)p.box(-90+s*5.19,4.8+k*3.7,-15,.36,.31,8,brass);
    col.addBox(-90+s*5.19,-15,.15,4,0,4,16.5,MAT_WOOD);
  }
  // Upper gallery returns to the market by the long timber stair.
  solid(-70,-22,50,6,16,cedar,15.52);
  for(let j=0;j<10;j++){
    const x=-92.5+j*5,p=acc(x,-22);
    p.box(x,17.23,-24.8,5,.15,.21,brass);
    p.box(x,16.68,-24.8,.27,1.38,.27,cedar);
    p.box(x,17.65,-24.8,.55,.74,.55,glass);
    if(j%3===0)solid(x,-24.8,.62,.62,16,cedar);
  }
  for(let j=0;j<48;j++){
    const z=-18.75+j*.5,top=16-j*.25;
    solid(-49,z,5,.5,top,j%2?cedar:0x9b5b33,top-.39);
    for(const s of sides){
      const p=acc(-49,z);
      if(j%4===0)p.box(-49+s*2.44,top+.55,z,.2,1.53,.2,iron);
      p.box(-49+s*2.44,top+1.15,z,.21,.18,.59,brass,.464);
    }
  }
  // The two winding halls above the lake support a ribbed copper vault.
  // A chain of lit rosettes runs from garden to garden below its crown.
  for(const z of [-24,-49,-73]){
    const a=acc(0,z);
    for(let k=0;k<48;k++){
      const t=(k+.5)*Math.PI/48;
      for(const [r,c] of [[41,brass],[42,iron],[43,cedar]]){
        const x=r*Math.cos(t),y=10+r*.8*Math.sin(t);
        a.box(x,y,z,1.39,r*.069,1.8,c,0,0,Math.atan2(Math.sin(t),.8*Math.cos(t)));
      }
      if(k%3===1){
        const x=40*Math.cos(t),y=10+31*Math.sin(t);
        a.prim(UNIT.cyl16,x,y,z,2.21,2.11,2.21,brass,Math.PI/2);
        a.prim(UNIT.cyl16,x,y,z+1.09,1.68,.18,1.68,glass,Math.PI/2);
        a.box(x,y-2,z,.11,4,.11,iron);
        a.prim(UNIT.ico1,x,y-4,z,1,1.76,1,glass);
      }
    }
  }
  // Tiered waterfront homes look over the dark water from the eastern bank.
  for(let j=0;j<4;j++){
    const z=-19-j*14;
    if(j>0)house(39,z,4+j%3,j+4);
    for(let i=0;i<8;i++){
      const x=31+Math.cos(i)*1.37,w=z+i*1.7,v=acc(x,w),b=h(x,w);
      v.prim(UNIT.ico1,x,b-.6,w,4,4.5,5,stone,0,i);
      v.prim(UNIT.ico1,x,b+1.26,w,3.65,1.2,4.24,0x48613b);
      v.prim(UNIT.cone,x,b+3,w,2.74,4.6,2.74,0x1d573e);
    }
  }
  // Timber quay with scalloped dark rock edges, cargo and hanging lamps.
  for(const s of sides){
    const p=acc(s*19,1);
    for(let i=0;i<8;i++){
      const x=s*(6+i*3.4);
      p.box(x,6.25,-1,.24,4.55,.24,cedar);
      p.box(x,7.21,-1,.3,.16,1.07,brass);
      p.box(x,8.32,-1,.87,.16,.86,iron);
      p.prim(UNIT.cyl6,x,8.85,-1,.67,1.04,.67,glass);
      p.prim(UNIT.cone4,x,9.57,-1,1.3,.51,1.3,iron,0,Math.PI/4);
      for(const t of sides){
        p.box(x+.34*t,8.85,-1,.08,1.04,.09,iron);
        p.box(x,6.46,-1+t*.41,.34,2.37,.09,0x9a3037);
        p.box(x,6.43,-1+t*.49,.12,1.04,.09,brass);
      }
      p.box(x,4.51,-.4,2.18,.88,.89,cedar);
      for(let j=0;j<7;j++){
        const u=x-.92+j*.31,v=5+.19*Math.cos(i*j);
        p.prim(UNIT.ico,u,v,-.36,.75,.74,.86,j%2?0x74934d:0x486a29);
        p.prim(UNIT.ico,u,v+.34,-.3,.43,.34,.42,j%2?0xdb4927:0xd89438);
      }
      col.addBox(x,-.41,1.09,.47,0,4,4.95,MAT_WOOD);
    }
  }
  for(const s of sides){
    for(let j=0;j<7;j++){
      const u=s*(5+j*4),p=acc(u,0);
      for(let k=-2;k<=2;k++)p.box(u+k*.8,3.94,1,.77,.23,5,j%2?cedar:0x75412b);
      p.box(u,4.3,-1,.22,1.97,.27,iron);
      for(const v of [4.54,5.18])p.box(u+s*2,v,-1,4,.16,.16,cedar);
      if(j%2===1){
        p.box(u,5.66,-1,.48,.84,.48,glass);
        p.prim(UNIT.cone4,u,6.3,-1,1.23,.51,1.23,iron,0,.78);
      }
      const z=-4-Math.abs(u*.19);
      p.prim(UNIT.ico,u,h(u,z)-.43,z,4.9,2.46,3.7,stone,0,u);
      p.prim(UNIT.ico,u,h(u,z)+.45,z,3.43,.91,2.1,0x537136);
    }
    col.addBox(17*s,-1,14,.14,0,3.8,5.23,MAT_WOOD);
    nav.blockRect(17*s,-1,14,.14,0);
    for(const z of [3,8,14]){
      const u=s*32,p=acc(u,z);
      solid(u,z,1.94,1.88,5.32,cedar);
      for(const k of sides)p.box(u+k*.73,4.68,z,.12,1.44,2.03,brass);
      p.box(u,5.49,z,2.11,.37,2.07,0x432923);
      for(let j=0;j<8;j++){
        p.prim(UNIT.ico,u+.88*Math.sin(j),5.91,z+.78*Math.cos(j),.74,.96,.77,j%3?0x708929:0xd6bb4f);
      }
    }
  }
  // Suspended footbridge on the public route between the market and Lower
  // City. Both ends terminate on dry ground, with openings at the piers.
  for(let j=0;j<50;j++){
    const z=4-j*2,a=acc(0,z);
    a.box(0,3.87,z,5.6,.33,1.98,cedar);
    for(const s of sides){
      a.box(s*2.71,5,z,.16,.16,2.04,brass);
      a.box(s*2.71,4.5,z,.17,1.21,.17,cedar);
      if(j%5===0)a.box(s*2.71,8,z,.36,8.6,.36,iron);
      if(j%5===0){
        a.box(s*2.71,12.58,z,.74,.81,.74,glass);
        a.prim(UNIT.cone4,s*2.71,13.19,z,1.37,.49,1.37,iron);
        a.box(s*2.71,9.47,z,.27,3.47,1.45,0x9f2927);
      }
      const t=(j-25)/25,v=6.4+5*t*t;
      a.box(s*2.71,v,z,.21,.19,2.13,iron,.2*t);
      a.box(s*2.71,(v+5)/2,z,.12,v-5,.12,iron);
    }
  }
  col.addBox(0,-45,2.8,50,0,3.7,4.04,MAT_WOOD);
  for(const s of sides)col.addBox(s*2.71,-45,.1,50,0,4,5.08,MAT_WOOD);
  return (time:number)=>{
    for(const mesh of trainDecks)mesh.position.y=railwayLevel(time);
    for(const line of windingLines){
      line.position.y=railwayLevel(time);
      line.scale.y=36.45-line.position.y;
    }
    wheels.forEach((w,i)=>w.rotation.z=railwayLevel(time)*(i%2?1:-1)/2.68);
    deck.position.y=freightLevel(time);
    ropes.position.y=deck.position.y;
    ropes.scale.y=45-deck.position.y;
  };
}
