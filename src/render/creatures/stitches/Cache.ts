import type { BufferGeometry } from 'three/webgpu';

/** Only the yoke shows collection progress. Keep the dye suffix on every
 * other part while sharing its geometry across different collection sizes. */
export function partStyle(style='standard'){
  return style.startsWith('stitch-40-')?style.replace(/^stitch-40-[^_]+/,'stitch-40'):style;
}

/** A fitting can try thousands of colour combinations. Keep the fixed
 * catalogue as before, but let the renderer reclaim dyed variants once
 * neither a rig nor a batch owns them. Never dispose another actor's mesh. */
export class PatternCache {
  private plain=new Map<string,BufferGeometry>();
  private dyed=new Map<string,WeakRef<BufferGeometry>>();
  get(key:string){
    return this.plain.get(key)??this.dyed.get(key)?.deref();
  }
  set(key:string,g:BufferGeometry){
    if(!key.includes(':captain:')&&(!key.includes('stitch-')||!key.includes('_'))){
      this.plain.set(key,g);
      return;
    }
    this.dyed.set(key,new WeakRef(g));
    if(this.dyed.size>512)this.dyed.delete(this.dyed.keys().next().value!);
  }
}
