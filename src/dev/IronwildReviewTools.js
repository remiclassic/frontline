import {Vector3} from 'three/webgpu';
import {sabreCurve,tipHeight} from '../render/MeleeArt';

// Only used in development review. Store world space samples at simulation
// frequency so a scrub and a slow playback produce the same trail.
export function reviewTools(canvas,redraw){
 const el=id=>document.getElementById(id);
 const layer=document.createElement('canvas');
 layer.width=1152;layer.height=648;
 layer.style.cssText='position:absolute;inset:0;background:none;pointer-events:none';
 canvas.after(layer);
 const ctx=layer.getContext('2d'),pt=new Vector3();
 const world=o=>o.getWorldPosition(new Vector3());
 const histories=[[],[]],probe=new Vector3();
 const ring=Array.from({length:65},()=>new Vector3());
 const orbit={yaw:1,pitch:.22,distance:4};
 const active=()=>el('camera').value==='Orbit';
 canvas.addEventListener('pointerdown',e=>{if(active())canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{
  if(!active()||!canvas.hasPointerCapture(e.pointerId))return;
  orbit.yaw-=e.movementX*.009;
  orbit.pitch=Math.max(.02,Math.min(1.51,orbit.pitch+e.movementY*.008));
  redraw();
 });
 canvas.addEventListener('wheel',e=>{
  if(!active())return;
  e.preventDefault();
  orbit.distance=Math.max(1,Math.min(9,orbit.distance*Math.exp(e.deltaY*.001)));
  redraw();
 },{passive:false});
 const colors=['#69ecff','#ffd580'];
 return {
  reset(){for(const h of histories)h.length=0},
  step(d){
   if(!el('inspect').checked)return;
   [d.hero,d.rival].forEach((r,i)=>{
    const h=histories[i];
    const sample=h.length>=36?h.shift():[new Vector3(),new Vector3()];
    const weapon=i?d.enemy.weapon:d.player.weapon;
    r.root.getWorldPosition(sample[0]);
    r.weapon.localToWorld(sample[1].set(weapon==='sabre'?sabreCurve:0,tipHeight[weapon],0));
    h.push(sample);
   });
  },
  draw(d,camera,view,x,z){
   if(active()||view==='Three-quarter'){
    const free=active(),a=free?orbit.yaw:d.yaw+.87;
    const radius=free?orbit.distance:3.45+d.distance*.52;
    const pitch=free?orbit.pitch:.23;
    camera.position.set(x+radius*Math.cos(pitch)*Math.sin(a),.87+radius*Math.sin(pitch),z+radius*Math.cos(pitch)*Math.cos(a));
    camera.lookAt(x,.87,z);
   }
   ctx.clearRect(0,0,1152,648);
   if(!el('inspect').checked)return;
   camera.updateMatrixWorld();
   function project(v){
    pt.copy(v).project(camera);
    return [576*(1+pt.x),324*(1-pt.y)];
   }
   function path(points,color,width=2){
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;
    for(const v of points)ctx.lineTo(...project(v));
    ctx.stroke();
   }
   function dot(v,color,size=5){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(...project(v),size,0,Math.PI*2);ctx.fill();
   }
   [d.hero,d.rival].forEach((r,i)=>{
    if(!r.root.visible)return;
    const f=i?d.enemy:d.player,color=colors[i],hip=world(r.hips),chest=world(r.spine),head=world(r.head);
    path([hip,chest,head],color);
    const center=hip.clone().multiplyScalar(.48).addScaledVector(chest,.36).addScaledVector(head,.16);
    const ground=center.clone().setY(.01);
    path([center,ground],'#fff');dot(center,'#fff');dot(ground,'#fff',3);
    for(let j=0;j<2;j++){
     const foot=world(r.boot[j]);
     path([hip,world(r.legU[j]),world(r.legL[j]),foot],color);
     path([chest,world(r.armU[j]),world(r.armL[j]),world(r.paws[j].mesh)],color);
     dot(foot,foot.y<.018?'#85ff84':'#ff796c');
     if(i||j)dot(r.weapon.localToWorld(new Vector3(0,j?0:-.144,0)),'#ff78de',4);
    }
    const h=histories[i];
    path(h.map(a=>a[0]),color,3);path(h.map(a=>a[1]),'#fff2a9',2);
    if(el('reach').checked){
     const release=f.phase==='release';
     for(let k=0;k<=64;k++){
      const a=k*Math.PI/32;
      const x=Math.sin(a),z=Math.cos(a);
      ring[k].set(f.x+x*f.reach,.01,f.z+z*f.reach);
      // Sample the same bearing and extension test as the simulation.
      // Eligibility (teams, invulnerability, hits already spent) is separate.
      if(release&&k<64)for(let step=1;step<=14;step++){
       const distance=f.reach*step/14;
       probe.set(f.x+x*distance,.012,f.z+z*distance);
       if(f.touches(probe,distance)){
        const [px,py]=project(probe);
        ctx.fillStyle='#ff9264aa';ctx.fillRect(px-1.5,py-1.5,3,3);
       }
      }
     }
     path(ring,f.phase==='release'?'#ff6655':'#ffffff55');
    }
   });
  }
 };
}
