import {it,expect} from 'vitest'
import {fittedGear} from '../src/render/creatures/RivetLook'


it('leaves the unadorned crafted goggles and rear strap unchanged',()=>{
 const a=fittedGear('made-goggles')!,b=fittedGear('made-goggles','none')!,c=fittedGear('made-goggles','round')!
 const p=a.attributes.position,q=c.attributes.position
 expect(p.array).toEqual(b.attributes.position.array)
 let rear=0
 for(let i=0;i<p.count;i++)if(p.getZ(i)>.09){
  expect(q.getY(i)).toBe(p.getY(i));rear++
 }
 expect(rear).toBeGreaterThan(0)
 for(const g of [a,b,c])g.dispose()
})
it.each(['round','monocle','patch'] as const)('clears the upper %s rim under crafted lenses',eyewear=>{
 const g=fittedGear('made-goggles',eyewear)!
 // Largest fitted frame sits at .181 with radius .034 and patch height .067.
 const p=g.attributes.position
 let low=Infinity
 for(let i=0;i<p.count;i++)if(p.getZ(i)<-.11)low=Math.min(low,p.getY(i))
 expect(Number.isFinite(low)).toBe(true)
 expect(low).toBeGreaterThan(.218)
 g.dispose()
})
