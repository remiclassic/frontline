import { Vector3 } from 'three/webgpu';
import type { Game } from '../Game';
import { smoothstep } from '../core/math';
import type { Visitors } from './Visitors';
import type { Walker } from './Walker';

// Leave room for antlers and ears. Use the actor's feet as the anchor so
// head turns, breathing and individual footfalls don't shake the name.
const heights = {leader:2.07, rifleman:1.89, medic:2.13, engineer:1.91,
  support:2.56, marksman:1.78, scout:1.8, crewman:1.82};

export class VisitorTags {
  private readonly point = new Vector3();
  private readonly hit = {t:0,nx:0,ny:0,nz:0,mat:0};
  private readonly tags;
  constructor(private game:Game, visitors:Visitors, private holder:HTMLElement) {
    this.tags=visitors.players.map(player=>{
      const el=document.createElement('span');
      el.textContent=player.name;
      el.hidden=true;
      holder.append(el);
      return {player,el,x:0,y:0,range:0,shown:false};
    });
  }

  tick(w:Walker,tracking:string,visible:boolean,left=0) {
    if(this.holder.hidden===visible)this.holder.hidden=!visible;
    if(!visible)return;
    const {camera}=this.game.gr, eye=camera.position;
    camera.updateMatrixWorld();
    const width=innerWidth, height=innerHeight;
    for(const tag of this.tags) {
      const {x,z,name}=tag.player;
      tag.shown=false;
      tag.range=tracking===name ? 0 : (x-w.x)**2+(z-w.z)**2;
    }
    this.tags.sort((a,b)=>a.range-b.range);
    let count=0;
    for(const tag of this.tags) {
      const {player:q,el}=tag, {actor,x,z}=q;
      const dy=actor.root.position.y+1.4-eye.y, dx=x-eye.x, dz=z-eye.z;
      const d=Math.hypot(dx,dy,dz);
      if(actor.root.visible && count<(this.game.touch?1:4) && d>1 && d<(this.game.touch?10:26) && (!this.game.touch||tag.range<36)) {
        const y=actor.root.position.y+heights[q.cls]-(actor.emoteName==='sit'?.58:0);
        const p=this.point.set(x,y,z).project(camera);
        tag.x=Math.round((p.x+1)*width/2);
        tag.y=Math.round((1-p.y)*height/2);
        const top=left?Math.max(112,height*.19):65;
        if(p.z>=0 && p.z<=1 && tag.x>left+56 && tag.x<width-56 && tag.y>top && tag.y<height*.85 &&
            !this.tags.some(t=>t.shown && Math.abs(t.x-tag.x)<112 && Math.abs(t.y-tag.y)<26) &&
            !this.game.col.raycast(eye.x,eye.y,eye.z,dx/d,dy/d,dz/d,d-.25,this.hit)){
          tag.shown=true;
          count++;
          el.classList.toggle('tracked',q.name===tracking);
          el.style.transform=`translate3d(${tag.x}px,${tag.y}px,0) translate(-50%,-100%)`;
          el.style.opacity=String(this.game.touch?1-smoothstep(6,10,d):1-smoothstep(15,26,d));
        }
      }
      if(el.hidden===tag.shown)el.hidden=!tag.shown;
    }
  }
}
