    for(const mode of ['player','high']){
     if(mode==='high'){
      const at=r.root.worldToLocal(h.getWorldPosition(vec())).add(v.set(.135,.04,-.12))
      cam.position.copy(r.root.localToWorld(at.clone().add(v.set(.96,.64,-.85))))
      cam.lookAt(r.root.localToWorld(at))
      cam.fov=24;cam.updateProjectionMatrix()
     }
     const name=label+'-'+mode
     if(mode==='player')draw(false)
     const ref=draw(true),counts={},mid={}
     const save=s=>jobs.push(shot(name+s,c.toDataURL('image/jpeg',.86).split(',')[1]))
     save('')
     for(const [id,obj] of [['noop',null],['head',r.rivet?.model||h],['smr',w]]){
      const old=obj?.visible
      if(obj)obj.visible=false
      try{
       const data=draw(true)
       let n=0,m=0
       for(let i=0;i<data.length;i+=4)if(Math.abs(data[i]-ref[i])+Math.abs(data[i+1]-ref[i+1])+Math.abs(data[i+2]-ref[i+2])>100){
        n++
        if(Math.abs((i/4)%336-168)<10&&Math.abs(Math.floor(i/1344)-168)<10)m++
       }
       counts[id]=n;mid[id]=m
       if(obj)save('-'+id)
      }finally{if(obj)obj.visible=old}
     }
     shots.push({label,mode,counts,mid,pos:cam.position.toArray(),dir:cam.getWorldDirection(vec()).toArray(),fov:cam.fov})
    }
