import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./node_modules/.phase8-tools','./tmp/iwdeps','./tmp/gallery-deps']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const out='docs/ironwild/v6/validation/finishes/';
fs.mkdirSync(out,{recursive:true});
try{
const page=await browser.newPage({viewport:{width:1152,height:960}});
page.on('pageerror',e=>console.log(e.message));
await page.routeWebSocket('**/*',()=>{});
if(process.argv[2]==='before')for(const name of ['IronwildJoints','IronwildKnockout']){
 await page.route('**/src/dev/'+name+'.js*',async route=>{
  const r=await route.fetch();
  const threeURL=(await r.text()).match(/from ['"]([^'"]*three_webgpu[^'"]*)['"]/)[1];
  const body=fs.readFileSync(out+name+'.before.txt','utf8').replaceAll(/from '([^']+)'/g,(raw,id)=>{
   if(id==='three/webgpu')return "from '"+threeURL+"'";
   return "from '"+id+((id.startsWith('../'))?'.ts':'.js')+"'";
  });
  await route.fulfill({response:r,body})
 });
}

await page.route('**/src/dev/IronwildDuelLab.js*',async route=>{
 const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.probe={Duel,ShieldReplay,renderer,scene,camera,canvas,T};'});
});
await page.goto('http://127.0.0.1:5298/ironwild.html?duel&combo=rabbit1&frame=0&webgl');
await page.waitForFunction(()=>window.probe,null,{timeout:10000});
const {stats,shot}=await page.evaluate(()=>{
 const {Duel,ShieldReplay,renderer,scene,camera,canvas,T}=probe;
 scene.remove(duelStudy.duel.hero.root,duelStudy.duel.rival.root);
 const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=1020;
 const ctx=sheet.getContext('2d'),stats={};
 const modes=['rabbit1','rabbit2','rabbit3','otter1','otter2','otter3'];
 for(const [row,mode] of modes.entries()){
  const d=new Duel('kite','trainer',135),rep=new ShieldReplay(mode);
  scene.add(d.hero.root,d.rival.root);
  const peaks=stats[mode]={};
  for(let i=0;i<92;i++)d.step(1/60);
  const prev={};
  let col=0;
  for(let i=0;i<380;i++){
   rep.step(d);
   const pair=d.player.execution;if(!pair)continue;
   const t=pair.frame;
   const peak=(key,x)=>{if(!peaks[key]||x>peaks[key][0])peaks[key]=[+x.toFixed(4),t,i]};
   for(const [name,r] of [['rabbit',d.hero],['otter',d.rival]]){
    const attack=mode.startsWith(name),id=attack?'a':'v';
    const world=o=>o.getWorldPosition(new T.Vector3());
    const p=world(r.weapon),b=r.boot.map(world),q=[...r.legU,...r.legL,...r.armU,...r.armL].map(o=>o.quaternion.clone());
    const held=attack||t<pair.impact;
    if(held){
     peak(id+'Grip',world(r.paws[1].mesh).distanceTo(p));
     if(name==='otter')peak(id+'Support',world(r.paws[0].mesh).distanceTo(r.weapon.localToWorld(new T.Vector3(0,-.144,0))));
    }
    const low=o=>{
     const a=o.geometry.attributes.position,m=o.matrixWorld.elements;
     let y=Infinity;
     for(let k=0;k<a.count;k++)y=Math.min(y,m[1]*a.getX(k)+m[5]*a.getY(k)+m[9]*a.getZ(k)+m[13]);
     return y;
    };
    peak(id+'Floor',-Math.min(...r.boot.map(low)));
    peak(id+'Sword',-low(r.weapon));
    if(r.shield.visible)peak(id+'Shield',-low(r.shield));
    const chest=world(r.spine),rotation=r.spine.getWorldQuaternion(new T.Quaternion()),sw=r.shield.quaternion.clone(),bw=r.weapon.quaternion.clone();
    if(prev[id]){
     if(held&&name==='rabbit'){
      peak('ShieldSpin',sw.angleTo(prev[id].sw));
      peak('BladeSpin',bw.angleTo(prev[id].bw));
      peak('ChestSpin',rotation.angleTo(prev[id].rotation));
      peak('ChestShift',chest.distanceTo(prev[id].chest));
     }
     if(held)peak(id+'Hilt',p.distanceTo(prev[id].p));
     b.forEach((v,j)=>peak(id+'Boot',v.distanceTo(prev[id].b[j])));
     q.forEach((a,j)=>peak(id+(j<4?'Leg':'Arm'),a.angleTo(prev[id].q[j])));
    }
    prev[id]={p,b,q,chest,rotation,sw,bw};
   }
   const frames=[5,pair.impact-3,pair.impact,pair.impact+6,pair.impact+18,pair.end-7];
   if(t>=frames[col]){
    const a=d.hero.root.position,b=d.rival.root.position;
    const c=a.clone().lerp(b,.5);c.y=.85;
    const ang=d.yaw+(mode.startsWith('otter')?-1:1)*1.21;
    camera.position.set(c.x+3.2*Math.sin(ang),1.55,c.z+3.2*Math.cos(ang));camera.lookAt(c);
    renderer.render(scene,camera);
    ctx.drawImage(canvas,canvas.width*.11,0,canvas.width*.78,canvas.height,240*col,170*row,240,170);
    ctx.fillStyle='#fff';ctx.fillText(mode+' '+t,240*col+5,170*row+15);
    col++;
   }
  }
  scene.remove(d.hero.root,d.rival.root);d.dispose()
 }
 return {stats,shot:sheet.toDataURL('image/jpeg',.95).split(',')[1]};
});
fs.writeFileSync(out+process.argv[2]+'.jpg',Buffer.from(shot,'base64'));
fs.writeFileSync(out+process.argv[2]+'.json',JSON.stringify(stats,null,2));
for(const [k,v] of Object.entries(stats))console.log(k,Object.entries(v).filter(([id])=>/Spin|Shift|Hilt/.test(id)).map(([id,a])=>id+' '+a[0]+'@'+a[1]).join(' '));
}finally{await browser.close()}

