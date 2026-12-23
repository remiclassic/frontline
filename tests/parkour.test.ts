import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera, Scene } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import type { Input } from '../src/core/Input';
import { TRACK, PARKOUR_STEPS, ParkourRun, validSplits, parkourTime } from '../src/core/Parkour';
import { Settings } from '../src/core/Settings';
import { DRILLS, TrainingProgress, drillById, DrillRun } from '../src/core/Training';
import { trainingHonors, trainingSection } from '../src/core/TrainingHonors';
import { PlayerController } from '../src/player/PlayerController';
import { ParkourCourse } from '../src/render/ParkourCourse';
import { cleanup, match, world } from './harness';

function fixture(cls:ClassId='leader',hz=60){
  const w=world('valley'), m=match(w,{teamSize:4,events:false},{training:true,cls});
  const s=m.player,keys=new Set<string>(),hits=new Set<string>(),settings=new Settings();
  const input={active:true,buttons:[false,false,false],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    down:(k:string)=>keys.has(k),hit:(k:string)=>hits.has(k)};
  settings.data.thirdPerson=true;
  const pc=new PlayerController(m,input as unknown as Input,settings,new PerspectiveCamera(78,16/9,.03,800));
  m.spawn(s,'hq');
  const before=m.col.count, scene=new Scene(), course=new ParkourCourse(m,scene);
  course.restart(pc,[]);
  function tick() {
    m.update(1/hz);
    pc.update(1/hz);
    course.updateBeam(pc.camera.position.z,true);
    hits.clear();
    return course.run.tick(1/hz,s);
  }
  onTestFinished(()=>{course.dispose();cleanup(w,m);});
  return {s,m,pc,keys,hits,tick,before,scene,course};
}

test.each(CLASS_IDS.flatMap(cls=>[20,30,60,120].map(hz=>({cls,hz}))))('the trial can be completed by $cls at $hz Hz',({cls,hz})=>{
  const {s,keys,hits,tick,course}=fixture(cls,hz);
  const {run}=course;
  const drill=new DrillRun(drillById('parkour'),new TrainingProgress(null));
  keys.add('KeyW');keys.add('ShiftLeft');
  let cue=0;
  for(let i=0;i<hz*10&&!run.stopped;i++){
    if (cue===0 && run.distance>=7.4) {hits.add('KeyC');cue++;}
    if (cue===1 && run.distance>=10.6) {hits.add('Space');keys.add('Space');cue++;}
    if (cue===2 && run.distance>=16.7) {keys.delete('Space');cue++;}
    if (cue===3 && run.distance>=34.8) {hits.add('Space');keys.add('Space');cue++;}
    const flag=tick();if (flag) drill.mark(flag);
    if(run.distance>TRACK.arch-1 && run.distance<TRACK.wall+1)expect(s.showBody).toBe(true);
  }
  expect(run.state,run.next?.title).toBe('finished');
  expect([...drill.flags]).toEqual(PARKOUR_STEPS.map(q=>q.flag));
  expect(drill.finished).toBe(true);
  expect(s.stamina).toBeGreaterThan(0);
  expect(validSplits(run.splits)).toBe(true);
  expect(run.time).toBeGreaterThan(5);
  expect(run.time).toBeLessThan(8);
  const elapsed=run.time;
  tick();
  expect(run.time).toBe(elapsed);
});

test('the raised slide gate still stops a standing runner and only fades in chase view',()=>{
  const {m,s,scene,keys,tick,course}=fixture();
  keys.add('KeyW');keys.add('ShiftLeft');
  for(let i=0;i<120;i++)tick();
  expect(course.run.distance).toBeGreaterThan(TRACK.arch-1);
  expect(course.run.distance).toBeLessThan(TRACK.arch-.5);
  const crossbar=m.col.all.find(c=>c.fadeForChase)!;
  expect(crossbar.y0-TRACK.y).toBeCloseTo(1.48);
  expect(crossbar.y0-TRACK.y).toBeLessThan(s.bodyHeight);
  const beam=scene.getObjectByName('Drill yard · slide beam')!;
  s.pos.z=TRACK.z-TRACK.arch-.7;
  course.updateBeam(s.pos.z+2,true);
  expect(beam.visible).toBe(false);
  s.showBody=false;
  course.updateBeam(s.pos.z+2,true);
  expect(beam.visible).toBe(true);
});

test('a failed run never saves a split and Home resets a jump in progress',()=>{
  const {s,pc,m,keys,hits,tick,before,scene,course}=fixture();
  const count=m.col.count;
  expect(count).toBeGreaterThan(before);
  for(let i=0;i<60;i++)tick();
  expect(course.run.time).toBe(0);
  keys.add('KeyW');keys.add('ShiftLeft');hits.add('Space');
  tick();expect(s.airborne).toBe(true);
  course.restart(pc,[]);
  expect(s.airborne).toBe(false);
  expect(pc.velY).toBe(0);
  expect(s.stamina).toBe(1);
  expect(m.col.count).toBe(count);
  keys.clear();keys.add('KeyW');
  // Walking through in an ordinary crouch cannot score the slide gate.
  hits.add('KeyC');
  for(let i=0;i<1200&&!course.run.stopped;i++)tick();
  expect(course.run.state).toBe('missed');
  expect(course.run.splits).toEqual([]);
  course.restart(pc,[]);
  s.pos.z=TRACK.z-TRACK.finish;
  tick();
  expect(course.run.state).toBe('missed');
  expect(course.run.record).toBe(false);
  course.dispose();
  expect(m.col.count).toBe(before);
  expect(scene.children).toHaveLength(0);
});

test('the start line is interpolated and backing up never refunds time',()=>{
  const {s}=fixture();
  const run=new ParkourRun([]);
  for(let i=1;i<=4;i++){s.pos.z=TRACK.z-i*.7;run.tick(.05,s);}
  expect(run.time).toBe(0);
  s.pos.z=TRACK.z-3.2;run.tick(.05,s);
  expect(run.time).toBeCloseTo(.025);
  s.pos.z=TRACK.z-2.9;run.tick(.05,s);
  expect(run.time).toBeCloseTo(.075);
  run.tick(0,s);
  expect(run.time).toBeCloseTo(.075);
  s.pos.x=TRACK.x+TRACK.right+1;run.tick(.05,s);
  expect(run.state).toBe('missed');
});

test('a personal best keeps one complete run across visits and resets with training',()=>{
  let data='{"parkourBest":[1,3,2,4,6]}';
  const store={getItem:()=>data,setItem:(_:string,json:string)=>{data=json;}};
  const p=new TrainingProgress(store);
  expect(p.parkourBest).toEqual([]);
  p.recordParkour([1,2,3]);
  expect(p.parkourBest).toEqual([]);
  const best=[1,2,3,4,6.1];
  p.recordParkour(best);
  p.recordParkour([.9,2,3,4,7]);
  p.recordParkour([.8,1,1,4,5]);
  const next=new TrainingProgress(store);
  expect(next.parkourBest).toEqual(best);
  next.recordParkour([1.1,2.1,3,4,5.45]);
  expect(new TrainingProgress(store).parkourBest).toEqual([1.1,2.1,3,4,5.45]);
  next.reset();
  expect(new TrainingProgress(store).parkourBest).toEqual([]);
  expect(parkourTime(59.999)).toBe('1:00.00');
});

test('old saves retain earned honors without counting an unplayed course as completed',()=>{
  let data=JSON.stringify({done:DRILLS.map(d=>d.id).filter(id=>id!=='parkour'),featured:'Crown'});
  const store={getItem:()=>data,setItem:(_:string,json:string)=>{data=json;}};
  const p=new TrainingProgress(store);
  expect(trainingSection(p,'Basics').tier).toBe('gold');
  expect(trainingHonors(p).complete).toBe(true);
  expect(p.next()?.id).toBe('parkour');
  p.feature('Basics');
  expect(trainingHonors(new TrainingProgress(store)).complete).toBe(true);
  p.reset();
  for(const d of DRILLS) if(d.id!=='parkour')p.complete(d.id);
  expect(trainingHonors(new TrainingProgress(store)).complete).toBe(false);
  p.complete('parkour');
  expect(trainingHonors(new TrainingProgress(store)).complete).toBe(true);
});
