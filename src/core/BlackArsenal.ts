export const arsenalIds=['mask','pauldron','sabre','tags','cape','raven'] as const;
export type ArsenalId=typeof arsenalIds[number];
export type ArsenalState={open:boolean;owned:ArsenalId[];equipped:ArsenalId[]};
export const newArsenal=():ArsenalState=>({open:false,owned:[],equipped:[]});
export const arsenalGear:Record<ArsenalId,{name:string;slot:string;note:string}>={
  mask:{name:'Death’s Head',slot:'Face',note:'Bone over riveted steel. A rifle strike split the jaw. Someone stitched it back with wire.'},
  pauldron:{name:'Breach plate',slot:'Right shoulder',note:'Three layers of black iron. The outer plate still holds a broken spear point.'},
  sabre:{name:'Broken oath',slot:'Left hip',note:'The blade snapped at the fuller. The guard carries a prisoner’s tally.'},
  tags:{name:'Enemy identification tags',slot:'Chest',note:'The names were struck from the ledger. Someone kept the tags.'},
  cape:{name:'Last standard',slot:'Back',note:'Cut loose from a burning pole. The company stitched its dead into the hem.'},
  raven:{name:'Rook',slot:'Left shoulder',note:'Mechanical reconnaissance raven. Its final order was to return with the names.'}
};
export function validArsenal(value:unknown):value is ArsenalState{
  const s=value as ArsenalState;
  const list=(v:unknown):v is ArsenalId[]=>Array.isArray(v)&&v.length<=arsenalIds.length&&
    new Set(v).size===v.length&&v.every(id=>arsenalIds.includes(id));
  return !!s&&typeof s.open==='boolean'&&list(s.owned)&&list(s.equipped)&&
    (s.open||!s.owned.length)&&s.equipped.every(id=>s.owned.includes(id))&&
    (!s.owned.includes('raven')||s.owned.length===arsenalIds.length);
}

export const seals=['Anvil','Chain','Raven','Blade'] as const;
export const unlockOrder=['Anvil','Blade','Chain','Raven'];
export function pressSeal(sequence:string[],seal:string){
  if(seal!==unlockOrder[sequence.length])return [];
  return [...sequence,seal];
}
