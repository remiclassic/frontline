import { expect, test } from 'vitest';
import { RepeatWrapping, Vector3 } from 'three/webgpu';
import { pilgrimStone } from '../src/render/PilgrimStone';
import { roadDist } from '../src/world/Layout';
import { moveOnFoot } from '../src/sim/VehicleContact';
import { cleanup, match, pathLength, seed, world } from './harness';

test('Pilgrim Market has a continuous approach even with vehicle clearance and the parked convoy', () => {
  const w=world('kingsfall');
  seed(3607);
  const m=match(w,{mode:'siege',layer:'signature'});
  try {
    const market=m.objectives[0].def;
    expect(market.name).toBe('Pilgrim Market');
    const bays=w.builder.vehicleSpawns.filter(v=>v.team===0);
    expect(bays).toHaveLength(6);
    for(const bay of bays) expect(Math.abs(bay.z-market.z)).toBeGreaterThan(4);
    for(const wide of [false,true]) {
      const path=w.nav.findPath(-238,36,market.x,market.z,wide);
      expect(w.nav.lastPartial).toBe(false);
      expect(path.length).toBeGreaterThan(0);
      expect(pathLength(path,-238,36)).toBeLessThan(96);
    }
    // Both centre cells must not be closed at the same cross section.
    for(let x=-238;x<=-150;x+=4) {
      expect(w.nav.vehicleBlocked(x,34) && w.nav.vehicleBlocked(x,38),String(x)).toBe(false);
    }
    const p=m.player.pos;
    for(const z of [34,36,38]) {
      p.set(-238,w.terrain.heightAt(-238,z),z);
      for(let i=0;i<352;i++) {
        moveOnFoot(m,.25,0,1.76);
        p.y=m.groundAt(p.x,p.z,p.y);
      }
      expect(p.x).toBeCloseTo(market.x);
      expect(p.z).toBeCloseTo(z);
    }
  } finally {cleanup(w,m)}
});

test('a supply truck can drive from the HQ approach into the capture circle', () => {
  const w=world('kingsfall');
  seed(616);
  const m=match(w,{mode:'siege',layer:'signature'},{training:true});
  try {
    m.spawn(m.player,'hq');
    const v=m.vehicles.find(t=>t.team===0 && t.type==='truck')!;
    v.pos.set(-236,w.terrain.heightAt(-236,36),36);
    v.yaw=-Math.PI/2;
    expect(m.enterVehicle(m.player,v)).toBe(true);
    v.throttle=1;
    for(let i=0;i<300 && v.pos.x< -154;i++) m.update(.05);
    expect(v.pos.x).toBeGreaterThanOrEqual(-154);
    expect(Math.abs(v.pos.z-36)).toBeLessThan(1);
  } finally {cleanup(w,m)}
});

test('the wisteria and the lookout use raised, solid terrain with a level trading street', () => {
  const w=world('kingsfall'), h=(x:number,z:number)=>w.terrain.heightAt(x,z);
  expect(h(-222,49)-h(-222,36)).toBeGreaterThan(1);
  expect(h(-170,-22)-h(-170,36)).toBeGreaterThan(8);
  for(const [x,z] of [[-222,49],[-170,-22]]) {
    expect(w.col.all.some(c=>c.x===x&&c.z===z&&c.y0<h(x,z)&&c.y1>h(x,z)+2)).toBe(true);
  }
  for(let x=-235;x<=-151;x++)expect(Math.abs(h(x,36)-h(x+1,36))).toBeLessThan(.16);
});

test('the road and masonry reuse a filtered tile with balanced slope channels', () => {
  const tile=pilgrimStone();
  expect(pilgrimStone()).toBe(tile);
  expect(tile.wrapS).toBe(RepeatWrapping);
  expect(tile.wrapT).toBe(RepeatWrapping);
  expect(tile.generateMipmaps).toBe(true);
  const pixels=tile.image.data as Uint8Array;
  // A level face has one value. Heights can round up to 255 on the
  // shoulder of a bevel, so also check both slope channels.
  const flat=(i:number)=>pixels[i+3]===255 && Math.abs(pixels[i]-127.5)<1 && Math.abs(pixels[i+1]-127.5)<1;
  let level=0, changes=0;
  for(let j=4;j<pixels.length;j+=4) {
    if(flat(j) && flat(j-4)) {
      level++;
      if(pixels[j+2]!==pixels[j-2])changes++;
    }
  }
  expect(level).toBeGreaterThan(pixels.length/8);
  expect(changes).toBe(0);
  for(let k=0;k<2;k++){
    let total=0, steep=0;
    for(let j=k;j<pixels.length;j+=4) {
      total+=pixels[j];
      if(Math.abs(pixels[j]-127.5)>28)steep++;
    }
    expect(Math.abs(total*4/pixels.length-127.5)).toBeLessThan(.5);
    expect(steep).toBeGreaterThan(pixels.length*.005);
  }
});

test('verge plants thin with distance, leave the road clear and unload away from the market', () => {
  const {builder}=world('kingsfall');
  for(const name of ['sedge','hartfern']) {
    const field=builder.veg.cover.find(f=>f.meshes[0].userData.veg===name)!;
    const [near,far]=field.meshes;
    expect(builder.veg.grassMeshes).toContain(near);
    expect(far.geometry.attributes.position.count).toBeLessThan(near.geometry.attributes.position.count);
    field.update(new Vector3(-229,10,36),builder.veg.r,true);
    expect(near.count).toBeGreaterThan(0);
    const poses=near.instanceMatrix.array;
    for(let i=0;i<near.count;i++)expect(roadDist(poses[16*i+12],poses[16*i+14])).toBeGreaterThan(2.8);
    const east=new Vector3(210,10,36);
    field.update(east,builder.veg.r,true);
    // Other roads now use the same plants. Every drawn instance must be
    // local to the eastern view, with none retained from the western market.
    for(const mesh of [near,far]) for(let i=0;i<mesh.count;i++){
      const point=new Vector3().fromArray(mesh.instanceMatrix.array,16*i+12);
      expect(point.distanceTo(east)).toBeLessThan(builder.veg.r.grassNear*2.75);
    }
    field.update(new Vector3(210,500,36),builder.veg.r,true);
    expect(near.count+far.count).toBe(0);
  }
});
