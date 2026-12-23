import { expect, test } from 'vitest';
import { LootAuthority, MemoryLootStore, type LootReply } from '../server/LootAuthority';
import { recipes, vendor } from '../src/loot/Economy';
import { type Award } from '../src/loot/Rewards';
import { validProfile } from '../src/loot/Store';

function result(reply:LootReply) {
  if (!reply.ok)throw Error(reply.message);
  expect(validProfile(reply.profile)).toBe(true);
  return reply.profile;
}
const pickup:Award={id:'hunt17-cache',run:'hunt17',source:'cache',map:'valley',risk:2,faction:'nwc'};

test('host resolves the exact catalogue price, item and experience from isolated snapshots',async()=>{
  const host=new LootAuthority(new MemoryLootStore()), client=host.session('one');
  const original=await client.read(), choice=recipes(original).find(o=>o.id==='head')!;
  const request={revision:0,action:{type:'craft',id:choice.id}};
  const pending=client.submit(request);
  request.action.id='chest';
  original.items.length=0;
  original.credits=999999;
  const crafted=result(await pending);
  expect(crafted.credits).toBe(200-choice.cost.credits!);
  expect(crafted.xp).toBe(10);
  expect(crafted.items).toHaveLength(5);
  expect(crafted.items.at(-1)).toEqual(choice.item);
  const offer=vendor(crafted).find(v=>!v.locked)!;
  const bought=result(await client.submit({revision:1,action:{type:'buy',id:offer.id}}));
  expect(bought.credits).toBe(crafted.credits-offer.cost.credits!);
  expect(bought.items.at(-1)).toEqual(offer.item);
  bought.items[0].upgrade=5;
  expect((await client.read()).items[0].upgrade).toBe(0);
});

test('the wire parser rejects extra fields, malformed intents, active-match actions and grants before writing',async()=>{
  const store=new MemoryLootStore(), client=new LootAuthority(store).session('one');
  const p=await client.read(), before=await store.read('one');
  const id=p.items[0].id, action={type:'upgrade',id}, request={revision:0,action};
  const payloads:unknown[]=[
    null,[],{},action,{action},{revision:0},{revision:0,action:null},
    ...[-1,1.5,NaN,Infinity,'0',null,Number.MAX_SAFE_INTEGER+1].map(revision=>({revision,action})),
    ...Object.entries({owner:'two',account:'two',identity:'two',price:0,cost:{},profile:p,xp:2,item:p.items[0],
      grant:pickup,match:pickup,active:true,seed:1,credit:1}).flatMap(([k,v])=>[
        {...request,[k]:v},{revision:0,action:{...action,[k]:v}}
      ]),
    ...[
      {type:'reward',...pickup},{type:'grant',id},{type:'use',supply:'ammo'},{type:'damage'},
      {type:'craft',id:'head',rarity:6},{type:'buy',id:'head',price:0},{type:'grantXP'},
      {type:'equip',id,slot:'bogus'},{type:'equip',id,slot:undefined},{type:'install',id},
      {type:'unequip',slot:'constructor'},{type:'save',name:'__proto__'},{type:'toString'},
      {type:'install',id,weapon:'__proto__'},{type:'calibrate',id,index:0,stat:'admin'},
      {type:'optimize',id,index:4},{type:'extract',id,index:'0'},{type:'refit',id,part:{}},
      Object.create(action),JSON.parse('{"type":"autoCollect","__proto__":{}}'),
      Object.defineProperty({id},'type',{enumerable:true,get(){throw Error('Do not call accessors');}})
    ].map(action=>({revision:0,action}))
  ];
  for(const payload of payloads)expect(await client.submit(payload)).toMatchObject({ok:false,reason:'invalid'});
  expect(await store.read('one')).toBe(before);
  expect(await store.read('two')).toBeNull();
  expect(Object.keys(client).sort()).toEqual(['read','submit']);
});

test('foreign items, incompatible builds, protected sales and locked recipes leave both ledgers unchanged',async()=>{
  const host=new LootAuthority(new MemoryLootStore()), a=host.session('one'), b=host.session('two');
  const initial=await a.read(), other=await b.read();
  const weapon=initial.items[0].id, mod=initial.items[2].id, theirs=other.items[0].id;
  const equipped=result(await a.submit({revision:0,action:{type:'equip',id:weapon}}));
  for(const action of [
    {type:'upgrade',id:theirs},{type:'sell',id:theirs},{type:'equip',id:theirs},
    {type:'install',id:mod,weapon:theirs},{type:'install',id:other.items[2].id,weapon},
    {type:'equip',id:weapon,slot:'mask'},{type:'sell',id:weapon},{type:'craft',id:'ironfang'}
  ])expect(await a.submit({revision:1,action})).toMatchObject({ok:false,reason:'denied'});
  expect(await a.read()).toEqual(equipped);
  expect(await b.read()).toEqual(other);
  const installed=result(await a.submit({revision:1,action:{type:'install',id:mod,weapon}}));
  expect(installed.mods[weapon]).toEqual([mod]);
  result(await a.submit({revision:2,action:{type:'save',name:'Hunter 1'}}));
  expect((await a.read()).loadouts['Hunter 1'].mods[weapon]).toEqual([mod]);
});

test('concurrent hosts consume a single revision once and reject replays after reconnect',async()=>{
  const store=new MemoryLootStore();
  const clients=[new LootAuthority(store).session('one'),new LootAuthority(store).session('one')];
  const p=await clients[0].read();
  const message={revision:0,action:{type:'craft',id:'medical'}};
  const replies=await Promise.all(clients.map(client=>client.submit(message)));
  expect(replies.filter(r=>r.ok)).toHaveLength(1);
  expect(replies.find(r=>!r.ok)).toMatchObject({reason:'conflict'});
  const reconnected=new LootAuthority(store).session('one');
  expect(await reconnected.submit(message)).toMatchObject({ok:false,reason:'conflict'});
  const saved=await reconnected.read();
  expect(saved.revision).toBe(1);
  expect(saved.supplies.medical).toBe(p.supplies.medical+1);
  expect(saved.credits).toBe(p.credits-20);
});

test('trusted match rewards, receipts and supply spending persist atomically across hosts',async()=>{
  const store=new MemoryLootStore(), host=new LootAuthority(store), client=host.session('one');
  const start=await client.read();
  const first=result(await host.reward('one',pickup));
  expect(first.items.length).toBe(start.items.length+1);
  expect(first.xp).toBeGreaterThan(start.xp);
  expect(await host.reward('one',pickup)).toMatchObject({ok:false,reason:'denied'});
  const full:Award={...pickup,id:'hunt17-end',source:'boss',species:'worldbreaker',won:true,complete:true};
  const settled=result(await host.reward('one',full));
  expect(settled.items.at(-1)?.named).toBe('worldbreaker');
  expect(settled.receipts).toEqual({'closed-hunt17':1});
  const restarted=new LootAuthority(store);
  for(const event of [pickup,full,{...pickup,id:'hunt17-late'}])
    expect(await restarted.reward('one',event)).toMatchObject({ok:false,reason:'denied'});
  expect(await client.read()).toEqual(settled);
  const spent=result(await restarted.consume('one',settled.revision,'medical'));
  expect(spent.supplies.medical).toBe(settled.supplies.medical-1);
  expect(await host.consume('one',settled.revision,'medical')).toMatchObject({ok:false,reason:'conflict'});
  expect(await client.read()).toEqual(spent);
});

test('damaged or misaddressed rows fail closed instead of creating replacement profiles',async()=>{
  const store=new MemoryLootStore(), host=new LootAuthority(store);
  const foreign=await host.session('two').read();
  for(const [owner,raw] of [['broken','{'],['misrouted',JSON.stringify(foreign)]]){
    await store.compareAndSwap(owner,null,raw);
    const session=host.session(owner);
    await expect(session.read()).rejects.toThrow('Invalid stored locker');
    await expect(session.submit({revision:0,action:{type:'autoCollect'}})).rejects.toThrow('Invalid stored locker');
    await expect(host.reward(owner,pickup)).rejects.toThrow('Invalid stored locker');
    expect(await store.read(owner)).toBe(raw);
  }
});
