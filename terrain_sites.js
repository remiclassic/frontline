()=>{const m=g.match,p=m.player,h=(x,z)=>m.terrain.heightAt(x,z),res=[]
for(let x=-162;x<-45;x+=2)for(let z=-65;z<66;z+=2){
 if(m.nav.isBlocked(x,z)||h(x,z)<.1)continue
 let a=[]
 for(let i=-1;i<=1;i+=.5)for(let j=-1;j<=1;j+=.5)a.push([i,j,h(x+i,z+j)])
 const dx=(h(x+1,z)-h(x-1,z))/2,dz=(h(x,z+1)-h(x,z-1))/2
 const rough=Math.max(...a.map(([i,j,v])=>Math.abs(v-h(x,z)-dx*i-dz*j)))
 if(a.some(([i,j])=>m.nav.isBlocked(x+i,z+j)))continue
 res.push({x,z,y:h(x,z),dx,dz,rough})
}
return [p.pos,res.length,res.filter(r=>r.dx>.06&&r.dx<.14&&Math.abs(r.dz)<.06&&r.rough<.05).slice(0,5),res.filter(r=>r.rough>.04&&r.rough<.12&&Math.abs(r.dx)<.12).slice(0,5),res.sort((a,b)=>b.rough-a.rough).slice(0,2)]}
