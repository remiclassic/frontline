import { Vector3 } from 'three/webgpu';
import { clamp, dampAngle, lerp, smoothstep, yawTo } from './core/math';
import { keyName } from './core/Bindings';
import { Skyfleet } from './render/Skyfleet';
import type { Skydrop } from './sim/Skydrop';
import type { Game } from './Game';
import './ui/skyfall.css';

/** Framing and controls for the opening flight. Only Skydrop moves the actors. */
export class SkyfallSession {
  private fleet:Skyfleet;
  private overlay=document.createElement('div');
  private eye=new Vector3();
  private aim=new Vector3();
  private yaw=0;
  private pitch=.37;
  private cut=false;
  private title:HTMLElement;
  private readout:HTMLElement;
  private hint:HTMLElement;
  private meter:HTMLElement;
  private ring:HTMLElement;

  constructor(private g:Game, private drop:Skydrop) {
    this.fleet=new Skyfleet(g.gr.scene);
    this.fleet.clear();
    const el=this.overlay;
    el.id='skyFlight';
    el.innerHTML='<div class="sky-banner"><small></small><strong></strong><div class="sky-track"><i></i></div></div>'+
      '<div class="sky-touchdown"><span></span></div><div class="sky-hint"></div>';
    this.title=el.querySelector('small')!;
    this.readout=el.querySelector('strong')!;
    this.meter=el.querySelector('i')!;
    this.ring=el.querySelector('.sky-touchdown')!;
    this.hint=el.querySelector('.sky-hint')!;
    document.getElementById('hud')!.append(el);
  }

  board() {
    const g=this.g, m=g.match!, ship=this.drop.ships[m.player.team];
    document.body.dataset.sky='aboard';
    this.yaw=g.pc!.yaw=ship.yaw;
    m.player.showBody=true;
    this.title.textContent='Skyfall  ·  '+m.squadName(m.player.team,m.player.squad)+'  /  '+m.teams[m.player.team].length+' aboard';
    const key=(id:string)=>keyName(g.settings.data.binds[id]??id);
    this.hint.textContent=g.touch?'Tap JUMP to launch with your squad':'Jump  [ '+key('Space')+' ]     ·     Shop  [ '+key('Digit9')+' ]';
    this.ring.hidden=true;
    this.frame(0);
  }

  frame(dt:number) {
    const {g,drop}=this, m=g.match!, inp=g.input, pc=g.pc!, cam=g.gr.camera;
    const player=m.player, ship=drop.ships[player.team], rider=drop.player;
    const reduced=g.settings.data.reducedMotion;
    const goal=m.objectives[0].def;
    if (inp.hit('Space')) drop.jump();
    if (drop.phase==='gliding' && inp.active) {
      const sensitivity=.0021*g.settings.data.sens;
      this.yaw-=inp.mouseDX*sensitivity;
      this.pitch=clamp(this.pitch+inp.mouseDY*sensitivity*(g.settings.data.invertY?-1:1),.1,.96);
    }
    drop.steer(Number(inp.down('KeyD'))-Number(inp.down('KeyA'))+inp.moveX,
      Number(inp.down('KeyW'))-Number(inp.down('KeyS'))+inp.moveY,this.yaw);
    m.update(dt);
    this.fleet.update(drop,reduced);
    if(!drop.active){
      delete document.body.dataset.sky;
      this.fleet.dispose();
      player.yaw=pc.yaw=yawTo(goal.x-player.pos.x,goal.z-player.pos.z);
      player.pitch=pc.pitch=-.05;
      inp.withoutControls(()=>pc.update(0));
      g.audio.uiClick();
      g.ui.toast('Touchdown','Secure '+goal.name,'f');
      return;
    }

    let fov=60;
    const c=Math.cos(ship.yaw),s=Math.sin(ship.yaw);
    const local=(v:Vector3,x:number,y:number,z:number)=>v.set(c*x+s*z,y,c*z-s*x).add(ship.pos);
    if (drop.phase==='aboard') {
      const sway=reduced?0:Math.sin(drop.time*1.4)*.09;
      local(this.eye,sway,2.36,5.15);
      local(this.aim,0,1.2,-2);
      this.readout.textContent='Auto jump in '+drop.jumpIn.toFixed(1)+' s';
      this.meter.style.transform='scaleX('+drop.jumpIn/4+')';
    } else {
      const elapsed=drop.time-rider.depart;
      if(!this.cut) {
        this.cut=true;
        g.audio.whistle();
        document.body.dataset.sky='glide';
        this.title.textContent='Landing zone  /  '+goal.name;
        this.hint.textContent=g.touch?'Steer with the stick  ·  Drag to look':'Steer with movement keys  ·  Mouse to look';
      }
      const height=Math.max(0,player.pos.y-rider.target.y);
      const final=smoothstep(3,0,height);
      player.yaw=rider.heading;
      pc.yaw=this.yaw;
      if (elapsed<1.53 && !reduced) {
        // Cut to a quarter view for the leap, with the open deck still visible.
        local(this.eye,-17,5,-19);
        local(this.aim,0,2,0).lerp(player.pos,.32);
        fov=55;
      } else {
        const finish=smoothstep(.75,1,rider.progress);
        this.yaw=dampAngle(this.yaw,yawTo(goal.x-player.pos.x,goal.z-player.pos.z),finish*4,dt);
        const pitch=lerp(this.pitch,.13,finish);
        const distance=lerp(8.2,3.4,final), back=Math.cos(pitch)*distance;
        this.aim.copy(player.pos).y+=1.65;
        this.eye.set(Math.sin(this.yaw)*back,Math.sin(pitch)*distance,Math.cos(this.yaw)*back).add(this.aim);
        this.eye.y=Math.max(this.eye.y,g.terrain.heightAt(this.eye.x,this.eye.z)+1.25);
        fov=66;
      }
      this.readout.textContent=Math.ceil(height)+' m  ·  '+(rider.progress>.71?'Landing':'Gliding');
      if (rider.progress>.71) this.hint.textContent='Touchdown ahead  ·  Hold '+goal.name;
      this.meter.style.transform='scaleX('+rider.progress+')';
    }
    cam.position.copy(this.eye);
    cam.rotation.order='YXZ';
    cam.lookAt(this.aim);
    if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
    cam.updateMatrixWorld();
    if (drop.phase==='gliding') {
      const pos=this.aim.copy(rider.target);
      pos.y+=.85;
      pos.project(cam);
      this.ring.hidden=pos.z>1||Math.abs(pos.x)>.96||Math.abs(pos.y)>.88||rider.progress>.96;
      this.ring.style.left=50*(1+pos.x)+'%';
      this.ring.style.top=50*(1-pos.y)+'%';
    }
  }

  dispose(){
    delete document.body.dataset.sky;
    this.overlay.remove();
    this.fleet.dispose();
  }
}
