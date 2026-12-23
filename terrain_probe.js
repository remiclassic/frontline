   if(tag.includes('Probe')){
    options.hand=r.hand[1].toArray()
    if(hit.capePaw[1]?.length||name.endsWith('out8')){
      const train=r.capeTrain,z=train.rotation.z
      options.offsets=[]
      for(const d of [.1,.2,.3,.4,.5,.6]){
       train.rotation.z=z-d;train.updateMatrixWorld(true)
       options.offsets.push([d,hits(paws[1],cape).length,parts.some(o=>hits(o,cape)?.length),hits(w,cape)?.length])
      }
      train.rotation.z=z;train.updateMatrixWorld(true)
    }
   }
