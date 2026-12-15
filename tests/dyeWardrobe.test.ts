import {describe,it,expect} from 'vitest';
import {CLASS_IDS} from '../src/config';
import {DEFAULT_LOOK} from '../src/core/Career';
import {newHunter,validHunter,loadHunter,saveHunter,hunterLook,HUNTER_KEY} from '../src/core/Hunts';
import {exportSaves,importSaves} from '../src/core/SaveData';
import {dyes,dyeById,craftDye} from '../src/core/StitchDyes';
import {emptyFit,grantStitch,dyeKey,originalDye,stitches,stitchesOf,stitchStyle,stitchFilled,stitchCount,stitchLook,type PieceDye} from '../src/core/Stitches';
import {fitStitches,toggleStitch,tintPiece,reconcileStitches,syncStitches} from '../src/core/StitchWardrobe';

function store(){
  const rows=new Map<string,string>();
  return {
    get length(){return rows.size;},
    key:(n:number)=>[...rows.keys()][n]??null,
    getItem:(k:string)=>rows.get(k)??null,
    setItem:(k:string,v:string)=>{rows.set(k,v);},
    removeItem:(k:string)=>{rows.delete(k);},
  };
}
const combo:PieceDye=['pine','linen','cobalt'];
const wearing=()=>toggleStitch(grantStitch(grantStitch(newHunter(),'01'),'02'),'leader','01')!;

describe('Dye studio · piece ownership, appearance and persistence',()=>{
  it('reads legacy fits unchanged and keeps colours on the exact garment when replacing and clearing',()=>{
    const h=wearing(),legacy=structuredClone(h);
    const coloured=tintPiece(h,'leader','01',0,combo)!;
    const first=hunterLook(DEFAULT_LOOK,coloured,{},'leader');
    expect(h).toEqual(legacy);
    expect(first.helmet).toBe('stitch-01_pine_linen_cobalt');
    expect(first.cape).toBe('stitch-01');
    expect(first.uniform).toBe('stitch-01');
    const second=toggleStitch(coloured,'leader','02',0)!;
    expect(hunterLook(DEFAULT_LOOK,second,{},'leader').helmet).toBe('stitch-02');
    const bare=fitStitches(second,'leader',emptyFit())!;
    expect(hunterLook(DEFAULT_LOOK,bare,{},'leader')).toEqual(DEFAULT_LOOK);
    const restored=toggleStitch(bare,'leader','01',0)!;
    expect(hunterLook(DEFAULT_LOOK,restored,{},'leader').helmet).toBe(first.helmet);
    expect(hunterLook(DEFAULT_LOOK,restored,{},'medic').helmet).toBe(DEFAULT_LOOK.helmet);
    const reset=tintPiece(restored,'leader','01',0,originalDye())!;
    expect(hunterLook(DEFAULT_LOOK,reset,{},'leader').helmet).toBe('stitch-01');
    expect(reset.stitches?.tints?.leader).toBeUndefined();
  });

  it('keeps 172 dye combinations independent on every character, including the collector ring',()=>{
    const h=newHunter();
    h.stitches={...stitchesOf(h),owned:stitches.map(s=>s.id),clues:['S09','S10','S11','S12'],evidence:['S09','S10','S11','S12']};
    let next=h;
    const trial=dyes.filter(d=>d.route==='Starter').map(d=>d.id);
    for(const [c,cls] of CLASS_IDS.entries())for(const [n,s] of stitches.entries()){
      for(let i=0;i<4;i++)if(s.parts[i]){
        const colors=Array.from({length:3},(_,j)=>trial[(n+c+i+j)%trial.length]) as PieceDye;
        next=tintPiece(next,cls,s.id,i,colors)!;
      }
    }
    expect(validHunter(next)).toBe(true);
    for(const cls of CLASS_IDS){
      const book=next.stitches!.tints![cls]!;
      expect(Object.keys(book)).toHaveLength(172);
      const look=stitchLook(DEFAULT_LOOK,['S09','02','29','40'],next.stitches!.owned,book);
      expect(look.gloves).toBe(look.uniform);
      expect(look.scarf).toBe(look.cape);
      for(const [slot,id] of ['S09','02','29','40'].entries()){
        const style=[look.helmet,look.shoulders,look.uniform,look.cape][slot];
        expect(style).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
        const s=stitchStyle(style)!;
        expect(s.id).toBe(id);
        expect([s.colors[0],s.colors[2],s.colors[3]]).toEqual(book[dyeKey(id,slot)].map(key=>dyeById(key!)!.color));
      }
      expect(stitchCount(look.cape)).toBe(40);
      for(let i=1;i<=40;i++)expect(stitchFilled(look.cape,i)).toBe(true);
    }
    const partial=stitchLook(DEFAULT_LOOK,[null,null,null,'40'],['01','29','40'],next.stitches!.tints!.leader);
    expect(stitchCount(partial.cape)).toBe(3);
    expect([1,2,29,40].map(i=>stitchFilled(partial.cape,i))).toEqual([true,false,true,true]);
  });

  it('copies worn channels to all eight without overwriting colours on other pieces',()=>{
    let h=tintPiece(wearing(),'medic','02',0,combo)!;
    h=tintPiece(h,'medic','01',0,combo)!;
    h=tintPiece(h,'leader','01',2,['cobalt',null,'linen'])!;
    const all=fitStitches(h,'leader',h.stitches!.fits.leader!,true)!;
    for(const cls of CLASS_IDS){
      expect(all.stitches!.tints![cls]!['01.0']).toBeUndefined();
      expect(all.stitches!.tints![cls]!['01.2']).toEqual(['cobalt',null,'linen']);
    }
    expect(all.stitches!.tints!.medic!['02.0']).toEqual(combo);
    expect(all.stitches!.tints!.leader!['01.2']).not.toBe(all.stitches!.tints!.medic!['01.2']);
    const changed=tintPiece(all,'medic','01',2,originalDye())!;
    expect(changed.stitches!.tints!.leader!['01.2']).toEqual(['cobalt',null,'linen']);
  });
  it('rejects locked colours, unowned pieces, bad channels and wrong solo groups',()=>{
    const h=grantStitch(wearing(),'S01');
    for(const colors of [['rose',null,null],['__proto__',null,null],['pine'],[null,null,null,null],new Array(3)])
      expect(tintPiece(h,'leader','01',0,colors as PieceDye)).toBeNull();
    expect(tintPiece(h,'leader','10',0,combo)).toBeNull();
    expect(tintPiece(h,'leader','S01',2,combo)).toBeNull();
    for(const key of ['foo','00.0','01.00','01.0.3','01.','S01.3','05.1','01.4'])
      expect(validHunter({...h,stitches:{...stitchesOf(h),tints:{leader:{[key]:combo}}}})).toBe(false);
    for(const list of [['rose','rose'],['pine'],['oops']])
      expect(validHunter({...h,stitches:{...stitchesOf(h),dyes:list}})).toBe(false);
  });
  it('persists a checked payment and validates dye entitlements when importing',()=>{
    const db=store(),other=store();
    const h=wearing();
    Object.assign(h.inventory,{Berries:2,Wildflowers:1});
    expect(saveHunter(h,newHunter(),db)).toBe(true);
    const paid=craftDye(h,'rose')!;
    expect(saveHunter(paid,h,db)).toBe(true);
    expect(saveHunter(tintPiece(h,'leader','01',1,combo)!,h,db)).toBe(false);
    const next=tintPiece(paid,'leader','01',1,[null,'rose',null])!;
    expect(saveHunter(next,paid,db)).toBe(true);
    expect(importSaves(exportSaves(db),other).ok).toBe(true);
    expect(loadHunter(other)).toEqual(next);
    const file=JSON.parse(exportSaves(db));
    file.data[HUNTER_KEY]=JSON.stringify({...next,stitches:{...next.stitches,dyes:[]}});
    expect(importSaves(JSON.stringify(file),other).ok).toBe(false);
    expect(loadHunter(other)).toEqual(next);
  });
  it('credits earned colours just once for existing achievements and cleans paid fittings on reset',()=>{
    const db=store();
    db.setItem('frontline.career.v1',JSON.stringify({totals:{revives:25}}));
    const first=syncStitches(db);
    expect(first.newDyes).toEqual(['poppy']);
    expect(syncStitches(db).newDyes).toEqual([]);
    const h=tintPiece(grantStitch(first.h,'05'),'leader','05',2,combo)!;
    const ready=tintPiece(h,'leader','10',0,['poppy',null,null])!;
    const clean=reconcileStitches(ready,{},[]);
    expect(clean.stitches!.tints!.leader).toEqual({'10.0':['poppy',null,null]});
    expect(clean.stitches!.dyes).toEqual(['poppy']);
    expect(validHunter(clean)).toBe(true);
  });
});
