import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import type {Game} from '../src/Game';
import {Career} from '../src/core/Career';
import {defaultAbilities,savedAbilities} from '../src/core/AbilityLoadout';
import {HUNTER_KEY,newHunter} from '../src/core/Hunts';
import {autoTrigger} from '../src/player/AutoAbilities';
import {POWERS} from '../src/sim/Powers';
import {signatureFor} from '../src/sim/Signatures';
import {AbilityPicker} from '../src/ui/AbilityPicker';
import {Fitting} from '../src/warcamp/Fitting';

describe('Warcamp and deployment ability picker',()=>{
  beforeEach(()=>{
    const store=new Map<string,string>();
    vi.stubGlobal('localStorage',{
      getItem:(k:string)=>store.get(k)??null,
      setItem:(k:string,v:string)=>store.set(k,v),
      removeItem:(k:string)=>store.delete(k),
    });
  });
  afterEach(()=>vi.unstubAllGlobals());
  it('equips a power from the Armory, swaps slots during deployment and resets the class',()=>{
    const cls='medic';
    const fit=new Fitting({choice:{cls},career:new Career()} as Game);
    expect(fit.panel('armory')).toContain('data-camp="fit:abilities"');
    fit.act('abilities');
    expect(fit.panel('armory')).toContain('data-camp="fit:abilities-slot-1"');
    fit.act('abilities-slot-1');
    fit.act('abilities-echo');
    expect(savedAbilities(cls)).toEqual(['mending','echo']);
    const picker=new AbilityPicker();
    const html=picker.render(cls,false,{Minus:'KeyH',Equal:'KeyJ',Slash:'KeyL'});
    for(const key of ['H','J','L'])expect(html).toContain('<kbd>'+key+'</kbd>');
    expect(html).toContain('Auto abilities on');
    expect(html).toContain(autoTrigger('echo'));
    expect(picker.render(cls,false,{},false)).toContain('Auto abilities off');
    expect(html).toContain('data-act="abilities" data-v="echo"');
    picker.act('slot-0',cls);
    picker.act('echo',cls);
    expect(savedAbilities(cls)).toEqual(['echo','mending']);
    picker.act('reset',cls);
    expect(savedAbilities(cls)).toEqual(defaultAbilities(cls));
  });
  it('explains automatic use beside each power, class signature and equipped hunt signature on touch',()=>{
    const hunter=newHunter();
    hunter.equipped='frostfang';
    Object.assign(hunter.records.frostfang,{crafted:true,wins:1,attempts:1,best:120});
    localStorage.setItem(HUNTER_KEY,JSON.stringify(hunter));
    const picker=new AbilityPicker();
    for(const camp of [true,false]){
      const html=picker.render('scout',camp,{},true,true);
      expect(html).toContain('Auto abilities on');
      expect(html).toContain('tap a ready icon');
      expect(html).not.toContain('<kbd>');
      const triggers=[...html.matchAll(/class="ap-trigger"><strong>Auto<\/strong> ([^<]+)/g)];
      expect(triggers.map(item=>item[1])).toEqual([...Object.keys(POWERS),'scout','frostfang'].map(autoTrigger));
    }
  });
  it('keeps the conditions available as a preview when touch players opt out',()=>{
    const picker=new AbilityPicker();
    picker.act('echo','rifleman');
    const html=picker.render('rifleman',false,{},false,true);
    expect(html).toContain('Auto abilities off');
    expect(html).toContain('Echo pulse equipped in slot 1.');
    expect(html).toContain('Auto off</strong> '+autoTrigger('echo'));
    expect(html).not.toContain('On a controller');
  });
  it('shows powers and unlockable gadgets with effects and cooldowns, plus a separate fixed signature',()=>{
    const picker=new AbilityPicker(),cls='scout';
    const html=picker.render(cls,true);
    for(const p of Object.values(POWERS)){
      expect(html).toContain(p.name);
      expect(html).toContain(p.description);
      expect(html).toContain(p.cooldown+'s cooldown');
      if(p.duration)expect(html).toContain(p.duration+'s active');
    }
    expect(html).toContain(signatureFor(cls).description);
    expect(html).not.toContain('data-camp="fit:abilities-scout"');
  });
  it('ignores equipment and never interpolates a damaged binding',()=>{
    const picker=new AbilityPicker(),cls='scout';
    picker.act('Digit4',cls);
    picker.act('KeyG',cls);
    expect(picker.render(cls,true,{Slash:'<bad>',Minus:'<bad>'})).not.toContain('<bad>');
    expect(savedAbilities(cls)).toEqual(defaultAbilities(cls));
  });
  it('illustrates every selectable power in both pickers and highlights the selected effect',()=>{
    const picker=new AbilityPicker();
    picker.act('mending','scout');
    for(const camp of [true,false]){
      const html=picker.render('scout',camp);
      const previews=[...html.matchAll(/<svg class="ap-preview" data-preview="(\w+)" aria-hidden="true"[^>]*>([\s\S]*?)<\/svg>/g)];
      expect(previews.map(p=>p[1])).toEqual(Object.keys(POWERS));
      expect(new Set(previews.map(p=>p[2])).size).toBe(14);
      expect(html).toMatch(/aria-pressed="true">\s*<svg class="ap-preview" data-preview="mending"/);
    }
  });
});
