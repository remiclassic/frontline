import {test,expect,vi} from 'vitest';
import {world,match,cleanup} from './harness';
import {hearPlace} from '../src/world/atlas/Memory';

test('the archive bells respond to visits, reset on a wrong note and remember Linn once',()=>{
  const w=world('hollow'),m=match(w,{mode:'survival',teamSize:1});
  try{
    const notice=vi.spyOn(m,'notice').mockImplementation(()=>{});
    const bells:number[]=[];
    const bell=w.builder['group'].getObjectByName('Linn’s answering bell')!;
    w.builder.atlasMotion!(0,m);
    m.ev.on('archiveBell',i=>bells.push(i));
    m.player.state='alive';
    for(const x of [0,-12,-12,0,12,0]){
      const z=-11;
      m.player.pos.set(x,w.terrain.heightAt(x,z),z);
      hearPlace(m);
      w.builder.atlasMotion!(bells.length*.35,m);
      const halos=[0,1,2].filter(i=>w.builder['group'].getObjectByName('Archive halo '+i)?.visible);
      expect(halos).toHaveLength(Math.max(0,bells.length-1));
      if(bells.length<4)expect(Math.abs(bell.rotation.x)).toBeLessThan(.001);
    }
    expect(bells).toEqual([1,0,1,2]);
    expect(Math.abs(bell.rotation.x)).toBeGreaterThan(.2);
    w.builder.atlasMotion!(2,null);
    expect(Math.abs(bell.rotation.x)).toBeLessThan(.001);
    expect(notice.mock.calls[0][0]).toContain('echo fades');
    expect(notice.mock.calls.filter(([text])=>text.includes('Linn'))).toHaveLength(1);
  }finally{cleanup(w,m);}
},60000);
