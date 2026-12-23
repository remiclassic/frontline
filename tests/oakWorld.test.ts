import {it,expect,vi} from 'vitest'

it('preserves Warcamp collision, navigation and spawn data when previewing only the oak',async()=>{
 async function snapshot(search:string){
  vi.resetModules()
  vi.stubGlobal('location',{search})
  const {TextureLoader,Texture}=await import('three/webgpu')
  // Node has no image decoder. The browser studies cover real texture loads.
  vi.spyOn(TextureLoader.prototype,'load').mockImplementation(()=>new Texture())
  const {world}=await import('./harness')
  const {CAMP_MAP}=await import('../src/warcamp/Settlement')
  const {enabledPlants,oakV2,oakV3}=await import('../src/world/BotanicalProfiles')
  const {col,nav}=world('warcamp',CAMP_MAP)
  expect(oakV2).toBe(search.includes('V2'))
  expect(oakV3).toBe(search.includes('V3'))
  expect([...enabledPlants]).toEqual(search?['oak']:[])
  return {
   shapes:col.all.map(c=>[c.kind,c.x,c.z,c.hx,c.hz,c.r,c.y0,c.y1,c.s,c.c,c.trunk]),
   blocked:nav.blocked.slice(),cost:nav.cost.slice(),
   spawns:CAMP_MAP.spawns
  }
 }
 try{
  const original=await snapshot('')
  const preview=await snapshot('?botanicalV2=oak')
  expect(preview).toEqual(original)
  expect(await snapshot('?botanicalV3=oak')).toEqual(original)
  for(const option of ['A','B','C'])expect(await snapshot('?oakV4='+option)).toEqual(original)
  for(const option of ['A','B','C'])expect(await snapshot('?oakV5='+option)).toEqual(original)
  expect(await snapshot('?oakV6=master')).toEqual(original)
  expect(await snapshot('?oakV7=master')).toEqual(original)
 }finally{vi.restoreAllMocks();vi.unstubAllGlobals();vi.resetModules()}
},120000)
