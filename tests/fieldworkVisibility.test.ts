import {expect, it} from 'vitest';
import type {Game} from '../src/Game';
import {Fieldwork} from '../src/ui/Fieldwork';

it('hides fieldwork once when unavailable and leaves the idle HUD untouched',()=>{
  const panel=new Fieldwork({ui:{modalOpen:true}} as Game);
  let hidden=false, writes=0;
  const box={
    get hidden(){return hidden},
    set hidden(value:boolean){hidden=value;writes++},
  };
  Object.assign(panel,{box});
  for(let i=0;i<120;i++)panel.tick(1/60);
  expect(hidden).toBe(true);
  expect(writes).toBe(1);
  hidden=false;
  panel.tick(1/60);
  expect(hidden).toBe(true);
  expect(writes).toBe(2);
});
