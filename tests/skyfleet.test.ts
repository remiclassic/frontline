import { expect, it, vi } from 'vitest';
import { BufferGeometry, InstancedMesh, Matrix4, Mesh, Scene, Vector3 } from 'three/webgpu';
import { Skyfleet } from '../src/render/Skyfleet';
import { sharedMat } from '../src/world/Geo';
import { cleanup, match, seed, world } from './harness';

const callsigns=['Kingfisher','Firecrest'];

it.each([4,12])('keeps the %i-person crews on deck and canopies attached all the way down', teamSize=>{
  seed(4);
  const w=world('briarwood'), m=match(w,{mode:'skyfall',teamSize});
  const scene=new Scene(), art=new Skyfleet(scene), d=m.drop!;
  const mesh=(name:string)=>scene.getObjectByName(name) as Mesh;
  const sails=(team:number)=>mesh(callsigns[team]+' sails') as InstancedMesh;
  const wakes=mesh('Slipstreams');
  try {
    art.update(d);
    expect(mesh('Skyfleet').visible).toBe(false);
    m.spawn(m.player,'hq');
    d.launch();
    d.update(.2);
    art.update(d);
    expect(mesh('Skyfleet').visible).toBe(true);
    for(const r of d.riders) {
      const ship=mesh(callsigns[r.team]);
      const seat=r.seat.clone().applyMatrix4(ship.matrix);
      expect(seat.distanceTo(r.s.pos)).toBeLessThan(1e-5);
      expect(sails(r.team).count).toBe(0);
    }
    const prop=mesh('Propeller'), angle=prop.rotation.z;
    const tails=mesh('Streamers').geometry.attributes.position;
    const start=tails.array.slice();
    d.update(.15);
    art.update(d);
    expect(prop.rotation.z).not.toBe(angle);
    expect(tails.array.some((v,i)=>v!==start[i])).toBe(true);
    expect(wakes.geometry.attributes.position.array.some(v=>v!==0)).toBe(true);
    d.jump();
    d.update(.67);
    art.update(d);
    expect(sails(0).count+sails(1).count).toBe(0);

    d.steer(1,0,d.player.heading);
    d.update(2.5);
    art.update(d);
    for(const team of [0,1]) {
      const wing=sails(team);
      expect(wing.count).toBe(teamSize);
      const matrix=new Matrix4();
      for(const r of d.riders.filter(r=>r.team===team)) {
        wing.getMatrixAt(r.slot,matrix);
        const harness=new Vector3().setFromMatrixPosition(matrix).sub(r.s.pos);
        expect(harness.y).toBeCloseTo(1.28,4);
        expect(Math.hypot(harness.x,harness.z)).toBeLessThan(.0001);
        expect(matrix.elements.every(Number.isFinite)).toBe(true);
        expect(r.s.pos.y).toBeLessThan(d.ships[team].pos.y-5);
      }
    }
    art.update(d,true);
    expect(wakes.visible).toBe(false);
    expect(sails(0).count).toBe(teamSize);
    art.clear();
    expect(mesh('Skyfleet').visible).toBe(false);
    art.update(d);
    expect(mesh('Skyfleet').visible).toBe(true);
    d.update(7);
    art.update(d);
    expect(d.phase).toBe('landed');
    expect(sails(0).count+sails(1).count).toBe(0);
    expect(mesh('Skyfleet').visible).toBe(false);
    expect(wakes.visible).toBe(false);
  } finally {
    art.dispose();
    cleanup(w,m);
  }
});

it('batches the fleet and releases private buffers once without disposing shared actor materials',()=>{
  const scene=new Scene(), art=new Skyfleet(scene), buffers=new Set<BufferGeometry>();
  const materials=vi.spyOn(sharedMat,'dispose');
  const instances=vi.fn(), geometries=vi.fn();
  let draws=0;
  scene.traverse(o=>{
    if(!(o instanceof Mesh))return;
    draws++;
    buffers.add(o.geometry);
    if(o instanceof InstancedMesh) o.instanceMatrix.addEventListener('dispose',instances);
  });
  try {
    expect(draws).toBeLessThanOrEqual(11);
    for(const b of buffers) {
      b.addEventListener('dispose',geometries);
      expect(b.attributes.position.count).toBeLessThan(45000);
      for(const a of Object.values(b.attributes)) expect(a.array.every(Number.isFinite)).toBe(true);
    }
    art.dispose();
    art.dispose();
    expect(geometries).toHaveBeenCalledTimes(buffers.size);
    expect(instances).toHaveBeenCalledTimes(2);
    expect(materials).not.toHaveBeenCalled();
    expect(scene.children).toHaveLength(0);
  } finally {
    materials.mockRestore();
    art.dispose();
  }
});
