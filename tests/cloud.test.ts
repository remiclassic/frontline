import {expect,test,vi} from 'vitest';
import {cloud,linked,provision,sync} from '../src/core/Cloud';
import {captainKey,register,captainSlots} from '../src/core/Captain';
import {slotStore,newId} from '../src/core/CaptainStorage';
import {capture,checkpointSummary,restoreCopy} from '../src/core/CloudSnapshot';
import {heads,resume,resolveConflict,recoverVersion,recoveryKey} from '../src/core/CloudHandoff';
import {recoverInstall} from '../src/core/CloudInstall';
import {localCount} from '../src/core/CaptainRoster';

function memory(){
  const m=new Map<string,string>();
  return {get length(){return m.size},key:(i:number)=>[...m.keys()][i]??null,
    setItem:(k:string,v:string)=>{m.set(k,v)},getItem:(k:string)=>m.get(k)??null,
    removeItem:(k:string)=>{m.delete(k)},clear:()=>m.clear(),m};
}
function session(){
  const rows:any[]=[];
  vi.stubGlobal('navigator',{locks:{request:(_name:string,...args:any[])=>args.at(-1)({})}});
  vi.spyOn(cloud.auth,'getSession').mockResolvedValue({data:{session:{user:{id:'owner'}}}} as any);
  const api={
    select:()=>api,eq:()=>api,limit:()=>api,
    order:async()=>({data:[...rows].reverse()}),
    single:async()=>({data:rows.at(-1)}),
    insert:async(row:any)=>{
      if(row.revision!==rows.length+1)return {error:{code:'23505'}};
      rows.push(row);
      return {};
    }
  };
  vi.spyOn(cloud,'from').mockReturnValue(api as any);
  const a=memory(),b=memory();
  const use=(db:Storage)=>vi.stubGlobal('localStorage',db);
  use(a);
  const source=seed(a).profileId;
  return {a,b,source,use,rows};
}
test('handoff reuses one slot through repeated round trips with five unrelated local Captains',async()=>{
  const {a,b,source,use,rows}=session();
  try{
    await sync('','owner',true);
    use(b);
    seed(b);
    for(let i=0;i<4;i++)seed(b,newId());
    const guests=[...b.m];
    const {slot}=await resume('owner',source);
    expect(slot).not.toBe('');
    expect(localCount(captainSlots())).toBe(5);
    for(let i=0;i<6;i++){
      use(a);
      a.setItem('frontline.operations',JSON.stringify({wins:i}));
      await resume('owner',source);
      use(b);
      expect(await resume('owner',source)).toEqual({slot});
      const store=slotStore(b,slot);
      expect(store.getItem('frontline.operations')).toBe(JSON.stringify({wins:i}));
      store.setItem('frontline.training.v1',JSON.stringify({done:[i]}));
      await resume('owner',source);
      use(a);
      expect(await resume('owner',source)).toEqual({slot:''});
      expect(a.getItem('frontline.training.v1')).toBe(JSON.stringify({done:[i]}));
    }
    expect(rows.length).toBe(13);
    expect(captainSlots(b)).toHaveLength(6);
    for(const [k,v] of guests)expect(b.getItem(k)).toBe(v);
    expect(captainSlots(a)).toHaveLength(1);
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});
test('only divergent edits prompt, both choices and backup recovery reuse the same Captain',async()=>{
  const {a,b,source,use,rows}=session();
  try{
    await sync('','owner',true);
    use(b);
    const {slot}=await resume('owner',source);
    const store=slotStore(b,slot);
    const op='frontline.operations';
    for(const local of [false,true]){
      use(a);
      await resume('owner',source);
      a.setItem(op,local?'30':'20');
      await sync('','owner');
      use(b);
      store.setItem(op,local?'31':'21');
      const c=(await resume('owner',source)).conflict!;
      expect(c.slot).toBe(slot);
      if(!local){
        store.setItem(op,'22');
        await expect(resolveConflict(c,false)).rejects.toThrow(/changed/);
        store.setItem(op,'21');
      }
      await resolveConflict(c,local);
      expect(store.getItem(op)).toBe(local?'31':'20');
      expect(captainSlots()).toHaveLength(1);
    }
    const backup=b.getItem(recoveryKey('owner',source))!;
    await recoverVersion('owner',rows.at(-1),backup);
    expect(store.getItem(op)).toBe('21');
    expect(captainSlots()).toHaveLength(1);
    await expect(resume('other',source)).rejects.toThrow(/Account/);
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});
test.each([false,true])('edits during an acknowledged upload conflict only if another device advances too (%s)',async(otherEdit)=>{
  const {a,b,source,use,rows}=session();
  try{
    await sync('','owner',true);
    const key='frontline.operations';
    a.setItem(key,'{"wins":10}');
    const api=cloud.from('captain_saves');
    const insert=api.insert;
    vi.spyOn(api,'insert').mockImplementationOnce((row:any)=>{
      const result=insert.call(api,row);
      a.setItem(key,'{"wins":11}');
      return result;
    });
    await expect(sync('','owner')).rejects.toThrow(/changed|newer/i);
    expect(rows).toHaveLength(2);
    expect(linked('')?.revision).toBe(2);
    expect(a.getItem(key)).toBe('{"wins":11}');
    if(otherEdit){
      use(b);
      const {slot}=await resume('owner',source);
      slotStore(b,slot).setItem(key,'{"wins":12}');
      await sync(slot,'owner');
      use(a);
      const {conflict}=await resume('owner',source);
      expect(JSON.parse(conflict!.local).data[key]).toBe('{"wins":11}');
      expect(JSON.parse(conflict!.remote).data[key]).toBe('{"wins":12}');
      expect(a.getItem(key)).toBe('{"wins":11}');
      expect(rows).toHaveLength(3);
      return;
    }
    expect(await resume('owner',source)).toEqual({slot:''});
    expect(rows).toHaveLength(3);
    use(b);
    const restored=await resume('owner',source);
    expect(restored.conflict).toBeUndefined();
    expect(slotStore(b,restored.slot).getItem(key)).toBe('{"wins":11}');
    expect(captainSlots()).toHaveLength(1);
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});
test('failed in-place writes recover old records and metadata after a restart',async()=>{
  const {a,b,source,use}=session();
  try{
    await sync('','owner',true);
    use(b);
    const {slot}=await resume('owner',source);
    const original=new Map(b.m);
    use(a);
    a.removeItem('frontline.operations');
    a.setItem('frontline.training.v1','{"done":[]}');
    await sync('','owner');
    use(b);
    const write=b.setItem;
    let blocked=false;
    b.setItem=(k,v)=>{
      if(k.endsWith('training.v1'))blocked=true;
      if(blocked)throw Error('Interrupted');
      write(k,v);
    };
    await expect(resume('owner',source)).rejects.toThrow();
    b.setItem=write;
    recoverInstall(b);
    expect(b.m).toEqual(original);
    expect(await resume('owner',source)).toEqual({slot});
    expect(slotStore(b,slot).getItem('frontline.operations')).toBeNull();
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});
test('login prefers server save time across Captains, independent of revision count',()=>{
  const row={captain:'a',name:'Same',revision:12,saved_at:'2026-12-10T00:00:00Z'};
  expect(heads([row,{...row,revision:3},{...row,captain:'b',revision:1,saved_at:'2026-12-12T00:00:00Z'}])
    .map(r=>r.captain)).toEqual(['b','a']);
});
function seed(db:Storage,id=''){
  const store=slotStore(db,id);
  const identity=register({name:'Ember',species:'otter',coat:'frost',silk:'pine'});
  store.setItem(captainKey,JSON.stringify({...identity,captainId:id||undefined}));
  store.setItem('frontline.career.v1','{"xp":42}');
  store.setItem('frontline.operations','{"wins":9}');
  store.setItem('frontline.bonds.1.a.0','{"bond":3}');
  store.setItem('frontline.warcamp.practice.v1','1234');
  return identity;
}
test('conflict review describes each branch without changing the device save',()=>{
  const db=memory();
  seed(db);
  db.setItem('frontline.career.v1',JSON.stringify({xp:2600,history:[{},{}]}));
  db.setItem('frontline.training.v1',JSON.stringify({done:['movement','weapons']}));
  const a=capture(db,'');
  db.setItem('frontline.career.v1',JSON.stringify({xp:2970,history:[{},{}]}));
  const b=capture(db,'');
  expect(checkpointSummary(a.raw,a.id)).toBe((2600).toLocaleString()+' XP · 2 recent matches · 2 drills');
  expect(checkpointSummary(b.raw,b.id)).toContain((2970).toLocaleString()+' XP');
  db.setItem('frontline.training.v1',JSON.stringify({done:['movement','capture']}));
  expect(checkpointSummary(capture(db,'').raw,b.id,a.raw)).toContain('Capturing objectives');
  db.setItem('frontline.training.v1',JSON.stringify({done:['movement','weapons']}));
  expect(capture(db,'')).toEqual(b);
});
test('lost acknowledgement, divergent devices and account switching cannot overwrite a remote head',async()=>{
  const a=memory(),b=memory();
  seed(a);
  const rows:any[]=[];
  let lost=true;
  const api={
    select:()=>api,eq:()=>api,limit:()=>api,
    order:async()=>({data:[...rows].reverse()}),
    single:async()=>({data:rows.at(-1)}),
    insert:async(row:any)=>{
      if(row.revision!==rows.length+1)return {error:{code:'23505'}};
      rows.push(row);
      if(lost){lost=false;throw Error('Dropped response');}
      return {};
    }
  };
  const from=vi.spyOn(cloud,'from').mockReturnValue(api as any);
  try{
    vi.stubGlobal('localStorage',a);
    await expect(sync('','owner',true)).rejects.toThrow('Dropped');
    expect(linked('')).toBeUndefined();
    await sync('','owner',true);
    expect(rows).toHaveLength(1);
    for(const [key,value] of a.m)b.setItem(key,value);
    a.setItem('frontline.operations','{"wins":10}');
    await sync('','owner');
    vi.stubGlobal('localStorage',b);
    await expect(sync('','owner',false,undefined,true)).rejects.toThrow('changed');
    b.setItem('frontline.operations','{"wins":11}');
    await expect(sync('','owner')).rejects.toThrow('Different versions');
    await expect(sync('','another')).rejects.toThrow('linked account');
    expect(rows).toHaveLength(2);
    await sync('','owner',true,rows[1]);
    expect(rows.map(r=>JSON.parse(r.snapshot).data['frontline.operations'])).toEqual(
      ['{"wins":9}','{"wins":10}','{"wins":11}']);
  }finally{from.mockRestore();vi.unstubAllGlobals();}
});
test('legacy plus four slots stay separate and round-trip on another device',()=>{
  const db=memory(),legacy=seed(db);
  const ids=Array.from({length:4},()=>newId());
  for(const id of ids)seed(db,id);
  db.setItem('frontline.settings.v1','"private"');
  db.setItem('sb-token','secret');
  const original=[...db.m];
  expect(capture(db,'').id).toBe(legacy.profileId);
  const other=memory();
  for(const id of ['',...ids]){
    const {raw,id:source}=capture(db,id);
    expect(Object.keys(JSON.parse(raw).data)).toHaveLength(5);
    expect(raw).not.toMatch(/private|secret|slot\./);
    const slot=restoreCopy(other,raw,source);
    expect(capture(other,slot,source).raw).toBe(raw);
    expect(()=>restoreCopy(db,raw,source)).toThrow(/full/);
  }
  expect(captainSlots(other)).toHaveLength(5);
  expect([...db.m]).toEqual(original);
});
test('quota failure, foreign keys, bad locker and unknown schemas preserve originals',()=>{
  const db=memory();
  seed(db);
  const before=[...db.m],{raw,id}=capture(db,'');
  for(const key of ['frontline.settings.v1','frontline.locker.v1','__proto__']){
    const s=JSON.parse(raw);
    s.data={...s.data,[key]:'{}'};
    expect(()=>restoreCopy(db,JSON.stringify(s),id)).toThrow();
  }
  expect(()=>restoreCopy(db,raw.replace('"version":1','"version":2'),id)).toThrow();
  const write=db.setItem;
  db.setItem=(k,v)=>{if(db.length>=before.length+2)throw Error();write(k,v)};
  expect(()=>restoreCopy(db,raw,id)).toThrow();
  expect([...db.m]).toEqual(before);
});

test('guest enrolment verifies one revision and reuses the original local Captain',async()=>{
  const {rows,source}=session();
  try{
    Object.assign(navigator,{onLine:true});
    vi.mocked(cloud.auth.getSession).mockResolvedValueOnce({data:{session:null},error:null});
    const guest=vi.spyOn(cloud.auth,'signInAnonymously').mockResolvedValue({data:{session:{user:{id:'owner'}}}} as any);
    await provision('');await provision('');
    expect(guest).toHaveBeenCalledTimes(1);
    expect(linked('')).toMatchObject({owner:'owner',source,revision:1});
    expect(rows).toHaveLength(1);
    expect(captainSlots()).toHaveLength(1);
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});
test('offline and expired accounts cannot turn into a new guest',async()=>{
  const {a,rows}=session();
  try{
    const guest=vi.spyOn(cloud.auth,'signInAnonymously');
    vi.mocked(cloud.auth.getSession).mockResolvedValue({data:{session:null},error:null});
    Object.assign(navigator,{onLine:false});
    await provision('');
    a.setItem('frontline.account.seen','1');
    Object.assign(navigator,{onLine:true});
    await expect(provision('')).rejects.toThrow('Sign in');
    expect(guest).not.toHaveBeenCalled();expect(rows).toHaveLength(0);
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});

test('an interrupted first upload verifies its parent before sending later progress',async()=>{
  const {a,rows}=session();
  try{
    Object.assign(navigator,{onLine:true});
    const api=cloud.from('captain_saves') as any;
    vi.spyOn(api,'single').mockResolvedValueOnce({error:{message:'network'}});
    await expect(provision('')).rejects.toThrow('verify');
    expect(linked('')).toBeUndefined();
    a.setItem('frontline.career.v1','{"xp":70}');
    await expect(provision('')).rejects.toThrow('Newer progress');
    expect(linked('')?.revision).toBe(1);
    await sync('','owner');
    expect(rows.map(r=>JSON.parse(r.snapshot).data['frontline.career.v1'])).toEqual(['{"xp":42}','{"xp":70}']);
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});
test('a different account cannot claim an interrupted migration',async()=>{
  const {a,rows,source}=session();
  try{
    Object.assign(navigator,{onLine:true});
    a.setItem('frontline.claim.'+source,'another-account');
    await expect(provision('')).rejects.toThrow('Check');
    expect(rows).toHaveLength(0);
    expect(linked('')).toBeUndefined();
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});

import {originalCompany,backupKey} from '../src/core/OriginalCompany';
test('Original company preserves the roster in place and only adds a verified identity once',()=>{
 const db=memory();
 const data={
  'frontline.career.v1':'{"xp":18763,"gold":47}',
  'frontline.warcamp.class.v1':'"medic"',
  'frontline.locker.v1':'{"slots":[1,2,3]}',
  'frontline.story.v1':'{"selected":4}',
  'frontline.settings.v1':'{"volume":0.7}',
  'frontline.training.v1':'{"done":["aim"]}'
 };
 for(const [k,v] of Object.entries(data))db.setItem(k,v);
 db.setItem('sb-example-auth-token','not a save');
 const identity=originalCompany(db);
 expect(identity?.captain).toMatchObject({name:'Clover',species:'rabbit'});
 expect(identity?.main).toBe('roster');
 expect(JSON.parse(db.getItem(backupKey)!).data).toEqual(data);
 expect(originalCompany(db)).toEqual(identity);
 expect(captainSlots(db)).toHaveLength(1);
 for(const [k,v] of Object.entries(data))expect(db.getItem(k)).toBe(v);
});
test('do not invent an identity over a broken save, orphaned binding, empty roster or full disk',()=>{
 const db=memory();expect(originalCompany(db)).toBeUndefined();
 db.setItem('frontline.career.v1','{}');
 db.setItem('ascendant-sync:','{}');expect(originalCompany(db)).toBeUndefined();
 db.removeItem('ascendant-sync:');db.setItem(captainKey,'broken');
 expect(originalCompany(db)).toBeUndefined();expect(db.getItem(captainKey)).toBe('broken');
 db.removeItem(captainKey);db.setItem=()=>{throw Error('quota')};
 expect(()=>originalCompany(db)).toThrow();expect(db.getItem(captainKey)).toBeNull();
});
