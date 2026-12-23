/** These expeditions use the Survival launch slot and own their scoring rules. */
export const expeditions:Record<string,{name:string;crew:number;boats?:boolean}>={
  glacier:{name:'Glacier expedition',crew:8},
  cairns:{name:'Great Hunt · migration rescue',crew:8},
  ledger:{name:'Archive expedition',crew:6},
  farlantern:{name:'Naval Survival',crew:8,boats:true},
  whirlpool:{name:'Naval Expedition',crew:8,boats:true},
  sounding:{name:'Deep-Sea Expedition',crew:8},
};

export function atlasActivity(id:string,mode:string){
  if(mode==='survival'){
    if(id==='reedlight')return 'Ferry extraction';
    if(id==='hollow')return 'Hollow Night';
    return expeditions[id]?.name;
  }
  if(mode==='conquest'){
    if(id==='lanternfleet')return 'Naval Assault';
    if(id==='chainhaven')return 'Airship Assault';
    if(id==='exchange')return 'Underground Conquest';
  }
  if(mode==='koth' && id==='meridian')return 'King of the Hill · moving shadow';
}
