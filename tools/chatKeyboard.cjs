const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
// Two isolated Chrome contexts with only public UI interactions. Normal accounts
// use a two-entry JSON array on stdin. GUEST=1 creates two new test accounts.
const guest=process.env.GUEST==='1';
const creds=guest?[]:JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')),candidate=process.env.CANDIDATE==='1',url='https://frontlineascendant.com/play.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const out=guest?(candidate?'tmp/guest-preview':'tmp/guest-live'):candidate?'tmp/keyboard-preview':'tmp/keyboard-live';
fs.mkdirSync(out,{recursive:true});
const snap=(p,name)=>p.screenshot({path:out+'/'+name+'.png',timeout:55000});
const faults=[];
let loginDone=false;
async function enter(p,i,again=false){
 if(again){
  await p.reload();await p.getByRole('button',{name:/Play\s*→|Continue from cloud/}).first().click();
 }else{
  await p.goto(url);
  if(guest){
  await p.getByRole('button',{name:/New Captain/}).click();
  await p.getByRole('button',{name:/Skip intro/}).click();
  await p.getByRole('button',{name:/Play with a starter Captain/}).click();
  }else{
  await p.getByRole('button',{name:'Account',exact:true}).click();
  await p.getByRole('button',{name:'Use an existing password'}).click();
  await p.getByLabel('Email address',{exact:true}).fill(creds[i].email);
  await p.getByLabel('Password',{exact:true}).fill(creds[i].password);
  await p.getByRole('button',{name:'Sign in',exact:true}).click();
  }
 }
 await p.locator('#fa-chat > button').first().waitFor();
 await p.locator('#live-party[data-warcamp=public],#live-party[data-warcamp=party]').waitFor({state:'attached'});
 await p.locator('.lc-toggle').filter({hasText:/Online|Party/}).waitFor();
 await p.bringToFront();
 const explore=p.locator('[data-camp=explore]:visible,[data-camp=close][title*="Explore"]:visible,[data-camp=close][title*="Explore"]:visible');
 if(await explore.count())await explore.first().click();
 const skip=p.getByRole('button',{name:'Skip arrival'});
 if(await skip.isVisible())await skip.click();
 assert.equal(await p.locator('html').getAttribute('data-release'),'1.0.0-alpha.1.5');
 console.log('entered',i,again);
}
async function state(p){return p.evaluate(()=>({lock:!!document.pointerLockElement,focus:document.activeElement?.tagName,typing:document.activeElement?.hasAttribute('data-compose'),channel:document.querySelector('#fa-letters select')?.value,modal:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),hidden:document.querySelector('#fa-chat')?.hidden}))}
async function pLock(p){await p.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:5500})}
async function walk(p){
 await p.bringToFront();if(!(await state(p)).lock){
 const explore=p.locator('[data-camp=explore]:visible');
 if(await explore.count())await explore.first().click();
 if(await p.locator('.fp-enter').isVisible())await p.locator('.fp-enter').click();
 else await p.mouse.click(978,474);await sleep(850);
 if(!(await state(p)).lock)await p.keyboard.press('x');
 await p.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:5500});
 }
 await sleep(750);
 console.log('capture',await state(p));assert.ok((await state(p)).lock);
 await p.keyboard.down('w');await sleep(850);await p.keyboard.up('w');await sleep(450);
}
async function chat(a,b,ch,label){
 await walk(a);
 if(label==='first')await snap(a,'closed');
 await a.keyboard.press('Enter');
 const box=a.locator('#fa-letters [data-compose]');
 await box.waitFor({timeout:5500});const s=await state(a);console.log('open',s);assert.ok(s.typing);assert.equal(s.channel,ch);
 const msg=label==='refresh'?'Back at the range':ch==='all'?'Hold position at the gate':ch==='p'?'Party ready at the gate':'Meet me at the training range';
 await a.keyboard.type(msg,{delay:18});assert.equal(await box.inputValue(),msg);
 if(label==='first')await snap(a,'focused');
 await a.keyboard.press('Enter');
 await a.locator('#fa-letters').waitFor({state:'hidden',timeout:5000});
 await sleep(500);console.log('after send',await state(a));
 const incoming=b.locator('#fa-chat>div').getByText(msg,{exact:false}).last();
 await incoming.waitFor({timeout:6000});await b.bringToFront();await sleep(350);
 if(label==='first')await snap(b,'received');
 console.log('delivery',label,ch);
 await a.bringToFront();await sleep(300);await walk(a);
 await a.keyboard.press('/');await a.locator('#fa-letters [data-hint] button').first().waitFor({timeout:5000});
 await a.keyboard.press('Tab');assert.notEqual((await state(a)).channel,ch);
 await a.keyboard.press('Escape');await pLock(a);console.log('cancel',await state(a));assert.ok((await state(a)).lock);
}
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']});
const pages=[];
try{
 for(let i=0;i<2;i++){
 const p=await browser.newPage({viewport:{width:1280,height:720}});pages.push(p);p.setDefaultTimeout(35000);
 p.on('pageerror',e=>faults.push(e.name));p.on('request',r=>{if(r.url().startsWith(process.env.ALLOC_ORIGIN??'https://ifb2zvqjza.execute-api.us-east-1.amazonaws.com'))faults.push('Unexpected allocation')});
 if(candidate)await p.route('https://frontlineascendant.com/**',r=>{const path='tmp/continuous-client'+new URL(r.request().url()).pathname;return fs.existsSync(path)&&fs.statSync(path).isFile()?r.fulfill({path}):r.continue()});
 await enter(p,i);
 }
 loginDone=true;
 const [a,b]=pages;
 async function live(p){
   await p.bringToFront();
   if((await state(p)).lock)await p.keyboard.press('x');
   if(!await p.locator('#live-party').isVisible())await p.locator('.lc-toggle').click();
   await p.locator('#live-party').waitFor();
 }
 async function closeMenu(p){await p.bringToFront();await p.locator('.lc-joined [data-go=close]').click()}
 for(const p of pages)if(await p.locator('#live-party').getAttribute('data-warcamp')==='party'){
    await live(p);await p.locator('[data-go=hub]').click();await sleep(850);await closeMenu(p)
 }
 await chat(a,b,'camp','first');
 await enter(a,0,true);
 await chat(a,b,'camp','refresh');
 console.log('PASS refresh');
 await live(a);await a.locator('[data-go=create]').click();
 await a.locator('#live-party[data-warcamp=party]').waitFor();
 const code=(await a.locator('.lc-toggle').textContent()).match(/Party ([A-Z0-9]+)/)[1];
 await live(b);await b.getByLabel('Party code',{exact:true}).fill(code);await b.locator('[data-go=join]').click();
 await b.locator('#live-party[data-warcamp=party]').waitFor();
 for(const p of [b,a])await closeMenu(p);
 await chat(a,b,'p','party');
 for(const p of pages){await live(p);await p.locator('.lc-peer summary').click()}
 await a.bringToFront();await a.locator('[data-peer=host]').click();
 const invite=await a.locator('.lc-peer section:not([hidden]) strong').first().innerText();
 await b.bringToFront();await b.getByLabel('Practice code',{exact:true}).fill(invite);await b.locator('[data-peer=join]').click();
 await a.bringToFront();await a.locator('[data-peer=start]:enabled').click();
 for(const p of pages)await p.locator('.fp-enter').waitFor({state:'attached'});
 await chat(a,b,'all','browser');
 for(const p of pages){
   await p.bringToFront();await p.keyboard.press('Escape');
   if(!await p.locator('#live-party').isVisible())await p.locator('.lc-toggle').click();
   await p.locator('[data-go=leave]').click();await sleep(900);
   if(await p.locator('[data-go=hub]').isVisible())await p.locator('[data-go=hub]').click();
 }
 console.log('PASS full route');assert.deepEqual(faults,[]);
}catch(e){
 console.log(e.name,e.stack?.split('\n').find(l=>l.includes('chatKeyboard.cjs')),faults);
 for(const p of pages){console.log(await state(p));if(loginDone)await snap(p,'fail'+pages.indexOf(p)).catch(()=>{})}
 process.exitCode=1;
}finally{await browser.close()}
})();
