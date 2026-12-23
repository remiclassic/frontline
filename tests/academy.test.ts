import {it,expect,vi} from 'vitest'
import {Scene,Mesh,PerspectiveCamera} from 'three/webgpu'
import {academy} from '../src/warcamp/Academy'
import {AcademyDrills} from '../src/warcamp/AcademyDrills'
import {ColliderWorld} from '../src/world/Colliders'
import type {Workshop} from '../src/warcamp/Settlement'
import type {Game} from '../src/Game'
import type {Walker} from '../src/warcamp/Walker'

it('keeps finite materials at each LOD and the race route open',()=>{
 const scenery=new Scene(),col=new ColliderWorld()
 academy({frame:()=>({y0:4}),world:{scenery,pendants:[]},paths:[],col} as unknown as Workshop,()=>{})
 const g=(scenery.children[0] as Mesh).geometry
 for(const [name,attr] of Object.entries(g.attributes))expect(attr.array.every(Number.isFinite),name).toBe(true)
 const levels=g.userData.ranges
 expect(levels[0]).toBeLessThan(levels[1])
 expect(levels[1]).toBeLessThan(levels[2])
 expect(levels[2]).toBe(g.index!.count)
 console.log('Academy triangles',levels.map((i:number)=>i/3),'bytes',[g.index!,...Object.values(g.attributes)].reduce((n,a)=>n+a.array.byteLength,0))
 const points=[[-42,-1],[-42,-13],[-47,-18],[-42,-23],[-46,-29],[-39,-31],[-36.5,-25],[-39,-19],[-36.5,-14],[-42,-10]]
 for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[u,v]=points[i]
   for(let j=0;j<=50;j++){
     const x=a+(u-a)*j/50,z=b+(v-b)*j/50
     expect(col.resolveCircle({x,z},.34,4,1.76,.4),x+','+z).toBe(false)
   }
 }
 expect(col.resolveCircle({x:-46.64,z:-8},.34,4,1.76,.4)).toBe(true)
 let y=4
 for(let i=0;i<6;i++){
   const h=col.groundTop(-54,-25-i*.48,y)
   expect(h-y).toBeGreaterThan(0);expect(h-y).toBeLessThan(.4);y=h
 }
 g.dispose()
})

it('borrows a kit for a timed drill and restores the player on exit',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera()
 camera.position.set(-52,5.5,-12)
 const game={gr:{scene,camera},settings:{data:{}},input:{btnPressed:[true],buttons:[]},audio:{hit:vi.fn(),play:vi.fn(),shot:vi.fn()},col:new ColliderWorld()}
 const w={x:0,z:-12,first:false,item:'saved',poseFirst(first:boolean){this.first=first}}
 const d=new AcademyDrills(game as unknown as Game,w as unknown as Walker)
 w.x=-52;d.start()
 expect(w.item).toBe('sabre')
 d.tick(.1)
 expect(game.audio.hit).toHaveBeenCalled()
 game.input.btnPressed[0]=false
 d.tick(2.1);d.guard()
 expect(d.tick(.05)).toContain('Parry')
 expect(d.tick(28)).toContain('points')
 expect(w.item).toBe('saved');expect(w.first).toBe(false)
 w.z=-21;d.start();expect(w.item).toBe('rifle')
 w.x=-42;d.tick(.1);expect(w.item).toBe('saved')
 d.dispose();expect(scene.children.length).toBe(0)
})

it('stops practice shots at cover and suppresses a struck target during reset',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(),col=new ColliderWorld()
 camera.position.set(-51.78,5.49,-20)
 const game={gr:{scene,camera},settings:{data:{}},input:{btnPressed:[true],buttons:[]},audio:{hit:vi.fn(),shot:vi.fn()},col}
 const w={x:0,z:-20,first:false,item:'saved',poseFirst(first:boolean){this.first=first}}
 const d=new AcademyDrills(game as unknown as Game,w as unknown as Walker)
 w.x=-51.78;d.start()
 col.addBox(w.x,-22,1,.1,0,4,6)
 d.tick(.1)
 expect(game.audio.hit).not.toHaveBeenCalled()
 col.clear()
 d.tick(.2);d.tick(.2)
 expect(game.audio.hit).toHaveBeenCalledTimes(1)
 d.refill();d.tick(.1)
 expect(game.audio.shot).toHaveBeenCalledTimes(3)
 d.dispose()
})

import {dailyOrder,postScore,drillPanel,watchAccess} from '../src/warcamp/AcademyOrders'
import {trenchDepth,towers,towerZ} from '../src/warcamp/AcademyLayout'

it('keeps tower landings supported and clear on both sides',()=>{
 const col=new ColliderWorld(),scenery=new Scene()
 academy({frame:()=>({y0:4}),world:{scenery,pendants:[]},paths:[],col} as unknown as Workshop,()=>{})
 for(const x of towers){
   const w={x,z:towerZ+2.86,y:4,teleport(x:number,z:number,_yaw:number,y=4){
     this.x=x;this.z=z;this.y=Math.max(4,col.groundTop(x,z,y))
   }}
   watchAccess(w as unknown as Walker)!.use()
   expect(w.y).toBeCloseTo(8.92)
   expect(col.resolveCircle(w,.34,w.y,1.76,.4)).toBe(false)
   watchAccess(w as unknown as Walker)!.use()
   expect(w.y).toBe(4)
   expect(col.resolveCircle(w,.34,w.y,1.76,.4)).toBe(false)
 }
 expect(trenchDepth(-52.5,-22.5)).toBeGreaterThan(1)
 expect(trenchDepth(-47.5,-22.5)).toBe(0)
 ;(scenery.children[0] as Mesh).geometry.dispose()
})

it('scores only the counter window in a bout and restores the occupied post',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(),col=new ColliderWorld()
 const post=col.addBox(-52,-14,.25,.25,0,4,5.8)
 camera.position.set(-52,5.42,-12)
 const game={gr:{scene,camera},settings:{data:{}},input:{btnPressed:[true,false,false],buttons:[]},audio:{hit:vi.fn(),play:vi.fn()},col}
 const w={x:0,z:0,first:false,item:'saved',poseFirst(first:boolean){this.first=first},teleport(x:number,z:number){this.x=x;this.z=z}}
 const d=new AcademyDrills(game as unknown as Game,w as unknown as Walker)
 d.order('duel')
 expect(col.all).not.toContain(post)
 d.tick(.1);expect(game.audio.hit).not.toHaveBeenCalled()
 for(let i=0;i<3;i++){
   game.input.btnPressed[0]=false
   d.tick(i===0?2.1:2.3)
   d.guard()
   game.input.btnPressed[0]=true
   d.tick(.1)
 }
 expect(d.tick(.02)).toContain('Bout won')
 expect(col.all).toContain(post)
 expect(w.item).toBe('saved')
 d.dispose()
})

it('rotates orders at UTC midnight and retains the top local score per captain',()=>{
 const a=dailyOrder(new Date('2026-12-18T23:59:59Z')),b=dailyOrder(new Date('2026-12-19T00:00:00Z'))
 expect(a.mode).not.toBe(b.mode)
 const scores=new Map()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>scores.get(k),setItem:(k:string,v:string)=>scores.set(k,v)})
 try{
   postScore('sabre','Red',18);postScore('sabre','Red',5);postScore('sabre','Gold',21)
   const page=drillPanel(5)
   expect(page).toContain('1. Gold')
   expect(page).toContain('2. Red')
   expect(page).toContain('18')
   postScore('rifle','<img>',7)
   expect(drillPanel(5)).not.toContain('<img>')
 }finally{vi.unstubAllGlobals()}
})

import {laneFloor,pathDepth} from '../src/warcamp/AcademyLayout'
import {paving} from '../src/warcamp/AcademyGround'
import {Terrain} from '../src/world/Terrain'

it('matches the terrain triangles between the vertices of each worn path',()=>{
 const t=new Terrain()
 const n=Math.sqrt(t.heights.length)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   t.heights[j*n+i]=4-pathDepth((i-(n-1)*.5)*2.5,(j-(n-1)*.5)*2.5)
 }
 for(let i=0;i<57;i++)for(let j=0;j<23;j++){
   const x=i*.125-3.5,z=-.55*j
   expect(4+laneFloor(x,z)).toBeCloseTo(t.heightAt(-42+x,z),5)
 }
 expect(laneFloor(-.5,-2.5)).toBeCloseTo(-.155)
 expect(laneFloor(-3.94,-6.644)).toBeCloseTo(0)
})

it('leaves joints between adjacent paving slabs and avoids the stone footings',()=>{
 const slabs=paving()
 for(const [i,c] of slabs.entries()){
   expect(Math.abs(c.x)+c.w/2).toBeLessThan(3.33)
   for(const d of slabs.slice(i+1)){
     expect(Math.abs(c.x-d.x)>(c.w+d.w)/2||Math.abs(c.z-d.z)>(c.h+d.h)/2).toBe(true)
   }
 }
})

it('keeps a level gallery and clear ladder approaches above the depressed road',()=>{
 const col=new ColliderWorld(),scenery=new Scene()
 academy({frame:()=>({y0:4+laneFloor(0,-7)}),world:{scenery,pendants:[]},paths:[],col} as unknown as Workshop,()=>{})
 for(let x=towers[0];x<towers[1];x+=.1){
   expect(col.groundTop(x,towerZ,8.92)).toBeCloseTo(8.92)
   expect(col.resolveCircle({x,z:towerZ},.34,8.92,1.76,.4)).toBe(false)
 }
 for(const x of towers)for(let z=-29.3;z< -28.7;z+=.1)
   expect(col.resolveCircle({x,z},.34,4,1.76,.4)).toBe(false)
 ;(scenery.children[0] as Mesh).geometry.dispose()
})

