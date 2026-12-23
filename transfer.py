def extend(src):
 a=src.index('    cam.fov=p.prone')
 b=src.index('   }finally{cam.position',a)
 src=src[:a]+"""
    const sheet=document.createElement('canvas');sheet.width=672;sheet.height=672
    const focus=/^(inspect|reverse11|reverse28|redirect12|redirect14|ammo)$/.test(label)
    for(const [j,d] of [0,90,180,-90].entries()){
     const t=d*Math.PI/180
     center.y-=j===0?.38:0
     cam.fov=64;cam.updateProjectionMatrix()
     cam.position.copy(r.root.localToWorld(v.set(1.6*Math.sin(t),.21,-1.6*Math.cos(t)).add(center)))
     cam.lookAt(r.root.localToWorld(center.clone()))
     draw(j!==0)
     sheet.getContext('2d').drawImage(c,j%2*336,(j>>1)*336)
     const counts={}
     if(focus){
      const ref=draw(true)
      for(const [id,obj] of [['noop',null],['head',r.rivet?.model||h],['held',w],['cape',r.fabric.mesh],...r.paws.map((x,i)=>['paw'+i,x.mesh]),...r.carried.parts.filter(x=>x?.visible).map(x=>[x.name,x])]){
       const old=obj?.visible
       if(obj)obj.visible=false
       try{
        const data=draw(true);let n=0
        for(let i=0;i<ref.length;i+=4)if(Math.abs(data[i]-ref[i])+Math.abs(data[i+1]-ref[i+1])+Math.abs(data[i+2]-ref[i+2])>100)n++
        counts[id]=n
        if(id==='cape'||id.startsWith('Stowed'))jobs.push(shot(label+'-'+j+'-'+(id==='cape'?id:obj.userData.weapon),c.toDataURL('image/jpeg',.84).split(',')[1]))
       }finally{if(obj)obj.visible=old}
      }
     }
     shots.push({label,counts,degrees:d})
    }
    jobs.push(shot(label,sheet.toDataURL('image/jpeg',.81).split(',')[1]))
"""+src[b:]
 src=src.replace('if(capture)await','if(true)await').replace("tap('KeyH');advance(43);await mark('ammo',76)","tap('KeyH');for(let i=1;i<=43;i++)await mark('rise'+i);await mark('ammo',76)").split(" await change('standard.rifle")[0]+"""
 rows.push({samples,transitions})
 await Promise.all(jobs)
 return {rows,shots,backend:gr.backend,map:g.mapId}
}"""
 return src
def detail(src):
 src=src.replace('result.push([box.clone(),t])','result.push([box.clone(),t,i])')
 src=src.replace('for(const [bb,t] of triangles(m,bounds)){','for(const [bb,t,index] of triangles(m,bounds)){').replace("hits.push(m.name||'unnamed');break","if(!m.qa){hits.push(m.name||'unnamed');break} hits.push([index<m.qa?'weapon':'hardware',index/3,...m.worldToLocal(hit.clone()).toArray().map(v=>+v.toFixed(5))])")
 src=src.replace('const options={}',"""const options={}
   for(const part of parts){
    const id=part.userData.weapon,src=r.interaction.carriedModel(id,r.carried.rifle)
    part.qa=src.index?.count??src.attributes.position.count
    options[id]={count:part.qa,cloth:hits(part,cape),left:hits(part,paws[0]),right:hits(part,paws[1])}
    delete part.qa
   }""")
 return src.replace("if(focus){","if(false){").replace("jobs.push(shot(label,sheet","if(focus)jobs.push(shot(label,sheet")
def probe(src):
 return detail(src).replace('delete part.qa',"""if(id==='smr'){
     const z=part.position.z
     options.test=[]
     for(const delta of [.04,.06,.08,.1,.12,.14]){
       part.position.z=z+delta;part.updateMatrixWorld(true)
       const hit=hits(part,cape)
       options.test.push([delta,hit.filter(x=>x[0]==='weapon').length,hit.length])
     }
     part.position.z=z;part.updateMatrixWorld(true)
    }
    delete part.qa""").replace('if(focus)jobs','if(false)jobs')
def stow(src):
 src=detail(src).replace("tap('Digit2');advance(33);","tap('Digit2');for(let i=1;i<=33;i++)await mark('stow'+i);")
 src=src.replace("const row=step(1/60,name,check)","const row=step(1/60,name.startsWith('stow')||name==='ammo'?name:'',check)")
 src=src.replace('if(focus)jobs','if(true)jobs')
 return src
def drape(src):
 return detail(src).replace('delete part.qa',"""if(id==='smr'){
     const train=r.capeTrain,x=train.rotation.x,z=train.rotation.z
     options.test=[]
     for(const a of [0,.1,.2,.3])for(const b of [0,.1,.2,.3,.4]){
       train.rotation.x=x+a;train.rotation.z=z-b;train.updateMatrixWorld(true)
       const hit=hits(part,cape)
       options.test.push([a,b,hit.filter(x=>x[0]==='weapon').length,hit.length])
     }
     train.rotation.x=x;train.rotation.z=z;train.updateMatrixWorld(true)
    }
    delete part.qa""").replace('if(focus)jobs','if(false)jobs').replace('const row=step(1/60,name,check)','const row=step(1/60)')
def full(src):
 return detail(src).replace("p.prone", "p.prone").replace("1.6*Math.sin(t),.21","1.6*Math.sin(t),label.startsWith('stow')?.95:.21").replace("if(false){\n      const ref","if(focus){\n      const ref").replace("if(focus)jobs","if(true)jobs").replace("tap('Digit2');advance(33);","tap('Digit2');for(let i=1;i<=33;i++)await mark('stow'+i);")
def last(src):
 return full(src).replace('redirect14|ammo','redirect14|ammo|stow11|stow14|stow16|stow18').replace("if(id==='cape'||id.startsWith('Stowed'))","if(!label.startsWith('stow')&&(id==='cape'||id.startsWith('Stowed')))").replace("if(true)jobs.push(shot(label,sheet","if(true)jobs.push(shot(label,sheet").replace("'image/jpeg',.81","'image/jpeg',.74")
