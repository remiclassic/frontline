import {test,expect} from 'vitest';
import {seed,world,match,cleanup} from './harness';
import {AIState} from '../src/sim/AI';
import {stepExchange} from '../src/world/atlas/Exchange';
import {stepWindlass} from '../src/world/atlas/Windlass';
import {stepUnderstep} from '../src/world/atlas/Understep';

type XYZ=[number,number,number];
function escort(id:string,from:XYZ,to:XYZ,t=0){
  seed(43);
  const w=world(id),m=match(w,{mode:'conquest',teamSize:3});
  const s=m.teams[0].find(v=>v.ai)!,b=s.ai!,p=m.player;
  try{
    p.state=s.state='alive';p.pos.set(...to);s.pos.set(...from);
    b.state=AIState.Follow;
    let waited=false;
    for(let i=0;i<1600;i++){
      m.time=t+i*.05;
      if(id==='exchange')stepExchange(m.col,m.time);
      if(id==='windlass')stepWindlass(w.col,m.time);
      if(id==='understep')stepUnderstep(m.col,m.time);
      m.ai['act'](s,b,.05);
      waited ||= b.riding;
      if(s.pos.distanceTo(p.pos)<2.5&&Math.abs(s.pos.y-p.pos.y)<.6)return waited;
    }
    throw Error(JSON.stringify({id,from,to,stop:s.pos.toArray(),plan:b.transfer,waited}));
  }finally{cleanup(w,m);}
}
test('freight riders wait for the car and meet the leader on the upper level',()=>{
  expect(escort('understep',[-90,4,-8],[-72,16,-22],8)).toBe(true);
},60000);
test('the garden stairs work in both directions',()=>{
  escort('understep',[62,4,-15],[84,10,-32]);
  escort('understep',[84,10,-32],[104,4,-15]);
},60000);
test('an Exchange follower uses a moving deck and leaves at the upper concourse',()=>{
  expect(escort('exchange',[-32,8,7],[-12,24.13,-15],5)).toBe(true);
},60000);
test('the Chainhaven boarding bridge connects back to the plaza',()=>{
  escort('chainhaven',[0,60,24],[0,73,101]);
  escort('chainhaven',[0,73,101],[0,60,24]);
},60000);
test('followers cross the roof transfers on both Ebbgate banks',()=>{
  for(const side of [-1,1])escort('ebbgate',[-17,4.65,11*side],[-28,11,29*side]);
},60000);

test('all nine cars can carry a late follower through a full transfer',()=>{
  for(const x of [-32,0,32])for(const z of [-30,0,30]){
    const side=z<0?-1:1;
    expect(escort('exchange',[x,8,z+(z?7:-7)*side],[x,24.13,15*side],12)).toBe(true);
  }
},60000);
test('followers take the gallery stairs aboard the fleet and at the loft',()=>{
  for(const s of [-1,1]){
    escort('lanternfleet',[s*6.42,2.04,85],[0,13.16,58.4]);
    escort('loft',[s*25,34,5],[0,39.3,-10]);
    escort('loft',[s*41,34,-29],[0,42.1,-29]);
  }
},60000);

test('railway lifts carry followers to both Lower City landings',()=>{
  for(const x of [-90,90])expect(escort('understep',[x,4,-103],[x,27,-89],9)).toBe(true);
},60000);
test('Vermilion followers can reach the middle of the viaduct from either bank',()=>{
  for(const z of [-10,-49])escort('vermilion',[76,world('vermilion').terrain.heightAt(76,z),z],[105,41.6,-30]);
},60000);
test('a capture squad posts a guard above the central exchange',()=>{
  const w=world('exchange'),m=match(w,{mode:'conquest',teamSize:6});
  try{
    const s=m.teams[0].find(v=>v.ai&&v.id%3===1)!,b=s.ai!;
    s.state='alive';s.pos.set(0,8,-9);
    b.goal=2;b.state=AIState.Capture;
    for(let i=0;i<1200;i++){
      m.time=i*.05;stepExchange(w.col,m.time);
      m.ai['act'](s,b,.05);
      if(s.pos.y>24&&s.pos.z< -12&&s.pos.x< -6)return;
    }
    throw Error(JSON.stringify({pos:s.pos,plan:b.transfer}));
  }finally{cleanup(w,m);}
},60000);

test('Windlass followers transfer from the lower walkway to both upper bridges',()=>{
  for(const side of [-1,1]){
    expect(escort('windlass',[0,40.17,39*side],[0,50.17,18*side],8)).toBe(true);
    expect(escort('windlass',[0,50.17,18*side],[0,40.17,39*side],8)).toBe(true);
  }
},60000);
test('the Exchange stairs and the Understep freight lift support downward journeys',()=>{
  escort('exchange',[29,24.13,15],[80,8,15]);
  expect(escort('understep',[-78,16,-22],[-90,4,-8],4)).toBe(true);
},60000);

test('a follow order survives repeated AI decisions while boarding a freight lift',()=>{
  seed(42);
  const w=world('understep'),m=match(w,{mode:'conquest',teamSize:3,vehicles:false});
  try{
    const s=m.teams[0].find(v=>v.ai)!,b=s.ai!;
    m.spawn(m.player,'hq');m.spawn(s,'hq');
    m.player.pos.set(-72,16,-22);s.pos.set(-90,4,-8);
    b.setOrder({type:'follow',x:0,z:0,obj:-1});
    let waiting=false;
    for(let j=0;j<1000;j++){
      m.update(.05);
      waiting ||= b.riding;
      if(s.pos.distanceTo(m.player.pos)<3&&s.pos.y>15){
        expect(waiting).toBe(true);
        return;
      }
    }
    throw Error(JSON.stringify({pos:s.pos,lead:m.player.pos,order:b.order,state:b.state,plan:b.transfer}));
  }finally{cleanup(w,m);}
},60000);

test('followers can change banks while remaining on the suspended concourse',()=>{
  escort('exchange',[-19,24.13,-15],[23,24.13,15]);
},60000);

test('an ordered group boards the same cage and disembarks on the gallery',()=>{
  seed(90);
  const w=world('understep'),m=match(w,{mode:'conquest',teamSize:5,vehicles:false});
  try{
    const mates=m.teams[0].filter(v=>v.ai).slice(0,3);
    expect(mates).toHaveLength(3);
    m.spawn(m.player,'hq');
    m.player.pos.set(-75,16,-22);
    for(const [j,s] of mates.entries()){
      m.spawn(s,'hq');
      s.pos.set(-91+j,4,-8);
      s.ai!.setOrder({type:'follow',x:0,z:0,obj:-1});
    }
    for(let i=0;i<520;i++){
      m.update(.05);
      if(mates.every(s=>s.pos.y>15&&s.pos.distanceTo(m.player.pos)<4))return;
    }
    throw Error(JSON.stringify(mates.map(s=>[s.pos,s.ai!.transfer?.index,s.ai!.state])));
  }finally{cleanup(w,m);}
},60000);

test('followers descend one Ebbgate gallery, cross the avenue and ascend the other',()=>{
  for(const side of [-1,1])escort('ebbgate',[-28,11,29*side],[-28,11,-29*side]);
},60000);

test('Cinder followers use both level access bridges and stay on the narrow railway apron',()=>{
  for(const side of [-1,1]){
    escort('cinder',[side*54,34,9],[0,34.15,30.85]);
    escort('cinder',[0,34.15,30.85],[side*54,34,9]);
  }
},60000);
