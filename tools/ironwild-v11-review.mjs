// Headless Chrome review of the actual live route. No renderer replacement,
// time scaling, damage injection, model overrides or simulation shortcuts.
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./tmp/iwdeps','./node_modules/.phase8-tools','./tmp/gallery-deps']}));
const out='docs/ironwild/v11/';
fs.mkdirSync(out,{recursive:true});
const args=new Set(process.argv.slice(2)),gpu=args.has('--webgpu');
const weapons=['sabre','shield','longsword','axe','maul','spear','daggers','unarmed'];
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const results=[],errors=[];
const base=process.env.IRONWILD_URL||'http://127.0.0.1:5298/ironwild.html';
const url=(weapon,winner,view='Side')=>base+'?duel&rabbit='+weapon+'&otter='+weapon+'&winner='+winner+'&speed=0.25&view='+view;
const tag=gpu?'webgpu':'webgl';
const subset=weapons.some(x=>args.has(x))||args.has('otter')||args.has('rabbit');
try{
 const page=await browser.newPage({viewport:{width:1280,height:980}});
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.routeWebSocket('**/*',()=>{});
 if(args.has('--overview')){
  await overview(page,tag);
  process.exitCode=0;
 }
 let first=true;
 for(const winner of ['rabbit','otter'])for(const weapon of weapons){
  if(args.has('--overview'))continue;
  if(args.size&&weapons.some(x=>args.has(x))&&!args.has(weapon))continue;
  if(args.has('rabbit')&&winner!=='rabbit'||args.has('otter')&&winner!=='otter')continue;
  const link=url(weapon,winner);
  if(first||args.has('--reload')){
   await page.goto(link+'&inspect'+(gpu?'':'&webgl'));
   await page.waitForFunction(()=>window.liveStudy?.duel,null,{timeout:12000});
   first=false;
  }else{
   for(const [id,value] of [['rabbit',weapon],['otter',weapon],['winner',winner]]){
    if(await page.inputValue('#'+id)!==value)await page.selectOption('#'+id,value);
   }
  }
  const {stats,image}=await page.evaluate(({winner,weapon})=>{
   const api=window.liveStudy;
   const canvas=document.querySelector('#arena')||document.querySelector('canvas');
   if(!canvas)throw Error('Missing live canvas');
   const cameraViews=['Follow','Side','Hands','Side','Contact','Reverse','Front','Side','Follow'];
   const sheet=document.createElement('canvas'),w=512,h=288,caption=30;
   sheet.width=w*3;sheet.height=(h+caption)*3;
   const ctx=sheet.getContext('2d');
   const report={winner,weapon,rate:document.querySelector('#rate')?.value,frames:[],peaks:{},burst:[],warnings:[]};
   const peak=(key,v,f)=>{
    if(!Number.isFinite(v))throw Error(key+' nonfinite at '+f);
    if(!report.peaks[key]||v>report.peaks[key].value)report.peaks[key]={value:v,frame:f};
   };
   // Independent point-to-surface check using the closest point on each
   // rendered triangle. Project to the plane inside the triangle, and to
   // each finite edge elsewhere. getVertexPosition applies skinning.
   function distance(mark,roots){
    let best=Infinity;
    const p=mark.clone(),a=p.clone(),b=p.clone(),c=p.clone(),n=p.clone(),x=p.clone(),y=p.clone(),q=p.clone();
    function edge(u,v){
     x.subVectors(v,u);y.subVectors(p,u);
     const t=Math.min(1,Math.max(0,y.dot(x)/(x.lengthSq()||1)));
     best=Math.min(best,y.addScaledVector(x,-t).lengthSq());
    }
    function sign(u,v){return x.subVectors(v,u).cross(y.subVectors(q,u)).dot(n)}
    for(const root of roots)root.traverseVisible(mesh=>{
     if(!mesh.isMesh)return;
     const g=mesh.geometry,m=g.index;
     p.copy(mark);
     const read=(v,k)=>mesh.getVertexPosition(m?m.getX(k):k,v).applyMatrix4(mesh.matrixWorld);
     for(let j=0;j<(m?.count??g.attributes.position.count);j+=3){
      read(a,j);read(b,j+1);read(c,j+2);
      n.subVectors(b,a).cross(x.subVectors(c,a));
      if(n.lengthSq()<1e-18)continue;
      n.normalize();
      const depth=x.subVectors(p,a).dot(n);
      if(depth*depth>=best)continue;
      q.copy(p).addScaledVector(n,-depth);
      if(sign(a,b)>=0&&sign(b,c)>=0&&sign(c,a)>=0)best=depth*depth;
      else {edge(a,b);edge(b,c);edge(c,a)}
     }
    });
    return Math.sqrt(best);
   }
   let seen=false,last=-1,frames,prev;
   for(let tick=0;tick<=1200;tick++){
    const finish=api.duel.finish,s=finish?.study,e=s?.execution;
    if(!e){if(seen)break;api.step();continue}
    const f=finish.frame,r=s.rig,v=e.other;
    if(!seen){
     report.start=tick;report.first=f;report.expectedHit=e.impact;report.end=e.end;
     report.actor=r.character;report.receiver=v.character;report.kind=s.kind;
     if(r.character!==winner||v.character===winner||s.kind!==weapon)throw Error('Unexpected pairing '+JSON.stringify(report));
     frames=[6,e.impact-20,e.impact-10,e.impact-3,e.impact,e.impact+3,e.impact+12,e.impact+34,e.end-3];
     seen=true;
    }
    if(f===last)break;
    if(last>=0&&f!==last+1)report.warnings.push('jump '+last+' to '+f);
    last=f;
    r.root.updateMatrixWorld(true);v.root.updateMatrixWorld(true);
    const vec=()=>r.root.position.clone().set(0,0,0),at=o=>o.getWorldPosition(vec());
    const main=weapon==='daggers'?s.props[1]:weapon==='spear'?s.props[0]:r.weapon;
    const second=weapon==='daggers'?s.props[0]:weapon==='shield'?r.shield:e.gap?main:null;
    const hand=i=>at(r.paws[i].mesh);
    const hit=weapon==='shield'?r.shield:weapon==='unarmed'?r.paws[1].mesh:main;
    if(weapon!=='unarmed')peak('mainGrip',hand(1).distanceTo(at(main)),f);
    if(second)peak('secondGrip',hand(0).distanceTo(second.localToWorld(vec().setY(e.gap||0))),f);
    const gear=e.gear||[];
    if(f===report.first){
     report.defender=e.defenderKind;
     report.releaseTicks=gear.map(g=>e.impact+g.release);
     if(e.defenderKind!==weapon)report.warnings.push('receiver loadout');
    }
    for(const g of gear){
     if(f<=e.impact+g.release){
      peak(g.hand?'receiverGrip':'receiverOffhand',at(v.paws[g.hand].mesh).distanceTo(at(g.item)),f);
      if(g.hand&&e.defenderGap)peak('receiverSecondGrip',at(v.paws[0].mesh).distanceTo(g.item.localToWorld(vec().setY(e.defenderGap))),f);
     }
    }
    const now={main:hand(1),left:hand(0),rot:hit.getWorldQuaternion(r.root.quaternion.clone()),root:at(r.root)};
    if(prev){
     peak('mainStep',now.main.distanceTo(prev.main),f);peak('leftStep',now.left.distanceTo(prev.left),f);
     peak('rootStep',now.root.distanceTo(prev.root),f);peak('spin',now.rot.angleTo(prev.rot),f);
    }
    if(f<=Math.min(40,e.impact-20)){
     const feet=[...r.boot,...v.boot].map(at);
     if(weapon==='spear')(report.footTrace??=[]).push([f,...feet.map(p=>p.toArray().map(n=>+n.toFixed(4)))]);
     for(const p of feet)peak('bridgeFootDepth',Math.max(0,-p.y),f);
     if(prev?.feet){
      for(let j=0;j<4;j++){
       const shift=feet[j].distanceTo(prev.feet[j]);
       peak('bridgeFootStep',shift,f);
       if(Math.max(feet[j].y,prev.feet[j].y)<.012)peak('bridgeGroundShift',shift,f);
      }
      peak('bridgeMainStep',now.main.distanceTo(prev.main),f);
      peak('bridgeSecondStep',now.left.distanceTo(prev.left),f);
     }
     now.feet=feet;
    }
    prev=now;
    const props=weapon==='unarmed'?[]:[...new Set([main,second].filter(Boolean))];
    for(const part of [...props,...gear.map(g=>g.item)]){
     part.traverseVisible(o=>{
      if(!o.isMesh)return;
      const m=o.matrixWorld.elements,a=o.geometry.attributes.position;
      let low=Infinity;
      for(let i=0;i<a.count;i++)low=Math.min(low,m[1]*a.getX(i)+m[5]*a.getY(i)+m[9]*a.getZ(i)+m[13]);
      peak(props.includes(part)?'belowFloor':'receiverBelowFloor',Math.max(0,-low),f);
     });
    }
    if(f>=e.impact){
     v.head.traverseVisible(o=>{
      if(!o.isMesh)return;
      const m=o.matrixWorld.elements,a=o.geometry.attributes.position;
      let low=Infinity;
      for(let i=0;i<a.count;i++)low=Math.min(low,m[1]*a.getX(i)+m[5]*a.getY(i)+m[9]*a.getZ(i)+m[13]);
      peak('receiverHeadDepth',Math.max(0,-low),f);
      peak(o===v.head?'skullDepth':v.ears.includes(o)?'earDepth':'expressionDepth',Math.max(0,-low),f);
     });
    }
    if(e.burst.visible)report.burst.push(f);
    if(finish.pair.target.hp===0&&report.ko===undefined)report.ko=f;
    if(api.duel.cues.some(c=>c.kind==='finish'))(report.finishCues??=[]).push(f);
    if(f===e.impact){
     const mark=r.root.localToWorld(e.point.clone());
     report.hit={targetError:e.error,receiverSurface:distance(mark,[v.spine.children[0],v.head,...v.armU]),strikerSurface:distance(mark,[hit]),effectError:at(e.burst).distanceTo(mark)};
    }
    const idx=frames.indexOf(f);
    if(idx>=0){
     const name=cameraViews[idx];
     api.view(name);
     const x=idx%3*w,y=Math.floor(idx/3)*(h+caption);
     ctx.fillStyle='#0c1723';ctx.fillRect(x,y,w,h+caption);
     ctx.drawImage(canvas,x,y,w,h);
     ctx.font='600 15px system-ui';ctx.fillStyle=f===e.impact?'#ffbf64':'#e3edf4';
     ctx.fillText(winner.toUpperCase()+'   /   '+weapon+'   ·   '+name+'   ·   tick '+f+(f===e.impact?'    CONTACT':''),x+12,y+h+20);
     report.frames.push(f);
    }
    if(f>=e.end)break;
    api.step();
   }
   report.api=canvas.getContext('webgl2')?'WebGL2':canvas.getContext('webgpu')?'WebGPU':'unknown';
   if(!seen)throw Error('No live finishing move within 1200 ticks');
   report.last=last;
   if(report.ko!==report.expectedHit||report.finishCues?.length!==1||report.finishCues[0]!==report.expectedHit)report.warnings.push('KO timing');
   if(report.first!==0||report.last!==report.end)report.warnings.push('truncated finish');
   if(report.peaks.bridgeFootStep?.value>.18)report.warnings.push('entry foot jump');
   if(report.peaks.bridgeGroundShift?.value>.06)report.warnings.push('entry ground shift');
   if(!report.hit||Object.values(report.hit).some(v=>!Number.isFinite(v)||v>.01))report.warnings.push('contact');
   if(report.frames.length!==9)report.warnings.push('missing captures');
   if(report.burst.length!==13||report.burst[0]!==report.expectedHit)report.warnings.push('burst timing');
   for(const name of ['mainGrip','secondGrip','belowFloor','receiverBelowFloor','receiverHeadDepth','receiverGrip','receiverOffhand','receiverSecondGrip'])if(report.peaks[name]?.value>.01)report.warnings.push(name);
   const pixels=ctx.getImageData(0,0,w,h).data;
   if(!pixels.some((n,i)=>i%4!==3&&n>65))report.warnings.push('blank capture');
   return {stats:report,image:sheet.toDataURL('image/jpeg',.92).split(',')[1]};
  },{winner,weapon});
  const id=winner+'-'+weapon;
  if(stats.api!==(gpu?'WebGPU':'WebGL2'))stats.warnings.push('unexpected backend');
  if(Number(stats.rate)!==.25)stats.warnings.push('unexpected speed');
  fs.writeFileSync(out+id+'-'+tag+'.jpg',Buffer.from(image,'base64'));
  results.push({...stats,url:link});
  fs.writeFileSync(out+(subset?'partial-':'')+tag+'.json',JSON.stringify({results,errors},null,2));
  console.log(id,stats.first,stats.last,stats.hit?.receiverSurface,stats.hit?.strikerSurface,stats.warnings);
 }
 if(!subset&&!args.has('--overview')){
  await overview(page,tag);
  const markdown=['# Live duel review · '+(gpu?'WebGPU':'WebGL2'),'','[Impact sheet](impact-'+tag+'.jpg)','',
   'Each sheet follows one live finishing move in nine frames. The middle frame is the impact tick. Open any angle link to replay the whole exchange at quarter speed.', '',
   '| Winner | Equipment | Frames | Side | Hands | Contact | Reverse | Grip error | Surface gap | Checks |',
   '|---|---|---|---|---|---|---|---:|---:|---|'];
  for(const r of results){
   const grip=Object.entries(r.peaks).filter(([key])=>/grip|offhand/i.test(key)).map(([,p])=>p.value);
   const gap=Math.max(r.hit.receiverSurface,r.hit.strikerSurface);
   const links=['Side','Hands','Contact','Reverse'].map(view=>'['+view+']('+url(r.weapon,r.winner,view)+')');
   markdown.push('| '+[r.winner,r.weapon,'[Sheet]('+r.winner+'-'+r.weapon+'-'+tag+'.jpg)',...links,
     grip.length?(1000*Math.max(...grip)).toFixed(2)+' mm':'Free hands',
     (1000*gap).toFixed(3)+' mm',r.warnings.join(', ')||'Pass'].join(' | ')+' |');
  }
  markdown.push('', 'Grip error is the greatest palm-to-socket distance while held on either character. It includes the transition into the finish. Surface gap takes the larger of the distances from the contact marker to the striking geometry and to the nearest triangle on the receiving torso, head or upper arms. The check uses deformed vertices for the striking glove. These sampled distances do not certify full-mesh collision clearance.',
   '', 'The script advances one 60 Hz tick at a time using the lab inspector. It measures grip, equipment clearance above the floor, cue and knockout timing, spark duration, and foot motion through entry. It verifies the rate selector separately. These checks do not measure playback performance or artistic quality.',
   '', '[Raw measurements]('+tag+'.json) · [Review script](../../../tools/ironwild-v11-review.mjs)');
  fs.writeFileSync(out+'review-'+tag+'.md',markdown.join('\n')+'\n');
 }
 if(args.has('--playback')){
  await page.goto(url('maul','otter','Side')+(gpu?'':'&webgl'));
  await page.waitForFunction(()=>window.liveStudy?.playing);
  const playback=await page.evaluate(async()=>{
   const api=window.liveStudy,views=['Side','Reverse','Hands','Contact','Follow'];
   const samples=[];
   for(const view of views){
    api.view(view);
    const first=performance.now(),clock=api.duel.elapsed;
    await new Promise(resolve=>setTimeout(resolve,750));
    samples.push({view,advance:api.duel.elapsed-clock,seconds:(performance.now()-first)/1000});
   }
   return {rate:Number(document.querySelector('#rate').value),samples};
  });
  fs.writeFileSync(out+'playback-'+tag+'.json',JSON.stringify(playback,null,2));
 }
 if(results.some(r=>r.warnings.length)||errors.length)process.exitCode=1;
}finally{await browser.close()}
async function overview(page,tag){
 const data=[];
 for(const weapon of weapons)for(const winner of ['rabbit','otter']){
  const id=winner+'-'+weapon+'-'+tag;
  data.push({winner,weapon,src:'data:image/jpeg;base64,'+fs.readFileSync(out+id+'.jpg','base64')});
 }
 const image=await page.evaluate(async data=>{
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  c.width=1408;c.height=4*228+60;
  ctx.fillStyle='#10202d';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='#edc384';ctx.font='bold 21px system-ui';
  ctx.fillText('IRONWILD     /     LIVE FINISHES      •      CONTACT FRAME',18,38);
  for(const [i,{src,winner,weapon}] of data.entries()){
   const img=new Image();img.src=src;await img.decode();
   const x=(i%4)*352,y=Math.floor(i/4)*228+60;
   ctx.drawImage(img,512,318,512,288,x,y,350,197);
   ctx.fillStyle=winner==='rabbit'?'#a4dce3':'#ffd394';
   ctx.font='600 14px system-ui';
   ctx.fillText(winner.toUpperCase()+'     /     '+weapon,x+12,y+217);
  }
  return c.toDataURL('image/jpeg',.96).split(',')[1];
 },data);
 fs.writeFileSync(out+'impact-'+tag+'.jpg',Buffer.from(image,'base64'));
}
