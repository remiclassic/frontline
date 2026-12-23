from pathlib import Path
p=Path('src/render/creatures/Rivet.ts')
s=p.read_text().replace("const dict=(scene.getObjectByName('Head') as T.Mesh)?.morphTargetDictionary","const dict:Record<string,number>={}\n   scene.traverse(n=>Object.assign(dict,(n as T.Mesh).morphTargetDictionary))")
p.write_text(s)
p=Path('probe.py')
s=p.read_text().replace('timeout=90000','timeout=160000').replace("   page.screenshot(path=flags+'.jpg',timeout=15000)",'''   print(page.evaluate("""()=>{const times=framesMs.slice(4).sort((a,b)=>a-b);return {ms:times,parts:r.rivet?.parts.map(m=>m.name),neck:r.rivet?.fitted?.userData}}"""))
   page.screenshot(path=flags+'.jpg',timeout=25000)
   if 'inspect' in flags:
    page.evaluate("""()=>{const g=r07game,gr=g.gr,render=gr.render.bind(gr),c=gr.camera;window.angle=0;
    gr.render=(...a)=>{const x=c.position.clone(),q=c.quaternion.clone(),p=x.clone();c.position.copy(r.head.localToWorld(p.set(.8*Math.sin(angle),.15,-.8*Math.cos(angle))));c.lookAt(r.head.localToWorld(p.set(0,.10,0)));render(...a);c.position.copy(x);c.quaternion.copy(q);c.updateMatrixWorld()}
    }""")
    for i in range(4):
     page.evaluate("""i=>{window.angle=[0,1.57,3.14,0][i];r.force.lids=i===3?1:0;if(i===3)r.rivet.speech.play({currentTime:0,currentSrc:''},[{time:0,pose:{AA:1}}])}""",i)
     page.wait_for_timeout(750)
     page.screenshot(path=f'view{i}.jpg',clip=dict(x=365,y=85,width=550,height=550))''')
p.write_text(s)
