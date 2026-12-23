import { afterEach, expect, test, vi } from 'vitest';
import type { Game } from '../src/Game';
import { CLASS_IDS } from '../src/config';
import { Career, DEFAULT_LOOK } from '../src/core/Career';
import { firstCamp, Hearth, hearthKey, validHearth } from '../src/core/Hearth';
import { freshQuay, QUAY_PAR, quayRole, wakeScarf, type QuayRoute } from '../src/core/Quay';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { hunterLook, newHunter } from '../src/core/Hunts';
import { draft, equipFor } from '../src/core/Economy';
import { undeadLook } from '../src/core/HollowNight';
import { fullSet } from '../src/core/Regalia';
import { characterKit, CLASS_CHARACTER } from '../src/render/creatures/Species';
import { Fitting } from '../src/warcamp/Fitting';

function memory(){
  const data=new Map<string,string>();
  return {
    get length(){return data.size},
    key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>{data.set(k,v)},
    removeItem:(k:string)=>{data.delete(k)},
  };
}
afterEach(()=>vi.unstubAllGlobals());

function reachNotice(h:Hearth,route:QuayRoute='alongside',time=QUAY_PAR,assisted=false){
  const look=undeadLook(DEFAULT_LOOK,'dawnwoken');
  expect(h.advanceQuay({type:'intro',cls:'engineer',look})).toBe(true);
  expect(h.advanceQuay({type:'race',time,assisted})).toBe(true);
  expect(h.advanceQuay({type:'choose',route})).toBe(true);
  h.reload();
  expect(h.quay).toMatchObject({stage:'rescue',route,cls:'engineer',look,time,won:time<QUAY_PAR,assisted});
  expect(h.advanceQuay({type:'rescued'})).toBe(true);
  expect(h.quay.stage).toBe('ending');
  expect(h.advanceQuay({type:'ending'})).toBe(true);
  expect(h.quay.stage).toBe('notice');
}

test.each(['alongside','beacon'] as const)('a legacy camp resumes %s and signs once, including after transfer',route=>{
  const db=memory();
  db.setItem(hearthKey,JSON.stringify(firstCamp()));
  const h=new Hearth(db),career=new Career(db);
  expect(h.quay).toEqual(freshQuay());
  expect(h.advanceQuay({type:'sign'})).toBe(false);
  reachNotice(h,route,QUAY_PAR-.1);
  expect(h.quay.gold).toBe(false);
  expect(career.setLook('scarf','wake')).toBe(false);
  expect(h.advanceQuay({type:'sign',practice:true})).toBe(false);
  const stale=new Hearth(db);
  const writes=vi.spyOn(db,'setItem');
  expect(h.advanceQuay({type:'sign'})).toBe(true);
  expect(h.advanceQuay({type:'sign'})).toBe(false);
  expect(stale.advanceQuay({type:'sign'})).toBe(false);
  expect(stale.warning).toContain('another tab');
  expect(writes).toHaveBeenCalledTimes(1);
  expect(h.data.crowns).toBe(firstCamp().crowns+2);
  expect(career.unlocked('scarf','wake')).toBe(true);
  expect(career.setLook('scarf',wakeScarf(h.quay))).toBe(true);
  const moved=memory();
  expect(importSaves(exportSaves(db),moved).ok).toBe(true);
  const restored=new Hearth(moved);
  expect(restored.quay).toEqual(h.quay);
  expect(quayRole(restored.quay.route)).toBe(route==='alongside'?'Pilot':'Signal leader');
  expect(restored.advanceQuay({type:'sign'})).toBe(false);
  expect(restored.data.crowns).toBe(h.data.crowns);
  expect(new Career(moved).data.look.scarf).toBe('wakegold');
  moved.removeItem(hearthKey);
  expect(new Career(moved).data.look.scarf).toBe('standard');
});

test('time trials improve the best and unlock the trim, leaving the original race and choice untouched',()=>{
  const db=memory(),h=new Hearth(db),c=new Career(db);
  reachNotice(h);
  expect(h.advanceQuay({type:'trial',time:10})).toBe(false);
  expect(h.advanceQuay({type:'sign'})).toBe(true);
  expect(h.quay).toMatchObject({won:false,best:QUAY_PAR,gold:false});
  expect(c.setLook('scarf','wakegold')).toBe(false);
  expect(c.setLook('scarf','wake')).toBe(true);
  const before=structuredClone(h.data);
  for(const time of [0,-1,NaN,Infinity])expect(h.advanceQuay({type:'trial',time})).toBe(false);
  expect(h.advanceQuay({type:'trial',time:10,practice:true})).toBe(false);
  expect(h.advanceQuay({type:'trial',time:11,assisted:true})).toBe(true);
  expect(h.advanceQuay({type:'choose',route:'beacon'})).toBe(false);
  expect(h.advanceQuay({type:'race',time:14})).toBe(false);
  expect(h.data).toEqual(before);
  expect(h.advanceQuay({type:'trial',time:17})).toBe(true);
  expect(h.advanceQuay({type:'trial',time:19})).toBe(true);
  h.reload();
  expect(h.data).toEqual({...before,quay:{...before.quay,best:17,gold:true}});
  expect(c.unlocked('scarf','wakegold')).toBe(true);
  expect(new Career(db).data.look.scarf).toBe('wake');
});

test('Tailor explains the lock and can equip both hems after a guided quest and a clean time trial',()=>{
  vi.stubGlobal('localStorage',memory());
  const h=new Hearth(),career=new Career(),fit=new Fitting({choice:{cls:'leader'},career} as Game);
  fit.panel('tailor');fit.act('slot-scarf');fit.act('look-wake');
  expect(fit.panel('tailor')).toContain('Last Boat at Six');
  fit.act('apply');
  expect(career.data.look.scarf).toBe('standard');
  reachNotice(h,'beacon',15,true);
  expect(h.advanceQuay({type:'sign'})).toBe(true);
  expect(h.quay.best).toBeUndefined();
  fit.act('apply');
  expect(new Career().data.look.scarf).toBe('wake');
  fit.act('look-wakegold');
  expect(fit.panel('tailor')).toContain('without race assist');
  expect(h.advanceQuay({type:'trial',time:18})).toBe(true);
  fit.act('apply');
  expect(new Career().data.look.scarf).toBe('wakegold');
  fit.dispose();
});

test('the gold hem changes the cloth on all eight mains and preserves outfit layers',()=>{
  const h=draft(newHunter()),royal=fullSet('dawn'),blue={...DEFAULT_LOOK,scarf:'wake'};
  h.works.owned=['scarf'];
  const fitted=equipFor(h,'medic','scarf')!;
  expect(hunterLook(blue,fitted,royal,'medic').scarf).toBe('made-scarf');
  expect(hunterLook(blue,h,royal,'leader','scarf').scarf).toBe('made-scarf');
  expect(hunterLook(DEFAULT_LOOK,h,royal,'leader').scarf).toBe('royal-dawn');
  for(const cls of CLASS_IDS){
    const look=hunterLook(blue,h,royal,cls);
    expect(look).toMatchObject({scarf:'wake',cape:'royal-dawn'});
    expect(undeadLook(look,'graveking').scarf).toBe('graveking');
    for(const level of [0,1] as const){
      const colors=(scarf:string)=>characterKit(CLASS_CHARACTER[cls]!,level,'nwc',false,{...look,scarf}).torso.attributes.color.array;
      const basic=colors('wake'),gold=colors('wakegold');
      expect(gold.some((v,i)=>v!==basic[i]),cls+' level '+level).toBe(true);
    }
  }
});

test('bad quest records fail validation and import without changing a valid save',()=>{
  const db=memory(),h=new Hearth(db);
  reachNotice(h);
  const old=db.getItem(hearthKey);
  for(const patch of [{version:2},{stage:'other'},{won:true},{gold:true},{route:'port'},{time:-1},
      {best:2},{stage:'complete',gold:true},{cls:'ghost'},{look:{...DEFAULT_LOOK,scarf:'<bad>'}}]){
    const value={...h.data,quay:{...h.quay,...patch}};
    expect(validHearth(value)).toBe(false);
    expect(importSaves(JSON.stringify({app:'frontline',data:{[hearthKey]:JSON.stringify(value)}}),db).ok).toBe(false);
    expect(db.getItem(hearthKey)).toBe(old);
  }
});

test('failed persistence leaves the notice retryable next visit and credits only once in memory',()=>{
  const db=memory();
  vi.stubGlobal('localStorage',db);
  const h=new Hearth();
  reachNotice(h);
  const before=h.data.crowns;
  vi.spyOn(db,'setItem').mockImplementationOnce(()=>{throw Error('full')});
  expect(h.advanceQuay({type:'sign'})).toBe(true);
  expect(h.warning).toContain('until reload');
  expect(new Hearth().advanceQuay({type:'sign'})).toBe(false);
  expect(new Career().unlocked('scarf','wake')).toBe(true);
  const retry=new Hearth(db);
  expect(retry.quay.stage).toBe('notice');
  expect(retry.advanceQuay({type:'sign'})).toBe(true);
  expect(new Hearth().data.crowns).toBe(before+2);
});
