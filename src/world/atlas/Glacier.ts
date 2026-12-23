import { AdditiveBlending, Color, Mesh, MeshBasicNodeMaterial, DoubleSide, type Group } from 'three/webgpu';
import type { Match } from '../../sim/Match';
import type { ModeRules } from '../../sim/Modes';
import type { Weather } from '../../config';
import type { MapDef } from '../MapDef';
import type { ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import type { NavGrid } from '../NavGrid';
import type { WonderSite } from '../Wonders';
import { worldMat } from '../../render/Look';
import { loft, quad, type V3 } from '../../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../Geo';
import { HQ } from '../Layout';

const stations:[string,number,number,string][]=[
  ['Survey Base',-399,14,'A field journal marks three missing surveyors.'],
  ['The White Ribs',-200,-24,'The sample carries parallel scores too regular for a glacier.'],
  ['Glass Canyon',0,28,'A surveyor scratched a star chart into the ice.'],
  ['Buried Observatory',172,55,'The lens points below the glacier.'],
  ['The Silent Heart',377,8,'A second pulse appears on the sounding trace.'],
];

import { trail } from './GlacierTerrain';
export function glacier(base:MapDef):MapDef{
  return {...base,id:'glacier',name:'White Rib Glacier',size:1500,biome:'Frostreach',season:'Winter',
    description:'Survey the five amber markers, then bring the records home. Rest by survey lamps during whiteouts.',
    modes:['survival','sandbox'],vehicles:[],hq:[{x:-488,z:14},{x:466,z:8}],
    terrain:{seed:5831,base:12,amp:9,detail:.61,freq:.004,border:187,siteMin:12,siteMax:12,
      hills:Array.from({length:21},(_,i)=>({x:-625+61*i,z:(i%2?1:-1)*(220+42*Math.cos(i)),r:75,h:48+24*Math.sin(i*2)})),
      ponds:[{x:-298,z:98,r:47,depth:4},{x:101,z:-46,r:44,depth:4}]},
    palette:{...base.palette,grassA:0xe5f3ff,grassB:0xc0ddee,dirt:0xa1c7dc,dirtDark:0x6c97b2,rock:0x4a91b8,wet:0x2786a7},
    lighting:{sun:0xffaf78,sky:0xc1e6ff,snow:.83,fog:2.34,exposure:1.055},
    weather:{allowed:['clear','fog','rain','overcast'],default:'clear',time:'sunset',precip:'snow'},
    vegetation:{...base.vegetation,forest:1.2,lone:0,grass:0,bushes:0,rocks:90},
    objectives:stations.map(([name,x,z],i)=>({name,id:'ABCDE'[i],x,z,r:13,site:'court'})),koth:2,
    roads:[[[-488,14],...stations.map(([,x,z])=>[x,z]),[466,8]]],
    groves:stations.map(([,x,z])=>({x,z,r:39,clear:true})),trenches:[],fields:[],
    props:stations.flatMap(([,x,z])=>[{k:'crates',x:x-11,z:z-8,s:3}]),
  };
}

// Halfway shelters offer a shorter, sheltered return route after the fifth reading.
const refuges=[[-306,-6],[-103,2],[86,42],[270,32]];
interface Survey {route:number[]; leg:number; hold:number; warmth:number; weather:Weather}
const surveys=new WeakMap<Match,Survey>();
export function survey(m:Match){
  let s=surveys.get(m);
  if(!s){
    const route=HQ[m.opts.playerTeam].x<0?[0,1,2,3,4,0]:[4,3,2,1,0,4];
    s={route,leg:0,hold:0,warmth:100,weather:m.battle.weather};
    surveys.set(m,s);
  }
  return s;
}
export const glacierRules:ModeRules={
  objectives:()=>stations.map((_,defIdx)=>({defIdx,owner:-1})),
  setup(m){survey(m);},
  canCapture:()=>false,
  spawnCost:()=>0,
  focus(m){const s=survey(m);return m.objectives[s.route[s.leg]]?.def??null;},
  tick(m,dt){
    const s=survey(m),p=m.player;
    if(p.state!=='alive'||s.leg>=s.route.length)return;
    const phase=m.time%110, weather:Weather=phase>93?'fog':phase>70?'rain':s.weather;
    if(m.battle.weather!==weather){
      m.battle.weather=weather;
      m.ev.emit('weatherChange',weather);
      if(weather==='rain')m.notice('Snow closing in. Crouch to conserve warmth or rest by a lamp.');
    }
    const {x,z}=p.pos;
    const near=(i:number)=>Math.hypot(x-stations[i][1],z-stations[i][2])<10;
    const rest=refuges.some(([X,Z])=>Math.hypot(x-X,z-Z)<8);
    const inside=rest||s.route.some(near)||Math.hypot(x-HQ[p.team].x,z-HQ[p.team].z)<30;
    const previous=s.warmth;
    if(rest&&previous<70&&previous+9*dt>=70)m.notice('Shelter fire restored your warmth.');
    s.warmth=Math.min(100,Math.max(0,s.warmth+dt*(inside?9:weather==='rain'||weather==='fog'?(p.crouch?-.8:-1.7):-.94)));
    if(previous>30&&s.warmth<=30)m.notice('Exposure rising. Stay near a survey lamp to warm up.');
    const idx=s.route[s.leg];
    s.hold=near(idx)?s.hold+dt:0;
    if(s.hold>=3){
      m.objectives[idx].owner=p.team;
      s.hold=0;
      s.leg++;
      m.notice(s.leg===s.route.length?'Expedition returned':stations[idx][3],true);
    }
  },
  verdict(m){
    const s=survey(m);
    if(s.leg===s.route.length)return {winner:m.opts.playerTeam,reason:'Survey returned with five records'};
    if(s.warmth<=0||m.time>=m.duration)return {winner:1-m.opts.playerTeam,reason:s.warmth<=0?'Exposure forced a retreat':'Expedition recalled'};
    return null;
  },
  status(m){
    const s=survey(m),idx=s.route[s.leg];
    if(idx===undefined)return 'Survey complete';
    const [name,x,z]=stations[idx];
    const action=s.hold?'Survey '+Math.ceil(3-s.hold)+'s':Math.round(Math.hypot(x-m.player.pos.x,z-m.player.pos.z))+' m';
    return 'Warmth '+Math.ceil(s.warmth)+'% · '+(s.leg===5?'Return to ':'')+'ABCDE'[idx]+' '+name+' · '+action;
  },
  summary(m){return Math.min(5,survey(m).leg)+' of 5 records surveyed';},
};

const cream=0xd0bfaf,blue=0x3381a4,teal=0x4ebed1,ice=0xa9ebff,snow=0xf0f7ff,indigo=0x36486b;
const bronze=0x965431,gold=0xe8b45e,red=0x9c3444,stone=0x698099,beam=0x563a33;
const lamp=new Color(3.4,1.65,.3),sides=[-1,1],pi=Math.PI;

export function buildGlacier({acc,h,smoke}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,dyn:DynamicWorld,group:Group){  // Elliptic sections contract to the glacial tips. Keep the first few
  // metres vertical around the contact footprint so players can walk up.
  for(let j=0;j<12;j++){
    const x=-304+83*j,z=-104+10*Math.cos(j*1.8),a=acc(x,z),y=h(x,z);
    const H=143-6*j+13*Math.sin(j*.8),R=H*.85;
    const rings:V3[][]=[];
    for(let n=0;n<=44;n++){
      const t=n/44,angle=pi*.48*t,r=(1-t*.97)**.73*(21-j*.51);
      const ring:V3[]=[];
      for(let k=0;k<36;k++){
        const u=k*2*pi/36,ridge=1+.036*Math.cos(9*u+2.8*t)+.012*Math.sin(31*t+u*4);
        const d=r*ridge*Math.sin(u);
        ring.push([x+11*t+r*ridge*.71*Math.cos(u),y-12+H*Math.sin(angle)-d*Math.sin(angle),z+R*(1-Math.cos(angle))+d*Math.cos(angle)]);
      }
      rings.push(ring);
    }
    loft(a,rings,(p,n)=>p.y<y+19?ice:n.y<-.3?0xc1cfe3:n.x<-.3?0xffebda:snow,{capEnd:true});
    for(let i=0;i<17;i++){
      const k=13+Math.floor(i*1.48),u=rings[k][4],L=3+10*(.51+.49*Math.sin(i*5.18));
      a.prim(UNIT.cone,u[0]-i%3*1.3,u[1]-L*.5+1,u[2]-i%3,1.23+L*.12,L,2.31,ice,pi,0,.07);
    }
    col.addBox(x,z,14,20,0,y-12,y+42);
    nav.blockRect(x,z,14,20,0);
    for(let k=0;k<12;k++){
      const t=k*pi/6,X=x+23*Math.cos(t),Z=z+24*Math.sin(t),Y=h(X,Z),height=22+15*Math.cos(k*7.7);
      a.prim(UNIT.ico,X,Y+height*.28,Z,16,height+18,19,k%3?teal:ice,0,t,.23);
      col.addCyl(X,Z,6,Y-4,Y+height*.8,0);
      nav.blockRect(X,Z,6,6,0);
    }
  }
  function pier(x:number,z:number,H:number,w:number){
    const y=h(x,z),a=acc(x,z);
    a.box(x,y+H/2-2,z,w,H+4,w,stone)
      .box(x,y+H,z,w+1.2,.72,w+1.2,bronze)
      .box(x,y+H+.5,z,w+1.3,.42,w+1.3,snow);
    for(const s of sides){
      a.box(x,y+H*.62,z+s*w/2,w*.68,H*.62,.16,red)
        .box(x,y+H*.57,z+s*(w/2+.14),w*.35,w*.35,.2,gold,0,0,pi/4);
    }
    col.addBox(x,z,w/2,w/2,0,y-4,y+H+.6);
    nav.blockRect(x,z,w/2,w/2,0);
  }
  // Ruined marker arches alternate with icefalls where the shelf breaks.
  const baseRock=0x49627b;
  function shelf(x:number,z:number,H:number,w:number){
    const a=acc(x,z),y=h(x,z);
    a.prim(UNIT.cyl6,x,y+H*.42,z,w*1.55,H*1.42,w*1.69,baseRock,0,.4)
      .prim(UNIT.ico,x,y+H,z,w*1.58,H*.47,w*1.77,snow,0,.41);
    for(let i=0;i<6;i++){
      const px=x+w*.56*Math.cos(i),pz=z+w*.56*Math.sin(i),Y=h(px,pz),d=H*(.46+.22*Math.sin(x+i*3));
      a.prim(UNIT.ico,px,Y+d*.44,pz,w*.74,d*2,w*.72,i%2?blue:stone,0,i,.25)
        .prim(UNIT.ico,px,Y+d*1.18,pz,w*.58,d*.61,w*.63,snow,0,i);
    }
    col.addCyl(x,z,w*.81,y-H*.38,y+H*1.2,0);
    nav.blockRect(x,z,w*.79,w*.79,0);
  }
  for(let i=0;i<21;i++){
    const x=-386+30*i,z=-66+12*Math.sin(i*.6);
    const H=14+8*Math.sin(i*1.28);
    if(i<4||i>9)shelf(x,z,H,13);
    if(i%2===0||i>9)shelf(x+17,z-42,H*1.76,21);
    if(i<12&&i%2===0)shelf(x,94+27*Math.cos(i*3),H*1.41,23);
    if(i<4||i>9){
      const a=acc(x,z),Y=h(x,z);
      for(let k=0;k<12;k++){
        const X=x-5+k*.83;
        a.prim(UNIT.cyl6,X,Y+H*.45,z+10,.92,H*1.23,1.5,k%3?ice:teal,.036,0,.023*Math.sin(k))
          .prim(UNIT.ico,X,Y+.61,z+10,4,3,5,snow);
      }
    }
  }
  for(const [x,z,H] of [[-360,-42,28],[-254,-36,14],[-288,70,23],[-98,78,16]]){
    const a=acc(x,z),Y=h(x,z)+H;
    for(let j=-2;j<=2;j++){
      const Z=z+10*j;
      const floor=h(x,Z)-5;
      a.box(x,(floor+Y)/2,Z,4,Y-floor,3.41,stone)
        .box(x,Y,Z,4.2,1,3.89,cream)
        .box(x,Y+3,Z,3.6,6.1,3.15,stone)
        .box(x,Y+6,Z,4.13,.38,4.1,snow);
      if(j%2===0)a.box(x-2.09,Y-2,Z,.26,12,2.8,red)
        .box(x-2.25,Y-2,Z,.29,1.46,1.46,gold,pi/4);
      col.addBox(x,Z,2,1.71,0,floor,Y+6);
      nav.blockRect(x,Z,2,1.71,0);
      for(const s of sides){
        for(let k=0;k<5;k++){
          const L=floor+(Y-floor)*k/5;
          a.box(x,L,Z,4.21,.34,3.62,baseRock)
            .box(x+s*2.06,L+.17,Z,.26,.09,3.63,cream);
        }
        a.box(x-2.11,Y-2,Z+s*1.51,.22,12,.17,bronze);
      }
      a.box(x,Y+6.63,Z,3,1.07,1.66,stone).box(x,Y+7.24,Z,3.2,.18,1.87,snow);
      if(j>1)continue;
      for(let k=0;k<11;k++){
        const t=(k+.5)*pi/11;
        a.box(x,Y+4.4*Math.sin(t),Z+5+4.4*Math.cos(t),3.81,1.41,1.65,k%3?stone:cream,-t);
      }
      a.box(x,Y+5.3,Z+5,3.6,1.12,8.3,stone).box(x,Y+6,Z+5,3.85,.36,8.43,snow);
      col.addBox(x,Z+5,1.85,5,0,Y+3.9,Y+6.2);
    }
    if(z===70){
      a.prim(UNIT.cyl16,x,Y+6.67,z,20,1.27,20,gold)
        .prim(UNIT.dome,x,Y+7.2,z,17,17,17,teal)
        .prim(UNIT.cone,x,Y+17,z,1.38,4,1.38,gold);
      for(let k=0;k<16;k++){
        const t=k*pi/8;
        a.box(x+8.25*Math.cos(t),Y+8.3,z+8.25*Math.sin(t),.27,2.3,.27,bronze);
      }
    }
  }
  // Packed snow along the pegged plank crossing gives the first party
  // a sightline to the survey flags and the lower observatory.
  for(let i=0;i<192;i++){
    const x=-420+i*.74,z=trail(x),a=acc(x,z),Y=h(x,z);
    a.box(x,Y+.26,z,.74,.29,5.81,i%3?0x946143:beam,0,.189,Math.atan((h(x+.37,trail(x+.37))-h(x-.37,trail(x-.37)))/.74))
      .box(x,Y+.44,z+2.56,.72,.066,.76,snow,0,.189);
    for(const s of sides){
      a.prim(UNIT.cyl6,x,Y+.415,z+s*2.09,.13,.05,.13,baseRock)
        .box(x-.14,Y+.42,z+s*1.7,.037,.014,1.1+.82*Math.sin(i*2),bronze,0,.189);
      if(i%3===0)a.prim(UNIT.ico,x,Y+.46,z+s*2.5,1.2,.21,1.5,snow,0,i);
    }
    if(i%6!==0)continue;
    for(const s of sides){
      const Z=z+s*2.67,Y=h(x,Z);
      a.prim(UNIT.cyl6,x,Y+.75,Z,.23,2.41,.23,beam)
        .prim(UNIT.cyl,x,Y+1.68,Z,.29,.23,.29,gold);
      if(i%18===0)a.prim(UNIT.cyl,x,Y+2.12,Z,.33,.54,.33,lamp)
        .prim(UNIT.cone,x,Y+2.5,Z,.56,.29,.56,bronze);
      if(i<186){
        const next=h(x+4.44,Z-.85);
        for(let k=0;k<4;k++){
          const u=(k+.5)/4;
          a.box(x+u*4.44,Y+(next-Y)*u+1.52-.91*u*(1-u),Z-.85*u,1.2,.09,.09,bronze,0,.19,(next-Y-.91*(1-2*u))/4.44);
        }
      }
    }
  }
  for(const s of sides){
    const x=-407,z=14+s*6,a=acc(x,z),Y=h(x,z);
    for(let i=0;i<4;i++){
      const X=x+i*1.12;
      a.box(X,Y+.59,z,1.05,1.18,1.36,beam);
      for(const c of sides)a.box(X+c*.32,Y+.59,z,.11,1.23,1.4,bronze);
    }
    col.addBox(x+1.65,z,2.21,.69,0,Y,Y+1.23);
    nav.blockRect(x+1.65,z,2.21,.69,0);
    a.prim(UNIT.cyl,x,Y+1.39,z,.84,.48,.84,gold)
      .prim(UNIT.cyl,x,Y+1.61,z,.63,.67,.63,lamp)
      .prim(UNIT.cone,x,Y+2.13,z,.95,.52,.95,beam)
      .box(x+2,Y+3.35,z,.16,6.72,.16,bronze)
      .box(x+2,Y+5.74,z+s*1.82,.12,1.84,3.72,red)
      .box(x+1.89,Y+5.74,z+s*1.82,.14,.97,.97,gold,pi/4);
  }

  // Ice galleries. The last two stations sit beneath continuous ice shelves.
  for(const i of [2,3,4]){
    const [,x,z]=stations[i],y=h(x,z),a=acc(x,z);
    const H=i===4?25:i===3?19:28;
    for(const s of sides)for(let j=-6;j<=6;j++){
      const X=x+j*5,Z=z+s*(14+1.5*Math.sin(j)),height=H+7+3*Math.cos(j*1.35);
      a.prim(UNIT.cyl6,X,y+height/2-2,Z,9,height+4,8,j%3?blue:teal)
        .prim(UNIT.ico,X,y+height-1,Z,12,9,11,snow);
      col.addBox(X,Z,3.5,3.7,0,y-4,y+height);
      nav.blockRect(X,Z,3.5,3.7,0);
      if(i>2){
        const len=3+2*Math.cos(5*j+s);
        a.prim(UNIT.cone,X,y+H-len*.5,z+s*9,2,len+.5,2,ice,pi);
      }
    }
    if(i>2){
      a.box(x,y+H+3,z,63,6,26,blue);
      col.addBox(x,z,31.5,13,0,y+H,y+H+6);
      for(let j=-5;j<=5;j++){
        a.prim(UNIT.ico,x+j*5,y+H+5,z,16,11,31,j%2?snow:ice);
      }
    }
    if(i===4){
      // A sealed form suspended in the luminous ice. Leave its origin open.
      a.prim(UNIT.ico,x,y+14,z,10,17,10,indigo,0,.3)
        .prim(UNIT.ico,x,y+14,z,13,7,12,lamp,0,.44)
        .prim(UNIT.ico,x,y+21,z,17,11,14,teal);
      col.addBox(x,z,6,6,0,y+6,y+H);
    }
    if(i===3){
      for(const s of sides)for(const k of sides) pier(x+6*s,z+6*k,9,2);
      a.prim(UNIT.cyl16,x,y+9.8,z,19,.81,19,bronze)
        .prim(UNIT.dome,x,y+10,z,17.5,12,17.5,teal);
      for(let j=0;j<12;j++){
        const t=j*pi/6;
        a.box(x+8*Math.sin(t),y+11,z+8*Math.cos(t),.25,2.5,.33,gold,0,t);
      }
      col.addBox(x,z,9,9,0,y+9,y+16);
      for(let k=0;k<36;k++){
        const t=k*pi/18,X=x+8.67*Math.sin(t),Z=z+8.67*Math.cos(t);
        a.box(X,y+9.24,Z,1.48,.22,.71,k%3?gold:lamp,0,t)
          .box(X,y+9.79,Z,1.01,.54,1.88,k%3?beam:bronze,0,t)
          .box(x+6.97*Math.sin(t),y+9.27,z+6.97*Math.cos(t),1.26,.27,.29,gold,0,t)
          .box(x+4.69*Math.sin(t),y+9.27,z+4.69*Math.cos(t),.83,.24,.19,lamp,0,t);
        if(k%6===0){
          a.prim(UNIT.cyl,X,y+8.4,Z,.08,1.7,.08,gold)
            .prim(UNIT.ico1,X,y+7.32,Z,.52,.81,.52,lamp)
            .prim(UNIT.cone,X,y+7.83,Z,.99,.54,.99,bronze);
        }
      }
      for(const k of sides)for(let j=-6;j<=6;j++){
        const X=x+5*j,Z=z+k*10.3;
        for(let q=0;q<4;q++){
          const Y=y+4+3*q+.66*Math.sin(q+j);
          a.prim(UNIT.ico,X,Y,Z,4.9,7.9,1.4,q%2?0x237bbc:0x4590b9,.3*k,0,.17*Math.sin(j))
            .prim(UNIT.cone,X+q-2,y+13+q,Z-k*.9,1.21,4.35,1.15,ice,pi);
        }
        a.prim(UNIT.ico,X,y+.56,Z,6,2.8,3,ice);
      }
    }
  }
  for(const [i,[,x,z]] of stations.entries()){
    const y=h(x,z),a=acc(x,z);
    for(const s of sides){
      const Z=z+s*5;
      a.prim(UNIT.cyl,x,y+1.6,Z,.21,3.2,.21,bronze)
        .prim(UNIT.cyl,x,y+3.4,Z,.67,1.17,.67,lamp)
        .prim(UNIT.cone,x,y+4.18,Z,.9,.47,.9,bronze);
      col.addCyl(x,Z,.17,y,y+4);
    }
    a.box(x-4,y+.5,z+4,2,1,.94,beam).box(x-4,y+1.1,z+4,2.1,.2,1.1,gold);
    col.addBox(x-4,z+4,1,.47,0,y,y+1.2);
    nav.blockRect(x-4,z+4,1,.47,0);
    // Survey telescope with a brass barrel and a three-legged stand.
    for(let j=0;j<3;j++){
      const t=j*2*pi/3;
      a.box(x-4+.25*Math.sin(t),y+1.68,z+4+.25*Math.cos(t),.1,1.18,.1,bronze,-.46,t);
    }
    a.prim(UNIT.cyl,x-4,y+2.28,z+4,.32,1.66,.32,bronze,0,0,-1.26)
      .prim(UNIT.cyl,x-3.23,y+2.53,z+4,.48,.22,.48,gold,0,0,-1.26);
    if(i>=2)continue;
    for(let j=0;j<3;j++){
      const X=x+11*j-5,Z=z-13-j*3;
      for(const s of sides){
        a.box(X+2*s,y+1.65,Z,.2,5.58,7,j===0?0xdba978:red,0,0,s*.82);
        a.box(X+3.5*s,y+1.13,Z+3.5,.18,2.46,.2,beam);
      }
      a.box(X,y+3.54,Z,.19,.24,7.5,beam)
        .box(X,y+1.56,Z-3.2,.85,1.36,.94,lamp)
        .prim(UNIT.prism,X,y+1.77,Z-3.5,8,3.72,.15,red);
      col.addBox(X,Z-3.5,4,.12,0,y,y+3.5);
      nav.blockRect(X,Z-3.5,4,.12,0);
      for(const s of sides){
        col.addBox(X+s*3,Z,1,3.5,0,y,y+2.1);
        nav.blockRect(X+s*3,Z,1,3.5,0);
      }
    }
    smoke(x,y+1,z+5,'steam');
    for(const s of sides) pier(x+s*18,z-42,s>0?12:10,5);
  }
  // Faceted crevasse edges around the blue ice pool and a timber
  // loading crane frame the camp view without closing the sled trail.
  for(let i=0;i<18;i++){
    const x=-385+i*6,z=40+8*Math.sin(i*.46),Y=h(x,z);
    const height=7+4*Math.sin(i*3)+2*Math.cos(i*.4);
    const a=acc(x,z);
    for(let j=0;j<3;j++){
      a.prim(UNIT.ico,x+j*2,Y+height*.22,z+j*3,6+j,1.9*height,13,j===0?blue:ice,.22,j*.7,.32)
        .prim(UNIT.ico,x+j*2,Y+height*.82,z+j*3,7,height*.64,12,snow,.13,j*.7,.27);
    }
    col.addBox(x,z+3,3.7,5,0,Y-4,Y+height);
    nav.blockRect(x,z+3,3.7,5,0);
  }
  for(const [x,z,H] of [[-372,-3,13],[-270,34,18],[175,80,12]]){
    const a=acc(x,z),Y=h(x,z);
    a.box(x,Y+H/2,z,.88,H,.88,beam)
      .box(x,Y+H,z+4,.61,.73,11,bronze)
      .box(x,Y+H-1.59,z+1.8,.52,5,.51,beam,.79)
      .box(x,Y+H-2,z+8,.09,4,.09,beam)
      .box(x,Y+H-5,z+8,2,2,2,bronze);
    for(const s of sides){
      a.box(x+s*.58,Y+H-5,z+8,.14,2.12,2.15,beam)
        .box(x,Y+H-5+s*.81,z+8,2.06,.15,2.11,gold)
        .box(x+s*.78,Y+H-2,z+8,.09,4,.09,beam)
        .prim(UNIT.cyl,x+s*.31,Y+H,z+8,.81,.13,.81,gold,0,0,pi/2);
      for(let n=0;n<6;n++)a.box(x,Y+H-5,z+7.24+n*.31,2.03,1.79,.24,n%2?beam:bronze);
    }
    for(let k=0;k<8;k++)a.box(x,Y+H*k/8,z,1,.24,1,bronze)
      .box(x,Y+H+.39,z-1+k*1.42,.77,.13,1.36,snow);
    col.addBox(x,z,.44,.44,0,Y,Y+H);
    nav.blockRect(x,z,.44,.44,0);
  }
  for(let j=0;j<7;j++){
    const x=-403+j*3,z=4.5,a=acc(x,z),Y=h(x,z);
    a.box(x,Y+.51,z,2.9,1.14,1.27,beam)
      .box(x,Y+1.15,z,3,.14,1.41,bronze)
      .box(x,Y+1.45,z,.88,.52,.72,j%2?cream:red);
  }
  const counterY=h(-394,4.5);
  col.addBox(-394,4.5,10.5,.63,0,counterY,counterY+1.23);
  nav.blockRect(-394,4.5,10.5,.63,0);
  // A bronze model on the low survey table. The concentric rings echo
  // the cap of the instrument buried at the fourth station.
  for(const x of [-407,-201,172]){
    const z=x===-407?8:x===-201?-31:55,Y=h(x,z),a=acc(x,z);
    for(let j=0;j<20;j++){
      const t=j*pi/10;
      a.box(x+.86*Math.sin(t),Y+2.65+.86*Math.cos(t),z,.073,.29,.11,gold,0,0,-t)
        .box(x,Y+2.65+.86*Math.cos(t),z+.86*Math.sin(t),.073,.29,.11,bronze,t);
    }
    a.prim(UNIT.cyl,x,Y+1.9,z,.12,1.6,.12,gold)
      .prim(UNIT.ico1,x,Y+2.65,z,.47,.47,.47,lamp);
  }
  // Split-log windbreaks, stone hearths, and snow-capped signal flags.
  for(const [x,z] of refuges){
    const Z=z+5.7,y=h(x,Z),a=acc(x,Z);
    for(let i=0;i<10;i++){
      a.prim(UNIT.cyl,x,y+i*.32,Z,.37,9,.37,i%2?beam:bronze,0,0,pi/2);
      const t=i*pi/5;
      a.prim(UNIT.ico,x+Math.cos(t),y+.21,Z-2+Math.sin(t),.8,.7,.8,stone,0,t);
      a.prim(UNIT.cone,x+.37*Math.cos(t),y+.53,Z-2+.38*Math.sin(t),.53,1.2+.67*Math.sin(i*7),.57,lamp,.1,t,.21);
    }
    smoke(x,y+1,Z-2,'steam');
    a.box(x,y+3.2,Z,9,.42,1,snow).box(x+4,y+3,Z,.21,6,.21,bronze)
      .box(x+3,y+5.1,Z,2,1.51,.18,red).box(x+3,y+5.1,Z,.67,.67,.21,gold,0,0,pi/4);
    col.addBox(x,Z,4.5,.27,0,y-.4,y+3.4);nav.blockRect(x,Z,4.5,.27,0);
  }
  // Fractured ice banks border the staked sled trail. Lower scree and
  // wind-packed crests break up the silhouette without sealing the route.
  for(let j=0;j<102;j++){
    const x=-397+j*1.83,z=14-(x+399)*.191,a=acc(x,z);
    if(x> -375&&x< -313)continue;
    for(const s of sides){
      const X=x+1.1*Math.sin(j*13),Z=z+s*(7+2.4*Math.sin(j*.17)+2*Math.cos(j*12));
      if(j<14&&s<0||Math.abs(X+372)<6&&s<0)continue;
      const Y=h(X,Z),d=1.4+.7*Math.cos(j*9)+.59*Math.sin(j*.14);
      a.prim(UNIT.ico,X,Y-.2,Z,d*2.6,d*1.46,d*2.1,j%2?baseRock:blue,0,j,.23)
        .prim(UNIT.ico,X,Y+d*.55,Z,d*2.12,d*.72,d*1.86,snow,.1,j,.16);
      if(d>1.7){col.addCyl(X,Z,d*.83,Y-.63,Y+d*.75,0);nav.blockRect(X,Z,d*.8,d*.8,0);}
      for(let k=0;k<5;k++){
        const P=x+.4*k,Q=z+s*(3.5+1.18*Math.sin(k+j));
        a.prim(UNIT.ico,P,h(P,Q)+.04,Q,.29+.1*k,.17+.045*k,.49,k%3?snow:stone,0,j);
      }
    }
  }
  for(let i=0;i<30;i++){
    const x=-374+i*2,z=trail(x),Y=h(x,z),a=acc(x,z);
    for(const side of sides){
      const Z=z+side*(4.23+.52*Math.sin(i*2.19));
      const depth=Math.max(.1,Y-h(x,z+side*14));
      a.prim(UNIT.cyl6,x,Y-depth*.63-.47,Z,3.71,depth*(1.3+.13*Math.sin(i*1.9)),3.16,i%3?blue:teal,0,i)
        .prim(UNIT.ico,x,Y-.51,Z,3.56,1.51,2.86,ice,.15,i)
        .prim(UNIT.cone,x,Y-depth*.34-1,Z+side*1.33,1.74,.61*depth,1.57,teal,pi);
      if(i>0&&i<29){
        const X=x+1;
        const next=h(X+1,trail(X+1));
        a.box(X,(Y+next)*.5+1.09,trail(X)+side*2.63,2.24,.14,.13,beam,0,.19,(next-Y)*.5);
        col.addBox(X,trail(X)+side*2.63,1.14,.14,.19,next-1,Y+1.35);
        // Mark the cliff edge, leaving a full 4 m navigation cell
        // between the margins on the diagonal bridge.
        nav.blockRect(X,trail(X)+side*4.24,1.14,.14,.19);
      }
    }
  }
  // The outer lip of the fault breaks into tilted blue slabs. Build the
  // hanging facets down from the surviving snow rim, clear of the crossing.
  for(let i=0;i<56;i++){
    const x=-370+i*1.6,z=trail(x)+29+3*Math.cos(i*.26),a=acc(x,z);
    const base=h(x,z),cap=base+5.4+3.8*Math.sin(i*.24)+1.4*Math.cos(i*3);
    const depth=cap-h(x,z-6)+9;
    a.prim(UNIT.ico1,x,cap-depth*.48,z,7,depth*1.21,8,i%3?teal:blue,.32,i,.23);
    a.prim(UNIT.ico1,x,cap,z,7.6,2.3,9,snow,.13,i,.09);
    for(let j=0;j<5;j++){
      const L=2.8+3.3*Math.abs(Math.sin(i*4+j));
      a.prim(UNIT.cone,x-1+j*.48,cap-L*.5,z-3.46,.53,L,.82,j%3?ice:teal,pi,0,.07);
    }
    col.addCyl(x,z,2.6,base-5,cap);
    nav.blockRect(x,z,2.5,2.5,0);
  }
  // Patterned wind flags and a small relief station at the lip.
  for(const sign of sides){
    const x=-380,z=trail(x)+sign*4.26,y=h(x,z),a=acc(x,z);
    a.prim(UNIT.cyl6,x,y+3.28,z,.22,6.61,.22,beam)
      .prim(UNIT.ico,x,y+6.68,z,.38,.44,.39,gold)
      .box(x,y+6.26,z+sign*1.16,.12,.12,2.65,bronze)
      .box(x,y+4.78,z+sign*1.22,.11,2.86,2.13,red)
      .box(x-.086,y+4.78,z+sign*1.22,.14,1.16,1.16,gold,pi/4)
      .box(x-.17,y+4.78,z+sign*1.22,.12,.84,.84,red,pi/4)
      .box(x-.24,y+4.78,z+sign*1.22,.12,1.94,.12,gold)
      .box(x-.24,y+4.78,z+sign*1.22,.12,.12,1.41,gold);
    for(let n=0;n<3;n++){
      const Z=z+sign*(n+.5)*1.39;
      a.box(x,y+.64,Z,1.32,1.34,1.36,beam)
        .box(x,y+1.36,Z,1.42,.19,1.44,bronze)
        .box(x,y+1.47,Z,1.37,.12,1.31,snow);
      for(const k of sides)a.box(x,y+.67,Z+k*.43,1.41,1.38,.12,gold);
    }
    a.prim(UNIT.cyl6,x,y+1.95,z+sign*.71,.62,.89,.62,lamp)
      .prim(UNIT.cone4,x,y+2.64,z+sign*.71,1.18,.58,1.18,bronze);
    col.addBox(x,z+sign*2.05,.76,2.25,0,y-.7,y+1.52);
    nav.blockRect(x,z+sign*2.05,.76,2.25,0);
  }
  for(let j=0;j<56;j++){
    const x=-389+3.3*j,z=-15-12*Math.cos(j*.28)-6*Math.sin(j*4);
    if(Math.abs(x+360)<4||Math.abs(x+254)<6||Math.abs(x+200)<35)continue;
    const y=h(x,z),a=acc(x,z),H=6+3*Math.sin(j*2.6);
    a.prim(UNIT.cyl,x,y+.28*H,z,.4,H,.4,beam);
    for(let k=0;k<4;k++){
      const R=H*(.63-.1*k),Y=y+H*(.42+k*.17);
      a.prim(UNIT.cone,x,Y,z,R,H*.39,R,0x193a4a,0,j)
        .prim(UNIT.cone,x,Y+H*.065,z,R*.89,H*.39,R*.92,snow,0,j);
    }
    col.addCyl(x,z,.29,y,y+H,0);nav.blockRect(x,z,.29,.29,0);
  }
  // Two translucent curtains above the ridge. The lower seam is
  // brighter than the high ion trails, with breaks between the folds.
  const veil=new GeoAcc();
  for(let band=0;band<2;band++){
    const p=(n:number,v:number):V3=>{
      const t=n/72;
      return [28+86*Math.sin(t*6.8+band)+28*Math.cos(t*17)+v*27,
        198+35*Math.cos(t*5.8)+16*Math.sin(t*9+band)+v*(69+15*Math.cos(t*28)),
        -420+579*t+36*Math.sin(13*t)+v*17];
    };
    for(let j=0;j<72;j++)for(let k=0;k<8;k++){
      const v=k/8,V=(k+1)/8;
      const tint=new Color(band?0x9781fa:0x3dfebe).multiplyScalar((1-v)**2*(.62+.24*Math.sin(j*2.45)+.13*Math.cos(j*.48))*Math.sin(pi*j/72));
      quad(veil,p(j,v),p(j+1,v),p(j+1,V),p(j,V),tint.getHex());
    }
  }
  const aurora=new Mesh(veil.build(),new MeshBasicNodeMaterial({
    vertexColors:true,fog:false,transparent:true,opacity:.7,side:DoubleSide,depthWrite:false,blending:AdditiveBlending,
  }));
  group.add(aurora);
  // Brass transit telescope at the departure platform, rope lashings,
  // and an engraved compass on the chart table across the crossing.
  for(const sign of sides){
    const X=-380,Z=trail(X)+sign*5.89,Y=h(X,Z)+1.5,A=acc(X,Z);
    if(sign>0){
      for(let i=0;i<3;i++){
        const t=i*pi*2/3;
        A.box(X+.26*Math.sin(t),Y+.67,Z+.26*Math.cos(t),.092,1.56,.11,beam,-.35,t)
          .prim(UNIT.cyl6,X+.12*Math.sin(t),Y+1.17,Z+.12*Math.cos(t),.157,.14,.157,gold);
      }
      A.prim(UNIT.cyl,X,Y+1.46,Z,.31,1.73,.31,bronze,0,0,1.54);
      for(const k of sides)A.prim(UNIT.cyl,X+.77*k,Y+1.44,Z,.4,.17,.4,gold,0,0,1.54);
    }else{
      A.box(X,Y+.03,Z,1.21,.07,1.84,cream);
      for(let i=0;i<20;i++){
        const t=i*pi/10;
        A.box(X+.58*Math.sin(t),Y+.87+.58*Math.cos(t),Z,.185,.068,.09,gold,0,0,-t)
          .box(X,Y+.87+.58*Math.cos(t),Z+.58*Math.sin(t),.091,.062,.19,bronze,t);
      }
      A.prim(UNIT.cyl6,X,Y+.48,Z,.085,1.13,.085,bronze)
        .prim(UNIT.ico1,X,Y+.87,Z,.29,.29,.29,lamp);
    }
    for(let i=0;i<12;i++){
      const x=-384.48+i*4.44,z=trail(x)+sign*2.67;
      for(let n=0;n<4;n++)A.prim(UNIT.cyl,x,h(x,z)+1.27+n*.073,z,.307,.06,.307,cream);
    }
  }
  // Irregular strata expose blue ice beneath the upper snow lip.
  for(let j=0;j<142;j++){
    const x=-286+j*5.4,z=-112+8*Math.sin(.21*j),Y=h(x,z),a=acc(x,z);
    const M=12+8*Math.cos(j*.37);
    for(let k=0;k<3;k++){
      const Z=z-5*k,F=h(x,Z);
      a.prim(UNIT.ico,x,F+M*.31,Z,14,M+11,14,k?0x486a90:0x47799b,.26,j,.19)
        .prim(UNIT.ico,x,F+M*.74,Z,13.7,M*.41+4,13,k===2?ice:snow,.28,j,.21);
    }
    if(j%6===1)for(let n=0;n<6;n++){
      const X=x+n*.81;
      a.prim(UNIT.cyl6,X,Y-4,z+6,.97,22+7*Math.cos(n),1.33,n%2?teal:ice,.34,j,.04);
    }
  }
  // The glacier face above the valley is built from overlapping tilted
  // seracs, split by three curtains of meltwater. Keep the survey route
  // below the shelf clear on the valley floor.
  const rapids=new GeoAcc();
  for(const [X,Z,W,H] of [[-229,29,53,42],[-162,49,38,52],[-172,-62,49,38]]){
    const direction=Z>0?1:-1;
    const A=acc(X,Z),Y=h(X,Z);
    const tints=[0x18718b,0x1b91ba,0x42b8ce,0x36839f,0x345c82];
    for(let i=0;i<W;i+=2.3){
      const z=Z+direction*i,x=X+Math.sin(i*.25)*3+Math.cos(i*1.19);
      const floor=h(x,z)-4;
      const cap=Y+H+5*Math.sin(i*.29)+2.1*Math.cos(i*.81)-.013*(i-W*.5)**2;
      const faces:V3[][]=[];
      for(let level=0;level<6;level++){
        const u=level/5;
        const cx=x+3.4*Math.sin(i*.94)*u-2.4*Math.sin(u*pi);
        const r=5.9+1.44*Math.cos(2.41*i+u*3.7);
        const ring:V3[]=[];
        for(let k=0;k<7;k++){
          const t=k*2*pi/7+.08*i;
          ring.push([cx+r*Math.cos(t),floor+u*(cap-floor)+Math.cos(i+k)*1.37,z+3.24*Math.sin(t)]);
        }
        faces.push(ring);
      }
      loft(A,faces,(p,n)=>p.y>cap-1.4?snow:n.y>.32?ice:tints[Math.floor(i*1.82+Math.abs(n.x)*3.67)%5],{capEnd:true});
      A.prim(UNIT.ico,x,cap,z,14.8,4.67,8.88,snow,.15,i,.17)
        .prim(UNIT.ico,x-6,floor+4,z,13,9.2,8,ice,.2,i,.17);
      col.addBox(x,z,5.6,2.21,0,floor,cap+1.1);
      nav.blockRect(x,z,5.6,2.21,0);
    }
    for(let j=0;j<19;j++){
      const z=Z+direction*(j*.052*W+2),x=X-4-5*Math.sin(j*3.91),F=h(x,z);
      const ledge=(Y+H-F)*(.28+.17*Math.sin(j*.54));
      A.prim(UNIT.ico1,x-3,F+ledge*.26,z,18,ledge*1.63,13,j%3?0x247a9c:0x278ea0,.17,j,.53)
        .prim(UNIT.ico,x-4,F+ledge*.91,z,14.3,ledge*.51,10.88,j%4?snow:ice,.19,j,.15);
      if(j<6||j>14){
        for(let n=0;n<3;n++){
          const X0=x-11-2*n,Z0=z+n*1.3,f=h(X0,Z0),M=5+4*Math.sin(3*j+n);
          A.prim(UNIT.ico,X0,f+M*.26,Z0,10,M*1.4,11,n%2?blue:stone,.22,n,.38)
            .prim(UNIT.ico,X0,f+M*.84,Z0,9.11,M*.66,8.3,snow,.23,n,.27);
        }
      }
    }
    for(let j=0;j<24;j++){
      const x=X-12+.52*Math.cos(j*2.57);
      const z=Z+direction*(W*.52+(j-12)*.76);
      const floor=h(x,z),top=Y+H-2+1.21*Math.sin(j*.53);
      A.prim(UNIT.ico,x+4.4,top,z,10.6,3.81,2.41,j%3?ice:snow,0,0,-.04)
        .prim(UNIT.cyl6,x,(top+floor)/2,z,1.41,top-floor+.9,1.32,[0x64e2ef,0x498bae,0xc7ffff,0x48b3d2,0xa6eaff][j%5],0,0,-.024)
        .prim(UNIT.ico,x-.79,floor+.55,z,7.38,3.85,4.88,ice,.17,j,.16);
      const d=top-floor;
      for(let n=0;n<3;n++){
        const y=floor+d*(n+.6+.31*Math.sin(j*19.6))/3;
        rapids.prim(UNIT.ico,x-.91,y,z,.44,d*.17,.51,j%2?0xa2efff:0xe6fcff,0,j,-.034);
      }
      for(let n=0;n<5;n++)A.prim(UNIT.ico,x-1.33-n*.52,floor+1.28+1.74*Math.abs(Math.sin(j*5+n)),z+Math.sin(n),1.61,.83+.63*Math.sin(j*n),1.76,n%2?snow:ice,0,j);
    }
    col.addBox(X-10,Z+direction*.52*W,3.53,9.31,0,Y-18,Y+H);
    nav.blockRect(X-10,Z+direction*.52*W,3.53,9.31,0);
  }
  // These grade-following marker ropes lead through the valley beyond
  // the crossing. Keep the centre lane clear for the return party.
  for(let n=0;n<55;n++){
    const x=-273+n*4.08,z=x< -200?trail(x):-24+(x+200)*.26,A=acc(x,z);
    for(const sign of sides){
      const Z=z+sign*3.48,Y=h(x,Z);
      A.prim(UNIT.cyl6,x,Y+.92,Z,.21,2.03,.22,beam)
        .prim(UNIT.cyl6,x,Y+1.73,Z,.35,.27,.35,bronze);
      if(n%3===1)A.prim(UNIT.cyl,x,Y+2.28,Z,.53,.94,.54,lamp)
        .prim(UNIT.cone4,x,Y+2.91,Z,.83,.46,.83,bronze);
      if(n%8===1&&sign<0)A.box(x,Y+3.2,Z,.19,6.5,.19,bronze)
        .box(x,Y+4.67,Z-1.25,.25,2.99,2.5,red)
        .box(x-.15,Y+4.67,Z-1.25,.26,1.37,1.37,gold,pi/4);
      if(n>0){
        const prevX=x-4.08,prevZ=(prevX< -200?trail(prevX):-24+(prevX+200)*.26)+sign*3.48;
        const prevY=h(prevX,prevZ);
        A.box(x-2.04,1.44+(Y+prevY)*.5,(Z+prevZ)*.5,4.29,.11,.11,bronze,0,Math.atan2(prevZ-Z,4.08),Math.atan((Y-prevY)/4.08));
      }
    }
  }
  const runnels=new Mesh(rapids.build(),new MeshBasicNodeMaterial({vertexColors:true,transparent:true,opacity:.66,depthWrite:false}));
  group.add(runnels);
  // The first throat of Glass Canyon is wide enough for the survey
  // party. A snow slide closes one half during each storm. The other
  // remains open, and the slide waits for the crossing to be clear.
  const slide=new GeoAcc();
  const floor=h(-21,32);
  for(let i=0;i<8;i++){
    slide.prim(UNIT.ico,Math.sin(i)*.42,2+Math.cos(i*2),i-3.5,4,7+Math.sin(i),2.9,i%2?ice:snow);
  }
  const shutter=new Mesh(slide.build(),worldMat);
  shutter.name='Glass Canyon snow slide';
  shutter.position.set(-21,floor,32);
  shutter.visible=false;
  group.add(shutter);
  const mask:number[]=[];
  let blocker:ReturnType<typeof col.addBox>|undefined;
  const storm=(seconds:number,m?:Match|null)=>{
    runnels.position.y=2.6-5.2*(seconds*.66%1);
    runnels.material.opacity=.77*Math.sin(pi*(seconds*.66%1));
    aurora.position.z=17*Math.sin(seconds*.058);
    aurora.position.y=6*Math.sin(seconds*.12);
    const closing=seconds%110>=70;
    if(closing===!!blocker)return;
    if(closing){
      if(m?.soldiers.some(s=>s.state==='alive'&&Math.abs(s.pos.x+21)<3&&Math.abs(s.pos.z-32)<5.4))return;
      blocker=col.addBox(-21,32,2,4,0,floor-1,floor+4.65);
      mask.push(...nav.addDynamic(-21,32,2,4,0));
    }else if(blocker){
      col.remove(blocker);
      nav.removeDynamic(mask);
      mask.length=0;
      blocker=undefined;
    }
    shutter.visible=closing;
    dyn.navDirty=true;
  };
  return storm;
}
