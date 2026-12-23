import type {BufferGeometry} from 'three/webgpu'
import {Surface} from './TimberFinish'
import type {GameRenderer} from '../render/Renderer'

// Fixed Treatment B for the opt-in release build. No alternate colour buffers.
export function paintTimber(g:BufferGeometry,glass:Float32Array,kinds:number[]){
 const {normal:n,color,uv}=g.attributes
   for(let i=0;i<color.count;i++){
    const x=n.getX(i),y=n.getY(i),z=n.getZ(i)
    const kind=kinds[i]===Surface.Axe?Surface.Axe:uv.getY(i)>.125?8:Math.floor(uv.getX(i)*8)
    const key=Math.max(0,.52*x+.76*y+.39*z)
    const edge=Math.sin(Math.PI*Math.min(1,Math.abs(y))**.82)**2
    const sweep=key*key*(3-2*key)
    const shade=1-sweep
    let gain=.92+.21*sweep
    let gold=0,cool=0
    switch(kind){
     case 1: gain*=.84;cool=.12*sweep+.16*edge;break
     case 2: gain*=.98;gold=.28*sweep+.21*edge;break
     case 3: cool=.018*sweep;break
     case 4: gain*=y<-.08?.68:1.04;gold=.038*edge;break
     case 5: gain*=.93;break
     case 8: gain*=1.055;gold=.087*edge*(.25+sweep);break
    }
    const a=3*i,v=color.array
    v[a]=v[a]*gain+(gold+cool*.58)
    v[a+1]=v[a+1]*gain+(gold*.52+cool*.81)
    v[a+2]=v[a+2]*gain*(1+.12*shade)+(gold*.20+cool)
    if(glass[i]>0)glass[i]*=.79+.29*key
   }
}

import {Color} from 'three/webgpu'
const warm=new Color(0xffdfad),sky=new Color(0xb5cdff),earth=new Color(0x967f98)
export function campLight(g:GameRenderer,draw:()=>void){
 if(!g.artWarcamp)return draw()
 const {sun:s,hemi:h}=g
 const a=s.intensity,b=h.intensity,r=s.shadow.radius,day=Math.min(1,a/1.8)
 const sun=s.color.clone(),top=h.color.clone(),ground=h.groundColor.clone()
 try{
  s.color.lerp(warm,.49*day);s.intensity*=1+day*.26
  h.color.lerp(sky,.46*day);h.groundColor.lerp(earth,.36*day)
  h.intensity*=1+.09*day;s.shadow.radius=r*1.48
  return draw()
 }finally{
  s.color.copy(sun);h.color.copy(top);h.groundColor.copy(ground)
  s.intensity=a;h.intensity=b;s.shadow.radius=r
 }
}
