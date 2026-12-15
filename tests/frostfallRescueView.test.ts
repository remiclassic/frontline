import {expect,it} from 'vitest';
import {BatchedMesh,Group,InstancedMesh,PerspectiveCamera,Vector3} from 'three/webgpu';
import {FrostCrowd} from '../src/render/FrostCrowd';
import {FrostRescueView} from '../src/render/FrostRescueView';
import {FrostNightView} from '../src/render/FrostNightView';
import {LOOK} from '../src/render/Look';
import type {FrostEscort} from '../src/sim/FrostEscort';
import type {Match} from '../src/sim/Match';
import {frostExits} from '../src/world/Frostfall';
import {frostRescues} from '../src/sim/FrostRescue';

it('keeps a moving signal on the passenger through hiding, flight and a fright in each district',()=>{
  const root=new Group(),camera=new PerspectiveCamera(67,1.6,.07,220);
  const pos={x:0,y:8,z:0},city={clock:28};
  const m={player:{pos},frostfall:{city}} as unknown as Match;
  const crowd=new FrostCrowd(root,m,camera);
  try{
    for(const rescue of frostRescues){
      const {x,y,z}=rescue;
      const e={rescue,pos:{x,y,z},yaw:-2.9,speed:0,stride:0,phase:'hiding',distance:3.8};
      Object.assign(m.frostfall!,{escort:e});
      pos.x=x+1.25;pos.z=z+3.6;
      camera.position.set(pos.x,y+1.3,pos.z);camera.lookAt(x,y+.88,z);
      crowd.draw(false);
      const hiding=crowd.lamp!.clone();
      expect(hiding.y).toBeGreaterThan(y+.14);
      expect(hiding.y).toBeLessThan(y+1.13);
      city.clock+=1.6;crowd.draw(false);
      expect(crowd.lamp).toEqual(hiding);
      e.phase='following';e.speed=4.2;e.stride=1.33;crowd.draw(true);
      expect(crowd.lamp!.distanceTo(hiding)).toBeGreaterThan(.11);
      e.stride+=.63;crowd.draw(true);
      expect(crowd.lamp!.y).toBeGreaterThan(y+.11);
      e.phase='frightened';e.speed=0;crowd.draw(true);
      expect(crowd.lamp!.y).toBeGreaterThan(y+.14);
      root.traverse(o=>{
        if(o instanceof InstancedMesh)expect(o.count).toBeLessThanOrEqual(o.instanceMatrix.count);
        if(o instanceof BatchedMesh)expect(o.instanceCount).toBeLessThanOrEqual(48*3);
      });
      camera.lookAt(pos.x,y+1.3,pos.z+2);crowd.draw(false);
      expect(crowd.lamp).toBeUndefined();
    }
  }finally{crowd.dispose();}
  expect(root.children).toHaveLength(0);
});

it('lights the correct boarding ring only after joining, including the lower service platform',()=>{
  const root=new Group(),camera=new PerspectiveCamera(67,1.6,.07,220);
  const e={rescue:frostRescues[0],pos:{...frostRescues[0]},phase:'following',following:false};
  const scene=new FrostRescueView(root,e as unknown as FrostEscort),night=new FrostNightView(root);
  const gate=root.getObjectByName('Frostfall · passenger gate')!;
  const rings=frostExits.map(()=>({visible:true}));
  const old=LOOK.night.value;
  try{
    LOOK.night.value=1;
    for(const [i,p] of frostExits.entries()){
      camera.position.set(p.x,p.y+1.6,p.z+12);
      camera.lookAt(new Vector3(p.x,p.y+1.6,p.z));
      e.following=false;scene.draw(camera.position,rings,-1);expect(gate.visible).toBe(false);
      e.following=true;scene.draw(camera.position,rings,-1);expect(gate.visible).toBe(true);
      expect(gate.position.y).toBe(p.y);
      expect(Math.hypot(gate.position.z-p.z,1.91)).toBeCloseTo(p.route.radius,4);
      night.draw(camera,5,false,false,undefined,scene);
      const halo=root.getObjectByName('Frostfall · halo') as InstancedMesh;
      expect(halo.count).toBeGreaterThan(24);
      expect(halo.count).toBeLessThan(halo.instanceMatrix.count);
      rings[i].visible=false;scene.draw(camera.position,rings,-1);expect(gate.visible).toBe(false);
      rings[i].visible=true;
    }
  }finally{LOOK.night.value=old;scene.dispose();night.dispose();}
  expect(root.children).toHaveLength(0);
});
