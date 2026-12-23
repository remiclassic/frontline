import { Color, Mesh, MeshBasicNodeMaterial, Group } from 'three/webgpu';
import { worldMat } from '../../render/Look';
import { hash2 } from '../../core/math';
import type { Match } from '../../sim/Match';
import type { ModeRules } from '../../sim/Modes';
import { limb } from '../Botany';
import { MAT_WOOD, type ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import { GeoAcc, UNIT } from '../Geo';
import type { MapDef, ObjectiveDef } from '../MapDef';
import type { NavGrid } from '../NavGrid';
import type { WonderSite } from '../Wonders';

const stops:ObjectiveDef[]=[
  {id:'A',name:'Ferry Landing',x:0,z:70,r:10,site:'harbour'},
  {id:'B',name:'Customs House',x:-64,z:5,r:7,site:'outpost'},
  {id:'C',name:'Old Watchtower',x:0,z:-56,r:7,site:'radio'},
  {id:'D',name:"Ferryman's Cottage",x:65,z:7,r:7,site:'lodge'},
];
const cargo=['','passenger records','supplies','stranded passengers'];
const period=90, boarding=24;
const bridgeHeight=(x:number)=>1.54+2.44*Math.sin(Math.PI*Math.max(0,Math.min(1,(x-4)/53)))**2;
interface Crossing { departedAt?:number; found:Set<number>; home:boolean; docked:boolean; }
const rounds=new WeakMap<Match,Crossing>();
export function load(m:Match){
  let current=rounds.get(m);
  if(!current){
    current={found:new Set(),home:false,docked:true};
    rounds.set(m,current);
  }
  return current;
}
// The two travellers use the same crowned bridge profile as the planks.
// The last one to reach the pier determines the earliest possible departure.
export function reedPassenger(elapsed:number,index:number){
  const start=59+index*1.35,lane=index ? .49 : -.49;
  const east=start-lane,finish=east+66-index*1.4;
  const progress=Math.max(0,Math.min(finish,elapsed*3.05));
  const x=Math.max(lane,start-progress),z=6+Math.max(0,progress-east);
  return {x,y:bridgeHeight(x),z,heading:progress<east?-Math.PI*.5:0,arrived:progress>=finish};
}
function remaining(r:Crossing,time:number){
  if(r.departedAt===undefined)return 0;
  const elapsed=time-r.departedAt;
  return Number(!reedPassenger(elapsed,0).arrived)+Number(!reedPassenger(elapsed,1).arrived);
}
function manifest(m:Match){
  return [...load(m).found].map(i=>cargo[i]).join(', ')||'nothing';
}

/** Each round owns its own manifest. Only the player can call the ferry home. */
export const reedRules:ModeRules={
  objectives:()=>stops.map((_,defIdx)=>({defIdx,owner:-1})),
  setup(m){
    rounds.delete(m);
    m.duration=Math.max(m.duration,period*2+boarding);
    m.unlimited[1-m.opts.playerTeam]=true;
  },
  spawnCost:(m,team)=>team===m.opts.playerTeam?1:0,
  canCapture:()=>false,
  tick(m){
    const round=load(m),p=m.player,docked=m.time%period<boarding;
    if(docked!==round.docked){
      round.docked=docked;
      m.radio(m.opts.playerTeam,null,[docked?'The ferry bell rings. Board at A.':'The ferry has left. Watch for the next lantern.'],{},true);
    }
    if(p.state!=='alive'||p.vehicle||round.home)return;
    for(let i=0;i<stops.length;i++){
      const s=stops[i];
      if(Math.hypot(p.pos.x-s.x,p.pos.z-s.z)>s.r)continue;
      if(i===0){
        if(docked&&round.found.size&&!remaining(round,m.time))round.home=true;
      }else if(!round.found.has(i)){
        round.found.add(i);
        if(i===3)round.departedAt=m.time;
        const line=i===1?'Salt has eaten the dates. The names are still legible.':i===2?'Dry supplies packed.':'The passengers have the ferryman’s notebook. They are crossing the boardwalk to A.';
        m.radio(m.opts.playerTeam,null,[line+' Return to A or search another stop.'],{},true);
        if(i!==2&&round.found.has(1)&&round.found.has(3)){
          m.radio(m.opts.playerTeam,null,['Two entries match. Someone on this crossing was expected here generations ago.'],{},true);
        }
      }
    }
  },
  verdict(m){
    const pt=m.opts.playerTeam;
    if(load(m).home)return {winner:pt,reason:'Ferry departed with '+manifest(m)};
    if(m.time>=m.duration||m.tickets[pt]<=0)return {winner:1-pt,reason:'Last crossing missed'};
    return null;
  },
  focus(m){
    const r=load(m);
    if(r.found.size)return stops[0];
    return m.player.pos.x<0?stops[1]:stops[3];
  },
  status(m){
    const phase=m.time%period,n=load(m).found.size;
    const walking=remaining(load(m),m.time);
    const target=walking?'Meet passengers at A · '+walking+' en route · '+n+'/3':n?('Return to A on foot · '+n+'/3'):'Search B, C or D on foot';
    return target+' · '+(phase<boarding?'Boards for '+Math.ceil(boarding-phase):'Ferry in '+Math.ceil(period-phase))+' s';
  },
  summary(m){
    const r=load(m);
    if(!r.home)return 'Recovered but left behind — '+manifest(m);
    return 'Brought home '+manifest(m)+(r.found.has(1)&&r.found.has(3)?' · Two names match the old register':'');
  },
};

export function reedlight(base:MapDef):MapDef{
  return {...base,id:'reedlight',name:'Reedlight Ferry',biome:'Black Marsh',size:500,
    description:'Extraction in Survival. Visit B, C or D on foot, then board the ferry at A. The ferryman returns every 90 seconds.',
    terrain:{seed:15017,base:1.3,amp:1.4,detail:.3,freq:.013,siteMin:1.4,siteMax:1.4,border:25,
      coast:{z0:69,z1:91},ponds:[{x:0,z:102,r:27,depth:2},{x:32,z:46,r:17,depth:1.3},
        {x:-32,z:48,r:17,depth:1.4},{x:-36,z:-24,r:13,depth:1},{x:30,z:-23,r:13,depth:1},
        {x:0,z:5,r:20,depth:1},{x:94,z:29,r:13,depth:1.2}]},
    palette:{grassA:0x53623e,grassB:0x435d43,dry:0x776447,forest:0x203b35,dirt:0x775f4b,dirtDark:0x412f2d,wet:0x375752,sand:0x686249},
    water:{color:0x20454b,opacity:.9},lighting:{sun:0xcce0ff,sky:0xaccfea,fog:1.29,exposure:1.27},
    weather:{time:'night',default:'fog',allowed:['fog','rain','clear','overcast'],precip:'rain'},
    hq:[{x:-206,z:0},{x:206,z:0}],objectives:stops.map(s=>({...s})),koth:0,
    roads:[[[-206,0],[-64,5],[-55,34],[0,70],[55,34],[65,7],[206,0]],[[-64,5],[-60,-49],[0,-56],[60,-49],[65,7]],[[-64,5],[-60,6],[60,6],[65,7]]],
    fields:[],trenches:[],vehicles:[],modes:['survival','conquest','sandbox'],
    props:[{k:'tower',x:-10,z:-54},{k:'crates',x:3,z:-60,s:3},{k:'boat',x:-16,z:99,yaw:.3},
      {k:'crates',x:-6,z:68,s:3},{k:'barrels',x:7,z:68,s:3},{k:'ruin',x:-72,z:15,w:9,d:7}],
    groves:stops.map(s=>({x:s.x,z:s.z,r:24,clear:true})),
    vegetation:{...base.vegetation,treeA:'dead',treeB:'broad',forest:.57,lone:.013,bushes:460,grass:3200,rocks:58,hay:false},
    buildings:{walls:[0x614c40,0x694234],roofs:[0x493538,0x432f34]}};
}

const wood=0x563729,oak=0x976544,tar=0x302939,cloth=0x963944;
const honey=new Color(1.75,.68,.15),wisp=new Color(.13,1.83,3.14);
const sides=[-1,1];
function lamp(a:GeoAcc,x:number,y:number,z:number){
  a.box(x,y,z,.32,.56,.32,honey).box(x,y+.33,z,.43,.13,.43,tar).box(x,y-.33,z,.43,.12,.43,tar);
  for(const s of sides)a.box(x+s*.15,y,z,.03,.58,.36,oak);
}

export function buildReedlight({acc,h}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn:DynamicWorld,group:Group){
  function solid(x:number,z:number,w:number,d:number,y:number,top:number){
    col.addBox(x,z,w/2,d/2,0,y,top,MAT_WOOD);
    nav.blockRect(x,z,w/2,d/2,0);
  }
  function hut(x:number,z:number,height:number,roof:number){
    const a=acc(x,z),y=Math.max(1.5,h(x,z)),e=y+height;
    solid(x,z,8,7,y-.44,e+1.45);
    a.box(x,y-.22,z,9,.45,8,wood).box(x,y+height/2,z,8,height,7,oak)
      .prim(UNIT.prism,x,e+1.44,z,10,3,9,roof).box(x,e+2.96,z,.25,.25,9.33,tar);
    a.box(x-2.4,e+1.8,z-.6,.87,3.6,.93,wood).box(x-2.4,e+3.63,z-.6,1.03,.27,1.14,tar);
    for(let j=0;j<9;j++){
      const v=z-4+j;
      for(const s of sides){
        const u=x+s*2.5;
        // Dark exposed rafters, ragged moss and patched shingles.
        limb(a,[x,e+2.95,v],[x+5.2*s,e-.15,v],.066,.1,wood);
        const moss=.22+1.06*hash2(x,j,s);
        a.prim(UNIT.ico,x+4.92*s,e-moss*.28,v,.6,moss,.94,j%2?0x536739:0x3c5637);
        if(j%3===1)a.box(u,e+1.58,v,1.14,.09,.83,0x6e4a43,0,0,-s*.54);
      }
    }
    for(const s of sides){
      for(let j=0;j<height;j+=.44){
        a.box(x+4*s,y+j,z,.055,.065,7,wood).box(x,y+j,z+s*3.5,8,.065,.055,wood);
      }
      a.box(x+s*4.01,y+1.8,z, .07,2.58,3.56,tar);
      for(const t of sides){
        a.box(x+s*4.09,y+1.8,z+t*.78,.11,2.12,1.34,honey)
         .box(x+s*4.13,y+1.8,z+t*.78,.15,.11,1.34,wood);
        a.box(x+s*4,y+height*.5,z+t*3.5,.34,height,.34,wood);
      }
      a.box(x,y+1.27,z+s*3.6,1.53,2.56,.14,tar)
        .box(x,y+1.25,z+s*3.71,1.28,2.34,.12,wood)
        .box(x+.4,y+1.22,z+s*3.83,.14,.14,.18,oak);
      a.box(x,y-.19,z+s*4.38,9.45,.37,1.09,oak);
      col.addBox(x,z+s*4.38,4.72,.54,0,y-.38,y,MAT_WOOD);
      for(const dx of [-3.8,0,3.8]){
        a.box(x+dx,(e-5)/2,z+s*3.5,.28,e+5,.34,wood);
        if(y>2)col.addBox(x+dx,z+s*3.5,.14,.17,0,-5,y,MAT_WOOD);
      }
      for(let j=0;j<height-1;j+=3){
        for(const dx of [-2,2]){
          a.box(x+dx,y+j+1.65,z+s*3.5,1.63,1.68,.2,tar)
            .box(x+dx,y+j+1.65,z+s*3.5,1.36,1.37,.22,honey)
            .box(x+dx,y+j+1.65,z+s*3.5,.09,1.37,.29,wood)
            .box(x+dx,y+j+1.65,z+s*3.5,1.36,.08,.29,wood);
        }
      }
      limb(a,[x,e+2.94,z+s*4.53],[x+5,e,z+s*4.53],.16,.16,oak);
      limb(a,[x,e+2.94,z+s*4.53],[x-5,e,z+s*4.53],.16,.16,oak);
      lamp(a,x+s*3.8,y+2.4,z+3.9);
    }
  }
  // Open customs arcades. Both approaches retain a continuous 3.5 m passage.
  function arcade(x:number,z:number){
    const a=acc(x,z),y=h(x,z),stone=[0x938675,0x827a71,0x78706c,0x746258];
    for(const side of sides){
      const v=z+side*3;
      for(let i=-1;i<=1;i++){
        const u=x+4.6*i;
        solid(u,v,1,1.23,y-2,y+5.9);
        for(let j=-3;j<10;j++){
          const d=j===5||j===9?1.36:1+hash2(i,j,side)*.1;
          a.box(u,y+j*.61+.29,v,d,.593,d+.2,stone[(j+i+4)%4],0,.05*Math.sin(j),0);
        }
        a.prim(UNIT.ico,u,y+5.99,v,1.54,.69,1.77,0x536a33);
        if(i===0)lamp(a,u,y+2.24,v+side*.81);
        if(i===1)continue;
        for(let k=0;k<13;k++){
          const t=(k+.5)*Math.PI/13;
          a.box(u+2.3-2.08*Math.cos(t),y+3.38+2.08*Math.sin(t),v,k===6?.99:.69,.515,1.24,stone[k%4],0,0,-t);
          const sag=hash2(i,k,side);
          a.prim(UNIT.ico,u+.25+k*.34,y+6.1,v,1.05,.5+sag*.4,1.46,0x465432);
          limb(a,[u+.25+k*.34,y+6.1,v+.72],[u+.36+k*.34,y+5.9-2*sag,v+.82],.12,.023,0x67874b);
        }
      }
      a.box(x,y+5.9,v,10,.51,1.13,stone[1]);
      a.box(x+side*4.6,y+5.85,z,.51,.55,6,wood);
      for(let k=0;k<5;k++){
        for(const dx of [-3.9,3.9])a.box(x+dx,y+6.48+k*.35,v,1.2-k*.18,.34,1,stone[k%4]);
        a.box(x,y+6.48+k*.35,v,5.2-k*.89,.34,.78,stone[(k+2)%4]);
      }
      a.prim(UNIT.cyl,x,y+7.04,v+side*.45,1.34,.25,1.34,wood,1.57)
       .prim(UNIT.cyl,x,y+7.04,v+side*.59,1.12,.11,1.12,0xc49b60,1.57);
      for(const dx of [-4.6,4.6]){
        const u=x+dx;
        a.box(u,y+3.27,v+side*.95,.15,.17,2.14,wood);
        lamp(a,u,y+2.84,v+side*1.87);
      }
    }
    for(let i=-8;i<9;i++)if(i!==3&&i!==6)
      a.box(x+i*.63,y+6.26,z,.6,.18,7.4+hash2(x,i),i%3?wood:oak,.05*Math.sin(i));
    col.addBox(x,z,5,3.5,0,y+5.6,y+6.35,MAT_WOOD);
    a.box(x,y+7.76,z,.14,3.12,.14,oak).box(x+.93,y+8.6,z,1.81,1.32,.07,cloth)
      .box(x+.88,y+8.6,z,.56,.56,.09,0xf4bd6a,0,0,.785);
  }
  hut(-64,-6,6.3,tar);hut(65,-4,3.4,cloth);
  arcade(14,66);arcade(-64,5);
  for(const s of sides){
    if(s<0)hut(14*s,66,3.4,cloth);
    hut(21*s,53,6.3,tar);
    hut(31*s,63,3.3,tar);
    hut(47*s,38,6.4,cloth);
  }
  // Reach the bell at the front of the village before the pier comes into view.
  const bellBase=acc(8,49),bellGeo=new GeoAcc();
  bellBase.box(8,10,49,5,.43,5,oak).prim(UNIT.prism,8,15.14,49,6.6,2.91,6.7,tar);
  for(const s of sides)for(const t of sides){
    const x=8+1.92*s,z=49+1.92*t;
    bellBase.box(x,5,z,.45,17.5,.45,wood);
    solid(x,z,.45,.45,-2,14);
    limb(bellBase,[x,2.2,z],[8-1.92*s,5.64,z],.21,.21,oak);
    limb(bellBase,[x,5.64,z],[x,9.85,49-1.92*t],.21,.21,oak);
    lamp(bellBase,x,11.14,z);
  }
  bellBase.box(8,13.67,49,5.98,.38,5.71,wood)
    .box(8,7.64,51.04,2.25,4.15,.15,cloth);
  for(const s of sides)limb(bellBase,[8,6.62,51.16],[8+.73*s,8.18,51.16],.14,.08,0xfbd680);
  bellGeo.prim(UNIT.cyl,0,-.73,0,.16,1.51,.16,oak)
    .prim(UNIT.dome,0,-1.24,0,1.25,1.53,1.25,0x9a5b28)
    .prim(UNIT.cyl,0,-1.49,0,1.3,.74,1.3,0xda8a39)
    .prim(UNIT.cyl,0,-1.94,0,1.7,.23,1.7,0xffbd60)
    .prim(UNIT.ico,0,-2.14,0,.41,.46,.41,wood);
  const bell=new Mesh(bellGeo.build(),worldMat);
  bell.position.set(8,13.6,49);group.add(bell);
  // Mangrove roots and trailing moss enclose the causeway. Alternate
  // larger and smaller crowns so moonlight reaches the landing.
  for(const s of sides)for(let i=0;i<23;i++){
    const z=83-i*7.8,x=s*(18+hash2(i,s)*37),a=acc(x,z);
    if((z>44&&Math.abs(x)<36)||Math.abs(z-6)<6)continue;
    const y=h(x,z),crown=y+18+hash2(i,s,11)*16;
    limb(a,[x,y-5,z],[x+3,crown,z],2.28,.64,0x342e37,7);
    solid(x,z,3.51,3.51,y-2,crown);
    for(let j=0;j<6;j++){
      const t=j*1.0472,dx=Math.sin(t),dz=Math.cos(t);
      limb(a,[x,y+5,z],[x+4*dx,y-1,z+4*dz],1.19,.31,wood);
      const p=x+3+9*dx,q=z+9*dz,v=crown-4*hash2(j,i);
      limb(a,[x+1.5,crown-8,z],[p,v,q],.75,.24,0x392d33);
      a.prim(UNIT.ico,p,v,q,18,6,17,j%2?0x1e423c:0x2a5241);
      for(let k=0;k<5;k++){
        const u=p+4*Math.sin(k),w=q+5*Math.cos(k);
        limb(a,[u,v,w],[u+.41,v-4-6*hash2(k,j),w],.47,.01,0x3d5032);
      }
    }
  }
  // Boardwalk across the flooded centre and down to the landing.
  for(let i=0;i<282;i++){
    const z=-47+i*.45,w=z>62?7:3.4,a=acc(0,z);
    a.box(0,1.45,z,w,.18,.434,i%3?oak:0x80513a);
    if(i%10===0)for(const s of sides){
      const x=s*(w/2+.08);
      a.prim(UNIT.cyl,x,-.12,z,.37,5.3,.37,wood).prim(UNIT.cyl,x,2.27,z,.39,.18,.39,oak);
      col.addBox(x,z,.18,.18,0,-2,2.55,MAT_WOOD);
      if(i%30===0)lamp(a,x,2.95,z);
    }
  }
  col.addBox(0,8,1.7,55.2,0,1.32,1.54,MAT_WOOD);
  col.addBox(0,70,3.5,9.65,0,1.32,1.54,MAT_WOOD);
  // Customs causeway. Two shallow humps clear the reed pools while the
  // central intersection drops back to the old ferry path.
  for(const s of sides){
    const height=bridgeHeight;
    for(let i=0;i<100;i++){
      const x=2+i*.59,u=x*s,y=height(x),z=6,a=acc(u,z);
      a.box(u,y-.11,z,.583,.22,3.37,i%3?oak:wood);
      col.addBox(u,z,.295,1.685,0,y-.22,y,MAT_WOOD);
      for(const side of sides){
        const v=z+side*1.54;
        a.box(u,y-.35,v,.599,.32,.24,wood);
        if(i%6)continue;
        a.prim(UNIT.cyl,u,(y-1)/2,v,.34,y+3.3,.34,wood)
          .prim(UNIT.cyl,u,y+1.19,v,.43,.17,.43,oak);
        solid(u,v,.34,.34,-2,y+1.25);
        if(i%18===0)lamp(a,u,y+1.71,v);
        if(i<94){
          const q=u+3.54*s,t=height(x+3.54);
          limb(a,[u,y+.97,v],[q,t+.97,v],.058,.058,0xbba579);
          limb(a,[u,y-1.82,v],[q,t-.31,v],.14,.14,wood);
        }
        if(i%24===12){
          a.box(u,y-.44,v+side*.26,1.69,2.61,.11,cloth)
           .box(u,y-.38,v+side*.26,.81,.81,.16,0xe89650,0,0,.785);
        }
      }
    }
  }
  // Wattle lean-to shelters on the banks, with bundled reeds drying above the water.
  for(const s of sides){
    const x=s*15,z=73,a=acc(x,z);
    a.box(x,1.28,z,8,.52,4.9,wood);
    col.addBox(x,z,4,2.45,0,1.02,1.54,MAT_WOOD);
    for(let j=-7;j<=7;j++){
      const q=x+j*.56;
      a.box(q,4.96,z,.554,.25,6,j%3?0x926940:0xb4894a,.24)
       .box(q,4.13,z+2.83,.55,.59+hash2(j,s)*.48,.24,0x92733c);
      if(j%2===0)a.prim(UNIT.cyl,q,2.03,z-1.38,.91,.99,.91,oak)
        .prim(UNIT.cyl,q,2.21,z-1.38,.94,.11,.94,tar);
    }
    for(const p of sides){
      const u=x+3.76*p;
      for(const d of sides){
        const v=z+2.1*d;
        a.box(u,1.58,v,.24,6.47-d,.24,wood);
        solid(u,v,.24,.24,-2,4.81-d*.5);
        limb(a,[u,3.27,v],[u-1.14*p,4.8-.51*d,v],.087,.087,oak);
      }
      lamp(a,u-p*.43,3.67,z+2.09);
    }
    for(let j=0;j<12;j++)limb(a,[x-3.5+j*.63,4.18,z+2.19],[x-3.37+j*.63,3.18+.43*hash2(j,8),z+2.24],.087,.14,0x718747);
    a.box(x,4.22,z+2.19,8,.19,.21,wood);
  }
  const pier=acc(0,71);
  // Two bank approaches converge behind the net shed. Landing ladders at
  // both ends reach below water so swimmers can board during the short stop.
  for(const s of sides){
    for(let i=0;i<36;i++){
      const x=s*(3.71+i*.43),z=76.43;
      pier.box(x,1.43,z,.418,.22,2.65,i%3?oak:wood);
      if(i%7===0){
        pier.prim(UNIT.cyl,x,.11,z+1.21,.29,4.87,.29,wood);
        for(let j=0;j<4;j++)pier.prim(UNIT.cyl,x,2.21+j*.066,z+1.21,.37,.06,.37,0xd4a970);
        if(i<30)limb(pier,[x,2.23,z+1.21],[x+3.01*s,2.23,z+1.21],.067,.067,oak);
        col.addBox(x,z+1.21,.15,.15,0,-2.3,2.55,MAT_WOOD);
      }
    }
    col.addBox(11.235*s,76.43,7.74,1.325,0,1.32,1.54,MAT_WOOD);
    for(let j=0;j<9;j++){
      const x=s*17.5,z=78.03+j*.55,y=1.54-(j+1)*.22;
      pier.box(x,y-.12,z,2.79,.24,.542,j%2?oak:wood);
      col.addBox(x,z,1.39,.275,0,y-.24,y,MAT_WOOD);
    }
    for(const d of sides)limb(pier,[17.5*s+1.21*d,1.2,77.51],[17.5*s+1.21*d,-.81,82.99],.19,.19,wood);
  }
  // Fishers hang their nets across the sides, leaving a clear boarding lane.
  for(const s of sides){
    const x=s*3.07;
    for(let j=0;j<11;j++){
      const z=67+.6*j;
      limb(pier,[x,5.39,z],[x,3.36+Math.abs(j-5)*.17,z],.032,.032,0xb89469);
      if(j<10)for(let k=0;k<5;k++){
        limb(pier,[x,3.36+.29*k+Math.abs(j-5)*.17,z],[x,3.36+.29*k+Math.abs(j-4)*.17,z+.6],.023,.023,0xb89469);
      }
    }
    for(let i=0;i<17;i++){
      const u=s*(5.8+hash2(i,s)*5.2),v=74+hash2(s,i,19)*16,a=acc(u,v);
      for(let j=0;j<7;j++){
        const t=j*2.3,p=u+Math.cos(t),q=v+Math.sin(t),height=1.28*hash2(i,j)+.51;
        limb(a,[p,-.4,q],[p+.62*Math.cos(t),height,q+.52*Math.sin(t)],.108,.005,0x81904b);
      }
      a.prim(UNIT.cyl,u,.037,v,1.14,.064,.97,0x4a784c);
      if(i%4===0)a.prim(UNIT.ico,u,.27,v,.58,.43,.49,wisp);
    }
    const x0=s*8,z0=78;
    pier.prim(UNIT.cyl,x0,-.78,z0,.76,6.7,.76,wood)
      .box(x0,2.44,z0,2.6,.23,.26,oak).box(x0+s*.82,1.74,z0,.12,1.54,.11,tar);
    lamp(pier,x0+s*.82,1.32,z0);
    col.addBox(x0,z0,.38,.38,0,-4,2.6,MAT_WOOD);
  }
  for(const s of sides){
    for(let j=0;j<8;j++){
      const z=71+j*1.1;
      limb(pier,[3.45*s,2.33+.13*Math.cos(j*1.5),z],[3.45*s,2.33+.13*Math.cos((j+1)*1.5),z+1.1],.066,.066,oak);
      if(j%4===0)pier.box(3.45*s,.66,z,.4,4.1,.4,wood);
    }
    for(let j=0;j<3;j++){
      const x=2.45*s,z=75+j*1.07;
      pier.box(x,2,z,.91,.89,.91,oak).box(x,2,z,.98,.12,1,wood);
      solid(x,z,.92,.91,1.52,2.45);
    }
  }
  for(const x of [-3,3])for(const z of [67,73]){
    pier.box(x,3,z,.31,5.4,.31,wood).box(x,5.33,z,.61,.25,.61,oak);
    solid(x,z,.31,.31,.3,5.6);
    lamp(pier,x*.85,4.99,z);
  }
  pier.prim(UNIT.prism,0,6.6,70,8.55,2.1,8.2,cloth).box(0,5.58,70,8.6,.24,8.38,wood);
  for(const side of sides){
    const v=70+side*4.25;
    pier.box(0,5.02,v,1.93,1.68,.08,cloth).box(0,5.05,v+side*.07,.67,.67,.1,0xffc156,0,0,Math.PI/4);
    for(const t of sides){
      limb(pier,[0,7.64,v],[4.42*t,5.5,v],.12,.16,oak);
      limb(pier,[3*t,4.2,70+3*side],[1.52*t,5.57,70+3*side],.11,.15,oak);
    }
  }
  for(let i=0;i<1300;i++){
    const x=hash2(i,3)*200-100,z=hash2(i,7)*168-60,y=h(x,z);
    if(y>1.25||y<-.84||Math.abs(x)<4)continue;
    const a=acc(x,z);
    for(let j=0;j<8;j++){
      const u=x+Math.sin(j),v=z+Math.cos(j);
      limb(a,[u,y-.6,v],[u+.43*Math.sin(j),y+1.25+hash2(i,j),v+.22],.065,.008,j%2?0x777f35:0x536031);
    }
    if(i%4===0)a.prim(UNIT.ico,x,y+2.35,z,.25,.43,.25,wisp);
  }
  // A moving ferry beyond the boarding edge. The landing itself stays fixed.
  for(const s of sides){
    for(let j=0;j<54;j++){
      const x=s*(6+hash2(j,s)*13),z=81+hash2(s,j,13)*10;
      if(h(x,z)>.05)continue;
      const a=acc(x,z),r=.28+hash2(j,6)*.77;
      a.prim(UNIT.cyl,x,.06,z,r,.045,r*.8,j%2?0x84a845:0x5a872e);
      if(j%5===0)for(let k=0;k<6;k++)
        a.prim(UNIT.ico,x+.13*Math.sin(k),.18,z+.13*Math.cos(k),.12,.23,.13,0xf3cfb0);
    }
    for(let i=0;i<4;i++){
      const x=s*(5+i*.54),z=84+i*.31;
      const y=1.64+hash2(i,s)*1.7;
      pier.prim(UNIT.cyl,x,y/2-1,z,.41,y+2,.41,wood)
        .prim(UNIT.cyl,x,y,z,.42,.06,.42,oak);
      for(let j=0;j<4;j++)pier.prim(UNIT.cyl,x,y-.29-j*.085,z,.46,.064,.46,0xd3b175);
      col.addBox(x,z,.21,.21,0,-4,y,MAT_WOOD);
      if(i===3)lamp(pier,x,y+.41,z);
    }
  }
  const hull=new GeoAcc();
  for(const s of sides){
    for(let j=0;j<6;j++){
      const u=s*(4.21+j*.28),w=3.31-j*.48;
      hull.box(u,.43+j*.11,0,.31,.84,w,wood)
        .box(u,.89+j*.11,0,.34,.11,w+.06,oak);
      for(const d of sides)limb(hull,[u,.99+j*.11,d*w*.51],[u+.28*s,1.1+j*.11,d*(w-.48)*.51],.066,.066,0xc39456);
    }
    hull.box(s*5.56,1.67,0,.16,1.18,.16,wood);
    lamp(hull,s*5.56,2.26,0);
  }
  hull.box(0,.35,0,8,.86,3.35,wood).box(0,.83,0,8.27,.21,3.43,oak)
    .prim(UNIT.prism,0,3.24,0,5,1.1,3.6,tar).box(0,2.72,0,5.28,.14,3.8,wood);
  for(const s of sides){
    for(let j=-4;j<=4;j++){
      hull.box(j,1.39,1.64*s,.12,.83,.12,oak);
      if(j%2===0)hull.box(j,1.78,1.64*s,.19,.15,.19,0xdfaa60);
    }
    hull.box(0,1.72,1.64*s,8.27,.11,.14,oak).box(0,.61,s*1.7,8.21,.16,.12,0xb98b43);
    for(let i=0;i<3;i++)hull.box(0,.25+i*.16,s*1.71,8.29,.069,.07,tar);
    hull.box(0,1.07,s*1.65,8.51,.31,.18,wood).box(s*4.13,.68,0,1,.78,3.31,wood,0,0,s*.41);
    for(const t of sides){
      hull.box(s*2,1.77,t*1.42,.16,2,.16,oak);
      lamp(hull,s*1.67,2.25,t*1.44);
    }
  }
  hull.box(3,2.6,0,.13,4,.13,oak).box(3.64,3.96,0,1.21,.93,.08,cloth);
  for(const side of sides){
    hull.box(0,1.07,side*.95,6.72,.26,.58,oak);
    hull.box(2.24*side,2.66,0,.27,.26,4.95,oak);
    lamp(hull,2.24*side,2.24,2.31);
    lamp(hull,2.24*side,2.24,-2.31);
    for(let j=-4;j<=4;j++)hull.box(j*.62,3.34,.93*side,.66,.11,2.17,j%2?cloth:0x672832,.52*side);
    hull.prim(UNIT.cyl,3.83*side,1.35,0,.87,.83,.87,oak)
      .prim(UNIT.cyl,3.83*side,1.55,0,.89,.11,.89,tar);
  }
  const ferry=new Mesh(hull.build(),worldMat);
  const bulbs=new GeoAcc();
  for(const s of sides)for(const t of sides){
    bulbs.box(2.24*s,2.24,t*2.31,.339,.56,.355,new Color(7,2.75,.48));
    bulbs.box(3.82*s,1.88,t*1.36,.23,.43,.23,new Color(4,1.65,.32));
    hull.box(3.82*s,1.55,t*1.36,.14,.84,.14,oak)
      .box(3.82*s,2.13,t*1.36,.34,.11,.34,wood);
    bulbs.box(1.67*s,2.25,t*1.44,.31,.52,.34,honey);
  }
  ferry.add(new Mesh(bulbs.build(),new MeshBasicNodeMaterial({vertexColors:true})));
  group.add(ferry);
  // Cloaked otters with travelling packs. Feet swing around the hip joint.
  const passengers=[0,1].map(i=>{
    const root=new Group(),body=new GeoAcc(),fur=i?0x7b4634:0x996039,coat=i?cloth:0x296461;
    const cream=0xf6cf90;
    body.prim(UNIT.ico1,0,.94,0,.61,.94,.45,coat)
      .prim(UNIT.ico1,0,1.53,.04,.57,.53,.51,fur)
      .prim(UNIT.ico1,0,1.46,.23,.4,.24,.22,cream)
      .prim(UNIT.ico1,0,1.51,.336,.109,.075,.071,tar)
      .prim(UNIT.cyl,0,1.28,0,.61,.125,.53,cream)
      .box(0,.99,-.25,.47,.59,.25,wood)
      .prim(UNIT.cyl,0,1.23,-.33,.21,.66,.21,oak,0,0,Math.PI/2);
    const legs=sides.map(s=>{
      body.prim(UNIT.ico1,.21*s,1.716,.02,.163,.171,.14,fur)
        .prim(UNIT.ico1,.122*s,1.581,.258,.057,.072,.063,tar)
        .prim(UNIT.ico1,.273*s,1.04,.08,.215,.51,.23,coat,-.44)
        .prim(UNIT.ico1,.259*s,.86,.2,.17,.18,.19,fur);
      const g=new GeoAcc();
      g.prim(UNIT.cyl,0,-.25,0,.185,.53,.21,wood)
        .prim(UNIT.ico1,0,-.51,.059,.22,.2,.35,tar);
      const leg=new Mesh(g.build(),worldMat);
      leg.position.set(.127*s,.61,0);root.add(leg);
      return leg;
    });
    root.add(new Mesh(body.build(),worldMat));
    root.userData.scriptedVisibility=true;
    group.add(root);
    return {root,legs};
  });
  const animate=(seconds:number,m?:Match|null)=>{
    const state=m?.mode===reedRules?load(m):undefined;
    for(const [i,{root,legs}] of passengers.entries()){
      root.visible=!!state&&!state.home;
      if(!root.visible)continue;
      const elapsed=state?.departedAt===undefined?0:seconds-state.departedAt;
      const p=reedPassenger(elapsed,i),stride=elapsed>0&&!p.arrived?Math.sin(elapsed*10+i):0;
      root.position.set(p.x,p.y+.04*Math.abs(stride),p.z);
      root.rotation.y=p.heading;
      legs[0].rotation.x=.59*stride;legs[1].rotation.x=-.59*stride;
    }
    const t=seconds%period;
    bell.rotation.z=Math.sin(6*seconds)*.67*Math.max(0,1-Math.min(t,Math.abs(t-boarding))/4);
    const travel=Math.max(0,seconds%period-boarding)/(period-boarding);
    ferry.position.set(0,.15+.09*Math.sin(seconds*1.3),81.8+117*Math.sin(Math.PI*travel)**2);
    ferry.rotation.z=.018*Math.sin(seconds*1.78);
  };
  animate(0);
  return animate;
}
