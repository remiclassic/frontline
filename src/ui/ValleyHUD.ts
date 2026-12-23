import type { Match } from '../sim/Match';
import type { Animal, Valley } from '../sim/Valley';
import type { DirtClod } from '../sim/DirtClod';
import { angleDiff, clamp, yawTo } from '../core/math';
import type { Vector3 } from 'three/webgpu';

type Project=(x:number,y:number,z:number,edge:boolean)=>number[]|null;
const hit={t:0,nx:0,ny:0,nz:0,mat:0};

function orient(yaw:number,p:Vector3,q:Pick<Vector3,'x'|'z'>){
  const d=angleDiff(yaw,yawTo(q.x-p.x,q.z-p.z));
  return Math.abs(d)<.43?'':Math.abs(d)>2.75?'↓ ':d>0?'← ':'→ ';
}

/** Dirt lands where the toss was aimed. A nearby miss or a throw at an
 * ally must not cancel the player's charge instructions or firing window. */
export function dirtWarning(clods:readonly DirtClod[],p:Vector3,yaw:number){
  let next:DirtClod|undefined;
  for(const q of clods){
    if(q.remaining<=0||next&&q.remaining>=next.remaining)continue;
    if(Math.hypot(q.target.x-p.x,q.target.z-p.z)<=q.radius)next=q;
  }
  if(!next)return;
  const actor=next.boss?'Thornback':'Pack leader';
  return {
    source:orient(yaw,p,next.source.pos)+actor+' · Dirt clod',
    time:Math.max(.1,next.remaining).toFixed(1)+' s',
    left:clamp(next.remaining/(next.tell+next.span),0,1),
  };
}

function panicCave(v:Valley,p:Vector3){
  return v.caves.find(a=>a.hp&&a.wave>0&&Math.hypot(a.pos.x-p.x,a.pos.z-p.z)<100);
}

export function valleyTrail(m:Match,yaw:number){
  const h=m.hunt!,v=h.valley!,p=m.player.pos;
  const nearby=v.herd.find(a=>a.hp&&!a.cave&&a.target===m.player&&(a.phase==='windup'||a.phase==='lunge'));
  if(nearby)return {tone:'danger',label:orient(yaw,p,nearby.pos)+'Dodge the orange arrows!'};
  if(v.wet(p))return {tone:'danger',label:'In the swamp · Move to dry ground'};
  const cave=panicCave(v,p);
  if(cave)return {tone:'amber',label:orient(yaw,p,cave.pos)+'Panic wave · Shoot the cave mouth!'};
  const leader=v.leaders.find(a=>a.hp&&a.alert&&a.pos.distanceToSquared(p)<42**2);
  if(leader&&v.herd.some(a=>a.hp&&!a.routed&&a.pack===leader)){
    return {tone:'trail',label:orient(yaw,p,leader.pos)+'Clear the pack to stop dirt throws'};
  }
  if(v.caves.some(a=>a.hp&&a.pos.distanceToSquared(p)<27**2))
    return {tone:'trail',label:'Shoot the cave mouth to stop the herd'};
  if(leader||v.leaders.some(a=>a.hp&&a.pos.distanceToSquared(p)<29**2))
    return {tone:'trail',label:'Defeat the crowned leader to scatter the pack'};
  return {tone:'trail',label:'Track fallen trees · '+m.gridRef(h.pos.x,h.pos.z)};
}

export class ValleyHUD {
  private layer=document.createElement('div');
  private tags:Array<{el:HTMLElement;text:HTMLElement;bar:HTMLElement}>=[];
  private blocked=-Infinity;
  private trampleTime=-Infinity;
  private tramples=0;
  private missed=-Infinity;
  private target=document.createElement('span');
  private cue=document.createElement('span');
  private places:number[][]=[];
  private cover?:{animal:Animal;name:string;until:number};

  constructor(private m:Match){
    this.layer.className='valleyMarks';
    this.cue.className='valleyFeedback';
    this.target.className='valleyTarget';
    this.target.hidden=true;
    this.layer.append(this.cue,this.target);
    document.getElementById('hud')!.append(this.layer);
    m.ev.on('trampled',()=>{
      if(m.time-this.trampleTime>1.5)this.tramples=0;
      this.tramples++;this.trampleTime=m.time;
    });
    m.ev.on('beastBlock',()=>this.blocked=m.time);
    m.ev.on('beastMiss',()=>this.missed=m.time);
    m.ev.on('hit',e=>{
      if(!e.killed||e.attacker.isPlayer||e.beast!==m.hunt||!(e.part<-1))return;
      const animal=m.hunt!.valley!.herd[-2-e.part];
      if(animal&&!animal.cave)this.cover={animal,name:e.attacker.name,until:m.time+1.45};
    });
  }
  dispose(){this.layer.remove();}

  draw(yaw:number,objectives:HTMLElement,status:HTMLElement){
    const m=this.m,h=m.hunt!,v=h.valley!,guide=h.guide!,p=m.player.pos;
    guide.update();
    const leaders=v.leaders.filter(a=>!a.hp).length,caves=v.caves.filter(a=>!a.hp).length;
    const bossDir=orient(yaw,p,h.pos);
    const distance=Math.round(p.distanceTo(h.pos));
    const armed=h.state==='windup'||h.state==='attack';
    const set=(tone:string,label:string,fraction=0)=>{
      status.className='valleyStep '+tone;
      status.style.setProperty('--left',100*fraction+'%');
      status.textContent=label;
    };
    const dirt=dirtWarning(v.clods,p,yaw);
    if(dirt&&m.player.state==='alive'){
      // Only replace guidance while actually standing in a landing zone.
      // Keep the stun timer visible if a leader throws during a stagger.
      const lane=armed&&guide.danger;
      objectives.textContent=lane?'Charge lane + dirt clod':
        h.state==='stagger'?'Stunned · '+h.remaining.toFixed(1)+' s · Dirt incoming':dirt.source;
      set('danger',(lane?'Dodge sideways out of both!':'Leave the red circle!')+'  '+dirt.time,dirt.left);
      return;
    }
    if(!h.engaged){
      objectives.textContent=leaders===v.leaders.length&&caves===v.caves.length?'Herd scattered':
        `Optional · Leaders ${leaders}/${v.leaders.length}   •   Caves ${caves}/${v.caves.length}`;
      const trail=valleyTrail(m,yaw);
      set(trail.tone,trail.label);
      return;
    }
    if(h.state==='stagger'){
      const i=guide.plate;
      const goal=i<0?'Shoot the body':h.armor[i]?'Break the marked plate':'Hit the exposed weak spot';
      objectives.textContent=(v.trapped?'Trapped in mud':'Stunned')+' · '+goal;
      const action=m.player.knockdownT>0?'Stand up, then fire':bossDir?'Turn toward Thornback':
        m.player.reloadT>0?'Reloading':!m.player.slot.ammo&&!m.player.slot.reserve?'Switch weapon':'Fire now!';
      set('open',bossDir+action+'  '+h.remaining.toFixed(1)+' s',1-h.progress);
      return;
    }
    if(armed){
      objectives.textContent=guide.mud?'Charge aimed at mud':guide.aligned?'Boulder lined up':'Aim locked · Gold hide blocks shots';
      const left=h.state==='windup'?'  '+h.remaining.toFixed(1)+' s':'';
      set(guide.danger?'danger':'clear',guide.danger?'Move sideways out of the lane!'+left:'Clear · Stay out of the lane'+left,1-h.progress);
      return;
    }
    objectives.textContent=bossDir+'Thornback '+distance+' m · Gold hide blocks shots';
    if(guide.aligned){
      set('clear',h.liningUp?'Hold until the orange lane appears':'In line · Let him come to you');
    }else if(guide.showSpot){
      const d=Math.round(guide.spot.distanceTo(p));
      set('bait',orient(yaw,p,guide.spot)+'Lure him to the blue ring · '+d+' m');
    }else set('bait','Put a crystal boulder behind you');
  }

  /** Use grounded pointers for objectives. Ordinary boars only get tags
   * in sight, with the nearest threats and incoming attacks taking priority. */
  markers(project:Project,w:number,height:number,yaw:number){
    const m=this.m,h=m.hunt!,v=h.valley!,p=m.player.pos,guide=h.guide!;
    this.layer.hidden=m.over||!h.hp||m.player.state!=='alive';
    if(this.layer.hidden)return;
    guide.update();
    const point=guide.weakPoint;
    const aim=guide.plate>=0?project(point.x,point.y,point.z,false):null;
    this.target.hidden=!aim;
    if(aim){
      this.target.classList.toggle('exposed',!h.armor[guide.plate]);
      this.target.style.transform=`translate(${aim[0]}px,${aim[1]}px) translate(-50%,-50%) rotate(45deg)`;
    }
    const compact=height<530||w<810,limit=compact?4:7;
    this.places.length=0;
    const pin=(pos:Pick<Vector3,'x'|'y'|'z'>,up:number,kind:string,label:string,life?:number,edge=false)=>{
      if(this.places.length>=limit)return;
      const xy=project(pos.x,pos.y+up,pos.z,edge);
      if(!xy)return;
      let [x,y]=xy;
      if(!Number.isFinite(x+y))return;
      const half=label?Math.min(95,12+label.length*3.5):22;
      const top=compact?94:143,bottom=height-(compact?68:92);
      if(!edge&&(x<0||x>w||y<top-35||y>bottom+35))return;
      x=clamp(x,half+6,w-half-6);y=clamp(y,top,bottom);
      if(Math.abs(x-w*.5)<half+16&&Math.abs(y-height*.5)<36)y=height*.5-44;
      if(this.places.some(([a,b,c])=>Math.abs(a-x)<half+c&&Math.abs(b-y)<25))return;
      const i=this.places.length;
      this.places.push([x,y,half]);
      if(!this.tags[i]){
        const el=document.createElement('div'),text=document.createElement('span'),bar=document.createElement('i');
        el.append(text,bar);this.layer.append(el);
        this.tags.push({el,text,bar});
      }
      const {el,text,bar}=this.tags[i];
      el.hidden=false;
      el.className='valleyTag '+kind;
      if(text.textContent!==label)text.textContent=label;
      el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
      bar.hidden=life===undefined;
      if(life!==undefined)bar.style.setProperty('--hp',100*life+'%');
    };
    const feedback=h.deflecting&&m.time-this.blocked<.75?'BLOCKED':
      m.time-this.trampleTime<1.5?'HERD TRAMPLED  ×'+this.tramples:
      h.state==='recover'&&m.time-this.missed<1.3?'LURE HIM TO A BOULDER':'';
    const dodging=dirtWarning(v.clods,p,yaw);
    this.cue.textContent=dodging?'':feedback;
    const incoming=v.herd.find(a=>a.hp&&a.target===m.player&&(a.phase==='windup'||a.phase==='lunge'));
    if(incoming){
      const q=incoming.pos;
      pin(q,incoming.leader?4.25:1.95,'threat',orient(yaw,p,q)+'DODGE',incoming.hp/incoming.maxHp,true);
    }
    if(guide.showSpot&&!dodging){
      const d=Math.round(guide.spot.distanceTo(p));
      pin(guide.spot,.35,'lure',orient(yaw,p,guide.spot)+'LURE  '+d+' m',undefined,true);
    }
    const candidates:Animal[]=[];
    const panic=panicCave(v,p);
    if(panic){
      const d=Math.round(panic.pos.distanceTo(p));
      pin(panic.pos,5,'ember',orient(yaw,p,panic.pos)+'PANIC WAVE  '+d+' m',panic.hp/panic.maxHp,true);
    }
    let objective:Animal|undefined,nearest=Infinity;
    for(const a of v.herd){
      if(!a.hp||a.phase==='flee'||a.routed||a===incoming||a===panic)continue;
      const d=a.pos.distanceToSquared(p);
      if((a.leader||a.cave)&&d<nearest&&!h.engaged){
        nearest=d;objective=a;
      }
      if(a.leader||a.cave?d<42**2:d<22**2&&(a.alert||d<13**2||m.time-a.hurtAt<2))candidates.push(a);
    }
    if(objective&&!panic){
      const type=objective.cave?'CAVE':'LEADER';
      const q=objective.pos,xy=project(q.x,q.y+4.7,q.z,false);
      if(nearest>=42**2||!xy||xy[0]<0||xy[0]>w||xy[1]<0||xy[1]>height){
        pin(q,4.7,'objective',orient(yaw,p,q)+type+'  '+Math.round(Math.sqrt(nearest))+' m',undefined,true);
      }
    }
    const slot=m.player.slots[0];
    const box=h.supply,d=Math.hypot(box.x-p.x,box.z-p.z);
    if(slot.reserve<slot.def.reserve&&(d<28||!slot.reserve)){
      const label=d<4.5?'RESTOCKING':orient(yaw,p,box)+'SUPPLIES  '+Math.round(d)+' m';
      pin(box,1.5,'supply',label,undefined,!slot.reserve||d>=4.5);
    }
    const priority=(a:Animal)=>a.pos.distanceToSquared(p)-(a.phase==='windup'||a.phase==='scoop'?3000:m.time-a.hurtAt<1.2?2000:a.leader||a.cave?1200:0);
    candidates.sort((a,b)=>priority(a)-priority(b));
    for(const a of candidates){
      if(this.places.length>=limit)break;
      const q=a.pos,dx=q.x-p.x,dz=q.z-p.z,dy=q.y+(a.leader||a.cave?2:.8)-p.y-m.player.eye;
      const d=Math.hypot(dx,dy,dz);
      if(!a.cave&&!a.leader&&d>3&&m.col.raycast(p.x,p.y+m.player.eye,p.z,dx/d,dy/d,dz/d,d-.5,hit))continue;
      const warn=a.phase==='windup'||a.phase==='lunge'||a.phase==='scoop';
      const label=a.cave?(warn?'HERD INCOMING':'SEAL CAVE'):a.phase==='scoop'?'THROWING DIRT':a.leader?'PACK LEADER':warn?'!':a.stuck>m.time?'STUCK':'';
      pin(q,a.cave?5:a.leader?4.25:1.86,warn?'threat':a.leader||a.cave?'objective':'mini',label,a.hp/a.maxHp);
    }
    if(!dodging&&this.cover&&m.time<this.cover.until){
      const {animal,name}=this.cover;
      pin(animal.pos,1.65+(.5*(1.45-this.cover.until+m.time)),'cover',name+(animal.leader?' · Leader down':' · Boar down'));
    }
    for(let i=this.places.length;i<this.tags.length;i++)this.tags[i].el.hidden=true;
  }
}
