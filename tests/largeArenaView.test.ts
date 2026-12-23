import {expect,test} from 'vitest';
import {Scene,PerspectiveCamera,Vector3} from 'three/webgpu';
import {defaults} from '../src/core/Captain';
import {EntityViews} from '../src/render/Views';
import {infantryBattle} from '../src/sim/LiveInfantry';
import {largeArena,replicaPosition,type InfantryPose} from '../src/warcamp/FirstBattle';
import {world,match,cleanup} from './harness';

test('large arena optimization excludes operations and eight-human legacy rosters',()=>{
  const roster=(humans:number,total:number)=>Array.from({length:total},(_,i)=>[i<humans?'player'+i:'bot'+i] as const);
  expect(largeArena(roster(8,8),false)).toBe(false);
  expect(largeArena(roster(8,16),false)).toBe(false);
  expect(largeArena(roster(9,10),false)).toBe(true);
  expect(largeArena(roster(100,100),false)).toBe(true);
  expect(largeArena(roster(100,100),true)).toBe(false);
});

test.each(['valley','dust'])('100 %s arena replica spawns snap to server height even at close range',map=>{
  const w=world(map);
  for(let i=0;i<100;i++){
    const x=i%10*2-10,z=Math.floor(i/10)*2-10,y=Math.round(w.terrain.heightAt(x,z)*100)/100;
    const q=['seat'+i,x,z,0,0,0,0,0,y,'','alive'] as InfantryPose;
    const pos=new Vector3(x+.4,y-.4,z+.2);
    replicaPosition(pos,q,true,i===99);
    expect(pos.toArray()).toEqual([x,y,z]);
    q[8]=y+1;
    replicaPosition(pos,q,false,i===99);
    expect(pos.y).toBeCloseTo(y+(i===99?.23:.8));
  }
});

test('distant Captains retain visible models without allocating 100 close rigs',()=>{
  const w=world('valley'),m=match(w,infantryBattle(50));
  const camera=new PerspectiveCamera(70,1,.05,270);
  m.soldiers.forEach((s,i)=>{
    s.captain={...defaults,name:'Captain '+i};
    s.state='alive';s.spawnCount=1;
    s.pos.set(i%10,0,i===1?-4:-60-Math.floor(i/10));
  });
  const views=new EntityViews(new Scene(),m,[]);
  try{
    expect(views.captainDistanceLod).toBe(false);
    views.captainDistanceLod=true;
    views.update(1/60,camera);
    expect(m.soldiers).toHaveLength(100);
    expect(m.soldiers.filter(s=>views.actor(s)?.rig)).toHaveLength(1);
    const distant=views.actor(m.soldiers[99])!;
    expect(distant.root.visible&&distant.body.visible).toBe(true);
    m.soldiers[99].pos.set(0,0,-5);
    views.update(1/60,camera);
    expect(distant.rig?.root.visible).toBe(true);
    m.soldiers[99].pos.z=-60;
    views.update(1/60,camera);
    expect(distant.body.visible).toBe(true);
    expect(distant.rig?.root.visible).toBe(false);
  }finally{views.dispose();cleanup(w,m);}
});

test('field kits stay on the right soldier through a late roster refresh and bot substitution',()=>{
  const w=world('valley'),m=match(w,infantryBattle(2));
  const camera=new PerspectiveCamera(70,1,.05,270);
  m.soldiers.forEach((s,i)=>{
    s.state='alive';s.spawnCount=1;s.pos.set(i,0,-5);
  });
  const remote=m.soldiers.find(s=>s!==m.player)!;
  m.player.showBody=true;
  const views=new EntityViews(new Scene(),m,[],null,null,['moth']);
  const raven='Black Arsenal · Recon raven',moth='The Fortieth Moon';
  try{
    views.update(1/60,camera);
    expect(views.actor(m.player)?.root.getObjectByName(moth)).toBeDefined();
    expect(views.actor(remote)?.root.getObjectByName(moth)).toBeUndefined();
    remote.captain={...defaults,name:'Scout',finds:['raven']};
    views.update(1/60,camera);
    expect(views.actor(remote)?.root.getObjectByName(raven)).toBeDefined();
    expect(views.actor(m.player)?.root.getObjectByName(raven)).toBeUndefined();
    remote.captain=undefined;
    views.update(1/60,camera);
    expect(views.actor(remote)?.root.getObjectByName(raven)).toBeUndefined();
  }finally{views.dispose();cleanup(w,m);}
});
