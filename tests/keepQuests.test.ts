import {expect,test} from 'vitest';
import {PerspectiveCamera,Scene} from 'three/webgpu';
import type {Game} from '../src/Game';
import {Hearth} from '../src/core/Hearth';
import {GoldenKeep} from '../src/warcamp/GoldenKeep';
import type {Walker} from '../src/warcamp/Walker';
import {buildKeep} from '../src/warcamp/KeepArt';

test('the clerk, vault, eastern passage and feast persist with the company',()=>{
  const data=new Map<string,string>();
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
  const hearth=new Hearth(store);
  const noop=()=>{};
  const game={gr:{camera:new PerspectiveCamera(),scene:new Scene()},audio:{award:noop,door:noop,storyNote:noop},career:{data:{totals:{rep_nwc:2}}}} as unknown as Game;
  const w={perform:noop} as unknown as Walker;
  const keep=new GoldenKeep(game,w,hearth,noop,noop);
  buildKeep(keep.plan,()=>{});
  const act=(id:string)=>{
    const p=keep.plan.uses.find(q=>q.action===id)!;
    Object.assign(w,{x:p.x,y:p.y,z:p.z});
    expect(keep.nearest()?.action).toBe(id);
    keep.interact();
  };
  for(const id of ['key','seal','trust','vault','cook','choir','evidence'])act(id);
  expect(hearth.data.keep).toBeUndefined();
  const before=hearth.data.crowns;
  game.career.data.totals.rep_nwc=3;
  for(const id of ['order','clue','evidence','key','rescue','rescue','moon','sun','seal','trust','recipe','water','mint','cook'])act(id);
  expect(hearth.data.crowns).toBe(before+6);
  for(const id of ['shade','choir']){
    act(id);
    for(let j=0;j<3;j++){
      keep['time']+=1.26;
      expect(keep.prompt).toBe('Answer now!');
      act(id);
    }
  }
  act('vault');act('feast');act('feast');
  const loaded=new Hearth(store);
  expect(loaded.data.crowns).toBe(before+13);
  expect(loaded.data.keep).toEqual(expect.arrayContaining(['rescue','cook','vault','trust','seal','choir']));
  keep.dispose();
});
