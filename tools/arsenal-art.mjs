// Development-only contact sheets and the Armory card atlas. Run from the project root.
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync, readFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const pilot=['rifle','minnow','rosehip','bluejay','winterblade','starfall','stormwing'];
const args=process.argv.slice(2),all=args.includes('--all'), gpu=args.includes('--gpu'), before=args.includes('--before');
const out='node_modules/.arsenal-review/'+(before?'before':gpu?'gpu':'after');
mkdirSync(out,{recursive:true});
const server=await createServer({configFile:false,cacheDir:'node_modules/.vite-art'+(before?'-before':''),logLevel:'error',
  plugins:[{name:'art-proof',enforce:'pre',resolveId(id){if(id==='/art-three.js') return id},load(id){
    if(id==='/art-three.js')return "export * from 'three/webgpu'";
    const old=resolve('node_modules/.arsenal-restore/before',id.slice(process.cwd().length+1));
    if(before&&id.includes('/src/')&&existsSync(old))return readFileSync(old,'utf8');
  },configureServer(s){s.middlewares.use((req,res,next)=>{
    if(req.url!=='/proof')return next();
    res.setHeader('content-type','text/html');res.end('<!doctype html><title>Art proof</title>');
  })}}],server:{host:'127.0.0.1',port:5568,watch:null,hmr:false}});
await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-unsafe-webgpu']});
try{
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e.stack));
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,650))});
  await page.goto(server.resolvedUrls.local[0]+'proof');
  const ids=await page.evaluate(async ({gpu,pilot,all})=>{
    const {Preview}=await import('/src/dev/ViewmodelPreview.ts');
    const {arsenal}=await import('/src/core/Arsenal.ts');
    const T=await import('/art-three.js');
    const renderer=new T.WebGPURenderer({antialias:true,alpha:true,forceWebGL:!gpu});
    await renderer.init();renderer.toneMapping=T.ACESFilmicToneMapping;
    const d=new Preview(),vm=d.model,layer=vm.layer;
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,10);
    for(const l of [layer.key,layer.rim,layer.sky])scene.add(l.clone());
    const fill=new T.DirectionalLight(0xcdefff,1.6);fill.position.set(1,1,3);scene.add(fill);
    scene.add(new T.HemisphereLight(0xfdebd3,0xd4cdc5,1.35));
    function draw(id,mode,width,height){
      const fp=mode==='hand', flat=mode==='side'||mode==='atlas';
      renderer.setSize(width,height,false);
      renderer.setClearColor(0x203331,mode==='atlas'?0:1);
      if(fp){
        d.camera.aspect=width/height;
        d.select('badger',id,'idle');d.seek(.32);
        renderer.render(layer.scene,layer.camera);
      }else{
        const model=vm.modelFor(id);
        const p=model.mesh.clone();p.visible=true;
        if(model.melee)p.rotation.x=-Math.PI/2;
        const pivot=new T.Group();pivot.add(p);
        pivot.rotation.y=flat?-Math.PI/2:-1.19;
        pivot.rotation.x=flat?0:.22;
        const bounds=new T.Box3().setFromObject(pivot,true);
        const size=bounds.getSize(new T.Vector3()),aspect=width/height;
        const radius=Math.max(size.x/aspect,size.y)*.54;
        pivot.position.sub(bounds.getCenter(new T.Vector3()));
        cam.position.z=4;cam.left=-radius*aspect;cam.right=radius*aspect;
        cam.top=radius;cam.bottom=-radius;cam.updateProjectionMatrix();
        scene.add(pivot);renderer.render(scene,cam);scene.remove(pivot);
      }
      return renderer.domElement;
    }
    const list=all?arsenal.map(a=>a.id).concat(['emberwake','shatterbell','grenade']):pilot;
    window.proof=(mode,ids,w,h,cols)=>{
      const canvas=document.createElement('canvas');canvas.width=w*cols;canvas.height=h*Math.ceil(ids.length/cols);
      const ctx=canvas.getContext('2d');
      for(const [i,id] of ids.entries()){
        const x=i%cols*w,y=Math.floor(i/cols)*h;
        ctx.drawImage(draw(id,mode,w,h),x,y);
        if(mode!=='atlas'){ctx.fillStyle='#ffdda0';ctx.font='14px Georgia';ctx.fillText(id,x+12,y+20)}
      }
      return canvas.toDataURL('image/webp',.92);
    };
    return {list,gpu:!!renderer.backend.isWebGPUBackend};
  },{pilot,gpu,all});
  console.log('GPU',ids.gpu,'models',ids.list.length);
  async function capture(mode,items,w,h,cols,file){
    const data=await page.evaluate(a=>window.proof(...a),[mode,items,w,h,cols]);
    writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));
  }
  if(all&&args.includes('--atlas'))await capture('atlas',ids.list.slice(0,98),288,112,10,'src/ui/arsenalProfiles.webp');
  for(const mode of ['studio','side','hand']){
    const n=all?16:8;
    for(let i=0;i<ids.list.length;i+=n)
      await capture(mode,ids.list.slice(i,i+n),all?372:620,all?215:315,all?4:2,out+'/'+mode+i+'.webp');
  }
  console.log(out);
}finally{await browser.close();await server.close()}
