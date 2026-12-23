import * as T from 'three/webgpu'
import {GeoAcc,UNIT,sharedMat} from '../world/Geo'
import type {Walker} from './Walker'
import type {CampActor} from './CampActor'

// The same mesh supplies both the instructor's buckler and the player's guard.
function buckler(){
 const a=new GeoAcc()
 for(const [i,d] of [.79,.74,.648,.26,.18].entries())
   a.prim(UNIT.cyl16,0,0,.023*i,d,.081,d,[0x352935,0xc88639,0x781c24,0x443239,0xf4be5a][i],Math.PI/2)
 for(let i=0;i<12;i++)a.prim(UNIT.ico,.342*Math.cos(i*Math.PI/6),.342*Math.sin(i*Math.PI/6),.072,.049,.049,.049,0x493947)
 return a.build()
}
function sabre(){
 const a=new GeoAcc()
 a.box(0,.415,0,.094,.88,.052,0xddd1b2)
 a.prim(UNIT.cone4,0,.907,0,.137,.163,.082,0xffdb94)
 a.box(0,0,0,.419,.073,.096,0xe1a453)
 a.box(0,-.144,0,.076,.269,.074,0x512d24)
 a.prim(UNIT.ico,0,-.28,0,.13,.13,.13,0xd9a347)
 return a.build()
}
export class Sparring{
 private shield=new T.Mesh(buckler(),sharedMat)
 private other=new T.Mesh(this.shield.geometry,sharedMat)
 private blade=new T.Mesh(sabre(),sharedMat)
 private guardTime=0
 active=false
 x=-52
 z=-14
 against=0
 open=0
 constructor(private scene:T.Scene){
   for(const o of [this.shield,this.other,this.blade]){o.visible=false;scene.add(o)}
 }
 begin(){this.active=true;this.against=this.open=0;this.x=-52;this.z=-14}
 stop(){
   this.active=false;this.guardTime=0
   this.shield.visible=this.blade.visible=this.other.visible=false
 }
 guard(){this.guardTime=.46}
 distance(w:Walker){return Math.hypot(this.x-w.x,this.z-w.z)}
 animate(w:Walker,camera:T.Camera,dt:number,time:number,still:boolean,actor?:CampActor,arena?:(x:number,z:number)=>{x:number,z:number,y:number}){
   this.guardTime=Math.max(0,this.guardTime-dt)
   this.shield.visible=this.guardTime>0
   if(this.shield.visible){
     const rise=still?1:Math.min(1,this.guardTime*10)
     this.shield.position.set(-.241,-.28+.136*rise,-.49).applyQuaternion(camera.quaternion).add(camera.position)
     this.shield.quaternion.copy(camera.quaternion)
     this.shield.scale.setScalar(.62)
   }
   if(!this.active||!actor)return
   const phase=time%2.4
   const range=phase<.48||phase>1.9?1.19:2.07
   const d=this.distance(w)||.01,step=Math.max(-2*dt,Math.min(3.4*dt,d-range))
   const x=this.x+(w.x-this.x)*step/d,z=this.z+(w.z-this.z)*step/d
   const spot=arena?.(x,z)
   this.x=spot?.x??Math.max(-52.9,Math.min(-51.26,x));this.z=spot?.z??Math.max(-15.81,Math.min(-12.53,z))
   const yaw=Math.atan2(this.x-w.x,this.z-w.z)
   actor.tick(dt,this.x,this.z,yaw,Math.abs(step)/Math.max(.001,dt),spot?.y??4.175)
   const arc=still?0:Math.max(0,1-Math.min(phase,2.4-phase)*3.8)
   for(const [i,m] of [this.blade,this.other].entries()){
     m.visible=true
     m.position.set(i?-.335:.337,i&&time<this.open?.715:1.194,-.39).applyQuaternion(actor.root.quaternion).add(actor.root.position)
     m.quaternion.copy(actor.root.quaternion)
     if(i)m.rotateY(Math.PI)
     else{m.rotateX(-.36-1.54*arc);m.rotateZ(-.32+.61*arc)}
   }
 }
 dispose(){
   this.shield.geometry.dispose();this.blade.geometry.dispose()
   for(const o of [this.shield,this.other,this.blade])o.removeFromParent()
 }
}
