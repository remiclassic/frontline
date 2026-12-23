import {it,vi,expect} from 'vitest'
import {world} from '../../tests/harness'
import {CAMP_MAP} from '../../src/warcamp/Settlement'
import {writeFileSync} from 'node:fs'
it('profiles the same route with and without the local study',()=>{
 const report=[]
 try{
 for(const mode of ['O','B','B']){
  vi.stubGlobal('location',{search:'?grove='+mode})
  const start=performance.now()
  const {col,nav,terrain}=world('warcamp',CAMP_MAP,true)
  const build=performance.now()-start
  const sample=(n:number,fn:(i:number)=>void)=>{
   for(let j=0;j<100;j++)fn(j)
   const begin=performance.now()
   for(let j=0;j<n;j++)fn(j)
   return (performance.now()-begin)*1000/n
  }
  const collision=sample(30000,j=>{
   const x=-80-(j%100)*.2,z=-15.3-(j%100)*.024
   col.resolveCircle({x,z},.39,terrain.heightAt(x,z),1.76,.4)
  })
  const navigation=sample(3000,j=>{nav.findPath(-80,-15,-100,-16+j%5)})
  const route=nav.findPath(-80,-15,-100,-16)
  const blockers=col.all.filter(c=>Math.hypot(c.x+96,c.z+17)<29).map(c=>[c.x,c.z,c.hx,c.hz,c.r,c.y1])
  report.push({mode,build,collision,navigation,route,blockers})
 }
 expect(report[1].blockers).toEqual(report[2].blockers)
 expect(report[1].blockers.length).toBeGreaterThan(report[0].blockers.length)
 expect(report[1].route.length).toBeGreaterThan(0)
 writeFileSync('output/west-wood/navigation.json',JSON.stringify(report))
 }finally{vi.unstubAllGlobals()}
},120000)
