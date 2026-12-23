import { Vector3, type Camera, type Object3D } from 'three/webgpu';
import type { Soldier } from '../sim/Soldier';
import type { RigInput, SoldierRig } from '../render/SoldierRig';
import type { Game } from '../Game';

/** Diagnostic sampling reads transforms after the IK solve. A stored anchor
 * alone cannot reveal slip if the leg has run out of reach. */
export class ContactMeter {
  private readonly previous=[new Vector3(),new Vector3()];
  private readonly loaded=[false,false];
  readonly slip=[0,0];
  readonly toes=[new Vector3(),new Vector3()];
  readonly wrists=[new Vector3(),new Vector3()];
  readonly grips=[new Vector3(),new Vector3()];
  readonly error=[0,0];
  readonly held=[false,false];
  gripPeak=0;
  private readonly relative=new Vector3();
  private platform?:Vector3;
  pairs=0;
  peak=0;
  unsupported=0;
  worst=0;
  reset(){
    this.loaded.fill(false);this.slip.fill(0);
    this.peak=this.pairs=this.unsupported=this.worst=0;
    this.gripPeak=0;
    this.held.fill(false);
  }
  sample(rig:SoldierRig,s:Soldier,dt:number,frame?:RigInput){
    if(dt<=0)return;
    rig.root.updateWorldMatrix(true,true);
    if(this.platform!==frame?.platform){this.loaded.fill(false);this.platform=frame?.platform;}
    const contacts=rig.contacts;
    const j=rig.joints;
    for(let i=0;i<2;i++){
      const paw=j.paws[i];
      const socket=rig.interaction.sockets[i];
      if(paw)this.wrists[i].setFromMatrixPosition(paw.mesh.matrixWorld);
      else this.wrists[i].set(0,-.29,0).applyMatrix4(j.armL[i].matrixWorld);
      this.held[i]=!!(j.item.visible&&socket);
      if(this.held[i]&&socket){
        this.grips[i].set(...socket.at).applyMatrix4(j.item.matrixWorld);
        this.error[i]=1000*this.wrists[i].distanceTo(this.grips[i]);
        if(rig.interaction.release[i]<.001)this.gripPeak=Math.max(this.gripPeak,this.error[i]);
      }
      const toe=this.toes[i].set(0,0,-.05).applyMatrix4(rig.boot[i].matrixWorld);
      const contact=this.relative.copy(toe);
      if(frame?.platform){
        contact.sub(frame.platform);
        const angle=frame.platformYaw??0,c=Math.cos(angle),sn=Math.sin(angle);
        contact.set(c*contact.x-sn*contact.z,contact.y,sn*contact.x+c*contact.z);
      }
      const planted=contacts[i].planted;
      const consecutive=planted&&this.loaded[i];
      this.slip[i]=consecutive?1000*contact.distanceTo(this.previous[i]):0;
      if(consecutive){this.peak=Math.max(this.slip[i],this.peak);this.pairs++;}
      this.loaded[i]=planted;
      this.previous[i].copy(contact);
    }
    const walking=contacts===rig.support&&s.state==='alive'&&!s.airborne&&!s.prone&&!s.vehicle&&!s.climbing&&!s.swimming
      &&!s.knockdownT&&s.gait.speed<=2.4&&s.gait.mode!=='dodge';
    this.unsupported=walking&&!this.loaded[0]&&!this.loaded[1]?this.unsupported+dt:0;
    this.worst=Math.max(this.worst,this.unsupported);
  }
}

const f=(n:number)=>n.toFixed(2);
const xyz=(v:Vector3)=>[v.x,v.y,v.z].map(f).join('  ');
export class MotionMonitor {
  readonly meter=new ContactMeter();
  showBones=true;
  showTargets=true;
  private state='';
  private since=0;
  private last=-1;
  private elapsed=0;
  private cost=0;
  private total=0;
  private count=0;
  private ctx:CanvasRenderingContext2D;
  constructor(private canvas:HTMLCanvasElement,private readout:HTMLElement) {
    this.ctx=canvas.getContext('2d')!;
  }
  reset(){
    this.meter.reset();this.state='';this.last=-1;
    this.total=this.elapsed=this.count=0;
  }
  update(s:Soldier,rig:SoldierRig,frame:RigInput,ms:number,extra='',refresh=false){
    const {t,dt}=frame;
    const g=s.gait,a=rig.interaction.layers,j=rig.joints;
    if(t<this.last)this.reset();
    if(g.mode!==this.state){this.state=g.mode;this.since=t;}
    if(dt>0){
      this.meter.sample(rig,s,dt,frame);
      this.total+=ms;this.count++;this.elapsed+=dt;
      if(this.elapsed>=.3||!this.cost){
        this.cost=this.total/this.count;
        this.total=this.count=this.elapsed=0;
      }
    }
    if(!refresh&&t-this.last<.09)return;
    this.last=t;
    const layers:Record<string,number>={stride:frame.move,brake:g.brake,sprint:j.sprint,
      crouch:frame.crouch,prone:frame.prone,fall:frame.lie,
      seated:frame.seated??Number(rig.contacts!==rig.support||!!s.vehicle),dodge:g.dodge,slide:g.slide,swim:+s.swimming,
      air:j.air,landing:j.land,climb:j.climb,revive:j.revive,ready:j.ready,aim:a.aim,wall:a.wall,
      reload:j.reload,inspect:a.look,switch:a.swap,throw:a.toss,reach:a.pickup,impact:rig.interaction.reaction.weight};
    const lines=[g.mode.toUpperCase()+'   '+f(t-this.since)+' s',extra,
      f(g.speed)+' m/s   '+Math.round(g.turnRate*180/Math.PI)+'°/s',
      'XYZ   '+[g.vx,g.vy,g.vz].map(f).join('  '),
      'Fwd '+f(g.forward)+'   Side '+f(g.lateral),
      'Stride '+f(g.stride)+' m   '+f(g.rate)+' Hz',
      'Phase '+Math.floor(s.walkPhase/(2*Math.PI)%1*100)+'%','',
      'LAYER WEIGHTS',...Object.entries(layers).filter(([,k])=>k>.005).map(([n,k])=>
        n.padEnd(9)+' '+('▰'.repeat(Math.round(k*9))).padEnd(9,'·')+'  '+f(k)),
      '','GROUND CONTACT   /   XYZ m'];
    rig.contacts.forEach((q,i)=>{
      lines.push((i?'R':'L')+'   '+(q.planted?'planted   '+this.meter.slip[i].toFixed(3)+' mm':'free'),
        q.planted?'    '+xyz(q.world):'    —');
    });
    lines.push('Peak '+this.meter.peak.toFixed(3)+' mm  ·  '+this.meter.pairs+' pairs',
      'Low-speed gap '+Math.round(this.meter.worst*1000)+' ms','','WRISTS   /   XYZ m',
      ...this.meter.wrists.map((v,i)=>(i?'R   ':'L   ')+xyz(v)),
      'Socket error   /   L  ·  R',
      this.meter.error.map((v,i)=>!this.meter.held[i]?'—':rig.interaction.release[i]>.001?'released':f(v)+' mm').join('  ·  '),
      'Peak held '+f(this.meter.gripPeak)+' mm',
      '',this.cost.toFixed(3)+' ms  ·  '+(extra?'actor views':'rig update'));
    this.readout.textContent=lines.filter((_,i)=>i!==1||extra).join('\n');
  }
  draw(s:Soldier,rig:SoldierRig,camera:Camera) {
    const canvas=this.canvas,ctx=this.ctx,w=canvas.clientWidth,h=canvas.clientHeight;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.clearRect(0,0,w,h);
    if(!this.showBones&&!this.showTargets)return;
    camera.updateMatrixWorld();
    const j=rig.joints;
    const point=(o:Object3D)=>new Vector3().setFromMatrixPosition(o.matrixWorld);
    const project=(p:Vector3)=>{
      const v=p.clone().project(camera);
      return {x:w*(v.x+1)/2,y:h*(1-v.y)/2,visible:Math.abs(v.z)<1};
    };
    const dot=(p:Vector3,color:string,r=4)=>{
      const a=project(p);
      if(!a.visible)return;
      ctx.beginPath();ctx.arc(a.x,a.y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
      ctx.lineWidth=1.5;ctx.strokeStyle='#122323';ctx.stroke();
    };
    const line=(a:Vector3,b:Vector3,color:string)=>{
      const u=project(a),v=project(b);
      if(!u.visible||!v.visible)return;
      ctx.beginPath();ctx.moveTo(u.x,u.y);ctx.lineTo(v.x,v.y);
      ctx.strokeStyle='#092622a8';ctx.lineWidth=4;ctx.stroke();
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
    };
    const hip=point(j.hips),neck=point(j.neck),chest=point(j.chest);
    const bone='#fff2cc',cyan='#6be7f7',mint='#67ffc2',gold='#ffbd68';
    if(this.showBones){
      line(hip,chest,bone);line(chest,neck,bone);line(neck,point(j.head),bone);
      dot(hip,bone);dot(chest,bone);dot(neck,bone);
    }
    const contacts=rig.contacts;
    for(let i=0;i<2;i++){
      if(this.showBones){
        for(const chain of [[hip,point(j.legU[i]),point(j.legL[i]),point(rig.boot[i])],
          [chest,point(j.clavicles[i]),point(j.armU[i]),point(j.armL[i]),this.meter.wrists[i]]]){
          for(let n=1;n<chain.length;n++){line(chain[n-1],chain[n],bone);dot(chain[n],bone,3);}
        }
        const toe=rig.toes[i];
        if(toe.visible){
          line(point(rig.boot[i]),point(toe),bone);dot(point(toe),bone,2);
          line(point(toe),new Vector3(0,0,-.07).applyMatrix4(toe.matrixWorld),bone);
        }
        const paw=j.paws[i];
        if(paw?.mesh.visible)for(const digit of paw.fingers){
          line(this.meter.wrists[i],point(digit),bone);
          line(point(digit),point(digit.children[0]),bone);
        }
      }
      if(this.showTargets){
        const q=contacts[i];
        if(q.planted||(!s.airborne&&!s.vehicle&&!s.swimming&&!s.prone&&!s.climbing&&s.state==='alive')){
          if(q.planted)line(q.world,q.world.clone().addScaledVector(q.normal,.2),mint);
          dot(q.world,q.planted?mint:gold,5);
        }
        if(this.meter.held[i]){
          const grip=this.meter.grips[i];
          line(grip,this.meter.wrists[i],'#ffa2da');
          dot(grip,'#ffa2da',8);
        }
        dot(j.hands[i].clone().applyMatrix4(j.spine.matrixWorld),cyan,5);
        dot(this.meter.wrists[i],bone,2);
      }
    }
    if(this.showTargets&&s.gait.speed>.045){
      const dest=s.pos.clone();dest.x+=s.gait.vx*.21;dest.z+=s.gait.vz*.21;
      line(s.pos,dest,gold);dot(dest,gold);
    }
  }
}

/** Opt-in review HUD. No instrumentation runs in normal gameplay. */
export function observeMatch(game:Game){
  const canvas=document.createElement('canvas'),panel=document.createElement('pre');
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:550';
  panel.style.cssText='position:fixed;right:8px;top:8px;margin:0;max-height:88vh;overflow:auto;background:#102221dc;color:#dcf8ec;padding:14px;z-index:551;font:12px/1.38 Consolas,monospace';
  document.body.append(canvas,panel);
  const watcher=new MotionMonitor(canvas,panel),views=game.views!,update=views.update.bind(views);
  let owner:Soldier|undefined,platform:Vector3|undefined;
  views.update=(dt,cam,film,seek)=>{
    const start=performance.now();
    update(dt,cam,film,seek);
    const elapsed=performance.now()-start;
    const m=game.match!,v=views.actor(m.player);
    if(!v?.root.visible||!v.rig?.root.visible||film){
      watcher.reset();canvas.hidden=true;panel.textContent='Select third person to track your rig';
      return;
    }
    canvas.hidden=false;
    const {solved,skipped,distant}=views.animationCounts;
    const r=m.colossus?.platforms.riders.get(m.player);
    const surface=!r||r.surface==='ladder'?undefined:r.surface==='palm'?r.unit.palms[r.hand]:r.unit.deck;
    if(owner!==m.player||platform!==surface){watcher.reset();owner=m.player;platform=surface;}
    watcher.update(m.player,v.rig,{dt,t:m.time,move:v.moveK,kick:v.kick,crouch:v.crouchK,prone:v.proneK,lie:v.lie,
      seated:v.mount.seated,platform:surface,platformYaw:r?.unit.yaw,reviving:false,ground:()=>0},
      elapsed,solved+' solved · '+skipped+' held · '+distant+' far');
    watcher.draw(m.player,v.rig,cam);
  };
}
