// Forked by bellJourney.test.mjs only. Real local service, simulation workers and
// WebSocket protocol. Synthetic identities, temporary disk persistence. The optional
// combat replay runs the actual simulation to completion with seat controls.
import {Worker} from 'node:worker_threads';
import {Room} from './rules.mjs';
import {randomUUID} from 'node:crypto';
import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
Object.assign(process.env,{BIND_HOST:'127.0.0.1',PORT:'0',TEST_ORIGINS:'http://127.0.0.1:44701',COOP_WRITER:''});
const file=process.env.BELL_TEST_DB;
assert.ok(file&&process.send,'Launch with the local Bell journey runner');
const initial=process.env.BELL_PARTY==='matched'?undefined:
  {id:'05',stage:'battle',field:0,solved:false,book:{'01':'','02':'','03':'','04':'span'}};
const accounts=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):
  ['Fir','Lark'].map((name,i)=>({name,owner:randomUUID(),captain:String(i+1).repeat(32),wins:[],saved:i?initial:undefined}));
function persist(){
  // Acknowledged writes must survive an immediate process kill. Keep a list of
  // victories, not a Set, so an accidental duplicate settlement fails the test.
  writeFileSync(file+'.tmp',JSON.stringify(accounts),{flag:'w',flush:true});
  renameSync(file+'.tmp',file);
}
persist();
const combat=process.argv.includes('--combat');
const outcomes=[];
globalThis.fetch=async(url,options)=>{
  const path=new URL(url).pathname;
  if(path.endsWith('/store_bell')||path.endsWith('/finish_coop')){
    const body=JSON.parse(options.body);
    for(const {owner,captain} of body.party){
      const p=accounts.find(q=>q.owner===owner&&q.captain===captain);
      assert.ok(p);
      if(body.progress)p.saved=body.progress;
      if(body.victory)p.wins.push(body.step??body.battle);
    }
    persist();
    return Response.json(null);
  }
  const a=accounts.find((_,i)=>options.headers.Authorization==='Bearer local'+i);
  if(!a)return Response.json({}, {status:403});
  if(path==='/auth/v1/user')return Response.json({id:a.owner});
  if(path.endsWith('/captain_saves')){
    const identity=JSON.stringify({captainId:a.captain,captain:{name:a.name,species:'fox'}});
    return Response.json([{snapshot:JSON.stringify({id:a.captain,data:{'frontline.captain.v1':identity}})}]);
  }
  if(path.endsWith('/bell_runs'))return Response.json(a.saved?[{checkpoint:a.saved}]:[]);
  if(path.endsWith('/coop_journal'))return Response.json(a.wins.map(chapter=>({route:'ninth-bell',chapter,won:true,checkpoint:null})));
  if(path.endsWith('/camp_badge'))return Response.json('plain');
  return Response.json([]);
};
// Compress the pre-battle countdown, leave actual worker startup and client
// delivery intact. Fix the procedural seed before launching each field.
Object.defineProperty(Room.prototype,'queueTicks',{get(){return 2;}});
const queue=Room.prototype.queue;
Room.prototype.queue=function(mode,op){
  if(combat&&op?.chapter?.story)op.seed=['04','06','09','D01'].includes(op.chapter.story)?42:543;
  return queue.call(this,mode,op);
};
const emit=Worker.prototype.emit;
Worker.prototype.emit=function(event,frame,...args){
  if(event==='message'&&frame?.world?.op?.chapter?.story){
    if(combat){
      if(frame.over){
        const {chapter,side}=frame.world.op;
        const win=frame.storyWin??frame.winner===side;
        outcomes.push({index:chapter.index,tick:frame.tick,win,reason:frame.reason});
        assert.ok(frame.deployed&&win,JSON.stringify(outcomes.at(-1)));
      }
    }else if(frame.tick>=12&&frame.deployed)Object.assign(frame,{over:true,winner:frame.world.op.side,storyWin:true});
  }
  return emit.call(this,event,frame,...args);
};
process.on('message',m=>{
  if(m==='report')process.send({wins:accounts.map(a=>[...a.wins]),book:accounts[0].saved.book,
    initial,host:accounts[0].saved,guest:accounts[1].saved,outcomes});
});
await import('./index.mjs');
