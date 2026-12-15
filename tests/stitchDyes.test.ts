import { describe, expect, it } from 'vitest';
import { Career } from '../src/core/Career';
import { collect, gathers } from '../src/core/Economy';
import { BEAST_IDS, concludeHunt, loadHunter, newHunter, saveHunter, validHunter } from '../src/core/Hunts';
import { materials, type Source } from '../src/core/Recipes';
import { craftDye, dyeById, dyeProgress, dyeRequirements, dyes, hasDye, unlockDyes } from '../src/core/StitchDyes';
import { stitchProgress } from '../src/core/StitchRewards';
import { grantStitch, stitchesOf } from '../src/core/Stitches';
import { DRILLS, TrainingProgress } from '../src/core/Training';

function storage(){
  const db=new Map<string,string>();
  return {
    getItem:(key:string)=>db.get(key)??null,
    setItem:(key:string,value:string)=>{db.set(key,value);},
  };
}

describe('Armour dyes',()=>{
  it('makes only the five starter colours available on a new or legacy save',()=>{
    const h=newHunter(),w=stitchesOf(h);
    expect(dyes).toHaveLength(32);
    for(const key of ['id','name','color'] as const)expect(new Set(dyes.map(d=>d[key])).size).toBe(dyes.length);
    expect(dyes.filter(d=>d.route==='Starter')).toHaveLength(5);
    expect(dyes.filter(d=>d.route==='Craft')).toHaveLength(15);
    for(const d of dyes){
      expect(d.id).toMatch(/^[a-z]{1,12}$/);
      expect(dyeById(d.id)).toBe(d);
      expect(Number.isSafeInteger(d.color)&&d.color>=0&&d.color<=0xffffff).toBe(true);
      expect(d.goal).toBeTruthy();
      expect(hasDye(w,d.id)).toBe(d.route==='Starter');
      expect(!!Object.keys(d.cost).length).toBe(d.route==='Craft');
      expect(craftDye(h,d.id)).toBeNull();
    }
    expect(hasDye({...w,dyes:['unknown']},'unknown')).toBe(false);
    expect(dyeById('constructor')).toBeUndefined();
    expect(craftDye(h,'unknown')).toBeNull();
    expect(unlockDyes(h,{})).toBe(h);
    expect(h.stitches).toBeUndefined();
  });

  it('unlocks Briar Rose on a first garden visit and saves the debit once',()=>{
    const store=storage(),h=newHunter();
    const {next,loot}=collect(h,'herb','garden',1)!;
    expect(loot).toMatchObject({Berries:2,Wildflowers:2});
    expect(saveHunter(next,h,store)).toBe(true);
    const before=structuredClone(next);
    expect(dyeRequirements(next,'rose')).toBe('');
    const made=craftDye(next,'rose')!;
    expect(next).toEqual(before);
    expect(made.inventory).toEqual({...before.inventory,Berries:0,Wildflowers:1});
    expect(made.stitches?.dyes).toEqual(['rose']);
    expect(saveHunter(made,next,store)).toBe(true);
    expect(saveHunter(made,next,store)).toBe(false);
    const saved=loadHunter(store);
    expect(saved).toEqual(made);
    expect(dyeProgress(saved,{}).rose).toEqual({have:3,need:3});
    const full=collect(saved,'herb','garden',100000)!;
    expect(craftDye(full.next,'rose')).toBeNull();
    expect(dyeRequirements(full.next,'rose')).toBe('Already unlocked');
  });

  it('counts required units separately and never pays with a surplus of another ingredient',()=>{
    const h=newHunter();
    h.inventory.Berries=50;
    expect(dyeProgress(h,{}).rose).toEqual({have:2,need:3});
    expect(dyeRequirements(h,'rose')).toContain('1 Wildflowers');
    expect(craftDye(h,'rose')).toBeNull();
    expect(h.inventory.Berries).toBe(50);
    h.inventory.Wildflowers=NaN;
    expect(craftDye(h,'rose')).toBeNull();
  });

  it('can craft every recipe on one character using only repeatable gathering and no tool upgrades',()=>{
    let h=grantStitch(newHunter(),'04');
    h.stitches!.pin='12';
    let time=0;
    const crafted:string[]=[];
    for(const d of dyes.filter(d=>d.route==='Craft')){
      for(const [key,n] of Object.entries(d.cost)){
        expect(Number.isSafeInteger(n)&&n>0).toBe(true);
        const source=materials[key].source as Source;
        expect(Object.hasOwn(gathers,source)).toBe(true);
        for(let i=0;i<20&&(h.inventory[key]??0)<n;i++){
          time+=120000;
          h=collect(h,source,source,time)!.next;
        }
      }
      expect(dyeRequirements(h,d.id),d.name).toBe('');
      const before=structuredClone(h),expected={...h.inventory};
      for(const [key,n] of Object.entries(d.cost))expected[key]-=n;
      const next=craftDye(h,d.id)!;
      expect(h).toEqual(before);
      crafted.push(d.id);
      expect(next).toEqual({...before,inventory:expected,stitches:{...before.stitches,dyes:crafted}});
      expect(validHunter(next)).toBe(true);
      h=next;
    }
    expect(crafted).toHaveLength(15);
    expect(h.works?.owned).toEqual([]);
  });

  it('uses real training, career and Beast Hunt evidence, including partial progress',()=>{
    const store=storage(),career=new Career(store).data;
    const training=new TrainingProgress(store);
    training.complete(DRILLS.find(d=>d.group==='Basics')!.id);
    let h=newHunter();
    career.totals.revives=24;
    for(const id of BEAST_IDS.slice(0,-1))h=concludeHunt(h,id,true,60,[0,0,0]).next;
    const partial=stitchProgress(h,career,store),status=dyeProgress(h,partial);
    expect(status.poppy).toEqual({have:24,need:25});
    expect(status.lime).toMatchObject({have:2,need:3,detail:expect.any(String)});
    h=unlockDyes(h,partial);
    expect(h.stitches?.dyes).toEqual(['bronze']);
    career.totals.revives++;
    h=concludeHunt(h,BEAST_IDS.at(-1)!,true,60,[0,0,0]).next;
    const full=stitchProgress(h,career,store),next=unlockDyes(h,full);
    expect(next.stitches?.dyes).toEqual(['bronze','poppy','lime']);
    expect(next.inventory).toEqual(h.inventory);
    expect(unlockDyes(next,full)).toBe(next);
    expect(unlockDyes(next,{})).toBe(next);
    expect(dyeProgress(next,partial).poppy).toEqual({have:25,need:25});
  });

  it('awards all twelve milestones from live progression or previously earned armour, never from a purchase',()=>{
    const store=storage(),h=newHunter(),p=stitchProgress(h,new Career(store).data,store);
    expect(unlockDyes(h,p)).toBe(h);
    expect(unlockDyes(h,{'04':{have:0,need:0},'10':{have:Infinity,need:25}})).toBe(h);
    const complete=Object.fromEntries(Object.entries(p).map(([key,{need}])=>[key,{have:need,need}]));
    const expected=dyes.filter(d=>d.route==='Earn').map(d=>d.id);
    expect(unlockDyes(h,complete).stitches?.dyes).toEqual(expected);
    const paid=grantStitch(grantStitch(h,'05'),'27');
    expect(unlockDyes(paid,{})).toBe(paid);
    const earned=['04','03','09','13','14','10','21','37','11','34','38','12'].reduce(grantStitch,h);
    expect(unlockDyes(earned,{}).stitches?.dyes).toEqual(expected);
    expect(earned.stitches?.dyes).toBeUndefined();
  });
});
