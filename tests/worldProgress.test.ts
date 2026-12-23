import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {clearSaves, exportSaves, importSaves, listSaves} from '../src/core/SaveData';
import {finishField, recentFields, regionalProgress, toggleFavourite, visitField, worldProgress, worldProgressKey} from '../src/core/WorldProgress';

function storage(){
  const data=new Map<string,string>();
  return {
    get length(){return data.size;}, key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null, removeItem:(k:string)=>data.delete(k),
    setItem:(k:string,v:string)=>{data.set(k,v);},
  };
}
beforeEach(()=>{vi.stubGlobal('localStorage',storage());});
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});

test('visits and favourites work across site links, sorting by latest play only',()=>{
  let now=100;
  vi.spyOn(Date,'now').mockImplementation(()=>now++);
  expect(toggleFavourite('site-oathstone-hall')).toBe(true);
  expect(worldProgress('oathstone')).toMatchObject({favourite:true,rank:'Unvisited',last:0});
  expect(recentFields()).toEqual([]);
  visitField('site-oathstone-hall','sandbox');
  finishField('oathstone','sandbox',true,15);
  expect(worldProgress('oathstone')).toMatchObject({visits:1,completed:0,rank:'Visited'});
  visitField('hollow','survival');
  visitField('oathstone','siege');
  expect(recentFields()).toEqual(['oathstone','hollow']);
  expect(recentFields(1)).toEqual(['oathstone']);
  expect(toggleFavourite('oathstone')).toBe(false);
  expect(worldProgress('oathstone').visits).toBe(2);
});

test('personal records only improve on timed wins, and remain separate per activity',()=>{
  const play=(mode:string,win:boolean,t:number)=>{
    visitField('chainhaven',mode);
    finishField('chainhaven',mode,win,t);
  };
  play('conquest',false,10);
  expect(worldProgress('chainhaven')).toMatchObject({rank:'Completed',best:0});
  play('conquest',true,90.5);
  expect(worldProgress('chainhaven').rank).toBe('Proven');
  play('conquest',true,150);
  play('tdm',true,48);
  expect(worldProgress('chainhaven','conquest')).toMatchObject({completed:3,wins:2,best:90.5});
  expect(worldProgress('chainhaven')).toMatchObject({visits:4,completed:4,wins:3,best:48,rank:'Mastered'});
  finishField('loft','tdm',true,NaN);
  expect(worldProgress('loft')).toMatchObject({wins:1,visits:1,best:0});
});

test('regional distinctions need two distinct fields, and survive backup and reset',()=>{
  for(let i=0;i<3;i++)finishField('chainhaven','conquest',true,135);
  expect(regionalProgress('shattered-isles')).toMatchObject({won:1,distinction:''});
  finishField('loft','tdm',true,120);
  toggleFavourite('loft');
  expect(regionalProgress('shattered-isles')).toMatchObject({visited:2,completed:2,won:2,distinction:'Sky Courier'});
  expect(listSaves()[0].label).toContain('mastery');
  const backup=exportSaves();
  clearSaves();
  expect(worldProgress('loft')).toMatchObject({favourite:false,visits:0});
  expect(regionalProgress('shattered-isles').distinction).toBe('');
  expect(importSaves(backup).ok).toBe(true);
  expect(worldProgress('loft')).toMatchObject({favourite:true,wins:1,best:120});
  expect(regionalProgress('shattered-isles').distinction).toBe('Sky Courier');
  expect(regionalProgress('valen').total).toBe(9);
});

test('impossible results are rejected before import writes and damaged bytes survive play',()=>{
  const bad={loft:{favourite:false,modes:{tdm:{visits:1,wins:2,completed:1,last:100,best:10}}}};
  const file=JSON.stringify({app:'frontline',data:{'frontline.stats.v1':'{}',[worldProgressKey]:JSON.stringify(bad)}});
  expect(importSaves(file).ok).toBe(false);
  expect(localStorage.length).toBe(0);
  localStorage.setItem(worldProgressKey,'{');
  visitField('loft','tdm');
  expect(worldProgress('loft').visits).toBe(1);
  expect(localStorage.getItem(worldProgressKey)).toBe('{');
});

test('blocked storage and quota errors retain a playable session',()=>{
  for(const blocked of [
    {getItem(){throw Error('blocked');}},
    {...storage(),setItem(){throw Error('quota');}},
  ]){
    vi.stubGlobal('localStorage',blocked);
    visitField('sounding','survival');
    finishField('sounding','survival',true,300);
    expect(worldProgress('sounding')).toMatchObject({visits:1,completed:1,wins:1,best:300});
    if('length' in blocked){
      clearSaves();
      expect(worldProgress('sounding').visits).toBe(0);
    }
  }
});
