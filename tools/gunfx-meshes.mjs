import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
const dir=process.argv[2];
const data={};
for(const file of readdirSync(dir)){
 const buf=readFileSync(dir+'/'+file);
 const root=new FBXLoader().parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
 root.updateMatrixWorld();
 root.traverse(o=>{
  if(!o.isMesh)return;
  const geo=o.geometry.applyMatrix4(o.matrixWorld).center();
  geo.computeBoundingBox();
  const {max}=geo.boundingBox;
  const scale=.5/Math.max(max.x,max.y,max.z);
  geo.scale(scale,scale,scale);
  const pack=a=>Array.from(a.array,v=>Math.round(v*10000)/10000);
  data[file.slice(3,-4)]={p:pack(geo.attributes.position),uv:geo.attributes.uv?pack(geo.attributes.uv):[]};
 });
}
console.log(Object.keys(data));
writeFileSync('public/gunfx/meshes.json',JSON.stringify(data));
