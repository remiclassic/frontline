import {it,expect} from 'vitest';
import {BoxGeometry,Group,Mesh,Vector3} from 'three/webgpu';
import {Culler} from '../src/render/Culler';
import {SceneryBatch} from '../src/render/SceneryBatch';

it('restores the destination on the frame of a camera cut and preserves scripted state',()=>{
  const c=new Culler(),scene=new Group(),gate=new Mesh(new BoxGeometry()),tower=new Mesh(new BoxGeometry());
  tower.position.x=900;gate.visible=false;gate.userData.scriptedVisibility=true;
  scene.add(gate,tower);
  c.update(.016,new Vector3(),scene,[],true,110);
  expect(tower.visible).toBe(false);expect(gate.visible).toBe(false);
  c.update(.016,new Vector3(902,0,0),scene,[],true,110);
  expect(tower.visible).toBe(true);expect(gate.visible).toBe(false);
  c.showAll(scene,[],true);
  expect(gate.visible).toBe(false);
});

it('dressed masonry keeps every face outward and preserves the flat collision envelope',()=>{
  const acc=new SceneryBatch(false,true);
  acc.box(0,0,0,2,4,1,0xffddaa);
  expect(acc.vertexCount).toBe(44*3);
  for(let i=0;i<acc.pos.length;i+=3){
    const v=new Vector3().fromArray(acc.pos,i),n=new Vector3().fromArray(acc.nor,i);
    expect(v.dot(n)).toBeGreaterThan(0);
    expect(Math.max(Math.abs(v.x),Math.abs(v.y)/2,Math.abs(v.z)*2)).toBeCloseTo(1);
  }
  const other=new SceneryBatch();
  other.box(0,0,0,2,4,1,0xffddaa);
  expect(other.vertexCount).toBe(36);
});
