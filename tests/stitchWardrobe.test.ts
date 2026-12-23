import { describe, expect, it } from 'vitest';
import { CLASS_IDS } from '../src/config';
import { Career, DEFAULT_LOOK } from '../src/core/Career';
import { armorFor } from '../src/core/Economy';
import { HUNTER_KEY, hunterLook, loadHunter, newHunter, saveHunter, validHunter } from '../src/core/Hunts';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { signatureFor } from '../src/sim/Signatures';
import { fitStitches, pinStitch, reconcileStitches, rumours, syncStitches, toggleStitch, visitRumour } from '../src/core/StitchWardrobe';
import { emptyFit, grantStitch, stitchById, stitchCount, stitchFilled, stitches, stitchesOf, stitchSetCount, tryStitch, type StitchFit } from '../src/core/Stitches';

function storage(){
  const data=new Map<string,string>();
  return {
    get length(){return data.size;},
    key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>{data.set(k,v);},
    removeItem:(k:string)=>{data.delete(k);},
  };
}

describe('Armour collection · fitting',()=>{
  it('allows a preview without an unlock and rejects unknown, unowned or misplaced pieces',()=>{
    const h=newHunter(),before=structuredClone(h);
    expect(hunterLook(DEFAULT_LOOK,h,{},'medic','stitch-01').helmet).toBe('stitch-01');
    expect(h).toEqual(before);
    expect(toggleStitch(h,'medic','01')).toBeNull();
    expect(pinStitch(h,'__proto__')).toBeNull();
    expect(fitStitches(h,'medic',new Array(4) as StitchFit)).toBeNull();
    const withHat=grantStitch(h,'S01');
    expect(toggleStitch(withHat,'medic','S01',1)).toBeNull();
    expect(fitStitches(withHat,'medic',[null,'S01',null,null])).toBeNull();
    expect(toggleStitch(withHat,'medic','S01')!.stitches!.fits.medic).toEqual(['S01',null,null,null]);
    expect(validHunter({...h,stitches:{...stitchesOf(h),owned:['S09']}})).toBe(false);
  });

  it('fits 172 pieces on each hero and clears to the exact original look',()=>{
    const h=newHunter();
    h.stitches={...stitchesOf(h),owned:stitches.map(s=>s.id),clues:Object.keys(rumours),evidence:Object.keys(rumours)};
    expect(validHunter(h)).toBe(true);
    let checked=0;
    for(const cls of CLASS_IDS){
      for(const s of stitches){
        const equipped=toggleStitch(h,cls,s.id)!;
        expect(equipped.stitches!.fits[cls]).toEqual(tryStitch(s,emptyFit()));
        const look=hunterLook(DEFAULT_LOOK,equipped,{},cls);
        const slots=['helmet','shoulders','uniform','cape'] as const;
        for(let i=0;i<4;i++)if(s.parts[i]){
          expect(look[slots[i]].startsWith('stitch-'+s.id)).toBe(true);
          checked++;
        }
        const cleared=fitStitches(equipped,cls,emptyFit())!;
        expect(hunterLook(DEFAULT_LOOK,cleared,{},cls)).toEqual(hunterLook(DEFAULT_LOOK,h,{},cls));
      }
    }
    expect(checked).toBe(172*8);
  });

  it('mixes four designs, preserves hunt equipment, and copies independent fittings',()=>{
    let h=newHunter();
    h.records.thornback={attempts:1,wins:1,best:120,broken:1,crafted:true};
    h.equipped='thornback';
    const baseline=structuredClone(h);
    const mix:StitchFit=['S01','02','03','01'];
    for(const id of mix)h=grantStitch(h,id!);
    h=fitStitches(h,'leader',mix)!;
    expect(hunterLook(DEFAULT_LOOK,h,{},'leader')).toMatchObject({
      helmet:'stitch-S01',shoulders:'stitch-02',uniform:'stitch-03',boots:'stitch-03',
      leggings:'stitch-03',gloves:'stitch-03',cape:'stitch-01',scarf:'stitch-01',
    });
    expect(hunterLook(DEFAULT_LOOK,h,{},'medic')).toEqual(hunterLook(DEFAULT_LOOK,baseline,{},'medic'));
    h=fitStitches(h,'leader',mix,true)!;
    expect(Object.keys(h.stitches!.fits)).toHaveLength(8);
    expect(h.stitches!.fits.leader).not.toBe(h.stitches!.fits.medic);
    h=toggleStitch(h,'leader','03',2)!;
    expect(h.stitches!.fits.leader).toEqual(['S01','02',null,'01']);
    expect(h.stitches!.fits.medic).toEqual(mix);
    expect(h.equipped).toBe(baseline.equipped);
    for(const cls of CLASS_IDS){
      expect(armorFor(h,cls)).toEqual(armorFor(baseline,cls));
      expect(signatureFor(cls,h.equipped)).toEqual(signatureFor(cls,baseline.equipped));
    }
    expect(validHunter(h)).toBe(true);
  });
});

describe('Armour collection · rewards and storage',()=>{
  it('requires discovery and return at the right place even for previously banked evidence',()=>{
    for(const [id,r] of Object.entries(rumours)){
      const h=pinStitch(newHunter(),id)!;
      const ready=reconcileStitches(h,{[id]:{have:1,need:1}},[]);
      expect(ready.stitches!.owned).toEqual([]);
      expect(visitRumour(ready,id,'unknown')).toBeNull();
      const known=visitRumour(ready,id,r.page)!;
      expect(known.stitches!.clues).toContain(id);
      expect(known.stitches!.owned).toEqual([]);
      expect(visitRumour(visitRumour(h,id,r.page)!,id,r.page)).toBeNull();
      const paid=visitRumour(known,id,r.page)!;
      expect(paid.stitches!.pin).toBeUndefined();
      expect(paid.stitches!.owned).toEqual([id]);
      expect(validHunter(paid)).toBe(true);
      expect(visitRumour(paid,id,r.page)).toBeNull();
    }
  });
  it('grants 40 exactly once at 30 complete sets and closes the correct stitches',()=>{
    const ids=stitches.filter(s=>s.slot===undefined&&s.id!=='40').map(s=>s.id).reverse();
    let h=pinStitch(newHunter(),'40')!;
    for(const id of [...ids.slice(0,29),'S01','S02',ids[0]])h=grantStitch(h,id);
    expect(stitchSetCount(h.stitches!.owned)).toBe(29);
    expect(h.stitches!.owned).not.toContain('40');
    h=toggleStitch(grantStitch(h,ids[29]),'scout','40')!;
    expect(h.stitches!.pin).toBeUndefined();
    const hem=hunterLook(DEFAULT_LOOK,h,{},'scout').cape;
    expect(stitchCount(hem)).toBe(31);
    for(let i=1;i<=40;i++)expect(stitchFilled(hem,i)).toBe(i>=10);
    const reset=reconcileStitches(h,{},[]);
    expect(reset.stitches!.owned).toContain('40');
    expect(validHunter(reset)).toBe(true);
    for(const id of ids)h=grantStitch(h,id);
    expect(stitchSetCount(h.stitches!.owned)).toBe(40);
    expect(stitchCount(hunterLook(DEFAULT_LOOK,h,{},'scout').cape)).toBe(40);
    expect(reconcileStitches(h,{},['05','27'])).toBe(h);
  });
  it('backfills permanent milestones, prevents stale writes and recovers from an interrupted grant',()=>{
    const db=storage();
    expect(syncStitches(db).granted).toEqual([]);
    expect(db.length).toBe(0);
    db.setItem('frontline.career.v1',JSON.stringify({totals:{matches:6,revives:25}}));
    const c=new Career(db);
    expect(c.buyStitch('05')).toBe(true);
    const blocked=syncStitches({...db,setItem:()=>{throw Error('full');}});
    expect(blocked.saved).toBe(false);
    expect(blocked.granted).toEqual([]);
    const {granted,h}=syncStitches(db);
    expect(granted.sort()).toEqual(['05','10']);
    expect(syncStitches(db).granted).toEqual([]);
    const worn=fitStitches(h,'support',['05',null,'10','05'])!;
    expect(saveHunter(worn,h,db)).toBe(true);
    expect(saveHunter(pinStitch(h,'01')!,h,db)).toBe(false);
    expect(c.reset()).toBe(true);
    const recovered=storage();
    expect(importSaves(exportSaves(db),recovered).ok).toBe(true);
    expect(loadHunter(recovered).stitches!.fits.support).toEqual([null,null,'10',null]);
    const {w}=syncStitches(db);
    expect(w.owned).toEqual(['10']);
    expect(w.fits.support).toEqual([null,null,'10',null]);
  });
  it('backs up mixtures and pins and refuses an invalid slot without replacing a working save',()=>{
    const db=storage(),restore=storage();
    const h=pinStitch(toggleStitch(grantStitch(newHunter(),'S01'),'marksman','S01')!,'39')!;
    expect(saveHunter(h,newHunter(),db)).toBe(true);
    const file=exportSaves(db);
    expect(importSaves(file,restore).ok).toBe(true);
    expect(loadHunter(restore)).toEqual(h);
    const bad=JSON.parse(file);
    h.stitches!.fits.marksman![3]='S01';
    bad.data[HUNTER_KEY]=JSON.stringify(h);
    expect(importSaves(JSON.stringify(bad),restore).ok).toBe(false);
    expect(loadHunter(restore)).toEqual(loadHunter(db));
    expect(stitchById('S01')!.slot).toBe(0);
  });
});
