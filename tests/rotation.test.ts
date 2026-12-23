import { expect,it } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { lists,rotate,readBook,writeBook,validBook } from '../src/core/Rotation';
import { MAPS } from '../src/world/maps';
it('rotates legal regional presets without mutating custom settings',()=>{
  for(let list=0;list<lists.length;list++){
    const b={...DEFAULT_BATTLE,mode:'siege' as const};
    let previous='';
    for(let round=0;round<12;round++){
      const m=rotate(b,{list,start:42,round,ramp:true,signature:true});
      expect(MAPS[m.map]).toBeTruthy();
      expect(m.map).not.toBe(previous);
      if(m.mode==='siege')expect(MAPS[m.map].props.some(p=>p.k==='gatehouse')).toBe(true);
      if(list===1)expect(m.vehicles).toBe(false);
      expect(m.factions![0]).not.toBe(m.factions![1]);
      expect(m.difficulty).toBe(round<2?'casual':round<4?'normal':'veteran');
      previous=m.map;
    }
    expect(b.map).toBe(DEFAULT_BATTLE.map);
  }
});
it('preserves favourites and bounded rounds with compatible modes and faction rotation',()=>{
  let raw='';
  const store={getItem:()=>raw,setItem:(_:string,v:string)=>{raw=v;}};
  const b=readBook(store);
  b.maps.push('oakheart');b.modes.push('siege');
  b.queue.push({map:'valley',mode:'conquest'},{map:'oakheart',mode:'siege'});
  b.next={list:5,round:1,start:0,queue:b.queue,ramp:false,signature:true};
  expect(writeBook(b,store)).toBe(true);
  expect(readBook(store)).toEqual(b);
  const first=rotate(DEFAULT_BATTLE,readBook(store).next!);
  const next=rotate(DEFAULT_BATTLE,{...b.next,round:2});
  expect([first.map,next.map]).toEqual(['oakheart','valley']);
  expect(first.factions).not.toEqual(next.factions);
  expect(validBook({...b,queue:[{map:'valley',mode:'siege'}]})).toBe(false);
  expect(validBook({...b,queue:Array(25).fill(b.queue[0])})).toBe(false);
  expect(writeBook(b,{setItem(){throw Error();}})).toBe(false);
});
