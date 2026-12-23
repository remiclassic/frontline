// Instrument the real generators only in the review server. Capture local
// triangles before their shop placement and before district index compaction.
export function instrument(code,id){
 if(!id.endsWith('/Acorn.ts'))return;
 const parts=[
 ['Tankard', 'mug(-1.096', 'candle(-.689'],
 ['Mug', 'mug(-.844', 'mug(.862'],
 ['Barrel', 'barrel(-4.218', 'chest(1.528'],
 ['Jug', 'bottle(-.426', 'candle(0'],
 ['Bottle', 'bottle(1.164', 'mug(-1.096'],
 ['Tray', 'dish(.668', 'spoon(-.151'],
 ['Platter', 'dish(.456', 'mug(-.844'],
 ['Candle', 'candle(-.689', 'dish(.668'],
 ['Lantern', 'hangingLamp(0,0,0', 'place(lamp'],
 ['Logs', 'basket(-4.269', 'pot(-3.838'],
 ['Chest', 'chest(1.528', 'for(const s of sides){'],
 ['Leaves', 'for(const s of sides)leaf', 'place(foliage'],
 ['Acorn', 'motif(0,5.511', 'for(const t of sides){'],
 ['Spoon', 'spoon(-.151', 'for(const s of sides){'],
 ['Fruit', 'basket(5.61', 'for(let j=-5'],
 ['Pot', 'pot(-3.838', 'place(fireStart'],
 ['Bench', 'table();', 'dish(.456'],
 ['Sack', 'sack(-5.062', 'crate(5.61'],
 ['Crate', 'crate(5.61', 'basket(5.61'],
 ['Bar', 'b(0,.566,-7.14', 'tier(counter'],
 ['Roof','acornRoof(kit);','const cross='],
 ['Crosswing','crossRoof(kit);','place(cross'],
 ['Sign','b(0,3.847,-.117','const awning='],
 ['Awning','canopy(a,kit,11','place(awning'],
 ['Chandelier','const wheel=','tier(wheel']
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
  const canvas=document.createElement('canvas');canvas.width=2200;canvas.height=2295;
  const c=canvas.getContext('2d');c.fillStyle='#202633';c.fillRect(0,0,2200,2295);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1.1,.01,100);
  const sun=new T.DirectionalLight(0xfff4dc,3.1);sun.position.set(-4,7,4);
  scene.add(sun,new T.HemisphereLight(0xe0edff,0x9995a0,1.28));
  scene.background=new T.Color(0xbac1cc);
  const mat=new T.MeshStandardMaterial({color:0xa6a6a6});
 ['Tankard', 'Mug', 'Barrel', 'Jug', 'Bottle', 'Tray', 'Platter', 'Candle', 'Lantern', 'Logs', 'Chest', 'Leaves', 'Acorn', 'Spoon', 'Fruit', 'Pot', 'Bench', 'Sack', 'Crate', 'Bar', 'Roof', 'Crosswing', 'Sign', 'Awning', 'Chandelier'].forEach((name,i)=>{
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

