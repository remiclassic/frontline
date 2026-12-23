import { BufferGeometry } from 'three/webgpu';
import type { Species } from './Forest';
import { treeLevels } from './TreeLevels';

// BufferGeometry allocates a UUID from Math.random. Snapshot only the tree
// data, so a cold build and a cache hit both allocate one geometry per model.
function snapshot(g:BufferGeometry) {
  return {
    attributes:Object.entries(g.attributes).map(([name,a])=>[name,a.clone()] as const),
    index:g.index?.clone(),
    box:g.boundingBox?.clone(),
    sphere:g.boundingSphere?.clone(),
  };
}
type Template=ReturnType<typeof snapshot>;

function restore(t:Template) {
  const g=new BufferGeometry();
  for(const [name,a] of t.attributes) g.setAttribute(name,a.clone());
  if(t.index) g.setIndex(t.index.clone());
  if(t.box) g.boundingBox=t.box.clone();
  if(t.sphere) g.boundingSphere=t.sphere.clone();
  return g;
}

// Compact models and sparse crowns can share slots. Retain those aliases.
function distinct<T,U extends object>(levels:T[],convert:(model:T)=>U) {
  const copies=new Map<T,U>();
  return levels.map(level=>{
    let copy=copies.get(level);
    if(!copy) copies.set(level,copy=convert(level));
    return copy;
  });
}

/** Only CPU templates persist. The renderer can freely upload, transform or
 * dispose each map's independent geometry without affecting future visits. */
export class TreeCache {
  private entries=new Map<string,{levels:Template[],bytes:number}>();
  private bytes=0;

  constructor(private readonly generate=treeLevels) {}

  get(type:Species, autumn:boolean, seed:number, compact:boolean) {
    const key=type+':'+Number(autumn)+':'+seed+':'+Number(compact);
    let entry=this.entries.get(key);
    let models:BufferGeometry[];
    if(entry) {
      this.entries.delete(key);
      models=distinct(entry.levels,restore);
    } else {
      models=this.generate(type,autumn,seed,compact);
      let bytes=0;
      for(const g of new Set(models)) {
        for(const a of Object.values(g.attributes)) bytes+=a.array.byteLength;
        bytes+=g.index?.array.byteLength??0;
      }
      entry={levels:distinct(models,snapshot),bytes};
      this.bytes+=bytes;
    }
    this.entries.set(key,entry);
    const budget=(compact?6:16)*1024*1024;
    for(const [oldest,value] of this.entries) {
      if(this.bytes<=budget) break;
      this.bytes-=value.bytes;
      this.entries.delete(oldest);
    }
    return models;
  }
}

export const worldTrees=new TreeCache();
