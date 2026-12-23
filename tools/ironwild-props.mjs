// Instrument the real generators only in the review server. Capture local
// triangles before their shop placement and before district index compaction.
export function instrument(code,id){
 const bench=id.endsWith('/BenchArt.ts');
 if(!bench&&!id.endsWith('/Ironwild.ts'))return;
 const parts=bench?[
 ['Bench','workbench(a,true);','kiln(a);'],
 ['Forge','kiln(a);','anvil(a);'],
 ['Anvil','anvil(a);','// Copper']
 ]:[
 ['Lantern','hangingLamp(-2.18','rod(-2.18'],
 ['Crate','crate(-4,.06','crate(-3.51'],
 ['Barrel','barrel(4.486','// Store against'],
 ['Armor','armor(3.32','armor(4.19'],
 ['Shield','shield(2.931','const fittings='],
 ['Rack','// Polearms','// Rear weapons'],
 ['Pulley','pulley(6.882','pulley(3.76']
 ];
 for(const [name,start,end] of parts){
   const i=code.indexOf(start),j=code.indexOf(end,i);
   if(i<0||j<0)throw Error('Unknown prop '+name);
   code=code.slice(0,i)+'const start'+name+'=a.pos.length;'+code.slice(i,j)+
    ';((globalThis as any).__props??={}).'+name+'=a.pos.slice(start'+name+');'+code.slice(j);
 }
 return code;
}
export async function propSheet(page,out,pass){
 const data=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const r=new T.WebGLRenderer({antialias:true});
  r.setSize(440,400);
  const canvas=document.createElement('canvas');canvas.width=2200;canvas.height=918;
  const c=canvas.getContext('2d');c.fillStyle='#202633';c.fillRect(0,0,2200,918);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1.1,.01,100);
  const sun=new T.DirectionalLight(0xfff4dc,3.1);sun.position.set(-4,7,4);
  scene.add(sun,new T.HemisphereLight(0xe0edff,0x9995a0,1.28));
  scene.background=new T.Color(0xbac1cc);
  const mat=new T.MeshStandardMaterial({color:0xa6a6a6});
  ['Anvil','Forge','Bench','Rack','Armor','Lantern','Barrel','Crate','Pulley','Shield'].forEach((name,i)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(window.__props[name],3));
    g.computeVertexNormals();g.center();g.computeBoundingBox();
    const size=g.boundingBox.getSize(new T.Vector3());
    const m=new T.Mesh(g,mat);scene.add(m);
    cam.position.set(.46,.31,1).normalize().multiplyScalar(Math.max(size.x,size.y,size.z)*2.24);
    cam.lookAt(0,0,0);r.render(scene,cam);
    const x=i%5*440,y=Math.floor(i/5)*459;
    c.drawImage(r.domElement,x+2,y,436,400);
    c.fillStyle='#fff2d7';c.font='600 23px Segoe UI';c.fillText(name,x+24,y+436);
    scene.remove(m);g.dispose();
  });
  r.dispose();return canvas.toDataURL().split(',')[1];
 });
 const {writeFileSync}=await import('node:fs');
 writeFileSync(out+'/'+pass+'-props.png',Buffer.from(data,'base64'));
}
