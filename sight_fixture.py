from pathlib import Path
def follow(s):
 a=s.index('    const sheet=')
 b=s.index('   }finally{cam.position',a)
 s=s[:a]+Path('sight_views.js').read_text()+s[b:]
 s=s.replace("!tag.includes('Scan')","false").replace("&&name.endsWith('floor-back3')","&&false")
 a=s.index(' const ads=[]')
 b=s.index(' rows.push({samples,sites,ads})',a)
 return s[:a]+"""
 const ads=[]
 interval=1/60
 const r=rig(),original=r.update
 r.update=function(s,input,...args){actorTime=input.t;stance=input.prone;return original.call(this,s,input,...args)}
 for(const [prefix,count,on,frames] of [['in',32,true,[2,3,8]],['hold',8,true,[8]],['exit',32,false,[1,3,32]]]){
  if(prefix!=='hold')mouse(2,on)
  for(let i=1;i<=count;i++){
   await mark(prefix+i,frames.includes(i),true)
   const row=samples.pop()
   const pc=g.pc
   row.camera={active:I.active,button:I.buttons[2],shoulder:g.settings.data.shoulderAim,third:pc.thirdPerson,scoped:pc.scoped,ads:pc.ads,pos:cam.position.toArray(),dir:cam.getWorldDirection(vec()).toArray(),fov:cam.fov,aspect:cam.aspect}
   ads.push(row)
  }
 }
 r.update=original
 """+s[b:]
