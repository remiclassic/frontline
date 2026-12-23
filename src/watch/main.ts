import './style.css';
import {WebGPURenderer} from 'three/webgpu';
import {Stage} from './Stage';
import {lengthOf} from './Performer';
import {finished,resolve,start,stops,won,type Move,type Route} from './Road';
import {CLASS_CHARACTER,type CharacterId} from '../sim/CreatureMovement';

const el=(id:string)=>document.getElementById(id)!;
const canvas=el('stage') as HTMLCanvasElement, help=el('help') as HTMLDialogElement;
const cast=new URLSearchParams(location.search).get('cast') as CharacterId;
const id=Object.values(CLASS_CHARACTER).includes(cast)?cast:'fox';
const stage=new Stage(id);
const renderer=new WebGPURenderer({canvas,antialias:true,forceWebGL:true});
await renderer.init();
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
new ResizeObserver(()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  stage.camera.aspect=w/h;
  stage.camera.fov=stage.camera.aspect<.8?41:33;
  stage.camera.updateProjectionMatrix();
}).observe(canvas);
el('hero').textContent=stage.actor.person.name;
let v:'M'|'F'='M',audio:AudioContext|undefined,sound=false;
function bell(f:number){
  if(!sound||!audio)return;
  const osc=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime;
  osc.frequency.value=f;vol.gain.setValueAtTime(.095,t);vol.gain.exponentialRampToValueAtTime(.0001,t+1);
  osc.connect(vol).connect(audio.destination);osc.start();osc.stop(t+1);
}
el('sound').onclick=()=>{
  audio??=new AudioContext();void audio.resume();
  sound=!sound;el('sound').textContent=sound?'Sound on':'Sound off';bell(660);
};
el('guide').onclick=()=>help.showModal();
const swap=el('variant') as HTMLButtonElement;
swap.onclick=()=>{v=v==='M'?'F':'M';swap.textContent=v==='M'?'Take A ⇄ B':'Take B ⇄ A';};
let state=start(),route:Route|undefined,elapsed=0,idle=0,total=0,hit:boolean|undefined;
let band=.5,marker=0,recap='',best=0,ending:Move[]=[];
try{best=Number(localStorage.getItem('last-light.best'))||0;}catch{}
const stats=()=>{
  el('stats').innerHTML=`<span><b>${state.index} / 9</b> home</span><span><b>${state.bells}</b> bells</span><span><b>${state.food}</b> food</span>`;
  el('trail').innerHTML=stops.map((stop,i)=>`<span title="${stop.who}" class="${i<state.index?'safe':i===state.index?'now':''}"></span>`).join('');
  el('best').textContent=`${state.score} pts   ·   Best ${best}`;
};
function choose(){
  stats();swap.disabled=false;
  const over=finished(state),site=stops[state.index];
  el('tag').textContent=over?'THE ROLL CALL':`STOP 0${state.index+1}   /   FIND ${site.who.toUpperCase()}`;
  if(over){
    best=Math.max(best,state.score);
    try{localStorage.setItem('last-light.best',String(best));}catch{}
    stats();
    el('event').innerHTML=`<h2>${won(state)?'Everyone is home':'The final bell'}</h2><p>${stops.slice(0,state.index).map(s=>s.who).join(', ')} made it home.</p>${won(state)?'':'<p>Still missing: '+stops.slice(state.index).map(s=>s.who).join(', ')+'.</p>'}`;
    el('controls').innerHTML='<button class="route" id="again">Walk the road again <kbd>1</kbd></button>';
    el('again').onclick=()=>{state=start();recap='';ending=[];choose();};
    return;
  }
  el('event').innerHTML=`<h2>${site.name}</h2><p>${site.problem}</p><small>${recap}</small>`;
  el('controls').innerHTML=site.routes.map((r,i)=>{
    const short=state.food+r.food<0;
    return `<button class="route" ${short?'disabled':''}><span><b>${r.label}</b><small>${r.cost===1?'1 bell · timed':'2 bells · safe'}${r.food?' · '+(r.food>0?'+':'')+r.food+' food':''}${short?' · Need food':''}</small></span><kbd>${i+1}</kbd></button>`;
  }).join('');
  el('controls').querySelectorAll('button').forEach((button,i)=>button.onclick=()=>begin(site.routes[i]));
}
function begin(r:Route){
  if(route||finished(state)||state.food+r.food<0)return;
  route=r;swap.disabled=true;elapsed=0;hit=undefined;
  total=r.moves.reduce((sum,key)=>sum+lengthOf(key),0);
  band=.25+Math.random()*.5;
  el('event').innerHTML=`<h2>${r.label}</h2><p>Catch the marker in the gold band. ${r.cost===1?'A miss costs one extra bell.':'This route is safe.'}</p>`;
  el('controls').innerHTML=`<div id="meter"><i style="left:${(band-.14)*100}%;width:28%"></i><b id="marker"></b></div><button id="catch" class="route">Catch the beat <kbd>Space</kbd></button>`;
  el('catch').onclick=()=>{
    if(hit!==undefined)return;
    hit=Math.abs(marker-band)<=.14;bell(hit?784:175);
    el('catch').textContent=hit?'On time  ·  +50':r.cost===1?'Missed  ·  extra bell':'Missed  ·  safe passage';
  };
  bell(440);
}
function finish(r:Route){
  const old=state;
  state=resolve(state,r,!!hit);
  recap=r.result+(old.bells-state.bells>r.cost?' One extra bell spent.':'');
  route=undefined;idle=0;
  ending=finished(state)?won(state)?['Yes','Walk_Formal_Loop']:['Hit_Head','Death01','LayToIdle']:hit?['Yes']:r.cost===1?['Hit_Head','LayToIdle']:['Idle_No_Loop'];
  bell(hit?660:220);choose();
}
addEventListener('keydown',e=>{
  if(e.repeat||help.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Space'&&route){e.preventDefault();el('catch').click();}
  if(!route&&(e.key==='1'||e.key==='2'))el('controls').querySelectorAll('button')[+e.key-1]?.click();
});
function perform(moves:Move[],time:number,dt:number){
  for(const key of moves){
    const duration=lengthOf(key);
    if(time<duration){stage.pose(key,time/duration,dt,v);return;}
    time-=duration;
  }
  stage.pose('Idle01',(time%1.33)/1.33,dt,v);
}
let prev=performance.now();
function frame(now:number){
  const dt=Math.min(.08,(now-prev)/1000);prev=now;
  if(!help.open&&!document.hidden){
    if(route){
      elapsed+=dt;
      if(elapsed>=total)finish(route);
      else{
        if(hit===undefined){
          marker=1-Math.abs(elapsed/total*4%2-1);
          el('marker').style.left=marker*100+'%';
        }
        perform(route.moves,elapsed,dt);
      }
    }else{idle+=dt;perform(ending,idle,dt);}
    renderer.render(stage.scene,stage.camera);
  }
  requestAnimationFrame(frame);
}
choose();requestAnimationFrame(frame);
