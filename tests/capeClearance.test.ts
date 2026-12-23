import { expect, it } from 'vitest';
import { Box3, Mesh, Ray, Triangle, Vector3 } from 'three/webgpu';
import { MotionStudy } from '../src/dev/MotionStudy';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { characterKit } from '../src/render/creatures/Species';
import { rowan } from '../src/warcamp/Rowan';
import { CampRig } from '../src/warcamp/CampActor';

// Check the triangles sent to the renderer. A wide panel can cross a tail
// between vertices even when all the corners clear the fur.
function faces(mesh:Mesh) {
  const {index,attributes:{position}}=mesh.geometry;
  const point=(i:number)=>new Vector3().fromBufferAttribute(position,index?index.getX(i):i)
    .applyMatrix4(mesh.matrixWorld);
  const result=[];
  for(let i=0;i<(index?.count??position.count);i+=3){
    const tri=new Triangle(point(i),point(i+1),point(i+2));
    const box=new Box3().setFromPoints([tri.a,tri.b,tri.c]);
    result.push({tri,box});
  }
  return result;
}

const ray=new Ray(), hit=new Vector3();
function pierces(a:Vector3,b:Vector3,face:Triangle) {
  ray.origin.copy(a);
  ray.direction.subVectors(b,a);
  const length=ray.direction.length();
  if(length<1e-6)return false;
  ray.direction.normalize();
  if(!ray.intersectTriangle(face.a,face.b,face.c,false,hit))return false;
  const distance=hit.distanceTo(a);
  return distance>1e-6&&distance<length-1e-6;
}

function crosses(a:Triangle,b:Triangle) {
  return pierces(a.a,a.b,b)||pierces(a.b,a.c,b)||pierces(a.c,a.a,b);
}

function intersects(panel:Mesh,tail:ReturnType<typeof faces>){
  return faces(panel).some(a=>tail.some(b=>a.box.intersectsBox(b.box)&&
    (crosses(a.tri,b.tri)||crosses(b.tri,a.tri))));
}

it.each([0,1] as const)('keeps the cape and yoke clear of moving tails at detail %i',lod=>{
  // Snapshot the loaded stride, side step, high curl and trailing tuft.
  for(const [id,travel,frame,action='none'] of [
    ['fox','sprint stop',13],['fox','strafe right',38],
    ['squirrel','sprint stop',47],['squirrel','strafe left',75],
    ['rowan','jump',46],['rowan','reverse',30],
    ['fox','crawl',32],['fox','idle',33,'drive'],
    ['squirrel','idle',100,'gunner'],['owl','idle',54,'revive'],
    ['squirrel','swim',7],['rowan','prone',3],
  ] as const){
    const study=new MotionStudy(id,travel,action,'rifle'),s=study.soldier;
    const rig=id==='rowan'?new CharacterRig(s,null,'nwc',false,rowan.frame,rowan.kit):
      new CharacterRig(s,null,'nwc',false,id);
    if(id==='rowan')rig.motionStyle='lion';
    try{
      rig.setLod(lod);
      study.frame.medium=!!lod;
      for(let i=0;i<=frame;i++){
        study.step(1/30);
        rig.root.position.copy(s.pos);
        rig.root.rotation.y=s.yaw;
        rig.update(s,study.frame);
      }
      rig.root.updateMatrixWorld(true);
      const kit=id==='rowan'?rowan.kit(lod):characterKit(id,lod);
      const tail=kit.tail.flatMap(g=>faces(rig.root.getObjectByProperty('geometry',g) as Mesh));
      const yoke=rig.root.getObjectByProperty('geometry',kit.cape[0])!;
      const cloth:Mesh[]=[];
      yoke.traverseVisible(part=>{if(part instanceof Mesh)cloth.push(part);});
      expect(cloth.length).toBeGreaterThan(1);
      for(const panel of cloth){
        expect.soft(intersects(panel,tail),id+' '+travel+' '+action+' '+(panel===yoke?'yoke':'train')).toBe(false);
      }
    }finally{
      rig.disposeCape();
    }
  }
});

it('clears the camp mantle after the landing pose shifts the brush',()=>{
  const study=new MotionStudy('fox','jump','unarmed','rifle');
  const {soldier:s,frame}=study;
  const rig=new CampRig(s,null,true);
  try{
    for(let i=0;i<=45;i++){
      study.step(1/30);
      rig.root.position.copy(s.pos);
      rig.root.rotation.y=s.yaw;
      rig.update(s,frame,true);
      rig.relax(s,frame.t,frame.dt,frame.move,'idle',false,false,frame.ground);
    }
    rig.root.updateMatrixWorld(true);
    const tail=characterKit('fox',0).tail.flatMap(g=>faces(rig.root.getObjectByProperty('geometry',g) as Mesh));
    expect(intersects(rig.root.getObjectByName('Crown mantle') as Mesh,tail)).toBe(false);
  }finally{
    rig.dispose();
  }
});
