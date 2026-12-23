from compare import *
with sync_playwright() as pw:
 b=launch(pw)
 for kind in ['old','new']:
  p=open_game(b,kind,'gl','&r07view=0')
  for a in [0,90,180]:
   print(kind,a,p.evaluate("""async a=>{window.r07angle=a;rig().force.lids=0;for(let i=0;i<6;i++)await frame();return [gr.backend,gr.canvas.width,gr.canvas.height]}""",a))
   p.screenshot(path=f'compare-{kind}-{a}.png',clip=dict(x=410,y=124,width=460,height=460))
  p.close()
 b.close()

