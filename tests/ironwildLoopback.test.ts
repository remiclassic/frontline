import {createServer,createConnection,type Socket} from 'node:net';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {expect,it} from 'vitest';
import {Duel} from '../src/dev/IronwildDuel';
import {yawTo} from '../src/core/math';

// Test-only loopback harness. The server owns both fighter slots, the
// clock and damage. Clients send buttons, then replay accepted ticks.
it('replays one authoritative exchange on two loopback clients',async()=>{
 const server=createServer();
 const listeners:Socket[]=[],clients:Socket[]=[];
 const games=[0,1,2].map(()=>new Duel('kite','trainer',135));
 const count=600;
 const input=(slot:number,t:number)=>({
  forward:t<115?1:0,
  attack:(t-(slot?147:112))%99===0&&t>100,
  guard:slot===1&&t>104&&t<146,
  side:t%2?1:-1
 });
 const accepted=[[],[]] as ReturnType<typeof input>[][];
 const run=(d:Duel,t:number,a:ReturnType<typeof input>,b:ReturnType<typeof input>)=>{
  let consumed=false;
  d.match.trainer={plan:(me:any,foe:any)=>{
   const attack=consumed?undefined:b.attack?'slash':undefined;
   consumed=true;
   return {...b,attack,yaw:yawTo(foe.x-me.x,foe.z-me.z)};
  }};
  const events=d.step(1/60,a);
  return JSON.stringify([t,...[d.player,d.enemy].map(f=>[f.x,f.z,f.hp,f.stamina,f.phase,f.progress,f.strike,f.side]),events]);
 };
 let hits=0,rejected=0;
 const highest=[-1,-1],confirmed=[-1,-1];
 let cursor=0;
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const result=new Promise<void>((resolve,reject)=>{
  server.on('connection',socket=>{
   const slot=listeners.push(socket)-1;
   socket.on('error',reject);
   createInterface({input:socket}).on('line',line=>{
    try{
     const press=JSON.parse(line);
     if(press.t!==highest[slot]+1||press.t>=count||!press.buttons||
        Object.keys(press.buttons).length!==4||![0,1].includes(press.buttons.forward)||
        ![-1,1].includes(press.buttons.side)||typeof press.buttons.attack!=='boolean'||
        typeof press.buttons.guard!=='boolean' ){
      rejected++;return;
     }
     accepted[slot].push(press.buttons);highest[slot]++;
     while(cursor<=Math.min(...highest)){
      const a=accepted[0][cursor],b=accepted[1][cursor];
      const snapshot=run(games[0],cursor++,a,b);
      hits+=JSON.parse(snapshot)[3].filter((e:any)=>e.kind==='hit').length;
      for(const peer of listeners)peer.write(JSON.stringify([a,b,snapshot])+'\n');
     }
    }catch(error){reject(error)}
   });
  });
  for(let j=0;j<2;j++){
   const socket=createConnection({host:'127.0.0.1',port:(server.address() as any).port});
   clients.push(socket);socket.on('error',reject);
   createInterface({input:socket}).on('line',line=>{
    try{
     const t=++confirmed[j];
     const [a,b,snapshot]=JSON.parse(line);
     if(run(games[j+1],t,a,b)!==snapshot)throw Error('Diverged at tick '+t);
     if(Math.min(...confirmed)===count-1)resolve();
    }catch(error){reject(error)}
   });
   socket.on('connect',()=>{
    for(let t=0;t<count;t++){
     const send=(n:number)=>socket.write(JSON.stringify({t:n,buttons:input(j,n)})+'\n');
     if(t===202)send(t+1);
     if(t===203)socket.write(JSON.stringify({t,buttons:{...input(j,t),damage:500}})+'\n');
     send(t);
     if(t===250){send(t);send(t-10)}
    }
   });
  }
 });
 try{
  await result;
  expect(rejected).toBe(8);
  expect(hits).toBeGreaterThan(0);
  expect(confirmed).toEqual([599,599]);
 }finally{
  for(const s of [...clients,...listeners])s.destroy();
  server.close();
  for(const d of games)d.dispose();
 }
},20000);
