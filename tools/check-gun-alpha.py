"""Regression check for dark rectangles in the first-person overlay. Requires Playwright and Chrome."""
import sys
from playwright.sync_api import sync_playwright

site = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 900, "height": 560})
    page.add_init_script("performance.setResourceTimingBufferSize(4000)")
    page.goto(site.rstrip("/") + "/play.html?debug&webgl&checkGunAlpha", wait_until="domcontentloaded")
    page.wait_for_function("!!window.__game?.effects?.gunFX")
    page.wait_for_function(r"""() => performance.getEntriesByType('resource')
      .filter(e => /gunfx\/(muzzle_|flare_|smokepuff_)/.test(e.name)).length >= 16""")
    page.wait_for_timeout(600)
    rows = page.evaluate("""async () => {
      const game=window.__game, gr=game.gr, renderer=gr.renderer;
      const camera=gr.camera.clone(), scene=new gr.emptyScene.constructor();
      const fx=new game.effects.gunFX.constructor(scene,true);
      const target=gr.overlay.clone();
      target.setSize(128,128);
      camera.position.set(0,0,0);
      camera.rotation.set(0,0,0);
      camera.aspect=1;
      camera.updateProjectionMatrix();
      const results=[];
      for(const id of ['rifle','pistol','smr','warden','thunderbark']){
        fx.clear();
        if(!fx.fire(id,camera.position.clone().set(0,0,-1),0,false))throw Error(id+' did not load');
        for(const dt of [0,.1]){
          fx.update(dt);
          for(const o of fx.root.children)if(!o.isSprite)o.visible=false;
          const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
          const color=renderer.getClearColor(gr.clearColour).clone();
          renderer.setRenderTarget(target);
          renderer.setClearColor(0,0);
          renderer.render(scene,camera);
          const read=renderer.readRenderTargetPixelsAsync(target,0,0,128,128);
          renderer.setRenderTarget(prev);
          renderer.setClearColor(color,alpha);
          const pixels=await read;
          let covered=0,lit=0;
          // Any nonzero alpha would attenuate the bright scene behind the additive pass.
          for(let i=0;i<pixels.length;i+=4){
            if(pixels[i+3])covered++;
            if(pixels[i])lit++;
          }
          results.push({id,dt,covered,lit});
        }
      }
      fx.dispose();
      target.dispose();
      return results;
    }""")
    browser.close()
    for row in rows:
        print(row)
        assert row["covered"] == 0 and row["lit"] > 0, row


