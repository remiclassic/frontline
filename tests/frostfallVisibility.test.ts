import { expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, OrthographicCamera, PerspectiveCamera } from 'three/webgpu';
import { FrostBlocks } from '../src/world/FrostBlocks';
import { SceneryBatch } from '../src/render/SceneryBatch';

it('retains ramp sightlines, hides the covered street and restores it on ascent',()=>{
  const scene=new Group(),blocks=new FrostBlocks({r:{mid:120}});
  const box=(x:number,y:number,z:number)=>{
    const mesh=new Mesh(new BoxGeometry(1,2,1));
    mesh.position.set(x,y,z);
    scene.add(mesh);
    return mesh;
  };
  const portals=[[0,85,1],[0,-85,-1],[0,-105,1],[0,-235,-1],[-265,90,1]];
  const lights=portals.map(([x,z,s])=>box(x,10,z+4*s));
  const backStreet=box(90,12,50),track=box(10,4,12);
  blocks.index(scene);
  const c=new PerspectiveCamera(65,16/9,.05,650);
  for(const [i,[x,z,s]] of portals.entries()){
    c.position.set(x,4.6,z-26*s);
    c.lookAt(lights[i].position);
    c.updateMatrixWorld();
    blocks.update(c);
    expect(lights[i].visible).toBe(true);
    expect(backStreet.visible).toBe(false);
    expect(track.visible).toBe(true);
    blocks.update(new OrthographicCamera());
    expect(backStreet.visible).toBe(false);
    c.position.set(x,9.6,z);
    blocks.update(c);
    expect(backStreet.visible).toBe(true);
    expect(lights.every(o=>o.visible)).toBe(true);
  }
});

it('changes the city draw range without dropping the facade or duplicating buffers',()=>{
  const a=new SceneryBatch(true);
  a.box(0,15,0,24,30,1,0x808080);
  for(let j=0;j<20;j++){
    a.box(0,2+j,0,2,1,.1,0x707070);
    a.box(0,2+j,0,6,.05,.05,0x505050);
  }
  const geo=a.build(),quality={r:{mid:120}},blocks=new FrostBlocks(quality);
  blocks.detail.push(geo);
  const camera=new PerspectiveCamera(),position=geo.getAttribute('position');
  const count=(z:number)=>{
    camera.position.set(0,10,z);blocks.update(camera);return geo.drawRange.count;
  };
  const full=count(5),medium=count(65),distant=count(180);
  expect(full).toBe(position.count);
  expect(medium).toBeLessThan(full);
  expect(distant).toBeLessThan(medium);
  expect(distant).toBe(36);
  quality.r={mid:60};
  expect(count(65)).toBe(distant);
  expect(count(5)).toBe(full);
  expect(geo.getAttribute('position')).toBe(position);
});
