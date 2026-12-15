import { Color, Mesh } from 'three/webgpu';
import type { ArmorTheme, ArtisanOutfit } from '../core/ArtisanLook';
import { MAKERS, RARITIES, type Element } from '../loot/Definitions';
import { rolledElement } from '../loot/Finish';
import type { Item, Slot } from '../loot/Types';
import { GeoAcc, UNIT } from '../world/Geo';
import type { Model } from './viewmodel/Equipment';
import { loft, ring, shade, type V3 } from './creatures/Sculpt';
import { closed, metres } from './viewmodel/Tailoring';
import { markSurface, surfaceGeometry } from './viewmodel/Surfaces';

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

export type FieldFinish={item:Item;mods:string[];moduleElement?:Element};
const hex=(css:string)=>parseInt(css.slice(1),16);
const ink=0x282333, bronze=0xb78643, silver=0xc7d9da, gilt=0xffd477;
/** Tiny enamel chips encode the roll on the model and inspection stand.
 * The same seed always gives the same inlay after a save or upgrade. */
export function inlay(a:GeoAcc,item:Item,x:number,y:number,z:number,size:number){
  const dye=hex(MAKERS[item.maker].color),gem=hex(RARITIES[item.rarity].color);
  const element=rolledElement(item);
  const enamel=element==='ember'?0xff6729:element==='frost'?0x70e2ff:element==='shock'?0xe6bcff:gem;
  const n=((item.seed^item.seed>>>11)>>>0);
  for(let k=0;k<7;k++){
    const d=size/7,high=(n>>k&1)===1;
    a.box(x+(k-3)*d,y,z,d*.63,d*(high?2:1),d*.46,high?enamel:dye,0,0,(n>>(k+7)&1)?.36:-.36);
  }
}

/** Raised carving in the profile plane. Each section follows the tangent
 * of the curve, including where a horn turns back on itself. */
type Stroke=[z:number,y:number,width:number][];
function carve(a:GeoAcc,s:number,x:number,depth:number,stroke:Stroke,face:number,rim:number){
  const sections=stroke.map(([z,y,w],i):V3[]=>{
    const p=stroke[Math.max(0,i-1)],q=stroke[Math.min(i+1,stroke.length-1)];
    const du=q[0]-p[0],dv=q[1]-p[1],k=w/Math.hypot(du,dv);
    const at=(u:number,h:number):V3=>[s*(x+depth*h),y+du*k*u,z-dv*k*u];
    return [at(-.8,-.5),at(-1,.27),at(-.73,.77),at(0,1),at(.73,.77),at(1,.27),at(.8,-.5)];
  });
  loft(a,sections,(_,n)=>s*n.x<.5?rim:n.y>.22?shade(face,1.21):n.y<-.25?shade(face,.67):face,closed);
}

function bezel(a:GeoAcc,s:number,x:number,y:number,z:number,r:number,face:number,n=8){
  const layer=(offset:number,k:number)=>ring('x',[s*(x+offset*r),y,z],r*k,r*k,n,{rot:Math.PI/n});
  const start=a.pos.length;
  loft(a,[layer(-.48,.76),layer(-.26,1),layer(.05,.94),layer(.12,.78)],
    (_,m)=>m.y<-.2?shade(bronze,.67):s*m.x>.78?gilt:bronze,{capStart:true});
  markSurface(a,start,'metal');
  loft(a,[layer(.12,.78),layer(.15,.69)],face,{capEnd:true});
}

/** Only installed elements get this framed glyph. Distinguishable shapes
 * still identify the roll when a player's colour settings reduce contrast. */
function glyph(a:GeoAcc,s:number,x:number,y:number,z:number,r:number,element:Element){
  bezel(a,s,x,y,z,r,ink,6);
  const colors={ember:new Color(1.73,.22,.041),frost:new Color(.19,1.16,1.64),shock:new Color(1.46,.62,1.92)};
  const col=colors[element],u=x+r*.23;
  const stroke=(v:number,w:number,len:number,angle:number)=>
    a.prim(UNIT.box,u*s,y+r*v,z+r*w,r*.16,r*len,r*.15,col,angle,0,0,0);
  switch(element){
    case 'ember':
      a.prim(UNIT.ico,u*s,y-r*.18,z,r*.35,r*.73,r*.86,col);
      stroke(.16,-.11,.69,-.32);stroke(.03,.22,.54,.39);
      break;
    case 'frost':
      for(let j=0;j<3;j++)stroke(0,0,1.12,j*Math.PI/3);
      break;
    case 'shock':
      stroke(.22,-.04,.63,-.58);stroke(0,0,.58,Math.PI*.5);stroke(-.22,.04,.63,-.58);
      break;
  }
}

/** Each signature has its own silhouette at the player's end of the piece.
 * The emblem uses the signature key rather than the catalogue's display name. */
function trophy(a:GeoAcc,s:number,item:Item,gem:number){
  switch(item.named){
    case 'ironfang': {
      // A blackened seal cradled by carved ivory and a shorter broken fang.
      carve(a,s,31,9,[[45,8,10],[75,12,25],[110,8,24],[137,5,1]],ink,bronze);
      carve(a,s,42,9,[[91,14,13],[80,27,16],[57,41,12],[29,51,7],[4,48,.5]],
        0xffe9be,0xbe884b);
      carve(a,s,41,8,[[94,3,12],[84,-12,12],[63,-26,8],[40,-31,3]],0xe2c297,gilt);
      carve(a,s,51,1.3,[[82,27,1],[56,40,2],[31,49,.25]],0x945531,bronze);
      bezel(a,s,49,8,93,23,0x201820);
      for(let j=0;j<3;j++)a.box(s*54,8,86+7*j,3,21-Math.abs(j-1)*6,3,j===1?gem:gilt,.26);
      break;
    }
    case 'laststand': {
      // Three crenellations over a layered blue stone escutcheon.
      carve(a,s,31,11,[[39,7,3],[71,6,24],[103,4,35],[142,7,27],[171,12,2]],0x40475b,bronze);
      for(let j=0;j<3;j++){
        const z=69+32*j,h=j===1?63:50;
        carve(a,s,40,8,[[z,-2,11],[z,h-10,12],[z,h,13]],j===1?0xa1b3ba:0x748393,silver);
        a.box(s*49,h-7,z,4,5,25,gilt);
        a.box(s*49,h-20,z,4,12,4,ink);
      }
      carve(a,s,48,7,[[67,17,2],[80,8,10],[101,-9,17],[124,8,10],[138,17,2]],0x293456,gilt);
      bezel(a,s,55,7,101,21,0x243352,6);
      a.prim(UNIT.ico,s*59,7,101,9,23,16,gem);
      break;
    }
    case 'stormcaller': {
      // A bifurcated storm-glass crest over deep violet lacquer.
      carve(a,s,29,10,[[67,9,6],[95,10,22],[125,9,27],[166,3,3]],0x333151,bronze);
      for(const k of [-1,1]){
        carve(a,s,43,9,[[92,9,9],[106,10+k*19,11],[131,10+k*26,10],[163,10+k*43,.6]],
          0x7062cf,silver);
        carve(a,s,52,2,[[102,10+k*17,2],[131,10+k*26,3],[150,10+k*36,.5]],0xc6eaff,gilt);
      }
      bezel(a,s,52,10,98,21,0x322663,6);
      a.prim(UNIT.ico,s*58,10,98,15,27,21,gem);
      a.prim(UNIT.ico,s*65,11,98,6,11,7,new Color(.56,1.15,1.78));
      break;
    }
  }
}

/** A single extra vertex-colour mesh per held item. Small enamel fittings
 * follow the model sockets without changing the hands, pose or sight line. */
export function fitOrnaments(model:Model,{item,mods,moduleElement}:FieldFinish) {
  const a=new GeoAcc(), dye=hex(MAKERS[item.maker].color), gem=hex(RARITIES[item.rarity].color);
  const short=model.base==='pistol', x=short?22:model.base==='lmg'?36:31;
  const y=short?24:-8, z=short?-87:-108;
  const element=rolledElement(item);
  const extra=mods.includes('module')&&moduleElement!==element?moduleElement:undefined;
  if (model.melee) {
    a.prim(UNIT.cyl6,0,-9,0,52,13,52,dye);
    a.prim(UNIT.cyl6,0,-16,0,53,3,53,gem);
    if (mods.includes('module')) a.prim(UNIT.ico,0,-157,0,53,42,53,gem);
    inlay(a,item,0,-8,25,28);
    for(const s of [-1,1]){
      if(element)glyph(a,s,mods.includes('module')?24:19,-162,0,12,element);
      if(extra)glyph(a,s,25,-8,0,10,extra);
    }
  } else {
    for (const side of [-1,1]) {
      // The narrow rear plaque leaves the base model's heraldry visible.
      const seal=short?3:9, h=short?27:-13, r=short?8:13;
      carve(a,side,x,5,[[seal-6*r,h,1],[seal-5*r,h,r*.77],[seal+1.2*r,h,r*.84],
        [seal+2.37*r,h,1]],dye,bronze);
      bezel(a,side,x+6,h,seal,r,gem);
      const pattern=(item.seed>>>4)&255;
      for(let j=0;j<8;j++){
        const bit=pattern>>j&1;
        a.box(side*(x+5),h+.23*r,seal-r*(1.3+j*.36),2,bit?r*.51:r*.32,r*.16,bit?gem:gilt,.45*side);
      }
      for (let n=0;n<=item.rarity;n++)a.box(side*(x+5),h-r*.31,seal-r*(1.3+n*.36),2,r*.32,r*.16,ink,-.37);
      if(element)glyph(a,side,x+9,h,seal,r*.78,element);
      if(extra)glyph(a,side,x+5,h,seal-4.9*r,r*.87,extra);
      if(item.named)trophy(a,side,item,gem);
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
  const finish=new Mesh(surfaceGeometry(metres(a),a),model.mesh.material);
  finish.name=item.name+' · Inlay';
  finish.frustumCulled=false;
  model.mesh.add(finish);
  return ()=>{finish.removeFromParent();finish.geometry.dispose();};
}
