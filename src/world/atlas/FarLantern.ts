import { AdditiveBlending, Color, ConeGeometry, Mesh, MeshBasicNodeMaterial, type Group } from 'three/webgpu';
import type { MapDef } from '../MapDef';
import type { Match } from '../../sim/Match';
import type { ModeRules } from '../../sim/Modes';
import type { WonderSite } from '../Wonders';
import type { ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import type { NavGrid } from '../NavGrid';
import { quad, type V3 } from '../../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../Geo';

const calls:[string,number,number,string[]][]=[
  ['Lightship',0,12,[]],
  ['North Star',-179,166,['Mira','Pell']],
  ['Dawn Tender',263,230,['Kit','Ari']],
  ['Broken Mast',381,-264,['Sable','Fen']],
  ['Last Signal',-406,-351,['Tess','Rowan']],
];

// Collision follows the deck itself. The low launch aprons meet the
// water gradually so a stranded swimmer can always return to the ship.
export function lanternHeight(x:number,z:number){
  const u=Math.abs(x),v=Math.abs(z);
  if(u<54&&v<=18)return 3;
  if(Math.abs(u-35)<=9&&z>=18&&z<=30)return 3-.24*(z-18);
  for(let i=1;i<calls.length;i++){
    const [,X,Z]=calls[i];
    if(Math.abs(x-X)<=6&&Math.abs(z-Z)<=5)return .61;
  }
  return -6;
}

export function farlantern(base:MapDef):MapDef{
  return {...base,id:'farlantern',name:'Far Lantern',size:2000,biome:'Abyssal Sea',
    description:'Take a launch down the south ramp. Stop beside a signal raft, then bring the passengers back to either south berth to service the beacon.',
    terrain:{seed:585,base:-6,amp:0,freq:.001,detail:0,border:0,siteMin:0,siteMax:3},
    water:{color:0x15395c,opacity:.97},modes:['survival'],vehicles:[],
    spawns:[0,1].map(team=>({team,type:'boat',x:team?35:-35,z:35,yaw:Math.PI})),
    weather:{allowed:['rain','fog','overcast'],default:'rain',time:'night',precip:'rain'},
    lighting:{sun:0xffcfaa,sky:0xb7ccff,fog:1.17,exposure:1.23},
    hq:[{x:-35,z:10},{x:35,z:10}],objectives:calls.map(([name,x,z],i)=>({id:'ABCDE'[i],name,x,z,r:16,site:'outpost'})),
    koth:0,roads:[],trenches:[],props:[],fields:[],groves:[{x:0,z:0,r:2000,clear:true}],
    vegetation:{...base.vegetation,forest:1,lone:0,bushes:0,grass:0,rocks:0},
  };
}

interface Watch {fuel:number; reserve:boolean; returned:Set<number>; aboard:number; launch?:Match["vehicles"][number]; transfer:number}
const watches=new WeakMap<Match,Watch>();
export function watch(m:Match){
  let w=watches.get(m);
  if(!w){
    w={fuel:115,reserve:true,returned:new Set(),aboard:0,transfer:0};
    watches.set(m,w);
  }
  return w;
}
function roll(m:Match){
  const w=watch(m),home:string[]=[],missing:string[]=[];
  calls.forEach((c,i)=>(w.returned.has(i)?home:missing).push(...c[3]));
  return 'Home '+home.length+'/8 · '+(home.join(', ')||'none')+(missing.length?' · Unaccounted for · '+missing.join(', '):'');
}
export const lanternRules:ModeRules={
  objectives:m=>calls.map((_,defIdx)=>({defIdx,owner:defIdx?-1:m.opts.playerTeam})),
  canCapture:()=>false,spawnCost:()=>0,
  focus:()=>({x:0,z:12}),
  setup(m){for(const v of m.vehicles)if(v.type==='boat')v.reserved=true;},
  tick(m,dt){
    const w=watch(m),p=m.player,v=p.vehicle;
    const {x,z}=v?.pos??p.pos;
    const dock=Math.abs(Math.abs(x)-35)<15&&z>=17&&z<=46;
    const stopped=!v||Math.abs(v.speed)<3;
    const weather=m.time%100<Math.max(34,82-m.time*.07)?'rain':'fog';
    if(weather!==m.battle.weather){
      m.battle.weather=weather;
      m.ev.emit('weatherChange',weather);
    }
    const old=w.fuel;
    w.fuel=Math.max(0,w.fuel-dt*(1+Math.min(.38,m.time/1400)));
    if(old>25&&w.fuel<=25)m.notice('Beacon fading. Service it at a south berth.');
    if(w.launch&&!w.launch.alive){
      w.aboard=0;w.launch=undefined;
      m.notice('Launch lost. Survivors back at the raft.');
    }
    if(p.state!=='alive'){w.transfer=0;return;}
    if((dock&&stopped)||(!v&&Math.hypot(x,z-12)<12)){
      w.fuel=115;
      if(w.aboard&&w.launch===v){
        w.returned.add(w.aboard);
        m.objectives[w.aboard].owner=p.team;
        m.notice(calls[w.aboard][3].join(' and ')+' are home.',true);
        w.aboard=0;w.launch=undefined;
      }
    }
    if(w.aboard||!stopped||v?.type!=='boat'){w.transfer=0;return;}
    const i=calls.findIndex(([,X,Z],j)=>j>0&&!w.returned.has(j)&&Math.hypot(x-X,z-Z)<20);
    if(!w.fuel){
      if(!w.reserve||i<=0){w.transfer=0;return;}
      w.reserve=false;w.fuel=35;
      m.notice('Reserve lantern lit for boarding. Return to a south berth.',true);
    }
    w.transfer=i>0?w.transfer+dt:0;
    if(w.transfer>=2){
      w.aboard=i;w.launch=v;w.transfer=0;
      m.notice(calls[i][3].join(' and ')+' aboard. Return to a south berth.',true);
    }
  },
  verdict(m){
    const n=watch(m).returned.size;
    if(n===4||m.time>=m.duration)return {winner:n>=3?m.opts.playerTeam:1-m.opts.playerTeam,reason:roll(m)};
    return null;
  },
  status(m){
    const w=watch(m);
    const pos=m.player.vehicle?.pos??m.player.pos;
    let next=0,range=Infinity;
    for(let i=1;i<calls.length;i++){
      if(w.returned.has(i))continue;
      const d=Math.hypot(pos.x-calls[i][1],pos.z-calls[i][2]);
      if(d<range){next=i;range=d;}
    }
    const task=w.aboard&&w.launch!==m.player.vehicle?'Rejoin rescue launch':w.aboard||(!w.fuel&&!w.reserve)?'Stop at south berth':!w.fuel?'Stop at raft for reserve oil':w.transfer?'Boarding…':!m.player.vehicle?'Boat · south ramp':next>0?'Stop at '+'ABCDE'[next]+' · '+calls[next][0]+' '+Math.round(range)+' m':'All home';
    return 'Beacon '+Math.ceil(w.fuel/1.15)+'% · '+w.returned.size*2+'/8 home · '+task;
  },
  summary:roll,
};

const gold=0xefa544,bronze=0x8d5035,red=0x903441,iron=0x29263a,deck=0x70453b;
const glow=new Color(4,1.95,.42),sides=[-1,1],pi=Math.PI;
export function buildFarLantern({acc,smoke}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn:DynamicWorld,group:Group){
  const a=acc(0,0);
  a.box(0,.8,0,108,4.4,36,red);
  for(let j=-17;j<=17;j++)a.box(0,3.052,j,108,.09,.98,j%3?deck:0x825342);
  function lantern(x:number,y:number,z:number){
    const b=acc(x,z);
    b.prim(UNIT.cyl,x,y+.9,z,.19,1.8,.19,iron)
      .prim(UNIT.cyl,x,y+2,z,.71,1,.71,glow)
      .prim(UNIT.cone4,x,y+2.75,z,1.4,.63,1.4,bronze);
  }
  for(const s of sides){
    for(let j=0;j<5;j++){
      const x=(55+j*2)*s,d=35-5*j;
      a.box(x,1+j*.36,0,2.1,5+j*.7,d,red).box(x,3.65+j*.71,0,2.1,.5,d+.23,gold);
      col.addBox(x,0,1,d/2,0,-1,4+j*.71);
      nav.blockRect(x,0,1,d/2,0);
    }
    for(let j=-6;j<=6;j++){
      const x=j*8;
      if(s===1&&Math.abs(Math.abs(x)-35)<10)continue;
      a.box(x,1.2,18*s,8.1,3.6,.75,red).box(x,3,18*s,8.1,.4,1,gold)
        .box(x,4.1,18*s,8.1,.16,.26,bronze);
      lantern(x,3,18*s);
      col.addBox(x,18*s,4,.42,0,-1,4.1);
      nav.blockRect(x,18*s,4,.42,0);
    }
    for(let j=0;j<12;j++)a.box(35*s,3.16-(j+.5)*.24,18+j+.5,17.9,.18,1,deck,.235);
    for(let j=0;j<3;j++){
      const x=22*s,w=21-j*5,z=-5;
      a.box(x,5.4+j*5,z,w,5,14,iron)
        .box(x,8+j*5,z,w+1,.42,15,gold);
      for(const side of sides)for(let i=-2;i<=2;i++)a.box(x+i*w/5,6.1+j*5,z+7*side,w*.13,2,.16,glow);
      col.addBox(x,z,w/2,7,0,3+j*5,8+j*5);
    }
    nav.blockRect(22*s,-5,10.5,7,0);
    a.prim(UNIT.cyl,22*s,21,-5,3.2,7,3.2,bronze);
    smoke(22*s,24.5,-5,'stack');
  }
  a.prim(UNIT.cyl16,0,20,0,15,35,15,iron)

    .prim(UNIT.cone,0,46,0,18,6,18,bronze);
  col.addCyl(0,0,7.5,1,45,0);
  nav.blockRect(0,0,7.5,7.5,0);
  for(let j=0;j<16;j++){
    const t=j*pi/8,x=Math.sin(t),z=Math.cos(t);
    a.box(x*7.5,20,z*7.5,.52,34,.44,bronze,0,t)
      .box(x*6,40,z*6,.26,6,.38,iron,0,t)
      .box(x*10,37,z*10,.16,2,.16,iron)
      .box(x*10,38,z*10,4,.22,.22,gold,0,t);
    if(j%4===0)a.box(x*7.6,27,z*7.6,4,14,.19,red,0,t)
      .box(x*7.74,27,z*7.74,2.5,2.5,.24,gold,0,t,pi/4);
  }
  for(const y of [5,18,35,43])a.prim(UNIT.cyl16,0,y,0,y===35?21:16,1.9,y===35?21:16,bronze)
    .prim(UNIT.cyl16,0,y+1,0,y===35?21.4:16.5,.34,y===35?21.4:16.5,gold);
  // Separate fore and aft superstructures keep both launch aprons clear.
  const rim=new Color(1.7,.59,.08),glass=new Color(2.8,1.11,.16);
  for(const s of sides){
    const X=s*45;
    a.box(X,7.1,-5,18,8.2,15,red)
      .box(X,11.37,-5,18.6,.64,15.75,gold)
      .box(X,11.85,-5,18.7,.12,15.92,rim);
    col.addBox(X,-5,9,7.5,0,3,11.8);
    nav.blockRect(X,-5,9,7.5,0);
    for(let j=0;j<5;j++){
      const x=X+(j-2)*3.57;
      a.box(x,8.62,2.52,1.92,1.31,.28,glass)
        .box(x,8.62,2.74,.19,1.5,.2,bronze)
        .box(x,12.58,2.5,.19,1.76,.22,bronze)
        .box(x,13.42,2.5,3.72,.14,.26,gold);
    }
    a.box(X,16.52,-5,.82,10,.77,bronze)
      .box(X,21.57,-.42,.71,.67,14,iron)
      .box(X,19.43,-2.63,.35,7.4,.42,bronze,.81)
      .box(X,18.1,5.33,.19,6.43,.21,gold)
      .box(X,14.63,5.33,2.71,2.42,2.31,deck);
    for(const t of sides){
      a.box(X+t,14.63,5.33,.26,2.54,2.48,bronze)
        .box(X+t,15.83,5.33,.39,.23,2.52,glass);
      lantern(X+t*7,11.8,-11);
      lantern(X+t*7,11.8,2.52);
    }
    for(const t of sides){
      const x=s*54,z=t*10;
      a.box(x,5,z,1.42,12,3.71,red)
        .box(x,10.74,z,1.53,.66,3.82,bronze)
        .box(x,11.22,z,1.58,.17,3.88,rim);
    }
    for(let j=0;j<3;j++){
      const x=22*s,w=21-j*5,Y=8+j*5;
      a.box(x,Y+.18,2.46,w+.54,.14,.28,rim)
        .box(x,Y+1.31,2.46,w+.48,.12,.28,gold);
      for(let k=0;k<=10;k++){
        const px=x+w*(k/10-.5);
        a.box(px,Y+.7,2.46,.13,1.25,.17,bronze)
          .box(px,Y-1.96,2.13,.13,2.54,.17,bronze);
      }
      for(const t of sides){
        a.box(x+t*w*.51,Y-2.69,-5,.21,.71,14,red);
        for(let k=0;k<5;k++)a.box(x+t*w*.51,Y-1.86,-10+k*2.4,.16,1.46,1.36,glass);
        lantern(x+t*w*.491,Y,.44);
      }
    }
    for(let j=0;j<3;j++){
      const x=s*(12.22+j*8.3);
      a.box(x,6.7,4,1.61,9.2,1.43,bronze,.27)
        .box(x,6.7,4.81,.36,9.28,.38,gold,.27);
    }
    // Recessed boarding gate and life rings beside the paved slip.
    for(const t of sides){
      const x=s*35+t*8.35;
      for(let j=0;j<5;j++){
        const z=18+j*2.5,Y=3-.24*(z-18);
        a.box(x,Y+.61,z,.24,1.61,.24,bronze)
          .box(x,Y+1.42,z,.37,.28,.37,rim);
      }
      for(let j=0;j<12;j++){
        const angle=pi*j/6;
        a.box(x+.78*Math.cos(angle),3.84+.78*Math.sin(angle),18.3,.36,.47,.3,j%3===0?0xffefde:red,0,0,angle);
      }
    }
  }
  for(let j=0;j<24;j++){
    const t=j*pi/12,x=Math.sin(t),z=Math.cos(t);
    for(const Y of [18,34.3,43.4]){
      const r=Y===34.3?10.59:8.25;
      a.box(x*r,Y,z*r,r*.29,.17,.27,rim,0,t);
      if(j%3===0)a.box(x*r,Y+.66,z*r,.38,1.23,.36,glass,0,t);
    }
    if(j%3===0){
      a.box(x*8.47,25.9,z*8.47,.31,15,.43,gold,0,t,-.05)
        .prim(UNIT.cyl,x*8.47,33,z*8.47,.69,.86,.69,glow);
    }
  }
  for(const y of [46,47.2,48.4])a.prim(UNIT.cyl16,0,y,0,9,.24,9,bronze);
  a.prim(UNIT.cyl,0,49.6,0,.33,6,.33,bronze)
    .prim(UNIT.ico,0,52.7,0,.94,1.67,.94,glow);

  const lens=new Mesh(UNIT.cyl16.clone(),new MeshBasicNodeMaterial({color:glow}));
  lens.scale.set(12,6,12);lens.position.set(0,40,0);group.add(lens);
  const survivors:Mesh[]=[];
  for(let j=1;j<calls.length;j++){
    const [,x,z]=calls[j],b=acc(x,z);
    const pair=new GeoAcc();
    for(const side of sides){
      const fur=side<0?0xb04921:0xc0babc;
      pair.prim(UNIT.ico1,side,1.52,0,.64,.63,.61,fur)
        .prim(UNIT.ico,side,1.43,.25,.4,.27,.36,0xf9daa6)
        .prim(UNIT.ico,side,1.49,.43,.13,.12,.09,iron)
        .prim(UNIT.cyl,side,.89,0,.65,.68,.43,0xf06014)
        .box(side,1.02,0,.65,.11,.45,0xffe49b);
      for(const t of sides){
        pair.prim(UNIT.ico,side+t*.13,1.6,.27,.078,.12,.08,iron)
          .prim(side<0?UNIT.cone:UNIT.ico1,side+t*.17,side<0?1.83:1.97,0,.23,side<0?.44:.71,.17,fur,0,0,-t*.23)
          .box(side+t*.175,.31,0,.23,.62,.31,iron)
          .box(side+t*.4,1,0,.2,.65,.22,fur,0,0,t*.26);
      }
    }
    for(const side of sides){
      const coat=j%2?0x153550:0x624359;
      pair.box(side,.83,.216,.059,.66,.031,coat)
        .box(side,1.23,0,.65,.19,.49,j%2?0x902e35:0x378b89)
        .box(side,1.17,.25,.16,.27,.09,0xf1b74b,0,0,.43);
      for(const t of sides){
        pair.box(side+t*.18,.63,0,.09,.16,.49,coat)
          .box(side+t*.18,.68,.26,.12,.1,.05,gold)
          .prim(UNIT.ico1,side+t*.175,.13,.04,.29,.23,.42,coat)
          .prim(UNIT.ico,side+t*.125,1.63,.311,.028,.041,.03,0xf9efea)
          .prim(UNIT.ico1,side+t*.48,.72,0,.23,.27,.25,coat);
      }
    }
    const people=new Mesh(pair.build(),new MeshBasicNodeMaterial({vertexColors:true}));
    people.position.set(x,.64,z+2);
    survivors.push(people);group.add(people);
    b.box(x,.19,z,12,.9,10,deck);
    for(const s of sides){
      b.box(x+s*5,.34,z,2,1.2,10.5,bronze);
      lantern(x+s*5,1,z+4);
      for(let i=0;i<3;i++)b.box(x+s*4,1.45,z-4+i*2,1.57,1.69,1.75,i===1?red:deck);
    }
    b.box(x,5,z-3,.31,10,.31,iron)
      .box(x+2.25,8.56,z-3,4.6,2.7,.2,red)
      .box(x+2.25,8.56,z-2.88,1.37,1.37,.2,gold,0,0,pi/4);
    // Planked rescue apron with spare lines and a watch lamp.
    for(let n=0;n<17;n++)b.box(x,.668,z-4.63+n*.58,9.78,.061,.53,n%3?deck:bronze);
    for(const side of sides){
      const X=x+side*3.51;
      b.box(X,1.07,z+2,1.26,.89,1.51,red)
        .box(X,1.56,z+2,1.34,.16,1.59,bronze)
        .prim(UNIT.cyl,X,1.94,z+2,.46,.61,.46,glow)
        .prim(UNIT.cone4,X,2.39,z+2,.88,.32,.88,bronze);
      for(const k of sides)b.box(X+.43*k,1.12,z+2,.09,.99,1.56,gold);
      for(let n=0;n<24;n++){
        const t=n*pi/6;
        b.box(X+.53*Math.cos(t),.77+.14*Math.floor(n/12),z+3.59+.53*Math.sin(t),.11,.14,.31,0xba905e,0,-t);
      }
    }
    // A stranded convoy ship off the raft's lee side.
    b.box(x,1,z-33,39,5,10,red,0,0,.077)
      .box(x,3.47,z-33,39.5,.42,10.5,deck,0,0,.077);
    col.addBox(x,z-33,20,5,0,-2,5);
    for(const s of sides){
      b.prim(UNIT.cyl,x+s*8,11,z-33,.48,17,.48,bronze)
        .box(x+s*8,14,z-33,13,.29,.32,iron)
        .box(x+s*8,10,z-33,12,7.95,.26,j%2?0xdfc396:0x567595,0,.41);
      lantern(x+s*8,16.9,z-33);
    }
  }
  // Wet copper hull straps and lookout platforms above the launches.
  for(const side of sides){
    for(let n=0;n<5;n++){
      const X=side*(7.4+n*8.8);
      a.prim(UNIT.cyl6,X,8.12,2.93,.58,10.41,.58,bronze,.14)
        .prim(UNIT.cyl6,X,12.41,3.59,.82,.43,.82,gold)
        .prim(UNIT.cyl6,X,12.98,3.59,.54,.76,.54,glass)
        .prim(UNIT.cone4,X,13.59,3.59,.99,.54,.99,iron);
      if(n>1)continue;
      a.box(X,1.7,18.63,.83,4.69,.73,bronze,.24)
        .box(X,3.69,19.17,1.19,.49,.99,gold);
    }
    for(let j=0;j<8;j++){
      const X=side*(37.1+j*2.28);
      a.box(X,10.96,3.3,.78,.82,.64,iron,0,0,pi/4)
        .box(X,10.96,3.69,.46,.46,.24,gold,0,0,pi/4);
    }
    a.box(side*17.73,13.2,3.52,22,.46,2.81,iron)
      .box(side*17.73,13.57,4.94,22,.14,.17,bronze)
      .box(side*17.73,14.42,4.94,22,.14,.17,rim);
    for(let n=0;n<18;n++)a.box(side*(7+n*1.26),13.86,4.94,.13,1.15,.14,gold);
    for(let n=0;n<10;n++){
      const X=side*(27.78+n*.92),Y=13.2-n*.21;
      a.box(X,Y,3.52,.95,.22,2.71,bronze)
        .box(X,Y+.74,4.94,.12,1.5,.12,bronze)
        .box(X,Y+1.45,4.94,.95,.14,.16,rim,0,0,-side*.22);
    }
  }
  const livery=new GeoAcc();
  for(let i=0;i<6;i++){
    const t=i*pi/3,x=Math.sin(t)*8.23,z=Math.cos(t)*8.23;
    livery.box(x,26.77,z,5.11,12.56,.16,0x8c2536,0,t)
      .box(x,32.87,z,5.61,.39,.42,0xef9952,0,t)
      .box(x,20.67,z,5.61,.39,.42,0xef9952,0,t)
      .box(x,26.32,z,.24,9.12,.41,0xffb658,0,t)
      .box(x,26.32,z,4.27,.29,.41,0xffb658,0,t)
      .box(x,26.32,z,1.84,1.84,.51,0xffd986,0,t,pi/4)
      .box(x,26.32,z,1.25,1.25,.54,0x7f2531,0,t,pi/4);
  }
  group.add(new Mesh(livery.build(),new MeshBasicNodeMaterial({vertexColors:true})));
  // Sea stacks enclose the shipping channel. Each stack
  // marks a collision boundary away from the rescue rafts.
  for(let i=0;i<43;i++){
    const t=i*2*pi/43,R=670+67*Math.sin(i*7.3);
    const X=Math.sin(t)*R,Z=Math.cos(t)*R,H=54+49*Math.sin(i*4.17),A=acc(X,Z);
    A.prim(UNIT.ico,X,H*.21,Z,62,H*1.64,54,0x1a2744,.21,t,.26)
      .prim(UNIT.ico,X-8,H*.28,Z+7,39,H*1.56,42,0x30425d,.11,t,.23);
    for(let j=0;j<7;j++){
      const x=X+22*Math.sin(j*2.3),z=Z+21*Math.cos(j*2.3);
      A.prim(UNIT.ico,x,1,z,19,H*.61,17,0x283451,.13,j,.15)
        .prim(UNIT.ico,x,.41,z,21.7,1.69,20,0x6599a7,.03,j);
    }
    col.addCyl(X,Z,29,-10,H,0);
    nav.blockRect(X,Z,26,26,0);
  }
  const waves:Mesh[]=[];
  for(let k=0;k<3;k++){
    const b=new GeoAcc();
    for(let j=0;j<95;j++){
      const phase=j*2.45;
      const radius=44+j*2.38;
      const x=Math.cos(phase+k*1.5)*radius,z=Math.sin(phase+k*1.5)*radius;
      if(Math.abs(z)<42&&Math.abs(x)<72)continue;
      if(calls.some(([,X,Z])=>Math.abs(x-X)<20&&Math.abs(z-Z)<15))continue;
      const H=1.71+.89*Math.sin(j*38.2);
      const yaw=.3+.42*Math.cos(phase*3),dx=Math.cos(yaw),dz=Math.sin(yaw);
      const L=8+4*Math.cos(phase);
      const strip=(u:number)=>{
        const d=L*u,g=1-u*u,h=g*H*(.89+.13*Math.cos(phase+u*6));
        const p=(v:number,y:number):V3=>[x+dx*d-dz*v,y,z+dz*d+dx*v];
        const curl=.7*Math.cos(phase+u*5);
        return [p(-5,-.85),p(-2,h*.51-.13),p(curl,h),p(curl+.34,h+.11),p(1.7,h*.52),p(4.3,-.97)];
      };
      let prev=strip(-1);
      for(let i=0;i<8;i++){
        const line=strip((i+1)*.25-1);
        const colors=[0x072743,0x0f365c,i>1&&i<7?0x79a6bb:0x164875,0x0c4967,0x0a2343];
        for(let n=0;n<5;n++)quad(b,prev[n],prev[n+1],line[n+1],line[n],colors[n]);
        prev=line;
        if(i>1&&i<6){
          const [X,Y,Z]=line[3];
          b.prim(UNIT.ico,X,Y+.04,Z,.81,.29,.42,0xadc7d5,.22,-yaw);
          for(let n=0;n<2;n++)b.prim(UNIT.ico,X+.48*Math.cos(i*n+phase),Y+.33+.2*Math.sin(i*n+phase),Z-.12*n,.17,.19,.16,0xa8c7de);
        }
      }
    }
    const mesh=new Mesh(b.build(),new MeshBasicNodeMaterial({vertexColors:true}));
    waves.push(mesh);
    group.add(mesh);
  }

  for(const s of sides)for(let n=0;n<5;n++){
    const X=s*(55+n*2),W=35-5*n,H=3.77+n*.71;
    a.box(X,H+.21,0,2.11,.14,W+.29,rim);
    for(const t of sides){
      a.box(X,H+.93,t*W/2,.24,1.69,.24,bronze)
        .box(X,H+1.59,t*W/2,.41,.52,.41,glass)
        .box(X,1.63,t*W/2,1.96,2.41,.27,red)
        .box(X,1.67,t*W/2,1.29,1.4,.35,bronze,0,0,pi/4);
    }
  }
  const beam=new Mesh(new ConeGeometry(13,235,14),new MeshBasicNodeMaterial({
    color:0xffb040,transparent:true,opacity:.35,blending:AdditiveBlending,depthWrite:false,
  }));
  beam.geometry.translate(0,-117.5,0);
  beam.geometry.rotateZ(pi/2);
  beam.position.set(0,40,0);
  group.add(beam);
  const innerBeam=new Mesh(new ConeGeometry(5.73,186,14),new MeshBasicNodeMaterial({
    color:0xffca6e,transparent:true,opacity:.53,blending:AdditiveBlending,depthWrite:false,
  }));
  innerBeam.geometry.translate(0,-93,0);
  innerBeam.geometry.rotateZ(pi/2);
  beam.add(innerBeam);
  for(const [r,opacity] of [[19,.069],[24,.041],[9,.17]]){
    const halo=new Mesh(new ConeGeometry(r,225,20),new MeshBasicNodeMaterial({
      color:0xffcb81,transparent:true,opacity,blending:AdditiveBlending,depthWrite:false,
    }));
    halo.geometry.translate(0,-112.5,0);
    halo.geometry.rotateZ(pi/2);
    beam.add(halo);
  }
  return (seconds:number,m?:Match|null)=>{
    for(let j=0;j<waves.length;j++){
      waves[j].position.y=Math.sin(seconds*.98+j*2.1)*.61;
      waves[j].position.x=Math.sin(seconds*.34+j)*3.47;
    }
    beam.rotation.y=-seconds*.44;
    const w=m?watch(m):null;
    lens.visible=beam.visible=!w||w.fuel>0;
    survivors.forEach((pair,k)=>{
      const home=w?.returned.has(k+1);
      const [,X,Z]=calls[k+1];
      pair.visible=w?.aboard!==k+1;
      pair.position.set(home?15*k-22.5:X,home?3.1:.64,home?14:Z+2);
      pair.rotation.y=.14*Math.cos(seconds+k);
    });
  };
}

