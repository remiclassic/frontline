// Tier contracts are art metadata. No gameplay, economy or unlock logic.
export const socket={pitch:3,base:0,rail:[.93,3.56],outward:'+Z',span:'+X',unit:'metre'} as const
export const defensiveTiers=[
 {tier:1,label:'Timber Palisade',socket,kit:'timber'},
 {tier:2,label:'Reinforced Timber',socket,kit:null},
 {tier:3,label:'Stone Bastion',socket,kit:null},
 {tier:4,label:'Royal Citadel',socket,kit:null}
] as const
export const finishes={
 timber:0x86583c,weathered:0x513831,oak:0x9e6944,axe:0xe5c892,logs:[0x775e44,0x806747,0x71593f,0x876c49,0x736046,0x806446,0x856a47,0x765c43],
 iron:0x676155,brass:0xb58650,stone:0x917966,cloth:0x923744,trim:0xffbc41,
 shingles:[0x803146,0xa53846,0xa34451,0x923043,0x994047],
 window:[1.53,.688,.127],lantern:[2.01,.94,.16],bounce:[.205,.236,.242]
} as const
export function integrated(){
 if(import.meta.env.VITE_IRONWILD_RC==='1')return true
 if(!import.meta.env.DEV||typeof location==='undefined')return false
 const q=new URLSearchParams(location.search)
 return q.has('fort')&&q.has('perimeter')
}




