import {hash2,TAU} from '../core/math'
import type {CrownpineOptions} from './Crownpine'

const query=typeof location==='undefined'?null:new URLSearchParams(location.search)
export const useCrownV4=!query?.has('crownV3')&&!query?.has('crownV2')

// Heights of branch groups along the live crown. Each silhouette has its own
// shoulder and skirt. Radius is sampled at five heights, from skirt to leader.
export const growth={
 young:{height:7.3,girth:.63,spread:.64,skirt:.265,lean:.08,bend:.76,
   stations:[0,.19,.32,.55,.75,.92,1],radii:[.94,.73,.61,.31,.14]},
 mature:{height:11.2,girth:1,spread:1,skirt:.337,lean:.04,bend:1,
   stations:[0,.113,.294,.405,.583,.724,.867,1],radii:[1,.91,.71,.46,.19]},
 slender:{height:14.5,girth:.84,spread:.78,skirt:.285,lean:-.16,bend:1.04,
   stations:[0,.135,.245,.37,.55,.635,.791,.91,1],radii:[.91,.98,.69,.51,.21]},
 dense:{height:11.6,girth:.92,spread:.95,skirt:.254,lean:0,bend:.96,
   stations:[0,.108,.231,.363,.48,.67,.773,.88,1],radii:[1,.95,.86,.58,.23]},
 broad:{height:10.3,girth:1.28,spread:1.2,skirt:.415,lean:-.32,bend:.9,
   stations:[0,.147,.36,.49,.695,.862,1],radii:[.95,1,.83,.51,.19]},
 windswept:{height:10.7,girth:1,spread:.97,skirt:.37,lean:1.94,bend:.85,
   stations:[0,.129,.317,.52,.604,.817,1],radii:[.91,.98,.72,.46,.23]},
 mountain:{height:8.7,girth:1.13,spread:.84,skirt:.30,lean:-.56,bend:1.2,
   stations:[0,.148,.39,.55,.81,1],radii:[1,.80,.72,.39,.17]},
 elder:{height:12.9,girth:1.36,spread:1.05,skirt:.478,lean:.68,bend:1.13,
   stations:[0,.234,.41,.657,.735,1],radii:[.78,.95,.74,.66,.26]},
 hero:{height:16.8,girth:1.56,spread:1.47,skirt:.35,lean:.22,bend:1.02,
   stations:[0,.105,.277,.422,.594,.687,.839,1],radii:[1,.94,.80,.52,.17]}
}
export type Growth=keyof typeof growth
export type Palette=NonNullable<CrownpineOptions['palette']>
const paint:Palette[]=[
 [0x214433,0x26563f,0x38754b,0x377d4b,0x80a94c,0xc2cb65],
 [0x193c32,0x24573e,0x306c4c,0x307c56,0x68a258,0xafbf5d],
 [0x244432,0x345739,0x4b7540,0x478241,0x9bb455,0xced171],
]
export function crownLayout(o:CrownpineOptions){
 const habit=o.habit==='snow'?'mountain':o.habit??'mature'
 const profile=growth[habit]
 const {seed=66,spread=profile.spread,skirt=profile.skirt,lean=profile.lean,
   bend=profile.bend,asymmetry=1,density=1,tiers=profile.stations.length}=o
 const count=Math.max(2,Math.round(tiers)),rand=(i:number)=>hash2(i,seed,1229)
 const aspect=rand(902)*TAU
 const strength=habit==='windswept'?.52:habit==='elder'?.26:.11
 function reach(f:number,a:number){
   const u=Math.max(0,Math.min(1,f))*4,k=Math.min(3,Math.floor(u))
   const r=profile.radii[k]+(u-k)*(profile.radii[k+1]-profile.radii[k])
   const exposure=Math.cos(a-(habit==='windswept'?0:aspect)-.52*f)
   return 3.74*spread*r*(1+strength*asymmetry*exposure)
 }
 const groups=Array.from({length:count},(_,j)=>{
   const f=count===profile.stations.length?profile.stations[j]:j/(count-1)
   const angle=aspect+2.39996*j+.48*rand(j)
   const n=Math.max(3,Math.round((7-2.65*f)*density*(habit==='elder'?.78:count>8?.91:1)))
   return Array.from({length:n},(_,i)=>{
     const id=32*j+i
     const a=angle+TAU*(i+.31*(rand(500+id)-.5)*asymmetry)/n
     // High and low shoulders meet off-axis. Adjacent boughs share an arc.
     const sweep=Math.sin(a*2+.82*j+aspect)
     const t=skirt+(.947-skirt)*f+(.039-.024*f)*asymmetry*(sweep+.84*(rand(id+900)-.5))
     const length=reach(f,a)*(.92+.17*rand(id+1100)+.046*sweep)
     const droop=(1.33-.61*f)*bend*(.89+.25*rand(id+671)-.09*sweep)
     const width=length*(habit==='dense'?3.98:3.5)/n
     const exposure=.5+.5*Math.cos(a-aspect+.6*j)
     const palette=o.palette??paint[exposure>.91?2:exposure<.35?1:0]
     return {t,a,length,width,droop,palette,seed:seed*353+id,
       curvature:.039+.055*rand(id+830),tint:.78+.2*f+.18*exposure,wind:(o.wind??1)*(1-.33*f)}
   })
 })
 return {profile,groups,reach,palette:o.palette??paint[0]}
}
