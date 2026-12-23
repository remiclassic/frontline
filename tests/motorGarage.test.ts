import {expect,it} from 'vitest';
import {Mesh,Vector3,PerspectiveCamera} from 'three/webgpu';
import {adjustDetail} from '../src/render/SceneryBatch';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {MAT_STONE,MAT_WOOD} from '../src/world/Colliders';
import {world} from './harness';
import {Vehicle} from '../src/sim/Vehicle';
import {VehicleView} from '../src/render/Views';
import {batchDisplay} from '../src/warcamp/MotorDisplay';
import {sharedMat} from '../src/world/Geo';

it('keeps the original Motor Pool collision slabs, truck corridor and course boundary',()=>{
  const {builder,col,terrain}=world('warcamp',CAMP_MAP);
  const floor=terrain.heightAt(38,13);
  function slab(u:number,v:number,w:number,d:number,h:number,y=0,mat=MAT_STONE){
    const expected=[38-u,13-v,w/2,d/2,floor+y,floor+y+h];
    expect(col.all.some(c=>c.kind===0&&c.mat===mat&&c.c<-.99999&&
      [c.x,c.z,c.hx,c.hz,c.y0,c.y1].every((n,i)=>Math.abs(n-expected[i])<.00001)),expected.join(',')).toBe(true);
  }
  slab(0,-4.87,13.8,.344,5.24);
  for(const s of [-1,1]){
    slab(6.83*s,0,.3,10,5.24);
    slab(2.799*s,4.96,.382,.381,5.412);
    for(const t of [-1,1])slab(s*4.217+t*.614,-3.671,1.178,.834,.889,-.128,MAT_WOOD);
  }
  const mesh=builder.scenery.getObjectByName('Motor Pool') as Mesh;
  const g=mesh.geometry,p=g.attributes.position,idx=g.index!;
  expect(g.userData.baked).toBe(true);
  expect(idx.array.byteLength+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)).toBeLessThan(5963988);
  expect(g.boundingBox!.max.x).toBeLessThan(47);
  expect(builder.districts).toContain(g);
  // Conservative triangle bounds over the truck at (38,4.06,12) and straight out.
  // Include the mirrors and cargo. Only the deck may enter the tyre contact strip.
  let hits=0;
  for(let i=0;i<idx.count;i+=3){
    const ids=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];
    if(ids.every(k=>p.getY(k)<=floor+.12)||ids.every(k=>p.getY(k)>floor+3.12)||
       ids.every(k=>p.getZ(k)>15.6)||ids.every(k=>p.getX(k)<35.6)||ids.every(k=>p.getX(k)>40.4))continue;
    hits++;
  }
  expect(hits).toBe(0);
  const counts=[0,30,65,125].map(d=>{
    adjustDetail(g,new Vector3(38,6,5-d),36);
    return g.drawRange.count;
  });
  expect(counts).toEqual([...g.userData.ranges].reverse().concat(g.userData.skyline));
  expect(new Set(counts).size).toBe(4);
  expect(counts[0]).toBeLessThan(idx.count);
  const camera=new PerspectiveCamera();
  const checkRange=(z:number,count:number)=>{
    camera.position.set(38,7,z);camera.updateMatrixWorld();
    g.setDrawRange(0,count);
    draw();
    expect(g.drawRange.count).toBeLessThan(count);
    expect(g.drawRange.start+g.drawRange.count).toBeLessThanOrEqual(idx.count);
    const selected={...g.drawRange};
    mesh.onBeforeShadow(null!,null!,camera,camera,g,null!,null!);
    draw();
    expect(g.drawRange).toEqual({start:0,count:counts[3]});
    done();
    mesh.onAfterShadow(null!,null!,camera,camera,g,null!,null!);
    expect(g.drawRange).toEqual(selected);
    done();
    expect(g.drawRange).toEqual({start:0,count});
  };
  camera.position.set(38,7,-6);camera.updateMatrixWorld();
  const draw=()=>mesh.onBeforeRender(null!,null!,camera,g,null!,null!);
  const done=()=>mesh.onAfterRender(null!,null!,camera,g,null!,null!);
  for(const count of counts){
    for(const z of [-6,8,31])checkRange(z,count);
    g.setDrawRange(0,count);
    mesh.onBeforeShadow(null!,null!,camera,camera,g,null!,null!);
    draw();
    expect(g.drawRange).toEqual({start:0,count:counts[3]});
    done();
    mesh.onAfterShadow(null!,null!,camera,camera,g,null!,null!);
    expect(g.drawRange).toEqual({start:0,count});
    camera.position.set(38,23,10);camera.updateMatrixWorld();
    draw();
    expect(g.drawRange).toEqual({start:0,count});
    done();
  }
},60000);

it('batches the stationary truck without changing visible triangles, shadows or another truck',()=>{
  const make=()=>new VehicleView(new Vehicle(800,{team:0,x:55,z:10,yaw:0,type:'truck'}));
  const display=make(),course=make(),mat=sharedMat.clone();
  function inventory(model:VehicleView){
    model.root.updateMatrixWorld(true);
    const totals=new Map<string,number>();
    const lo=new Vector3(Infinity,Infinity,Infinity),hi=lo.clone().negate(),v=new Vector3();
    let draws=0;
    model.root.traverseVisible(m=>{
      if(!(m instanceof Mesh))return;
      const g=m.geometry,k=[m.castShadow,m.receiveShadow].join('/');
      totals.set(k,(totals.get(k)??0)+(g.index?.count??g.attributes.position.count));
      for(let j=0;j<g.attributes.position.count;j++){
        v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m.matrixWorld);
        lo.min(v);hi.max(v);
      }
      draws++;
    });
    return {draws,totals,bounds:[...lo.toArray(),...hi.toArray()].map(x=>x.toFixed(5))};
  }
  const before=inventory(display);
  batchDisplay(display.root,mat);
  const after=inventory(display);
  expect(after.draws).toBeLessThanOrEqual(2);
  expect(after.bounds).toEqual(before.bounds);
  expect(after.totals).toEqual(before.totals);
  expect(inventory(course)).toEqual(before);
  mat.dispose();
});
