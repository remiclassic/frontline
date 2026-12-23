from transfer import extend
from pathlib import Path
def build(src):
 s=extend(src)
 s=s[:s.index(' const swap=async')]+Path('pitch.js').read_text()
 s=s.replace('const row=step(1/60,name,check)','const row=step(1/60,deg?name:"",check)').replace('if(focus){','if(verify){')
 s=s.replace('center.y-=j===0?.38:0','center.y-=j===0?.06:0').replace('1.6*Math.sin(t),.21,-1.6','1.28*Math.sin(t),.61,-1.28').replace('cam.fov=64','cam.fov=59')
 s=s.replace("if(id==='cape'||id.startsWith('Stowed'))","if(label.endsWith('out8') && (id==='held'||id==='head'))").replace("id==='cape'?id:obj.userData.weapon","id")
 s=s.replace("const weaponY=[]","""const terrain=[]
   for(let j=0;j<w.geometry.attributes.position.count;j++){
    w.getVertexPosition(j,v).applyMatrix4(w.matrixWorld)
    terrain.push(v.y-m.terrain.heightAt(v.x,v.z))
   }
   const weaponY=[]""").replace('samples.push({name,',"""samples.push({name,terrainMin:Math.min(...terrain),target,yaw:p.yaw,pcYaw:g.pc.yaw,pcPitch:g.pc.pitch,rigYaw:r.root.rotation.y,body:p.showBody,model:!!r.rivet?.model,root:r.root.position.toArray(),""")
 return s.replace("await frame()\n }\n const change", "}\n const change")
def close(src):
 s=build(src)
 s=s.replace("const row=step(1/60,deg?name:'',check)","const row=step(1/60,deg?name:'',check)") 
 s=s.replace('const row=step(1/60,deg?name:"",check)',"""const focus=/-(out1|out8|back12|early10|late21|back17|early3|early15)$/.test(name)
   const row=step(1/60,focus?name:"",false)""")
 s=s.replace("hits.push(m.name||'unnamed');break","""if(root.watch){
       hits.push([m.name,m.parent?.name,m.geometry.attributes.position.count,...weapon.worldToLocal(hit.clone()).toArray().map(x=>+x.toFixed(4))])
      }else{hits.push(m.name||'unnamed');break}""")
 s=s.replace("const options={}","""const options={}
   if(hit.headGun?.length){
    head.watch=true;options.trace=hits(head,w);delete head.watch
    const x=w.position.x
    options.offsets=[]
    for(const d of [.01,.02,.03,.04,.05,.06,.08,.1,.12,.15]){
      w.position.x=x+d;w.updateMatrixWorld(true)
      if(!hits(head,w).length){options.offsets.push(d);break}
    }
    w.position.x=x;w.updateMatrixWorld(true)
   }""")
 s=s.replace("center.y-=j===0?.06:0","""const floor=/-(back17|early3|early15)$/.test(label)
     if(!j&&floor)center.copy(r.root.worldToLocal(w.getWorldPosition(vec())))
     if(!j&&!floor)center.x+=.13""").replace('cam.fov=59','cam.fov=floor?50:38')
 s=s.replace('1.28*Math.sin(t),.61,-1.28*Math.cos(t)','(floor?1.65:.95)*Math.sin(t),j===0?1.35:floor?.16:.39,j===0?-.01:-(floor?1.65:.95)*Math.cos(t)')
 s=s.replace('draw(j!==0)','''draw(j!==0)
     if(j===0&&!floor){
      jobs.push(shot(label+'-above',c.toDataURL('image/jpeg',.93).split(',')[1]))
      for(const [key,obj] of [['head',r.rivet?.model||h],['gun',w]]){
        obj.visible=false;draw(true);obj.visible=true
        jobs.push(shot(label+'-no'+key,c.toDataURL('image/jpeg',.93).split(',')[1]))
      }
      draw(true)
     }''')
 return s
def center(src):
 s=build(src)
 s=s.replace('draw(j!==0)','if(!origin&&!j)draw(false);draw(true)').replace("if(label.endsWith('out8')","if((label.endsWith('out8')||origin&&j===1)")
 s=s.replace('center.y-=j===0?.06:0','if(!origin&&!j)center.y-=.06').replace('cam.fov=59','cam.fov=origin?24:59')
 s=s.replace('1.28*Math.sin(t),.61,-1.28*Math.cos(t)','1.28*Math.sin(t),origin?.26:.61,-1.28*Math.cos(t)')
 s=s.replace('const options={}',"""const options={}
   const ref={
    'plus-out1':[.014,.064,-.089],'minus-out1':[-.007,.043,.145],
    'plus-out8':[.019,-.212,-.176],'plus-back12':[-.013,-.205,-.18],
    'plus-late21':[.012,-.213,-.177],'zero-late21':[-.018,-.221,-.179]
   }[name]
   if(ref||name==='minus-back17'){
    if(!deg)throw Error(name)
    if(ref)origin=r.root.worldToLocal(w.localToWorld(vec().fromArray(ref)))
    else {
      const pts=[]
      for(let j=0;j<w.geometry.attributes.position.count;j++){
       w.getVertexPosition(j,v).applyMatrix4(w.matrixWorld)
       pts.push([v.y-m.terrain.heightAt(v.x,v.z),v.clone()])
      }
      origin=r.root.worldToLocal(pts.sort((a,b)=>a[0]-b[0])[0][1])
    }
    options.focus=origin.toArray()
    label='zoom-'+name;verify=true;gr.render();origin=null
   }""")
 s=s.replace('const draw=path','const draw=[1,17,21].includes(i)|| (path').replace('20].includes(i)','20].includes(i))')
 return s
def final(src):
 s=center(src).replace("rigYaw:r.root.rotation.y","rigYaw:r.root.rotation.y,worldForward:vec().set(0,0,-1).transformDirection(r.root.matrixWorld).toArray(),weapon:w.geometry.attributes.position.count")
 return s.replace(' rows.push({samples,transitions})',""" const ads=[]
 mouse(2,true)
 for(let i=1;i<=32;i++){
  await mark('ads'+i,i===32,i===32)
  ads.push(samples.pop())
 }
 mouse(2,false)
 rows.push({samples,transitions,ads})""")
def paw(src,short):
 s=final(src).replace('const row=step(1/60,deg?name:"",check)',"""const palm=/^plus-(out2|back19|early2|late2|late28)$/.test(name)
   const row=step(1/60,(palm||deg)?name:"",check||palm)""")
 s=s.replace('const options={}',"""const options={}
   if(palm){
    options.hand=paws.map(o=>r.root.worldToLocal(o.getWorldPosition(vec())).toArray())
    options.low=paws.map(o=>{
      let min=Infinity
      for(let j=0;j<o.geometry.attributes.position.count;j++){
       o.getVertexPosition(j,v).applyMatrix4(o.matrixWorld)
       min=Math.min(min,v.y-m.terrain.heightAt(v.x,v.z))
      }
      return min
    })
    origin=vec().fromArray(options.hand[0])
    label='paw-'+name;verify=true;gr.render();origin=null
   }""")
 s=s.replace("if((label.endsWith('out8')||origin&&j===1) && (id==='held'||id==='head'))","if(label.startsWith('paw-')?(id==='paw0'||id==='head'):((label.endsWith('out8')||origin&&j===1)&&(id==='held'||id==='head')))")
 if short:
  s=s.replace('(palm||deg)?name','palm?name').replace("if(ref||name==='minus-back17')","if(false)").replace("['plus',.24],['zero',0],['minus',-.24]","['plus',.24]").replace('mouse(2,true)\n for(let i=1;i<=32','mouse(2,true)\n for(let i=1;i<=0')
 return s
