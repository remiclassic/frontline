import { describe,expect,it } from 'vitest';
import { CLASS_IDS } from '../src/config';
import { arsenal } from '../src/core/Arsenal';
import { Career,DEFAULT_LOOK } from '../src/core/Career';
import { collect } from '../src/core/Economy';
import { hunterLook,loadHunter,newHunter,saveHunter,validHunter } from '../src/core/Hunts';
import { craftPattern,equipPattern,equippedPattern,hasPattern,paintsOf,patternById,patternDyes,
  patternProgress,patternRequirements,patterns,resolvePaint,unlockPatterns } from '../src/core/Lacquer';
import { materials,type Source } from '../src/core/Recipes';
import { craftDye,dyeById,dyes } from '../src/core/StitchDyes';
import { grantStitch,originalDye,type PieceDye } from '../src/core/Stitches';
import { stitchProgress } from '../src/core/StitchRewards';

function storage(){
  const db=new Map<string,string>();
  return {getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>{db.set(k,v);}};
}
const [a,b]=arsenal.map(item=>item.id);

describe('Squad lacquer collection',()=>{
  it('offers two designs per motif and four free patterns on old saves',()=>{
    const h=newHunter();
    expect(validHunter(h)).toBe(true);
    expect(hasPattern(h,'unknown')).toBe(false);
    expect(paintsOf(h)).toEqual({});
    expect(hunterLook(DEFAULT_LOOK,h)).not.toHaveProperty('paints');
    expect(patterns).toHaveLength(32);
    for(const k of ['id','name'] as const)expect(new Set(patterns.map(p=>p[k])).size).toBe(32);
    expect(new Set(patterns.map(p=>p.colors.join())).size).toBe(32);
    expect(new Set(patterns.map(p=>p.tier))).toEqual(new Set([1,2,3,4,5]));
    expect(patterns.filter(p=>hasPattern(h,p.id)).map(p=>p.id)).toEqual(['briar','brook','dusk','adder']);
    for(const motif of 'petal wave star scale vine diamond wing frost sun moon check feather crown bee leaf knot'.split(' ')){
      expect(patterns.filter(p=>p.motif===motif)).toHaveLength(2);
    }
    for(const p of patterns){
      expect(patternById(p.id)).toBe(p);
      expect(p.goal).toBeTruthy();
      expect(p.colors).toHaveLength(3);
      expect(resolvePaint(p.id,originalDye())).toEqual({id:p.id,colors:p.colors,motif:p.motif});
      expect(craftPattern(h,p.id)).toBeNull();
    }
    expect(h.lacquer).toBeUndefined();
  });

  it('funds the first craft from one garden trip and keeps the debit and unlock in one save',()=>{
    const store=storage(),h=newHunter(),{next}=collect(h,'herb','garden',1)!;
    expect(saveHunter(next,h,store)).toBe(true);
    const before=structuredClone(next);
    expect(patternRequirements(next,'clover')).toBe('');
    const made=craftPattern(next,'clover')!;
    expect(next).toEqual(before);
    expect(made.inventory).toEqual({...before.inventory,'Medicinal herbs':3,Flax:1});
    expect(made.lacquer).toEqual({owned:['clover'],equipped:{},tints:{}});
    expect(craftPattern(made,'clover')).toBeNull();
    expect(saveHunter(made,next,store)).toBe(true);
    expect(saveHunter(made,next,store)).toBe(false);
    expect(loadHunter(store)).toEqual(made);
    expect(patternProgress(made,{}).clover).toEqual({have:3,need:3});
  });

  it('can craft all sixteen patterns on a single save with only renewable gathering',()=>{
    let h=newHunter(),time=0;
    const recipes=patterns.filter(p=>p.route==='Craft');
    expect(recipes).toHaveLength(16);
    for(const p of recipes){
      expect(Object.keys(p.cost).length).toBeGreaterThan(0);
      for(const [key,n] of Object.entries(p.cost)){
        expect(n>0&&Number.isSafeInteger(n)).toBe(true);
        const source=materials[key].source as Source;
        for(let i=0;i<25&&(h.inventory[key]??0)<n;i++){
          time+=120000;
          h=collect(h,source,source,time)!.next;
        }
      }
      expect(patternRequirements(h,p.id),p.name).toBe('');
      const inventory={...h.inventory};
      for(const [key,n] of Object.entries(p.cost))inventory[key]-=n;
      h=craftPattern(h,p.id)!;
      expect(h.inventory).toEqual(inventory);
      expect(validHunter(h)).toBe(true);
    }
    expect(h.lacquer?.owned).toEqual(recipes.map(p=>p.id));
    expect(paintsOf(h)).toEqual({});
  });

  it('uses real career records, respects partial progress and honours previously earned armour',()=>{
    const store=storage(),career=new Career(store).data,h=newHunter();
    career.totals.events=9;
    const p=stitchProgress(h,career,store);
    expect(patternProgress(h,p).phoenix).toEqual({have:9,need:10});
    expect(unlockPatterns(h,p)).toBe(h);
    career.totals.events++;
    const first=unlockPatterns(h,stitchProgress(h,career,store));
    expect(first.lacquer?.owned).toEqual(['phoenix']);
    expect(unlockPatterns(first,p)).toBe(first);
    expect(patternProgress(first,p).phoenix).toEqual({have:10,need:10});
    const all=Object.fromEntries(Object.entries(p).map(([key,{need}])=>[key,{have:need,need}]));
    const previous=['S03','30','S06','S04','31','24','32','33','S05','22','36','39'].reduce(grantStitch,h);
    const expected=patterns.filter(d=>d.route==='Earn').map(d=>d.id);
    expect(expected).toHaveLength(12);
    expect(unlockPatterns(previous,{}).lacquer?.owned).toEqual(expected);
    expect(unlockPatterns(h,all).lacquer?.owned).toEqual(expected);
    expect(unlockPatterns(h,{'39':{have:0,need:0}})).toBe(h);
  });

  it('shares all 32 dyes, validates unlocks and keeps a separate palette for each item and design',()=>{
    const store=storage(),h=newHunter();
    const tint:PieceDye=['rose',null,'pine'];
    expect(equipPattern(h,a,'briar',tint)).toBeNull();
    const made=craftDye(collect(h,'herb','garden',1)!.next,'rose')!;
    const first=equipPattern(made,a,'briar',tint)!;
    const second=equipPattern(first,b,'briar',['slate','cobalt',null])!;
    const swapped=equipPattern(second,a,'brook',['linen',null,null])!;
    expect(saveHunter(swapped,h,store)).toBe(true);
    tint[0]='pine';
    patternDyes(first,a,'briar')[0]='linen';
    const saved=loadHunter(store);
    expect(equippedPattern(saved,a)).toBe('brook');
    expect(patternDyes(saved,b,'briar')).toEqual(['slate','cobalt',null]);
    const cleared=equipPattern(saved,a,null)!;
    expect(equippedPattern(cleared,a)).toBeUndefined();
    const restored=equipPattern(cleared,a,'briar')!;
    expect(patternDyes(restored,a,'briar')).toEqual(['rose',null,'pine']);
    expect(paintsOf(restored)[a].colors).toEqual([dyeById('rose')!.color,patterns[0].colors[1],dyeById('pine')!.color]);
    const reset=equipPattern(restored,a,'briar',originalDye())!;
    expect(patternDyes(reset,a,'briar')).toEqual(originalDye());
    expect(patternDyes(reset,a,'brook')).toEqual(['linen',null,null]);
    expect(patternDyes(reset,b,'briar')).toEqual(['slate','cobalt',null]);
    for(const d of dyes)expect(resolvePaint('brook',[null,d.id,null]).colors[1]).toBe(d.color);
  });

  it('passes the whole cosmetic collection through every class and tailoring preview',()=>{
    let h=newHunter();
    for(const {id} of arsenal)h=equipPattern(h,id,'dusk')!;
    const paints=paintsOf(h);
    expect(Object.keys(paints)).toHaveLength(arsenal.length);
    for(const cls of CLASS_IDS){
      expect(hunterLook(DEFAULT_LOOK,h,undefined,cls).paints).toEqual(paints);
      expect(hunterLook(DEFAULT_LOOK,h,undefined,cls,'stitch-01').paints).toEqual(paints);
    }
    expect(validHunter(h)).toBe(true);
    const {lacquer,...rest}=h;
    expect(rest).toEqual(newHunter());
    expect(lacquer?.owned).toEqual([]);
  });

  it('rejects damaged saves, unknown items, locked patterns and malformed dye channels',()=>{
    const h=newHunter(),base=equipPattern(h,a,'briar')!.lacquer!;
    expect(equipPattern(h,'constructor','briar')).toBeNull();
    expect(equipPattern(h,a,'clover')).toBeNull();
    expect(equipPattern(h,a,'missing')).toBeNull();
    for(const broken of [
      {owned:['unknown']},{owned:['clover','clover']},{owned:['briar']},
      {equipped:{unknown:'briar'}},{equipped:{[a]:'clover'}},{equipped:[]},
      {tints:{unknown:{}}},{tints:{[a]:{missing:[null,null,null]}}},
      {tints:{[a]:{clover:[null,null,null]}}},{tints:{[a]:{briar:['rose',null,null]}}},
      {tints:{[a]:{briar:[null,null]}}},{tints:{[a]:{briar:['unknown',null,null]}}},
    ])expect(validHunter({...h,lacquer:{...base,...broken} as typeof base})).toBe(false);
  });
});
