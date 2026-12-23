import * as T from 'three/webgpu';
import { arsenalItem } from '../core/Arsenal';
import { MAKERS, RARITIES } from '../loot/Definitions';
import type { Item } from '../loot/Types';
import { GeoAcc, UNIT } from '../world/Geo';
import { fitOrnaments, inlay } from './LootAppearance';
import { buildModel } from './viewmodel/Equipment';

const dark=0x262c39,leather=0x693e27,trim=0xe3b360,steel=0x8898aa;
const color=(css:string)=>parseInt(css.slice(1),16);

/** Build the inspection piece on demand. The field and range share the
 * weapon model, finish and socket geometry. Other gear uses tabletop scale. */
export function lockerModel(i:Item,mods:string[],material:T.Material,moduleElement?:import('../loot/Definitions').Element){
  const brand=color(MAKERS[i.maker].color), jewel=color(RARITIES[i.rarity].color);
  if(i.kind==='weapon'){
    const w=arsenalItem(i.baseId)!;
    const model=buildModel(w.base,material,undefined,w);
    fitOrnaments(model,{item:i,mods,moduleElement});
    if(model.melee)model.mesh.rotation.z=Math.PI*.46;
    else model.mesh.rotation.y=-Math.PI*.5;
    return model.mesh;
  }
  const a=new GeoAcc();
  const box=a.box.bind(a);
  const stud=(x:number,y:number,z:number,d:number,c:number)=>
    a.prim(UNIT.cyl6,x,y,z,d,d*.4,d,c,Math.PI/2);
  const plate=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>
    a.prim(UNIT.ico,x,y,z,w,h,d,c);
  const sides=[-1,1];
  let tag:[number,number,number,number]=[0,0,1,.63];
  if(i.kind==='skill'){
    // A field relay with articulated outriggers and a lens for each rank.
    plate(0,0,0,1.5,1.26,1.5,brand);
    stud(0,0,.64,.94,dark);stud(0,0,.8,.67,trim);stud(0,0,.91,.45,jewel);
    for(const s of sides)for(const t of sides){
      box(.75*s,.07,.6*t,1.1,.15,.18,dark,0,-s*t*.56);
      const x=1.17*s,z=.87*t;
      a.prim(UNIT.cyl,x,.18,z,.63,.26,.63,brand);
      a.prim(UNIT.cyl,x,.31,z,.55,.12,.55,dark);
      for(let k=0;k<3;k++)box(x,.39,z,.91,.045,.09,steel,0,k*Math.PI/3+t*.21);
      a.prim(UNIT.cyl6,x,.45,z,.16,.12,.16,jewel);
    }
    for(let k=0;k<=i.upgrade;k++)stud((k-i.upgrade/2)*.12,.46,.61,.081,jewel);
    tag=[0,-.28,.94,.43];
  }else if(i.kind==='mech'||i.kind==='vehicle'){
    const engine=i.slot.endsWith('Engine'),armor=i.slot.endsWith('Armor');
    box(0,0,0,1.8,1.04,1.05,dark);
    for(const s of sides){
      box(.9*s,0,0,.22,1.24,1.16,brand);
      for(const t of sides)stud(.89*s,t*.5,.59,.14,trim);
    }
    if(engine){
      for(let k=-2;k<=2;k++){
        box(k*.32,.15,0,.21,1.13,1.24,steel);
        box(k*.32,.71,0,.19,.12,1.15,brand);
        stud(k*.32,-.18,.62,.16,dark);
      }
      tag=[0,.24,.635,.72];
    }else if(armor){
      for(let j=0;j<4;j++)box(0,j*.28-.45,.54,1.6,.32,.21,j%2?brand:steel,-.22);
      tag=[0,.13,.7,.88];
    }else{
      for(let k=0;k<3;k++)stud(0,0,.6+.15*k,1.2-k*.35,[brand,trim,jewel][k]);
      tag=[0,0,1.01,.43];
    }
  }else if(i.kind==='mod'||i.slot.startsWith('tech')){
    const round=['optic','laser','light','module','barrel','suppressor','brake'].includes(i.baseId);
    const long=['barrel','suppressor','stock','bipod'].includes(i.baseId);
    const size=long?2.35:1.46;
    if(round){
      a.prim(UNIT.cyl,0,0,0,.8,size,.8,dark,0,0,Math.PI/2);
      for(const s of sides){
        a.prim(UNIT.cyl,.44*size*s,0,0,.91,.12,.91,brand,0,0,Math.PI/2);
        a.prim(UNIT.cyl,.5*size*s,0,0,.68,.05,.68,jewel,0,0,Math.PI/2);
      }
    }else{
      box(0,0,0,size,.84,.66,brand);
      for(const s of sides)box(s*.42*size,0,0,.18,.88,.78,dark);
      for(let k=0;k<4;k++)box(0,.15-k*.1,-.35,.86,.045,.05,trim);
    }
    box(0,-.44,0,size*.56,.18,.7,steel);
    box(0,0,.39,.87,.32,.08,dark);tag=[0,0,.45,.68];
  }else if(i.slot==='head'||i.slot==='mask'){
    const helm=i.slot==='head';
    plate(0,.17,0,2.1,helm?1.75:1.24,1.95,brand);
    box(0,.07,.72,1.68,.31,.49,dark);
    box(0,.27,.74,1.75,.09,.61,trim);
    for(const s of sides){
      box(.79*s,-.29,.49,.34,.86,.57,brand,0,s*.3,s*.14);
      stud(.7*s,-.38,.82,.24,trim);
      stud(.7*s,-.38,.89,.16,jewel);
      box(.35*s,.04,.97,.48,.08,.04,jewel,0,0,.08*s);
    }
    if(!helm)plate(0,-.38,.72,1.38,.86,.89,steel);
    tag=helm?[0,.48,.87,.8]:[0,-.38,1.1,.82];
  }else if(i.slot==='pack'||i.slot==='belt'){
    const pack=i.slot==='pack',h=pack?1.76:.58;
    box(0,0,0,1.67,h,.63,leather);
    box(0,h*.16,.22,1.62,h*.68,.41,brand);
    for(const s of sides){
      box(.5*s,0,.14,.14,h+.04,.68,dark);
      box(.5*s,.01,.5,.21,.22,.12,trim);
      box(.91*s,-.13,0,.24,.55,.58,brand);
    }
    box(0,-h*.24,.37,.74,h*.46,.34,dark);
    tag=[0,-h*.24,.56,.53];
  }else if(['legs','boots','gloves'].includes(i.slot)){
    const legs=i.slot==='legs',boots=i.slot==='boots';
    const h=legs?1.85:1.16;
    for(const s of sides){
      const x=.46*s;
      box(x,0,0,.75,h,.72,dark);
      box(x,h*.42,0,.79,.16,.77,trim);
      for(let k=0;k<3;k++)box(x,h*.26-k*.21,.3,.78,.26,.26,brand,-.19);
      if(boots)box(x,-.44,.27,.79,.33,1.29,leather);
      if(i.slot==='gloves'){
        box(x-.35*s,-.13,0,.25,.58,.48,leather,0,0,-s*.3);
        for(let k=0;k<4;k++)box(x-.28+k*.186,-.56,0,.16,.49,.56,leather);
      }
      if(legs)plate(x,-.32,.32,.86,.73,.65,steel);
      stud(x,.1,.47,.18,jewel);
    }
    tag=[-.46,h*.25,.46,.52];
  }else{
    plate(0,.01,0,2.16,2.28,1.44,dark);
    for(const s of sides){
      plate(.93*s,.67,0,1.09,.9,1.3,brand);
      box(.94*s,.73,.45,.64,.09,.48,trim,0,0,-s*.28);
      for(let k=0;k<3;k++)box(.38*s,.48-.29*k,.56,.93,.32,.29,brand,0,s*.18,s*.18);
      box(.36*s,-.66,.29,.68,.36,.58,leather);
    }
    stud(0,.1,.78,.51,trim);stud(0,.1,.88,.34,jewel);
    tag=[0,-.31,.77,.68];
  }
  inlay(a,i,...tag);
  return new T.Mesh(a.build(),material);
}

export function disposeLockerModel(mesh:T.Object3D){
  mesh.traverse(child=>{if(child instanceof T.Mesh)child.geometry.dispose();});
  mesh.removeFromParent();
}
