import { Color, Mesh, type Group } from 'three/webgpu';
import { worldMat } from '../../render/Look';
import { hash2 } from '../../core/math';
import { limb } from '../Botany';
import { MAT_METAL, type Collider, type ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import { GeoAcc, UNIT } from '../Geo';
import type { MapDef, Prop } from '../MapDef';
import type { NavGrid } from '../NavGrid';
import type { WonderSite } from '../Wonders';

const baseY=8, rise=16, gold=0xdba74f, copper=0x9c5633, granite=0x393540, emerald=0x12544e, iron=0x272637;
const amber=new Color(3.4,1.45,.33),teal=new Color(.17,1.7,1.38);
const sides=[-1,1];

export function exchange(base:MapDef):MapDef{
  const props:Prop[]=[];
  for(const side of sides)for(const x of [-195,-121,128,193]){
    props.push({k:'house',x,z:side*32,w:16,d:12,yaw:side<0?0:Math.PI},
      {k:'crates',x:x-8,z:side*22,s:4},{k:'barrels',x:x+7,z:side*22,s:3});
  }
  return {...base,id:'exchange',name:'Nine Lift Exchange',biome:'Durn Mountains',size:650,
    description:'Ride the nine freight lifts to the suspended concourse. The two end staircases always connect the galleries.',
    terrain:{seed:6088,base:baseY,amp:0,freq:.005,detail:0,border:37,siteMin:baseY,siteMax:baseY},
    palette:{grassA:granite,grassB:0x4c4550,dirt:0x73645a,dirtDark:0x4c4344,rock:iron,rockHi:granite,village:0x605557,
      depot:0x645751,forest:granite,wet:iron,sand:granite,dry:granite,hq:0x625959},
    hq:[{x:-279,z:0},{x:279,z:0}],objectives:[
      {id:'A',name:'Surface Freight Terminal',x:-185,z:0,r:22,site:'depot'},
      {id:'B',name:'Upper Works',x:-95,z:-24,r:20,site:'plant'},
      {id:'C',name:'Central Exchange',x:0,z:-15,r:23,site:'plaza'},
      {id:'D',name:'Suspended Station',x:85,z:23,r:21,site:'depot'},
      {id:'E',name:'Underground Council',x:175,z:0,r:24,site:'court'}],
    koth:2,props,trenches:[],fields:[],groves:[],
    roads:[[[-279,0],[-185,0],[-95,-24],[-48,-15],[46,-15],[85,23],[175,0],[279,0]],
      [[-185,0],[-97,48],[45,48],[85,23]],[[175,0],[111,-53],[-96,-53],[-185,0]]],
    buildings:{walls:[granite,0x6a5f5c,0x4e4951],roofs:[emerald,copper,iron]},
    vegetation:{...base.vegetation,forest:1.2,lone:0,rocks:0,grass:0,bushes:0,hay:false},
    vehicles:['rover','truck'],weather:{time:'night',allowed:['clear','fog'],default:'clear',precip:'dust'},
    lighting:{sun:0xf2c7a6,sky:0x8dd3d5,fog:.88,exposure:1.22},modes:['conquest','tdm','sandbox']};
}

const decks=new WeakMap<ColliderWorld,Collider[]>();
// Six seconds to transfer at each station, twelve seconds in motion.
export function liftHeight(i:number,seconds:number){
  const t=(seconds+i*4)%36;
  const k=Math.max(0,Math.min(1,(Math.min(t,36-t)-6)/12));
  return baseY+.13+rise*k*k*(3-2*k);
}
/** The collision grid indexes XZ only. Changing deck height in place keeps
 * all references valid and avoids per-frame nav grid rebuilds. */
export function stepExchange(col:ColliderWorld,seconds:number){
  decks.get(col)?.forEach((c,i)=>{
    c.y1=liftHeight(i,seconds);
    c.y0=c.y1-.44;
  });
}

export function buildExchange({acc,h,smoke}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn:DynamicWorld,group:Group){
  const material=worldMat;
  const platforms:Mesh[]=[],weights:Mesh[]=[],floors:Collider[]=[];
  decks.set(col,floors);
  function column(x:number,z:number,w:number,d:number,top:number){
    col.addBox(x,z,w/2,d/2,0,baseY-.5,top);
    nav.blockRect(x,z,w/2,d/2,0);
  }
  function gallery(x:number,z:number,w:number,d:number,top:number){
    const a=acc(x,z);
    a.box(x,top-.48,z,w,.96,d,granite).box(x,top-.22,z,w+.08,.14,d+.08,gold);
    const along=w>d,size=along?w:d,span=along?d:w,count=Math.ceil(size/2.9),step=size/count;
    for(let i=0;i<count;i++){
      const u=(i+.5)*step-size/2;
      a.box(x+(along?u:0),top+.015,z+(along?0:u),along?step-.05:span-.24,.053,along?span-.24:step-.05,
        i%2?0x806f69:0x695954);
    }
    for(const s of sides){
      const v=s*(span/2-.56);
      a.box(x+(along?0:v),top+.054,z+(along?v:0),along?w:.19,.04,along?.19:d,gold);
    }
    col.addBox(x,z,w/2,d/2,0,top-.96,top);
  }
  const upper=baseY+rise+.13;
  for(const x of [-32,0,32])for(const z of [-30,0,30]){
    const a=acc(x,z),i=floors.length;
    floors.push(col.addBox(x,z,4.5,4.5,0,baseY-.28,baseY+.13,MAT_METAL));
    const car=new GeoAcc();
    car.box(0,-.24,0,9,.48,9,iron).box(0,-.12,0,9.08,.15,9.08,gold);
    for(let n=0;n<9;n++)car.box(n-4,-.02,0,.91,.04,8.8,n%2?copper:0x80513b);
    for(const s of sides){
      a.box(x+5.6*s,41,z,1.3,67,2.4,iron).box(x+5.6*s,41,z,1.45,67,.43,gold);
      a.box(x+5.6*s,41,z,1.62,67,.24,teal);
      for(let k=0;k<12;k++){
        const v=9+k*5;
        a.box(x+5.6*s,v,z,1.82,.46,2.8,copper).box(x+5.6*s,v+.3,z,1.72,.16,2.62,gold);
        for(const t of sides){
          const p=x+5.6*s,q=z+1.28*t;
          a.box(p,v+2.54,q,.31,4.41,.28,emerald)
           .box(p,v+2.54,q+t*.14,.14,3.87,.1,teal);
          for(const n of sides)a.box(p+n*.53,v,q+t*.17,.17,.18,.14,gold);
        }
      }
      column(x+5.6*s,z,1.4,2.4,74);
      for(const t of sides){
        const u=x+4.14*s,v=z+4.14*t;
        a.prim(UNIT.cyl,u,41,v,.14,66,.14,copper);
        car.box(4.14*s,2.26,4.14*t,.29,4.62,.29,gold)
          .box(4.14*s,3.55,4.14*t,.49,.67,.49,amber);
      }
      car.box(4.14*s,1.05,0,.19,.18,8.46,gold);
      for(let j=-3;j<=3;j++){
        car.box(4.14*s,.52,j,.15,1.12,.16,copper);
        car.box(j,4.71,s*4.72,.52,.21,.25,amber);
        if(j!==3)for(const dir of sides)limb(car,[4.14*s,.12,j+.5+dir*.47],[4.14*s,.98,j+.5-dir*.47],.042,.042,gold);
      }
      car.box(0,5.14,s*4,.27,1.18,.22,gold)
        .box(0,5.93,s*4,1.54,1.54,.28,copper,0,0,Math.PI/4)
        .box(0,5.93,s*4,1.02,1.02,.31,teal,0,0,Math.PI/4);
      for(const t of sides){
        limb(car,[4.14*t,4.8,s*4],[0,6.71,s*4],.097,.097,gold);
        car.box(4.14*t,1.92,4.14*s,.51,.29,.52,copper);
      }
      for(const level of [baseY,upper]){
        a.box(x+s*5.62,level+2.31,z,1.77,2.24,2.78,emerald);
        for(let n=0;n<=i;n++){
          a.box(x+s*5.62+(n%3-1)*.4,level+2.78-Math.floor(n/3)*.46,z,.23,.23,2.83,amber);
        }
      }
    }
    // A trussed canopy keeps the moving cable and the next landing visible
    // from the third-person camera while a rider stands at the centre.
    for(const s of sides){
      car.box(0,4.68,s*4.16,9.41,.39,1.03,emerald).box(0,4.44,s*4.16,9.51,.1,1.1,gold)
        .box(s*4.16,4.68,0,1.03,.39,8.23,emerald).box(s*4.16,4.44,0,1.1,.1,8.32,gold);
      limb(car,[-4.1,4.83,s*4.1],[4.1,4.83,-s*4.1],.11,.11,copper);
    }
    const mesh=new Mesh(car.build(),material);
    group.add(mesh);platforms.push(mesh);
    const load=new GeoAcc();
    load.box(0,0,0,1.46,4,1.92,granite);
    for(const s of sides)load.box(0,s*1.5,0,1.54,.32,2,copper);
    const weight=new Mesh(load.build(),material);
    weight.position.set(x+5.62,0,z);
    group.add(weight);weights.push(weight);
    mesh.position.set(x,liftHeight(i,0),z);
  }
  // Every lift has at least one flush landing at the top. The transfer
  // galleries cross above the freight road without blocking ground traffic.
  for(const x of [-32,0,32])for(const z of [-15,15])gallery(x,z,8,21,upper);
  for(const z of [-15,15])for(const x of [-16,16])gallery(x,z,24,7,upper);
  for(const side of sides){
    const z=side*15;
    gallery(side*43,z,14,7,upper);
    for(let i=0;i<54;i++){
      const x=side*(50+(i+.5)*.52),top=upper-(i+1)*rise/54;
      acc(x,z).box(x,(baseY+top)/2-.1,z,.52,top-baseY+.2,7,i%2?granite:0x524d56);
      col.addBox(x,z,.26,3.5,0,baseY-.2,top);
    }
    nav.blockRect(side*64,z,14,3.5,0);
    for(const t of sides){
      const v=z+3.41*t;
      for(let i=0;i<9;i++){
        const x=side*(50+i*3.12),y=upper-i*rise/9,a=acc(x,v);
        a.box(x,y+.49,v,.42,2.05,.45,granite).box(x,y+1.54,v,.56,.23,.56,gold);
        limb(a,[x,y+1.35,v],[x+side*3.12,y+1.35-rise/9,v],.14,.14,copper);
        if(i%3===0)a.box(x,y+1.95,v,.42,.66,.42,amber).box(x,y+2.32,v,.62,.17,.62,iron);
      }
    }
    for(const x of [-16,16]){
      const a=acc(x,z);
      // Direct transfers to the outer freight counters when a lift is away.
      gallery(x,side*27.75,5.62,18.5,upper);
      for(const d of sides){
        const u=x+d*2.66;
        for(let n=0;n<7;n++){
          const v=side*(18.5+n*3.06);
          a.box(u,upper+.59,v,.29,1.35,.29,iron)
            .box(u,upper+1.28,v,.44,.16,.44,gold);
          if(n%3===0){
            a.box(u,upper+1.74,v,.36,.77,.36,amber)
              .prim(UNIT.cone4,u,upper+2.32,v,.87,.56,.87,emerald,0,Math.PI/4);
          }
          if(n===6)continue;
          a.box(u,upper+1.12,v+side*1.53,.17,.16,3.06,copper);
          for(const r of sides)limb(a,[u,upper+.1,v+side*(1.53+r*1.35)],[u,upper+1.13,v+side*(1.53-r*1.35)],.062,.062,gold);
        }
        col.addBox(u,side*27.75,.11,9.25,0,upper,upper+1.25);
        for(let j=0;j<17;j++){
          const t=(j+.5)*Math.PI/17,v=side*(27.75+8.97*Math.cos(t));
          a.box(u,14.25+8.97*Math.sin(t),v,.83,1.23,1.67,j===8?gold:j%2?granite:iron,-side*t);
        }
        a.box(u,upper-3.36,side*27.75,.97,5.47,3.19,emerald)
         .box(u,upper-4.24,side*27.75,1,2.05,2.05,gold,.785)
         .box(u,upper-4.24,side*27.75,1.02,1.47,1.47,teal,.785);
      }
      for(const t of sides){
        const v=z+3.36*t;
        for(let j=-3;j<=3;j++){
          if(t===side&&j===0)continue;
          a.box(x+j*3.8,upper+.68,v,.48,1.45,.48,granite)
            .box(x+j*3.8,upper+1.43,v,.63,.18,.62,gold);
        }
        if(t===side){
          for(const d of sides)a.box(x+d*7.71,upper+1.11,v,8.58,.19,.26,copper);
        }else a.box(x,upper+1.11,v,24,.19,.26,copper);
        for(let k=-3;k<=3;k++){
          const u=x+3.8*k;
          if(t===side&&k===0)continue;
          a.box(u,upper-.37,v,.78,.93,.71,copper)
            .box(u,upper-.37,v,.33,.36,.85,gold,0,0,.785);
          if(k%2===0){
            a.box(u,upper+1.92,v,.47,.77,.47,amber)
              .prim(UNIT.cone4,u,upper+2.48,v,1.03,.45,1.03,iron,0,.785);
          }
          if(k<3&&(t!==side||k!==-1))for(const dir of sides)
            limb(a,[u+1.9+dir*1.55,upper+.17,v],[u+1.9-dir*1.55,upper+1.1,v],.074,.074,gold);
        }
        a.box(x,upper-3.49,v+t*.83,2.64,5.73,.19,emerald)
          .box(x,upper-4.52,v+t*.83,1.53,1.53,.26,gold,0,0,.785)
          .box(x,upper-4.52,v+t*.83,1.1,1.1,.28,emerald,0,0,.785);
        for(const n of sides)a.box(x+n*1.27,upper-3.49,v+t*.83,.11,5.73,.21,gold);
        for(let j=0;j<12;j++){
          const angle=Math.PI*j/12,angle2=angle+Math.PI/12;
          limb(a,[x+11.3*Math.cos(angle),upper-9+7.7*Math.sin(angle),v],
            [x+11.3*Math.cos(angle2),upper-9+7.7*Math.sin(angle2),v],.57,.57,copper);
        }
      }
      for(const t of sides){
        a.box(x+t*11.4,15.47,z,1.71,15.8,7.25,granite);
        column(x+t*11.4,z,1.71,7.25,upper);
      }
    }
  }
  // A walkable perimeter concourse allows a transfer between all three
  // banks without walking back through the central exchange.
  for(const s of sides){
    gallery(s*43,0,6,86,upper);
    gallery(0,s*40,80,6,upper);
    for(const x of [-32,0,32])gallery(x,s*35.75,8,2.5,upper);
    for(let j=-4;j<=4;j++){
      const x=9*j,z=s*43,a=acc(x,z);
      a.box(x,upper+.74,z,.53,1.49,.54,granite)
        .box(x,upper+1.58,z,.69,.22,.68,gold)
        .box(x,upper+2.17,z,.53,.96,.53,amber)
        .box(x,upper+2.78,z,.86,.26,.86,iron)
        .box(x,upper+1.23,z,9.1,.24,.29,copper);
      if(j%2===0){
        a.box(x,15.53,z,2.31,16.9,3.8,granite).box(x,16.61,z,2.56,12.2,4,copper);
        column(x,z,2.56,4,upper);
      }
    }
    for(const x of [-38,-15,15,38]){
      const z=54*s,a=acc(x,z);
      // Elevated freight booths across the concourse, with an open counter.
      const v=44.8*s;
      gallery(x,v,13,3.61,upper);
      const fabric=Math.abs(x)>20?0x9f3831:emerald;
      for(let j=-5;j<=5;j++){
        const u=x+j*1.14;
        a.box(u,upper+4.36,s*44.5,1.13,.19,5.38,fabric,s*-.27)
          .box(u,upper+3.41,s*41.93,1.12,.57,.13,fabric)
          .box(u,upper+3.12,s*41.93,1.12,.084,.17,gold);
        if(j%3===0){
          a.box(u,upper+2.87,s*43.18,.44,.78,.44,amber)
            .box(u,upper+3.51,s*43.18,.12,.61,.12,copper)
            .box(u,upper+2.46,s*43.18,.49,.13,.49,iron);
        }
      }
      for(const t of sides){
        const u=x+5.91*t;
        a.box(u,upper+1.91,s*43.34,.29,3.83,.29,copper)
          .box(u,upper+1,s*43.34,.43,1.96,.43,iron);
        col.addBox(u,s*43.34,.22,.22,0,upper,upper+3.83);
        const p=x+t*3.9;
        a.box(p,upper+.67,s*44.5,3.84,1.35,1.37,copper)
          .box(p,upper+1.37,s*44.5,4,.13,1.48,gold);
        col.addBox(p,s*44.5,2,.74,0,upper,upper+1.43);
        for(let k=-1;k<=1;k++){
          a.box(p+k,upper+1.86,s*44.5,.88,.84,.91,iron)
            .box(p+k,upper+1.87,s*44.5,.18,.93,.95,copper)
            .box(p+k,upper+1.87,s*44.5,.91,.12,.96,gold);
        }
      }
      for(let j=-1;j<=1;j++){
        const u=x+5*j;
        for(let k=0;k<11;k++){
          const angle=(k+.5)*Math.PI/11;
          a.box(u-2.38*Math.cos(angle),19+2.38*Math.sin(angle),s*47,.58,.69,1.36,k===5?gold:iron,0,0,-angle);
        }
        a.box(u,13.4,s*47.35,3.86,10.85,.58,iron)
          .box(u,14.26,s*46.99,2.56,7.53,.19,emerald)
          .box(u,14.26,s*46.82,.37,7.21,.17,teal)
          .box(u,18.86,s*46.72,1.37,1.37,.24,gold,0,0,.785);
      }
      a.box(x,19,z,16,22,13,granite).box(x,29.72,z,16.8,.91,13.62,copper)
        .box(x,31,z,14,3,11,emerald).box(x,32.72,z,15.8,.51,12.6,gold);
      column(x,z,16,13,32.95);
      for(let j=-3;j<=3;j++){
        const u=x+j*2.08;
        a.box(u,26,z-6.61*s,1.47,4.26,.46,iron)
          .box(u,26,z-6.86*s,1.12,3.9,.19,amber)
          .box(u,26,z-7*s,.15,4,.17,copper)
          .box(u,26,z-7*s,1.17,.19,.15,copper);
      }
      for(const t of sides){
        a.box(x+t*6,18,z-s*6.8,1.42,17,1.3,iron)
          .box(x+t*6,18,z-s*7.59,.68,17,.24,teal)
          .box(x+t*6,21,z-s*7.59,1.13,.82,.7,gold);
      }
    }
  }
  // Lit habitation lines wrap the walls. Council towers have malachite
  // spires and taller windows, visible beyond the railway from the exchange.
  function tower(x:number,z:number,levels:number,council:boolean){
    const a=acc(x,z),y=h(x,z),top=y+levels*4;
    column(x,z,13,13,top);
    a.box(x,y+levels*2,z,13,levels*4,13,granite)
      .prim(UNIT.cone4,x,top+5,z,19,10,19,emerald,0,Math.PI/4)
      .prim(UNIT.cone,x,top+11,z,1.44,5,1.44,gold);
    for(let j=0;j<levels;j++){
      const v=y+4*j;
      a.box(x,v+.23,z,14,.45,14,j%3?iron:copper);
      for(const s of sides)for(let n=-2;n<=2;n++){
        const tint=hash2(x+n,z,j)<.34?iron:council&&j%3===0?teal:j%3===0?amber:0xffb046;
        a.box(x+6.5*s,v+2,z+2.35*n,.15,council?2.87:1.69,1.08,tint)
          .box(x+2.35*n,v+2,z+6.5*s,1.08,council?2.87:1.69,.15,tint);
      }
    }
    for(const s of sides)for(const t of sides){
      a.box(x+s*6.4,y+levels*2,z+t*6.4,.73,levels*4,.73,council?gold:copper);
    }
  }
  for(const side of sides){
    for(let i=-5;i<=5;i++){
      const x=i*21,z=side*(97+6*Math.sin(i)),levels=14-Math.abs(i)+Math.floor(3*hash2(i,side));
      tower(x,z,levels,true);
      const a=acc(x,z);
      for(let j=0;j<2;j++){
        const y=23+j*15,v=z-side*7.47;
        a.box(x,y,v,22,.88,3.82,iron)
          .box(x,y+.57,v-side*1.91,22,.15,.13,gold);
        for(let k=-4;k<=4;k++)a.box(x+k*2.41,y+.62,v-side*1.91,.22,1.3,.23,copper);
      }
    }
    for(let i=-13;i<=13;i++)tower(i*17,side*(77+8*Math.sin(i)),4+Math.floor(8*hash2(i,side)),false);
    for(const x of [-157,-69,65,150]){
      const a=acc(x,side*49),z=side*49;
      a.prim(UNIT.cyl,x,43,z,8,71,8,iron);
      column(x,z,8,8,78);
      for(let j=0;j<10;j++)a.prim(UNIT.cyl,x,10+j*7,z,9,1,9,copper);
      smoke(x,20,z+side*5,'steam');
    }
  }
  for(let i=-2;i<=2;i++)tower(211,i*16,9+3*(2-Math.abs(i)),true);
  // Railway bridge over the upper transfer hall.
  for(let z=-60;z<=60;z+=20){
    const a=acc(53,z);
    gallery(53,z,9,20,39);
    for(const side of sides){
      a.box(53+side*1.13,39.14,z,.19,.28,20,copper);
      limb(a,[53+side*4,33,z-10],[53+side*4,38.6,z],.49,.49,gold);
      limb(a,[53+side*4,38.6,z],[53+side*4,33,z+10],.49,.49,gold);
      a.box(53+side*4,35.72,z-10,.88,6,.88,iron);
    }
  }
  for(const z of [-50,-30,30,50]){
    acc(53,z).box(53,23,z,8,31,5,granite);
    column(53,z,8,5,39);
  }
  // Enamel guild panels mark each bay. The brass chevron points towards
  // the nearest transfer stairs even when the lifts are above eye level.
  for(const z of [-40,-20,0,20,40]){
    const a=acc(48,z);
    a.box(48,33,z,.18,8,3.9,emerald).box(48,37,z,.34,.38,5.2,gold)
      .box(47.88,32,z,.18,1.98,1.98,gold,Math.PI/4)
      .box(47.77,32,z,.15,1.55,1.55,emerald,Math.PI/4);
    for(const s of sides)a.box(47.89,33,z+s*1.84,.18,8,.13,gold);
  }
  const railCar=new GeoAcc();
  for(let j=-2;j<=2;j++){
    const z=j*13,a=railCar;
    a.box(53,40.2,z,3.71,1.52,12.85,iron).box(53,42.33,z,3.47,3.1,12.1,emerald)
      .box(53,44,z,4.23,.42,12.33,copper);
    for(let n=-2;n<=2;n++)a.box(53,42.78,z+n*2.27,3.53,1.33,1.56,amber);
    for(const s of sides){
      for(const k of [-4,-2,2,4])a.prim(UNIT.cyl16,53+s*1.87,40,z+k,1.42,.39,1.42,iron,0,0,Math.PI/2);
      a.box(53+s*1.94,40.8,z,.32,.21,12.36,gold);
    }
  }
  const train=new Mesh(railCar.build(),material);
  group.add(train);
  // High rail does not intersect infantry routes. Rolling stock reverses
  // at each station, leaving a clear view through the arches below.
  const gears:Mesh[]=[];
  for(const side of sides){
    const z=side*51;
    for(const x of [-25,26]){
      const a=acc(x,z);
      const wheel=new GeoAcc();
      wheel.prim(UNIT.cyl,0,0,0,3,3,3,gold,Math.PI/2);
      for(let j=0;j<24;j++){
        const t=j*Math.PI/12,c=Math.cos(t),s=Math.sin(t);
        wheel.box(6.5*c,6.5*s,0,1,1.75,1.15,copper,0,0,t)
          .box(7.34*c,7.34*s,0,.92,1.11,1,gold,0,0,t);
        if(j%3===0)wheel.box(c*3.7,s*3.7,0,5.8,.61,.97,gold,0,0,t);
      }
      const gear=new Mesh(wheel.build(),material);
      group.add(gear);gears.push(gear);gear.position.set(x,37,z-side*6);
      a.prim(UNIT.cyl,x,37,z,1.36,15,1.36,iron,Math.PI/2)
        .box(x,27,z+6*side,3,26,3,granite);
    }
    for(const x of [-29,-14,14,29]){
      const a=acc(x,z),v=z-side*5;
      a.box(x,14.75,v,2.54,13.31,1.6,new Color(2.37,.21,.02))
        .box(x,21.5,v,4.1,1.31,3,granite)
        .box(x,8.18,v-side*2,4.19,.36,9,new Color(1.75,.13,.014));
      for(const t of sides){
        a.box(x+t*1.78,14.75,v,.41,13.31,1.95,copper);
        a.box(x+t*2.46,8.48,v-side*2,.79,1.2,10,iron);
        column(x+t*2.46,v-side*2,.79,10,9.1);
      }
    }
    for(const x of [-17,17]){
      const a=acc(x,side*9),v=9*side;
      // Open forge trenches beneath the grate with solid paved shoulders.
      col.addBox(x,side*20,10.24,13.95,0,7.63,8.15,MAT_METAL);
      for(const t of sides){
        a.box(x+8.09*t,7.84,side*20,4.31,.45,27.89,granite)
          .box(x+6.11*t,8.1,side*20,.28,.21,27.85,gold)
          .box(x,7.86,side*(20+12.62*t),12,.45,2.62,iron);
        for(let j=0;j<8;j++){
          const q=side*(9+j*3.22);
          a.box(x+5.69*t,5.31,q,.49,5.39,.66,copper)
            .box(x+5.69*t,4.27,q,.65,1.31,.8,amber);
          if(j%2===0)a.box(x,6.88,q,11.21,.48,.31,iron);
        }
      }
      a.box(x,8.12,v,18,.24,1.8,new Color(1.65,.18,.03));
      for(let i=-12;i<=12;i++)a.box(x+i*.74,8.23,v,.47,.12,2,iron);
      for(const t of sides)a.box(x,8.2,v+t,18,.25,.18,gold);
      for(let j=0;j<5;j++){
        const p=x+(j-2)*2.35;
        a.box(p,side===1?2.43:8.046,side*21,2.34,.13,21,j%2?new Color(2.56,.27,.05):new Color(1.61,.12,.04));
        for(let k=0;k<16;k++){
          const q=side*(11+k*1.35);
          a.box(p,8.12,q,2.28,.086,.18,iron);
          if(hash2(j,k)<.33)a.prim(UNIT.ico,p,2.66,q+.65,2.2,.59,1.23,granite);
        }
        a.box(p+1.14,8.11,side*21,.19,.17,21,iron);
      }
    }
  }
  for(let x=-300;x<=300;x+=50)for(let z=-300;z<=300;z+=50){
    const a=acc(x,z);
    a.box(x,90,z,50,8,50,iron)
      .prim(UNIT.ico,x,85,z,94,24+hash2(x,z)*21,94,granite,0,z);
  }
  stepExchange(col,0);
  const animate=(seconds:number)=>{
    train.position.z=34*Math.sin(seconds*.17);
    gears.forEach((gear,i)=>gear.rotation.z=seconds*(i%2?.17:-.17));
    for(let i=0;i<platforms.length;i++){
      const level=liftHeight(i,seconds);
      platforms[i].position.y=level;
      weights[i].position.y=57-level;
    }
  };
  animate(0);
  return animate;
}
