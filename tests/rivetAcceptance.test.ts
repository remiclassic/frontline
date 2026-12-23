import {expect,it} from 'vitest'
import {appearanceOf,register,saveIdentity,loadIdentity,validAppearance} from '../src/core/Captain'
import {Career} from '../src/core/Career'
import {exportSaves,importSaves} from '../src/core/SaveData'
import {SpeechTrack} from '../src/render/creatures/SpeechTrack'
function store(){
 const values=new Map<string,string>()
 return {key:(i:number)=>[...values.keys()][i]??null,get length(){return values.size},
  setItem:(k:string,v:string)=>{values.set(k,v)},getItem:(k:string)=>values.get(k)??null,
  removeItem:(k:string)=>{values.delete(k)}}
}
it('retains the otter appearance, wardrobe, alternate preset and unrelated local values on transfer',()=>{
 const a=store(),b=store()
 const hero=appearanceOf({species:'otter',silk:'pine',coat:'cream',eyewear:'round',left:'jade',right:'amber',ears:'long',pattern:'striped',earring:'hoop',notch:'double'})
 expect(validAppearance(hero)).toBe(true)
 expect(hero.eyewear).toBe('round')
 const alt=appearanceOf({species:'fox',silk:'pine',coat:'natural'})
 const profile=register({...hero,name:'Rivet'})
 profile.presets=[hero,null,alt]
 expect(saveIdentity(profile,a)).toBe(true)
 a.setItem('frontline.career.v1',JSON.stringify({xp:60000,achievements:{officer:1,veteran:1,century:1}}))
 const career=new Career(a)
 for(const id of ['cap','boonie','beret','visor','standard','beret']){
  expect(career.setLook('helmet',id)).toBe(true)
  b.setItem('unrelated','keep')
  expect(importSaves(exportSaves(a),b).ok).toBe(true)
  expect(loadIdentity(b)).toEqual(profile)
  expect(new Career(b).data.look.helmet).toBe(id)
  expect(b.getItem('unrelated')).toBe('keep')
 }
 expect(career.setLook('helmet','bad')).toBe(false)
 expect(new Career(a).data.look.helmet).toBe('beret')
})
it('does not resurrect stale speech after a source swap, pause, or explicit stop',()=>{
 const track=new SpeechTrack(),c={currentTime:.5,currentSrc:'take',paused:false,ended:false,seeking:false}
 track.playCues(c,[[0,'AA'],[1,'TD']])
 expect(track.sample()?.AA).toBe(.5)
 c.paused=true;expect(track.sample()).toEqual({})
 c.paused=false;c.seeking=true;expect(track.sample()).toEqual({})
 c.seeking=false;c.currentSrc='new';expect(track.sample()).toEqual({})
 c.currentSrc='take';expect(track.sample()).toBeUndefined()
 track.playCues(c,[[0,'AA'],[1,'TD']]);track.stop()
 expect(track.sample()).toBeUndefined()
})
import * as T from 'three/webgpu'
import {RivetLook} from '../src/render/creatures/RivetLook'
it('places the round bridge ahead of the R07 muzzle and frees the frame once',()=>{
 const look=new RivetLook(),group=new T.Group(),shared=new T.MeshStandardMaterial()
 look.apply(new T.Group(),group,'standard',{species:'otter',coat:'natural',silk:'pine',eyewear:'round'},shared)
 const g=(group.children[0] as T.Mesh).geometry
 const pos=g.getAttribute('position')
 const bridge=Array.from({length:pos.count},(_,i)=>i).filter(i=>Math.abs(pos.getX(i))<.027)
 expect(bridge.length).toBeGreaterThan(0)
 for(const i of bridge)expect(pos.getZ(i)).toBeLessThan(-.14)
 let frames=0,materials=0
 g.addEventListener('dispose',()=>frames++)
 shared.addEventListener('dispose',()=>materials++)
 look.dispose();look.dispose()
 expect([frames,materials]).toEqual([1,0])
 shared.dispose()
})
