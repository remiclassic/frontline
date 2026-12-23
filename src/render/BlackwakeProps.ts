import * as T from 'three/webgpu';
import type { WakeFixture } from '../sim/Blackwake';
import { TAU } from '../core/math';
import { GeoAcc, UNIT } from '../world/Geo';
import { beam } from './BlackwakeStone';
import { bell, ring } from './BlackwakeDepths';

const sides=[-1,1],pi=Math.PI;
const jet=0x0b1220,iron=0x344053,stone=0x71828f,oak=0x703c2e;
const brass=0xc9833a,leaf=0xffdb8c,fire=0xff7442,mint=0x57f4d4;

/** A physical destination plate on both approaches. Only one texture per
 * route is resident, even when a district has two independent landings. */
export function nameplate(name:string){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const p=canvas.getContext('2d')!;
  p.fillStyle='#141927';p.fillRect(0,0,512,96);
  p.strokeStyle='#e9ad61';p.lineWidth=4;p.strokeRect(5,5,502,86);
  p.strokeStyle='#835c37';p.lineWidth=2;p.strokeRect(11,11,490,74);
  p.fillStyle='#ffe7ab';p.textAlign='center';p.textBaseline='middle';p.font='bold 36px Georgia,serif';
  p.fillText(name.toUpperCase(),256,52,464);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  return new T.MeshBasicNodeMaterial({map,toneMapped:false});
}

function portal(g:GeoAcc,l:GeoAcc,f:WakeFixture){
  const {active}=f,c=active?mint:fire;
  g.box(0,1.44,0,3.6,2.88,.83,iron);
  for(let j=-4;j<=4;j++){
    g.box(j*.31,1.37,0,.293,2.78,.91,active?jet:oak);
    if(j%2===0)g.box(j*.31,1.53,0,.061,3.19,.96,brass);
  }
  for(const s of sides){
    g.box(s*1.56,1.38,0,.48,3.04,1.14,stone);
    for(const y of [.16,.53,2.61])g.box(s*1.56,y,0,.56,.16,1.15,iron);
    l.box(s*1.56,1.54,0,.091,1.73,1.18,c);
    for(const y of [.77,2.23])g.box(0,y,.49*s,2.73,.19,.089,iron);
    g.box(0,1.53,.56*s,.92,.92,.091,brass,0,0,pi/4);
    g.box(0,1.53,.61*s,.78,.78,.041,jet,0,0,pi/4);
    for(const u of sides){
      if(active)l.box(.16*u,1.56,.64*s,.46,.115,.035,c,0,0,-u*.73);
      else l.box(0,1.53,.64*s,.62,.092,.035,c,0,0,u*pi/4);
    }
    g.box(0,3.04,s*.51,3.68,.82,.21,iron);
    for(const u of sides)g.prim(UNIT.ico,s*1.51,3.47,.31*u,.38,.61,.39,brass);
  }
  g.box(0,3.09,0,3.75,.72,1.12,jet);
  l.box(0,3.48,0,1.81,.067,1.14,c);
}

function valve(g:GeoAcc,l:GeoAcc,f:WakeFixture){
  const c=f.active?mint:leaf;
  g.prim(UNIT.cyl,0,.34,0,.93,.89,.93,iron);
  g.prim(UNIT.cyl,0,.26,0,1.02,.12,1.02,brass);
  g.prim(UNIT.cyl,0,.78,0,.68,1.22,.68,iron,pi/2);
  for(const s of sides){
    const z=s*.591;
    ring(g,0,.86,z,.53,.11,f.active?0x2a6f60:0xba3925,12);
    for(let i=0;i<5;i++){
      const a=i/5*TAU+(f.active?.64:0);
      beam(g,[0,.86,z],[Math.sin(a)*.52,.86+Math.cos(a)*.52,z],.073,brass);
    }
    g.prim(UNIT.cyl,0,.86,z,.54,.18,.54,jet,pi/2);
    const n=f.rune??1;
    for(let i=0;i<n;i++)l.box(.12*(i-(n-1)/2),.86,z+s*.1,.056,.32,.027,c);
  }
}

/** Returns false for original sea-fort props. */
export function device(g:GeoAcc,l:GeoAcc,f:WakeFixture){
  const {kind,active}=f,c=active?0x69818a:leaf;
  switch(kind){
    case 'portal':portal(g,l,f);break;
    case 'valve':valve(g,l,f);break;
    case 'trap':
      g.prim(UNIT.cyl16,0,.017,0,2.57,.04,2.57,jet);
      for(let j=-5;j<=5;j++){
        const a=2.38*Math.sqrt(1-j*j/33);
        g.box(.206*j,.048,0,.105,.06,a,iron);
        l.box(.206*j+.097,.051,0,.048,.016,a*.85,fire);
      }
      for(let i=0;i<16;i++){
        const a=i/16*TAU;
        g.box(1.25*Math.sin(a),.064,1.25*Math.cos(a),.51,.091,.11,i%2?brass:jet,0,a);
      }break;
    case 'key':
      g.prim(UNIT.cyl,0,.42,0,.93,.93,.93,iron);
      for(const y of [.14,.87])g.prim(UNIT.cyl,0,y,0,1.32,.16,1.32,brass);
      if(!active){
        ring(l,0,1.93,0,.23,.071,leaf,10);
        l.box(0,1.52,0,.084,.49,.084,leaf);
        for(let i=0;i<2;i++)l.box(.11,1.33+i*.16,0,.23,.08,.091,leaf);
      }break;
    case 'hoard':case 'supply':{
      const prize=kind==='hoard';
      g.box(0,.37,0,1.34,.73,1.3,prize?oak:0x205664);
      g.box(0,.754,0,1.21,.053,1.19,jet);
      for(const s of sides){
        g.box(.49*s,.43,0,.14,.84,1.39,brass);
        l.box(0,.42,s*.67,.48,.12,.035,c);
        if(!prize)l.box(0,.42,s*.67,.12,.49,.035,c);
      }
      if(!active){
        g.box(0,.869,0,1.33,.21,1.33,prize?brass:0x438075);
        if(prize)l.box(0,.99,0,.37,.049,.37,leaf,0,pi/4);
      }else g.box(0,.93,-.56,1.33,.32,.179,iron,-.21);
      break;
    }
    case 'seal':{
      const ash=f.x<0,crystal=ash?0xff7137:0x97ffff;
      for(let j=0;j<4;j++)g.prim(UNIT.cyl,0,.14+j*.28,0,1.48-.16*j,.28,1.48-.16*j,j%2?brass:stone);
      if(!active){
        ring(g,0,1.94,0,.73,.119,brass);
        l.prim(UNIT.cone4,0,2.18,0,.74,.79,.74,crystal,0,pi/4);
        l.prim(UNIT.cone4,0,1.64,0,.74,.32,.74,crystal,pi,pi/4);
        for(const s of sides)g.prim(UNIT.ico,.68*s,1.81,0,.29,.66,.29,jet);
      }else for(const s of sides)g.prim(UNIT.ico,.23*s,1.14,0,.41,.26,.47,crystal);
      break;
    }
    case 'inscription':
      g.box(0,.63,0,1.26,1.44,.81,stone);
      for(const s of sides){
        g.box(0,.88,.46*s,1.16,.89,.143,brass);
        for(let i=-2;i<=2;i++)g.box(0,.87+i*.102,.541*s,.48+(i%3)*.16,.047,.021,oak);
        l.box(0,1.22,.56*s,.26,.07,.022,c);
      }
      g.box(0,.2,0,1.39,.47,1.31,iron);
      break;
    case 'lift':
      g.box(0,.53,0,1.37,1.1,1.36,iron);
      g.box(0,1.07,0,1.42,.21,1.42,brass);
      g.box(0,1.44,0,.18,.81,.18,iron,active?.62:-.62);
      l.box(0,1.76,active?.26:-.26,.69,.21,.21,active?mint:leaf);
      for(const s of sides)for(let i=-1;i<=1;i++)g.box(.28*i,.6,.689*s,.13,.55,.053,brass);
      break;
    case 'trial':
      g.box(0,.14,0,1.33,.28,1.33,iron);
      for(const s of sides)g.box(s*.53,.94,0,.19,1.52,.37,oak);
      g.box(0,1.73,0,1.34,.21,.33,brass);
      bell(g,l,0,.77,0,.86,c);break;
    default:return false;
  }
  return true;
}

/** Each piece turns about its own axle. The clock animation is paused
 * with the simulation and leaves a readable static profile in still mode. */
export function movement(g:GeoAcc,l:GeoAcc,r:number){
  ring(g,0,0,0,r,.17*r,brass,24);
  ring(l,0,0,.076*r,r*.84,.032*r,fire);
  for(let i=0;i<18;i++){
    const a=i*TAU/18,x=Math.sin(a)*r,y=Math.cos(a)*r;
    g.box(x*1.12,y*1.12,0,.14*r,.22*r,.28*r,brass,0,0,-a);
    if(!(i%3)){
      beam(g,[0,0,0],[x,y,0],.13*r,iron);
      g.prim(UNIT.ico,x,y,.1*r,.11*r,.12*r,.14*r,leaf);
    }
  }
  g.prim(UNIT.cyl,0,0,0,.61*r,.52*r,.61*r,iron,pi/2);
  l.prim(UNIT.cyl,0,0,.27*r,.23*r,.089*r,.23*r,fire,pi/2);
}
