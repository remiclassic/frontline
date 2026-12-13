import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import type {Game} from '../src/Game';
import {Career} from '../src/core/Career';
import {savedKit} from '../src/core/Kits';
import {CLASS_IDS} from '../src/config';
import {Fitting} from '../src/warcamp/Fitting';

const review=vi.hoisted(()=>({yaw:0}));
vi.mock('../src/warcamp/Turntable',()=>({
  Turntable:class {
    yaw=Math.PI;
    tick(){review.yaw=this.yaw;}
    dispose(){}
  }
}));

function fixture() {
  const game={choice:{cls:'leader'},career:new Career()} as Game;
  return {game,fit:new Fitting(game)};
}
describe('Warcamp fitting room',()=>{
  beforeEach(()=>{
    const data=new Map<string,string>();
    vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)});
  });
  afterEach(()=>vi.unstubAllGlobals());
  it('keeps previews separate from character selection and applies a selected kit to the matching class',()=>{
    const {game,fit}=fixture();
    const roster=fit.panel('barracks');
    for(const cls of CLASS_IDS)expect(roster).toContain('fit:class-'+cls);
    fit.act('class-engineer');
    expect(game.choice.cls).toBe('leader');
    fit.act('choose');
    expect(game.choice.cls).toBe('engineer');
    fit.panel('armory');
    fit.act('kit-technician');
    expect(savedKit('engineer').id).toBe('standard');
    expect(fit.panel('armory')).toContain('compared with equipped');
    fit.act('equip');
    expect(savedKit('engineer').id).toBe('technician');
    expect(savedKit('leader').id).toBe('standard');
  });
  it('permits preview of a locked colour but prevents equipping it or restoring a revoked preset',()=>{
    const {game,fit}=fixture();
    fit.panel('tailor');
    fit.act('look-woodland');
    expect(fit.panel('tailor')).toContain('Preview only');
    fit.act('apply');
    expect(game.career.data.look.uniform).toBe('standard');
    game.career.data.xp=650;
    fit.act('apply');
    expect(new Career().data.look.uniform).toBe('woodland');
    fit.panel('barracks');
    fit.act('save-1');
    game.career.setLook('uniform','standard');
    game.choice.cls='scout';
    const returned=new Fitting(game);
    returned.panel('barracks');
    returned.act('load-1');
    expect(game.choice.cls).toBe('leader');
    expect(game.career.data.look.uniform).toBe('woodland');
    game.career.reset();
    returned.act('load-1');
    expect(game.career.data.look.uniform).toBe('standard');
    expect(returned.panel('barracks')).toContain('Preset unavailable');
  });
  it('discards malformed presets without rendering their contents',()=>{
    const {fit}=fixture();
    localStorage.setItem('frontline.warcamp.preset.v1.1','{"cls":"<b>untrusted</b>"}');
    localStorage.setItem('frontline.warcamp.preset.v1.2','invalid');
    const panel=fit.panel('barracks');
    expect(panel).not.toContain('untrusted');
    expect(panel).not.toContain('fit:load-');
  });
  it('turns to the backpack on a reused model and holds a dragged angle across swatches',()=>{
    const {fit}=fixture();
    const show=()=>{fit.panel('tailor');fit.tick(.016);return review.yaw;};
    expect(show()).toBeCloseTo(Math.PI);
    fit.act('slot-pack');
    expect(Math.abs(show())).toBeLessThan(.4);
    fit.act('right');
    const turned=show();
    fit.act('look-radio');
    expect(show()).toBeCloseTo(turned);
    fit.act('slot-helmet');
    expect(show()).toBeGreaterThan(Math.PI);
    fit.dispose();
  });
});
