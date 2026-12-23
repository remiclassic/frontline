from pathlib import Path
s=Path('probe.py').read_text().split("   print(page.evaluate")[0]
s+="""
   page.wait_for_function('r07game.views.actor(r07game.match.player).rig.rivet?.model?.visible',timeout=90000)
   page.evaluate('''()=>{
    const g=r07game,m=g.match
    Object.assign(window,{g,m,p:m.player,rig:()=>g.views.actor(m.player).rig})
    g.input.fakeLock=true
   }''')
   def step(name,js=''):
    page.evaluate('()=>{'+js+'}')
    page.evaluate('''async()=>{for(let i=0;i<6;i++)await new Promise(ok=>requestAnimationFrame(ok))}''')
    print(name,page.evaluate('''()=>[p.cls,p.state,p.spawnCount,p.showBody,p.crouch,p.aim,p.reload,p.pos.x,p.pos.z,rig()?.rivet?.model?.visible,rig()?.rivet?.fitted?.userData.rings,g.gr.backend]'''))
    page.screenshot(path='play-'+name+'.jpg',clip=dict(x=400,y=125,width=480,height=470),timeout=30000)
   step('front')
   for hat in ['cap','boonie','beret','visor','graveking','dawnwoken','standard']:
    step(hat,"g.views.playerLooks.set('engineer',{...g.views.lookFor('engineer'),helmet:'"+hat+"'})")
   step('profile','r07angle=90;g.input.keys.add("KeyW");g.input.keys.add("ShiftLeft")')
   step('crouch','g.input.keys.clear();g.input.pressed.add("KeyC")')
   step('ads','g.input.buttons[2]=true')
   step('fire','g.input.buttons[0]=true')
   step('reload','g.input.buttons[0]=g.input.buttons[2]=false;g.input.pressed.add("KeyR")')
   step('rear','r07angle=180')
   step('voice','r07angle=0;rig().force.lids=.5;rig().rivet.speech.play({currentSrc:"",currentTime:0},[{time:0,pose:{OH:.6,AA:.4}}])')
   step('closed','rig().force.lids=1')
   step('fps','g.input.pressed.add("KeyV")')
   step('third','g.input.pressed.add("KeyV")')
   for cls in ['rifleman','engineer','rifleman','engineer']:
    step(cls,"p.cls='"+cls+"';p.respawnT=0;m.spawn(p,'hq')")
  except Exception as e:print(str(e)[:500])
  page.close()
 b.close()
"""
Path('flows.py').write_text(s)
