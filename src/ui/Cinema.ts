import type { Game } from '../Game';
import type { BattleFilm, FilmPose } from '../core/BattleFilm';
import { playFieldCelebrations } from '../render/FieldCelebrationAudio';
import { clamp } from '../core/math';
import { MAP, MAP_HALF } from '../world/Layout';
import './cinema.css';

function stamp(time:number){
  return Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');
}

export class Cinema {
  private root=document.createElement('div');
  private time:number;
  private running=true;
  private capture=false;
  private yaw=.35;
  private tilt=.21;
  private zoom=1;
  private hand=-1;
  private x=0; private y=0;
  private held=new Map<number,string>();
  private last?:Uint8Array;
  private lastProps?:FilmPose['props'];
  private lastShells?:Uint8Array;
  private seek=true;
  private find=<T extends HTMLElement=HTMLButtonElement>(selector:string)=>this.root.querySelector<T>(selector)!;
  private get mode(){return this.find<HTMLSelectElement>('.cineMode').value;}
  private get target(){return this.find<HTMLSelectElement>('.cineTarget');}
  private get slider(){return this.find<HTMLInputElement>('input');}
  private get cam(){return this.g.gr.camera;}
  private original;

  constructor(private g:Game,private film:BattleFilm){
    const m=g.match!, root=this.root;
    this.original={pos:this.cam.position.clone(),rotation:this.cam.rotation.clone(),fov:this.cam.fov,hour:g.gr.hour};
    g.ui.screen('none');
    this.time=film.start;
    this.cam.rotation.reorder('YXZ');
    root.id='cinema';
    root.innerHTML=`
      <header>
        <button class="cineExit">‹ Results</button>
        <select class="cineMode" aria-label="Camera">
          <option value="trail">Follow</option><option value="orbit">Orbit</option>
          <option value="low">Trackside</option><option value="aerial">Aerial</option>
          <option value="free">Free camera</option>
        </select>
        <select class="cineTarget" aria-label="Follow subject"><option value="player">Active soldier</option></select>
        <button class="cinePhoto">Save PNG</button>
        <button class="cineHide">Hide HUD</button>
      </header>
      <aside>${['A','W','S','D','Q','E'].map((k,i)=>'<button data-move="Key'+k+'">'+['←','↑','↓','→','Down','Up'][i]+'</button>').join('')}</aside>
      <footer>
        <div class="cineHints">Drag to look around · Scroll to zoom · Free camera with WASD and Q/E · H for HUD</div>
        <div class="cineChapters"></div>
        <div class="cineTrack">
          <button class="cinePlay">Pause</button>
          <select class="cineSpeed" aria-label="Playback speed">
            <option value=".25">¼×</option><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option>
          </select>
          <input aria-label="3D replay timeline" type="range" min="${film.start}" max="${film.end}" step="any" value="${this.time}">
          <output></output>
        </div>
      </footer>`;
    for(const team of [m.player.team,1-m.player.team]){
      const opt=document.createElement('optgroup');opt.label=team===m.player.team?'Allies':'Rivals';
      m.soldiers.forEach((s,i)=>{if(s.team===team&&s.spawnCount)opt.append(new Option(s.name,'s'+i));});
      m.vehicles.forEach((v,i)=>{if(v.team===team)opt.append(new Option(v.spec.name+' · '+(i+1),'v'+i));});
      this.target.append(opt);
    }
    this.target.onchange=()=>{
      if(this.mode==='free')this.find<HTMLSelectElement>('.cineMode').value='trail';
      this.reframe();
    };
    this.find<HTMLSelectElement>('.cineMode').onchange=()=>this.reframe();
    for(const mark of film.marks){
      const jump=document.createElement('button');
      jump.textContent=stamp(mark.time)+' · '+mark.label;
      jump.onclick=()=>{
        this.time=clamp(mark.time-2,film.start,film.end);
        this.target.value=mark.actor!==undefined?'s'+mark.actor:mark.vehicle!==undefined?'v'+mark.vehicle:'player';
        this.target.onchange!(new Event('change'));
        this.seek=true;this.running=true;
      };
      this.find('.cineChapters').append(jump);
    }
    this.find('.cinePlay').onclick=()=>{
      if(this.time>=film.end){this.time=film.start;this.seek=true;}
      this.running=!this.running;
    };
    this.slider.oninput=()=>{this.running=false;this.time=+this.slider.value;this.seek=true;};
    this.find('.cineExit').onclick=()=>this.close();
    this.find('.cineHide').onclick=()=>this.toggle();
    this.find('.cinePhoto').onclick=()=>this.capture=true;
    root.onpointerdown=e=>{
      const el=e.target as HTMLElement;
      if(el.dataset.move)this.held.set(e.pointerId,el.dataset.move);
      else if(el===root && this.hand<0){this.hand=e.pointerId;this.x=e.clientX;this.y=e.clientY;}
      else return;
      root.setPointerCapture(e.pointerId);
    };
    root.onlostpointercapture=e=>{
      this.held.delete(e.pointerId);
      if(e.pointerId===this.hand)this.hand=-1;
    };
    root.onpointermove=e=>{
      if(e.pointerId!==this.hand)return;
      const dx=(e.clientX-this.x)*.006,dy=(e.clientY-this.y)*.006;
      if(this.mode==='free'){this.cam.rotation.y-=dx;this.cam.rotation.x=clamp(this.cam.rotation.x-dy,-1.53,1.53);}
      else{this.yaw-=dx;this.tilt=clamp(this.tilt+dy,-.3,1.47);}
      this.x=e.clientX;this.y=e.clientY;
    };
    root.onclick=e=>{if(e.target===root&&root.classList.contains('clean'))this.toggle();};
    root.onwheel=e=>{if(e.target===root){this.zoom=clamp(this.zoom*Math.exp(e.deltaY*.001),.4,4);e.preventDefault();}};
    document.body.append(root);
    this.reframe();
    this.find('.cinePlay').focus({preventScroll:true});
  }
  private toggle(){this.root.classList.toggle('clean');}
  key(code:string){if(code==='Escape')this.close();else if(code==='KeyH')this.toggle();}
  private reframe(){
    this.held.clear();
    this.zoom=1;
    this.yaw=this.mode==='low'?1.7:.35;
    this.tilt=this.mode==='low'?.04:this.mode==='aerial'?1.22:.21;
    this.root.classList.toggle('flying',this.mode==='free');
  }
  private camera(pose:FilmPose,dt:number){
    const cam=this.cam,g=this.g, mode=this.mode;
    const fov=mode==='free'?clamp(57*this.zoom,20,98):52;
    if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
    if(mode==='free'){
      const step=dt*(g.input.down('ShiftLeft')?40:10);
      const key=(code:string)=>g.input.down(code)||[...this.held.values()].includes(code)?step:0;
      cam.translateZ(key('KeyS')-key('KeyW'));cam.translateX(key('KeyD')-key('KeyA'));
      cam.position.y+=key('KeyE')-key('KeyQ');
      cam.position.x=clamp(cam.position.x,-MAP_HALF,MAP_HALF);
      cam.position.z=clamp(cam.position.z,-MAP_HALF,MAP_HALF);
      cam.position.y=clamp(cam.position.y,Math.max(.2,g.terrain.heightAt(cam.position.x,cam.position.z)+.22),220);
      return;
    }
    const sel=this.target.value,index=+sel.slice(1);
    const selected=sel.startsWith('s')?pose.people[index]:pose.people.find(s=>s.isPlayer);
    const s=selected?.spawnCount?selected:pose.people.find(o=>o.spawnCount&&o.state==='alive')??pose.people[0];
    const ride=sel.startsWith('v')?pose.fleet[index]:s.vehicle;
    const subject=ride??s,{x,y,z}=subject.pos;
    const h=ride?ride.spec.height*.52:s.state!=='alive'||s.prone?.37:s.crouch?.83:1.17;
    const dist=this.zoom*(mode==='aerial'?48:ride?ride.spec.cam[0]*1.27:4.1);
    const angle=this.yaw+(mode==='orbit'?pose.time*.31:subject.yaw);
    const reach=dist*Math.cos(this.tilt);
    const tx=x+Math.sin(angle)*reach,tz=z+Math.cos(angle)*reach;
    const ty=Math.max(.25,y+h+dist*Math.sin(this.tilt),g.terrain.heightAt(tx,tz)+.25);
    cam.position.set(tx,ty,tz);
    if(!ride && mode!=='aerial'){
      const dx=tx-x,dy=ty-y-h,dz=tz-z,l=Math.hypot(dx,dy,dz);
      const hit={t:0,nx:0,ny:0,nz:0,mat:0};
      if(g.col.raycast(x,y+h,z,dx/l,dy/l,dz/l,l,hit)){
        const k=Math.max(.36,hit.t-.12)/l;
        cam.position.set(x+k*dx,y+h+k*dy,z+k*dz);
      }
    }
    cam.lookAt(x,y+h,z);
  }
  update(dt:number){
    const speed=+this.find<HTMLSelectElement>('.cineSpeed').value;
    const before=this.time;
    const step=this.running?dt*speed:0;
    this.time=Math.min(this.film.end,this.time+step);
    if(this.time>=this.film.end)this.running=false;
    const pose=this.film.sample(this.time);
    this.camera(pose,dt);
    const g=this.g;
    if(!this.seek&&step>0&&!document.hidden){
      const {position,rotation}=this.cam;
      g.audio.setListener(position.x,position.y,position.z,rotation.y);
      playFieldCelebrations(g.audio,pose.people,before,pose.time,true);
    }
    g.gr.setEnvironment(g.active.time,pose.weather,MAP.lighting,MAP.weather.precip,!this.seek,pose.hour);
    if(this.seek)g.effects.clearFilm();
    g.effects.update(Math.min(step,.1),this.cam,null,pose.fleet);
    this.film.between(this.seek?this.time-.07:before,this.time,e=>g.effects.cue(e));
    if(this.last!==pose.structures){
      this.g.dynProps?.replaySections(pose.structures,this.last);
      this.last=pose.structures;
    }
    if(this.lastShells!==pose.shells){
      g.dynProps?.replayShells(pose.shells,this.lastShells);
      this.lastShells=pose.shells;
    }
    if(this.lastProps!==pose.props){
      this.g.dynProps?.replayProps(pose.props,this.lastProps);
      this.lastProps=pose.props;
    }
    this.g.views?.update(Math.min(step,.05),this.cam,pose,this.seek);
    this.seek=false;
    if(!this.slider.matches(':active'))this.slider.value=String(this.time);
    const text=this.running?'Pause':this.time===this.film.end?'Replay':'Play';
    if(this.find('.cinePlay').textContent!==text)this.find('.cinePlay').textContent=text;
    this.find('output').textContent=stamp(this.time)+' / '+stamp(this.film.end);
  }
  export(canvas:HTMLCanvasElement){
    if(!this.capture)return;
    this.capture=false;
    canvas.toBlob(blob=>{
      if(!blob){this.find('.cinePhoto').textContent='Retry PNG';return;}
      const link=document.createElement('a');link.href=URL.createObjectURL(blob);
      link.download='Frontline-replay-'+Date.now()+'.png';link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    });
  }
  close(){
    this.g.cinema=undefined;
    this.root.remove();
    this.g.dynProps?.sync();
    this.g.effects.clearFilm();
    this.g.gr.setEnvironment(this.g.active.time,this.g.wx,MAP.lighting,MAP.weather.precip,false,this.original.hour);
    const c=this.cam;
    c.position.copy(this.original.pos);c.rotation.copy(this.original.rotation);c.fov=this.original.fov;c.updateProjectionMatrix();
    this.g.ui.screen('results');
    document.querySelector<HTMLButtonElement>('[data-act=cinema]')?.focus({preventScroll:true});
  }
}
