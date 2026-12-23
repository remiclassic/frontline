import {it,expect} from 'vitest';
import {Frostfall,type FrostPos,validFrostState} from '../src/core/Frostfall';
import {cases,life,availableFavors,comfortable,insulation,loadKg,pace,newLife,newField,type CityAction} from '../src/core/FrostLife';
import {frostPolitics,frostEvents} from '../src/sim/FrostCity';
import {LOCKER_KEY,newProfile,readProfile} from '../src/loot/Store';
import {frostBuildings,frostGarage,frostHaven,frostPower,frostResearch} from '../src/world/Frostfall';
import {frostFixtures,frostMerchants} from '../src/world/FrostfallAddresses';

function setup(){
  const data=new Map([[LOCKER_KEY,JSON.stringify(newProfile('neighborhood'))]]);
  const store={
    getItem:(key:string)=>data.get(key)??null,fail:false,
    setItem(key:string,v:string){
      if(this.fail)throw Error('No space');
      data.set(key,v);
    },
  };
  const f=new Frostfall(store);
  expect(f.start('watch',false,'Lantern Yard').ok).toBe(true);
  const use=(action:CityAction,pos:FrostPos=frostHaven,vendor?:string)=>f.cityAction(action,{pos,time:4,vendor});
  const search=(id:string)=>use({kind:'drawer',id},frostFixtures.find(q=>q.lot===id&&q.kind==='drawer')!);
  return {f,store,use,search};
}
const progress={time:4,kills:0,distance:9};
const flat={x:-25,y:12,z:25};
const kit=frostMerchants.find(q=>q.id==='kit')!;
const mara=frostMerchants.find(q=>q.id==='mara')!;
it('supports an old locker, limits each drawer to one payout per trip, and remembers keepsakes',()=>{
  const {f,store,use,search}=setup();
  expect(f.state.city).toBeUndefined();
  expect(use({kind:'drawer',id:'aid'},flat).ok).toBe(false);
  expect(search('aid').ok).toBe(true);
  expect(search('aid').ok).toBe(false);
  expect(f.state.city?.supplies).toBe(5);
  expect(f.finish('dead',flat,progress).ok).toBe(true);
  const l=new Frostfall(store);
  expect(l.start('window',false,'West Checkpoint').ok).toBe(true);
  const q=frostFixtures.find(q=>q.lot==='aid'&&q.kind==='drawer')!;
  expect(l.cityAction({kind:'drawer',id:'aid'},{time:4,pos:q}).ok).toBe(true);
  expect(l.state.city?.supplies).toBe(6);
  expect(l.state.city?.found).toEqual(['aid']);
});
it('reserves a home on a real floor, remembers furnishings across a move, and separates temporary shelter',()=>{
  const {f,use,search,store}=setup();
  expect(use({kind:'claim'}).ok).toBe(false);
  expect(use({kind:'claim'},{...flat,y:20}).ok).toBe(false);
  expect(use({kind:'claim'},flat).ok).toBe(true);
  expect(use({kind:'furnish',id:'bed'},{...flat,y:8}).ok).toBe(false);
  expect(use({kind:'furnish',id:'bed'},flat).ok).toBe(true);
  expect(use({kind:'rest'},flat).ok).toBe(true);
  expect(use({kind:'rest'},flat).ok).toBe(false);
  expect(f.run?.field?.camp).toEqual({id:'orchard',floor:1});
  expect(use({kind:'furnish',id:'guest'},flat).ok).toBe(false);
  search('bakery');
  const b=frostBuildings.find(q=>q.id==='fm-suites')!;
  expect(use({kind:'claim'},{...b,y:40}).ok).toBe(true);
  expect(f.finish('abandoned',flat,progress).ok).toBe(true);
  const saved=readProfile(store).frostfall!;
  expect(saved.city?.home).toEqual({id:'fm-suites',floor:8,decor:['bed']});
  expect(saved.active).toBeUndefined();
});
it('respects proximity, available supplies, one-time spending, credit balance and stale writers',()=>{
  const {f,store,use}=setup();
  const stale=new Frostfall(store),start=f.credits;
  expect(use({kind:'buy',id:'coat'},frostHaven,'mara').ok).toBe(false);
  expect(use({kind:'buy',id:'coat'},mara,'mara').ok).toBe(true);
  expect(use({kind:'buy',id:'coat'},mara,'mara').ok).toBe(false);
  expect(f.credits).toBe(start-38);
  expect(use({kind:'project',id:'market'}).ok).toBe(false);
  expect(use({kind:'buy',id:'stock'},kit,'kit').ok).toBe(true);
  expect(use({kind:'project',id:'market'}).ok).toBe(true);
  expect(life(f.state).supplies).toBe(0);
  expect(stale.cityAction({kind:'lamp'},{pos:flat,time:1}).ok).toBe(false);
  expect(insulation(life(f.state))).toBe(.65);
  expect(use({kind:'buy',id:'boots'},mara,'mara').ok).toBe(true);
  expect(insulation(life(f.state))).toBeCloseTo(.52);
});
it('rewards a rescue once even on a failed save and retry, and restores the political map',()=>{
  const {f,store}=setup();
  const politics=frostPolitics(),start=f.credits;
  politics.owners[1]='white';politics.standings.white=12;
  const events=[{...frostEvents.find(e=>e.kind==='distress')!,id:'ev-1-1',until:80}];
  const save=()=>f.checkpoint(flat,progress,98,2,undefined,'ev-1-1',{politics,events});
  store.fail=true;
  expect(save().ok).toBe(false);
  expect(f.state.city).toBeUndefined();
  store.fail=false;
  expect(save().ok).toBe(true);
  expect(save().ok).toBe(true);
  expect(f.credits).toBe(start+20);
  expect(new Frostfall(store).state.city).toMatchObject({politics,residents:1,supplies:5});
});
it('continues a cold case across trips and verifies both endings without repeated payout',()=>{
  const {f,search,use,store}=setup();
  const credits=f.credits;
  expect(use({kind:'transmitter'},frostResearch).ok).toBe(false);
  expect(search('vault').ok).toBe(true);
  for(const c of cases.slice(0,-1))expect(search(c.id).ok).toBe(true);
  expect(use({kind:'transmitter'},frostResearch).ok).toBe(true);
  expect(use({kind:'transmitter'},frostResearch).ok).toBe(false);
  expect(use({kind:'manifest'},frostGarage).ok).toBe(false);
  expect(search('fm-trust').ok).toBe(true);
  expect(f.finish('extracted',flat,progress).ok).toBe(true);
  expect(f.start('closing',false,'West Checkpoint').ok).toBe(true);
  expect(search('fm-parcel').ok).toBe(true);
  expect(use({kind:'manifest'},frostGarage).ok).toBe(true);
  expect(use({kind:'manifest'},frostGarage).ok).toBe(false);
  expect(new Frostfall(store).credits).toBe(credits+230);
});
it('uses a station breaker at track height and preserves the repaired line',()=>{
  const {f,store,use}=setup();
  expect(use({kind:'rail'},{...frostPower,y:8}).ok).toBe(false);
  expect(use({kind:'rail'},frostPower).ok).toBe(true);
  expect(use({kind:'rail'},frostPower).ok).toBe(false);
  expect(new Frostfall(store).state.city).toMatchObject({rail:true,supplies:1});
});
it('allows only one local job and pays the job on an already searched drawer',()=>{
  const {f,search,use}=setup();
  const jobs=availableFavors(newLife(),1),start=f.credits;
  expect(search(jobs[0].site).ok).toBe(true);
  expect(use({kind:'favor',id:jobs[0].id}).ok).toBe(true);
  expect(use({kind:'favor',id:jobs[1].id}).ok).toBe(false);
  expect(search(jobs[0].site).ok).toBe(true);
  expect(search(jobs[0].site).ok).toBe(false);
  expect(f.credits).toBe(start+25);
});
it('applies a bounded pace cost, with a measurable benefit for a porter frame',()=>{
  const {f}=setup(),r=f.run!,c=newLife();
  for(let i=0;i<6;i++)r.bag.push({id:String(i),name:'coil',good:'spool',value:23,rarity:1});
  expect(loadKg(r)).toBe(24);
  const slow=pace(r,c);
  expect(slow).toBeGreaterThanOrEqual(.68);
  expect(slow).toBeLessThan(1);
  c.owned.push('frame');
  expect(comfortable(c)).toBe(23);
  expect(pace(r,c)).toBeGreaterThan(slow);
});
it('rejects corrupted homes, forged supplies and unsafe job keys in locker imports',()=>{
  const {f}=setup();
  const s=f.state;
  s.city=newLife();
  s.active!.field=newField();
  expect(validFrostState(s)).toBe(true);
  s.city.home={id:'orchard',floor:18,decor:[]};
  expect(validFrostState(s)).toBe(false);
  delete s.city.home;
  s.city.supplies=-1;
  expect(validFrostState(s)).toBe(false);
  s.city.supplies=0;s.active!.field!.favor='garbage';
  expect(validFrostState(s)).toBe(false);
});
