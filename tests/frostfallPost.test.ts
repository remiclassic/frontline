import {it,expect} from 'vitest';
import {Frostfall,validFrostState} from '../src/core/Frostfall';
import {letters} from '../src/core/FrostPost';
import {life} from '../src/core/FrostLife';
import {frostContacts,nearbyContact} from '../src/sim/FrostCrowd';
import {LOCKER_KEY,newProfile} from '../src/loot/Store';

function setup(){
  const data=new Map([[LOCKER_KEY,JSON.stringify(newProfile('winter-post'))]]);
  const store={getItem:(k:string)=>data.get(k)??null,fail:false,setItem(k:string,v:string){
    if(this.fail)throw Error('No space');
    data.set(k,v);
  }};
  const f=new Frostfall(store);
  expect(f.start('watch',false,'Lantern Yard').ok).toBe(true);
  return {f,store};
}
it('forms one route through nine unique permanent addresses',()=>{
  const seen=new Set<string>();
  let id='pippa';
  for(const _ of frostContacts){
    const c=frostContacts.find(q=>q.id===id)!;
    expect(nearbyContact(c)).toBe(c);
    expect(nearbyContact({...c,y:c.y-4})).toBeUndefined();
    expect(seen.has(id)).toBe(false);
    seen.add(id);id=letters[id].to;
  }
  expect(id).toBe('pippa');
  expect(seen.size).toBe(9);
});

it('keeps mail safe across reload and pays a single bonus on the final handoff',()=>{
  const {f,store}=setup();
  let l=f,id='abe';
  const supply=life(f.state).supplies,rep=f.state.rep;
  for(let i=0;i<9;i++){
    expect(l.post(id,'collect').ok).toBe(true);
    expect(l.run!.bag).toHaveLength(0);
    expect(l.post(id,'collect').ok).toBe(false);
    expect(l.post(id,'deliver').ok).toBe(false);
    l=new Frostfall(store);
    expect(l.state.post?.carrying).toBe(id);
    id=letters[id].to;
    expect(l.post(id,'deliver').ok).toBe(true);
    expect(l.post(id,'deliver').ok).toBe(false);
  }
  expect(l.post(id,'collect').ok).toBe(false);
  expect(l.state.city!.supplies).toBe(supply+12);
  expect(l.state.rep).toBe(rep+3);
  expect(validFrostState(l.state)).toBe(true);
});

it('preserves an undelivered letter if the locker write fails and rejects invented routes',()=>{
  const {f,store}=setup();
  expect(f.post('pippa','collect').ok).toBe(true);
  store.fail=true;
  expect(f.post('moss','deliver').ok).toBe(false);
  expect(f.state.post).toEqual({carrying:'pippa',delivered:[]});
  store.fail=false;
  expect(f.post('moss','deliver').ok).toBe(true);
  for(const post of [{carrying:'moss',delivered:['moss']},{delivered:['ivo','ivo']},{delivered:['stolen']}]){
    expect(validFrostState({...f.state,post})).toBe(false);
  }
});
