import { frostBuildings } from './Frostfall';
import { UNIT,type GeoAcc } from './Geo';

// The stacks sit outside the parapets, clear of landing pads and catwalks.
export const frostFlues=frostBuildings.filter((_,i)=>i%4===2).map(b=>({
  x:b.x+b.w*.32,y:10.15+b.levels*4,z:b.z-b.d*.5-.58,
}));
export function flues(acc:(x:number,z:number)=>GeoAcc){
  for(const {x,y,z} of frostFlues){
    const g=acc(x,z);
    for(const [dx,h] of [[0,3.3],[-.86,2.52]]){
      const top=y+h-3.3;
      g.prim(UNIT.cyl,x+dx,top-h/2,z,.66,h,.66,0x66413b);
      for(const dy of [.18,.95,1.74])g.prim(UNIT.cyl,x+dx,top-dy,z,.76,.12,.76,0x312e34);
      g.prim(UNIT.cyl,x+dx,top-.05,z,.77,.13,.77,0xabbacb);
      g.prim(UNIT.cyl,x+dx,top+.034,z,.55,.05,.55,0x25252a);
    }
    g.box(x-.43,y-2.94,z+.23,1.92,1.44,1.23,0x714c47);
    g.box(x-.43,y-2.21,z+.23,2.06,.23,1.4,0x414455);
    g.box(x-.43,y-2.04,z+.23,2.09,.135,1.48,0xe2ebf5);
  }
}
