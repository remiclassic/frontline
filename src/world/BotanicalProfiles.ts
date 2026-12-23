import type {Species} from './Forest'
import type {Growth} from './CrownGrowth'

export const orchard=['lilac','apple','cherry'] as const
export type Botanical=Exclude<Species,'crownpine'>|typeof orchard[number]
export const conifers=['pine','fir','snowpine','cedar','larch'] as const
export type Needle=typeof conifers[number]
export const isNeedle=(id:string):id is Needle=>conifers.some(n=>n===id)
export type Pigment=readonly [number,number,number,number]
const jade: Pigment=[0x123f3d,0x16705a,0x50a34e,0xbedf52]
const green: Pigment=[0x193e35,0x327638,0x7dac36,0xd4df4e]
const amber: Pigment=[0x762835,0xc0411e,0xf7811c,0xffce38]
const rose: Pigment=[0x652550,0xa42a68,0xea5388,0xffb8b7]
const gold: Pigment=[0x743128,0xbf551d,0xe99913,0xffdd54]
const violet: Pigment=[0x44154d,0x822b9e,0xbd61db,0xf1b5ff]

// Width is the reach of the lower scaffold. Rise controls the proportion
// above the first fork. The shoulder falls off at different rates per taxon.
function form(h:number,w:number,n:number,rise:number,taper:number,turn:number,bark:number,tile:number,leaf:Pigment,fall?:Pigment,pendant?:Pigment){
 return {h,w,n,rise,taper,turn,bark,tile,leaf,fall,pendant}
}
export const forms={
 oak:form(9.8,4.95,10,.59,.53,.86,0x895031,0,green,gold),
 broad:form(7.6,3.52,8,.57,.64,.63,0x845032,0,green,amber),
 maple:form(8.1,4.02,9,.67,.46,1.13,0x743b2b,1,amber,gold),
 birch:form(9.6,2.18,9,.64,.34,.34,0xd7c6ab,3,[0x435729,0x799637,0xaac441,0xe9ea79],gold),
 olive:form(4.6,2.63,7,.54,.32,.94,0x746048,9,[0x253e38,0x526e47,0x859c5a,0xb9cb76]),
 jungle:form(12,5.23,10,.51,.58,.57,0x614032,2,jade,undefined,green),
 cypress:form(8.6,1.24,12,.8,.59,.14,0x664638,9,[0x112f33,0x1f5140,0x39764d,0x7eae5b]),
 wisteria:form(13.2,6.7,10,.54,.46,1.12,0x683848,2,jade,gold,violet),
 elderFig:form(28.6,15.4,13,.59,.42,1.43,0x77432e,0,jade,gold,green),
 lilac:form(10,4.38,9,.57,.53,1.07,0x683042,4,rose,undefined,violet),
 cherry:form(9.6,4.64,10,.48,.38,.8,0x743642,4,[0x81294a,0xca4563,0xff8595,0xffd5c4]),
 apple:form(9,3.53,7,.61,.45,.97,0x7d4831,0,green,gold),
 palm:form(8.2,3.55,11,.24,.12,.82,0x936137,8,jade),
 dead:form(6.73,2.58,7,.66,.64,.68,0x684736,10,green),
 cactus:form(2.82,.84,3,.56,.51,.19,0x60934b,15,green)
} satisfies Record<Exclude<Botanical,Needle>,ReturnType<typeof form>>
export const botanicalIds:Botanical[]=[...Object.keys(forms) as (keyof typeof forms)[],...conifers]
export const habits:Growth[]=['young','mature','broad','slender','dense','elder','windswept','hero']
export const traits={
 // height, spread, branch count, lean, fork offset, twist
 young:[.71,.66,-2,.06,.07,.58],mature:[1,1,0,0,0,1],broad:[.91,1.21,1,-.05,-.04,.87],
 slender:[1.19,.73,-1,.035,.12,.55],dense:[1.01,1.06,2,0,-.07,1.14],
 elder:[1.07,.93,-3,-.14,.1,1.38],windswept:[.94,.97,-1,.29,-.06,.84],
 hero:[1.16,1.28,2,.07,-.08,1.62],mountain:[.92,.81,-1,-.15,.03,1.2]
} satisfies Record<Growth,number[]>

export function selection(query:URLSearchParams){
 const list=(name:string)=>query.getAll(name).flatMap(value=>value.split(','))
 const on=list('botanical'),off=list('legacyTree')
 return new Set(botanicalIds.filter(id=>(on.includes(id)||on.includes('all'))&&!off.includes(id)))
}
const query=new URLSearchParams(typeof location==='undefined'?'':location.search)
export const oakV2=query.getAll('botanicalV2').includes('oak')&&!query.getAll('legacyTree').some(s=>s.split(',').includes('oak'))
export const oakV3=query.getAll('botanicalV3').includes('oak')&&!query.getAll('legacyTree').some(s=>s.split(',').includes('oak'))
export type OakFive='5A'|'5B'|'5C'
export type OakDesign='A'|'B'|'C'|OakFive|'6'|'7'
export type OakVersion=boolean|'v3'|OakDesign
export function oakPreview(params:URLSearchParams):OakDesign|undefined{
 const option=params.get('oakV4')
 if(params.getAll('legacyTree').some(s=>s.split(',').includes('oak')))return
 if(params.get('oakV7')==='master')return '7'
 if(params.get('oakV6')==='master')return '6'
 const five=params.get('oakV5')
 if(five==='A'||five==='B'||five==='C')return `5${five}`
 return option==='A'||option==='B'||option==='C'?option:undefined
}
export const oakVersion:OakVersion=oakPreview(query)??(oakV3?'v3':oakV2)
export const enabledPlants=selection(query)
if(oakVersion)enabledPlants.add('oak')
export const litter=query.has('leafFall')


// Scope the autumn art set to Warcamp. Field seasons use their own generators.
export const sculptedCamp=!query.has('originalTrees') && query.get('vegetation')!=='legacy'
const excluded=new Set(query.getAll('legacyTree').flatMap(v=>v.split(',')))
export const campPlants=new Set(enabledPlants)
if(sculptedCamp)for(const id of ['broad','birch',...orchard] as const){
 if(!excluded.has(id))campPlants.add(id)
}
// Field and camp planting lists remain separate. Keep the original asset fallback.
export const sculptedFields=!query.has('originalTrees') && query.get('vegetation')!=='legacy'
export const fieldPlants=new Set(enabledPlants)
if(sculptedFields)for(const id of botanicalIds){
 if(id!=='cactus'&&!excluded.has(id))fieldPlants.add(id)
}
export const campMaples=sculptedCamp&&!excluded.has('maple')&&!enabledPlants.has('maple')
