import {expect,it,vi} from 'vitest';
import {Group,Vector3} from 'three/webgpu';
import type {Match} from '../src/sim/Match';
import {FrostCity,frostPolitics,type FrostCitySave} from '../src/sim/FrostCity';
import {chooseCall,localCalls,type LocalKind} from '../src/sim/FrostEvents';
import {FrostEventView} from '../src/render/FrostEventView';
import {FROSTFALL,frostHaven} from '../src/world/Frostfall';
import {Frostfall} from '../src/core/Frostfall';
import {LOCKER_KEY,newProfile} from '../src/loot/Store';
import {world} from './harness';

function deploy(kind:LocalKind,saved?:FrostCitySave){
  const pos=new Vector3();
  const m={player:{pos,state:'alive',team:0,hp:33},time:0,notice:vi.fn(),resupply:vi.fn(),
    reachableSupply:(_:unknown,x:number,y:number,z:number)=>Math.hypot(x-pos.x,y-pos.y,z-pos.z)};
  const city=new FrostCity(m as unknown as Match,{run:1},saved??{
    clock:3,serial:2,next:10,politics:frostPolitics(),active:{kind,remaining:90,phase:0},
  });
  const go=(s:{x:number;y:number;z:number})=>pos.set(s.x,s.y,s.z);
  return {city,m,pos,go};
}

it('keeps every objective and alternative on navigable ground',()=>{
  const w=world(FROSTFALL.id,FROSTFALL);
  for(const q of localCalls)for(const s of [...q.stops,...(q.other?[q.other]:[])]){
    const {x,y,z}=s;
    expect(Math.max(w.terrain.heightAt(x,z),w.col.groundTop(x,z,y)),s.site).toBeCloseTo(y);
    expect(w.col.resolveCircle({x,z},.4,y,1.75),s.site).toBeFalsy();
    expect(w.nav.isBlocked(x,z),s.site).toBe(false);
  }
});

it.each(localCalls)('routes a single playable $kind call to a local player, then retires it',q=>{
  const {city,m,go,pos}=deploy(q.kind);
  const id=city.active!.id;
  const other=localCalls.find(r=>r!==q&&r.district===q.district)!;
  expect(chooseCall(q.stops[0],[other.kind],1,1)).toBe(q);
  const root=new Group(),view=new FrostEventView(root);
  q.stops.forEach((stop,i)=>{
    view.draw(city,true);
    const size=root.children[0].children.length;
    view.draw(city,false);
    expect(root.children[0].children).toHaveLength(size);
    expect(city.active).toMatchObject({id,phase:i,site:stop.site});
    go(stop);pos.y-=5;
    expect(city.interact(true)).toBeUndefined();
    pos.y=stop.y;
    if(stop.wait){
      expect(city.interact(true)?.prompt).toContain('Stay');
      m.time+=stop.wait+.01;city.tick();
    }
    expect(city.interact(false)?.prompt).toContain(stop.action);
    const result=city.interact(true)!;
    if(i+1<q.stops.length)expect(result.advanced?.id).toBe(id);
    else expect(result.resolved?.id).toBe(id);
  });
  expect(city.active).toBeUndefined();
  expect(city.interact(true)).toBeUndefined();
  expect(city.helped(q.kind)).toBe(true);
  if(q.kind==='clinic')expect(m.player.hp).toBe(68);
  if(q.kind==='salvage')expect(m.resupply).toHaveBeenCalledTimes(1);
  if(q.kind==='vigil')expect(city.hearing).toBeLessThan(1);
  if(q.kind==='pumps'||q.kind==='kitchen'){
    expect(city.warm).toBe(true);
    pos.y-=5;
    expect(city.warm).toBe(q.kind==='kitchen');
  }
  view.draw(city,true);
  const resumed=deploy(q.kind,JSON.parse(JSON.stringify(city.snapshot())));
  expect(resumed.city.helped(q.kind)).toBe(true);
  resumed.m.time=121;resumed.city.tick();
  expect(resumed.city.effects).toHaveLength(0);
  view.dispose();
  expect(root.children).toHaveLength(0);
});

it.each(['dispatch','kitchen'] as const)('restores both %s handoff points and pays only the chosen recipient',kind=>{
  const first=deploy(kind);
  first.go(first.city.active!);
  const next=first.city.interact(true)!.advanced!;
  const {city,go}=deploy(kind,JSON.parse(JSON.stringify(first.city.snapshot())));
  expect(city.active?.alternative?.id).toBe(next.id+'-alt');
  const alt=next.alternative!;
  go(alt);
  expect(city.interact(true)?.resolved).toMatchObject({faction:alt.faction,id:next.id});
  expect(city.politics.standings[alt.faction!]).toBe(6);
  expect(city.effects[0].alternate).toBe(true);
  go(next);
  expect(city.interact(true)).toBeUndefined();
  expect(city.politics.standings[next.faction]).toBe(0);
});

it('preserves a partial charge, resets progress out of range, and expires unfinished work once',()=>{
  const first=deploy('clinic');
  first.go(first.city.active!);
  first.city.interact(true);
  first.m.time=3;
  const {city,m,go,pos}=deploy('clinic',first.city.snapshot());
  const a=city.active!;
  go(a);city.tick();
  expect(a.readyAt).toBe(4);
  pos.x+=5;city.tick();
  expect(city.interact(false)?.prompt).toContain('4s');
  m.time=4;city.tick();
  expect(city.interact(true)?.prompt).toContain('Move closer');
  pos.x+=2;city.tick();
  expect(a.readyAt).toBeUndefined();
  m.time=9;go(a);city.tick();
  expect(a.readyAt).toBe(16);
  m.time=a.until;
  expect(city.interact(true)).toBeUndefined();
  city.tick();city.tick();
  expect(city.politics.standings.white).toBe(-2);
  expect(city.effects).toEqual([{kind:'clinic',lost:true,alternate:false,until:m.time+45}]);
  expect(city.helped('clinic')).toBe(false);
});

it('preserves a legacy rescue as the first call and chooses the next district on arrival',()=>{
  const {city,m,go}=deploy('vigil',{clock:3,serial:0,next:32,politics:frostPolitics()});
  m.time=32;city.tick();
  expect(city.active?.kind).toBe('distress');
  go(city.active!);city.interact(true);
  m.time+=8;city.tick();
  expect(city.active).toBeUndefined();
  go({x:-222,y:8,z:28});
  m.time+=34;city.tick();
  expect(city.active?.district).toBe('Frozen Mile');
});

it('credits one dispatch across a failed checkpoint, a retry and a replayed handoff',()=>{
  const values=new Map([[LOCKER_KEY,JSON.stringify(newProfile('dispatch'))]]);
  const store={
    full:false,
    getItem:(k:string)=>values.get(k)??null,
    setItem(k:string,v:string){
      if(this.full&&k===LOCKER_KEY)throw new DOMException('full','QuotaExceededError');
      values.set(k,v);
    },
  };
  const ledger=new Frostfall(store),{city,go,pos}=deploy('dispatch');
  expect(ledger.start('watch',false,frostHaven.name).ok).toBe(true);
  const credits=ledger.credits;
  go(city.active!);
  go(city.interact(true)!.advanced!.alternative!);
  const event=city.interact(true)!.resolved!;
  const save=()=>ledger.checkpoint(pos,{time:94,distance:85,kills:0},74,0,undefined,undefined,
    {politics:city.politics,events:[event]});
  store.full=true;
  expect(save().ok).toBe(false);
  expect(ledger.credits).toBe(credits);
  store.full=false;
  expect(save().ok).toBe(true);
  expect(save().ok).toBe(true);
  const restored=new Frostfall(store);
  expect(restored.credits).toBe(credits+20);
  expect(restored.state.city?.supplies).toBe(5);
  expect(restored.run!.field?.events).toEqual([event.id]);
});
