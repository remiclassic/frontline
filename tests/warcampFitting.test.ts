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
  it('groups all ten wardrobe slots before the related station links',()=>{
    const {fit}=fixture();
    const html=fit.panel('tailor');
    const slots=[...html.matchAll(/data-camp="fit:slot-([a-z]+)" aria-pressed="(true|false)"><svg/g)];
    expect(slots.map(match=>match[1])).toEqual([
      'uniform','helmet','pack','cape','scarf','shoulders','gloves','boots','badge','celebration'
    ]);
    expect(slots.filter(match=>match[2]==='true').map(match=>match[1])).toEqual(['uniform']);
    for(const action of ['barracks','armory','hunts:forge','works:craft']){
      expect(html.indexOf('data-camp="'+action+'"')).toBeGreaterThan(html.indexOf('fit:look-night'));
    }
  });
  it('reverts a preview to the equipped style without changing the model angle or saving a new choice',()=>{
    const {game,fit}=fixture();
    fit.panel('tailor');
    fit.act('slot-cape');
    fit.act('look-brook');
    const preview=fit.panel('tailor');
    expect(preview).toContain('2 / 4 unlocked');
    expect(preview).toContain('Previewing Kingfisher');
    expect(preview).toContain('fit:apply');
    expect(preview).toContain('fit:revert');
    expect(game.career.data.look.cape).toBe('standard');
    fit.act('apply');
    fit.act('look-court');
    const locked=fit.panel('tailor');
    expect(locked).toContain('Preview only');
    expect(locked).not.toContain('fit:apply');
    fit.tick(.016);
    fit.act('right');
    fit.tick(.016);
    const angle=review.yaw;
    fit.act('revert');
    const equipped=fit.panel('tailor');
    fit.tick(.016);
    expect(review.yaw).toBeCloseTo(angle);
    expect(equipped).toContain('Wearing Kingfisher');
    expect(equipped).not.toContain('fit:revert');
    expect(new Career().data.look.cape).toBe('brook');
  });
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
  it('distinguishes the main character from every species preview and updates the main only on confirmation',()=>{
    const {game,fit}=fixture();
    const roster=fit.panel('barracks');
    expect(roster).toContain('Current main');
    expect(roster).not.toContain('data-camp="fit:choose"');
    for(const species of ['red fox','badger','rabbit','otter','stag','owl','red squirrel','beaver']){
      expect(roster).toContain('<small>'+species+'</small>');
    }
    for(const cls of CLASS_IDS.filter(id=>id!=='leader')){
      fit.act('class-'+cls);
      const preview=fit.panel('barracks');
      expect(preview).toContain('data-camp="fit:class-leader" aria-pressed="false" aria-current="true"');
      expect(preview).toContain('data-camp="fit:class-'+cls+'" aria-pressed="true"');
      expect(preview.match(/aria-current="true"/g)).toHaveLength(1);
      expect(preview).toMatch(/<aside class="wc-showcase">.*data-camp="fit:choose".*>Make main<\/button>/);
    }
    fit.close();
    expect(game.choice.cls).toBe('leader');
    fit.panel('barracks');
    fit.act('class-medic');
    fit.act('choose');
    fit.close();
    const reopened=fit.panel('barracks');
    expect(reopened).toContain('data-camp="fit:class-medic" aria-pressed="true" aria-current="true"');
    expect(reopened).toContain('Current main');
    expect(reopened).not.toContain('data-camp="fit:choose"');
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
