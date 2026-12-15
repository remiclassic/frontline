import { FIELD_IDS, type FieldId } from '../core/FrontierLedger';
import type { PowerId } from './SkillCatalog';
import { roll } from './Economy';
import { countedMaterial, PARTS, type Cost, type Offer, type Profile, type Slot } from './Types';

type Part=keyof typeof PARTS;
type Pattern={name:string;part:Part;set:string;armor:Slot;skill:PowerId;machine:Slot};
export const BEAST_PATTERNS:Record<FieldId,Pattern>={
  razorbug:{name:'Razorbug',part:'scale',set:'storm',armor:'gloves',skill:'spring',machine:'vehicleEngine'},
  burrower:{name:'Burrower',part:'bone',set:'demo',armor:'belt',skill:'roots',machine:'mechArmor'},
  spitter:{name:'Spitter',part:'venom',set:'surgeon',armor:'mask',skill:'mending',machine:'vehicleSystem'},
  nightstalker:{name:'Night Stalker',part:'claw',set:'ghost',armor:'boots',skill:'veil',machine:'mechEngine'},
  ironclaw:{name:'Ironclaw',part:'claw',set:'engineer',armor:'pack',skill:'sentry',machine:'vehicleArmor'},
  thornback:{name:'Thornback',part:'horn',set:'hunter',armor:'chest',skill:'bulwark',machine:'mechArmor'},
  frostfang:{name:'Frostfang',part:'crystal',set:'hunter',armor:'head',skill:'tracker',machine:'vehicleEngine'},
  stormwing:{name:'Stormwing',part:'bone',set:'storm',armor:'legs',skill:'grapple',machine:'mechEngine'},
  broodmother:{name:'Broodmother',part:'venom',set:'surgeon',armor:'pack',skill:'rally',machine:'vehicleSystem'},
  tidebreaker:{name:'Tidebreaker',part:'scale',set:'fortress',armor:'chest',skill:'recall',machine:'vehicleArmor'},
  stonemaw:{name:'Stonemaw',part:'horn',set:'hunter',armor:'gloves',skill:'cache',machine:'mechSystem'},
  worldbreaker:{name:'Worldbreaker',part:'crystal',set:'hunter',armor:'boots',skill:'jammer',machine:'mechSystem'}
};

export function harvestPart(id:FieldId,risk:number,breaks:number):Cost{
  return {[BEAST_PATTERNS[id].part]:1+Number(risk>=2)+Math.min(3,Math.max(0,breaks))};
}
export function harvestText(cost:Cost){
  const part=(Object.keys(PARTS) as Part[]).find(k=>cost[k]);
  return part?' · '+cost[part]+' '+countedMaterial(part,cost[part]!).toLowerCase():'';
}

/** Species unlocks are permanent. Compatible animals share a component so
 * spare materials from earlier hunts stay useful on harder expeditions. */
export function beastPatterns(p:Profile):Offer[]{
  return FIELD_IDS.flatMap(id=>{
    const {name,part,set,armor,skill,machine}=BEAST_PATTERNS[id];
    const options=[
      {slot:armor,set},
      {kind:'skill',baseId:skill},
      {slot:machine}
    ] as const;
    return options.map((o,index)=>{
      const key='hunt-'+id+'-'+index;
      const item=roll(p,name+' · Workshop','forge-'+p.next+'-'+key,{rarity:3,...o});
      const cost:Cost={credits:110+10*index,[part]:index===2?2:1,hide:1,tech:1};
      return {id:key,name:item.name,item,description:name+' · '+item.description,cost,
        locked:p.hunts[id]?undefined:'Hunt '+name+' first'};
    });
  });
}
