import {expect,test,vi} from 'vitest'
import {Carver,modules} from '../src/warcamp/Fortifications'
import {CAMP_MAP} from '../src/warcamp/Settlement'
import {world} from './harness'
import {site} from '../src/warcamp/Places'

test('both mesh levels use deterministic finite vertices in every fortification module',()=>{
 for(const draw of Object.values(modules))for(const near of [true,false]){
  const a=new Carver(near),b=new Carver(near)
  draw(a);draw(b)
  expect(a.a.vertexCount).toBeGreaterThan(0)
  expect(a.a.pos.every((v,i)=>Number.isFinite(v)&&v===b.a.pos[i])).toBe(true)
  expect(a.a.nor.length).toBe(a.a.pos.length)
  expect(a.uv.length).toBeLessThanOrEqual(a.a.vertexCount*2)
  expect(a.uv.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=1&&v===b.uv[i])).toBe(true)
 }
})
test('development gate keeps the travel attendant, group passage and side wickets accessible',()=>{
 vi.stubGlobal('location',new URL('http://localhost/play.html?camp&fort'))
 vi.stubGlobal('navigator',{maxTouchPoints:0})
 try{
  const {builder,col,terrain}=world('fort-test',CAMP_MAP,true)
  expect(builder.scenery.children.filter(o=>o.name==='Ironwild wall')).toHaveLength(6)
  const check=(x:number,z:number)=>{
   if(col.resolveCircle({x,z},.39,terrain.heightAt(x,z),1.76,.4))throw Error('Obstruction at '+x+', '+z)
  }
  const reed=site('gate')
  check(reed.x,reed.z)
  for(let z=29;z<=40;z+=.25)for(let x=-3.5;x<=3.5;x+=.25)check(x,z)
  for(const s of [-1,1])for(let x=14;x<=33;x+=.25)for(let z=-2.5;z<=3.5;z+=.25)check(x*s,z)
 }finally{vi.unstubAllGlobals()}
})

test('hero tier adds relief and keeps the opening clear at both distances',()=>{
 const near=new Carver(true),far=new Carver(false)
 modules.crown(near);modules.crown(far)
 expect(far.a.vertexCount).toBeLessThan(near.a.vertexCount*.45)
 for(const c of [near,far]){
  const p=c.a.pos
  for(let i=0;i<p.length;i+=3){
   if(Math.abs(p[i])<3.55&&p[i+1]<2.75)throw Error('geometry inside the travel lane')
  }
  expect(c.a.col.every(Number.isFinite)).toBe(true)
  expect(c.wind.every(v=>v>=0&&v<.12)).toBe(true)
 }
})

test('material treatments preserve vertices, give bounded UVs and bake contact shading',()=>{
 for(const draw of [modules.crown, modules.medium, modules.slope, modules.broken]){
  const c=new Carver()
  draw(c)
  const original=c.a.build()
  for(const mode of ['A','B','C'] as const){
   const g=original.clone()
   const {ao}=c.finish.apply(g,c.uv,mode,true,true)
   expect(g.attributes.position.array.every((x,i)=>x===original.attributes.position.array[i])).toBe(true)
   expect(g.attributes.uv.array.every(x=>x>=0&&x<=1)).toBe(true)
   expect(g.attributes.color.array.every(Number.isFinite)).toBe(true)
   if(mode==='C'){
    expect(ao?.every(x=>x>=.5&&x<=1)).toBe(true)
    expect(ao?.some(x=>x<.92)).toBe(true)
   }else expect(ao).toBeNull()
   g.dispose()
  }
  original.dispose()
 }
})
