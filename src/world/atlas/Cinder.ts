import { Color, Mesh, MeshLambertNodeMaterial, type Group } from 'three/webgpu';
import { RULES, type ModeRules } from '../../sim/Modes';
import type { Match } from '../../sim/Match';
import { hash2 } from '../../core/math';
import { limb } from '../Botany';
import { MAT_METAL, type ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import { GeoAcc, UNIT } from '../Geo';
import { encodeSculpt, SCULPT_N } from '../Layout';
import type { MapDef, Prop } from '../MapDef';
import type { NavGrid } from '../NavGrid';
import type { WonderSite } from '../Wonders';

const iron=0x453b44, basalt=0x312e3a, copper=0xa65a39, brass=0xe9a24c, red=0x9a2630;
const glass=new Color(1.75,.58,.08),magma=new Color(1.26,.095,.012);
const sides=[-1,1], rail=33, grade=34;

interface Pressure { active:boolean; released:boolean; held:number; }
const pressure=new WeakMap<Match,Pressure>();
const valve={x:180,z:-6.8};
export const cinderRules:ModeRules={
  objectives:()=>[],
  setup(m){
    RULES.convoy.setup!(m);
    pressure.set(m,{active:false,released:false,held:0});
  },
  canCapture:()=>false,
  spawnCost:(m,t)=>RULES.convoy.spawnCost(m,t),
  tick(m,dt){
    const c=m.convoy!,t=c.truck,s=pressure.get(m)!;
    if(!s.released&&t?.alive&&Math.abs(t.pos.x-valve.x)<13){
      if(!s.active)m.radio(0,null,['Pressure lock. Hold the brass wheel beside the north service door.'],{},true);
      s.active=true;
      t.speed=0;c.state='waiting';
      const present=m.teams[0].some(p=>p.state==='alive'&&!p.vehicle&&Math.hypot(p.pos.x-valve.x,p.pos.z-valve.z)<4);
      s.held=present?s.held+dt:0;
      if(s.held>=2){
        s.active=false;s.released=true;
        m.radio(0,null,['Pressure vented. Stay with the convoy.'],{},true);
      }
      return;
    }
    s.active=false;
    RULES.convoy.tick(m,dt);
  },
  verdict:m=>RULES.convoy.verdict(m),
  focus:(m,t,p)=>pressure.get(m)?.active&&t===0?valve:RULES.convoy.focus!(m,t,p),
  status(m,t){
    const s=pressure.get(m);
    if(s?.active)return t?'Convoy stopped at the steam lock':'Hold north tunnel wheel on foot · '+Math.max(0,2-s.held).toFixed(1)+'s';
    return RULES.convoy.status(m,t);
  },
  summary:m=>RULES.convoy.summary!(m)+(pressure.get(m)?.released?' · Steam lock released':''),
};

export function cinder(base:MapDef):MapDef{
  const props:Prop[]=[],hills=[];
  for(const side of sides){
    for(let i=0;i<=10;i++){
      hills.push({x:-550+110*i,z:side*(176+40*hash2(i,side)),r:66,h:53+66*hash2(i,side,4)});
    }
    for(const x of [-414,-372,380,424]){
      props.push({k:'house',x,z:side*31,w:13,d:10,yaw:side<0?0:Math.PI},
        {k:'crates',x:x+4,z:side*21,s:4},{k:'barrels',x:x-5,z:side*21,s:3});
    }
    props.push({k:'tower',x:454,z:side*28},{k:'tower',x:-440,z:side*28});
  }
  // Two full-depth rows form the riverbed, with shelves on both sides.
  // The route above stays on its own trestle clear of the terrain.
  const terrain=new Float32Array(SCULPT_N**2);
  for(let i=0;i<SCULPT_N;i++){
    const x=1200*(i/(SCULPT_N-1)-.5);
    const end=Math.max(0,Math.min(1,(137-Math.abs(x))/35));
    for(const row of [2,3,4,5,6,7]){
      const cut=row<4?-30.8+hash2(i,row)*1.2:row===4?0:5+(row-5)*(13+hash2(row,i)*11);
      terrain[(48+row)*SCULPT_N+i]=cut*end;
    }
  }
  for(const x of [-393,0,403]){
    props.push({k:'aidpost',x:x-13,z:-17},{k:'depotcrate',x:x+12,z:-18});
  }
  return {...base,id:'cinder',name:'Cinder Crossing',biome:'Ashkin Wastes',size:1200,
    description:'Escort the freight truck past the black glass arches, along the railway and through the mountain to the receiving station.',
    terrain:{seed:13015,base:grade,amp:.54,detail:.29,freq:.005,hills,border:70,siteMin:grade,siteMax:grade,sculpt:encodeSculpt(terrain)},
    palette:{grassA:0x59474a,grassB:0x735147,dry:0x70443a,forest:basalt,dirt:0x826459,dirtDark:iron,rock:basalt,rockHi:0x6e5a65,
      sand:0x574341,wet:iron,hq:0x79605b,village:0x735d54,depot:0x655757,peak:0x5d525c},
    hq:[{x:-539,z:0},{x:539,z:0}],objectives:[
      {id:'A',name:'Ashkin Freight',x:-393,z:-14,r:21,site:'depot'},
      {id:'B',name:'Black Glass Canyon',x:-214,z:13,r:19,site:'outpost'},
      {id:'C',name:'Geothermal Railway',x:0,z:-13,r:20,site:'outpost'},
      {id:'D',name:'Industrial Tunnel',x:206,z:-12,r:19,site:'outpost'},
      {id:'E',name:'Receiving Station',x:403,z:-14,r:21,site:'depot'}],
    roads:[[[-539,0],[539,0]],[[-476,0],[-411,-15],[-259,-41],[-180,-27],[-80,-15],[105,-15],[206,-30],[347,-20],[475,0]],
      [[-450,0],[-316,26],[-212,17],[-111,0]],[[120,0],[175,24],[290,32],[389,16],[450,0]]],
    trenches:[],fields:[],props,koth:2,groves:Array.from({length:21},(_,i)=>({x:i*50-500,z:0,r:56,clear:true})),
    buildings:{walls:[0xb18a69,0x925144,0x75626a],roofs:[red,iron,0x7b2928]},
    vegetation:{...base.vegetation,treeA:'dead',treeB:'dead',forest:.87,lone:.001,bushes:120,grass:100,rocks:210,rockTint:[.51,.37,.42]},
    vehicles:['truck','rover','apc'],weather:{default:'overcast',allowed:['clear','overcast','fog'],time:'afternoon',precip:'dust'},
    lighting:{sun:0xffc2a0,sky:0xacabc4,fog:.88,exposure:1.02},modes:['convoy','conquest','tdm','sandbox']};
}

export function buildCinder({acc,h,smoke}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,dyn:DynamicWorld,group?:Group){
  function wall(x:number,z:number,w:number,d:number,y:number,top:number){
    col.addBox(x,z,w/2,d/2,0,y,top,MAT_METAL);
    nav.blockRect(x,z,w/2,d/2,0);
  }
  function pennant(x:number,y:number,z:number){
    const a=acc(x,z);
    a.box(x,y,z,.16,3,1.64,red).box(x,y+1.56,z,.22,.18,2.14,brass)
      .box(x,y,z,.2,.88,.88,brass,Math.PI/4).box(x,y,z,.25,.54,.54,red,Math.PI/4);
  }
  // Interlocking glass columns give the road two successive natural gateways.
  for(const x of [-298,-199,103,320]){
    for(const side of sides){
      for(let i=0;i<14;i++){
        const u=x+hash2(i,x,side)*20-10,v=side*(18+i*3.4);
        if(x===103&&v>20)continue;
        const y=h(u,v),height=15+hash2(i,x,4)*28;
        acc(u,v).prim(UNIT.cyl6,u,y+height*.42,v,10,height*1.23,12,i%2?basalt:iron,.11*side,i);
        wall(u,v,8,9,y-2,y+height);
      }
      for(let j=0;j<7;j++){
        const angle=(j+.5)*Math.PI/14,z=side*18*Math.cos(angle),y=grade+24*Math.sin(angle);
        acc(x,z).prim(UNIT.ico,x,y,z,16+hash2(j,x)*12,11,12,j%2?basalt:0x433845,-side*angle,j*.4);
        col.addBox(x,z,8,4,0,y-4,y+5);
      }
    }
  }
  // The loading terraces form a second street above the haul road.
  for(let i=0;i<35;i++){
    const x=-126+i*8,z=-57-9*Math.sin(i*.94),y=h(x,z),a=acc(x,z),height=21+31*hash2(i,8);
    a.prim(UNIT.cyl6,x,y+height*.39,z,23,height*1.28,27,i%2?basalt:iron,.063,i);
    for(let j=0;j<3;j++){
      const top=height*(.88-.27*j);
      a.prim(UNIT.ico,x+7*Math.sin(i),y+top*.63,z+9+4*j,18,top,20,j%2?0x4e3f42:0x392f35,.09,i*.67);
    }
    wall(x,z,12,14,y-1,y+height);
    if(i%6===1){
      a.box(x,y+height*.4,z+11,3.4,height*.92,2.8,magma,.09)
        .box(x-.57,y+height*.39,z+12.45,.41,height*.92,.25,glass,.09);
      const drops=2+i%3;
      for(let j=0;j<drops;j++){
        const dz=15/drops,dy=height*.79/drops;
        const u=x+1.42*Math.sin(j*1.5),v=z+12+j*dz,top=y+height*.88-j*dy;
        a.prim(UNIT.ico,u,top-2.8,v,12,6,10,basalt)
          .prim(UNIT.ico,u,top+.15,v,5.1,.83,dz*1.67,magma);
        for(let k=-4;k<=4;k++){
          const q=v+dz*.51+hash2(j,k)*.69;
          a.prim(UNIT.cyl6,u+.36*k,top-dy*.5,q,.71,dy+1.3,.78,k%3?magma:glass,-.13,k,.044)
            .prim(UNIT.ico,u+.36*k,top-dy,q+.64,1.21,1.14,1.75,magma);
        }
        for(const s of sides)a.prim(UNIT.ico,u+4*s,top-3,v+2,5.3,11,7,iron,.2,j);
      }
    }
  }
  for(const x of [-95,-64,-31,4,38,66,132,318,371,449]){
    const z=-28,y=h(x,z),a=acc(x,z),t=y+(x%2?6:3);
    a.box(x,t-5,z,26,10,20,basalt).box(x,t-.22,z,26.3,.48,20.4,copper)
      .box(x,t+3,z-1,16,6,9,iron).prim(UNIT.prism,x,t+8,z-1,17.5,4.55,11,red)
      .box(x,t+10.28,z-1,.38,.42,11.48,brass)
      .box(x-4,t+8,z-3,1.78,10,1.83,basalt).box(x-4,t+13,z-3,2.13,.59,2.19,copper);
    smoke(x-4,t+13.4,z-3,'stack');
    wall(x,z,26,20,t-10,t);
    wall(x,z-1,16,9,t,t+8);
    // Staggered dormers break the roofline and shelter two loading doors.
    const high=x%2!==0;
    const ridge=t+(high?12:9),front=z+6;
    a.box(x,(t+5+ridge)*.5,z+1,6,ridge-t-5,8,0x674137)
      .prim(UNIT.prism,x,ridge+1.52,z+1,8,3.36,10,high?iron:copper)
      .box(x,ridge+3.28,z+1,.27,.32,10.55,brass)
      .box(x,t+1.82,z+4,3.51,3.67,.5,basalt);
    for(const s of sides){
      limb(a,[x,ridge+3.31,front],[x+s*4,ridge-.1,front],.21,.21,brass);
      a.box(x+s*1.36,ridge-1.35,front-1,1.28,1.89,.21,glass)
       .box(x+s*1.36,ridge-1.35,front-.83,.14,2.1,.17,iron)
       .box(x+s*.81,t+1.74,z+4.28,1.56,3.42,.16,0x814834);
      for(let k=0;k<4;k++)a.box(x+s*.81,t+.31+k*.88,z+4.4,1.57,.13,.15,iron);
      for(let k=0;k<4;k++){
        const u=x+s*(5+k*2.1);
        a.box(u,t+1,z+9.85,.26,2,.28,iron)
          .box(u,t+2,z+9.85,.4,.17,.42,brass)
          .box(u,t-3.6,z+10.07,.48,7.26,.51,iron);
      }
      a.box(x+s*8.4,t+1.65,z+9.85,6.9,.17,.19,copper);
      for(let k=0;k<3;k++){
        const u=x+s*(7+k*1.3),v=z+8.34;
        a.box(u,t+.68,v,1.24,1.32,1.14,0x865336);
        for(const p of sides)a.box(u+p*.41,t+.68,v,.09,1.34,1.17,iron);
        wall(u,v,1.24,1.14,t,t+1.34);
      }
      wall(x+s*8.4,z+9.85,6.9,.23,t,t+1.73);
    }
    for(let j=-3;j<=3;j++){
      const u=x+j*2.25;
      a.box(u,t+3,z+3.53,1.41,2.54,.24,copper).box(u,t+3,z+3.71,1.19,2.3,.23,glass)
        .box(u,t+3,z+3.89,.13,2.42,.16,iron).box(u,t+3,z+3.89,1.26,.13,.16,iron)
        .box(u,t+3,z+7,.31,6,.31,copper).box(u,t+5.65,z+5.4,2.27,.25,4.35,red,.26);
      a.box(x-8.1,t+3,z+j, .26,2.65,.72,j%2?glass:copper);
    }
    for(const s of sides){
      const u=x+11*s;
      a.box(u,t-2,z+10,1.14,7.8,1.46,copper).box(u,t+2,z+10,.91,.82,.81,glass);
      if(s===1){
        a.box(u,t+5,z+4,1.3,10,1.2,iron);
        wall(u,z+4,1.3,1.2,t,t+10);
        for(let j=0;j<5;j++){
          const q=z+4+2*j;
          limb(a,[u,t+7+j*.6,q],[u,t+10.6+j*.6,q+2],.12,.12,iron);
          limb(a,[u,t+10+j*.6,q],[u,t+7.6+j*.6,q+2],.12,.12,copper);
        }
        limb(a,[u,t+7,z+4],[u,t+10,z+14],.49,.49,copper);
        limb(a,[u,t+10,z+4],[u,t+13,z+14],.17,.17,iron);
        limb(a,[u,t+13,z+14],[u,t+6,z+14],.07,.07,iron);
        a.box(u,t+5,z+14,2,2,2,0x865336).box(u,t+5,z+14,2.13,.21,2.09,iron);
      }
    }
    const steps=high?24:17;
    for(let j=0;j<steps;j++){
      const u=x-4+j*.5,v=t-(j+1)*(t-y)/steps;
      a.box(u,v-.21,z+12,.52,.42,3.8,iron);
      col.addBox(u,z+12,.26,1.9,0,v-.42,v);
    }
  }
  // The railroad parallels the convoy. A separate trestle carries each span.
  for(let x=-132;x<132;x+=12){
    const a=acc(x,rail);
    for(const side of sides){
      const z=rail+side*2.55;
      a.box(x+6,grade-1.05,z,12,1.72,.48,iron)
        .box(x+6,grade+.29,rail+side*1.05,12,.27,.2,0xad9792)
        .box(x,grade-7,z,1.32,13.5,1.52,basalt)
        .box(x,grade-2,z,1.74,.86,1.85,copper);
      limb(a,[x,grade-6,z],[x+6,grade-1.27,z],.42,.39,copper);
      limb(a,[x+6,grade-1.27,z],[x+12,grade-6,z],.39,.42,copper);
      if(x%24===0)pennant(x,grade-3.5,z+side);
    }
    a.box(x+6,grade-.46,rail,12,.63,5.5,iron);
    for(const s of sides){
      const v=rail+s*2.82;
      for(let k=0;k<10;k++){
        const theta=(k+.5)*Math.PI/10;
        a.box(x+6-5.31*Math.cos(theta),grade-7.26+5.31*Math.sin(theta),v,.65,1.69,.63,k%2?iron:0x684138,0,0,-theta);
      }
      for(let k=0;k<4;k++)a.box(x,grade-7.8-1.68*k,v,3.6+.62*k,1.63,3.56+.45*k,k%2?iron:basalt);
      const bed=h(x,v);
      if(bed<grade-12){
        a.box(x,(bed+grade-12)/2,v,3.22,grade-11-bed,3.38,basalt);
        for(let j=0;j<4;j++)a.box(x,bed+1+j*1.35,v,5.7-j*.58,1.37,5.2-j*.47,j%2?iron:0x544655);
        col.addBox(x,v,1.65,1.66,0,bed-.5,grade-.9,MAT_METAL);
      }
      if(x%24===0){
        const q=v+s*1.87;
        a.box(x,grade-4.2,q,1.91,5.31,.12,red)
          .box(x,grade-1.54,q,2.49,.22,.23,brass)
          .box(x,grade-3.91,q,1.26,1.26,.15,brass,0,0,.785)
          .box(x,grade-3.91,q,.85,.85,.18,red,0,0,.785);
      }
      a.box(x+6,grade-.24,v,12,.13,.32,copper)
        .box(x,grade-8,v,2.87,8,2.66,basalt)
        .box(x,grade-5.5,v,3.16,.72,2.95,iron);
      for(let j=0;j<8;j++){
        a.box(x+j*1.5,grade-.83,v,.31,1.74,.49,copper)
          .box(x+j*1.5,grade-.23,v,.23,.23,.58,brass);
      }
    }
    for(let i=0;i<10;i++)a.box(x+i*1.2,grade,rail,.4,.31,4.7,0x724538);
    col.addBox(x+6,rail,6,2.75,0,grade-1,grade+.15,MAT_METAL);
    if(Math.abs(x+6)<105){
      for(let i=0;i<6;i++)for(let j=-5;j<=5;j++){
        const u=x+i*2,z=rail+j*2;
        const k=hash2(u,j,911);
        a.prim(UNIT.ico,u,h(u,z)-.43,z,4.1,1.84,4.4,k<.19?glass:k>.84?0xab340e:magma,0,j);
        if(k<.12)a.prim(UNIT.ico,u,h(u,z)+.27,z,1.54,1.84,2.72,basalt,0,k);
      }
      for(const side of sides){
        const z=rail+side*18;
        if(side<0&&Math.abs(x+6)===54)continue;
        for(let k=0;k<6;k++){
          const p=x+2*k,q=z-side*(2+2*hash2(x,k));
          a.prim(UNIT.ico,p,grade-10.25,q,4.77,9+11*hash2(k,x),6.71,k%2?basalt:iron,.11,k);
          if(side===1&&k===2)for(let j=0;j<6;j++){
            a.prim(UNIT.ico,p+Math.cos(j),grade+.2+hash2(k,j),q+Math.sin(j),1.77,1,1.5,j%2?0xb03427:0x7c2435,0,j,.29);
          }
        }
        a.box(x+6,grade-6.55,z,12,14,1.3,basalt).box(x+6,grade+.38,z,12,.4,1.7,0x8e7270);
        for(let i=0;i<4;i++){
          a.box(x+3*i,grade-4.3,z,1.1,12,2.13,iron)
            .box(x+3*i,grade+.86,z,.83,.91,.85,copper);
          a.prim(UNIT.ico,x+i*3,grade-8,z-3*side,5,9,6,basalt,0,i);
        }
        a.box(x+6,grade+1,z,12,.19,.21,copper);
        wall(x+6,z,12,1.3,1,grade+.55);
      }
    }
  }
  // Opposite inspection bridges let crews leave the convoy, pass behind
  // the freight cars and rejoin the road on the far side of the viaduct.
  for(const x of [-54,54]){
    const a=acc(x,22),start=h(x,9);
    for(let j=0;j<36;j++){
      const z=9+j*.6,y=start+(grade+.15-start)*Math.min(j/11,1);
      a.box(x,y-.12,z,4.38,.24,.57,j%2?iron:0x675153);
      col.addBox(x,z,2.19,.3,0,y-.24,y,MAT_METAL);
      for(const s of sides){
        const p=x+s*2.07;
        a.box(p,y+.021,z,.12,.05,.52,j%3?brass:basalt);
        if(j%5)continue;
        a.box(p,y+.39,z,.31,1.89,.29,copper).box(p,y+1.41,z,.42,.21,.39,brass);
        col.addBox(p,z,.15,.15,0,y-.36,y+1.51,MAT_METAL);
        if(j%10===0)a.box(p,y+1.82,z,.29,.63,.27,glass);
        if(j<35){
          const top=start+(grade+.15-start)*Math.min((j+5)/11,1);
          limb(a,[p,y+1.21,z],[p,top+1.21,z+3],.091,.091,iron);
          limb(a,[p,y-.29,z],[p,top-2.71,z+3],.16,.16,copper);
          limb(a,[p,y-2.71,z],[p,top-.29,z+3],.16,.16,iron);
          a.box(p,y-2.66,z+1.5,.33,.37,3.13,copper);
        }
      }
    }
    for(const s of sides){
      const p=x+4.28*s;
      a.box(p,grade,15,4.31,2.02,1.09,basalt).box(p,grade+1.09,15,4.52,.22,1.24,copper);
      wall(p,15,4.31,1.09,grade-2,grade+1.19);
      a.box(p,grade+3.92,15,1.66,6.42,1.58,iron)
        .box(p,grade+7.18,15,2.11,.53,2.08,brass)
        .box(p,grade+8.04,15,1.27,1.32,1.27,glass)
        .prim(UNIT.cone4,p,grade+9.19,15,2.91,1.29,2.91,basalt,0,.785);
      wall(p,15,1.66,1.58,grade,grade+9);
      limb(a,[p,grade+4.14,15],[x,grade+6.79,15],.28,.28,copper);
    }
    a.box(x,grade+6.89,15,9.4,.51,1.37,iron)
     .box(x,grade+6.71,15,2.21,2.21,1.48,brass,0,0,.785)
     .box(x,grade+6.71,15,1.58,1.58,1.56,red,0,0,.785);
  }
  // A stranded steam locomotive with illuminated cab, connecting rods and ore cars.
  for(let i=0;i<6;i++){
    const x=-24+i*10,a=acc(x,rail),y=grade+.44;
    a.box(x,y+1.34,rail,9.94,.48,3.32,iron);
    for(const side of sides){
      const z=rail+side*1.26;
      for(const dx of [-3,-1,1,3]){
        a.prim(UNIT.cyl16,x+dx,y+.77,z,1.53,.33,1.53,basalt,Math.PI/2)
          .prim(UNIT.cyl,x+dx,y+.77,z+side*.21,.65,.12,.65,copper,Math.PI/2);
      }
      a.box(x,y+.55,z+side*.33,6.4,.16,.13,brass);
    }
    wall(x,rail,9.9,3.35,grade,y+4.3);
    if(i){
      a.box(x,y+2.77,rail,9.22,2.47,3.36,i%2?copper:red);
      for(const s of sides){
        a.box(x,y+2.96,rail+s*1.72,1.47,1.47,.12,brass,0,0,Math.PI/4)
          .box(x,y+2.96,rail+s*1.79,.98,.98,.09,red,0,0,Math.PI/4);
      }
      for(let j=-4;j<=4;j+=2)a.box(x+j,y+2.8,rail,.19,2.66,3.53,iron);
      for(let j=-3;j<=3;j++)a.prim(UNIT.ico,x+j,y+4,rail,2.4,1.6,3.04,basalt,0,j);
    }else{
      a.prim(UNIT.cyl16,x-1,y+2.92,rail,2.75,7.66,2.75,iron,0,0,Math.PI/2)
        .box(x+3.1,y+3.02,rail,3.25,3.36,3.38,red)
        .box(x+3.1,y+3.88,rail,2.23,1.1,3.46,glass)
        .box(x+3.1,y+4.87,rail,3.7,.39,3.84,iron)
        .prim(UNIT.cyl,x-3,y+4.68,rail,.92,1.55,.92,basalt)
        .prim(UNIT.cyl,x-3,y+5.52,rail,1.37,.25,1.37,copper)
        .prim(UNIT.cyl,x-4.94,y+3,rail,.87,.33,.87,glass,0,0,Math.PI/2);
      for(let j=-4;j<=1;j++)a.prim(UNIT.cyl16,x+j,y+2.92,rail,2.85,.15,2.85,copper,0,0,Math.PI/2);
      a.prim(UNIT.cyl16,x-4.88,y+2.92,rail,2.56,.09,2.56,basalt,0,0,Math.PI/2);
      for(const s of sides){
        for(let j=-4;j<=1;j++)for(const k of [0,1]){
          a.prim(UNIT.ico,x+j,y+1.98+k*.62,rail+s*1.58,.14,.14,.14,brass);
        }
        a.box(x+3.1,y+3.9,rail+1.74*s,.11,1.19,.16,iron)
          .box(x+3.1,y+3.86,rail+1.74*s,2.39,.1,.1,iron)
          .box(x-1.4,y+3.06,rail+1.54*s,6.74,.14,.13,brass)
          .prim(UNIT.cyl,x+.66*s,y+4.39,rail,.93,.7,.93,copper)
          .prim(UNIT.dome,x+.66*s,y+4.69,rail,.98,.81,.98,iron);
        a.box(x-1.4,y+2.25,rail+s*1.42,6.6,.89,.16,red)
          .box(x-1.4,y+2.7,rail+s*1.48,6.6,.08,.1,brass)
          .box(x-1.4,y+1.85,rail+s*1.48,6.6,.08,.1,brass);
        a.box(x-5.23,y+3+s*.16,rail,.06,.045,.84,iron)
          .box(x-5.24,y+3,rail+s*.16,.06,.84,.045,iron);
      }
      for(let j=-4;j<=4;j++)a.box(x-5.22,y+.86,rail+j*.39,.28,1.58,.21,copper,0,0,-.5);
      smoke(x-3,y+5.6,rail,'stack');
    }
  }
  // Keep a full-width carriageway and provide side exits at each service bay.
  for(let x=150;x<270;x+=10){
    const a=acc(x,0),y=grade;
    a.box(x,y+10,0,10,3,28,basalt).box(x,y+8.38,0,1.15,.61,22,copper)
      .box(x,y+8.02,0,1,.2,3.8,glass);
    col.addBox(x,0,5,14,0,y+8,y+11.5);
    for(const side of sides){
      const z=side*11;
      if(x%30!==0 || x===150){
        a.box(x,y+4,z,10,10,4,iron).box(x,y+4,z-side*2,1.24,9,.68,copper);
        wall(x,z,10,4,y-1,y+9);
      }else{
        a.box(x,y+6,z,10,5,4,iron);
        col.addBox(x,z,5,2,0,y+3.5,y+8.5);
        dyn.addDoor(col,x,h(x,z),z,0,2.2,3,false);
        for(const s of sides){
          a.box(x+s*3.05,y+1.45,z,3.9,4,2,basalt);
          wall(x+s*3.05,z,3.9,2,y-1,y+3.46);
        }
      }
      a.prim(UNIT.cyl,x,y+6.51,side*8,1.02,10,1.02,copper,0,0,Math.PI/2);
      for(const dx of [-4,4]){
        a.prim(UNIT.cyl,x+dx,y+6.51,side*8,1.27,.32,1.27,brass,0,0,Math.PI/2)
          .box(x+dx,y+4.1,side*8.75,.38,7.7,.49,iron)
          .box(x+dx,y+3.4,side*8.41,.31,.94,.24,glass);
        limb(a,[x+dx,y+5.7,side*8.7],[x+dx,y+8.46,side*5.62],.17,.17,copper);
      }
      a.box(x,y+.19,side*5.8,7.5,.04,.21,brass);
      if(x===150||x===260)pennant(x+(x===150?-5.2:5.2),y+6,z);
    }
  }
  for(const x of [-382,-230,-104,-69,64,108,170,248,430]){
    const z=x>140&&x<270?-17:-10,y=h(x,z),a=acc(x,z);
    a.prim(UNIT.cyl,x,y+1,z,1.55,2.6,1.55,iron).prim(UNIT.cyl,x,y+2.28,z,1.83,.31,1.83,copper);
    wall(x,z,1.6,1.6,y-.3,y+2.45);
    smoke(x,y+2.5,z,'stack');
  }
  const wheel=new GeoAcc(),jets=new GeoAcc();
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    wheel.box(1.12*Math.cos(t),1.12*Math.sin(t),0,.19,.5,.2,brass,0,0,t);
    if(i%4===0)wheel.box(.61*Math.cos(t),.61*Math.sin(t),0,1.25,.15,.15,red,0,0,t);
    jets.prim(UNIT.ico,0,.47*Math.sin(t),Math.cos(t)*7,1.7,1.9,1.9,0xb6ac9c);
  }
  const mat=new MeshLambertNodeMaterial({vertexColors:true});
  const handle=new Mesh(wheel.build(),mat),steam=new Mesh(jets.build(),mat);
  handle.position.set(valve.x,grade+1.47,valve.z);
  steam.position.set(180,grade+1.35,0);steam.visible=false;
  group?.add(handle,steam);
  const post=acc(180,-7);
  post.box(180,grade+.61,-7,.32,1.77,.41,copper)
    .box(180,grade+1.47,-6.99,.51,.55,.43,iron);
  return (seconds:number,m?:Match|null)=>{
    const s=m&&pressure.get(m);
    handle.rotation.z=(s?.held??0)*Math.PI;
    steam.visible=!!s?.active;
    steam.scale.y=1.5+.33*Math.sin(seconds*9);
  };
}
