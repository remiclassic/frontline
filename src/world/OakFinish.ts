import { woodland } from './WoodlandBark';
import polished from './oak7-2048-woodland.webp?url'
import polishedMobile from './oak7-1024-woodland.webp?url'
import {FrontSide,DoubleSide,TextureLoader,type Node} from 'three/webgpu'
import {texture,uv,mix,smoothstep} from 'three/tsl'
import {treeMat} from '../render/Look'
import distantFull from './ironwood-crowns-2048.webp?url'
import distantSmall from './ironwood-crowns-1024.webp?url'
import full from './ironwood-2048.webp?url'
import small from './ironwood-1024.webp?url'

import type {OakDesign} from './BotanicalProfiles'
import oak4 from './oak4-2048.webp?url'
import oak4Small from './oak4-1024.webp?url'
import a from './oak4-A-2048.webp?url'
import b from './oak4-B-2048.webp?url'
import c from './oak4-C-2048.webp?url'
import ma from './oak4-A-1024.webp?url'
import mb from './oak4-B-1024.webp?url'
import mc from './oak4-C-1024.webp?url'

import {branchFinish} from './OakModuleFinish'
import va from './oak5-A-2048.webp?url'
import vb from './oak5-B-2048.webp?url'
import vc from './oak5-C-2048.webp?url'
import vma from './oak5-A-1024.webp?url'
import vmb from './oak5-B-1024.webp?url'
import vmc from './oak5-C-1024.webp?url'
import six from './oak6-2048.webp?url'
import sixMobile from './oak6-1024.webp?url'
import seven from './oak7-2048.webp?url'
import sevenMobile from './oak7-1024.webp?url'
const cache=new Map<string,typeof treeMat>()
const sheets=new Map<string,ReturnType<TextureLoader['load']>>()
export function oakFinish(level=0,mobile=false,design?:OakDesign){
 const distant=level>=2
 if(!distant&&(design==='6'||design==='7'))return branchFinish(mobile,true)
 if(!distant&&design?.startsWith('5'))return branchFinish(mobile)
 const sheet=mobile+'-'+distant+'-'+(design?(distant?design:'hybrid'):'v3')
 const key=sheet+'-'+(level>=2)
 const hit=cache.get(key)
 if(hit)return hit
 const portrait=design==='7'?(woodland?(mobile?polishedMobile:polished):(mobile?sevenMobile:seven)):design==='6'?(mobile?sixMobile:six):design?(mobile?{A:ma,B:mb,C:mc,'5A':vma,'5B':vmb,'5C':vmc}:{A:a,B:b,C:c,'5A':va,'5B':vb,'5C':vc})[design]:mobile?distantSmall:distantFull
 const near=design?(mobile?oak4Small:oak4):mobile?small:full
 const map=sheets.get(sheet)??new TextureLoader().load(distant?portrait:near)
 sheets.set(sheet,map)
 map.anisotropy=mobile?1:4
 const m=treeMat.clone(),paint=texture(map,uv())
 m.side=distant&&!design?DoubleSide:FrontSide
 m.emissiveNode=null
 const rate=uv().fwidth().mul(mobile?1024:2048)
 m.maskNode=paint.a.greaterThan(mix(.49,.29,smoothstep(2,12,rate.x.max(rate.y))))
 m.colorNode=(treeMat.colorNode as Node<'vec3'>).mul(design==='7'?paint.rgb.pow(1.68).mul(1.39):design==='6'?paint.rgb.pow(1.72).mul(1.37):distant?paint.rgb.pow(1.88).mul(1.2):design?paint.rgb.pow(1.17).mul(1.76):paint.rgb.pow(1.32).mul(1.86))
 if(level>=2)m.positionNode=null
 m.roughnessNode=null;m.roughness=.96
 cache.set(key,m)
 return m
}
