import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
const out='docs/golden-crown';
const gpu=process.argv.includes('--gpu');
const mobile=process.argv.includes('--touch');
mkdirSync(out+'/views',{recursive:true});
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',watch:null,hmr:false}});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1120,height:700},hasTouch:mobile,isMobile:mobile});
 page.on('pageerror',e=>console.log(e.message));
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300));});
 await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',thirdPerson:true,dynRes:false})));
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm'+(gpu?'':'&webgl')+(mobile?'&touch':''));
 await page.waitForFunction(()=>!!window.__game?.bootMs,null,{timeout:150000});
 console.log('Renderer',await page.evaluate(()=>window.__game.gr.backend));
 const rooms=await page.evaluate(async()=>{
   const {camp,gr}=window.__game,w=camp.walker;
   await gr.renderer.setAnimationLoop(null);
   camp.close();w.skip();
   w.teleport(0,-9,0,4);
   function walk(x,z){
     for(let j=0;j<450;j++){
       const dx=x-w.x,dz=z-w.z,d=Math.hypot(dx,dz);
       if(d<.15)return;
       w.tick(1/60,dx/d,-dz/d,0,0,false,false);
     }
     throw Error('Blocked '+[x,z]+' at '+[w.x,w.y,w.z]);
   }
   walk(0,-24);walk(2.94,-26);walk(2.94,-30.85);walk(0,-31.42);
   if(!camp.keep.door)throw Error('Door unavailable');
   camp.key('KeyE');
   if(!camp.keep.active)throw Error('Entry failed');
   walk(0,-42.25);
   function climb(level,up){
     const start=up?-42.25:-53.75,end=up?-53.75:-42.25;
     if(Math.abs(w.z-start)>1){
       walk(3.42,w.z);walk(3.42,start);walk(0,start);
     }
     walk(0,end);
     camp.keep.tick(.016);
     gr.render(undefined,camp.keep.interior);
     if(Math.abs(w.y-(7.75+5.5*level))>.01)throw Error('Wrong deck '+level+' at '+w.y);
   }
   for(let l=1;l<=4;l++)climb(l,true);
   w.poseFirst(true);
   for(let l=3;l>=-2;l--)climb(l,false);
   for(let l=-1;l<=0;l++)climb(l,true);
   walk(3.42,-53.75);walk(3.42,-42.25);walk(0,-42.25);walk(0,-34.6);
   camp.key('KeyE');
   if(camp.keep.active)throw Error('Exit failed');
   camp.key('KeyE');
   if(!camp.keep.active)throw Error('Re-entry failed');
   const {rooms}=await import('/src/warcamp/KeepPlan.ts');
   return rooms;
 });
 console.log('Reached the keep',rooms.length);
 if(mobile){
   await page.evaluate(()=>window.__game.camp.tick(.016));
   const use=page.locator('#wc-use');
   await use.tap({timeout:5000});
   await page.evaluate(()=>window.__game.camp.tick(.016));
   if(await page.evaluate(()=>window.__game.camp.keep.active))throw Error('Touch exit failed');
   await use.tap({timeout:5000});
   await page.evaluate(()=>window.__game.camp.tick(.016));
   if(!await page.evaluate(()=>window.__game.camp.keep.active))throw Error('Touch entry failed');
   console.log('Touch controls passed');
 }
 if(!gpu&&!mobile){
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 1990"><rect width="100%" height="100%" fill="#1c1725"/><g fill="#ffdf9e" font-family="Georgia" font-size="32"><text x="44" y="55">Golden Crown   /   The inner keep</text><g font-family="Arial" font-size="16"><text x="44" y="89">North ↑     •     Climb north, descend south. Use either side aisle to return. Select a room for a view.</text>';
 for(let k=0;k<7;k++){
   const row=rooms.slice(k*10,k*10+10);
   svg+='<g transform="translate('+(38+k%2*684)+' '+(120+Math.floor(k/2)*456)+')"><text y="29" font-size="24">'+['B2','B1','G','II','III','IV','V'][k]+'   /   '+row[0].name+'</text>';
   for(const {i,name} of row){
     const x=i===0?230:i===1?143:[0,115,398,513][(i-2)%4],y=!i?169:i===1?47:i<6?169:282,w=!i?168:i===1?342:115,h=!i?226:i===1?122:113;
     svg+='<a href="views/'+k+'-'+i+'.jpg"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(['Hidden vault','Prison cells','Treasury','Escape tunnel'].includes(name)?'#78412f':!i?'#602237':i===1?'#155255':'#383448')+'" stroke="#d5ab71"/><text text-anchor="middle" font-size="14" x="'+(x+w/2)+'" y="'+(y+h/2)+'">'+name+'</text></a>';
   }
   svg+='<g text-anchor="middle"><text x="314" y="205">'+(k<6?'↑ Up':'Top')+'</text><text x="314" y="358">'+(k?'↓ Down':'Lowest')+'</text><text x="230" y="238">↔</text><text x="398" y="238">↔</text><text x="230" y="348">↔</text><text x="398" y="348">↔</text><text x="314" y="174">↕</text>';
   for(const x of [115,513])for(const y of [233,345])svg+='<text x="'+x+'" y="'+y+'">↔</text>';
   svg+='<text x="314" y="421">'+(k===2?'↓ Inner doors • War Table • foregate':k===4?'Loggia ↓ private balcony':'')+'</text></g></g>';
 }
 svg+='<text x="734" y="1620">Copper rooms have a gate or hidden entrance.</text><text x="734" y="1660">B1    Guard station → Questioning → Evidence → Cells</text><text x="734" y="1700">B2    Moon shrine → Seal chamber → Escape tunnel</text><text x="734" y="1740">B2    Catacombs → Crypt → Hidden vault</text><text x="734" y="1780">II       Treasury requires 3 reputation with one faction.</text></g></g></svg>';
 writeFileSync(out+'/floor-plan.svg',svg);
 const order=[31,21,1,33,20,23,41,51,62,49,11,...rooms.map((_,i)=>i)];
 for(const n of new Set(order)){
   const r=rooms[n];
   const jpg=await page.evaluate(async r=>{
     const {gr,camp}=window.__game,k=camp.keep,w=camp.walker,c=gr.camera;
     const x=r.x+(r.i>1&&!['Kitchens','Escape tunnel'].includes(r.name)?-1.44:0),y=7.75+r.level*5.5,z=r.z+(r.i===1?5.36:r.i?2.64:6.44);
     Object.assign(w,{x,y,z});
     c.position.set(x,y+1.87,z);c.lookAt(r.x,y+1.99,r.z-(r.i===1?1.83:1.04));
     c.fov=79;c.updateProjectionMatrix();
     for(let j=0;j<4;j++)k.tick(.04);
     w.actor.root.visible=false;
     gr.render(undefined,k.interior);
     return gr.canvas.toDataURL('image/jpeg',.9).split(',')[1];
   },r);
   writeFileSync(out+'/views/'+(r.level+2)+'-'+r.i+'.jpg',Buffer.from(jpg,'base64'));
   console.log(r.name,jpg.length);
 }
 }
}finally{await browser?.close();await server.close();}
