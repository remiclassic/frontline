import { arsenalItem } from '../../core/Arsenal';
import { MAKERS, RARITIES } from '../../loot/Definitions';
import type { Item, Profile } from '../../loot/Types';
import { fin, mix, plate, type V3 } from '../../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../../world/Geo';

export interface RackDisplay {
  item:Item;
  mods:string[];
}

/** The room owns a frame only. Displaying equipment never creates a second
 * item or a reference in the housing save that can go stale after a sale. */
export function rackDisplay(p:Profile):RackDisplay|undefined {
  // Newer saves can track melee separately. Older lockers use secondary.
  const equipped=p.equipped as typeof p.equipped & { melee?:string };
  for(const equippedId of [equipped.primary,equipped.secondary,equipped.melee]){
    if(!equippedId)continue;
    const item=p.items.find(i=>i.id===equippedId);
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

/** Keep the silhouettes readable in a small room batch. Relief details are
 * shallow, with a brass cut edge and a highlight along the fold of each leaf. */
function relief(a:GeoAcc,id:string,colour:number,n:number) {
  const ivory=0xffedc5, sky=mix(colour,0xfffdf8,.54);
  const petal=(x:number,y:number,u:number,v:number,w:number,c:number,z=.148)=>{
    const d=w/Math.hypot(u-x,v-y),dx=(v-y)*d,dy=(x-u)*d;
    const p:V3=[x,y,z],q:V3=[u,v,z+.009];
    fin(a,p,[x+(u-x)*.36+dx,y+(v-y)*.36+dy,z-.006],q,.014,c);
    fin(a,p,[x+(u-x)*.36-dx,y+(v-y)*.36-dy,z-.006],q,.014,mix(c,ivory,.32));
  };
  const stone=(x:number,y:number,w:number,c:number,z=.156)=>
    a.prim(UNIT.ico,x,y,z,w,w,.026,c);
  const bow=(x:number,y:number,r:number,t:number,angle:number,sweep:number,c:number)=>{
    const at=(i:number,k:number):V3=>[x+k*Math.cos(angle+sweep*i/6),y+k*Math.sin(angle+sweep*i/6),.147];
    for(let i=0;i<6;i++){
      const b=[at(i,r),at(i+1,r),at(i+1,r-t),at(i,r-t)];
      plate(a,b,[0,0,1],.019,c,brass);
    }
  };
  const fan=(x:number,y:number,spread:number,k:number,c:number,turn=0)=>{
    for(let i=0;i<k;i++){
      const ang=turn+spread*(i/(k-1)-.5);
      const r=.178-.047*Math.abs(i/(k-1)-.5);
      petal(x,y,x+r*Math.sin(ang),y+r*Math.cos(ang),.035,i%2===0?c:sky,.146+i*.0015);
    }
    stone(x,y,.075,gold,.163);
  };
  switch(id) {
    case 'rifle':
      bow(-.44,.4,.174,.043,.3,2.54,walnut);
      stone(-.05,.484,.145,0x903727,.144);
      for(const s of [-1,1]){
        petal(-.05,.433,-.05+s*.054,.551,.028,gold,.163);
        petal(-.05+s*.009,.478,-.05+s*.044,.491,.007,ink,.17);
      }
      break;
    case 'minnow':
      for(const s of [-1,1])petal(-.26,.509,-.471,.507+s*.119,.054,0x39a7a7);
      for(let j=0;j<5;j++)petal(-.22+j*.075,.534,-.147+j*.075,.467,.026,j%2?ivory:0x6bc3c7);
      stone(.245,.514,.076,ivory);
      stone(.25,.52,.04,ink,.166);
      break;
    case 'bluejay':
      for(let i=0;i<2;i++){
        const u=-.434-i*.034,v=.675-i*.107;
        petal(.1,.48-i*.045,u,v,.064,i?0x24467c:0x347ae0,.144+i*.009);
        petal(.06,.49-i*.045,u+.05,v-.014,.009,ivory,.157+i*.01);
      }
      break;
    case 'rosehip':
      for(let j=0;j<5;j++){
        const t=j*Math.PI*.4;
        stone(.062+Math.sin(t)*.099,.49+Math.cos(t)*.1,.137,j%2?0xbd314a:0xf8726e,.148);
        petal(.062,.49,.062+Math.sin(t)*.123,.49+Math.cos(t)*.123,.011,gold,.16);
      }
      stone(.062,.49,.124,0x8f152e,.167);
      break;
    case 'winterblade':
      for(const s of [-1,1]){
        petal(-.141,.45,-.028,.45+s*.194,.048,0x78d5ff);
        petal(.114,.448,.39,.45+s*.046,.024,0x74cdf7,.155);
      }
      petal(-.082,.447,.559,.507,.021,0xd5ffff,.16);
      break;
    case 'starfall':
      bow(.451,.477,.164,.02,.64,3.61,gold);
      bow(.451,.477,.139,.019,3.82,3.58,ivory);
      for(let j=0;j<5;j++){
        const t=j*Math.PI*.4;
        petal(.451,.477,.451+Math.sin(t)*.106,.477+Math.cos(t)*.106,.03,sky,.155);
      }
      stone(.451,.477,.07,colour,.168);
      break;
    case 'stormwing':
      for(let i=0;i<3;i++){
        petal(.397,.487-i*.017,.06+i*.047,.676-i*.101,.048,i===1?colour:sky,.15+i*.004);
      }
      stone(.397,.485,.118,brass);
      stone(.397,.485,.09,colour,.166);
      break;
    case 'silverclaw': case 'copperhead':
      for(let i=0;i<(id==='silverclaw'?3:1);i++)
        petal(.31-i*.075,.527,.24-i*.067,.305+i*.026,id==='silverclaw'?.04:.101,id==='silverclaw'?ivory:0xd28952);
      break;
    case 'pebble': case 'brassjack':
      stone(.112,.458,.223,id==='pebble'?steel:brass,.14);
      stone(.112,.458,.151,ink,.153);
      stone(.112,.458,.106,id==='pebble'?sky:gold,.164);
      break;
    case 'pistol': case 'lmg': case 'kingsguard': case 'doorkeeper': case 'oathkeeper':
      fan(.159,.481,1.62,3,gold);
      break;
    case 'sabre': case 'moonhook': case 'badger': case 'timber': case 'hatchet':
      if(id==='sabre')bow(-.33,.46,.191,.033,2.75,3.34,gold);
      else if(id==='moonhook')bow(.337,.419,.194,.05,-.46,4.42,ivory);
      else if(id==='badger'){
        for(const s of [-1,1])petal(.366,.449,.499,.451+s*.213,.075,steel);
      }else{
        const c=id==='hatchet'?0xd48447:steel;
        bow(.321,.442,.258,.082,-.88,1.75,c);
      }
      break;
    case 'dirk': case 'briar':
      fan(-.141,.458,1.54,id==='dirk'?5:3,id==='dirk'?0x984ebb:0x68a251,-.51);
      break;
    case 'acorn': case 'rowan':
      if(id==='acorn')bow(.362,.418,.18,.058,.17,2.81,oak);
      else for(let i=0;i<3;i++)stone(.321+i*.055,.534-i%2*.043,.074,0xcb3635);
      break;
    case 'moonpool': case 'dewburst': case 'flarefin': case 'briarstar': case 'cindercone': case 'sunshard':
      if(id==='moonpool')bow(.45,.481,.157,.046,1.23,4.8,ivory);
      else fan(.45,.48,1.34+n*.25,3+n%4,id==='cindercone'?0xfd7043:colour,n%2?.64:-.42);
      stone(.45,.48,.114,colour,.166);
      break;
    case 'galefeather': case 'skylark': case 'nightglider':
      fan(.396,.479,1.67,3+n%3,colour,id==='skylark'?-.48:-1.07);
      break;
    case 'frostfang': case 'beastbreaker': case 'emberdrake': case 'stonemaw':
      for(const s of [-1,1]){
        petal(.46,.491,.48+s*.12,.278+n%3*.027,.049,sky);
        petal(.457,.494,.426+s*.121,.603+n%2*.067,.044,colour);
      }
      stone(.46,.491,.094,colour,.164);
      break;
    case 'rosehart': case 'bloodbloom': case 'thornback': case 'cragbell':
      fan(.459,.484,id==='thornback'?1.81:5.42,4+n%3,colour,n*.4);
      break;
    case 'dmr': case 'smr': case 'sandlark': case 'pipit': case 'sunhawk': case 'swift':
    case 'brine': case 'vanguard': case 'locust': case 'carbine': case 'pdw':
      for(let j=0;j<2+n%3;j++)
        petal(-.272,.45+j*.012,-.657+j*.043,.636-j*.081,.047,j%2?sky:colour,.144+j*.003);
      break;
    case 'ironwood': case 'ashguard': case 'tamarack': case 'foxglove': case 'oakhammer':
    case 'grandfir': case 'thornstrike': case 'treeline': case 'whisper': case 'foxfire':
    case 'cloudpine': case 'thunderbark': case 'blackthorn':
      for(let j=0;j<3+n%2;j++)petal(.111+j*.061,.431,.02+j*.078,.653-j*.031,.035,j%2?0x51733c:colour);
      break;
    case 'kingtide': case 'jetty': case 'mariner': case 'skiff': case 'seaglass':
    case 'downpour': case 'drift': case 'breakwater': case 'foghorn': case 'dustdevil':
      bow(.276,.46,.134,.032,.035+n*.129,3.71,sky);
      petal(.183,.415,.457,.531,.04,colour);
      break;
    case 'suncrest': case 'northstar': case 'oxcart': case 'sundial': case 'sandstorm':
      bow(.23,.479,.151,.026,.68,5.96,brass);
      fan(.23,.48,5.46,6+n%2,colour,.4*n);
      break;
    case 'highpass': case 'snowblind': case 'avalanche': case 'frostline': case 'cairn':
    case 'mountaincat': case 'dunestag': case 'boarbell': case 'ironfang':
      for(const s of [-1,1])petal(.253+s*.068,.435,.242+s*(.038+n*.018),.639-s*.029,.079,s>0?colour:sky);
      break;
    default:
      // Bell towers, stone archways and battlement profiles.
      bow(.203,.457,.131,.039,0,Math.PI,brass);
      for(let j=-1;j<2;j++)a.box(.201+j*.093,.559,.144,.062,.084+(j===0?.064:n*.004),.022,j===0?colour:steel);
      break;
  }
}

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
    if([1,2,4,5,7,8].includes(n)){
      part(.144,.45,.68,.065,oak);
      if(item.baseId!=='moonhook'){
        part(.375,.45,.26,.244,steel);
        part(.375,.45,.176,.292,paint);
      }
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
    }else if(f==='hunt'||f==='launcher')jewel(.26,.48,.14,color);
  }
  relief(a,item.baseId,color,n);
  if(item.named){
    // Raised ivory tracery on the named locker editions.
    for(const s of [-1,1])inlay(-.459,.446+s*.033,.173,.016,0xffebbd,s*.224);
    jewel(-.459,.446,.071,tier);
  }
  // The lower plaque counts rarity from one to seven. Each top stud is an upgrade.
  box(0,.138,.06,.53,.087,.04,walnut);
  for(let i=0;i<=item.rarity;i++)box((i-item.rarity*.5)*.068,.138,.089,.038,.038,.021,tier,.785);
  for(let i=0;i<item.upgrade;i++)jewel((i-(item.upgrade-1)*.5)*.052,.724,.042,gold);
}
