import type {BufferGeometry,Object3D} from 'three/webgpu';
export const foxStreams = new WeakMap<Object3D,Set<BufferGeometry>>();
export const foxParts = new WeakMap<Object3D, Map<Object3D,string>>();
export const draped=new WeakSet<Object3D>();
export const tailored = new WeakSet<Object3D>();
export const sculptedCloth = new WeakSet<Object3D>();
export const expressiveFox = new WeakSet<Object3D>();
// A scene can retain the camp while a field match is active.
export const campFox=new WeakMap<Object3D,Object3D>();
export const fieldFox=new WeakMap<Object3D,Object3D>();
export const pilotEnabled = import.meta.env.DEV && typeof location !== 'undefined' &&
  (location.pathname.endsWith('/character-lab.html') || new URLSearchParams(location.search).has('foxPilot'));
