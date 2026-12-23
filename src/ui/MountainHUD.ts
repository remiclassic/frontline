import type { Vector3 } from 'three/webgpu';
import { angleDiff, clamp, yawTo } from '../core/math';
import { moves } from '../sim/BeastEncounter';
import { fireRadius } from '../sim/MountainHunt';
import type { Match } from '../sim/Match';
import type { MountainMinion } from '../sim/MountainPack';

type Project=(x:number,y:number,z:number,edge:boolean)=>number[]|null;
type Point=Pick<Vector3,'x'|'z'>;
type Tone='trail'|'bait'|'clear'|'danger'|'amber'|'open'|'jump';
const distance=(p:Point,q:Point)=>Math.hypot(q.x-p.x,q.z-p.z);
const seconds=(value:number)=>Math.max(0,value).toFixed(1)+' s';
const hit={t:0,nx:0,ny:0,nz:0,mat:0};

function bearing(yaw:number,p:Point,q:Point){
  const d=angleDiff(yaw,yawTo(q.x-p.x,q.z-p.z));
  return Math.abs(d)<.4?'':Math.abs(d)>2.75?'↓ ':d>0?'← ':'→ ';
}

/** Quake spreads out from Stonemaw. Time the jump for the front edge
 * reaching the player, including the remaining windup at this range. */
export function quakeArrival(range:number,windup:boolean,remaining:number){
  const {radius,strike,span}=moves.quake;
  const t=strike+clamp((range-1.3)/radius,0,1)*(1-strike);
  return remaining+span*(windup?t:t-1);
}

function incoming(m:Match){
  return m.hunt!.mountain!.pack.members.find(a=>a.hp&&a.target===m.player&&(a.phase==='windup'||a.phase==='lunge'));
}
function warning(a:MountainMinion,frost:boolean){
  return frost?'Dodge the leap!':a.leader?'Jump the slam!':'Dodge the roll!';
}

/** One urgent instruction at a time. The small objective line explains why. */
export function mountainCue(m:Match,yaw:number){
  const h=m.hunt!,v=h.mountain!,hunter=m.player,p=hunter.pos;
  const {frost,sites}=v,dir=bearing(yaw,p,h.pos),range=distance(p,h.pos);
  const name=frost?'Frostfang':'Stonemaw';
  const cue=(goal:string,tone:Tone,action:string,left=0)=>({goal,tone,action,left:clamp(left,0,1)});
  if(v.opening){
    const part=v.plate,goal=part<0?'Hit the body':h.armor[part]?'Break the marked plate':'Hit the weak spot';
    const order=hunter.knockdownT>0?'Get up':dir?dir+'Turn toward '+name:hunter.reloadT>0?'Reloading':
      !hunter.slot.ammo&&!hunter.slot.reserve?'Switch weapon':'Fire now!';
    return cue('Stunned · '+goal,'open',order+'  '+seconds(h.remaining),1-h.progress);
  }
  const wind=h.state==='windup',attacking=wind||h.state==='attack';
  if(attacking){
    const spec=moves[h.attack];
    const until=wind?h.remaining+spec.strike*spec.span:(spec.strike-h.progress)*spec.span;
    if(h.attack==='quake'){
      const t=quakeArrival(range,wind,h.remaining);
      if(v.jumped)return cue('Wave cleared','clear','Turn toward Stonemaw');
      if(range>spec.radius+1.3)return cue('Earthquake','clear','Outside the wave');
      if(t<-.26)return cue('Earthquake','clear','Wave passed');
      if(t<=.51)return cue('Shock wave','jump',hunter.airborne?'STAY CLEAR':'JUMP NOW!');
      return cue('Shock wave · Watch the ring','danger','Jump in '+seconds(t),t/(spec.tell+spec.span));
    }
    if(h.attack==='frost'){
      const angle=angleDiff(h.yaw,yawTo(p.x-h.pos.x,p.z-h.pos.z));
      const danger=!v.warm&&range<=spec.radius&&Math.abs(angle)<moves.frost.half+.02;
      return cue('Frost breath',danger?'danger':'clear',v.warm?'Stay warm in the gold ring':
        danger?'Dodge out of the cone!':'Clear · Stay outside the cone',1-h.progress);
    }
    if(h.attack==='slam'||h.attack==='pounce'){
      const leap=h.attack==='pounce',center=leap?h.target:h.pos;
      const clear=distance(p,center)>spec.radius+.25||until<0;
      const heated=leap&&v.heated(center);
      const goal=leap?(heated?'Leap aimed at the fire':'Leap · Landing locked'):'Ground slam';
      const order=clear?'Clear · Stay out of the circle':(leap?'Dodge out!':'Back away!')+'  '+seconds(until);
      return cue(goal,clear?'clear':'danger',order,until/(spec.tell+spec.strike*spec.span));
    }
  }

  const next=v.nearest(),fire=frost?v.fire():undefined;
  const done=sites.filter(s=>s.active).length;
  const score=(frost?'Braziers lit ':'Pillars down ')+done+'/'+sites.length;
  const threat=incoming(m);
  if(threat)return cue(score,'danger',bearing(yaw,p,threat.pos)+warning(threat,frost),1-threat.progress);
  if(!h.engaged){
    // Only a bearing to the beast until contact. Mark the optional sites exactly.
    const goal=score+' · '+(dir||'↑ ')+name;
    if(!next)return cue(goal,'clear',frost?'Find Frostfang and lure it to a fire':'Armor weakened · Find Stonemaw');
    if(distance(next.pos,p)>34)return cue(goal,frost?'bait':'amber',frost?'Find a frozen brazier':'Find an amber pillar');
    return cue(goal,frost?'bait':'amber',frost?'Shoot the ice to light the brazier':'Shatter the pillar to weaken armor',
      1-next.hp/next.maxHp);
  }

  const boss=dir+name+' '+Math.round(range)+' m';
  if(h.state==='retreat')return cue(boss,'trail','Follow the retreating beast');
  if(frost){
    if(v.warm)return cue(boss+' · Warm','amber','Hold until the leap locks on');
    if(next&&(!fire||distance(next.pos,p)+10<distance(fire.pos,p)))
      return cue(boss+' · Ice armor','bait','Shoot the ice to light a brazier');
    if(fire)return cue(boss+' · Ice armor','amber',bearing(yaw,p,fire.pos)+'Lure to gold ring · '+Math.round(distance(p,fire.pos))+' m');
  }
  if(next&&distance(next.pos,h.pos)<=22)return cue(boss,'amber','Break the pillar to stun him');
  return cue(boss+' · '+score,h.deflecting?'amber':'clear',
    h.deflecting?'Break pillars or dodge a slam':'Armor weakened · Aim at the plates');
}

export class MountainHUD {
  private layer=document.createElement('div');
  private target=document.createElement('span');
  private pins:Array<{el:HTMLElement;label:HTMLElement;bar:HTMLElement;x:number;y:number;half:number}>=[];
  private cover?:{pos:Vector3;name:string;until:number};

  constructor(private m:Match){
    this.layer.className='valleyMarks mountainMarks';
    this.target.className='valleyTarget';
    this.target.hidden=true;
    this.layer.append(this.target);
    document.getElementById('hud')!.append(this.layer);
    m.ev.on('hit',e=>{
      if(!e.killed||e.attacker.isPlayer||e.beast!==m.hunt||!(e.part<-1))return;
      const a=m.hunt!.mountain!.pack.members[-2-e.part];
      if(a)this.cover={pos:a.pos,name:e.attacker.name,until:m.time+1.25};
    });
  }
  dispose(){this.layer.remove();}

  draw(yaw:number,objectives:HTMLElement,status:HTMLElement){
    const {goal,tone,action,left}=mountainCue(this.m,yaw);
    if(objectives.textContent!==goal)objectives.textContent=goal;
    if(status.textContent!==action)status.textContent=action;
    status.className='valleyStep mountainStep '+tone;
    status.style.setProperty('--left',100*left+'%');
  }

  markers(project:Project,w:number,height:number,yaw:number){
    const m=this.m,h=m.hunt!,v=h.mountain!,p=m.player.pos;
    this.layer.hidden=m.over||!h.hp||m.player.state!=='alive';
    if(this.layer.hidden)return;
    const q=v.weakPoint;
    const aim=v.opening&&v.plate>=0?project(q.x,q.y,q.z,false):null;
    this.target.hidden=!aim;
    if(aim){
      this.target.classList.toggle('exposed',!h.armor[v.plate]);
      this.target.style.transform=`translate(${aim[0]}px,${aim[1]}px) translate(-50%,-50%) rotate(45deg)`;
    }
    const compact=height<530||w<810,limit=compact?4:7;
    let count=0;
    const pin=(pos:Pick<Vector3,'x'|'y'|'z'>,up:number,kind:string,text:string,hp?:number,edge=false)=>{
      const pos2d=project(pos.x,pos.y+up,pos.z,edge);
      if(!pos2d||count>=limit)return;
      let [x,y]=pos2d;
      const top=compact?113:152,bottom=height-(compact?72:88),half=text?Math.min(105,14+text.length*(compact?3.1:3.8)):23;
      if(!Number.isFinite(x+y)||!edge&&(x<0||x>w||y<top-35||y>bottom+40))return;
      x=clamp(x,half+6,w-half-6);y=clamp(y,top,bottom);
      if(Math.abs(x-w/2)<half+18&&Math.abs(y-height/2)<46)y=height/2-42;
      for(let i=0;i<count;i++){
        const a=this.pins[i];
        if(Math.abs(a.x-x)<a.half+half&&Math.abs(a.y-y)<30)return;
      }
      if(!this.pins[count]){
        const el=document.createElement('div'),label=document.createElement('span'),bar=document.createElement('i');
        el.append(label,bar);this.layer.append(el);
        this.pins.push({el,label,bar,x,y,half});
      }
      const slot=this.pins[count++],{el,label,bar}=slot;
      slot.x=x;slot.y=y;slot.half=half;
      el.hidden=false;el.className='valleyTag '+kind;
      if(label.textContent!==text)label.textContent=text;
      el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
      bar.hidden=hp===undefined;
      if(hp!==undefined)bar.style.setProperty('--hp',100*hp+'%');
    };
    const threat=incoming(m);
    if(threat)pin(threat.pos,threat.leader?4.2:2,'threat',bearing(yaw,p,threat.pos)+
      (!v.frost&&threat.leader?'JUMP':'DODGE'),threat.hp/threat.maxHp,true);

    const nearest=v.nearest(),fire=v.frost?v.fire():undefined;
    const lure=h.engaged&&fire&&(!nearest||distance(p,fire.pos)<=distance(p,nearest.pos)+10);
    const goal=lure?fire:nearest;
    if(goal&&!v.opening&&!(goal.active&&v.warm)){
      const d=distance(goal.pos,p),close=d<42;
      const label=goal.active?'GOLD RING':v.frost?'BRAZIER':'PILLAR';
      pin(goal.pos,5.3,v.frost&&!goal.active?'ice':'ember',bearing(yaw,p,goal.pos)+label+'  '+Math.round(d)+' m',
        !goal.active&&close?goal.hp/goal.maxHp:undefined,true);
    }
    const slot=m.player.slots[0],box=h.supply,d=distance(box,p);
    if(slot.reserve<slot.def.reserve&&(d<25||!slot.reserve)){
      const label=d<4.5?'RESTOCKING':bearing(yaw,p,box)+'SUPPLIES  '+Math.round(d)+' m';
      pin(box,1.4,'supply',label,undefined,!slot.reserve);
    }
    const foes=v.pack.members.filter(a=>a!==threat&&a.hp&&!a.routed&&a.pos.distanceToSquared(p)<(a.leader?36:23)**2);
    const priority=(a:MountainMinion)=>p.distanceToSquared(a.pos)-(a.phase==='windup'?2000:a.leader?700:a.alert?240:0);
    foes.sort((a,b)=>priority(a)-priority(b));
    for(const a of foes){
      if(count===limit)break;
      const dx=a.pos.x-p.x,dz=a.pos.z-p.z,dy=a.pos.y+(a.leader?1.5:.85)-p.y-m.player.eye;
      const length=Math.hypot(dx,dy,dz);
      if(length>3&&m.col.raycast(p.x,p.y+m.player.eye,p.z,dx/length,dy/length,dz/length,length-.6,hit))continue;
      const danger=a.phase==='windup'||a.phase==='lunge';
      const name=a.leader?(v.frost?'ALPHA':'GUARDIAN'):danger?'!':'';
      pin(a.pos,a.leader?4.2:2,danger?'threat':a.leader?'objective':'mini',name,a.hp/a.maxHp);
    }
    if(this.cover&&m.time<this.cover.until){
      pin(this.cover.pos,1.7+.6*(1.25-this.cover.until+m.time),'cover',this.cover.name+' · Target down');
    }
    for(let i=count;i<this.pins.length;i++)this.pins[i].el.hidden=true;
  }
}

/** Frozen crystals become gold fire circles, broken pillars become supply crosses. */
export function mountainPins(ctx:CanvasRenderingContext2D,m:Match,X:(x:number)=>number,Y:(z:number)=>number,size:number,k:number){
  const v=m.hunt!.mountain!;
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,size,size);ctx.clip();
  for(const site of v.sites){
    const x=X(site.pos.x),y=Y(site.pos.z);
    ctx.lineWidth=1.5;
    if(site.active){
      if(v.frost){
        ctx.strokeStyle='#ffce66';ctx.fillStyle='#ffb02e55';
        ctx.beginPath();ctx.arc(x,y,Math.max(6,fireRadius*k),0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle='#ffdf79';
        ctx.beginPath();ctx.moveTo(x-4,y+1);ctx.lineTo(x+1,y-7);ctx.lineTo(x+4,y+1);
        ctx.arc(x,y+1,4,0,Math.PI);ctx.fill();
      }else{
        ctx.fillStyle='#173e36';ctx.strokeStyle='#9ff8c9';
        ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke();
      }
      continue;
    }
    ctx.fillStyle=v.frost?'#15395d':'#6f3414';ctx.strokeStyle=v.frost?'#98f6ff':'#ffda6e';
    ctx.beginPath();ctx.moveTo(x,y-8);
    if(v.frost){ctx.lineTo(x+5,y);ctx.lineTo(x,y+7);ctx.lineTo(x-5,y);}
    else {ctx.lineTo(x+4,y-4);ctx.lineTo(x+5,y+5);ctx.lineTo(x-5,y+5);ctx.lineTo(x-4,y-4);}
    ctx.closePath();ctx.fill();ctx.stroke();
  }
  ctx.fillStyle='#ff795e';ctx.strokeStyle='#5a1613';ctx.lineWidth=1;
  for(const a of v.pack.members){
    if(!a.hp||a.routed||!a.alert||m.player.dist2(a)>32**2)continue;
    ctx.beginPath();ctx.arc(X(a.pos.x),Y(a.pos.z),a.leader?4:2.5,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  ctx.restore();
}
