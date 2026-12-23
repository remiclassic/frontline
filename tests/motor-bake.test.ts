import {test,vi} from 'vitest';
import {writeFileSync} from 'node:fs';
import {Scene, type Mesh} from 'three/webgpu';
import {motorGarage} from '../src/warcamp/MotorGarage';
import type {Workshop} from '../src/warcamp/Settlement';

vi.mock('../src/warcamp/MotorRanges',()=>({garageRanges(mesh:Mesh,skyline:number){mesh.geometry.userData.skyline=skyline}}));
// Opt-in input to the offline visibility compiler. No campaign or renderer.
test.skipIf(!process.env.GARAGE_BAKE)('extract garage positions in source triangle order',()=>{
  const scenery=new Scene();
  motorGarage({world:{scenery},paths:[],col:{addBox(){}},frame:()=>({y0:4,w:(x:number,z:number)=>[38-x,13-z]})} as unknown as Workshop,()=>{});
  const g=(scenery.getObjectByName('Motor Pool') as Mesh).geometry;
  const ranges=[g.userData.skyline,...g.userData.ranges];
  const p=g.attributes.position,xyz=new Float32Array(3*ranges[3]);
  for(let j=0;j<ranges[3];j++){
    const i=g.index!.getX(j);
    xyz[3*j]=p.getX(i);xyz[3*j+1]=p.getY(i);xyz[3*j+2]=p.getZ(i);
  }
  writeFileSync('node_modules/.garage-positions',xyz);
  writeFileSync('node_modules/.garage-ranges',JSON.stringify(ranges));
  console.log(ranges,p.count);
});
