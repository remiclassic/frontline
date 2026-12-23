from pathlib import Path
s=Path('probe.py').read_text().split("   print(page.evaluate")[0].replace(' for flags',' context=b.new_context(viewport={"width":1280,"height":720})\n for flags').replace("b.new_page(viewport={'width':1280,'height':720})","context.new_page()")
s+="""
   print(page.evaluate('''async()=>{
    const g=r07game,gr=g.gr,r=g.views.actor(g.match.player).rig,now=()=>performance.now(),ready=now()
    const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(now())))
    for(let i=0;i<300&&r.rivet&&!r.rivet.model;i++)await frame()
    const attached=now()
    let t=await frame(),arr=[],renderTimes=[]
    const render=gr.render.bind(gr)
    gr.render=(...args)=>{const s=now();try{return render(...args)}finally{renderTimes.push(now()-s)}}
    const size=()=>[gr.canvas.width,gr.canvas.height]
    const initial=size()
    for(let i=0;i<100;i++){let z=await frame();arr.push(z-t);t=z;if(i>18&&z-attached>18000)break}
    const stats=a=>{a.sort((x,y)=>x-y);return [a.length,...[.5,.95,1].map(p=>a[Math.ceil(p*a.length)-1]),1000*a.length/a.reduce((x,y)=>x+y,0)]}
    const mem=gr.renderer.info.memory
    return {backend:gr.backend,hardware:gr.gpuName,ready,attached,initial,final:size(),quality:g.settings.data.quality,scale:g.settings.data.renderScale,heads:g.views.soldiers.filter(v=>v.rig?.rivet?.model?.visible).length,warm:arr.slice(0,8),frames:stats(arr.slice(8)),render:stats(renderTimes.slice(8)),gpu:gr.gpuMs,heap:performance.memory.usedJSHeapSize,renderer:mem.total,textures:mem.texturesSize}
   }'''))
  except Exception as e:print(str(e)[:300])
  page.close()
 b.close()
"""
Path('bench.py').write_text(s)
