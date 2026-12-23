import {readFileSync} from 'node:fs'
import {expect,it,vi} from 'vitest'
import * as T from 'three/webgpu'
import {campOak,prepareOak} from '../src/world/Ironwood.js'
import {VegLod} from '../src/render/VegLod'

it('keeps Warcamp oak sectors independent and reuses both approved mesh profiles',async()=>{
 vi.stubGlobal('location',{search:''})
 vi.stubGlobal('fetch',async(path:string)=>new Response(readFileSync('public/'+path)))
 const tex=vi.spyOn(T.TextureLoader.prototype,'loadAsync').mockImplementation(async()=>new T.Texture())
 try{
  for(const touch of [false,true]){
   await prepareOak(touch)
   const mats=new Float32Array(32)
   new T.Matrix4().toArray(mats)
   new T.Matrix4().makeRotationY(Math.PI/2).toArray(mats,16)
   const a=campOak(touch,mats)!,b=campOak(touch,mats)!
   expect(a.geos.map(g=>g.index!.count/3)).toEqual(touch?[3367,3367,20,8,8]:[9427,3534,20,8,8])
   expect(a.materials).toBe(b.materials)
   expect(a.geos[2]).not.toBe(b.geos[2])
   expect(a.shadow).toEqual([true,!touch,false,false,false])
   const v=new VegLod()
   const meshes=v.add(a,mats,new Float32Array(6).fill(1),a.materials[0],true)
   for(const [pos,tile] of [[new T.Vector3(0,0,130),[0,3,0,0]],[new T.Vector3(130,0,0),[0,2,0,3]]] as const){
    v.update(.5,pos,true)
    const drawn=meshes.filter(m=>m.count)
    expect(drawn).toHaveLength(1)
    expect([...drawn[0].geometry.attributes.oakTile.array]).toEqual(tile)
   }
  }
 }finally{tex.mockRestore();vi.unstubAllGlobals()}
})
