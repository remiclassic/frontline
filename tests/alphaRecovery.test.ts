import {expect,test,vi} from 'vitest';
import {RemotePose} from '../src/warcamp/RemotePose';
import {SfuVoice} from '../src/warcamp/SfuVoice';
const body=()=>({pos:{x:0,y:0,z:0},yaw:Math.PI-.08,pitch:0,aimWeight:0});
test('render clock covers the same distance and short turn at all frame rates without overshoot',()=>{
 for(const rate of [30,60,120]){
  const p=new RemotePose(),s=body();
  p.target(0,0,0,s.yaw,0,0,0,true);p.sample(s,0);
  p.target(1,.3,0,-Math.PI+.08,.2,1,.1,false);
  for(let i=1;i<=rate/10;i++){
   p.sample(s,1/rate);expect(s.pos.x).toBeCloseTo(i*10/rate);
   expect(s.aimWeight).toBeCloseTo(s.pos.x);expect(s.yaw).toBeGreaterThan(3);
  }
  p.sample(s,1);expect(s.pos.x).toBe(1);expect(s.pitch).toBeCloseTo(.2);
  p.target(1.5,0,0,0,0,0,.5,false);p.sample(s,0);expect(s.pos.x).toBe(1.5);
  p.target(10,0,0,0,0,0,.08,false);p.sample(s,0);expect(s.pos.x).toBe(10);
 }
});
test('temporary transport loss stops a push and delayed disconnect cannot disable a recovered or closed voice session',()=>{
 vi.useFakeTimers();
 const pc={connectionState:'connected',onconnectionstatechange:()=>{},close:vi.fn()};
 vi.stubGlobal('window',globalThis);
 vi.stubGlobal('RTCPeerConnection',class {constructor(){return pc}});
 try{
   const fail=vi.fn(),stop=vi.fn(),ready=vi.fn();
   const v=new SfuVoice({} as WebSocket,{} as AudioContext,()=>0,()=>{},ready,fail,stop);
   const change=(state:string)=>{pc.connectionState=state;pc.onconnectionstatechange()};
   change('disconnected');change('disconnected');expect(stop).toHaveBeenCalledTimes(1);
   vi.advanceTimersByTime(3000);change('connected');vi.advanceTimersByTime(2000);
   expect(fail).not.toHaveBeenCalled();expect(ready).toHaveBeenCalledTimes(1);
   change('disconnected');vi.advanceTimersByTime(4001);expect(fail).toHaveBeenCalledTimes(1);
   v.close();change('disconnected');vi.advanceTimersByTime(5000);
   expect(fail).toHaveBeenCalledTimes(1);
 }finally{vi.useRealTimers();vi.unstubAllGlobals();}
});
