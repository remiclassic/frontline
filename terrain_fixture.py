from pathlib import Path
from pitch import build
def prepare(src):
 s=build(src)
 s=s[:s.index(' mouse(2,false);advance(20)')]+Path('terrain_sequence.js').read_text()
 s=s.replace('const row=step(1/60,deg?name:"",check)','const row=step(interval,deg?name:"",check)')
 s=s.replace('draw(j!==0)','if(!j)draw(false);draw(true)')
 s=s.replace('center.y-=j===0?.06:0',"""const low=/floor/.test(label)
     const foot=low&&(label.startsWith('detail-')||tag.includes('Feet')||label.startsWith('flat0-'))
     if(!j){
      if(foot)center.copy(r.root.worldToLocal(r.paws[0].mesh.getWorldPosition(vec())))
      else if(low)center.copy(r.root.worldToLocal(w.getWorldPosition(vec())))
      else center.copy(r.root.worldToLocal(r.paws[1].mesh.getWorldPosition(vec())))
     }""")
 s=s.replace('cam.fov=59','cam.fov=foot?24:low?49:43').replace('1.28*Math.sin(t),.61,-1.28*Math.cos(t)','1.35*Math.sin(t),foot?.24:low?.26:.48,-1.35*Math.cos(t)')
 s=s.replace("if(label.endsWith('out8') && (id==='held'||id==='head'))","if((label.startsWith('flat0-')||label.includes('floor')||label.endsWith('back12'))&&(id==='cape'||id==='paw1'||foot&&id==='paw0'||id==='held'&&old||id.startsWith('Stowed')))").replace("+'-'+id,c.toDataURL","+'-'+id.split(' ').pop(),c.toDataURL").replace("jpeg',.84","jpeg',.71").replace("jpeg',.81","jpeg',.74")
 s=s.replace('const options={}',"""const options={}
   function gap(obj){
    if(!obj.visible)return null
    let terrain=Infinity,root=Infinity,at
    for(let j=0;j<obj.geometry.attributes.position.count;j++){
     obj.getVertexPosition(j,v).applyMatrix4(obj.matrixWorld)
     const dy=v.y-m.terrain.heightAt(v.x,v.z)
     if(dy<terrain){terrain=dy;at=v.toArray()}
     root=Math.min(root,r.root.worldToLocal(v).y)
    }
    return {root,terrain,at}
   }
   options.paws=paws.map(gap);options.train=gap(cape);options.worn=parts.map(gap)
   options.weapon=gap(w)
   if(tag.startsWith('gridHillsB')&&name.endsWith('floor-back3')){
    label='detail-'+name;verify=true;origin=r.root.worldToLocal(paws[0].getWorldPosition(vec()))
    gr.render();origin=null
   }
   options.kit=p.kit;options.spawn=p.spawnCount;options.pos=p.pos.toArray()
   options.forward=vec().set(0,0,-1).transformDirection(r.root.matrixWorld).toArray()
   options.sub=sub;options.actorTime=actorTime;options.stance=stance
   options.weaponVertices=w.geometry.attributes.position.count
   if(!p.prone||p.crouch||!p.showBody||Math.abs(p.pitch-target)>.005||Math.abs(p.yaw+Math.PI/2)>.002||p.kit!=='technician')throw Error('state '+name+' '+[p.pitch,p.yaw,p.prone,p.kit])
   """)
 s=s.replace("const weaponY=[]",Path("terrain_probe.js").read_text()+"const weaponY=[]")
 return s.replace('console.log(\'QA\',name','if(deg)console.log(\'QA\',name')


# Same hill history, only render three ADS checkpoints, at cheek height.
def cheek(s):
 return (s.replace("!tag.includes('Scan')","false")
  .replace("&&name.endsWith('floor-back3')","&&false")
  .replace("i===32,i===32","[3,8,32].includes(i),true")
  .replace("else center.copy(r.root.worldToLocal(r.paws[1].mesh.getWorldPosition(vec())))","else {center.copy(r.root.worldToLocal(h.getWorldPosition(vec())));center.x+=.11;center.y-=.03}")
  .replace("cam.fov=foot?24:low?49:43","cam.fov=20")
  .replace("foot?.24:low?.26:.48","-.04")
  .replace("if((label.startsWith('flat0-')","if(id==='head'||id==='held'||(label.startsWith('flat0-')")
  .replace("hits.push(m.name||'unnamed');break","""if(root.watch){
    hits.push([m.name,...weapon.worldToLocal(hit.clone()).toArray().map(x=>+x.toFixed(4))])
    if(hits.length>40)break
   }else{hits.push(m.name||'unnamed');break}""")
  .replace('const options={}',"""const options={}
   if(name.startsWith('ads')&&hit.headGun?.length){
    head.watch=true;options.trace=hits(head,w);delete head.watch
   }"""))
