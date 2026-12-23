import {describe,it,expect,vi} from 'vitest';
import {Box3,Mesh,PerspectiveCamera,Scene,type BufferGeometry} from 'three/webgpu';
import type {Game} from '../src/Game';
import {Career} from '../src/core/Career';
import {drillById} from '../src/core/Training';
import {Vehicle} from '../src/sim/Vehicle';
import {drive,MotorPool} from '../src/warcamp/MotorPool';
import {Turntable} from '../src/warcamp/Turntable';
import type {Walker} from '../src/warcamp/Walker';

it('shows every Motor Pool model without enabling display-only vehicles on the course',()=>{
  vi.stubGlobal('document',{createElement:()=>({})});
  const game={career:new Career(),gr:{scene:new Scene(),camera:new PerspectiveCamera(),removeViewmodel(){}}} as Game;
  const pool=new MotorPool(game,{} as Walker);
  try {
    const displayOnly:string[]=[];
    const total=Number(pool.panel().body.match(/1 \/ (\d+)/)![1]);
    expect(total).toBeGreaterThanOrEqual(14);
    for(let i=0;i<total;i++) {
      pool.select('car',String(i));
      const {model,title,body}=pool.panel();
      const drivable=body.includes('data-camp="drive"');
      if(!drivable)displayOnly.push(title);
      const original=model.position.clone();
      const stage=new Turntable(game,{cls:'leader',look:game.career.data.look,vehicle:model});
      try {
        // Only count geometry from this vehicle. The plinth is always visible.
        const parts=new Set<BufferGeometry>();
        model.traverse(o=>{if(o instanceof Mesh)parts.add(o.geometry);});
        const bounds=new Box3();
        game.gr.viewmodel!.layer.scene.traverseVisible(o=>{
          if(o instanceof Mesh&&parts.has(o.geometry))bounds.expandByObject(o);
        });
        expect(bounds.isEmpty(),title).toBe(false);
        expect(model.visible,title).toBe(drivable);
        expect(model.position,title).toEqual(original);
      } finally {stage.dispose();}
    }
    expect(displayOnly).toEqual(expect.arrayContaining([
      'Kestrel Transport Helicopter','Heron Patrol Boat','Swift Biplane','Cloudberry Airship','Ironwood Express',
    ]));
  } finally {pool.dispose();vi.unstubAllGlobals();}
});

const make=()=>new Vehicle(1,{x:55,z:10,yaw:0,type:'rover',team:0});
it('opens the matching lesson for each special transport, including display-only vehicles',()=>{
  const game={career:new Career(),gr:{scene:new Scene()}} as Game;
  const pool=new MotorPool(game,{} as Walker);
  try {
    const remaining=new Map([
      ['Lynx Light Transport','driving'], ['Kestrel Transport Helicopter','helicopter'], ['Heron Patrol Boat','boat'],
      ['Swift Biplane','ride-plane'], ['Cloudberry Airship','ride-airship'], ['Ironwood Express','ride-train'],
      ['Bison Recovery','ride-recovery'], ['Otter Ferry','ride-amphibian'], ['Pipit Motorcycle','ride-sidecar'],
    ]);
    const total=Number(pool.panel().body.match(/1 \/ (\d+)/)![1]);
    for(let i=0;i<total;i++) {
      pool.select('car',String(i));
      const {title,body}=pool.panel(), id=remaining.get(title);
      if(!id)continue;
      const lesson=drillById(id);
      expect(lesson.id).toBe(id);
      expect(body,title).toContain('data-camp="drill:'+id+'"');
      expect(body,title).toContain(lesson.title+' lesson');
      remaining.delete(title);
    }
    expect([...remaining.keys()]).toEqual([]);
  } finally {pool.dispose();}
});

describe('Closed driving course',()=>{
  it('accelerates, turns, brakes and resets without spending supplies',()=>{
    const v=make();
    for (let i=0;i<60;i++)drive(v,1/60,0,1,false);
    expect(v.pos.z).toBeLessThan(5);
    expect(v.throttle).toBe(1);
    drive(v,.05,1,1,false);
    expect(v.yaw).toBeLessThan(0);
    for(let i=0;i<60;i++)drive(v,1/60,0,0,true);
    expect(v.speed).toBe(0);
    expect(v.throttle).toBe(0);
    expect(v.braking).toBe(true);
    expect(v.fuel).toBe(100);
    v.reset();
    expect(v.pos.z).toBe(10);
  });
  it('stays inside the course while driving in any direction',()=>{
    for(let i=0;i<16;i++){
      const v=make();
      v.yaw=Math.PI*i/8;
      for(let n=0;n<300;n++)drive(v,.05,0,1,false);
      expect(v.pos.x).toBeGreaterThan(47);
      expect(v.pos.x).toBeLessThan(82);
      expect(v.pos.z).toBeGreaterThan(-34);
      expect(v.pos.z).toBeLessThan(31);
    }
  });
});
