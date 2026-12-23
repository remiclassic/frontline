// Optional local review export. Requires FFmpeg with animated WebP and drawtext.
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const source=resolve('docs/animation');
const temp=resolve('node_modules/.animation-reel');
mkdirSync(temp,{recursive:true});
const before='BEFORE',after='AFTER';
const scenes=[
  ['pace','Walk, run, sprint and stop','Side view of the same input sequence'],
  ['turn','Strafe and pivot','Left, right, brake and turn in place'],
  ['grade','Up and down a slope','Ground sampled at the heel, toe and edges'],
  ['oakheart','Oakheart stairs','Eight risers in each direction'],
  ['movement','Change stance and jump','Diagonal, reverse, crouch, crawl, rise and land'],
  ['first','First-person movement','Walk, run, sprint and stop'],
  ['squad','Squad movement','Player and AI at the same rally point'],
  ['switch','Equipment change'],['ladder','Ladder traversal'],['vault','Vault and land'],
  ['swim','Swimming'],['carry','Drag, lift and carry'],['aid','Treatment and recovery'],['sidecar','Ride, exit and board']
];
const bold='f0ede2',gold='e4b974',green='80e3b3',stone='bacac6';
function title(t,x,y,size,color=bold,heavy=true){
  const font=process.platform==='win32'?"fontfile='C\\:/Windows/Fonts/segoeui"+(heavy?'b':'')+".ttf'":'font=Sans';
  return 'drawtext='+font+":text='"+t+"':fontcolor=0x"+color+':x='+x+':y='+y+':fontsize='+size;
}
const ff=(...a)=>execFileSync('ffmpeg',['-v','error','-nostdin','-y',...a],{cwd:temp,stdio:'inherit'});
const files=[];
for(const [idx,[shot,name,subtitle]] of scenes.entries()){
  const paths=['before','after'].flatMap(p=>['-i',resolve(source,subtitle?p+'/'+shot+'.webp':'actions/'+p+'-'+shot+'.webp')]);
  const file=shot+'.mp4';
  const graph=[
    subtitle?'[0:v][1:v]hstack=shortest=1,pad=1280:720:0:185:color=0x111f22':
      '[0:v]scale=992:280[a];[1:v]scale=992:280[b];[a][b]vstack=shortest=1,pad=1280:720:145:130:color=0x111f22',
    title('FRONTLINE    /    WOODLAND REALMS',36,22,15,gold),
    title(name,34,51,36),title(String(idx+1).padStart(2,'0')+'   /   '+scenes.length,1144,38,21,stone),
    ...(subtitle?
      [title(before,36,138,20,stone),title(after,673,138,20,green),
        title(subtitle,36,591,25,bold,false),title('Same controls and simulation clock     /     30 simulation steps per second',36,645,17,stone,false)]:
      [title('FIRST PERSON',145,100,15,stone),title('THIRD PERSON',641,100,15,stone),
        title(before,33,256,19,stone),title(after,33,536,19,green)]),
    'fps=30,format=yuv420p[out]'
  ].join(',');
  ff(...paths,'-filter_complex_threads','2','-filter_complex',graph,'-map','[out]','-an','-c:v','libx264','-threads','3','-crf','18','-preset','veryfast',file);
  files.push("file '"+file+"'");
  if(process.env.ANIM_PREVIEW)break;
}
writeFileSync(resolve(temp,'review.txt'),files.join('\n')+'\n');
ff('-f','concat','-i','review.txt','-c','copy','-movflags','+faststart',process.env.ANIM_PREVIEW?'preview.mp4':resolve(source,'compare.mp4'));
