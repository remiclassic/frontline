import {createServer} from 'vite'
const plugin={name:'ironwild-lab',enforce:'pre',transform(code,id){
 const use="import {register,relight,inkWeight} from '/tools/ironwild-study.ts';\n"
 if(id.endsWith('/warcamp/Fortifications.ts'))return use+code.replace("c.finish.apply(g,c.uv,'C',c.near)","register(g,c.finish.apply(g,c.uv,'C',c.near).ao,glass)")
 if(id.endsWith('/render/Renderer.ts'))return use+code.replace('col = coverage.worldContours','const beforeContours=col; col = coverage.worldContours').replace('polish ? sp.getTextureNode(\'output\') : undefined);',"polish ? sp.getTextureNode('output') : undefined); col=inkWeight.mix(beforeContours,col);").replace('() => this.renderFrame(peripheralFov, interior)','() => relight(this,()=>this.renderFrame(peripheralFov, interior))')
 if(id.endsWith('/warcamp/Settlement.ts'))return code.replace('[-32,-10],[-34,1]','[-32,-10],[-32,-4],[-34,1]').replace('timberGate(w,inscribe);','{const root=w.world.scenery,n=root.children.length;timberGate(w,inscribe);window.layer=root.children.slice(n)}')
}}
const server=await createServer({plugins:[plugin],configFile:false,cacheDir:'node_modules/.vite-fort',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',strictPort:true,port:54987}})
await server.listen();server.printUrls()

