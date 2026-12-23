import { expect, test } from 'vitest';
import { world, match, cleanup } from './harness';
import { stationStatus, tickStation } from '../src/world/atlas/LongNight';

test('the relief carriage can be crossed on foot and restores limited warmth during outages',()=>{
  const w=world('longnight'),m=match(w,{mode:'survival',teamSize:1}),p=m.player;
  try{
    p.state='alive';
    p.pos.set(0,6,21);
    tickStation(m,92);
    let feet=6;
    for(let z=34;z<=44;z+=.2){
      const next=Math.max(w.terrain.heightAt(4,z),w.col.groundTop(4,z,feet));
      expect(Math.abs(next-feet)).toBeLessThan(.45);
      expect(w.col.resolveCircle({x:4,z},.43,next,1.8)).toBe(false);
      feet=next;
    }
    p.pos.set(4,6.27,38);
    tickStation(m,22);
    expect(stationStatus(m)).toContain('Warmth 55% · POWER OUT');
    p.pos.set(38,15.1,-4);
    tickStation(m,.1);
    expect(stationStatus(m)).not.toContain('Fuel loaded');
  }finally{cleanup(w,m);}
},60000);

test('Station outages, fuel collection, heat restoration and replay',()=>{
  const w=world('longnight');
  for(const wing of [-38,38]){
    const m=match(w,{mode:'survival',teamSize:1}),p=m.player;
    try {
      p.state='alive';
      p.pos.set(0,6,21);
      tickStation(m,.1);
      expect(stationStatus(m)).toContain('Heat 75%');
      for(let j=0;j<80;j++)tickStation(m,1);
      expect(stationStatus(m)).toContain('POWER OUT');
      const dial=w.builder['group'].getObjectByName('Station fuel dial')!;
      w.builder.atlasMotion!(80,m);
      expect(dial.rotation.z).toBeGreaterThan(2);
      p.pos.set(wing,6,-3);
      tickStation(m,.1);
      expect(stationStatus(m)).toContain('Fuel loaded');
      p.pos.set(0,6,-4);
      tickStation(m,.1);
      expect(stationStatus(m)).toContain('Heat 100%');
      w.builder.atlasMotion!(81,m);
      expect(dial.rotation.z).toBeLessThan(-2);
      for(let j=0;j<14;j++)tickStation(m,1);
      expect(stationStatus(m)).toContain('Warmth 100%');
      expect(w.nav.findPath(wing,-3,0,-4).length).toBeGreaterThan(0);
    }finally{cleanup(w,m);}
  }
},60000);

test('a snowdrift waits for the doorway to clear, leaves side access and thaws after refuelling',()=>{
  const w=world('longnight'),m=match(w,{mode:'survival',teamSize:1}),p=m.player;
  const step=w.builder.atlasMotion!,bank=w.builder.scenery.getObjectByName('South entrance snowdrift')!;
  const clock=w.builder.scenery.getObjectByName('Station minute hand')!;
  try{
    p.state='alive';
    p.pos.set(0,6,10);
    tickStation(m,80);
    step(80,m);
    const angle=clock.rotation.z;
    expect(bank.visible).toBe(false);
    p.pos.set(0,6,18);
    step(90,m);
    expect(clock.rotation.z).not.toBe(angle);
    expect(bank.visible).toBe(true);
    expect(w.nav.isBlocked(0,10)).toBe(true);
    expect(w.col.resolveCircle({x:0,z:10},.4,6,1.8)).toBe(true);
    for(const x of [-10,10])expect(w.col.resolveCircle({x,z:0},.4,6,1.8)).toBe(false);
    p.pos.set(-38,6,-3);
    tickStation(m,.1);
    p.pos.set(0,6,-4);
    tickStation(m,.1);
    step(92,m);
    expect(bank.visible).toBe(false);
    expect(w.nav.isBlocked(0,10)).toBe(false);
    expect(w.col.resolveCircle({x:0,z:10},.4,6,1.8)).toBe(false);
  }finally{cleanup(w,m);}
},60000);
