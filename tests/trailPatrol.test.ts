import {expect,test,vi} from 'vitest';
import * as T from 'three/webgpu';
import type {Game} from '../src/Game';
import type {Walker} from '../src/warcamp/Walker';
import type {CampActor} from '../src/warcamp/CampActor';
import {suspicion,TrailPatrol,guardWindow} from '../src/living/TrailPatrol';

test('a lookout respects field of view, solid scenery, terrain and the training boundary',()=>{
 const raycast=vi.fn(()=>false),terrain=vi.fn(()=>10);
 const g={col:{raycast},terrain:{heightAt:()=>4,raycast:terrain}} as unknown as Game;
 const w={x:-38,z:-54,y:4} as Walker;
 const patrol=new TrailPatrol();
 const sees=(yaw=Math.PI)=>patrol.sees(g,w,-38,-59,yaw);
 expect(sees()).toBe(true);
 expect(sees(0)).toBe(false);
 raycast.mockReturnValueOnce(true);expect(sees()).toBe(false);
 terrain.mockReturnValueOnce(2);expect(sees()).toBe(false);
 w.z=-41;expect(patrol.sees(g,w,-38,-44,Math.PI)).toBe(false);
});
test('cover and stillness slow detection, lost sight clears suspicion',()=>{
 const still=suspicion(0,.5,true,true,false);
 expect(still).toBeLessThan(suspicion(0,.5,true,false,false));
 expect(suspicion(0,.5,true,true,true)).toBeLessThan(still);
 expect(suspicion(1,2,false,false,false)).toBe(0);
 expect(suspicion(.99,1,true,false,false)).toBe(1);
});
test('the Academy sabre follows the timed guard, counter and restore cycle',()=>{
 const scene=new T.Scene(),hit=vi.fn();
 const g={gr:{scene,camera:new T.PerspectiveCamera()},terrain:{heightAt:()=>4},
   settings:{data:{reducedMotion:false}},audio:{play:vi.fn(),hit}} as unknown as Game;
 const w={x:-37.25,z:-58,y:4,yaw:0,item:'',first:false,poseFirst(first:boolean){w.first=first;}} as Walker;
 const p=new TrailPatrol(),q={x:-36,z:-57,actor:{root:new T.Group(),tick:vi.fn(),atHome:vi.fn(),emote:vi.fn()} as unknown as CampActor};
 const use=()=>p.use(g,w,q,vi.fn());
 expect(p.fighting).toBe(false);use();expect(w.item).toBe('sabre');
 for(let i=0;i<180&&!p.prompt().includes('Parry now');i++)p.advance(g,w,q,1/30);
 expect(p.prompt()).toBe('Parry now');use();
 for(let i=0;i<15;i++)p.advance(g,w,q,1/30);
 expect(p.prompt()).toBe('Counter now');use();expect(hit).toHaveBeenCalledOnce();
 for(let i=0;i<30&&p.fighting;i++)p.advance(g,w,q,1/30);
 expect([p.fighting,w.item,w.first,scene.children.length]).toEqual([false,'',false,0]);
 use();w.z=-40;p.advance(g,w,q,1/30);expect(p.fighting).toBe(false);
 expect(guardWindow(2.4,0)).toBe('Watch the sabre');
});
