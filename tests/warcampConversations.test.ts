import { afterEach, expect, test, vi } from 'vitest';
import { Conversations, neighbour, neighbours, vendor } from '../src/warcamp/Conversations';
import { PLACES, site } from '../src/warcamp/Places';
import { routines } from '../src/warcamp/Residents';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { world } from './harness';

const key='frontline.warcamp.post.v1';
const hosts=PLACES.filter(p=>p.id!=='fire').map(p=>vendor(p.id));
const locals=(Object.keys(neighbours) as (keyof typeof neighbours)[]).map(neighbour);
const cast=[...hosts,...locals];

function storage(value:string|null=null){
  const data=new Map<string,string>();
  if(value!==null)data.set(key,value);
  const store={
    getItem:(id:string)=>data.get(id)??null,
    setItem:vi.fn((id:string,n:string)=>{data.set(id,n)}),
  };
  vi.stubGlobal('localStorage',store);
  return store;
}
afterEach(()=>vi.unstubAllGlobals());

test('each named character has a single routine, a scripted exchange and a valid service',()=>{
  storage();
  const script=new Conversations();
  const names=cast.map(p=>p.name);
  const actors=routines().map(r=>r.person);
  expect(new Set(names).size).toBe(names.length);
  expect(actors).toHaveLength(cast.length);
  expect(actors).toEqual(expect.arrayContaining(cast));
  for(const p of cast){
    const place=site(p.place);
    expect(place,p.name).toBeDefined();
    if(hosts.includes(p))expect(p).toMatchObject({name:place.host,line:place.line});
    for(const value of Object.values(p))expect(value.trim(),p.name).not.toBe('');
    script.begin(p);
    const panel=script.panel();
    for(const text of [p.role,p.line,p.question,'data-camp="reply:ask"','data-camp="greet"',
      `data-camp="${place.id}"`,`data-camp="track:${place.id}"`])expect(panel,p.name).toContain(text);
    expect(panel).not.toContain('Good to see you again.');
    script.respond('ask');
    expect(script.panel()).toContain(p.reply);
    script.begin(p);
    expect(script.panel()).toContain('Good to see you again. '+p.line);
  }
  expect(script.step).toBe(0);
});

test('missing speakers, unknown replies and a matching name at the wrong post cannot start a delivery',()=>{
  const store=storage();
  const script=new Conversations();
  script.respond('post');
  script.respond('ask');
  expect(script.panel()).toBe('');
  script.begin(vendor('gate'));
  const greeting=script.panel();
  script.respond('invalid');
  expect(script.panel()).toBe(greeting);
  script.begin({...vendor('gate'),place:'market'});
  expect(script.panel()).not.toContain('reply:post');
  script.respond('post');
  expect(script.step).toBe(0);
  expect(store.setItem).not.toHaveBeenCalled();
});

test('Crown Courier offers, tracks and saves only the next handoff, then retires the errand',()=>{
  const store=storage();
  const sequence=['gate','market','motor','gate'];
  let script=new Conversations();
  expect(script.target).toBe('');
  for(const [index,id] of sequence.entries()){
    expect(script.complete).toBe(false);
    for(const p of cast.filter(p=>p.name!==site(id).host)){
      script.begin(p);
      expect(script.panel(),p.name).not.toContain('data-camp="reply:post"');
      script.respond('post');
      expect(script.step).toBe(index);
    }
    script.begin(vendor(id));
    expect(script.panel()).toContain('data-camp="reply:post"');
    expect(script.panel()).not.toContain('Continue delivery');
    script.respond('post');
    const next=sequence[index+1]??'';
    if(next)expect(script.panel()).toContain(`data-camp="track:${next}"`);
    else expect(script.panel()).toContain('Crown Courier · Dispatch delivered');
    script.respond('post'); // Double clicks cannot skip the next handoff.
    expect(store.setItem).toHaveBeenCalledTimes(index+1);
    expect(store.getItem(key)).toBe(String(index+1));
    script=new Conversations();
    expect(script.step).toBe(index+1);
    expect(script.target).toBe(next);
  }
  expect(script.complete).toBe(true);
  script.begin(vendor('gate'));
  expect(script.panel()).not.toContain('reply:post');
  expect(script.panel()).not.toContain('Continue delivery');
  expect(script.panel()).toContain('Crown Courier · Dispatch delivered');
});

test.each(['','{','null','true','"2"','[2]','{"step":2}','-1','1.5','5'])(
  'invalid courier save %j starts a new errand without overwriting storage',raw=>{
    const store=storage(raw);
    const script=new Conversations();
    expect(script.step).toBe(0);
    expect(script.target).toBe('');
    expect(script.complete).toBe(false);
    expect(store.setItem).not.toHaveBeenCalled();
  });

test('unavailable storage keeps the errand playable for this visit',()=>{
  const denied=()=>{throw Error('Storage unavailable')};
  vi.stubGlobal('localStorage',{getItem:denied,setItem:denied});
  const script=new Conversations();
  for(const id of ['gate','market','motor','gate']){
    script.begin(vendor(id));
    script.respond('post');
    expect(script.panel()).toContain('Progress lasts for this visit.');
  }
  expect(script.complete).toBe(true);
});

test('posts, seats and complete patrol loops fit the terrain and collision world',()=>{
  const {terrain,col}=world('warcamp',CAMP_MAP);
  const issues:string[]=[];
  for(const {person,stops,bench} of routines()){
    expect(stops.length,person.name).toBeGreaterThan(0);
    for(const [i,[x0,z0,yaw,wait]] of stops.entries()){
      expect([x0,z0,yaw,wait].every(Number.isFinite),person.name).toBe(true);
      expect(wait).toBeGreaterThan(0);
      const [x1,z1]=stops[(i+1)%stops.length];
      const count=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/.15));
      let previous:number|undefined;
      for(let j=0;j<=count;j++){
        const x=x0+(x1-x0)*j/count,z=z0+(z1-z0)*j/count;
        const land=terrain.heightAt(x,z);
        const top=col.groundTop(x,z,land,bench ? .55 : .45);
        const y=bench?land+.46:Math.max(land,top);
        if(bench)expect(Math.abs(top-y),person.name).toBeLessThan(.08);
        if(!(land>0)||!Number.isFinite(y)||(previous!==undefined&&Math.abs(previous-y)>.4)||
          col.resolveCircle({x,z},.34,y,1.76,.4)){
          issues.push(`${person.name} stop ${i} at ${x.toFixed(2)}, ${z.toFixed(2)} (height ${y})`);
          break;
        }
        previous=y;
      }
    }
  }
  expect(issues).toEqual([]);
});
