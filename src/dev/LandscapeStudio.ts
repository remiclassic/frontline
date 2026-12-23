import { MathUtils } from 'three/webgpu';
import type { Game } from '../Game';
import type { TimeOfDay, Weather } from '../config';
import { MAP, MAP_HALF } from '../world/Layout';
import { MAPS } from '../world/maps';
import { loadCustomMaps } from '../world/MapStore';
import { CULTURE } from '../render/creatures/Culture';
import { startHour } from '../render/Daylight';
import { wonderNames } from '../render/Phenomena';

export type Pose=[number,number,number,number,number];
export const VISTAS:Record<string,[string,Pose]>={
  sunspire:['sunspire',[-7.8,5.7,18.2,-.32,.041]],
  bellgarden:['bellgarden',[9.5,7,11.7,.46,.096]],
  rimeworks:['rimeworks',[-17,6.8,13,-.94,.09]],
  ravenspike:['ravenspike',[-54,13,32,-1.04,.021]],
  trenchline:['ravenspike',[0,135,148,0,-.827]],
  gallery:['ravenspike',[-48,1.59,4.9,0,-.045]],
  briarwood:['briarwood',[-43,16,17,-1.18,-.114]],
  greywatch:['greywatch',[-54,32,61,-.92,.003]],
  mourning:['mourning',[-6,27,108,-.081,-.018]],
  camp:['valley',[-266,2.12,9.15,1.66,.036]],
  hearth:['valley',[-270,1.72,-2,2.18,-.12]],
  village:['valley',[-57,6,10,-1.12,.06]],
  tower:['valley',[-235,2.7,37,.78,.2]],
  bridge:['valley',[0,5,-72,0,-.12]],
  watermill:['valley',[71,5.2,-86,-2.658,.149]],
  waterfall:['valley',[82,8,-225,0,.065]],
  farm:['valley',[-211,2,-21,-1.21,-.14]],
  woods:['valley',[-143,2,118,-2.31,.25]],
  mountains:['alpine',[-160,16,-55,.52,.04]],
  harbour:['medcoast',[92,23,178,-.55,-.16]],
  factory:['valley',[118,12,55,-1.28,-.1]],
  aerial:['valley',[-153,90,-86,-2.1,-.42]],
  oakheart:['oakheart',[-128,14,6,-1.45,.015]],
  frostwatch:['frostwatch',[-129,16,-31,-1.59,-.12]],
  sunstone:['sunstone',[-137,15,-41,-1.39,.02]],
  departure:['ironwood',[-444,2.14,0,-1.57,.083]],
  valley:['valley',[37,5,-91,-1.44,.025]],
  dust:['dust',[-23,10,36,-.84,.14]],
  frost:['frost',[86,15,73,-2.25,-.21]],
  coast:['coast',[-64,26,179,-2.97,-.16]],
  iron:['iron',[-89,25,-3,.79,0]],
  alpine:['alpine',[-189,12,-95,.38,.04]],
  reactor:['reactor',[-24,22,6,-.24,.06]],
  medcoast:['medcoast',[129,14,120,3.10,-.04]],
  jungle:['jungle',[-67,21,-79,.06,-.035]],
  capital:['capital',[90,17,-5,0,-.055]],
  ironwood:['ironwood',[-81,32,-64,-2.19,-.04]],
  kingsfall:['kingsfall',[70,22,19,-1.38,-.09]],
  shattered:['shattered',[-53,26,258,-.77,-.23]],
  ashwick:['ashwick',[-3,16,76,-.035,-.14]],
  frostbite:['frostbite',[1,9,56,.88,-.11]],
  hollowlands:['hollowlands',[-51,19,-17,-.057,.31]],
  blackhammer:['blackhammer',[-39,18,56,-.589,-.055]],
  twinfang:['twinfang',[84,9,-7,-1.71,.13]],
  dreadmarsh:['dreadmarsh',[-55,8,28,-1.13,.085]],
  emberfall:['emberfall',[-11,23,88,.011,.107]],
};

export function studio(game:Game,canvas:HTMLCanvasElement,panel:HTMLElement,params:URLSearchParams,time:TimeOfDay,weather:Weather){
  const g=game.gr, f=game.fixedCam!;
  const ui=!params.has('hud')&&!params.has('clean');
  const read=(key:string,fallback:number,min:number,max:number)=>{
    const v=Number(params.get(key)??fallback);
    return Number.isFinite(v)?MathUtils.clamp(v,min,max):fallback;
  };
  const config={hour:read('hour',startHour[time],0,24),fog:read('fog',MAP.lighting.fog,.2,3),
    exposure:read('exposure',MAP.lighting.exposure,.5,1.7),lod:read('lod',1,.5,2),
    lens:read('lens',55,18,95),rain:read('rain',-1,-1,1)};
  const apply=()=>{
    const lod=g.q.veg;
    game.reviewRanges={...lod,near:lod.near*config.lod,mid:lod.mid*config.lod,grassNear:lod.grassNear*config.lod};
    g.rainfall=config.rain<0?null:config.rain;
    g.setEnvironment(time,weather,{...MAP.lighting,fog:config.fog,exposure:config.exposure},MAP.weather.precip,false,config.hour);
    f.fov=config.lens;
  };
  apply();
  if(!ui || params.has('step')) return;
  panel.classList.add('studio');
  const label=document.createElement('h1');
  label.textContent='Landscape studio';
  panel.prepend(label);
  const maps={...MAPS,...Object.fromEntries(Object.entries(loadCustomMaps()).map(([name,m])=>['custom:'+name,m]))};
  const select=(title:string,list:[string,string][],value:string,run:(key:string)=>void)=>{
    const el=document.createElement('select');
    el.ariaLabel=title;
    for(const [key,name] of list) el.add(new Option(name,key,false,value===key));
    el.onchange=()=>run(el.value); panel.append(el);
  };
  const navigate=()=>{location.search=params.toString()};
  select('Battlefield',Object.entries(maps).map(([key,m])=>[key,m.name]),game.mapId,id=>{
    params.set('map',id); params.set('scene','aerial');
    for(const key of ['view','fog','exposure'])params.delete(key);
    navigate();
  });
  select('Home faction',Object.entries(CULTURE).map(([id,c])=>[id,c.name]),params.get('faction')??'nwc',key=>{
    bookmark();params.set('faction',key);navigate();
  });
  select('Preview world event',[['','Natural events'],...Object.entries(wonderNames)],params.get('wonder')??'',key=>{
    params.delete('phase');
    if(key){
      params.set('wonder',key);
      g.phenomena.request(key,.14);
    }else{
      params.delete('wonder');
      g.phenomena.resume();
    }
  });
  const controls=document.createElement('section');
  panel.append(controls);
  const slider=(key:keyof typeof config,title:string,min:number,max:number,step:number)=>{
    const row=document.createElement('label'), input=document.createElement('input'), out=document.createElement('output');
    input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(config[key]);
    const display=()=>out.value=key==='rain'&&config[key]<0?'Auto':key==='hour'?
      new Date(Math.round(config.hour*60)*60000).toISOString().slice(11,16):Number(config[key].toFixed(2)).toString();
    input.oninput=()=>{params.set(key,input.value);config[key]=+input.value;display();apply()};
    row.append(title,input,out);controls.append(row);display();
  };
  slider('hour','Sun path',0,24,.05);
  slider('exposure','Exposure',.5,1.7,.025);
  slider('fog','Fog range',.2,3,.05);
  slider('rain','Shower',-.1,1,.1);
  slider('lens','Field of view',18,95,1);
  slider('lod','Tree range',.5,2,.05);
  const button=(text:string,action:(el:HTMLButtonElement)=>void)=>{
    const el=document.createElement('button');el.textContent=text;el.onclick=()=>action(el);
    panel.append(el);
  };
  const bookmark=()=>{
    params.set('view',[f.x,f.y-game.terrain.heightAt(f.x,f.z),f.z,f.yaw,f.pitch].map(v=>v.toFixed(6)).join(','));
    history.replaceState(null,'','?'+params);
  };
  button('Bookmark view',el=>{
    bookmark();el.textContent='URL updated';
    setTimeout(()=>el.textContent='Bookmark view',1400);
  });
  button('Save PNG',()=>{
    bookmark();
    (g.renderer as any)._nodes?.nodeFrame?.update?.();
    g.render();
    canvas.toBlob(blob=>{
      if(!blob)return;
      const a=document.createElement('a');
      a.download='woodland-'+MAP.id+'-'+config.hour+'.png';a.href=URL.createObjectURL(blob);a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    });
  });
  const hint=document.createElement('footer');
  hint.textContent='Drag to look · WASD to fly · Q/E to descend or climb · Shift to accelerate · H to hide';
  panel.append(hint);
  const keys=new Set<string>();
  window.addEventListener('keydown',event=>{
    if((event.target as HTMLElement)?.matches('select,input'))return;
    if(event.code==='KeyH'&&!event.repeat)panel.hidden=!panel.hidden;
    keys.add(event.code);
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('blur',()=>keys.clear());
  canvas.onpointerdown=ev=>{canvas.setPointerCapture(ev.pointerId);(document.activeElement as HTMLElement)?.blur()};
  canvas.onpointermove=ev=>{
    if(!ev.buttons)return;
    f.yaw-=ev.movementX*.003;f.pitch=MathUtils.clamp(f.pitch-ev.movementY*.003,-1.54,1.54);
  };
  const n=(key:string)=>Number(keys.has('Key'+key));
  game.flyCamera=dt=>{
    const speed=dt*(keys.has('ShiftLeft')?68:10);
    const forward=speed*(n('W')-n('S')), strafe=speed*(n('D')-n('A'));
    const reach=MAP_HALF+28;
    f.x=MathUtils.clamp(f.x+strafe*Math.cos(f.yaw)-forward*Math.sin(f.yaw)*Math.cos(f.pitch),-reach,reach);
    f.z=MathUtils.clamp(f.z-strafe*Math.sin(f.yaw)-forward*Math.cos(f.yaw)*Math.cos(f.pitch),-reach,reach);
    f.y=MathUtils.clamp(f.y+forward*Math.sin(f.pitch)+speed*(n('E')-n('Q')),game.terrain.heightAt(f.x,f.z)+.17,390);
  };
}
