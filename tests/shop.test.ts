import { describe, expect, it, vi } from 'vitest';
import { Career, DEFAULT_LOOK, type MatchSummary } from '../src/core/Career';
import { dress, fullSet, type RegaliaId } from '../src/core/Regalia';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { Shop } from '../src/warcamp/Shop';
import { campSection } from '../src/warcamp/WarTable';

const game:MatchSummary={mode:'conquest',result:'loss',cls:'leader',score:100,kills:0,deaths:1,revives:1,
  captures:1,logistics:0,built:0,leadership:0,topOfTeam:false,seconds:330};

function memory(matches=0) {
  const db=new Map<string,string>();
  if(matches)db.set('frontline.career.v1',JSON.stringify({xp:1010,totals:{matches}}));
  return {
    get length(){return db.size;},
    getItem:(key:string)=>db.get(key)??null,
    setItem:(key:string,value:string)=>{db.set(key,value);},
    removeItem:(key:string)=>{db.delete(key);},
    key:(i:number)=>[...db.keys()][i]??null,
  };
}
describe('Royal Outfitters',()=>{
  it('links only an explicitly enabled local preview to the selected sandbox cosmetic',()=>{
    const career=new Career(memory()),shop=new Shop();
    const panel=()=>shop.panel(career,{helmet:'',uniform:'',cape:'',shoulders:''});
    try{
      vi.stubGlobal('location',new URL('https://frontlineascendant.com/?shopSandbox'));
      expect(panel()).not.toContain('127.0.0.1:4197');
      vi.stubGlobal('location',new URL('http://localhost:5173/'));
      expect(panel()).not.toContain('127.0.0.1:4197');
      vi.stubGlobal('location',new URL('http://localhost:5173/?shopSandbox'));
      shop.act('view-eclipse',career);
      expect(panel()).toContain('http://127.0.0.1:4197/eclipse');
      expect(career.data.regalia.owned).toEqual([]);
      expect(career.laurels).toBe(0);
    }finally{vi.unstubAllGlobals();}
  });
  it('credits existing careers, completed matches, victories and newly completed dailies once',()=>{
    const db=memory();
    db.setItem('frontline.career.v1',JSON.stringify({totals:{matches:2,wins:1,dailies:2}}));
    const career=new Career(db);
    expect(career.laurels).toBe(300);
    const day=new Date(2026,5,10,12).getTime();
    career.dailies(day);
    career.data.daily.prog=[10000,10000,10000];
    expect(career.record(game,day).laurels).toBe(175);
    expect(career.record({...game,result:'win'},day).laurels).toBe(150);
    expect(career.record({...game,result:'draw'},day).laurels).toBe(100);
    expect(new Career(db).laurels).toBe(725);
  });
  it('requires a separate confirmation and cancels on a switch or reopening',()=>{
    const c=new Career(memory(8)),shop=new Shop();
    shop.enter(c);
    shop.act('view-dawn',c);
    shop.act('buy',c);
    shop.act('cancel',c);
    shop.act('confirm',c);
    shop.act('buy',c);
    shop.act('view-wildwood',c);
    shop.act('confirm',c);
    shop.act('buy',c);
    shop.enter(c);
    shop.act('confirm',c);
    expect(c.laurels).toBe(800);
    expect(c.data.regalia.owned).toEqual([]);
    shop.act('view-dawn',c);
    shop.act('buy',c);
    shop.act('confirm',c);
    shop.act('confirm',c);
    expect(c.laurels).toBe(0);
    expect(c.data.regalia.equipped).toEqual(fullSet('dawn'));
    expect(c.data.xp).toBe(1010);
    expect(campSection('shop',0)).toBe('market');
  });
  it('refuses unknown, unaffordable, duplicate or unowned items and stale writes',()=>{
    const db=memory(8),c=new Career(db),other=new Career(db);
    expect(c.buySet('eclipse')).toBe(false);
    expect(c.buySet('nope' as RegaliaId)).toBe(false);
    expect(c.wear({plate:'dawn'})).toBe(false);
    expect(c.buySet('wildwood')).toBe(true);
    expect(c.buySet('wildwood')).toBe(false);
    expect(other.buySet('dawn')).toBe(false);
    expect(new Career(db).laurels).toBe(350);
    db.setItem=()=>{throw Error('quota');};
    expect(c.wear({})).toBe(false);
    expect(c.data.regalia.equipped).toEqual(fullSet('wildwood'));
    const unavailable=new Career({...db,getItem:()=>JSON.stringify({totals:{matches:20}})});
    expect(unavailable.buySet('dawn')).toBe(false);
    expect(unavailable.laurels).toBe(2000);
  });
  it('persists mixed pieces, preserves underlying garments and supports backup and reset',()=>{
    const db=memory(25),c=new Career(db),shop=new Shop();
    c.buySet('eclipse');
    c.buySet('dawn');
    shop.enter(c);
    shop.act('view-eclipse',c);
    shop.act('piece-crown',c);
    shop.act('piece-shoulders',c);
    shop.act('piece-shoulders',c);
    const base={...DEFAULT_LOOK,shoulders:'made-pads',helmet:'beret',cape:'hunt-frostfang'};
    expect(dress(base,shop.preview(c))).toMatchObject({helmet:'royal-eclipse',shoulders:'made-pads',cape:'royal-dawn'});
    const other=memory();
    expect(importSaves(exportSaves(db),other).ok).toBe(true);
    const restored=new Career(other);
    expect(restored.data.regalia).toEqual(c.data.regalia);
    expect(restored.laurels).toBe(500);
    expect(restored.wear({})).toBe(true);
    expect(dress(base,restored.data.regalia.equipped)).toEqual(base);
    restored.reset();
    expect(new Career(other).data.regalia).toEqual({owned:[],equipped:{}});
    expect(new Career(other).laurels).toBe(0);
  });
  it('repairs malformed saves without a negative balance or phantom equipment',()=>{
    const db=memory();
    db.setItem('frontline.career.v1',JSON.stringify({totals:{matches:6},regalia:{
      owned:['wildwood','other','wildwood','eclipse'],equipped:{plate:'wildwood',cloak:'dawn',crown:'eclipse'},
    }}));
    const c=new Career(db);
    expect(c.data.regalia).toEqual({owned:['wildwood'],equipped:{plate:'wildwood'}});
    expect(c.laurels).toBe(150);
    const existing=memory(9);
    expect(new Career(existing).buySet('dawn')).toBe(true);
    expect(importSaves(exportSaves(db),existing).ok).toBe(false);
    expect(new Career(existing).data.regalia.owned).toEqual(['dawn']);
  });
});
