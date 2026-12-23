import {expect,test,vi} from 'vitest';
import {Scene} from 'three/webgpu';
import type {Game} from '../src/Game';
import type {Walker} from '../src/warcamp/Walker';
import {GateWatch} from '../src/living/GateWatch';

const actors=vi.hoisted(()=>[] as {dispose:ReturnType<typeof vi.fn>,root:{visible:boolean}}[]);
vi.mock('../src/warcamp/CampActor',()=>({
 CampActor:class {
   root={visible:true};
   dispose=vi.fn();
   constructor(){actors.push(this);}
 }
}));

test('only the same seat reuses a hidden rig, with bounded retention and teardown',()=>{
 let receive!:(m:{data:string})=>void;
 vi.stubGlobal('location',{origin:'http://localhost'});
 vi.stubGlobal('WebSocket',class {
   set onmessage(fn:typeof receive){receive=fn;}
   close(){}
 });
 const time=vi.spyOn(performance,'now').mockReturnValue(0);
 const game={gr:{scene:new Scene()},settings:{data:{}}} as unknown as Game;
 const gate=new GateWatch(game,{x:0,z:27} as Walker);
 const rows=(...ids:string[])=>receive({data:JSON.stringify({rows:ids.map(id=>[id,0,27])})});
 try{
   rows('a');rows();
   expect(actors[0].root.visible).toBe(false);
   rows('a');expect(actors).toHaveLength(1);
   rows('b','c','d');rows();
   expect(actors).toHaveLength(4);
   expect(actors.filter(q=>q.dispose.mock.calls.length)).toHaveLength(1);
   time.mockReturnValue(3600);gate.tick(.1,false);
   for(const actor of actors)expect(actor.dispose).toHaveBeenCalledOnce();
   rows('a');expect(actors).toHaveLength(5);
   rows();
 }finally{
   gate.dispose();time.mockRestore();vi.unstubAllGlobals();
 }
 for(const actor of actors)expect(actor.dispose).toHaveBeenCalledOnce();
 expect(game.gr.scene.children).toHaveLength(0);
});

