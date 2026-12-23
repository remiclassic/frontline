from pathlib import Path
p=Path('rivet-session.test.mjs')
s=p.read_text().rstrip()[:-2]+"""
 const get=(p,who)=>p.state.players.find(x=>x[0]===who.welcome.id)
 const start=get(a,a)[22]
 let tick=0
 const fire=setInterval(()=>{
  const x=get(b,a),y=get(b,b)
  if(!x||!y)return
  const dx=x[1]-y[1],dz=x[2]-y[2],dist=Math.hypot(dx,dz)
  const yaw=Math.atan2(-dx,-dz)
  if(tick++%30===0)console.log('range',dist,'hp',x[11],'state',x[10],x.slice(1,4),y.slice(1,4))
  b.send({t:'input',controls:[0,0,dist<32?5:0,yaw,Math.atan2(x[8]-y[8],dist),0,dist>5?1:0,0]})
  a.send({t:'input',controls:[0,0,0,Math.atan2(dx,dz),0,0,dist>5?1:0,0]})
 },55)
 try{
   await waitFor(()=>[a,b].every(p=>get(p,a)[22]>start&&get(p,a)[10]==='alive'),'replicated respawn')
   for(const p of [a,b])assert.equal(get(p,a)[13],'engineer')
 }finally{clearInterval(fire)}
})
"""
Path('rivet-respawn.test.mjs').write_text(s)
