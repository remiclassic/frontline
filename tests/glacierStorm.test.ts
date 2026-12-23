import {expect,it} from 'vitest';
import {cleanup,match,world} from './harness';
import {trail} from '../src/world/atlas/GlacierTerrain';

it('crouching conserves heat during a whiteout away from shelter',()=>{
  const w=world('glacier'),m=match(w,{mode:'survival',teamSize:1});
  try{
    m.spawn(m.player,'hq');
    m.player.pos.set(-325,12,-6);
    m.time=71;
    m.player.crouch=true;
    m.mode.tick(m,10);
    expect(m.mode.status(m,0)).toContain('92%');
    m.player.crouch=false;
    m.mode.tick(m,10);
    expect(m.mode.status(m,0)).toContain('75%');
  }finally{cleanup(w,m);}
},60000);

it('keeps the raised survey counter and the crossing on the shelf',()=>{
  const w=world('glacier'),m=match(w,{mode:'survival',teamSize:1});
  try{
    const y=(x:number,z=trail(x))=>w.terrain.heightAt(x,z);
    expect(y(-399)-y(-200)).toBeGreaterThan(24);
    expect(y(-346)-y(-346,trail(-346)+14)).toBeGreaterThan(30);
    expect(y(0,-114)-y(0,28)).toBeGreaterThan(42);
    for(let x=-372;x<=-318;x++){
      expect(Math.abs(y(x)-y(x+1))).toBeLessThan(.52);
      expect(w.nav.isBlocked(x,trail(x))).toBe(false);
    }
    const table=w.col.all.find(c=>c.x===-394&&c.z===4.5);
    expect(table?.y0).toBeCloseTo(y(-394,4.5));
  }finally{cleanup(w,m);}
},60000);

it('mid-route fire restores warmth without advancing the survey',()=>{
  const w=world('glacier'),m=match(w,{mode:'survival',teamSize:1});
  try{
    m.spawn(m.player,'hq');
    m.player.pos.set(-325,12,-6);
    for(let i=0;i<30;i++)m.mode.tick(m,1);
    expect(m.mode.status(m,0)).not.toContain('100%');
    m.player.pos.set(-306,12,-6);
    for(let i=0;i<7;i++)m.mode.tick(m,1);
    expect(m.mode.status(m,0)).toContain('100%');
    expect(m.objectives.every(o=>o.owner===-1)).toBe(true);
  }finally{cleanup(w,m);}
},60000);

it('waits for a clear crossing before the slide and restores its route on thaw',()=>{
  const w=world('glacier'),m=match(w,{mode:'survival',teamSize:1});
  try{
    m.spawn(m.player,'hq');
    const slide=w.builder.scenery.getObjectByName('Glass Canyon snow slide')!;
    const step=w.builder.atlasMotion!;
    m.player.pos.set(-21,12,32);
    step(77,m);
    expect(slide.visible).toBe(false);
    m.player.pos.set(0,12,28);
    step(82,m);
    expect(slide.visible).toBe(true);
    expect(w.nav.isBlocked(-21,32)).toBe(true);
    expect(w.nav.isBlocked(-21,23)).toBe(false);
    step(112,m);
    expect(slide.visible).toBe(false);
    expect(w.nav.isBlocked(-21,32)).toBe(false);
  }finally{cleanup(w,m);}
},60000);
