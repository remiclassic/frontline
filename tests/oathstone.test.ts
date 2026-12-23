import { expect, test, vi } from 'vitest';
import { world, match, cleanup } from './harness';
import { hearPlace } from '../src/world/atlas/Memory';

test('Oathstone has a continuous pass up the bridge, arch and three stairs',()=>{
  const w=world('oathstone');
  for(const side of [-1,1]){
    const ridge=Array.from({length:60},(_,i)=>w.terrain.heightAt(145,side*(78+i)));
    expect(Math.max(...ridge)).toBeGreaterThan(45);
  }
  let last=w.terrain.heightAt(82,0);
  for(let x=82;x<=182;x+=.5){
    const ground=w.terrain.heightAt(x,0);
    expect(Math.abs(ground-last), 'height at '+x).toBeLessThan(.32);
    expect(w.col.ceiling(x,0,.42,ground+.5,ground+3), 'head clearance at '+x).toBe(ground+3);
    last=ground;
  }
  expect(last-w.terrain.heightAt(82,0)).toBeGreaterThan(20);
  expect(w.nav.findPath(82,0,177,0).length).toBeGreaterThan(0);
  for(const z of [-12,12]){
    let feet=8;
    for(let x=82;x<=160;x+=.25){
      const y=Math.max(w.terrain.heightAt(x,z),w.col.groundTop(x,z,feet));
      expect(Math.abs(y-feet),'step '+x).toBeLessThan(.44);
      expect(w.col.resolveCircle({x,z},.42,y,1.8),'blocked '+x+','+z).toBe(false);
      feet=y;
    }
  }
},60000);

test('the Captain hears both accounts before answering in the hall',()=>{
  const w=world('oathstone'),m=match(w,{mode:'siege',teamSize:1});
  try{
    const notice=vi.spyOn(m,'notice').mockImplementation(()=>{});
    m.player.state='alive';
    for(const i of [4,1,1,4,2,4,4]){
      const {x,z}=w.def.objectives[i];
      m.player.pos.set(x,w.terrain.heightAt(x,z),z);
      hearPlace(m);
    }
    expect(notice.mock.calls.map(([line])=>line.split(' · ')[0])).toEqual(['Village elder','Clan keeper','Captain']);
  }finally{cleanup(w,m);}
},60000);
