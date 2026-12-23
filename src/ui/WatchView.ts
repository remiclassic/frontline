import type { Game } from '../Game';
import { Watch,network,stations,type Station } from '../sim/Watch';
import type { MapView } from './MapView';
import './watch.css';

export class WatchView {
  private watch?:Watch;
  private mapOnly=false;
  private prev?:{far:number;fov:number};
  private panel=document.createElement('div');
  private last='';
  constructor(private game:Game,private map:MapView){
    const el=this.panel;
    el.id='watchView';el.hidden=true;
    el.innerHTML='<strong></strong><div class="horizon">＋</div><nav aria-label="Observation controls"><button data-action="back">Map</button><button data-action="left" aria-label="Pan left">←</button><button data-action="right" aria-label="Pan right">→</button><button data-action="zoom">Zoom</button><button data-action="note">Mark</button><button data-action="switch">Live</button></nav>';
    document.getElementById('command')!.append(el);
    let pointer=-1,x=0,y=0;
    el.onpointerdown=e=>{
      if(!this.watch||this.mapOnly||e.target!==el)return;
      pointer=e.pointerId;x=e.clientX;y=e.clientY;el.setPointerCapture(pointer);
    };
    el.onlostpointercapture=()=>pointer=-1;
    el.onpointermove=e=>{
      const w=this.watch;if(e.pointerId!==pointer||!w)return;
      w.yaw+=(e.clientX-x)*0.006/w.zoom;
      w.tilt=Math.min(1.53,Math.max(0.07,w.tilt+(e.clientY-y)*0.005/w.zoom));
      x=e.clientX;y=e.clientY;
    };
    el.onclick=e=>{
      const w=this.watch;if(!w)return;
      const act=(e.target as HTMLElement).dataset.action;
      if(act==='back')this.close();
      if(act==='left'||act==='right')w.yaw+=(act==='left'?-1:1)*0.35/w.zoom;
      if(act==='zoom')w.zoom=w.zoom===3?1:w.zoom+1;
      if(act==='switch')this.mode(!this.mapOnly);
      if(act==='note'){
        const {x,y,z}=w.pose(),dx=Math.sin(w.yaw)*Math.cos(w.tilt),dz=-Math.cos(w.yaw)*Math.cos(w.tilt),dy=-Math.sin(w.tilt);
        const d=w.m.terrain.raycast(x,y,z,dx,dy,dz,280);
        const hit={t:0,nx:0,ny:0,nz:0,mat:0};
        const reach=w.m.col.raycast(x,y,z,dx,dy,dz,d,hit)?hit.t:d;
        const ok=this.mapOnly?w.note(this.map.cx,this.map.cz):reach<280&&w.note(x+dx*reach,z+dz*reach);
        this.last=ok?'Marked':'No mark · check range or wait';
      }
    };
  }
  controls(){
    const m=this.game.match!,net=network(m,m.player.team),cmd=m.commanders[m.player.team];
    if(this.watch)return '<button class="chip" data-cmd="watch" data-v="back">End observation</button>';
    const buttons=(Object.keys(stations) as Station[]).map(k=>{
      const s=stations[k],reason=k==='tower'?!net.towers.length&&'Needs tower':k==='airship'&&!net.online.length?'Needs relay':m.time<cmd.readyAt?'Charging':cmd.favour<s.cost?'Low favour':'';
      return `<button class="chip" data-cmd="watch" data-v="${k}" ${reason?'disabled':''}>${s.name} · ${reason||s.cost||'Free'}</button>`;
    });
    return '<div class="watchChoices">'+buttons.join('')+'</div><small>Focus the map to set the view. Towers and shelters above half health relay from a nearby outpost. '+(net.nodes.length-net.online.length)+' offline.</small>';
  }
  open(kind:Station|'back'){
    if(kind==='back'){this.close();return;}
    if(this.watch||this.game.state!=='command'||!Object.hasOwn(stations,kind))return;
    const w=Watch.open(this.game.match!,kind,{x:this.map.cx,z:this.map.cz});
    if(typeof w==='string'){this.game.ui.note(w);return;}
    this.watch=w;this.last='';this.panel.hidden=false;
    this.mode(this.game.input.touchMode);
  }
  private mode(mapOnly:boolean){
    this.mapOnly=mapOnly;
    this.panel.parentElement!.classList.toggle('observing',!mapOnly);
    this.panel.classList.toggle('mapOnly',mapOnly);
    this.panel.querySelector('[data-action=switch]')!.textContent=mapOnly?'Live':'Chart';
    if(mapOnly&&this.watch){
      this.restore();
      const p=this.watch.pose();this.map.focus(p.x,p.z,3);
    }
  }
  private restore(){
    if(!this.prev)return;
    const cam=this.game.gr.camera;Object.assign(cam,this.prev);cam.updateProjectionMatrix();this.prev=undefined;
  }
  close(){
    if(!this.watch)return;
    this.restore();this.watch=undefined;this.mode(true);this.panel.hidden=true;
  }
  update(){
    const w=this.watch;
    if(!w)return false;
    if(!w.available||this.game.match!==w.m){
      this.close();this.game.ui.note('Observation ended');return false;
    }
    const status=stations[w.kind].name+' · '+(w.tower?'Linked':Math.ceil(w.remaining)+' s')+' · '+(this.mapOnly?'Map centre':w.zoom+'× · Drag to look')+' '+this.last;
    const label=this.panel.querySelector('strong')!;
    if(label.textContent!==status)label.textContent=status;
    if(this.mapOnly)return false;
    const cam=this.game.gr.camera,p=w.pose();
    this.prev??={far:cam.far,fov:cam.fov};
    cam.position.set(p.x,p.y,p.z);cam.rotation.set(-w.tilt,-w.yaw,0,'YXZ');
    if(cam.fov!==60/w.zoom||cam.far!==300){cam.fov=60/w.zoom;cam.far=300;cam.updateProjectionMatrix();}
    return true;
  }
}
