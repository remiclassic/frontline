from pathlib import Path
s=Path('bench.py').read_text().replace("  page.goto",'''  page.add_init_script("""localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false,renderScale:1}))
  window.slowGL=[]
  const gl=WebGL2RenderingContext.prototype
  for(const name of ['getProgramParameter','getShaderParameter','getError','getParameter','texImage2D','texSubImage2D','texStorage2D','drawElements','drawArrays','useProgram','blitFramebuffer','readPixels','getQueryParameter','clientWaitSync','bufferSubData','bufferData','checkFramebufferStatus','linkProgram','compileShader','finish','flush']){
   const original=gl[name]
   gl[name]=function(...args){const s=performance.now();const result=original.apply(this,args);const ms=performance.now()-s;if(ms>200)slowGL.push([name,Math.round(ms)]);return result}
  }""")
  page.goto''').replace('    const attached=now()',"""    const attached=now()
    const m=g.match,p=m.player
    if(location.search.includes('crowd')){
      const others=m.soldiers.filter(s=>s!==p&&s.team===p.team).slice(0,4)
      for(const [i,s] of others.entries()){
        s.cls='engineer';s.respawnT=0;m.spawn(s,'hq',{x:p.pos.x-2+i*1.3,z:p.pos.z-3,yaw:Math.PI})
      }
      for(let i=0;i<8;i++)await frame()
    }""").replace('i<100','i<70').replace('i>18','i>28').replace('return {backend:', 'return {slowGL:slowGL.slice(-16),soldiers:m.soldiers.length,backend:')
Path('fixed.py').write_text(s)
