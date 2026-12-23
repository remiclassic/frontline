import type {Material} from 'three/webgpu'
import type {VegLevels} from '../render/VegLod'
export function mapleReady():boolean
export function prepareMaple(touch:boolean):Promise<void>
export function campMaple(touch:boolean,mats:Float32Array): (VegLevels & {materials:Material[]})
