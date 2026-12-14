import { afterEach, describe, expect, it, vi } from 'vitest';
import { linkedCells, puzzleSolved, rotatePlan, spillwayOld, spillwayPath, storyPuzzles, tracePipes } from '../src/core/StoryPuzzles';
import { mountStoryPuzzle } from '../src/ui/StoryPuzzle';

// Match the project's node test environment. Exercise the actual controls and handler
// without relying on the guided solution or reaching into private component state.
function board(id:string,runId='',crew=''){
  let click:(e:unknown)=>void;
  const root={
    innerHTML:'',
    addEventListener(type:string,handler:(e:unknown)=>void){if(type==='click')click=handler},
    setAttribute(){}, querySelector(){return null;}, scrollIntoView(){}
  };
  vi.stubGlobal('document',{createElement:()=>root});
  const done=vi.fn();
  mountStoryPuzzle({dataset:{runId,crew},replaceChildren(){}} as unknown as HTMLElement,id,done);
  function play(line:string){
    for(const action of line.split(' ')){
      const tag=root.innerHTML.match(new RegExp('<button[^>]+data-nbp="'+action+'"[^>]*>'))?.[0];
      expect(tag,id+' missing '+action).toBeDefined();
      expect(tag,id+' disabled '+action).not.toContain(' disabled');
      const stopPropagation=vi.fn();
      click({stopPropagation,target:{closest:()=>({dataset:{nbp:action}})}});
      expect(stopPropagation).toHaveBeenCalledOnce();
    }
  }
  return {root,done,play};
}
afterEach(()=>vi.unstubAllGlobals());

const moves:Record<string,string>={
  '01':'path3 path0 path2 path1',
  '02':'path0 path2 path5',
  '03':'path2 path2 path1 path0',
  '04':'pick3',
  '05':'pick2',
  '06':'pour01 pour12 pour20 pour12 pour01 pour12 pour20',
  '07':'plus0 plus0 plus0 plus0 plus1 plus1',
  '08':'swap0 swap3 swap2 swap3',
  '09':'pick16',
  '10':'pipe0 pipe2 pipe2 pipe2 pipe4 pipe5 pipe7',
  '11':'pick2',
  '12':'swap0 swap2 swap1 swap2 check rotate rotate check pick1',
  '13':'plus0 plus0 plus0 plus1 plus1 minus2 minus2 minus2',
  '14':'rotate rotate check path1 path4 path7 path8',
  '15':'cell3 cell1 cell2',
  '16':'pick1 check path0 path2 path0 path1 path2 check pour02 pour21 pour02 pour21 pour10 pour21 check pick1',
  D01:'lamp3 lamp0',
  D02:'pick1',
  D03:'swap0 swap1 swap1 swap2',
  D04:'pick2',
  D05:'pick2',
  D06:'swap0 swap1 swap1 swap2',
  D07:'path2 path3 path1',
  D08:'sack1 sack3 sack4',
  D09:'pick2',
  D10:'fill0 pour01 drain1 pour01 fill0 pour01',
  D11:'road2 well road3',
  D12:'pick2'
};
describe('Ninth Bell field boards',()=>{
  it('starts unsolved, offers three clues and has a guided route to every nondecision stage',()=>{
    expect(Object.keys(storyPuzzles).sort()).toEqual(Object.keys(moves).sort());
    expect(Object.keys(moves)).toHaveLength(28);
    for(const step of Object.values(storyPuzzles).flat()){
      expect(puzzleSolved(step,step.start),step.title).toBe(false);
      expect(step.hints).toHaveLength(3);
      if(step.board.kind!=='basin')expect(puzzleSolved(step,step.goal),step.title).toBe(true);
    }
  });
  for(const [id,line] of Object.entries(moves)){
    it('plays '+id+' through its visible buttons',()=>{
      const {done,play}=board(id);
      play(line);
      expect(done).not.toHaveBeenCalled();
      play('check');
      expect(done).toHaveBeenCalledOnce();
      expect(done.mock.calls[0]).toEqual(id==='16'?[false,'rail']:[false]);
    });
  }
  it('keeps drafts separate, supports undo and resets after settlement',()=>{
    const a=board('03','one');
    a.play('path2 path0 undo path2');
    const b=board('03','two');
    b.play('path1 path0 check');
    expect(b.done).not.toHaveBeenCalled();
    const c=board('03','one');
    c.play('path1 path0 check');
    expect(c.done).toHaveBeenCalledWith(false);
    const d=board('03','one');
    d.play('check');
    expect(d.done).not.toHaveBeenCalled();
  });
  it('checks actual openings and accepts equivalent rotations',()=>{
    expect(tracePipes([2,0,2,1,2,3,0,0,2]).ok).toBe(true);
    const a=board('10','','printers');
    a.play('pipe0 pipe4 pipe5 pipe7 check');
    expect(a.done).toHaveBeenCalledWith(false);
  });
  it('overlaps both surveys and rejects a cut-off bank',()=>{
    const rotated=rotatePlan(2);
    expect(spillwayOld.flatMap((x,i)=>x&&rotated[i]?[i]:[])).toEqual(spillwayPath);
    expect(linkedCells([1,3,11]).has(9)).toBe(false);
  });
  it('keeps hints free, opts into help explicitly and always leaves the lever to the player',()=>{
    const a=board('01');
    a.play('hint assist cancel '+moves['01']+' check');
    expect(a.done).toHaveBeenCalledWith(false);
    const b=board('16');
    for(let n=0;n<3;n++)b.play('assist guide check');
    expect(b.root.innerHTML).not.toContain('data-nbp="assist"');
    b.play('pick1 pick0');
    expect(b.done).not.toHaveBeenCalled();
    b.play('check check');
    expect(b.done).toHaveBeenCalledOnce();
    expect(b.done).toHaveBeenCalledWith(true,'orchard');
  });
});
