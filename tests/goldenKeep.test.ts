import {expect,test} from 'vitest';
import {KeepPlan,rooms,location,height} from '../src/warcamp/KeepPlan';
import {buildKeep} from '../src/warcamp/KeepArt';
import {keepReward} from '../src/warcamp/KeepRewards';
import {commit,readProfile} from '../src/loot/Store';

test('crypt armour and repair supplies survive a reload and cannot be farmed',()=>{
  const data=new Map<string,string>();
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
  for(const repair of [true,false]){
    const grant=()=>commit(p=>keepReward(p,repair),undefined,store);
    expect(grant().ok).toBe(true);
    expect(grant().ok).toBe(false);
  }
  const p=readProfile(store);
  expect(p.supplies.repair).toBe(2);
  expect(p.items.filter(i=>i.kind==='armor'&&i.rarity===4)).toHaveLength(1);
});

test('walk from the inner doors to all seven decks, chambers and interaction points',()=>{
  const plan=new KeepPlan();
  buildKeep(plan,()=>{});
  for(const b of plan.blocks.filter(b=>b.lock)){
    expect(plan.blocked(b.x,b.y-2.35,b.z)).toBe(true);
    plan.open.add(b.lock!);
    expect(plan.blocked(b.x,b.y-2.35,b.z)).toBe(false);
  }
  const q=[{x:0,y:height(0),z:-35}],seen=new Set<string>(),visited=new Set(),pending=new Set(plan.uses);
  for(let i=0;i<q.length;i++){
    const p=q[i];
    visited.add(location(p).name);
    for(const u of pending)if(Math.abs(p.y-u.y)<.4&&Math.hypot(p.x-u.x,p.z-u.z)<1.4)pending.delete(u);
    for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
      const v={...p};
      plan.move(v,dx/2,dz/2);plan.move(v,dx/2,dz/2);
      if(v.x!==p.x+dx||v.z!==p.z+dz)continue;
      if(Math.abs(v.x)>21||v.z< -68||v.z> -22)throw Error('Boundary leak '+JSON.stringify(v));
      const key=[v.x,v.y,v.z].join(',');
      if(!seen.has(key)){seen.add(key);q.push(v);}
    }
  }
  expect(rooms.filter(r=>!visited.has(r.name))).toEqual([]);
  expect([...pending]).toEqual([]);
  expect(q.some(p=>p.z===-26&&p.y===height(2))).toBe(true);
},30000);
test('each flight works in both directions without a jump',()=>{
  const plan=new KeepPlan();
  buildKeep(plan,()=>{});
  for(let l=-2;l<4;l++){
    const p={x:0,y:height(l),z:-43};
    for(let i=0;i<100;i++)plan.move(p,0,-.1);
    expect(p.y).toBe(height(l+1));
    for(let i=0;i<100;i++)plan.move(p,0,.1);
    expect(p.y).toBe(height(l));
  }
});
