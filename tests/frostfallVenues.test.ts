import { expect,it,vi } from 'vitest';
import { Group,Mesh,Vector3 } from 'three/webgpu';
import type { Match } from '../src/sim/Match';
import type { WorldBuilder } from '../src/world/WorldBuilder';
import { frostBuildings } from '../src/world/Frostfall';
import { frostFixtures,frostVenues,FrostfallVenueSession } from '../src/world/FrostfallVenues';
import { GeoAcc } from '../src/world/Geo';
import { displaySettlement } from '../src/world/FrostfallSettlement';
import { venueDetails } from '../src/world/FrostfallInteriors';

function harness(){
  const scenery=new Group(),pos=new Vector3(),notice=vi.fn();
  let occupied=false;
  const m={player:{pos,state:'alive',clearLean:vi.fn()},squad:[],soldiers:[],notice,frostfall:{},
    reachableSupply:(_:unknown,x:number,y:number,z:number)=>Math.hypot(pos.x-x,pos.y-y,pos.z-z),
    col:{resolveCircle:()=>occupied},groundAt:(_x:number,_z:number,y:number)=>y} as unknown as Match;
  const session=new FrostfallVenueSession(m,{scenery} as WorldBuilder);
  const goto=(lot:string,kind:string,floor=0)=>{
    const q=frostFixtures.find(t=>t.kind===kind&&t.lot===lot&&t.floor===floor)!;
    pos.set(q.x,q.y,q.z);
  };
  return {session,goto,pos,scenery,notice,block:()=>occupied=true};
}

it('provides a ground-floor search, a light switch and an address for every active lot',()=>{
  expect(new Set(frostFixtures.map(q=>q.id)).size).toBe(frostFixtures.length);
  for(const b of frostBuildings){
    const at=frostFixtures.filter(q=>q.lot===b.id);
    expect(at.filter(q=>q.kind==='drawer'&&q.y===8)).toHaveLength(1);
    expect(at.filter(q=>q.kind==='switch')).toHaveLength(1);
    expect(frostVenues[b.id].name).toBe(b.name);
    expect(frostVenues[b.id].story.length).toBeGreaterThan(20);
    for(const q of at){
      expect(Math.abs(q.x-b.x)).toBeLessThan(b.w/2);
      expect(Math.abs(q.z-b.z)).toBeLessThan(b.d/2);
      expect(q.floor).toBeLessThan(b.levels);
    }
    const a=new GeoAcc();
    venueDetails(a,b);
    expect(a.pos.every(Number.isFinite),b.name).toBe(true);
  }
});

it('checks lift power, occupied landings and the current floor in both directions',()=>{
  const {session,goto,pos,block,notice}=harness();
  goto('hs-hotel','lift');
  session.upgrade([],undefined,()=>false);
  expect(session.use(true)).toContain('Restore power');
  expect(pos.y).toBe(8);
  session.upgrade([],undefined,()=>true);
  expect(session.use(true)).toContain('Floor 2');
  expect(pos.y).toBe(12);
  session.update(.5);
  pos.x-=.2;
  expect(session.use(true)).toContain('Ground');
  expect(pos.y).toBe(8);
  session.update(.5);
  block();
  session.use(true);
  expect(pos.y).toBe(8);
  expect(notice.mock.lastCall?.[0]).toMatch(/occupied/);
  session.dispose();
});

it('stops the cinema reel at a blackout and releases its display on exit',()=>{
  const {session,goto,scenery}=harness();
  session.onProjector=vi.fn();
  session.upgrade([],undefined,()=>true);
  goto('cinema','switch');
  session.use(true);
  session.update(.5);
  goto('cinema','projector');
  expect(session.use(true)).toMatch(/house lights/);
  goto('cinema','switch');
  session.use(true);
  session.update(.5);
  goto('cinema','projector');
  session.use(true);
  expect(session.onProjector).toHaveBeenCalledOnce();
  expect(session.use(false)).toContain('Stop');
  session.upgrade([],undefined,()=>false);
  expect(session.use(true)).toMatch(/Restore power/);
  session.upgrade([],undefined,()=>true);
  expect(session.use(false)).toContain('Play');
  const mesh=scenery.children[0].children[0] as Mesh;
  const dispose=vi.spyOn(mesh.geometry,'dispose');
  session.dispose();
  expect(dispose).toHaveBeenCalledOnce();
  expect(scenery.children).toHaveLength(0);
});

it('renders each apartment purchase only at the owner’s selected address and floor',()=>{
  const b=frostBuildings.find(q=>q.id==='hs-hotel')!;
  for(const item of ['rug','lamp','stove','gallery','bed','cat','guest']){
    const a=new GeoAcc();
    displaySettlement(a,[],{id:b.id,floor:5,decor:[item]});
    expect(a.vertexCount,item).toBeGreaterThan(0);
    for(let i=0;i<a.pos.length;i+=3){
      const [x,y,z]=a.pos.slice(i,i+3);
      if(Math.abs(x-b.x)>b.w/2||Math.abs(z-b.z)>b.d/2||y<27.99||y>31.8)
        throw Error(item+' out of bounds '+[x,y,z].join(','));
    }
  }
  for(const project of ['power','heat','market','hall']){
    const a=new GeoAcc();
    displaySettlement(a,[project]);
    expect(a.vertexCount,project).toBeGreaterThan(0);
  }
  const cabinet=(found:string[])=>{
    const a=new GeoAcc();
    displaySettlement(a,[],{id:b.id,floor:2,decor:['gallery']},found);
    expect(a.pos.every(Number.isFinite)).toBe(true);
    return a.vertexCount;
  };
  const lots=frostBuildings.map(q=>q.id);
  expect(cabinet(lots)).toBeGreaterThan(cabinet([]));
  expect(cabinet(lots)).toBe(cabinet(lots.slice(0,12)));
});
