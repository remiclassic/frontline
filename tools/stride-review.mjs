// node tools/stride-review.mjs path/to/unedited-tree
// Each tree needs src, tsconfig.json, and access to project dependencies.
// Both sides run the same controlled inputs, camera and timestep.
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const source=process.argv[2];
if(!source)throw Error('Supply the project root for the starting build');
const work=resolve('node_modules/.stride-review'),out=resolve('docs/animation/dec14');
for(const folder of [work,out])mkdirSync(folder,{recursive:true});
const shots=[
  {id:'fox',label:'Hawthorn    /    Sprint',speed:7.4},
  {id:'squirrel',label:'Acorn    /    Stair ascent',speed:1.4,rise:.36},
  {id:'rabbit',label:'Clover    /    Lateral step',speed:1.6,side:true},
];

// A small neutral stage. Only the world transforms come from this harness.
// All the joints, the gait clock and the rendered outfits come from the game.
async function scene(T,CharacterRig,characterLabel,Soldier) {
  const canvas=document.createElement('canvas');
  document.body.append(canvas);
  const renderer=new T.WebGPURenderer({canvas,antialias:true,forceWebGL:true});
  await renderer.init();
  renderer.setSize(718,690);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(31,718/690,.02,80);
  scene.background=new T.Color(0x1b353a);
  scene.fog=new T.FogExp2(0x1b353a,.084);
  const sun=new T.DirectionalLight(0xffede0,3.42);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-2.8,right:2.8,top:2.8,bottom:-2.8,near:.1,far:20});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.012;sun.shadow.bias=-.0006;
  const rim=new T.DirectionalLight(0xffcc8c,2.14);
  rim.position.set(-2,2,3);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xdffaff,0xffdec3,1.82));
  const floor=new T.Group();
  scene.add(floor);
  const cube=new T.BoxGeometry();
  const paints=new Map();
  function tile(x,y,z,w,h,d,color) {
    if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,roughness:.9}));
    const part=new T.Mesh(cube,paints.get(color));
    part.receiveShadow=true;
    part.scale.set(w,h,d);part.position.set(x,y,z);
    floor.add(part);
  }
  window.capture=({id,speed,rise=0,side=false})=>{
    floor.clear();
    if(rise)for(let i=-8;i<24;i++){
      tile(0,i*rise-.19,-i*.46,4,.38,.46,i%2?0x496d6c:0x3b5d61);
      tile(0,i*rise-.014,-i*.46+.223,4,.025,.017,0xa49b77);
    }else{
      tile(0,-.05,0,80,.1,80,0x426364);
      const grid=new T.GridHelper(80,160,0x798f87,0x73938e);
      grid.position.y=.002;
      floor.add(grid);
    }
    const ground=(_,z)=>Math.floor((-z+.23)/.46)*rise;
    const s=new Soldier(3,id,0,characterLabel(id).cls);
    s.state='alive';s.sprinting=speed>6;
    const rig=new CharacterRig(s,null,'nwc',false,id);
    scene.add(rig.root);
    const dt=1/120;
    const frame={dt,t:0,move:Math.min(1,speed/3.4),prone:0,lie:0,crouch:0,reviving:false,kick:0,ground};
    function step() {
      s.gait.begin(s);
      if(side)s.pos.x+=speed*dt;else s.pos.z-=speed*dt;
      s.pos.y=ground(s.pos.x,s.pos.z);
      s.speed=speed;s.gait.finish(s,dt);
      frame.t+=dt;
      rig.root.position.copy(s.pos);
      rig.update(s,frame);
    }
    for(let i=0;i<60;i++)step();
    const images=[];
    for(let n=0;n<132;n++){
      const close=n>=60;
      for(let j=0;j<(close?1:4);j++)step();
      const {x,z}=s.pos;
      const target=sun.target.position;
      target.set(x,-z*rise/.46+(close?(rise?.50:.42):.96),z);
      sun.position.set(4,7,-4).add(target);
      const distance=close?(rise?2.85:2.46):4.6;
      camera.position.set(side?.08:1,rise?.165:.16,side?-1:rise?.18:-.16).normalize().multiplyScalar(distance).add(target);
      camera.lookAt(target);
      // Off the requestAnimationFrame loop, advance the Three node clock
      // explicitly before evaluating shadows and GPU skinning.
      renderer._nodes?.nodeFrame?.update?.();
      renderer.render(scene,camera);
      images.push(canvas.toDataURL('image/jpeg',.97).split(',')[1]);
    }
    scene.remove(rig.root);rig.disposeCape();
    return images;
  };
}
const entry=`
  import * as T from 'three/webgpu';
  import {CharacterRig} from '/src/render/creatures/CharacterRig.ts';
  import {characterLabel} from '/src/render/creatures/Species.ts';
  import {Soldier} from '/src/sim/Soldier.ts';
  (${scene.toString()})(T,CharacterRig,characterLabel,Soldier);
`;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  for(const [tag,root] of [['before',source],['after','.']]){
    const folder=resolve(root);
    const server=await createServer({
      root:folder,configFile:false,publicDir:false,cacheDir:resolve(work,tag+'-cache'),
      server:{host:'127.0.0.1',port:5254,watch:null,hmr:false,fs:{allow:[process.cwd(),folder]}},
      optimizeDeps:{include:['three/webgpu','three/tsl','three/addons/utils/BufferGeometryUtils.js'],entries:[]},
      plugins:[{name:'stride-stage',configureServer(s){
        s.middlewares.use('/stride.html',async(_,res)=>{
          res.setHeader('Content-Type','text/html');
          res.end(await s.transformIndexHtml('/stride.html','<link rel="icon" href="data:,"><script type="module">'+entry+'</script>'));
        });
      }}],
    });
    const page=await browser.newPage();
    page.on('pageerror',e=>console.error(e.message));
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,250));});
    try{
      await server.listen();
      await page.goto(server.resolvedUrls.local[0]+'stride.html');
      await page.waitForFunction(()=>!!window.capture,null,{timeout:60000});
      let frame=0;
      for(const shot of shots){
        const images=await page.evaluate(q=>window.capture(q),shot);
        for(const data of images)writeFileSync(resolve(work,tag+'-'+String(frame++).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));
        console.log(tag,shot.id,frame);
      }
    }finally{await page.close();await server.close();}
  }
}finally{await browser.close();}

const font=process.platform==='win32'?"fontfile='C\\:/Windows/Fonts/segoeuib.ttf'":'font=Sans';
const label=(text,x,y,color,size,enable='1')=>'drawtext='+font+":text='"+text+"':x="+x+':y='+y+':fontcolor=0x'+color+':fontsize='+size+":enable='"+enable+"'";
execFileSync('ffmpeg',['-y','-nostdin','-v','error',
  ...['before','after'].flatMap(tag=>['-framerate','30','-i',resolve(work,tag+'-%04d.jpg')]),
  '-filter_complex',[
    '[0:v]pad=722:690:0:0:color=0x102326[left];[left][1:v]hstack=shortest=1,pad=1440:810:0:60:color=0x102326',
    label('BEFORE',26,16,'eac490',22),label('AFTER',748,16,'94e2bd',22),
    ...shots.map((shot,i)=>label(shot.label,26,766,'faf1de',22,'between(n,'+i*132+','+(i*132+131)+')')),
    label('NORMAL SPEED',1240,768,'bcd0cc',18,'lt(mod(n,132),60)'),
    label('QUARTER SPEED',1240,768,'94e2bd',18,'gte(mod(n,132),60)'),
  ].join(','),'-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',resolve(out,'stride.mp4')],{stdio:'inherit'});
