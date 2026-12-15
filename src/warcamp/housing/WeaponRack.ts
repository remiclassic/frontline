import { arsenalItem } from '../../core/Arsenal';
import { MAKERS, RARITIES } from '../../loot/Definitions';
import type { Item, Profile } from '../../loot/Types';
import { mix, plate } from '../../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../../world/Geo';

export interface RackDisplay {
  item:Item;
  mods:string[];
}

/** The room owns a frame only. Displaying equipment never creates a second
 * item or a reference in the housing save that can go stale after a sale. */
export function rackDisplay(p:Profile):RackDisplay|undefined {
  for(const slot of ['primary','secondary'] as const){
    const item=p.items.find(i=>i.id===p.equipped[slot]);
    if(!item||item.kind!=='weapon'||item.stash||item.junk)continue;
    const mods=(p.mods[item.id]??[]).flatMap(id=>p.items.find(i=>i.id===id)?.baseId??[]);
    return {item,mods};
  }
}

export function rackLabel(display?:RackDisplay){
  if(!display)return 'The hooks are empty. Equip a weapon in the field locker.';
  const {item,mods}=display;
  return [item.name,RARITIES[item.rarity].name,MAKERS[item.maker].name,
    item.score+' GS',mods.length+' fitted'].join(' · ');
}

const walnut=0x5d3024, oak=0x995333, brass=0xb56c32, gold=0xffdc81, ink=0x252333, steel=0x788494;
const hex=(code:string)=>parseInt(code.slice(1),16);

/** A carved relief of the locker silhouette. Keep it in the existing room
 * batch, including the enamel, upgrade studs and non-colour rarity marks. */
export function drawRack(a:GeoAcc,dye:number,display?:RackDisplay){
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,angle=0)=>
    a.box(x,y,z,w,h,d,c,0,0,angle);
  const tier=display?hex(RARITIES[display.item.rarity].color):brass;
  box(0,.42,0,1.6,.82,.048,walnut);
  box(0,.42,.025,1.5,.71,.018,mix(dye,ink,.56));
  for(const side of [-1,1]){
    box(0,.42+side*.374,.023,1.66,.08,.075,oak);
    box(0,.42+side*.338,.06,1.5,.016,.018,gold);
    box(side*.779,.42,.023,.078,.83,.074,oak);
    box(side*.74,.42,.06,.014,.685,.018,brass);
    for(const y of [.065,.775]){
      box(side*.776,y,.059,.085,.085,.026,brass,.785);
      box(side*.776,y,.076,.046,.046,.021,gold,.785);
    }
    box(side*.355,.394,.067,.032,.146,.079,brass);
    box(side*.355,.329,.09,.04,.042,.112,gold);
    box(side*.355,.361,.141,.04,.07,.02,brass);
  }
  if(!display){
    for(const size of [.252,.196,.123,.068]){
      box(0,.42,.06-size*.06,size,size,.027,
        size===.252?brass:size===.196?dye:size===.123?gold:walnut,Math.PI/4);
    }
    return;
  }
  const {item,mods}=display;
  const {family:f,variant:n,color}=arsenalItem(item.baseId)!;
  const paint=hex(MAKERS[item.maker].color);
  const dark=mix(paint,ink,.68);
  const part=(x:number,y:number,w:number,h:number,c:number,angle=0)=>box(x,y,.104,w,h,.058,c,angle);
  const inlay=(x:number,y:number,w:number,h:number,c:number,angle=0)=>box(x,y,.136,w,h,.012,c,angle);
  const jewel=(x:number,y:number,size:number,c:number)=>a.prim(UNIT.ico,x,y,.148,size,size,.036,c);
  if(f==='melee'){
    part(-.35,.45,.53,.075,oak);
    for(let i=0;i<4;i++)inlay(-.54+i*.09,.45,.029,.083,paint,-.2);
    if([1,2,4,7,8].includes(n)){
      part(.144,.45,.68,.065,oak);
      part(.375,.45,.26,.244,steel);
      part(.375,.45,.176,.292,paint);
      jewel(.375,.45,.106,tier);
    }else{
      plate(a,[[-.14,.39,.132],[.404,.39,.132],[.62,.53,.132],[-.14,.51,.132]],[0,0,1],.04,steel);
      inlay(.143,.459,.528,.036,paint);
      part(-.14,.45,.047,.295,gold);
      jewel(-.14,.45,.083,tier);
    }
  }else if(f==='pistol'){
    part(0,.5,.7,.156,steel);
    part(-.22,.34,.177,.249,oak,-.25);
    inlay(0,.51,.713,.09,paint);
    inlay(-.22,.34,.117,.226,dark,-.25);
    jewel(-.22,.34,.08,tier);
  }else{
    const compact=f==='smg'||f==='carbine', broad=f==='heavy'||f==='light';
    const end=(compact?.491:.632)-n%3*.017;
    part(-.461,.444,.339,.13,oak,.068);
    part(-.594,.424,.066,.209,dark);
    part(-.232,.35,.082,.184,walnut,-.24);
    part(.384,.48,(end-.384)*2,f==='launcher'?.194:f==='shotgun'?.104:.065,steel);
    part(end,.48,.077,.094,dark);
    if(mods.includes('suppressor'))part(.602,.48,.166,.114,ink);
    part(.044,.457,broad?.21:.118,.188,dark,broad?0:.22);
    part(.044,.336,broad?.21:.118,mods.includes('magazine')?.19:.108,dark,broad?0:.22);
    part(0,.474,.73,broad?.167:.149,ink);
    inlay(0,.482,.716,.116,paint);
    inlay(-.16,.484,.225,.072,dark);
    inlay(.232,.48,.202,.116,f==='battle'||f==='shotgun'?oak:dark);
    for(let i=0;i<=n%4;i++)inlay(.163+i*.043,.478,.012,.083,gold,.18);
    jewel(-.155,.48,.077,tier);
    if(mods.includes('optic')||f==='marksman'||f==='sniper'){
      part(-.079,.592,.312,.05,dark);
      for(const x of [-.22,.06])part(x,.592,.044,.083,brass);
    }else if(f==='hunt'){
      for(let i=0;i<3;i++)part(-.094+i*.091,.569,.053,.103,color,.44);
    }else if(f==='launcher')jewel(.26,.48,.14,color);
  }
  // The lower plaque counts rarity from one to seven. Each top stud is an upgrade.
  box(0,.138,.06,.53,.087,.04,walnut);
  for(let i=0;i<=item.rarity;i++)box((i-item.rarity*.5)*.068,.138,.089,.038,.038,.021,tier,.785);
  for(let i=0;i<item.upgrade;i++)jewel((i-(item.upgrade-1)*.5)*.052,.724,.042,gold);
}
