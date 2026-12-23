import {it,expect,vi} from 'vitest'
import {ForestFrameQueue} from '../src/render/ForestFrameQueue'

function setup(){
 const fences:ReturnType<typeof Promise.withResolvers<void>>[]=[]
 const queue={onSubmittedWorkDone(){
  const fence=Promise.withResolvers<void>()
  fences.push(fence)
  return fence.promise
 }} as GPUQueue
 return {queue,fences}
}

it('samples one fence across high refresh draws and defers only when stalled',async()=>{
 const frames=new ForestFrameQueue(),draw=vi.fn(),{queue,fences}=setup()
 for(const t of [0,4,8,12,16,20,24,28,32])frames.run(queue,t,draw)
 expect(fences).toHaveLength(1)
 expect(draw).toHaveBeenCalledTimes(7)
 fences[0].resolve()
 await Promise.resolve()
 frames.run(queue,36,draw)
 expect(draw).toHaveBeenCalledTimes(8)
 expect(fences).toHaveLength(2)
})

it('recovers after timeout, stale fences, device replacement and capture bypass',async()=>{
 const frames=new ForestFrameQueue(),draw=vi.fn(),a=setup(),b=setup()
 for(const t of [0,16,32,48,100])frames.run(a.queue,t,draw)
 expect(draw).toHaveBeenCalledTimes(4)
 frames.run(b.queue,110,draw)
 a.fences[1].resolve()
 await Promise.resolve()
 for(const t of [122,134,146])frames.run(b.queue,t,draw)
 expect(draw).toHaveBeenCalledTimes(7)
 frames.run(undefined,155,draw)
 frames.run(b.queue,162,draw)
 expect(draw).toHaveBeenCalledTimes(9)
 b.fences[1].reject(new Error('device lost'))
 await Promise.resolve()
 frames.run(b.queue,170,draw)
 expect(b.fences).toHaveLength(3)
})
