import type {Material} from 'three/webgpu'
import type {VegLevels} from '../render/VegLod'
export function pinkReady(touch:boolean):boolean
export function preparePink(touch:boolean):Promise<void>
export function campPink(touch:boolean,mats:Float32Array): (VegLevels & {materials:Material[]}) | undefined
