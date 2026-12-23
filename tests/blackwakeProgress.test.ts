import { describe,expect,it } from 'vitest';
import { BlackwakeBook, blackwakeKey, validBlackwake, type Expedition, type Order } from '../src/core/BlackwakeSave';
import { DEFAULT_LOOK } from '../src/core/Career';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { deliverWakeLoot, wakePower } from '../src/loot/BlackwakeLoot';
import { readProfile, transact, LOCKER_KEY } from '../src/loot/Store';
import { itemStats } from '../src/loot/Build';

class Memory {
  data=new Map<string,string>();
  blocked='';
  get length(){return this.data.size}
  getItem(k:string){return this.data.get(k)??null}
  setItem(k:string,v:string){if(this.blocked===k)throw Error('full');this.data.set(k,v)}
  removeItem(k:string){this.data.delete(k)}
  key(i:number){return [...this.data.keys()][i]??null}
}
const initial=():Expedition=>({version:1,cls:'leader',look:{...DEFAULT_LOOK},difficulty:'normal',route:'beacon',
  first:'porter',stage:'wake',checkpoint:{room:0,clues:0,secret:false,shortcut:false}});
const prepare=(s:Memory)=>{
  const b=new BlackwakeBook(s);
  expect(b.begin(initial())).toBe(true);
  expect(b.apply({type:'film',scene:'wake'})).toBe(true);
  const c={clues:3,secret:true,shortcut:true};
  for(const room of [1,2,3,4] as const){
    expect(b.apply({type:'checkpoint',value:{...c,room}})).toBe(true);
    if(room===2)continue;
    expect(b.apply({type:'film',scene:room===1?'gate':room===3?'truth':'choice'})).toBe(true);
  }
  return b;
};
describe('The Drowned Company',()=>{
  for(const order of ['evacuate','hold'] as Order[])it('persists only the confirmed '+order+' ending and exports it',()=>{
    const s=new Memory(),b=prepare(s),other=new BlackwakeBook(s);
    s.blocked=blackwakeKey;
    expect(b.apply({type:'sign',order})).toBe(false);
    expect(b.record?.stage).toBe('order');
    s.blocked='';
    expect(b.apply({type:'sign',order})).toBe(true);
    expect(other.apply({type:'sign',order:order==='hold'?'evacuate':'hold'})).toBe(false);
    const back=new BlackwakeBook(s);
    expect(back.record?.ending).toBe(order);
    expect(back.apply({type:'film',scene:'dawn'})).toBe(true);
    expect(back.apply({type:'sign',order:'hold'})).toBe(false);
    expect(back.begin(initial())).toBe(false);
    const copy=new Memory();
    expect(importSaves(exportSaves(s),copy).ok).toBe(true);
    expect(new BlackwakeBook(copy).record).toEqual({...back.record,stage:'complete',ending:order});
  });
  it('keeps legacy orders signed during two returns, even when settlement fails after payment',()=>{
    const s=new Memory(),b=prepare(s);
    expect(deliverWakeLoot(b.record!,s).ok).toBe(true);
    expect(b.apply({type:'sign',order:'evacuate'})).toBe(true);
    expect(b.apply({type:'film',scene:'dawn'})).toBe(true);
    const original=b.record!;
    for(const cycle of [1,2]){
      const fresh=new BlackwakeBook(s);
      expect(fresh.returnToFort({...initial(),difficulty:'veteran'})).toBe(true);
      expect(fresh.returnToFort(initial())).toBe(false);
      expect(fresh.current?.cycle).toBe(cycle);
      for(const room of [1,2,3,4] as const){
        expect(fresh.apply({type:'checkpoint',value:{room,clues:1,secret:false,shortcut:false}})).toBe(true);
      }
      const restored=new Memory();
      expect(importSaves(exportSaves(s),restored).ok).toBe(true);
      expect(new BlackwakeBook(restored).current?.stage).toBe('claim');
      expect(fresh.apply({type:'sign',order:'hold'})).toBe(false);
      expect(deliverWakeLoot(fresh.current!,s).drops).toHaveLength(3);
      s.blocked=blackwakeKey;
      expect(fresh.settle()).toBe(false);
      s.blocked='';
      const retry=new BlackwakeBook(s);
      expect(deliverWakeLoot(retry.current!,s).drops).toHaveLength(0);
      expect(retry.settle()).toBe(true);
      expect(retry.current).toMatchObject(original);
      expect(readProfile(s).bosses).toBe((cycle+1)*3);
    }
  });
  it('rejects stolen endings, skipped encounters, rollback and invalid backups',()=>{
    const s=new Memory(),b=new BlackwakeBook(s);
    expect(b.begin({...initial(),ending:'hold'})).toBe(false);
    expect(b.begin(initial())).toBe(true);
    expect(b.apply({type:'sign',order:'hold'})).toBe(false);
    expect(b.apply({type:'film',scene:'dawn'})).toBe(false);
    expect(b.apply({type:'film',scene:'wake'})).toBe(true);
    expect(b.apply({type:'checkpoint',value:{room:4,secret:false,shortcut:false,clues:3}})).toBe(false);
    expect(b.apply({type:'checkpoint',value:{room:0,secret:false,shortcut:false,clues:1}})).toBe(true);
    expect(b.apply({type:'checkpoint',value:initial().checkpoint})).toBe(false);
    const invalid={...initial(),stage:'complete',ending:'hold'};
    expect(validBlackwake(invalid)).toBe(false);
    s.setItem(blackwakeKey,JSON.stringify(invalid));
    expect(importSaves(exportSaves(s),new Memory()).ok).toBe(false);
    expect(new BlackwakeBook(s).begin(initial())).toBe(false);
  });
  it('recovers a missed payout and credits exactly three chests, an equippable exotic and its blueprint',()=>{
    const s=new Memory(),d=prepare(s).record!;
    s.blocked=LOCKER_KEY;
    expect(deliverWakeLoot(d,s).ok).toBe(false);
    s.blocked='';
    const result=deliverWakeLoot(d,s);
    expect(result.error).toBeUndefined();
    expect(result.drops.length).toBe(3);
    const p=readProfile(s),item=p.items.find(i=>i.named==='blackwake')!;
    expect(p.blueprints).toContain('blackwake');
    expect(p.bosses).toBe(3);
    expect(p.rep.tidewater).toBe(3);
    expect(itemStats(item).beast).toBeGreaterThanOrEqual(8);
    expect(itemStats(item).cooldown).toBeGreaterThanOrEqual(5);
    expect(transact({type:'equip',id:item.id},p.revision,s).ok).toBe(true);
    expect(wakePower(s)).toBeGreaterThan(1);
    const raw=s.getItem(LOCKER_KEY);
    expect(deliverWakeLoot(d,s).drops).toEqual([]);
    expect(s.getItem(LOCKER_KEY)).toEqual(raw);
  });
});
