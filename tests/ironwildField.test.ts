import {expect,test} from 'vitest';
import {Field,captain,yard} from './living/Field';
function setup(){
 const f=new Field();
 for(const row of yard)f.spawn(...row);
 f.players.set('a',captain());f.players.set('b',captain());
 return f;
}
function run(f:Field,n:number){for(let i=0;i<n;i++)f.step();}
test('two seats, one pot, host transfer mid-throw, discovery and replay protection',()=>{
 let f=setup();
 const take={action:'use',id:2,seq:1} as const;
 expect(f.command('a',take)).toBe(true);
 expect(f.command('b',take)).toBe(false);
 run(f,4);
 expect(f.command('a',{action:'throw',seq:2,x:0,z:-1})).toBe(true);
 run(f,8);f=Field.restore(f.save());run(f,12);
 expect(f.objects[1].used).toBe(true);
 expect(f.objects[2].swing).toBeGreaterThan(0);
 expect(f.objects[3].mode).toBe('investigate');
 expect(f.objects[4].mode).toBe('flee');
 expect(f.objects[5].hidden).toBe(false);
 expect(f.command('a',take)).toBe(false);
 expect(f.command('a',{action:'use',id:6,seq:3})).toBe(false);
 for(const p of f.players.values())Object.assign(p,captain(2,-2),{seq:3});
 expect(f.command('a',{action:'use',id:6,seq:4})).toBe(true);
 expect(f.command('b',{action:'use',id:6,seq:4})).toBe(false);
 expect(f.players.get('a')!.ornament).toBe(true);
});
test('spread respects budget and weather',()=>{
 const f=setup();f.players.set('a',captain(5,-5));
 for(let i=0;i<30;i++)f.spawn('grass',4,-2);
 f.command('a',{action:'use',seq:1,id:12});
 expect(f.burning).toBe(1);run(f,50);
 expect(f.burning).toBe(12);
 f.rain=true;f.step();expect(f.burning).toBe(0);
 expect(f.objects.some(b=>b.fire)).toBe(false);
});
test('bounded physics, no invalid movement or remote repair, nearby loot settles',()=>{
 const f=setup();
 expect(f.command('a',{action:'walk',seq:1,x:NaN,z:0})).toBe(false);
 expect(f.command('a',{action:'use',seq:2,id:9})).toBe(false);
 f.players.set('a',captain(-5,3));
 f.command('a',{action:'use',seq:3,id:7});run(f,100);
 const parts=f.objects.filter(b=>b.kind==='scrap');
 expect(parts).toHaveLength(3);expect(f.active).toBe(0);
 expect(new Set(parts.map(b=>b.x)).size).toBe(3);
 for(let i=0;i<500;i++)f.spawn('rock',0,0);
 expect(f.objects.length).toBe(320);
});

import {Feed,receiver} from './living/Feed';
test('live delta codec ignores idle frames and recovers through a full reconnect',()=>{
 const f=setup(),feed=new Feed(),decode=receiver();
 const send=(full=false)=>JSON.parse(JSON.stringify(feed.frame(f,full)));
 const initial=decode(send());
 expect(feed.frame(f)).toBeUndefined();
 f.command('a',{action:'use',seq:1,id:2});
 const update=send();
 expect(update.changes).toBeDefined();
 expect(()=>receiver()(structuredClone(update))).toThrow();
 const next=decode(update);
 expect(next).not.toEqual(initial);
 expect(receiver()(send(true))).toEqual(next);
});
