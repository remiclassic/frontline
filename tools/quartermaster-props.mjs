// Instrument the real generators only in the review server. Capture local
// triangles before their shop placement and before district index compaction.
export function instrument(code,id){
 if(!id.endsWith('/Quartermaster.ts'))return;
 const parts=[
 ['Chest','chest(-2.983','sack(-2.847'],
 ['Open','chest(-2.693','ledger(1.841'],
 ['Pack','pack(-1.563','bedroll(-3.591'],
 ['Sack','sack(-2.847','pack(-1.563'],
 ['Bedroll','bedroll(-3.591','bedroll(-3.571'],
 ['Water','flask(-2.272','for(let j=0;j<3;j++)b(-2.795'],
 ['Ledger','ledger(2.123','scrolls(3.158'],
 ['Maps','scrolls(3.158','rope(3.502'],
 ['Rope','rope(3.502','pennon(a,kit,2.653'],
 ['Figure','const figure=','ledger(2.123'],
 ['Counter','counter(2.392','const figure='],
 ['Crate','crate(4.863','// Slate apron'],
 ['Barrel','barrel(-4.492','// Requisitions'],
 ['Provisions','counter(-2.392','chest(-2.983'],
 ['Case','chest(4.826','crate(4.863']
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
  const canvas=document.createElement('canvas');canvas.width=2200;canvas.height=1377;
  const c=canvas.getContext('2d');c.fillStyle='#202633';c.fillRect(0,0,2200,1377);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1.1,.01,100);
  const sun=new T.DirectionalLight(0xfff4dc,3.1);sun.position.set(-4,7,4);
  scene.add(sun,new T.HemisphereLight(0xe0edff,0x9995a0,1.28));
  scene.background=new T.Color(0xbac1cc);
  const mat=new T.MeshStandardMaterial({color:0xa6a6a6});
  ['Chest','Open','Pack','Sack','Bedroll','Water','Ledger','Maps','Rope','Figure','Counter','Crate','Barrel','Provisions','Case'].forEach((name,i)=>{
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

