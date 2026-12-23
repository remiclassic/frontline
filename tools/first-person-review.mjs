// node tools/first-person-review.mjs path/to/start [path/to/revision]
// Both trees need src/ and viewmodel.html with access to project dependencies.
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.phase8-tools')]}));
const [before,after='.']=process.argv.slice(2);
if(!before)throw Error('Provide the starting source directory for the left-hand view.');
const out=resolve('docs/animation/dec14'),work=resolve('node_modules/.first-person-review');
for(const path of [out,work])mkdirSync(path,{recursive:true});
const shots=[
  ['owl','stormwing','inspect',0,1,1,'Wisp    /    Stormwing inspection'],
  ['badger','lmg','reload-empty',0,1,1,'Bramble    /    Empty reload'],
  ['badger','lmg','reload-empty',.57,.95,.5,'Bramble    /    Contact and release'],
  ['otter','sabre','inspect',0,1,1,'Rivet    /    Royal Sabre inspection'],
  ['rabbit','sabre','fire',.11,.39,.25,'Clover    /    Royal Sabre swing'],
];
const browser=await chromium.launch({channel:'chrome',headless:true});
async function capture(root,pass){
  const server=await createServer({root:resolve(root),configFile:false,publicDir:false,
    cacheDir:resolve(work,'vite-'+pass),optimizeDeps:{entries:['viewmodel.html']},
    server:{host:'127.0.0.1',port:5347,hmr:false,watch:null,fs:{allow:[process.cwd(),resolve(root)]}}});
  const page=await browser.newPage({viewport:{width:720,height:450}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e);console.error(e.message);});
  try{
    await server.listen();
    await page.goto(server.resolvedUrls.local[0]+'viewmodel.html?capture&paused&webgl');
    await page.waitForFunction(()=>window.studio,null,{timeout:60000});
    let frame=0;
    const stops=[];
    for(const shot of shots){
      const images=await page.evaluate(([species,item,clip,from,to,speed])=>{
        const {demo,draw,renderer}=window.studio;
        demo.select(species,item,clip);
        demo.seek(from);
        const frames=Math.round(demo.duration*(to-from)*30/speed);
        const images=[];
        for(let i=0;i<frames;i++){
          draw();
          images.push(renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]);
          // A 60 Hz simulation at normal speed, denser samples on slow playback.
          demo.tick(speed/60);demo.tick(speed/60);
        }
        return images;
      },shot);
      for(const data of images){
        const name=pass+'-'+String(frame++).padStart(4,'0')+'.jpg';
        writeFileSync(resolve(work,name),Buffer.from(data,'base64'));
      }
      stops.push(frame);
      console.log(pass,shot[1],shot[2],images.length);
    }
    if(errors.length)throw errors[0];
    return stops;
  }finally{await page.close();await server.close();}
}
try{
  const stops=await capture(before,'before'),revision=await capture(after,'after');
  if(stops.some((n,i)=>n!==revision[i]))throw Error('Frame count changed between passes.');
  const font=process.platform==='win32'?"fontfile='C\\:/Windows/Fonts/segoeuib.ttf'":'font=Sans';
  function label(value,x,y,size,color,enable='1'){
    return 'drawtext='+font+":text='"+value+"':x="+x+':y='+y+':fontsize='+size+':fontcolor=0x'+color+":enable='"+enable+"'";
  }
  const overlays=['hstack=shortest=1,pad=1440:570:0:60:color=0x102326',
    label('BEFORE',26,17,22,'eac490'),label('AFTER',746,17,22,'94e2bd'),
    label('FRONTLINE     /     FIRST PERSON',1105,19,18,'bcd0cc')];
  shots.forEach((shot,i)=>{
    const when='between(n,'+(stops[i-1]??0)+','+(stops[i]-1)+')';
    overlays.push(label(shot[6],26,526,21,'faf1de',when),label(shot[5]+'x    /    30 FPS',1246,527,18,'bcd0cc',when));
  });
  execFileSync('ffmpeg',['-v','error','-nostdin','-y',
    ...['before','after'].flatMap(pass=>['-framerate','30','-i',resolve(work,pass+'-%04d.jpg')]),
    '-frames:v',String(stops.at(-1)),'-filter_complex',overlays.join(','),'-an','-pix_fmt','yuv420p',
    '-c:v','libx264','-crf','16','-movflags','+faststart',resolve(out,'first-person.mp4')],{stdio:'inherit'});
}finally{await browser.close();}
