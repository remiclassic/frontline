import type {Material} from 'three/webgpu'
import type {VegLevels} from '../render/VegLod'
export function oakReady(touch:boolean):boolean
export function prepareOak(touch:boolean):Promise<void>
export function campOak(touch:boolean,mats:Float32Array): (VegLevels & {materials:Material[]}) | undefined
