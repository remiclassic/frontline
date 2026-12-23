import {test,expect,vi} from 'vitest';
import {PeerWake} from '../src/warcamp/PeerWake';
import type {PeerRoster} from '../src/warcamp/PeerPanel';
import {practiceChoices} from '../src/warcamp/PeerChoices';
import {writeFileSync} from 'node:fs';

test('two Blackwake seats, checkpoint, replay and promotion retain a shared expedition',()=>{
  const choices=practiceChoices().filter(q=>!['story','blackwake'].includes(q.key)&&!q.key.startsWith('campaign:'));
  expect(choices.length).toBeGreaterThan(100);
  if(process.env.PEER_MATRIX==='1')writeFileSync('tmp/matrix-count.txt',String(choices.length));
  const callbacks:Function[]=[];
  vi.stubGlobal('window',{setInterval:(fn:Function)=>callbacks.push(fn)});
  try{
    const host=new PeerWake(),guest=new PeerWake();
    const players=['a','b'].map(id=>({id,connected:true})) as PeerRoster['players'];
    const room={players,host:'a',me:'a',activity:'blackwake'} as PeerRoster;
    const attack=[0,0,0,0,7,0,0,0];
    host.postMessage({room,roster:players,host:true});
    guest.postMessage({room:{...room,me:'b'},roster:players});
    host.postMessage({id:'a',controls:attack});
    host.postMessage({id:'b',controls:attack});
    const rooms=new Set<number>();
    host.onmessage=({data})=>guest.postMessage({replay:structuredClone(data.packet)});
    for(let i=0;i<14400&&!host.run.finished;i++){
      const {hero,ally}=host.run;
      host.postMessage({id:'b',controls:[hero.x-ally.x,hero.z-ally.z,0,0,7,0,0,0]});
      callbacks[0]();
      rooms.add(host.run.room);
    }
    if(host.tick!==guest.tick||host.run.finished&&!guest.run.finished)callbacks[0]();
    expect(guest.run.snapshot()).toEqual(host.run.snapshot());
    expect(host.run.finished,host.run.zone+' / '+host.run.objective).toBe(true);
    expect(rooms.size).toBe(5);
    const session=new PeerWake();
    session.postMessage({room:{...room,me:'b'},roster:players});
    const first=new PeerWake();
    first.postMessage({room,roster:players,host:true});
    first.onmessage=({data})=>session.postMessage({replay:data.packet});
    for(let i=0;i<60;i++)callbacks[1]();
    const tick=session.tick;
    players[0].connected=false;session.postMessage({roster:players,host:true});
    session.postMessage({id:'b',controls:[0,1,0,0,0,0,0,0]});
    const start=session.run.hero.z;
    callbacks[2]();callbacks[2]();
    expect(session.tick).toBe(tick+2);
    expect(session.run.hero.z).not.toBe(start);
  }finally{vi.unstubAllGlobals();}
});
