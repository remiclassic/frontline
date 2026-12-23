import { expect, it } from 'vitest';
import { Mesh, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three/webgpu';
import { EntityViews, VehicleView } from '../src/render/Views';
import { seatLayout } from '../src/render/SeatLayout';
import { Vehicle } from '../src/sim/Vehicle';
import { Soldier } from '../src/sim/Soldier';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { FIGURE } from '../src/render/creatures/Figure';
import { characterLabel } from '../src/render/creatures/Species';
import { cleanup, match, seed, world } from './harness';

it.each([
  {hz:20,team:1,size:4}, {hz:30,team:0,size:6},
  {hz:60,team:0,size:12}, {hz:120,team:1,size:4},
])('Skyfall keeps $size crew steady on the moving deck at $hz Hz, then releases each pair',({hz,team,size})=>{
  seed(48);
  const w=world('ravenspike'), m=match(w,{mode:'skyfall',teamSize:size},{team});
  const drop=m.drop!, dt=1/hz;
  const camera=new PerspectiveCamera(), views=new EntityViews(new Scene(),m,[]);
  // Include the reduced-detail pose path on the most crowded ship.
  if(size===12) views.lodScale=.35;
  const ship=drop.ships[team];
  const crew=views['soldiers'].filter(v=>v.s.team===team);
  const delta=new Vector3();
  const contacts=new Map<number,{hip:number,feet:Vector3[]}>();
  let hipDrift=0,footDrift=0,loose=0;
  function step(){
    m.update(dt);
    camera.position.copy(ship.pos);
    camera.position.y+=2.36;
    camera.position.x+=Math.sin(ship.yaw)*5.15;
    views.update(dt,camera);
    for(const v of crew) {
      const rider=drop.riders.find(r=>r.s===v.s)!;
      const rig=v.rig!;
      if(rider.phase==='gliding'){
        expect(rig.support.some(q=>q.planted)).toBe(false);
        continue;
      }
      const hip=rig['hips'].position.y;
      if(!contacts.has(v.s.id)) contacts.set(v.s.id,{
        hip, feet:rig.support.map(q=>q.world.clone().sub(ship.pos)),
      });
      const start=contacts.get(v.s.id)!;
      hipDrift=Math.max(hipDrift,Math.abs(hip-start.hip));
      rig.support.forEach((q,i)=>{
        if(!q.planted)loose++;
        footDrift=Math.max(footDrift,delta.subVectors(q.world,ship.pos).distanceTo(start.feet[i]));
      });
    }
  }
  try{
    expect(m.deployPlayer('hq')).toBe(true);
    drop.launch();
    m.player.showBody=true;
    const origin=ship.pos.clone();
    for(let n=0;n<hz;n++)step();
    expect(ship.pos.distanceTo(origin)).toBeCloseTo(14);
    expect(contacts.size).toBe(size);
    expect(footDrift).toBeLessThan(.001);
    expect(hipDrift).toBeLessThan(.01);
    expect(loose).toBe(0);
    drop.jump();
    // The back rows must remain planted while the leading pair is in the air.
    for(let n=0;n<hz*.85;n++)step();
    expect(crew.every(v=>v.s.airborne)).toBe(true);
    expect(footDrift).toBeLessThan(.001);
    expect(loose).toBe(0);
    drop.update(9);
    camera.position.copy(m.player.pos);
    camera.position.y+=2;
    views.update(dt,camera);
    expect(drop.phase).toBe('landed');
    expect(m.player.airborne).toBe(false);
    const player=crew.find(v=>v.s===m.player)!;
    for(const foot of player.rig!.support){
      expect(foot.planted).toBe(true);
      expect(Math.abs(foot.world.y-m.player.pos.y)).toBeLessThan(.15);
    }
  } finally {
    views.dispose();
    cleanup(w,m);
  }
});

it('keeps both boots clear of the cabin floor and raised footrests at every Cloudberry seat',()=>{
  const v=new Vehicle(0,{x:0,z:0,yaw:0,type:'rover',team:0},'airship');
  const view=new VehicleView(v);
  const probe=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.42);
  const pose={dt:1/60,t:1,lie:0,prone:0,crouch:0,move:0,kick:0,reviving:false,seated:1,ground:()=>0};
  const sole=new Vector3();
  try{
    for(const id of Object.keys(FIGURE) as (keyof typeof FIGURE)[]){
      const s=new Soldier(1,id,0,characterLabel(id).cls);
      s.state='alive'; s.spawnCount=1; s.vehicle=v;
      const rig=new CharacterRig(s,null,'nwc',false,id);
      for(let i=0;i<v.spec.seats;i++){
        const {x,y,z,yaw}=seatLayout(v,i);
        s.seat=i;
        rig.root.position.set(x,y,z);
        rig.root.rotation.y=yaw;
        rig.update(s,pose);
        for(let j=0;j<2;j++){
          rig.boot[j].getWorldPosition(sole);
          // Sample under the inside edge of each sole, including the narrow footrests.
          const inset=j?-.045:.045;
          probe.ray.origin.set(sole.x+inset*Math.cos(yaw),y+.33,sole.z-inset*Math.sin(yaw));
          const hit=probe.intersectObject(view.body,false)[0];
          expect(hit?.point.y, id+' seat '+i+' boot '+j).toBeLessThanOrEqual(sole.y+.001);
        }
      }
      rig.disposeCape();
    }
  } finally {
    view.root.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()});
  }
});
