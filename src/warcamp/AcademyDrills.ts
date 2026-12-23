import * as T from 'three/webgpu'
import {GeoAcc,UNIT,sharedMat} from '../world/Geo'
import {raySphere} from '../world/Colliders'
import {WEAPONS,type ClassId} from '../config'
import {progressStore} from '../core/CaptainStorage'
import {CampActor,type Emote} from './CampActor'
import type {Walker} from './Walker'
import type {Game} from '../Game'

import {Sparring} from './AcademySparring'
import {dailyOrder,drillPanel,instructors,postScore,recordPrefix,watchAccess,type Drill} from './AcademyOrders'
import {deckHeight,towers,towerZ} from './AcademyLayout'
const roster:[ClassId,number,number,number,Emote][]=[
 ['leader',-55,-12,-1.7,'point'],['engineer',-35.89,-4.59,0,'study'],
 ['marksman',-47.52,-17.6,.35,'signal'],['support',-54.9,-16.46,-.91,'stretch'],
 ['scout',-49.19,-11.47,.5,'salute']
]
const claret=0x962333,brass=0xffba51,iron=0x413842,oak=0x854b2d
function rig(kind:'post'|'wolf'|'plate'|'crate'){
 const a=new GeoAcc()
 if(kind==='post'){
   a.prim(UNIT.cyl,0,-.69,0,.19,1.54,.19,oak)
   a.box(0,0,0,2.15,.131,.139,oak)
   a.prim(UNIT.cyl,0,0,0,.61,.81,.61,iron)
   for(const s of [-1,1]){
     a.prim(UNIT.cyl,0,s*.36,0,.64,.08,.64,brass)
     a.prim(UNIT.cyl,s*.91,0,0,.33,.52,.33,claret)
   }
 }else if(kind==='crate'){
   a.box(0,0,0,.87,.88,.82,oak)
   for(const s of [-1,1]){
     a.box(s*.35,0,0,.089,.91,.85,iron)
     a.box(0,0,.425,.93,.086,.06,brass,0,0,s*.78)
   }
 }else{
   a.box(0,-.71,0,.16,1.47,.16,iron)
   if(kind==='wolf'){
     a.prim(UNIT.ico1,0,.12,0,1.27,1.03,.36,0x443447)
     for(const s of [-1,1]){
       a.prim(UNIT.cone4,s*.391,.59,0,.65,.64,.27,oak,0,0,-s*.35)
       a.box(s*.24,.24,.201,.246,.076,.04,brass,0,0,s*.39)
     }
   }
 }
 if(kind!=='crate')for(const [i,d] of [.78,.65,.39,.2].entries())
   a.prim(UNIT.cyl16,0,kind==='wolf'?-.161:0,.32+i*.031,d*(kind==='plate'?1.47:.79),.071,d*(kind==='plate'?1.47:.79),[iron,brass,claret,0xffe2a3][i],Math.PI/2)
 return new T.Mesh(a.build(),sharedMat)
}

// A local exercise. Never spawn a Soldier in the simulation or consume inventory.
export class AcademyDrills{
 private spindle?:import("../world/Colliders").Collider
 private spar:Sparring
 private daily?:ReturnType<typeof dailyOrder>
 private team=''
 private speaker=-1
 private actors:CampActor[]=[]
 private clock=0
 private time=0
 private cooldown=0
 private points=0
 private shots=0
 private rounds=0
 private reload=0
 private prior?:{first:boolean,item:string}
 private dir=new T.Vector3()
 private end=new T.Vector3()
 private hit={t:0,nx:0,ny:0,nz:0,mat:0}
 private guarded=-1
 private cue=''
 private until=0
 private props=[rig('post'),rig('wolf'),rig('plate'),rig('crate')]
 private down=[0,0,0,0]
 mode:Drill|''=''
 constructor(private g:Game,private w:Walker){
   this.spar=new Sparring(g.gr.scene)
   for(const mesh of this.props)g.gr.scene.add(mesh)
   this.animate(0)
 }
 get zone(){
   const {x,z}=this.w
   if(x< -55.94||x> -48.86||z> -10.4||z< -31.5)return ''
   return z> -18.3?'sabre':'rifle'
 }
 private contact(){
   const {x,z}=this.w
   if(Math.hypot(x+51.93,z+18.78)<1.41)return 5
   return roster.findIndex(([,u,v],i)=>(!this.g.touch||i<3)&&Math.hypot(x-u,z-v)<1.36)
 }
 get prompt(){
   const ladder=watchAccess(this.w)
   if(ladder)return ladder.title
   const person=this.contact()
   if(person>=0)return person===5?'Company scores · Daily order':'Talk to '+instructors[person][0]

   return !this.zone?'':this.zone==='sabre'?'Sabre drill · Strike and parry':'Cover drill · 30 seconds'
 }
 interact(open:()=>void){
   const ladder=watchAccess(this.w)
   if(ladder){ladder.use();return true}
   this.speaker=this.contact()
   if(this.speaker>=0){
     this.actors[this.speaker]?.emote('talk',false)
     open();return true
   }
   if(!this.zone)return false
   this.start();return true
 }
 panel(){return drillPanel(this.speaker)}
 order(id:string,team=''){
   if(this.mode)return
   if(id==='tower'){this.w.teleport(towers[0],towerZ,Math.PI,deckHeight);return}
   const daily=id==='daily'?dailyOrder():undefined
   const mode=daily?.mode??id
   if(mode==='duel'||mode==='sabre')this.w.teleport(-52,-12,0)
   else if(mode==='rifle')this.w.teleport(-51.6,-20.2,0)
   else return
   this.w.pitch=-.07
   this.start()
   this.team=team==='Red'||team==='Gold'?team:''
   this.daily=daily
   if(mode==='duel'){
     this.spindle=this.g.col.all.find(c=>c.x===-52&&c.z===-14&&c.hx===.25)
     if(this.spindle)this.g.col.remove(this.spindle)
     this.spar.begin()
   }
 }
 start(){
   if(!this.zone||this.mode)return
   const w=this.w
   this.mode=this.zone
   this.prior={item:w.item,first:w.first}
   w.poseFirst(true);w.item=this.mode
   this.time=this.cooldown=this.shots=this.points=this.reload=this.until=0
   this.guarded=-1;this.down.fill(0);this.rounds=WEAPONS.rifle.mag
 }
 stop(){
   if(!this.prior)return
   if(this.spindle){this.g.col.restore(this.spindle);this.spindle=undefined}
   this.spar.stop();this.daily=undefined;this.team=''
   this.w.item=this.prior.item;this.w.rangeSwing=0
   this.w.poseFirst(this.prior.first)
   this.mode='';this.prior=undefined;this.down.fill(0)
 }
 animate(dt:number){
   const {g,w}=this
   const near=Math.hypot(w.x+49,w.z+16)<36
   if(near&&!this.actors.length)this.actors=roster.slice(0,g.touch?3:5).map(([cls],i)=>new CampActor(g,821+i,cls))
   const last=this.clock
   this.clock+=dt
   this.spar.animate(w,g.gr.camera,dt,this.time,g.settings.data.reducedMotion,this.actors[0])
   this.actors.forEach((actor,i)=>{
     if(i===0&&this.spar.active)return
     const [,x,z,yaw,gesture]=roster[i]
     if(!near||Math.hypot(x-w.x,z-w.z)<.81||g.touch&&i>2){actor.root.visible=false;return}
     if(Math.floor((last+i)/6)!==Math.floor((this.clock+i)/6))actor.emote(gesture,false)
     actor.detailRange=g.touch?9:16
     actor.tick(dt,x,z,yaw,0)
   })
   const [post,wolf,plate,crate]=this.props
   const t=this.mode?this.time:g.settings.data.reducedMotion?0:this.clock
   post.position.set(-52,5.49,-14)
   post.rotation.y=Math.PI*2*(t/2.4)
   wolf.position.set(-51.78+1.78*Math.sin(t*1.23),5.49,-24.23)
   plate.position.set(-51,5.91-Math.min(1,Math.max(0,Math.sin(t*1.81)*3))*1.33,-28.54)
   crate.position.set(-49.91,4.45,-26.39)
   this.props.forEach((m,i)=>{
     this.down[i]=Math.max(0,this.down[i]-dt)
     m.visible=near&&(i!==3||!this.down[i])&&(i!==0||!this.spar.active)
     m.rotation.x=this.down[i]&&!g.settings.data.reducedMotion?Math.min(1,this.down[i]*5)*1.39:0
   })
 }
 private flash(text:string){this.cue=text;this.until=this.time+.52}
 guard(){
   if(this.mode!=='sabre')return
   const cycle=Math.floor(this.time/2.4)
   if(this.guarded===cycle)return
   const left=2.4-this.time%2.4
   this.spar.guard()
   if(left>.8||(this.spar.active?this.spar.distance(this.w):Math.hypot(this.w.x+52,this.w.z+14))>2.6)return
   this.guarded=cycle
   const parry=left<.32
   if(this.spar.active){
     this.spar.open=this.time+left+(parry?1.37:.73)
     this.flash(parry?'Parry · Counter now':'Guard · Counter now')
   }else{this.points+=parry?3:1;this.flash(parry?'Parry +3':'Guard +1')}
   this.g.audio.play('thud','sfx',.54,1.45)
 }
 refill(){
   if(this.mode==='rifle'&&!this.reload&&this.rounds<WEAPONS.rifle.mag)this.reload=WEAPONS.rifle.reload
 }
 private strike(){
   if(!this.mode)return
   const g=this.g,cam=g.gr.camera,o=cam.position,d=cam.getWorldDirection(this.dir)
   const melee=this.mode==='sabre',def=WEAPONS[this.mode]
   this.shots++;this.cooldown=60/def.rpm;this.w.rangeSwing=.31
   let best=melee?def.range:24,id=-1
   if(g.col.raycast(o.x,o.y,o.z,d.x,d.y,d.z,best,this.hit))best=this.hit.t
   if(!melee&&this.g.terrain)best=Math.min(best,this.g.terrain.raycast(o.x,o.y,o.z,d.x,d.y,d.z,best,.2))
   const test=(i:number,x:number,y:number,z:number,r:number)=>{
     if(this.down[i])return
     const dist=raySphere(o.x,o.y,o.z,d.x,d.y,d.z,x,y,z,r)
     if(dist<best){best=dist;id=i}
   }
   if(!this.spar.active)this.props.forEach(({position:p},i)=>{
     if(melee===(i===0))test(i,p.x,p.y,p.z,.59)
   })
   if(melee){
     if(this.spar.active){
       if(this.time<this.spar.open)test(8,this.spar.x,5.42,this.spar.z,.66)
       else this.flash('Guard first')
     }else{
       test(4,-53.89,5.47,-14,.69);test(5,-50.24,5.47,-15,.69)
       test(6,-54,5.34,-18.6,.51);test(7,-50,5.34,-18.6,.51)
     }
   }
   this.end.copy(o).addScaledVector(d,best)
   if(melee){
     g.audio.play('thud','sfx',.44,1.22)
     if(id>=0)g.effects?.accent('slash',this.end.x,this.end.y,this.end.z,.64,0xffe3a4)
   }else{
     g.audio.shot(def.snd,o.x,o.y,o.z,true)
     g.effects?.rangeShot(o,this.end,id>=0,this.mode)
     if(!--this.rounds)this.refill()
   }
   if(id<0)return
   if(id===8)this.spar.open=0
   if(id>0&&id<4)this.down[id]=id===3?4:.84
   this.points++;g.audio.hit(true,false);this.flash('Hit +1')
 }
 tick(dt:number){
   if(!this.mode)return ''
   if(!this.zone||(this.mode==='sabre'&&this.w.z< -19.3)||(this.mode==='rifle'&&this.w.z> -17.5)){this.stop();return 'Left the court'}
   const prev=this.time
   this.time+=dt;this.cooldown-=dt
   const melee=this.mode==='sabre',input=this.g.input
   if(this.spar.active&&(this.points>=3||this.spar.against>=3||this.time>=30)){
     const result=(this.points===this.spar.against?'Draw':this.points>this.spar.against?'Bout won':'Drillmaster wins')+' · '+this.points+' to '+this.spar.against
     this.stop();return result
   }
   if(this.time>=30){
     const key=recordPrefix+this.mode
     const who=this.team||this.g.identity?.captain.name||'Captain'
     const posted=postScore(this.daily?'day.'+this.daily.day:this.mode,who,this.points)
     const order=this.daily?(this.points>=this.daily.quota?'Order complete · ':'Order missed · '):''
     let best=this.points,saved=false
     try{
       const store=progressStore()
       best=Math.max(Number(store.getItem(key))||0,best)
       store.setItem(key,String(best));saved=true
     }catch{}
     this.stop()
     return order+this.points+' points · '+this.shots+' attempts'+(saved?' · Best '+best:'')+(posted?'':' · Board unavailable')
   }
   if(this.reload>0&&(this.reload=Math.max(0,this.reload-dt))===0)this.rounds=WEAPONS.rifle.mag
   if(input.btnPressed[2])this.guard()
   if(!this.reload&&this.cooldown<=0&&(input.btnPressed[0]||input.buttons[0]))this.strike()
   if(melee&&Math.floor(prev/2.4)!==Math.floor(this.time/2.4)&&this.guarded!==Math.floor(prev/2.4)){
     if((this.spar.active?this.spar.distance(this.w):Math.hypot(this.w.x+52,this.w.z+14))>1.68)this.flash('Evaded')
     else if(this.spar.active){this.spar.against++;this.flash('Touch against')}
     else{this.points=Math.max(0,this.points-1);this.flash('Tagged')}
   }
   const hint=melee?(this.time%2.4>1.6?'Guard now':'Strike · Guard on cue'):this.reload?'Reloading':this.rounds+' rounds'
   if(this.spar.active)return this.points+' – '+this.spar.against+' · '+Math.ceil(30-this.time)+'s · '+(this.until>this.time?this.cue:this.time<this.spar.open?'Counter now':this.time%2.4>1.6?'Guard now':'Wait for the swing')
   return (this.team?this.team+' · ':'')+Math.ceil(30-this.time)+'s · '+this.points+(this.daily?'/'+this.daily.quota:'')+' pts · '+(this.until>this.time?this.cue:hint)
 }
 dispose(){
   this.stop()
   this.spar.dispose()
   this.actors.forEach(a=>a.dispose())
   this.props.forEach(m=>{m.removeFromParent();m.geometry.dispose()})
 }
}
