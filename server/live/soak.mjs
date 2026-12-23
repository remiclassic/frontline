// Local worker and replication soak, with eight independently scheduled input streams.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {Room,squadFrame,HZ} from './rules.mjs';
const seconds=Number(process.argv[2]??120);
assert.ok(Number.isFinite(seconds)&&seconds>=15);
const room=new Room();
const seats=['leader','rifleman','medic','support','scout','engineer','marksman','crewman'].map((cls,i)=>{
  const p={id:'seat'+i,ws:true,setup:{cls,squad:i%2,abilities:['bramble','veil']}};
  room.add(p);return p;
});
room.queue('front',{map:process.argv[3]??'valley',mode:process.argv[4]??'conquest',seed:73});
for(let i=0;i<room.queueTicks;i++)room.step();
const start=performance.now();
let previous=0,begin=0,last=0,peak=0,largest=0,bytes=0,rejoins=0;
const gaps=[];
try{
  while(true){
    room.step();
    const now=performance.now();
    if(now-start>(seconds+45)*1000)throw Error('Simulation stalled at '+room.phase+' tick '+room.tick);
    if(room.phase==='end')throw Error('Unexpected early end');
    if(room.phase==='play'&&room.tick!==previous){
      const state=room.state();
      assert.equal(state.world.size,8);
      if(!begin)begin=now;
      if(last)gaps.push(now-last);
      last=now;
      for(const side of [0,1]){
        const packet=squadFrame(state,side);
        const size=Buffer.byteLength(JSON.stringify(packet));
        bytes+=size/2;largest=Math.max(largest,size);
      }
      for(const [i,p] of seats.entries()){
        const row=state.players[i];assert.equal(row[0],p.id);
        assert.ok([row[1],row[2],row[8],row[11]].every(Number.isFinite));
        const away=i>0&&room.tick%360>=80+i*12&&room.tick%360<130+i*12;
        if(away){p.ws=null;p.expires=Date.now()+60000;continue;}
        if(!p.ws)rejoins++;
        p.ws=true;
        room.input(p,{controls:[1,0,(room.tick+i)%10===0?1:0,Math.sin((room.tick+i)/180),0,0,0,0]});
      }
      peak=Math.max(peak,process.memoryUsage().rss);
      previous=room.tick;
      if(previous>=seconds*HZ)break;
    }
    await sleep(1000/HZ);
  }
  gaps.sort((a,b)=>a-b);
  const elapsed=(last-begin)/1000;
  const report={ticks:previous,elapsed,rate:previous/elapsed,frames:gaps.length+1,rejoins,
    p95gapMs:gaps[Math.floor(gaps.length*.95)],maxGapMs:gaps.at(-1),peakMiB:Math.round(peak/1048576),
    kBPerSecondPerClient:Math.round(bytes/elapsed/1000),largest};
  console.log(report);
  assert.ok(rejoins>=7);
  assert.ok(report.rate>=25&&report.p95gapMs<200);
}finally{room.field?.end();}

