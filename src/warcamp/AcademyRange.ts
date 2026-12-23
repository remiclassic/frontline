import {GeoAcc,UNIT} from '../world/Geo'

export function fieldCarriage(moving:boolean){
 const a=new GeoAcc(),iron=0x403743,brass=0xd69444,wood=0x704127
 if(moving){
   a.box(0,0,-.34,1.11,.53,.36,iron)
   for(const s of [-1,1])a.prim(UNIT.cyl,s*.36,0,-.48,.46,.25,.46,brass,Math.PI/2)
 }else{
   for(const s of [-1,1]){
     a.box(s*.482,-.706,-.29,.21,2.04,.32,wood,0,0,s*.34)
     a.box(s*.78,-1.513,-.29,.32,.26,1.31,iron)
     a.box(s*.78,-1.396,-.29,.351,.09,.43,brass)
     a.prim(UNIT.ico,s*.61,-1.17,-.09,.108,.108,.108,iron)
   }
   a.box(0,-1.17,-.29,1.63,.17,.29,0xb47142)
   a.box(0,0,-.29,1.19,.29,.47,iron)
 }
 return a.build()
}

export function steelRail(){
 const a=new GeoAcc()
 for(const s of [-1,1]){
   const x=s*6.55
   a.box(x,-1.5,-.53,.42,4,.46,0x693929)
   a.box(x,0,-.53,.57,.73,.61,0x413843)
   a.box(x,.42,-.53,.64,.14,.68,0xe0a144)
   a.box(x-s*.69,-.74,-.53,.22,1.98,.25,0xa36532,0,0,-s*.77)
   a.box(0,s*.139,-.53,13.12,.071,.39,0x93888a)
 }
 a.box(0,0,-.53,13.12,.29,.32,0x34313e)
 return a.build()
}
