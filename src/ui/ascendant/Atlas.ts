import type { WebGPURenderer } from 'three/webgpu';
import { places, warcamp, type AtlasPlace, type GuidePlace } from './places';
import { Globe, type CampView } from '../../render/ascendant/Globe';
import { lerp, smoothstep } from '../../core/math';
import { bounds, home, scale, type Point } from './view';
import './atlas.css';
import {destination,destinations,regionalSites} from '../../render/ascendant/Regions';

const locations: readonly AtlasPlace[] = places;
const symbols = {
  crown:'<path fill="currentColor" d="M3 6l5 4 4-7 4 7 5-4-2 10H5Z"/><path d="M5 20h14"/>',
  left:'<path d="M3 12a9 9 0 1 1 2 6M3 5v7h7"/>',
  right:'<path d="M21 12a9 9 0 1 0-2 6M21 5v7h-7"/>',
  up:'<path d="m5 15 7-7 7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',
  names:'<path d="M3 3h8l10 10-8 8L3 11Z"/><circle cx="7.5" cy="7.5" r="1.35"/>',
  pan:'<path d="M2 12h20M12 2v20M5 9l-3 3 3 3M19 9l3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3"/>',
  compass: '<circle cx="12" cy="12" r="8.4"/><path d="m12 0 2 10 10 2-10 2-2 10-2-10-10-2 10-2Z" fill="currentColor" stroke="none"/><path d="m5 5 14 14M5 19 19 5"/><circle cx="12" cy="12" r="1.5" fill="#112634"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  prev: '<path d="m15 5-7 7 7 7"/>', next: '<path d="m9 5 7 7-7 7"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
};
const icon = (name:keyof typeof symbols) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${symbols[name]}</svg>`;
const control = (action:keyof typeof symbols, title:string) =>
  `<button data-atlas="${action}" aria-label="${title}" title="${title}">${icon(action)}</button>`;

const label = (p:AtlasPlace) => `<button class="atlas-label${p.territory?' provincial':''}" data-place="${p.id}" aria-label="${p.name}" tabindex="-1">${p.territory?p.name:p.name.replace(' ','<br>')}</button>`;
const group = (territory:boolean) => locations.filter(p=>!!p.territory===territory);
const list = (territory:boolean) => `<h3>${territory?'Western Theater':'Ascendant'}<span>${group(territory).length}</span></h3>
  <div class="atlas-list">${group(territory).map(p=>`<button data-place="${p.id}">${p.name}${icon('next')}</button>`).join('')}</div>`;

// Engraved rose occupies the empty western sea on the printed overview.
function compassRose(){
  const points=Array.from({length:16},(_,i)=>{
    const r=i%2?38:i%4?60:84,w=i%2?5:9;
    return `<g transform="rotate(${i*22.5})"><path d="M0 ${-r} ${w} 0H0Z" fill="#9f7340"/>
      <path d="M0 ${-r} ${-w} 0H0Z" fill="#ffe9a9"/></g>`;
  }).reverse().join('');
  return `<svg class="atlas-rose" viewBox="-108 -108 216 216" stroke="currentColor" stroke-width=".8" fill="none">
    <circle r="67"/><circle r="63" stroke-width="5" stroke-dasharray="1 4.498"/>
    <circle r="58"/><circle r="56"/><circle r="46" stroke-dasharray="1 3"/>
    ${points}<circle r="11" fill="#071621"/><circle r="6" fill="#e6b860"/>
    <g fill="currentColor" stroke="none" text-anchor="middle" font-size="19" font-style="italic">
      <text y="-89">N</text><text y="102">S</text><text x="-96" y="7">W</text><text x="94" y="7">E</text>
    </g>
  </svg>`;
}

function contents(){
  return `<header class="atlas-bar">
    <div class="atlas-name">${icon('compass')}<div><h2>World map</h2><small>Drag to orbit · Shift + drag to pan</small></div></div>
    <nav aria-label="Camera shortcuts">
      <button data-atlas="world" title="Fit the whole map (Home)">Ascendant</button>
      <button data-atlas="valen" title="Zoom to all nine territories of the Western Theater">${icon('pin')}Valen Kingdoms</button>
    </nav>
    <div class="atlas-tools">
      <button data-atlas="list" aria-controls="atlas-notes" aria-label="Places" title="Browse places">${icon('list')}<span>Places</span></button>
      <div class="atlas-zoom">${control('minus','Zoom out (−)')}<button data-atlas="reset" title="Reset zoom" aria-label="Reset zoom">100%</button>${control('plus','Zoom in (+)')}</div>
      ${control('close','Close world map (Esc)')}
    </div>
  </header>
  <div class="atlas-body">
    <div class="atlas-stage" tabindex="0" role="group" aria-label="3D map of Ascendant. Q and E rotate. Arrow keys pan. Plus and minus zoom. Places lists all destinations.">
      <div class="atlas-frame" aria-hidden="true">
        ${compassRose()}
        <div class="atlas-seal">
          <svg viewBox="0 0 180 45" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="m5 42 37-17 10 5 17-15 7 8L90 2l19 27 14-11 32 21 19 3M49 41l20-26-5 15 6-3 20-25-10 30 10-7 9 8-9-31 27 39m-7-13 13-10 12 21"/>
          </svg>
          <b>Frontline</b><div>The Shattered Realms of</div><strong>Ascendant</strong>
        </div>
        <svg class="atlas-thread" viewBox="0 0 1672 941" fill="none" stroke="#ffda79" stroke-width="3">
          <path id="atlas-corner" stroke-width="1.5" d="M0 55 0 40 39 0H58M4 58V43L43 4H56L62 9 69 4H90M7 24V7H24L7 24ZM12 18V12H18Z"/>
          <use href="#atlas-corner" transform="translate(1672 0) scale(-1 1)"/>
          <use href="#atlas-corner" transform="translate(1672 941) scale(-1 -1)"/>
          <use href="#atlas-corner" transform="translate(0 941) scale(1 -1)"/>
        </svg>
      </div>
      ${locations.map(label).join('')}
      ${destinations.map(p=>`<button hidden class="atlas-label provincial regional" data-place="${p.id}" title="${p.landmark}" tabindex="-1">${p.landmark==='Proposed site'?'◇':'◆'} ${p.name}</button>`).join('')}
      <button class="atlas-camp" data-place="warcamp" aria-label="${warcamp.name}" title="${warcamp.name}">${icon('crown')}<span>Warcamp</span></button>
      <button data-atlas="north" title="Face north" aria-label="Face north"><span>N</span>${icon('compass')}</button>
      <div class="atlas-camera" role="group" aria-label="Camera">
        ${control('left','Orbit left (Q)')}${control('right','Orbit right (E)')}
        ${control('down','Lower the camera')}${control('up','Raise the camera')}
        ${control('pan','Drag to pan instead of orbit')}${control('names','Toggle labels (L)')}
      </div>
    </div>
    <aside id="atlas-notes" hidden aria-label="Place guide">
      <div class="atlas-guide"><button data-atlas="index">${icon('list')} Places</button>${control('close','Close place guide')}</div>
      <div class="atlas-index">
        <button class="atlas-camp-link" data-place="warcamp">${icon('crown')}${warcamp.name}${icon('next')}</button>
        ${list(false)}${list(true)}
      </div>
      <div class="atlas-entry" aria-live="polite"></div>
    </aside>
  </div>`;
}

function neighbours(p:GuidePlace):readonly GuidePlace[]{
  const site=destination(p.id);
  return site?regionalSites(site.region):group(!!p.territory);
}

function directory(id:string){
  const children=regionalSites(id);
  if(!children.length)return '';
  return `<div class="atlas-sites">${children.map(p=>
    `<button data-place="${p.id}"><span>${p.landmark==='Proposed site'?'◇':'◆'} ${p.name}</span><em>${p.landmark}</em></button>`
  ).join('')}</div>`;
}

function entry(p:GuidePlace) {
  const area=neighbours(p);
  const parent=locations.find(q=>q.id===destination(p.id)?.region);
  const camp=p===warcamp;
  const section=camp?'Company headquarters':`${parent?.name??(p.territory?'Western Theater':'Ascendant')} &nbsp; · &nbsp; ${area.findIndex(q=>q.id===p.id)+1} / ${area.length}`;
  return `<small>${section}</small>
    <h3>${p.name}</h3><p>${p.description}</p>
    ${directory(p.id)}
    <div class="atlas-landmark">${icon('pin')}${p.landmark}</div>
    ${parent?`<button class="atlas-link" data-place="${parent.id}">${icon('prev')}${parent.name}</button>`:''}
    ${camp?`<div class="atlas-views" role="group" aria-label="Warcamp views">
      <button data-view="warcamp">Overview</button><button data-view="gate">Crown Gate</button>
      <button data-view="plaza">Hearth Plaza</button><button data-view="citadel">Citadel</button>
    </div>`:''}
    ${p.id==='valen'||p.territory||camp?'<button class="atlas-link" data-atlas="valen">'+icon('pin')+'All nine territories</button>':''}
    <div class="atlas-steps" ${camp?'hidden':''}><button data-atlas="prev">${icon('prev')} Previous</button>
    <button data-atlas="next">Next ${icon('next')}</button></div>`;
}


// Keep the relief briefly for repeated visits without retaining a second world
// indefinitely during a match. The canvas and controls always return to camp.
let recent:{renderer:WebGPURenderer;compact:boolean;reduced:boolean;globe:Globe;timer:number}|undefined;
export function mountAtlas(dialog:HTMLDialogElement,close:()=>void,renderer:WebGPURenderer,compact:boolean,reduced:boolean) {
  dialog.innerHTML=contents();
  const find=(s:string)=>dialog.querySelector<HTMLElement>(s)!;
  const stage=find('.atlas-stage'),notes=find('#atlas-notes'),index=find('.atlas-index'),details=find('.atlas-entry');
  const tool=(id:string)=>find(`[data-atlas="${id}"]`) as HTMLButtonElement;
  const chartFrame=find('.atlas-frame');
  const crown=find('.atlas-camp');
  const prior=recent;
  recent=undefined;
  if(prior)clearTimeout(prior.timer);
  const reuse=prior&&prior.renderer===renderer&&prior.compact===compact&&prior.reduced===reduced;
  if(prior&&!reuse)prior.globe.dispose();
  const globe=reuse?prior.globe:new Globe(renderer,compact,reduced);
  if(reuse){
    globe.reset();
    Object.assign(globe.pose,home());
    globe.labels=true;
  }
  const pins=[...locations,...destinations].map(p=>({p,el:find(`.atlas-label[data-place="${p.id}"]`)}));
  const portrait=matchMedia('(max-aspect-ratio:4/5)');
  const canvas=renderer.domElement as HTMLCanvasElement;
  const anchor=document.createComment('Return game canvas here');
  canvas.before(anchor);
  stage.prepend(canvas);
  let selected:GuidePlace|undefined,panMode=false;
  const pointers=new Map<number,Point>();
  let drag=false,down:Point|undefined,translate=false,pressedPlace:string|undefined;

  function panel(show:boolean,place?:GuidePlace){
    selected=place;
    notes.hidden=!show;
    index.hidden=!!place;
    details.hidden=!place;
    tool('list').setAttribute('aria-expanded',String(show));
    tool('index').disabled=!place;
    globe.selected=place?.id??'';
    if(place){
      details.innerHTML=entry(place);
      details.scrollTop=0;
    }
    globe.invalidate();
  }
  function jump(destination:'world'|'valen'){
    panel(destination==='world'&&portrait.matches);
    if(destination==='valen')globe.valen();
    else globe.reset();
    stage.focus({preventScroll:true});
  }
  function select(p:GuidePlace,focus?:string){
    panel(true,p);
    globe.focus(p.id);
    (focus?find(`.atlas-steps [data-atlas=${focus}]`):tool('index')).focus({preventScroll:true});
  }
  function toggleList(){
    panel(!!notes.hidden||!!selected);
    (notes.hidden?tool('list'):find('.atlas-camp-link')).focus({preventScroll:true});
  }

  // Nameplates follow the actual camera. At smaller scales keep the hovered
  // or chosen location first and suppress colliding labels, never the site.
  function present(){
    const {width:w,height:h}=globe.size;
    const framing=globe.showFrame;
    const factor=scale(globe.size);
    const ratio=globe.pose.zoom;
    // Blend the chart lettering into terrain labels as the camera leaves
    // home. Never snap a label from its printed position onto a moving town.
    const {x:cx,z:cz,elevation,yaw}=globe.pose,base=home();
    const offset=Math.hypot((cx-base.x)/21,(cz-base.z)/18,yaw*2.3,(elevation-base.elevation)*3,ratio-1);
    const printed=1-smoothstep(0,.7,offset);
    const top=(h-94.1*factor)/2,left=(w-167.2*factor)/2;
    const fade=1-smoothstep(0,.32,offset);
    const showFrame=fade>0&&globe.labels;
    chartFrame.hidden=!showFrame;
    if(showFrame){
      chartFrame.style.cssText=`opacity:${fade};width:${167.2*factor}px;height:${94.1*factor}px;left:${left}px;top:${top}px;font-size:${factor}px`;
    }
    const labelSize=Math.min(19,Math.max(11,1.76*factor));
    const roof=globe.warcampPin(),foot=globe.site('warcamp');
    const accepted:{x:number;y:number;w:number;h:number}[]=[];
    // In a small overview the high peaks are directly above the camp.
    // Lead in from the western sea, keeping the Northborn label clear.
    const side=factor<5.8&&printed>.6&&roof.x>50;
    const compact=side||roof.x<64||roof.x>w-64;
    crown.hidden=!globe.labels||roof.x<0||roof.x>w||foot.y<0||roof.y>h||roof.y<0||ratio>95;
    if(!crown.hidden){
      const stem=side?Math.min(roof.x-36,Math.max(70,24*factor)):0;
      const top=side?roof.y:Math.max(40,roof.y-3);
      const x=roof.x-stem;
      crown.classList.toggle('side',side);
      crown.style.setProperty('--stem',stem+'px');
      crown.classList.toggle('compact',compact);
      crown.classList.toggle('atlas-active',globe.selected==='warcamp'||globe.hover==='warcamp');
      crown.style.left=x+'px';
      crown.style.top=top+'px';
      accepted.push({x,y:side?top:top-22,w:compact?28:120,h:side?23:30});
    }
    const region=globe.region;
    const priority=(id:string)=>id===globe.hover?2:id===globe.selected?1:0;
    for(const {p,el} of [...pins].sort((a,b)=>priority(b.p.id)-priority(a.p.id))){
      const lit=priority(p.id)>0;
      const local=!!p.territory||'region' in p;
      el.hidden=!globe.labels||('region' in p?p.region!==region:
        !!region||(local&&!globe.territories)||(p.id==='valen'&&globe.territories));
      if(el.hidden)continue;
      const at=globe.site(p.id);
      const font=local?Math.max(10,Math.min(w/32,Math.max(12,labelSize),factor*ratio*.6)):labelSize;
      let x=at.x,y=at.y+Math.max(15,Math.min(local?62:45,factor*ratio*(local?1.13:1.85)));
      if(printed&&'x' in p){
        const ink=globe.project(p.x/10,0,p.y/8);
        x=lerp(x,ink.x,printed);y=lerp(y,ink.y,printed);
      }
      const width=local?font*(p.name.length*.49+1.8):font*(Math.min(11,p.name.split(' ').reduce((len,s)=>Math.max(len,s.length),0))*.78+2);
      const height=font*(local?1.7:2.35);
      if(!framing||factor<6.4){
        if(x<width*.46||x>w-width*.46||y<height/2||y>h-height/2||
          accepted.some(q=>Math.abs(q.x-x)<(q.w+width)*.5&&Math.abs(q.y-y)<(q.h+height)*.5)){
          el.hidden=true;continue;
        }
      }
      accepted.push({x,y,w:width,h:height});
      const opacity=local?.62+.38*smoothstep(2.18,2.48,ratio):p.id==='valen'?1-.38*smoothstep(1.96,2.18,ratio):1;
      el.style.cssText=`opacity:${opacity};left:${x}px;top:${y}px;font-size:${font}px`;
      el.classList.toggle('atlas-active',lit);
    }
    tool('north').hidden=showFrame&&fade>.5&&factor>=4;
    if(selected===warcamp)for(const el of details.querySelectorAll<HTMLElement>('[data-view]')){
      el.setAttribute('aria-pressed',String(el.dataset.view===globe.campBookmark));
    }
    tool('north').style.transform=`rotate(${globe.pose.yaw}rad)`;
    tool('minus').disabled=globe.target.zoom<=1;
    tool('plus').disabled=globe.target.zoom>=bounds.maxZoom;
    tool('reset').textContent=ratio>=10?Math.round(ratio)+'×':Math.round(ratio*100)+'%';
    tool('world').setAttribute('aria-pressed',String(framing));
    tool('valen').setAttribute('aria-pressed',String(globe.inValen));
    tool('names').setAttribute('aria-pressed',String(globe.labels));
    tool('pan').setAttribute('aria-pressed',String(panMode));
    stage.classList.toggle('atlas-pan',panMode);
    stage.classList.toggle('atlas-hover',!!globe.hover);
  }
  function action(id:string,el?:HTMLElement){
    switch(id){
      case 'close':
        if(!el||!notes.contains(el)){close();break}
        panel(false);tool('list').focus();break;
      case 'world':case 'valen':jump(id);break;
      case 'reset':jump('world');break;
      case 'plus':globe.magnify(1.4);break;
      case 'minus':globe.magnify(1/1.4);break;
      case 'list':case 'index':toggleList();break;
      case 'pan':panMode=!panMode;globe.invalidate();break;
      case 'names':globe.labels=!globe.labels;globe.invalidate();break;
      case 'left':globe.orbit(-Math.PI/6,0);break;
      case 'right':globe.orbit(Math.PI/6,0);break;
      case 'north':if(globe.target.yaw)globe.orbit(-globe.target.yaw,0);break;
      case 'up':globe.orbit(0,.17);break;
      case 'down':globe.orbit(0,-.17);break;
      case 'prev':case 'next':{
        if(!selected||selected===warcamp)return;
        const area=neighbours(selected);
        select(area[(area.findIndex(q=>q.id===selected?.id)+(id==='next'?1:-1)+area.length)%area.length],id);
        break;
      }
    }
  }
  function key(e:KeyboardEvent) {
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const actions:Record<string,string>={'+':'plus','=':'plus','-':'minus','_':'minus',Home:'world','0':'reset',q:'left',e:'right',l:'names',PageUp:'up',PageDown:'down'};
    const cmd=actions[e.key.length===1?e.key.toLowerCase():e.key];
    if(cmd)action(cmd);
    else if(e.key==='ArrowLeft')globe.move(-68,0);
    else if(e.key==='ArrowRight')globe.move(68,0);
    else if(e.key==='ArrowUp')globe.move(0,-68);
    else if(e.key==='ArrowDown')globe.move(0,68);
    else return;
    e.preventDefault();
  }
  const point=(e:MouseEvent)=>{
    const box=stage.getBoundingClientRect();
    return {x:e.clientX-box.left,y:e.clientY-box.top};
  };
  dialog.onclick=e=>{
    e.stopPropagation();
    const el=(e.target as Element).closest<HTMLElement>('button');
    if(el?.dataset.view){globe.visitCamp(el.dataset.view as CampView);return}
    if(el?.dataset.atlas){action(el.dataset.atlas,el);return}
    if(e.detail&&drag&&stage.contains(e.target as Node))return;
    const id=el?.dataset.place??(stage.contains(e.target as Node)?pressedPlace??globe.pick(point(e)):'');
    const place=id==='warcamp'?warcamp:destination(id)??locations.find(p=>p.id===id);
    if(place)select(place);
  };
  // Immediately after a pinch some browsers deliver the next toolbar tap
  // without a synthetic click. Handle that release once, inside its button.
  find('.atlas-bar').addEventListener('touchend',e=>{
    const button=(e.target as Element).closest<HTMLButtonElement>('button');
    if(!button||button.disabled||e.touches.length||e.changedTouches.length!==1||!e.cancelable)return;
    const {clientX,clientY}=e.changedTouches[0];
    if(!button.contains(document.elementFromPoint(clientX,clientY)))return;
    e.preventDefault();
    button.click();
  },{passive:false});
  stage.oncontextmenu=e=>e.preventDefault();
  stage.onwheel=e=>{
    e.preventDefault();e.stopPropagation();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1);
    globe.magnify(Math.exp(-delta*.0017),point(e),undefined,crown.contains(e.target as Node));
  };
  const gesture=()=>{
    const [a,b]=pointers.values();
    return b?{center:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},span:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))}:{center:a,span:1};
  };
  function hover(next:string){
    if(next===globe.hover)return;
    globe.hover=next;globe.invalidate();
  }
  stage.onpointerdown=e=>{
    if(pointers.size>=2||(e.target as HTMLElement).closest('[data-atlas]'))return;
    const p=point(e);
    if(!pointers.size){
      pressedPlace=(e.target as HTMLElement).closest<HTMLElement>('[data-place]')?.dataset.place;
      drag=false;down=p;translate=panMode||e.button!==0||e.shiftKey;
    }else drag=true;
    pointers.set(e.pointerId,p);
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    const p=point(e);
    if(!pointers.has(e.pointerId)){
      if(e.pointerType==='mouse'){
        const button=(e.target as HTMLElement).closest('button');
        hover(button?button.dataset.place??'':globe.hit(p));
      }
      return;
    }
    if(!drag&&down&&Math.hypot(p.x-down.x,p.y-down.y)<5)return;
    drag=true;
    hover('');
    const a=gesture();
    pointers.set(e.pointerId,p);
    const b=gesture();
    if(pointers.size===2)globe.magnify(b.span/a.span,a.center,b.center);
    else if(translate)globe.move(a.center.x-b.center.x,a.center.y-b.center.y);
    else globe.orbit((a.center.x-b.center.x)*.008,(b.center.y-a.center.y)*.006);
  };
  stage.onpointerleave=()=>hover('');
  stage.onpointercancel=stage.onpointerup=stage.onlostpointercapture=e=>{pointers.delete(e.pointerId)};
  panel(portrait.matches);
  stage.focus({preventScroll:true});
  let frame=0,last=performance.now();
  function render(){
    const now=performance.now();
    if(globe.tick((now-last)/1000,stage.clientWidth,stage.clientHeight))present();
    last=now;
    frame=requestAnimationFrame(render);
  }
  function detach(){
    cancelAnimationFrame(frame);
    if(anchor.isConnected)anchor.replaceWith(canvas);else canvas.remove();
  }
  function dispose(){
    detach();
    const timer=window.setTimeout(()=>{globe.dispose();recent=undefined},45000);
    recent={renderer,compact,reduced,globe,timer};
  }
  try{render()}catch(error){detach();globe.dispose();throw error}
  function returnToChart(done:()=>void){
    if(globe.showFrame){done();return}
    // The existing flight interpolates in projected space even from street level.
    const duration=Math.min(950,340+110*Math.log(globe.pose.zoom));
    jump('world');
    dialog.inert=true;
    window.setTimeout(done,duration);
  }
  return {key,dispose,returnToChart};
}
