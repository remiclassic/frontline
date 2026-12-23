import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { arsenal } from '../src/core/Arsenal';
import { loadHunter, saveHunter } from '../src/core/Hunts';
import { equippedPattern, hasPattern, patternDyes, patterns, resolvePaint } from '../src/core/Lacquer';
import { dyeById, dyes } from '../src/core/StitchDyes';
import { LacquerStudio } from '../src/warcamp/LacquerStudio';

const [item,other]=arsenal.map(entry=>entry.id);
const starter=patterns.find(p=>p.route==='Starter')!;
const recipe=patterns.find(p=>p.route==='Craft')!;
const pigment=dyes.find(d=>d.route==='Craft')!;
function stock(cost:Record<string,number>){
  const h=loadHunter();
  expect(saveHunter({...h,inventory:{...h.inventory,...cost}},h)).toBe(true);
}

describe('Lacquer studio',()=>{
  let studio:LacquerStudio;
  beforeEach(()=>{
    const data=new Map<string,string>();
    vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:vi.fn((k:string,v:string)=>data.set(k,v))});
    studio=new LacquerStudio();
  });
  afterEach(()=>vi.unstubAllGlobals());

  it('paginates every design, previews locked rewards and compares with the default without saving',()=>{
    studio.enter(item);
    const seen=new Set<string>();
    for(let page=0;page<Math.ceil(patterns.length/6);page++){
      for(const [,id] of studio.panel().body.matchAll(/data-camp="fit:lac-select-([^"]+)"/g))seen.add(id);
      studio.act('next');
    }
    expect(seen).toEqual(new Set(patterns.map(p=>p.id)));
    studio.act('filter-Earn');
    expect(studio.panel().body).toContain('<progress');
    expect(studio.panel().body).toContain('class="lac-icon"');
    const locked=studio.selectedId;
    studio.act('compare');
    expect(studio.panel().paint).toBeUndefined();
    studio.act('compare');
    expect(studio.panel().paint?.id).toBe(locked);
    studio.act('equip');
    studio.act('dye');
    studio.act('pick-gold');
    expect(studio.panel().body).toContain('Preview only');
    studio.act('apply');
    studio.act('cancel');
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it('keeps three independent draft channels, restores on cancel and saves only for the selected item',()=>{
    studio.enter(item,starter.id);
    const original=studio.panel().paint;
    studio.act('dye');
    expect(studio.panel().body.match(/fit:lac-pick-/g)).toHaveLength(dyes.length);
    const draft=['pine','cobalt','linen'] as [string,string,string];
    draft.forEach((id,i)=>{studio.act('channel-'+i);studio.act('pick-'+id);});
    expect(studio.panel().paint).toEqual(resolvePaint(starter.id,draft));
    studio.act('compare');
    expect(studio.panel().paint).toEqual(original);
    studio.act('compare');
    studio.act('cancel');
    expect(studio.panel().paint).toEqual(original);
    expect(localStorage.setItem).not.toHaveBeenCalled();
    studio.act('dye');
    draft.forEach((id,i)=>{studio.act('channel-'+i);studio.act('pick-'+id);});
    studio.act('apply');
    expect(patternDyes(loadHunter(),item,starter.id)).toEqual(draft);
    expect(equippedPattern(loadHunter(),item)).toBe(starter.id);
    studio.enter(other,studio.selectedId);
    expect(studio.panel().paint).toEqual(original);
    studio.enter(item);
    studio.act('reset');
    expect(equippedPattern(loadHunter(),item)).toBe(starter.id);
    studio.act('confirm');
    expect(equippedPattern(loadHunter(),item)).toBeUndefined();
    expect(studio.panel().paint).toBeUndefined();
    expect(patternDyes(loadHunter(),item,starter.id)).toEqual(draft);
  });

  it('confirms design and shared dye purchases separately from applying either',()=>{
    const cost={...recipe.cost};
    for(const [k,n] of Object.entries(pigment.cost))cost[k]=(cost[k]??0)+n;
    stock(cost);
    studio.enter(item,recipe.id);
    studio.act('craft');
    expect(studio.panel().body).toContain('lac-confirm');
    expect(hasPattern(loadHunter(),recipe.id)).toBe(false);
    studio.act('confirm');
    expect(hasPattern(loadHunter(),recipe.id)).toBe(true);
    studio.act('dye');
    studio.act('pick-'+pigment.id);
    studio.act('apply');
    expect(equippedPattern(loadHunter(),item)).toBeUndefined();
    studio.act('mix');
    studio.act('confirm');
    expect(loadHunter().stitches?.dyes).toContain(pigment.id);
    expect(equippedPattern(loadHunter(),item)).toBeUndefined();
    studio.act('apply');
    expect(studio.panel().paint?.colors[0]).toBe(dyeById(pigment.id)?.color);
    expect(equippedPattern(loadHunter(),item)).toBe(recipe.id);
    for(const k of Object.keys(cost))expect(loadHunter().inventory[k]).toBe(0);
  });

  it('refuses stale confirmations and never charges the refreshed inventory automatically',()=>{
    stock(recipe.cost);
    studio.enter(item,recipe.id);
    studio.act('craft');
    const before=loadHunter();
    expect(saveHunter({...before,xp:42},before)).toBe(true);
    studio.act('confirm');
    studio.act('confirm');
    expect(studio.panel().body).toContain('lac-craft');
    expect(loadHunter()).toEqual({...before,xp:42});
  });
});
