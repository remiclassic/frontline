import {hash2} from '../core/math'
import type {MapDef} from './MapDef'
import type {Terrain} from './Terrain'
import type {NavGrid} from './NavGrid'
import type {PathBed} from './ForestFloor'
import type {Hero,Support} from './WoodlandHeroes'

type RGB=[number,number,number]
type Layer=Hero|Support
interface Profile {leaf:RGB; plant:RGB; rock:RGB; density:number; fungi:number; soil:RGB}
const profiles:Record<string,Profile>={
 woodland:{leaf:[1,.88,.62],plant:[.86,1,.82],rock:[.96,1,.94],density:.5,fungi:.19,soil:[.91,.94,.84]},
 autumn:{leaf:[1.48,.59,.21],plant:[1.15,.84,.47],rock:[1.06,.94,.8],density:.66,fungi:.28,soil:[.99,.85,.72]},
 pine:{leaf:[.78,.68,.42],plant:[.61,.86,.8],rock:[.82,.92,1],density:.49,fungi:.22,soil:[.81,.91,.85]},
 winter:{leaf:[1,1,1],plant:[.82,.96,1.1],rock:[1.1,1.27,1.52],density:.28,fungi:0,soil:[.86,.91,.98]},
 rain:{leaf:[.65,.94,.38],plant:[.58,1.15,.78],rock:[.74,1,.85],density:.77,fungi:.33,soil:[.74,.89,.72]},
 marsh:{leaf:[.75,.77,.38],plant:[.67,.93,.55],rock:[.73,.87,.71],density:.68,fungi:.38,soil:[.71,.8,.69]},
 coast:{leaf:[1.26,1,.55],plant:[1,.96,.57],rock:[1.19,1.07,.87],density:.34,fungi:.05,soil:[1,.95,.82]},
 ash:{leaf:[.64,.41,.24],plant:[.73,.53,.34],rock:[.69,.61,.57],density:.27,fungi:0,soil:[.76,.69,.66]},
 ancient:{leaf:[.91,.6,1.13],plant:[.65,1,.93],rock:[.84,.93,1.04],density:.7,fungi:.31,soil:[.8,.89,.83]},
}
const species=['pine','fir','cedar','snowpine','crownpine','larch','broad','oak','maple','birch','elderFig','wisteria','jungle','olive','palm','dead','cypress']
export function habitat(map:MapDef){
 const b=map.biome||''
 if(map.season==='Winter'||map.weather.precip==='snow'||/snow|glaci|tundra|frost/i.test(b))return 'winter'
 if(/marsh|wetland|sunken/i.test(b))return 'marsh'
 if(/volcanic|churned|ashkin|gorge/i.test(b))return 'ash'
 if(map.season==='Autumn'||(!map.season&&['oakheart','reactor'].includes(map.id)))return 'autumn'
 if(/rainforest|inlets|tropical/i.test(b))return 'rain'
 if(/coast|port|desert|expanse|isles/i.test(b))return 'coast'
 if(/old-growth/i.test(b))return 'ancient'
 if(/mountain|alpine/i.test(b))return 'pine'
 return 'woodland'
}
type TerrainInput=Pick<Terrain,'isWild'|'heightAt'|'half'|'colors'|'N'>
export function planFloor(map:MapDef,t:Terrain,inst:Record<string,number[]>,nav:Pick<NavGrid,'isBlocked'>,
 paths:PathBed[],trench:(x:number,z:number)=>number,water:number,compact:boolean){
 const zone=habitat(map),camp=map.id==='warcamp',cold=zone==='winter'
 const batches=new Map<Layer,number[]>(),canopy=new Set<number>(),soil=new Set<number>()
 const half=t.half-100,cell=(x:number,z:number)=>Math.floor(x/12)*65536+Math.floor(z/12)
 const inside=(x:number,z:number)=>Math.max(Math.abs(x),Math.abs(z))<half-2&&
  !(camp&&x>=-105&&x<=-73&&z>=-25&&z<=7)
 if(map.id==='ebbgate'||map.id==='ledger')water=Math.max(water,3.8)
 const dry=(x:number,z:number)=>t.heightAt(x,z)>water+.45&&t.isWild(x,z)&&trench(x,z)>5&&!nav.isBlocked(x,z)
 function clear(x:number,z:number,r:number){
  if(!inside(x,z)||!dry(x,z))return false
  for(const p of paths)if(Math.abs(p[0]-x)<p[2]+r+.7&&Math.abs(p[1]-z)<p[3]+r+.7)return false
  const y=t.heightAt(x,z)
  for(const [dx,dz] of [[r,0],[-r,0],[0,r],[0,-r]]){
   if(!dry(x+dx,z+dz)||Math.abs(t.heightAt(x+dx,z+dz)-y)>.09+r*.38)return false
  }
  return true
 }
 function put(id:Layer,x:number,y:number,z:number,s:number,aspect:number,yaw:number,tint:RGB){
  let data=batches.get(id)
  if(!data)batches.set(id,data=[])
  const f=.87+.22*hash2(Math.round(x*31),Math.round(z*31),830)
  data.push(x,y,z,s,aspect,yaw,tint[0]*f,tint[1]*f,tint[2]*f)
 }
 for(const kind of species){
  const rows=inst[kind]??[]
  for(let i=0;i<rows.length;i+=9){
   const x=rows[i],z=rows[i+2]
   if(inside(x,z))canopy.add(cell(x,z))
  }
 }
 // Big Valley's playable pines are separate, movable actors. Use their
 // existing forest-floor anchors without touching the falling tree system.
 if(map.id==='big-valley')for(const k of ['stump','log','fern','pebble']){
  const a=inst[k]??[]
  for(let i=0;i<a.length;i+=9)if(inside(a[i],a[i+2]))canopy.add(cell(a[i],a[i+2]))
 }
 // A few planted trees on a dock or temple terrace are not woodland.
 if(!camp&&canopy.size<=12)return {zone,batches,soil:0,canopy:canopy.size}
 const near=(x:number,z:number)=>canopy.has(cell(x,z))
 const visited=new Set<number>()
 const pitch=2*t.half/(t.N-1)
 function clump(kind:string,x:number,z:number){
  const u=Math.round(x*37),v=Math.round(z*37),roll=(k:number)=>hash2(u,v,k+504)
  const local=zone==='woodland'?
   /pine|cedar|fir|larch/.test(kind)?'pine':kind==='maple'?'autumn':/wisteria|elderFig/.test(kind)?'ancient':zone:zone
  const p=profiles[local],grid=Math.floor(x/5)*65536+Math.floor(z/5)
  if(visited.has(grid)||roll(0)>p.density*(compact?.69:1))return
  const dir=roll(1)*6.283,d=.89+.94*roll(2),a=x+d*Math.cos(dir),b=z+d*Math.sin(dir)
  if(!clear(a,b,.74))return
  visited.add(grid)
  const y=t.heightAt(a,b),s=.63+.4*roll(4)
  // Small stones and low ground cover are cosmetic. Never add blockers.
  if(cold||roll(6)<(local==='pine'||local==='ash'?.44:.24))
   put('scree',a,y-.022,b,s*.81,1,dir,p.rock)
  else put('bracken',a,y-.035,b,s*(local==='rain'?1.19:.89),1,dir,p.plant)
  if(!cold){
   const X=a+.42*Math.sin(dir),Z=b-.42*Math.cos(dir)
   if(clear(X,Z,.47)){
    const Y=t.heightAt(X,Z)
    if(!compact&&roll(7)<p.fungi)put('honey',X,Y-.015,Z,s,.92,dir,[1,.92,.8])
    else put('drift',X,Y+.014,Z,s,1,dir,p.leaf)
   }
  }
  const col=Math.round((a+t.half)/pitch),row=Math.round((b+t.half)/pitch),index=row*t.N+col
  const X=col*pitch-t.half,Z=row*pitch-t.half
  if(!soil.has(index)&&clear(X,Z,.5)){
   soil.add(index)
   for(let k=0;k<3;k++)t.colors[3*index+k]*=p.soil[k]
  }
 }
 for(const kind of species){
  const a=inst[kind]??[]
  for(let i=0;i<a.length;i+=9)if(inside(a[i],a[i+2]))clump(kind,a[i],a[i+2])
 }
 if(map.id==='big-valley'){
  const a=inst.fern??inst.pebble??[]
  for(let i=0;i<a.length;i+=9)if(inside(a[i],a[i+2]))clump('pine',a[i],a[i+2])
 }
 // Only substitute existing decorative wood and small rock footprints.
 // Keep large cover, snow mounds, bridge approaches and built areas intact.
 for(const kind of ['rock','stump','log']){
  const a=inst[kind]
  if(!a?.length)continue
  const keep:number[]=[]
  for(let i=0;i<a.length;i+=9){
   const x=a[i],y=a[i+1],z=a[i+2],s=a[i+3],sy=a[i+4],yaw=a[i+5]
   const rock=kind==='rock',log=kind==='log'
   if(!near(x,z)||rock&&(s>2.6||sy<.55||Math.abs(t.heightAt(x,z)-y-.12*s)>.01)||
      !clear(x,z,s*(rock?.45:log?1.78:.55))){
    for(let j=0;j<9;j++)keep.push(a[i+j])
    continue
   }
   const p=profiles[zone]
   if(rock){
    const tor=s>=1.85,scale=s*(tor?.354:.61)
    put(tor?'tor':'ledge',x,y,z,scale,s*sy*.54/(scale*(tor?1.25:.72)),yaw,p.rock)
   }else put(log?'windfall':'heartwood',x,t.heightAt(x,z)-.04,z,s*(log?.76:.41),sy,yaw,cold?[1.18,1.25,1.33]:[1,1,1])
   clump(kind,x,z)
  }
  inst[kind]=keep
 }
 return {zone,batches,soil:soil.size,canopy:canopy.size}
}
