import * as T from 'three';
import { PowerArt } from '../render/PowerArt';
import { SpellEffects,fieldSpells } from '../render/SpellEffects';
import { magicRoutes } from '../render/MagicRoutes';

export const studies=[
  {name:'Scorch',preset:magicRoutes.scorch[0],seconds:1.6,description:'Flame ribbons curl upward while sparks fall away into ash.'},
  {name:'Frost',preset:magicRoutes.frost[0],seconds:2.4,description:'Ground fractures grow into ice. Scrub past 2 seconds to see it shatter.'},
  {name:'Roots',preset:magicRoutes.roots[0],seconds:2.4,description:'Thorns spiral inward, tighten and release.'},
  {name:'Mending',preset:magicRoutes.mending[0],seconds:2.4,description:'Jade and gold threads weave together and seal at the centre.'},
  {name:'Shock',preset:magicRoutes.shock[0],seconds:4,description:'Branching bolts discharge, leaving a four-second target mark.'},
  {name:'Echo',preset:magicRoutes.survey[0],seconds:3,description:'Twin blue sweeps trace each revealed contact. A full cast lasts six seconds.'},
  {name:'Bramble Ward',preset:magicRoutes.ward[2],seconds:3,description:'Thorns close around violet facets. Three simulated hits drain the shield.'},
  ...Object.values(fieldSpells).map(({name,preset,hint})=>({name,preset,seconds:3,description:hint})),
] as const;

const origin=new T.Vector3();
import { MagicPackFX, magicCatalog, magicUses } from '../render/MagicPackFX';

const display=document.querySelector<HTMLCanvasElement>('#gallery')!;
const ink=display.getContext('2d')!;
const caption=document.querySelector<HTMLOutputElement>('#count')!;
const previous=document.querySelector<HTMLButtonElement>('#previous')!;
const next=document.querySelector<HTMLButtonElement>('#next')!;
const replay=document.querySelector<HTMLButtonElement>('#replay')!;
const pause=document.querySelector<HTMLButtonElement>('#pause')!;
const familyPicker=document.querySelector<HTMLSelectElement>('#family')!;
const effectPicker=document.querySelector<HTMLSelectElement>('#effect')!;
const speed=document.querySelector<HTMLSelectElement>('#speed')!;
const lighting=document.querySelector<HTMLSelectElement>('#lighting')!;
const timeline=document.querySelector<HTMLInputElement>('#timeline')!;
const status=document.querySelector<HTMLElement>('#status')!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const cols=4,rows=3,capacity=cols*rows;
const width=display.width,height=display.height,heading=58;
const compare=document.querySelector<HTMLButtonElement>('#compare')!;
const library=document.querySelector<HTMLButtonElement>('#library')!;
const actions=document.querySelector<HTMLElement>('#actions')!;
const browse=document.querySelector<HTMLElement>('#browse')!;
const camera=new T.PerspectiveCamera(33,1,.1,40);
camera.position.set(2.2,2.6,5.4);
camera.lookAt(0,.65,0);
const stage=new T.CylinderGeometry(1.38,1.46,.20,24);
const rim=new T.TorusGeometry(1.29,.014,5,48);
const floor=new T.PlaneGeometry(70,70);
const baseMat=new T.MeshStandardMaterial({color:0x505a57,roughness:.95});
const rimMat=new T.MeshStandardMaterial({color:0xa88756,roughness:.68,metalness:.24});
const floorMat=new T.MeshStandardMaterial({color:0x243237,roughness:1});
const groundFamilies=new Set(['Magic circles','AoE effects','Character auras','Smoke effects','Magic shields','Portals']);
const families=[...new Set(magicCatalog.map(item=>item.family))];
type Item=typeof magicCatalog[number];

function makeScene(){
  const scene=new T.Scene();
  const base=new T.Mesh(stage,baseMat);
  base.position.y=-.11;
  const edge=new T.Mesh(rim,rimMat);
  edge.rotation.x=-Math.PI/2;
  edge.position.y=-.004;
  const ground=new T.Mesh(floor,floorMat);
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-.21;
  const ambient=new T.HemisphereLight(0xc8d9ea,0x776551,1.32);
  const key=new T.DirectionalLight(0xffd59a,1.33);
  key.position.set(-2,4,3);
  scene.add(base,edge,ground,ambient,key);
  return {scene,effect:new MagicPackFX(scene,1),ambient,key};
}

function start(){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(width,height);
  renderer.setClearColor(0x172025);
  renderer.setScissorTest(true);
  const cells=Array.from({length:capacity},makeScene);
  const studyArt=new PowerArt(cells[1].scene,'Gallery study',1000,160);
  const study=new SpellEffects(studyArt);
  let comparing=true,action=0;
  const buttons=studies.map(({name},i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>{action=i;show(page);};
    actions.append(button);
    return button;
  });
  for(const family of families)familyPicker.add(new Option(family,family));
  let filtered=magicCatalog,items:Item[]=[],page=0,selected='',progress=0,last=performance.now();
  let paused=reduced.matches,loopHold=0;

  function playback(){
    pause.textContent=paused?'Play':'Pause';
    pause.setAttribute('aria-label',paused?'Play animations':'Pause animations');
  }

  function selectFamily(){
    filtered=magicCatalog.filter(item=>!familyPicker.value||item.family===familyPicker.value);
    effectPicker.replaceChildren(new Option('Grid',''),...filtered.map(item=>new Option(item.name,item.name)));
    selected='';
    show(0);
  }

  function show(index:number,startTime=reduced.matches?.35:0){
    progress=startTime;
    loopHold=0;
    studyArt.clear();
    for(const cell of cells)cell.effect.clear();
    if(comparing){
      const {name,preset,description}=studies[action];
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===action)));
      const item=magicCatalog.find(entry=>entry.name===preset)!;
      items=[item,item];
      cells[0].effect.play(preset,0,groundFamilies.has(item.family)?.078:.64,0,1.05);
      camera.aspect=width/2/(height-heading);
      camera.fov=34;
      camera.updateProjectionMatrix();
      status.textContent=name+' · '+preset+' on the left. '+description;
      return;
    }
    const focus=!!selected;
    const count=focus?filtered.length:Math.ceil(filtered.length/capacity);
    page=Math.max(0,Math.min(count-1,index));
    if(focus)selected=filtered[page].name;
    effectPicker.value=selected;
    items=focus?[filtered[page]]:filtered.slice(page*capacity,(page+1)*capacity);
    caption.value=(page+1)+' / '+count;
    previous.disabled=page===0;
    next.disabled=page===count-1;
    camera.aspect=focus?width/(height-heading):(width/cols)/((height-heading)/rows);
    camera.fov=focus?28:33;
    camera.updateProjectionMatrix();
    status.textContent=focus?items[0].name+' · '+magicUses[items[0].family]:
      items.length+' in view · '+filtered.length+' effects in '+(familyPicker.value||'the gallery');
    cells.forEach(({effect},i)=>{
      const item=items[i];
      if(!item)return;
      effect.play(item.name,0,groundFamilies.has(item.family)?.078:.64,0,1.05,reduced.matches);
    });
  }

  function applyLighting(){
    const daylight=lighting.value==='daylight';
    floorMat.color.setHex(daylight?0x737c77:0x243237);
    baseMat.color.setHex(daylight?0x818679:0x505a57);
    for(const {ambient,key} of cells){
      ambient.intensity=daylight?2.25:1.32;
      key.intensity=daylight?2.2:1.33;
    }
  }

  function frame(now:number){
    const previewSeconds=comparing?studies[action].seconds:2;
    const dt=Math.min(.08,(now-last)/1000);
    last=now;
    if(!paused){
      if(progress>=1){
        loopHold+=dt;
        if(loopHold>.32){progress=0;loopHold=0;}
      }else progress=Math.min(1,progress+dt*Number(speed.value)/previewSeconds);
    }
    timeline.value=String(Math.round(progress*1000));
    const focused=!comparing&&!!selected;
    const cellWidth=comparing?width/2:focused?width:width/cols;
    const cellHeight=comparing||focused?height-heading:(height-heading)/rows;
    renderer.setScissor(0,0,width,height);
    renderer.clear();
    for(const [i] of items.entries()){
      const row=focused?0:Math.floor(i/cols),col=focused?0:i%cols;
      const x=col*cellWidth,y=height-heading-(row+1)*cellHeight;
      const {scene,effect}=cells[i];
      if(comparing&&i===1){
        studyArt.begin(camera);
        const name=studies[action].name;
        const charge=name==='Amber Barricade'?1-progress:name==='Bramble Ward'?1-Math.min(3,Math.floor(progress*3.3))/3:1;
        study.draw(name,progress*previewSeconds,origin,1,1,charge>0?1:0,charge);
        studyArt.finish();
      }
      else if(comparing)effect.sample(progress,camera,true);
      else effect.sample(progress*(reduced.matches?.42:previewSeconds),camera);
      renderer.setViewport(x,y,cellWidth,cellHeight);
      renderer.setScissor(x,y,cellWidth,cellHeight);
      renderer.render(scene,camera);
    }
    ink.fillStyle='#141c20';
    ink.fillRect(0,0,width,height);
    ink.drawImage(renderer.domElement,0,heading,width,height-heading,0,heading,width,height-heading);
    ink.fillStyle='#f1dfbc';
    ink.font='26px Georgia';
    ink.fillText(comparing?studies[action].name:focused?items[0].name:'Frontline · Magic Effects',22,37);
    ink.font='15px system-ui';
    ink.fillStyle='#c8ab81';
    const descriptor=comparing?(progress*previewSeconds).toFixed(2)+' / '+previewSeconds.toFixed(2)+' s':focused?magicUses[items[0].family]:magicCatalog.length+' effects · Select one for a closer look';
    ink.textAlign='right';
    ink.fillText(descriptor,width-22,36);
    ink.textAlign='left';
    if(!focused)items.forEach((item,index)=>{
      const x=index%cols*cellWidth,y=heading+Math.floor(index/cols)*cellHeight;
      ink.strokeStyle='#526162';
      ink.strokeRect(x+.5,y+.5,cellWidth-1,cellHeight-1);
      ink.fillStyle='#141c20';
      ink.fillRect(x+1,y+cellHeight-32,cellWidth-2,31);
      ink.fillStyle='#f1dfbc';
      ink.font='600 16px system-ui';
      const label=comparing?(index?'Combat · '+studies[action].name:'Preset · '+item.name):item.name;
      ink.fillText(label,x+13,y+cellHeight-11,cellWidth-26);
    });
    requestAnimationFrame(frame);
  }

  function switchView(pair:boolean){
    comparing=pair;
    compare.setAttribute('aria-pressed',String(pair));
    library.setAttribute('aria-pressed',String(!pair));
    actions.hidden=!pair;
    browse.hidden=pair;
    show(page);
  }
  compare.onclick=()=>switchView(true);
  library.onclick=()=>switchView(false);
  previous.onclick=()=>show(page-1);
  next.onclick=()=>show(page+1);
  familyPicker.onchange=selectFamily;
  effectPicker.onchange=()=>{
    selected=effectPicker.value;
    show(selected?filtered.findIndex(item=>item.name===selected):0);
  };
  replay.onclick=()=>{progress=0;loopHold=0;paused=false;playback();};
  pause.onclick=()=>{paused=!paused;playback();};
  lighting.onchange=applyLighting;
  timeline.oninput=()=>{
    paused=true;
    progress=Number(timeline.value)/1000;
    loopHold=0;
    playback();
  };
  reduced.addEventListener('change',()=>{paused=reduced.matches;playback();show(page);});
  selectFamily();
  playback();
  requestAnimationFrame(frame);
}

try{start();}
catch{status.textContent='The gallery needs WebGL 2. Enable hardware acceleration and reload.';}
