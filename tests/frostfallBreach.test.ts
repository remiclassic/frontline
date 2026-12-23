import {expect,it} from 'vitest';
import {FrostBreach,warningTime} from '../src/sim/FrostBreach';
import {frostBuildings} from '../src/world/Frostfall';

const lot=(id:string)=>frostBuildings.find(b=>b.id===id)!;
const ward=lot('ward'),p={x:ward.x,z:ward.z,y:8};

it('uses a fixed, escapable warning on one floor and lets the building settle',()=>{
  for(const [dx,dy,safe,expected] of [[0,0,false,'hit'],[4,0,false,'clear'],[0,4,false,'clear'],[0,0,true,'clear']] as const){
    const roof=new FrostBreach();
    expect(roof.step(18,ward,p,false,false)).toBe('warning');
    expect(roof.warning).toMatchObject({...p,remaining:warningTime});
    const to={x:p.x+dx,y:p.y+dy,z:p.z};
    expect(roof.step(warningTime-.1,ward,to,safe,true)).toBeUndefined();
    expect(roof.step(.11,ward,to,safe,true)).toBe(expected);
    expect(roof.warning).toBeUndefined();
    expect(roof.step(4,ward,p,false,true)).toBeUndefined();
    expect(roof.active).toBeUndefined();
    expect(roof.step(60,ward,p,false,true)).toBeUndefined();
  }
});

it('excludes the safe house, protected rooms, stairs, rooftops and outdoor space',()=>{
  const refuge=lot('hs-refuge');
  const roof=new FrostBreach();
  for(let i=0;i<35;i++){
    expect(roof.step(1,refuge,{...p,x:refuge.x,z:refuge.z},false,true)).toBeUndefined();
    expect(roof.step(1,ward,p,true,true)).toBeUndefined();
    expect(roof.step(1,undefined,p,false,true)).toBeUndefined();
  }
  expect(roof.step(30,ward,{...p,y:10},false,false)).toBeUndefined();
  expect(roof.step(30,ward,{...p,y:20},false,false)).toBeUndefined();
});

it('accumulates noise by building and only fires once during a crash',()=>{
  const roof=new FrostBreach();
  expect(roof.step(16,ward,p,false,false)).toBeUndefined();
  expect(roof.step(2,lot('repair'),p,false,false)).toBeUndefined();
  expect(roof.step(3,ward,p,false,true)).toBeUndefined();
  expect(roof.step(1,ward,p,false,true)).toBe('warning');
  expect(roof.step(5,undefined,p,false,false)).toBe('clear');
  expect(roof.step(.1,ward,p,false,true)).toBeUndefined();
});
