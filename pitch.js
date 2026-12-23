 mouse(2,false);advance(20);tap('KeyC');advance(30)
 await change('technician','boonie',{eyewear:'round',ears:'long',earring:'hoop'})
 tap('KeyH');advance(55)
 let target=0
 for(const [code,to] of [['plus',.24],['zero',0],['minus',-.24]]){
  target=to
  movePitch(to);advance(22)
  console.log('QA pin',code,p.pitch,p.yaw,g.pc.yaw,p.prone)
  if(!p.prone||Math.abs(p.pitch-to)>.005)throw Error('pin')
  for(const [path,digit,n,reverse] of [['out',2,24,0],['back',1,24,0],['early',2,31,8],['late',2,38,14]]){
   tap('Digit'+digit)
   for(let i=1;i<=n;i++){
    if(i===reverse+1&&reverse)tap('Digit1')
    const draw=path==='out'?[6,7,8,9,10,16].includes(i):path==='back'?[5,10,11,12,13].includes(i):[8,9,11,14,15,17,20].includes(i)
    const check=path==='out'?[7,8,9].includes(i):path==='back'?i===12:i===reverse
    await mark(code+'-'+path+i,draw,check)
   }
   advance(5)
  }
 }
 rows.push({samples,transitions})
 await Promise.all(jobs)
 return {rows,shots,backend:gr.backend,map:g.mapId}
}
