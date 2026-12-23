import {smoothstep as ramp} from '../../core/math';
import {carvedColumn,sunDisc} from './Carving';
import { Color, Mesh, type Group, TorusGeometry, MeshBasicNodeMaterial, AdditiveBlending, DoubleSide } from 'three/webgpu';
import {moveOnFoot} from '../../sim/VehicleContact';
import { worldMat } from '../../render/Look';
import type { ModeRules } from '../../sim/Modes';
import type { Match } from '../../sim/Match';
import type { MapDef } from '../MapDef';
import type { buildSunspire } from '../Sunspire';
import { GeoAcc, UNIT } from '../Geo';

const marks:[string,number,number,string][]=[
  ['Research Vessel',-422,0,'Suit sealed. Follow the blue lamps east. Hold at each regulator to equalize.'],
  ['Sunlight Reef',-245,0,'Wreck log copied. The last survey crew charted a cliff below the reef.'],
  ['Twilight Shelf',-60,0,'Cold lights ahead. The edge of the cliff was cut by hand.'],
  ['Abyssal Trench',104,0,'The machinery still moves. Follow its engraved line to the gate.'],
  ['Lost District',295,0,'Recovered a street plate. This was once a neighbourhood. Return west to the research vessel.'],
];

// Ground contact follows the suit route all the way down to the lost avenue.
export function soundingHeight(x:number,z:number){
  if(x>=-508&&x<=-408&&Math.abs(z)<=20)return 3;
  const trench=ramp(-150,16,x)*ramp(244,153,x);
  const fault=Math.abs(z)+4*Math.sin(.057*x)+1.7*Math.sin(.31*z);
  // Leave an unbroken bench for the pressure lamps. Either side drops
  // away into a dark trench, then rises in terraces around the district.
  const shelfWall=28*ramp(42,61,fault)+36*ramp(71,87,fault);
  const cut=42*ramp(14,24,fault)*ramp(46,33,fault);
  const shoulder=Math.min(1,Math.max(0,(Math.abs(z)-8)/14));
  const shelf=Math.max(0,1-Math.abs(x-219)/58);
  const route=Math.max(-126,3-.21*(x+408))+shelf*18;
  if(x>198&&x<375){
    const blend=Math.min(1,(x-198)/30,(375-x)/36);
    const terrace=shoulder*10+Math.min(1,Math.max(0,(Math.abs(z)-37)/10))*16;
    return route+terrace*blend+trench*(shelfWall-cut);
  }
  if(x< -408)return -24;
  const distance=Math.min(1,Math.max(0,(Math.abs(z)-13)/35));
  return route+trench*(shelfWall-cut)+distance*(x< -315?-42:Math.min(16,-route*.55)*(1+.3*Math.sin(x*.14+z*.03)));
}

export function sounding(base:MapDef):MapDef {
  return {...base,id:'sounding',name:'Sounding Line',biome:'Abyssal Sea',size:1200,
    description:'Seal the suit on the east deck. Jump rises, Crouch sinks, Sprint powers the scooter. At the reef use Interact to pilot the survey pod. Stop at the blue lamps on the descent and return with the street plate.',
    modes:['survival'],vehicles:[],hq:[{x:-473,z:0},{x:-436,z:0}],
    terrain:{seed:919,base:-126,amp:0,detail:0,freq:.01,border:0,siteMin:-126,siteMax:3},
    objectives:marks.map(([name,x,z],i)=>({id:'ABCDE'[i],name,x,z,r:10,site:'outpost'})),koth:0,
    roads:[],fields:[],trenches:[],props:[],groves:[{x:0,z:0,r:1200,clear:true}],
    vegetation:{...base.vegetation,lone:0,grass:0,rocks:0,bushes:0,forest:1.2,hay:false},
    weather:{allowed:['clear'],default:'clear',time:'afternoon',precip:'rain'},
    lighting:{sun:0xacddff,sky:0x9adcff,fog:.88,exposure:1.12},
    water:{color:0x114577,opacity:.94},
    palette:{sand:0x616186,wet:0x206081,rock:0x254267,dirt:0x34708e,grassA:0x586577,grassB:0x435675}};
}

// A powered tow unit holds depth while moving. Release the thrust to settle.
export function propelDiver(m:Match,dt:number,x:number,z:number,lift:number,boost:boolean){
  const d=dive(m),p=m.player.pos,speed=d.pilot?(boost?12:7):boost?8.6:3.9;
  const count=Math.max(1,Math.ceil(dt*speed/.2)),step=dt/count;
  let floor=0;
  for(let j=0;j<count;j++){
    const oldX=p.x,oldZ=p.z;
    moveOnFoot(m,x*speed*step,z*speed*step,1.8);
    if(d.pilot){
      const test={x:p.x,z:p.z};
      if(m.col.resolveCircle(test,1.15,p.y,2.35,.24) || m.terrain.heightAt(p.x,p.z)>-3){
        p.x=oldX;p.z=oldZ;
      }
    }
    floor=m.groundAt(p.x,p.z,p.y);
    const rise=lift?lift*(d.pilot?7:5):boost||d.pilot?0:-1.8;
    const y=Math.min(-1.5,p.y+rise*step);
    const radius=d.pilot?1.15:.4,height=d.pilot?2.35:1.8;
    const top=y>p.y?m.col.ceiling(p.x,p.z,radius,p.y+height,y+height)-height:y;
    p.y=Math.max(floor,Math.min(top,y));
  }
  return p.y<=floor+.02;
}

interface Dive {returnHold:number;pilot:boolean; berth:number; leg:number; oxygen:number; strain:number; hold:number}
const dives=new WeakMap<Match,Dive>();
export function dive(m:Match){
  let d=dives.get(m);
  if(!d){d={returnHold:0,pilot:false,berth:1,leg:0,oxygen:100,strain:0,hold:0};dives.set(m,d);}
  return d;
}
// The research pod stays at the last berth used by this crew. It holds
// depth without thrust, has a wider hull, and uses the same pressure limits.
function atBerth(m:Match,i:number){
  const p=m.player.pos,[,x,z]=marks[i];
  return Math.hypot(p.x-x,p.z-z)<7 && Math.abs(p.y-m.terrain.heightAt(x,z))<5;
}
export function podAction(m:Match,interact=false){
  const d=dive(m);
  if(m.player.state!=='alive'||d.leg<2||d.leg>=8)return '';
  if(!d.pilot){
    if(!atBerth(m,d.berth))return '';
    if(interact){
      d.pilot=true;
      m.notice('Survey pod · release thrust to hold depth. Dock at a regulator to leave.');
    }
    return 'Pilot survey pod';
  }
  const station=marks.findIndex((_,i)=>i>0&&atBerth(m,i));
  if(station<0)return '';
  if(interact){d.pilot=false;d.berth=station;m.notice('Suit released. Pod moored at '+marks[station][0]+'.');}
  return 'Dock and leave pod';
}
const route=[0,1,2,3,4,3,2,1,0];
const limits=[0,39,77,113,132,132,113,77,39];
export const soundingRules:ModeRules={
  objectives:()=>marks.map((_,defIdx)=>({defIdx,owner:-1})),
  setup(m){dive(m);},
  canCapture:()=>false,spawnCost:()=>0,
  focus:m=>m.objectives[route[dive(m).leg]]?.def??null,
  tick(m,dt){
    const d=dive(m),p=m.player;
    if(d.leg>=route.length||p.state!=='alive')return;
    const {x,y,z}=p.pos,depth=Math.max(0,-y),i=route[d.leg];
    const near=(j:number)=>Math.hypot(x-marks[j][1],z-marks[j][2])<9;
    const docked=(idx:number)=>near(idx)&&Math.abs(y-m.terrain.heightAt(marks[idx][1],0))<6;
    const safe=marks.some((_,idx)=>docked(idx));
    d.oxygen=Math.min(100,Math.max(0,d.oxygen+dt*(safe||y>=0?18:d.pilot?-.43:-.77-depth*.003)));
    const over=depth>limits[d.leg]+1;
    d.strain=Math.max(0,d.strain+dt*(over?10:-12));
    if(over&&d.strain>=dt*10&&d.strain<dt*20)m.notice('Pressure limit exceeded. Return to the last regulator.');
    // A crew that turns around without a plate may re-equip at the ship.
    // Never award the return objective for an aborted descent.
    d.returnHold=d.leg>1&&d.leg<5&&docked(0)?d.returnHold+dt:0;
    if(d.returnHold>=3){
      d.pilot=false;d.berth=1;d.leg=1;d.hold=d.returnHold=d.strain=0;d.oxygen=100;
      for(let j=1;j<m.objectives.length;j++)m.objectives[j].owner=-1;
      m.notice('Survey paused safely. The pod is back at the reef. Equalize there before descending again.',true);
      return;
    }
    d.hold=docked(i)?d.hold+dt:0;
    if(d.hold>=3){
      d.leg++;d.hold=0;d.strain=0;d.oxygen=100;
      if(d.leg===8&&d.pilot){d.pilot=false;d.berth=1;}
      m.objectives[i].owner=p.team;
      m.notice(d.leg===route.length?'Street plate secured aboard ship.':d.leg>5?'Pressure stabilized. Continue west.':marks[i][3],true);
    }
  },
  status(m){
    const d=dive(m),i=route[d.leg],p=m.player.pos;
    if(i===undefined)return 'Expedition complete';
    if(d.returnHold)return 'Early return · hold '+Math.ceil(3-d.returnHold)+'s to reset the descent';
    const [name,x,z]=marks[i];
    const hold=Math.hypot(x-p.x,z-p.z)<9&&Math.abs(p.y-m.terrain.heightAt(x,z))>=6?'Sink to lamp':d.hold?'Hold '+Math.ceil(3-d.hold)+'s':Math.round(Math.hypot(x-p.x,z-p.z))+' m';
    return (d.pilot?'Pod · ':'')+'O₂ '+Math.ceil(d.oxygen)+'% · '+Math.max(0,Math.round(-p.y))+'/'+limits[d.leg]+' m · '+
      (d.strain?'Overpressure! ':'')+'ABCDE'[i]+' '+name+' · '+hold;
  },
  verdict(m){
    const d=dive(m);
    if(d.leg===route.length)return {winner:m.opts.playerTeam,reason:'Returned with the street plate'};
    if(d.oxygen<=0||d.strain>=100||m.time>=m.duration)
      return {winner:1-m.opts.playerTeam,reason:d.oxygen<=0?'Oxygen exhausted':d.strain>=100?'Emergency pressure recall':'Expedition recalled'};
    return null;
  },
  summary(m){return dive(m).leg===route.length?'One street name restored':dive(m).leg>=5?'Street plate recovered below':'Survey incomplete';},
};

const sides=[-1,1],stone=0x8695ad,blue=0x174665,bronze=0xbe8644,ivory=0xd8d7c8;
const azure=new Color(.11,1.64,2.7),gold=new Color(3,1.55,.33),violet=new Color(1,.23,1.9);

export function buildSounding(...[site,col,nav,_dyn,group]:[...Parameters<typeof buildSunspire>,Group]){
  const {acc,h}=site;
  function solid(x:number,z:number,w:number,d:number,v:number,c:number,bottom=h(x,z)-1){
    acc(x,z).box(x,(bottom+v)/2,z,w,v-bottom,d,c);
    col.addBox(x,z,w/2,d/2,0,bottom,v);
    if(bottom<h(x,z)+.3)nav.blockRect(x,z,w/2,d/2,0);
  }
  const deck=acc(-462,0);
  deck.box(-458,-1,0,100,8.06,40,blue);
  for(let j=0;j<40;j++)deck.box(-458,3.04,j-19.5,100,.07,.972,j%2?0x95633c:0x976d46);
  solid(-495,0,17,27,14,ivory);
  deck.box(-486,11,0,1.2,3,25,blue).box(-495,14.4,0,19,1,29,bronze);
  for(const s of sides){
    solid(-458,s*19.5,100,.38,4.24,bronze);
    solid(-447,s*14,3,3,21,bronze);
    deck.box(-435,21,14*s,29,2,2,bronze);
    deck.box(-436,16,s*14,22,1,1,blue,0,0,.48);
    deck.box(-422,15,s*14,.23,12,.23,blue);
    deck.prim(UNIT.ico1,-422,9,14*s,9,5,5,bronze);
    deck.prim(UNIT.ico1,-418,9,14*s,3,3,3,azure);
    for(let j=0;j<7;j++)deck.prim(UNIT.cyl,-480+j*3,4.6,s*16,1.26,3.3,1.26,stone);
  }
  for(const s of sides){
    for(let j=0;j<11;j++){
      const x=-473+j*5,z=s*19;
      deck.box(x,5.1,z,.21,4,.21,ivory);
      deck.box(x,6.9,z,5,.22,.23,bronze);
      if(j%2===0)deck.prim(UNIT.ico1,x,7.2,z,.51,.51,.51,gold);
    }
    for(let i=0;i<4;i++){
      const x=-464+i*4,z=s*10;
      solid(x,z,3,3,6,0x865637);
      for(const k of sides)deck.box(x+1.15*k,4.5,z,.17,3.25,3.12,bronze);
      deck.box(x,6.4,z,3.2,.41,3.2,stone);
    }
    // Diagonal bracing and a cable drum make the two lifting towers read from deck level.
    for(let j=0;j<8;j++){
      deck.box(-447,6+j*2,s*14,.24,4.32,.31,bronze,0,0,j%2?1.05:-1.05);
      deck.box(-447,6+j*2,s*14,.31,4.32,.24,bronze,j%2?1.05:-1.05);
    }
    deck.prim(UNIT.cyl16,-447,8,s*14,3,5,3,blue,Math.PI/2);
    for(let j=0;j<20;j++)deck.prim(UNIT.cyl16,-447,8,s*14-2+j*.2,3.16,.12,3.16,bronze,Math.PI/2);
    for(let i=0;i<8;i++){
      deck.box(-448,5+i*2,s*14,4,.25,4,blue);
      deck.box(-445+i*3,22,s*14,3,.18,1,blue,0,0,i%2?.55:-.55);
    }
  }
  solid(-507,0,.51,40,4.24,bronze);
  for(const [,x,z] of marks){
    const a=acc(x,z),y=h(x,z);
    for(const s of sides){
      solid(x,s*5,1.6,1.6,y+4,bronze);
      a.prim(UNIT.cyl,x,y+4.6,s*5,1.4,1.5,1.4,azure);
      a.prim(UNIT.cone,x,y+5.74,s*5,2.3,.9,2.3,blue);
    }
  }
  for(let x=-398;x<=305;x+=12)for(const s of sides){
    const z=7*s,y=h(x,z),a=acc(x,z);
    a.prim(UNIT.cyl6,x,y+.37,z,.43,1.31,.43,bronze);
    a.prim(UNIT.ico1,x,y+1.11,z,.65,.65,.65,x<190?azure:gold);
    if(x> -320){
      const v=14+11*(1+Math.sin(x*.41+s)),p=h(x,s*v),size=3+2*Math.cos(x*.1);
      a.prim(UNIT.ico,x,p,s*v,size*3,size*2,size*3,blue);
      for(let j=-2;j<=2;j++){
        const u=x+j*.85;
        a.box(u,p+size,s*v,.48,4,.48,0x675f95,0,0,-j*.26);
        a.prim(UNIT.ico,u+j*.46,p+size+1.7,s*v,2.3,.8,1.9,j%2?violet:azure);
      }
    }
  }
  // The broken terraces mark the safe edge of the deep pressure trench.
  for(const s of sides)for(let j=0;j<38;j++){
    const x=-85+j*7.9,z=s*(19+3*Math.sin(x*.13)),b=h(x,z),v=acc(x,z);
    const drop=h(x,s*8)-b;
    for(let i=0;i<6;i++){
      const u=x+Math.sin(i*2.6)*3.5,w=z+s*(i-3)*1.04;
      v.prim(UNIT.ico1,u,b-.6*drop,w,7,14+Math.abs(drop),7,i%2?0x173d5f:0x226586,.11,i,.14);
      v.prim(UNIT.ico1,u,b+.41,w,2.81,1,3,i%3?0x345b97:0x953887);
      for(let k=0;k<3;k++)v.prim(UNIT.ico,u+k*.48,b+.85,w+.33*k,.32,.48,.28,k?violet:azure);
    }
  }
  // Broken hull, exposed ribs and a leaning mast.
  for(let i=-4;i<=4;i++){
    const x=-240+i*3,y=h(x,23),a=acc(x,23);
    a.box(x,y+1,23,3,3,9,0x694047);
    for(const s of sides)a.box(x,y+4,23+s*5,1,8,.94,0x784947,s*.33);
  }
  acc(-240,23).box(-240,h(-240,23)+10,23,1,23,1,bronze,.54);
  for(let j=0;j<3;j++){
    const x=83+15*j,y=h(x,0),a=acc(x,0);
    for(let k=0;k<32;k++){
      const t=k*Math.PI/16;
      a.box(x,y+6+12*Math.sin(t),12*Math.cos(t),1.44,2.51,k%4===0?2.5:1.2,k%4===0?gold:bronze,-t);
    }
  }
  // The lost avenue follows a 17 m flight down from the reef lip.
  for(let i=0;i<99;i++){
    const x=212+i,b=h(x,0),v=acc(x,0);
    v.box(x,b-.26,0,1.04,.62,14,i%5?stone:ivory);
    col.addBox(x,0,.5,7,0,b-.56,b+.05);
    for(const s of sides){
      v.box(x,b+.08,5.8*s,1.04,.12,.22,i%4?bronze:gold);
      if(i%4===0){
        v.box(x,b+.6,6.5*s,.95,1.8,.95,ivory);
        v.box(x,b+1.61,6.5*s,1.25,.42,1.25,bronze);
        v.prim(UNIT.ico1,x,b+2.16,6.5*s,.82,.99,.82,gold);
        col.addBox(x,s*6.5,.5,.5,0,b,b+1.9);
      }
    }
  }
  // Three storeys wrap the trench. Arcade floors and sky bridges support the suit.
  for(const side of sides){
    for(const level of [0,1,2]){
      const z=side*(20+level*17);
      for(let i=0;i<10;i++){
        if(level===0 && (i===5||i===6))continue;
        const x=215+12*i,v=acc(x,z),b=h(x,z),y=-116+level*16+Math.max(0,260-x)*.32;
        v.box(x,y-1,z,12.1,2,9,stone);
        col.addBox(x,z,6,4.5,0,y-2,y);
        for(const m of [-1,1]){
          v.prim(UNIT.cyl,x-5.6,(b+y+11)/2-2,z+m*3,1.65,y+15-b,1.65,ivory);
          if(m===-side&&level<2)carvedColumn(v,x-5.6,y,z+m*3,1.02,11.1,ivory,bronze);
          for(const k of [0,9,11])v.prim(UNIT.cyl,x-5.6,y+k,z+m*3,2.4,1,2.4,k===9?bronze:stone);
          col.addCyl(x-5.6,z+m*3,.9,b-3,y+11);
        }
        const face=z-side*4;
        for(let j=0;j<13;j++){
          const t=(j+.5)*Math.PI/13;
          v.box(x+.4+5.5*Math.cos(t),y+7+5.5*Math.sin(t),face,1.25,1.43,1.7,j===6?bronze:ivory,0,0,t);
        }
        v.box(x,y+12.6,z,12,1,9,stone);
        col.addBox(x,z,6,4.5,0,y+12.1,y+13.1);
        v.box(x,y-.55,face,12,.4,1.5,bronze);
        if((i+level)%3===0){
          v.box(x-5.5,y+5.7,face-side,3,9,.1,0x552f75);
          v.box(x-5.5,y+6,face-side*1.1,1.6,1.6,.16,bronze,0,0,.785);
          v.prim(UNIT.dome,x,y+13,z,11,12,11,blue);
          v.prim(UNIT.cone,x,y+20,z,1.4,5,1.4,gold);
        }
        for(let j=0;j<4;j++){
          const u=x-4+j*2.6;
          v.prim(UNIT.ico,u,y+.18,face,2.3,1.4,2,j%2?0x794091:0x217883);
          v.prim(UNIT.ico,u,y+.8,face,1.75,.4,1.9,j%2?violet:azure);
        }
      }
    }
    for(let i=0;i<53;i++){
      const x=203+i*2,z=side*(8+2*Math.sin(i*.7)),b=h(x,z),v=acc(x,z);
      for(let j=-2;j<=2;j++){
        const c=i%3?0xe85a60:0xa070ed,height=2+1.3*Math.sin(j*8+i);
        v.prim(UNIT.cyl6,x+j*.31,b+height*.47,z,.36,height,.37,c,.16*j,0,-.3*j);
        v.prim(UNIT.ico,x+j*.53,b+height*.86,z+.24*j,.65,.49,.57,i%3?0xf09169:violet);
      }
    }
    // Submerged archive towers beyond the gate.
    for(let i=0;i<7;i++){
      const x=339+8*i,z=side*(11+i*6),y=h(x,z),v=acc(x,z),t=49+15*Math.sin(i*7);
      solid(x,z,9,10,y+t,stone);
      for(let k=0;k<7;k++)v.box(x-4.6,y+t-k*6-2,z,.3,2,5,k%2?blue:azure);
      v.prim(UNIT.cone,x,y+t+6,z,13,16,13,blue);
    }
  }
  // Gorgonian fans grow from the terraces along the processional street.
  for(let j=0;j<18;j++){
    const x=223+j*4.2,z=(j%2?1:-1)*(9+2*Math.cos(j)),b=h(x,z),g=acc(x,z);
    for(let k=-4;k<=4;k++){
      let u=x,y=b,w=z;
      for(let i=0;i<6;i++){
        const t=.21*k+.22*Math.sin(i*2+j),l=.8+.2*Math.cos(k);
        const dz=l*Math.sin(t),dy=l*Math.cos(t),r=.39-.05*i;
        g.prim(UNIT.cyl6,u,y+dy*.5,w+dz*.5,r,l+.09,r,j%3?0xb82351:0x6940ab,t);
        if(i>2)g.prim(UNIT.ico1,u+.11,y+dy,w+dz,.18,.31,.28,j%3?0xff9053:violet);
        u+=Math.sin(j+i)*.07;y+=dy;w+=dz;
      }
    }
  }
  // A ruined transept bridges both banks high above the descending street.
  for(const x of [254,306]){
    const b=h(x,0),v=acc(x,0);
    for(const s of sides){
      solid(x,s*14,4.2,4,b+36,stone);
      sunDisc(v,x-2.76,b+23,s*14,2.3,bronze,blue);
      for(let n=0;n<5;n++){
        const u=x-3-n*.72,w=s*(13+Math.sin(n*8)*1.3),y=b+8+6*Math.cos(n);
        for(let j=0;j<10;j++){
          const t=j*.628;
          v.prim(UNIT.ico1,u+.96*Math.sin(t),y,w+.96*Math.cos(t),.45,3.7,.86,n%2?0xea7449:0x8626ac,.66,t);
          v.prim(UNIT.ico,u+1.98*Math.sin(t),y+1.44,w+1.98*Math.cos(t),.42,.72,.42,n%2?gold:violet);
        }
      }
      for(const k of [10,19,30,35])v.box(x,b+k,s*14,6,1.08,5.4,k===19?bronze:ivory);
      for(let j=0;j<5;j++){
        v.prim(UNIT.cyl,x-2.16,b+20,s*14+(j-2)*.72,.53,27,.53,ivory);
        v.box(x-2.41,b+17,s*14+(j-2)*.72,.18,14,.21,j===2?gold:blue);
      }
    }
    for(let j=0;j<29;j++){
      const t=(j+.5)*Math.PI/29;
      for(const [r,c] of [[12,bronze],[13.2,ivory],[14.6,stone]])
        v.box(x,b+20+r*Math.sin(t),r*Math.cos(t),4.2,1.4,1.66,j===14?gold:c,Math.PI/2-t);
    }
    v.box(x,b+35,0,6.2,1.6,33,ivory);
    col.addBox(x,0,3.1,16.5,0,b+34.2,b+35.8);
    for(let j=-7;j<=7;j++){
      const z=j*2;
      v.box(x-2.91,b+36.6,z,.4,2.1,.4,bronze);
      v.prim(UNIT.ico,x-2.91,b+37.8,z,.61,.72,.61,azure);
    }
  }
  // Old bronze wayfinding discs and fallen lamps distinguish individual landings.
  for(const side of sides){
    for(let i=0;i<9;i++){
      const x=222+10*i,z=side*11,b=h(x,z),g=acc(x,z);
      for(let j=0;j<6;j++){
        const u=x+Math.sin(j*4.3)*2.25,w=z+Math.cos(j*3.79)*2.4;
        g.prim(UNIT.ico1,u,h(u,w)+.42,w,3.5,2.3,2.6,j%2?0x334978:0x302d5d,0,j);
        for(let k=0;k<4;k++){
          const a=j*3+k,r=1.65+.8*Math.sin(a*6.1);
          g.prim(UNIT.cyl6,u+.43*Math.sin(a),h(u,w)+1.5,w+.64*Math.cos(a),.11,r,.14,0xd35074,.6*Math.sin(a),0,.46*Math.cos(a));
          g.prim(UNIT.ico,u+.73*Math.sin(a),h(u,w)+1.45+r*.41,w+.56*Math.cos(a),1.21,.22,1.12,k%2?violet:0xfc728c,0,j);
        }
      }
      for(let j=0;j<8;j++){
        const t=j*Math.PI/4;
        g.prim(UNIT.ico,x+Math.sin(t)*1.2,b+3,z+Math.cos(t),1.35,.42,.54,j%2?azure:blue,0,t);
      }
    }
    for(let level=0;level<2;level++){
      for(let j=0;j<6;j++){
        const x=236+j*15,z=side*(15+level*17),y=-113+level*16+Math.max(0,260-x)*.32,g=acc(x,z);
        g.box(x,y+3.6,z,3.2,6.7,.18,bronze);
        g.box(x,y+3.8,z-side*.15,2.84,6.4,.17,0x492457);
        g.box(x,y+4,z-side*.31,1.34,1.34,.23,gold,0,0,Math.PI/4);
        for(let k=0;k<9;k++){
          const a=k*.57;
          g.prim(UNIT.ico,x+1.25*Math.cos(a),y+2+.78*Math.sin(a),z-side*.33,.21,.41,.23,ivory,0,0,a);
        }
      }
    }
  }
  // The Lost District. A pair of animal stewards flank the bronze iris.
  const plaza=acc(290,0),ground=h(292,0);
  for(const s of sides){
    for(let j=0;j<10;j++){
      const x=223+j*12,z=s*12,y=h(x,z),a=acc(x,z),height=9+4*Math.cos(j*.7);
      solid(x,z,3,3,y+height,stone);
      a.box(x,y+height,z,4,1,4,ivory);
      a.box(x,y+height+1,z,3.5,1,3.5,bronze);
      a.box(x,y+height*.51,z-s*1.56,.25,height*.72,.17,azure);
      if(j%3===0 && j!==6){
        const u=h(x,26*s);
        solid(x,26*s,16,13,u+22,stone);
        for(let k=0;k<8;k++){
          const t=k*Math.PI/4;
          a.prim(UNIT.cyl,x+5*Math.cos(t),u+27,26*s+5*Math.sin(t),1.2,11,1.2,ivory);
        }
        a.prim(UNIT.cyl16,x,u+32,26*s,14,1,14,bronze);
        a.prim(UNIT.dome,x,u+32,26*s,13,8,13,blue);
      }
    }
    const x=282,z=s*17,y=h(x,z);
    for(let k=0;k<14;k++){
      const t=k*Math.PI/7;
      plaza.prim(UNIT.ico1,x+.22,y+23+4.22*Math.sin(t),z+3.82*Math.cos(t),6,2.33,3.75,k%2?stone:ivory,-t);
      plaza.prim(UNIT.cyl6,x+5*Math.sin(t),y+11,z+5*Math.cos(t),1.47,10,1.47,k%2?stone:ivory,.22*Math.cos(t),0,-.22*Math.sin(t));
    }
    for(const k of sides){
      plaza.prim(UNIT.ico1,x-4.12,y+23,z+k*1.01,3.55,2.45,2.34,ivory);
      plaza.prim(UNIT.ico,x-3.89,y+25.51,z+k*1.93,1.86,.79,3.12,stone,-k*.54);
    }
    plaza.prim(UNIT.ico,x-5.93,y+23.7,z,1.52,1.47,2.1,bronze);
    solid(x,z,10,10,y+8,ivory);
    for(let j=0;j<3;j++)plaza.box(x,y+7+j,z,11+j,1,11+j,j===1?bronze:stone);
    plaza.box(x-5.2,y+4,z,.26,7,5,0x562154);
    plaza.box(x-5.4,y+5,z,.26,2,2,bronze,Math.PI/4);
    for(const t of sides){
      plaza.prim(UNIT.ico1,x-1.8,y+17,z+3.4*t,5,11,3,ivory,t*.31,0,-.67);
      plaza.prim(UNIT.cyl,x-2,y+12,z+3*t,2.4,6,2.4,stone);
    }
    plaza.prim(UNIT.cone,x,y+17,z,13,25,13,stone);
    plaza.prim(UNIT.ico1,x,y+24,z,9,10,8,ivory);
    plaza.prim(UNIT.ico,x-4,y+23,z,5,4,5,ivory);
    for(const t of sides){
      plaza.prim(UNIT.cone,x,y+30,z+2*t,3,s>0?11:6,3,ivory,t*.24);
      plaza.prim(UNIT.ico,x-3.5,y+25,z+t*1.8,1,1,1,azure);
    }
    plaza.prim(UNIT.cyl,x-4,y+18,z-s*4,.57,23,.57,bronze);
    plaza.prim(UNIT.ico1,x-4,y+30,z-s*4,2.2,2.2,2.2,gold);
  }
  solid(316,0,5,37,ground+36,blue);
  for(let k=0;k<4;k++){
    const ring=new TorusGeometry(12+k*1.8,.64,5,42).toNonIndexed();
    plaza.prim(ring,312+k*.24,ground+15,0,1,1,1,[gold,stone,bronze,ivory][k],0,Math.PI/2,0,0);
    ring.dispose();
  }
  for(const s of sides){
    plaza.box(311,ground+14,s*19,8,35,6,stone);
    plaza.box(306,ground+18,s*19,.5,21,3,0x643b68);
    plaza.box(305.6,ground+22,s*19,.6,2,2,gold,Math.PI/4);
  }
  for(let j=0;j<32;j++){
    const t=j*Math.PI/16;
    plaza.box(313,ground+15+11*Math.sin(t),11*Math.cos(t),1.2,2.3,1.21,j%4?bronze:gold,-t);
    if(j%4===0)plaza.box(313,ground+15+5*Math.sin(t),5*Math.cos(t),1,.48,10,bronze,-t);
  }
  plaza.prim(UNIT.ico1,312,ground+15,0,3,4,4,gold);
  for(let j=0;j<48;j++){
    const t=j*Math.PI/24;
    const y=ground+15;
    plaza.box(311.25,y+9*Math.sin(t),9*Math.cos(t),.72,j%4?1.68:3.59,.43,j%4?bronze:gold,Math.PI/2-t);
    plaza.prim(UNIT.ico1,311.13,y+16*Math.sin(t),16*Math.cos(t),.83,.86,.93,j%4?stone:azure);
  }
  const shoal=new GeoAcc();
  for(let j=0;j<42;j++){
    const x=13*Math.cos(j*6.31),y=3*Math.sin(j*.79),z=10*Math.sin(j*3.6);
    shoal.prim(UNIT.ico,x,y,z,1.25,.62,.38,azure);
    shoal.prim(UNIT.cone4,x-.71,y,z,.66,.62,.31,ivory,0,0,-Math.PI/2);
  }
  const school=new Mesh(shoal.build(),worldMat);
  group.add(school);
  const ray=new GeoAcc();
  ray.prim(UNIT.ico1,0,0,0,12,4,25,blue);
  for(const s of sides)ray.prim(UNIT.ico,9*s,0,0,24,2,13,blue,0,.51*s);
  ray.prim(UNIT.cone4,0,0,-20,2,22,2,blue,-Math.PI/2);
  const giant=new Mesh(ray.build(),worldMat);
  group.add(giant);
  const shafts=new GeoAcc();
  for(let i=0;i<15;i++){
    const x=241+i*5;
    shafts.prim(UNIT.cone,x,ground+53,14*Math.sin(i),4+i%5,111,5,0x5cceef,.13,0,-.22);
  }
  const light=new Mesh(shafts.build(),new MeshBasicNodeMaterial({
    vertexColors:true,transparent:true,opacity:.045,depthWrite:false,blending:AdditiveBlending,side:DoubleSide
  }));
  group.add(light);
  const pod=new GeoAcc();
  pod.prim(UNIT.ico1,0,0,0,5.8,4,4,bronze);
  pod.prim(UNIT.ico1,2,0,0,2.3,3,3,gold);
  for(const s of sides){
    pod.prim(UNIT.cyl,0,-1,s*2,1.2,4,1.2,blue,0,0,Math.PI/2);
    pod.prim(UNIT.ico,1.9,-1,s*2,.78,.89,.89,azure);
    for(let k=-1;k<=1;k++)pod.prim(UNIT.cyl,k,.1,1.88*s,.83,.4,.83,azure,Math.PI/2);
  }
  for(let i=-1;i<=1;i++){
    const frame=new TorusGeometry(1.97,.107,4,20).toNonIndexed();
    pod.prim(frame,i,0,0,1,1,1,0xd69a4a,0,Math.PI/2,0,0);
    frame.dispose();
  }
  pod.box(-.4,2.2,0,1.85,.62,1.44,blue);
  pod.prim(UNIT.cyl,-.42,3,0,.3,1.3,.3,bronze);
  const surveyor=new Mesh(pod.build(),worldMat);
  const cabin=new Mesh(surveyor.geometry,worldMat);
  cabin.scale.set(.45,.45,.45);
  cabin.name='Crew survey pod';
  group.add(cabin);
  group.add(surveyor);
  const tow=new GeoAcc();
  tow.prim(UNIT.cyl,0,0,0,.42,1.1,.42,bronze,Math.PI/2);
  tow.prim(UNIT.ico1,0,0,-.53,.36,.36,.36,azure);
  tow.box(0,0,.35,.97,.09,.11,blue);
  for(const s of sides)tow.prim(UNIT.cyl,.38*s,0,.39,.19,.35,.19,ivory,Math.PI/2);
  const scooter=new Mesh(tow.build(),worldMat);
  scooter.visible=false;
  group.add(scooter);
  return (seconds:number,m?:Match|null)=>{
    const p=m?.player;
    const control=m?dive(m):undefined;
    cabin.visible=!!control&&(!control.pilot||!!p?.showBody);
    if(control?.pilot&&p){
      cabin.position.set(p.pos.x,p.pos.y+1.03,p.pos.z);
      cabin.rotation.y=p.yaw+Math.PI/2;
    }else if(control){
      const [,x,z]=marks[control.berth];
      cabin.position.set(x,h(x,z)+1.45+.09*Math.sin(seconds),z+2.65);
      cabin.rotation.y=0;
    }
    scooter.visible=!!p && p.pos.y<-.5 && p.sprinting&&!control?.pilot;
    if(p&&scooter.visible){
      scooter.rotation.y=p.yaw;
      scooter.position.set(p.pos.x-Math.sin(p.yaw),p.pos.y+1,p.pos.z-Math.cos(p.yaw));
    }
    light.position.z=2*Math.sin(seconds*.2);
    surveyor.position.set(240+5*Math.sin(seconds*.21),ground+24+Math.sin(seconds),-9);
    surveyor.rotation.y=-1.95;
    school.position.set(264+18*Math.sin(seconds*.23),ground+15+Math.sin(seconds),14*Math.cos(seconds*.23));
    school.rotation.y=seconds*.23;
    giant.position.set(264+54*Math.sin(seconds*.071),ground+42+4*Math.cos(seconds*.25),82*Math.cos(seconds*.071));
    giant.rotation.y=seconds*.071+Math.PI/2;
  };
}
