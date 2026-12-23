import {LOOK} from '../src/render/Look'
import {uniform} from 'three/tsl'
const query=new URLSearchParams(location.search)
const enabled=import.meta.env.DEV&&query.has('fort')&&query.has('ironwild')
export const inkWeight=uniform(enabled&&query.has('noInk')?0:1)
const batches=new Set<Function>()
let mode=enabled?query.get('ironwild'):'V5'
export function register(g:any,ao:any,glass:any){
 if(!enabled)return
 const {position:p,normal:n,color,uv}=g.attributes
 const base=color.array.slice(),glow=glass.slice()
 function paint(k:string){
  color.array.set(base);glass.set(glow)
  if(k!=='V5'){
   const art=k!=='A',cinema=k==='C'
   for(let i=0;i<color.count;i++){
    const x=n.getX(i),y=n.getY(i),z=n.getZ(i),h=p.getY(i)
    const kind=uv.getY(i)>.125?8:Math.floor(uv.getX(i)*8)
    const key=Math.max(0,.52*x+.76*y+.39*z)
    const edge=Math.sin(Math.PI*Math.min(1,Math.abs(y))**.82)**2
    const sweep=key*key*(3-2*key)
    const shade=1-sweep
    const joint=cinema?Math.pow(ao?.[i]??1,kind===3?1.6:.74):1
    let gain=joint*(art?.92+.21*sweep:1)
    let gold=0,cool=0
    switch(kind){
     case 1: gain*=.84;cool=art?.12*sweep+.16*edge:.025;break
     case 2: gain*=.98;gold=art?.28*sweep+.21*edge:.04;break
     case 3: gain*=cinema?.65+.42*Math.min(1,Math.max(0,h)):1;cool=.018*sweep;break
     case 4: gain*=y<-.08?.68:1.04;gold=art?.038*edge:0;break
     case 5: gain*=.93;break
     case 8: gain*=1.055;gold=art?.087*edge*(.25+sweep):0;break
    }
    const a=3*i,v=color.array
    v[a]=v[a]*gain+joint*(gold+cool*.58)
    v[a+1]=v[a+1]*gain+joint*(gold*.52+cool*.81)
    v[a+2]=v[a+2]*gain*(1+.12*shade)+joint*(gold*.20+cool)
    if(glow[i]>0)glass[i]*=.79+.29*key
   }
  }
  color.needsUpdate=true;g.attributes.glassLight.needsUpdate=true
 }
 batches.add(paint);paint(mode!)
 g.addEventListener('dispose',()=>batches.delete(paint))
}
if(enabled)Object.assign(window,{ironStudy:(m:string,ink=true)=>{
 if(mode!==m){mode=m;batches.forEach(fn=>fn(m))}
 inkWeight.value=+ink
}})
export function relight(g:any,draw:()=>void){
 if(!enabled||mode==='V5')return draw()
 const {sun:s,hemi:h}=g,far=LOOK.fogFar,near=LOOK.fogNear
 const [sun,sky,ground]=[s.color.clone(),h.color.clone(),h.groundColor.clone()]
 const a=s.intensity,b=h.intensity,f=far.value,l=near.value,r=s.shadow.radius
 const day=Math.min(1,a/1.8),art=mode!=='A'
 try{
  s.color.lerp(sun.clone().set(0xffdfad),.49*day)
  s.intensity*=1+day*(art?.26:.14)
  h.color.lerp(sky.clone().set(0xb5cdff),.46*day)
  h.groundColor.lerp(ground.clone().set(0x967f98),.36*day)
  h.intensity*=1+.09*day
  if(art)s.shadow.radius=r*1.48
  if(mode==='C'){near.value=Math.min(l,17);far.value=f*.74}
  return draw()
 }finally{
  s.color.copy(sun);h.color.copy(sky);h.groundColor.copy(ground)
  s.intensity=a;h.intensity=b;far.value=f;near.value=l;s.shadow.radius=r
 }
}
