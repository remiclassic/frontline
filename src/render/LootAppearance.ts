import { Mesh } from 'three/webgpu';
import type { ArmorTheme, ArtisanOutfit } from '../core/ArtisanLook';
import { MAKERS, RARITIES } from '../loot/Definitions';
import type { Item, Slot } from '../loot/Types';
import { GeoAcc, UNIT } from '../world/Geo';
import type { Model } from './viewmodel/Equipment';
import { metres } from './viewmodel/Tailoring';

const dyes:Record<string, ArmorTheme>={
  ironroot:'emberdrake',foxfire:'tidebreaker',stonepaw:'stonemaw',thunderforge:'stonemaw',
  hollowtech:'stormwing',wildfang:'thornback',northwind:'frostfang',meridian:'emberdrake'
};
const styles:Partial<Record<Slot,keyof ArtisanOutfit>>={
  head:'helmet',chest:'uniform',gloves:'gloves',legs:'leggings',boots:'boots',mask:'scarf',belt:'shoulders'
};

/** Apply dyes only to unclaimed parts of the player's outfit. A tailored
 * piece, class regalia or Hollow Night skin always wins over the field look.
 * Reuse the species-specific rig and a finite set of cached geometry keys. */
export function lootLook(base:ArtisanOutfit,gear:Partial<Record<Slot,Item>>):ArtisanOutfit {
  const look={...base};
  for (const [key,style] of Object.entries(styles)) {
    const item=gear[key as Slot];
    if (item && (!look[style] || look[style]==='standard')) look[style]='made-'+dyes[item.maker];
  }
  const pack=gear.pack;
  if (pack && look.pack==='standard') look.pack=pack.named==='mercy'?'aid':pack.rarity>=3?'radio':'ruck';
  return look;
}

export type FieldFinish={item:Item;mods:string[]};
const hex=(css:string)=>parseInt(css.slice(1),16);
const ink=0x282333, bronze=0xb78643, silver=0xc7d9da;
/** Tiny enamel chips encode the roll on the model and inspection stand.
 * The same seed always gives the same inlay after a save or upgrade. */
export function inlay(a:GeoAcc,item:Item,x:number,y:number,z:number,size:number){
  const dye=hex(MAKERS[item.maker].color),gem=hex(RARITIES[item.rarity].color);
  const element=item.affixes.find(f=>['ember','frost','shock'].includes(f.stat))?.stat;
  const enamel=element==='ember'?0xff6729:element==='frost'?0x70e2ff:element==='shock'?0xe6bcff:gem;
  const n=((item.seed^item.seed>>>11)>>>0);
  for(let k=0;k<7;k++){
    const d=size/7,high=(n>>k&1)===1;
    a.box(x+(k-3)*d,y,z,d*.63,d*(high?2:1),d*.46,high?enamel:dye,0,0,(n>>(k+7)&1)?.36:-.36);
  }
}

/** A single extra vertex-colour mesh per held item. Small enamel fittings
 * follow the model sockets without changing the hands, pose or sight line. */
export function fitOrnaments(model:Model,{item,mods}:FieldFinish) {
  const a=new GeoAcc(), dye=hex(MAKERS[item.maker].color), gem=hex(RARITIES[item.rarity].color);
  const short=model.base==='pistol', x=short?22:model.base==='lmg'?36:31;
  const y=short?24:-8, z=short?-87:-108;
  if (model.melee) {
    a.prim(UNIT.cyl6,0,-9,0,52,13,52,dye);
    a.prim(UNIT.cyl6,0,-16,0,53,3,53,gem);
    if (mods.includes('module')) a.prim(UNIT.ico,0,-157,0,53,42,53,gem);
    inlay(a,item,0,-8,25,28);
  } else {
    for (const side of [-1,1]) {
      const sx=side*x;
      a.box(sx,y,z,8,23,short?90:162,ink);
      a.box(sx+4*side,y,z,3,17,short?86:158,dye);
      const seal=z+(short?24:44);
      a.prim(UNIT.cyl6,sx+6*side,y,seal,29,6,29,bronze,0,0,Math.PI/2);
      a.prim(UNIT.ico,sx+10*side,y,seal,11,20,20,gem);
      const pattern=(item.seed>>>4)&255;
      for(let j=0;j<8;j++){
        const bit=pattern>>j&1;
        a.box(sx+side*6,y,z+10-j*(short?5:9),2,bit?11:6,short?2:4,bit?gem:bronze,.45*side);
      }
      for (let n=0;n<=item.rarity;n++) a.box(sx+side*6,y,seal-18-7*n,3,14,3,ink,-.37);
      if (item.named) {
        // Named designs carry an enamel crest and forked ivory inlay.
        for (const k of [-1,1]) a.box(sx+8*side,y+8*k,z-39,5,5,54,silver,k*.21);
        a.prim(UNIT.ico,sx+9*side,y,z-39,13,26,23,gem);
      }
    }
    const tip=model.muzzle.z*1000, center=model.muzzle.y*1000;
    const collar=(offset:number,width:number,depth:number,color:number)=>
      a.prim(UNIT.cyl,0,center,tip+offset,width,depth,width,color,Math.PI/2);
    for (const mod of mods) {
      switch(mod) {
        case 'optic': {
          const lens=model.sight.z*1000;
          if (short) a.box(0,50,-20,29,5,34,dye);
          else if (model.base==='dmr') {
            a.prim(UNIT.cyl,0,88,-59,68,11,68,dye,Math.PI/2);
            a.prim(UNIT.cyl,0,88,-71,69,5,69,gem,Math.PI/2);
          } else {
            for (const side of [-1,1])a.box(27*side,83,lens,10,50,26,dye);
            a.box(0,108,lens,64,8,26,gem);
          }
          break;
        }
        case 'barrel': collar(65,32,60,dye);collar(86,37,7,gem);break;
        case 'suppressor': collar(19,short?45:52,short?44:82,ink);collar(4,short?47:54,7,dye);break;
        case 'brake': for (let n=0;n<4;n++)collar(2+n*9,42,6,n?bronze:gem);break;
        case 'stock': for(const s of [-1,1])a.box(24*s,4,119,7,59,65,dye,-.17);break;
        case 'grip': a.box(0,-32,17,37,28,43,dye,.23);break;
        case 'bipod': for (const s of [-1,1])a.box(s*35,-41,tip*.55,12,40,110,bronze,-.23);break;
        case 'magazine': case 'ammo': {
          const length=model.base==='lmg'?110:short?32:48;
          for (const s of [-1,1])a.box(s*length/2,mod==='magazine'?-64:-82,model.magPos.z*1000,7,10,short?42:64,mod==='magazine'?dye:gem);
          break;
        }
        case 'laser': case 'light': {
          const size=mod==='light'?29:18;
          a.prim(UNIT.cyl,-x-4,y+13,z-40,size,59,size,ink,Math.PI/2);
          a.prim(UNIT.cyl,-x-4,y+13,z-10,size+1,6,size+1,mod==='light'?0xffefae:0xff5253,Math.PI/2);
          break;
        }
        case 'receiver': for(const s of [-1,1])a.box(x*s,y+17,z+21,9,7,71,silver);break;
        case 'module': a.prim(UNIT.ico,-x-10,y,z-18,26,33,29,gem);break;
      }
    }
  }
  const finish=new Mesh(metres(a),model.mesh.material);
  finish.name=item.name+' · Inlay';
  finish.frustumCulled=false;
  model.mesh.add(finish);
  return ()=>{finish.removeFromParent();finish.geometry.dispose();};
}
