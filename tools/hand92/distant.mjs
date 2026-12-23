// Offline derivation for the G0 crowd profile only. Preserve the wrist rim
// and charge collapses that cross the skinning gradients of each joint.
import {readFileSync,writeFileSync} from 'node:fs';
import {MeshoptSimplifier as opt} from 'meshoptimizer';
await opt.ready;
const path='tmp/h92/hand.json';
const src=JSON.parse(readFileSync(path));
const weights=new Float32Array(src.p.length*16);
src.idx.forEach((bones,i)=>bones.forEach((b,k)=>weights[i*16+b]=src.weights[i][k]));
const [indices,error]=opt.simplifyWithAttributes(new Uint32Array(src.faces.flat()),new Float32Array(src.p.flat()),3,
  weights,16,Array(16).fill(.04),null,540*3,.05,['LockBorder','Regularize']);
src.distant=Array.from(indices);
console.log('G0',indices.length/3,'triangles',new Set(indices).size,'vertices',error,'relative error');
writeFileSync(path,JSON.stringify(src));
