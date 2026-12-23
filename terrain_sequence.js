 mouse(2,false);advance(20);tap('KeyC');advance(30)
 await change('technician','boonie',{eyewear:'round',ears:'long',earring:'hoop'})
 tap('KeyH');advance(55)
 let target=0,interval=1/60,sub=false,actorTime=0,stance=0
 const sites=[]
 const plan=tag.includes('Hills')?[['slope',-124,-29,.12],['rough',-110,-55,-.12]]:[['flatP',null,null,.24],['flat0',null,null,0],['flatM',null,null,-.24]]
 for(const [code,x,z,to] of plan){
  if(x!==null){
    const count=p.spawnCount
    m.spawnAt(p,'hq',{x,z,yaw:-Math.PI/2})
    if(p.spawnCount!==count+1)throw Error('spawn')
    advance(4);await rig().rivet?.ready;advance(24)
    if(!p.prone)tap('KeyH')
    advance(55)
  }
  target=to;movePitch(to);advance(22)
  const {x:X,z:Z}=p.pos,h=(i,j)=>m.terrain.heightAt(X+i,Z+j)
  const heights=[]
  for(let i=-1;i<=1;i+=.5)for(let j=-1;j<=1;j+=.5)heights.push([i,j,h(i,j)])
  sites.push({code,x,z,X,Z,heights,spawn:p.spawnCount})
  console.log('QA site',code,X,Z,p.pitch,p.yaw,p.prone,p.kit,p.slots.map(x=>x.def.id))
  if(x!==null&&Math.hypot(X-x,Z-z)>.05)throw Error('spawn moved')
  const r=rig(),update=r.update
  r.update=function(s,input,...args){
    const orig=input.t
    if(sub)input.t+=1/120
    actorTime=input.t;stance=input.prone
    try{return update.call(this,s,input,...args)}finally{input.t=orig}
  }
  for(const [path,digit,n,reverse] of [['out',2,24,0],['back',1,24,0],['early',2,31,8],['late',2,38,14]]){
   tap('Digit'+digit)
   let half=false
   for(let i=1;i<=n;i++){
    if(i===reverse+1&&reverse)tap('Digit1')
    const k=path+i,contact=['out9','back10','back12','late9','late19'].includes(k)
    const foot=tag.includes('Feet')
    const floor=foot?['back3','out5','late21'].includes(k):x!==null?['out18','back3','back17','early3','late26'].includes(k):code==='flat0'&&['back3','out5','late21'].includes(k)
    interval=half?1/120:1/60;sub=false
    await mark(code+'-'+(floor?'floor-':'')+k,!tag.includes('Scan')&&((!foot&&contact)||floor),(!foot&&contact)||floor)
    half=(path==='out'||path==='back')&&[8,10].includes(i)||path==='late'&&[18,19].includes(i)
    if(x===null)half=false
    if(half){
      interval=1/120;sub=true
      const capture=!tag.includes('Scan')&&!foot&&(code==='flat0'||x!==null&&path==='out')
      await mark(code+'-'+k+'h',capture,capture)
      sub=false
    }
   }
   advance(5)
  }
  r.update=update
 }
 const ads=[]
 if(tag.startsWith('gridHillsB')){
  mouse(2,true);interval=1/60
  for(let i=1;i<=32;i++){
   await mark('ads'+i,i===32,i===32)
   ads.push(samples.pop())
  }
  mouse(2,false)
 }
 rows.push({samples,sites,ads})
 await Promise.all(jobs)
 return {rows,shots,backend:gr.backend,map:g.mapId}
}
