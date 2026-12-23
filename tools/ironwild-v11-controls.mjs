import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./tmp/iwdeps','./node_modules/.phase8-tools',process.cwd()]}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const errors=[],dir='docs/ironwild/v11/';
fs.mkdirSync(dir,{recursive:true});
try{
const page=await browser.newPage();
page.on('pageerror',e=>{console.log(e.stack.slice(0,400));errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))});

await page.setViewportSize({width:1152,height:940});


await page.routeWebSocket('**/*',()=>{});


const lab='http://127.0.0.1:5298/ironwild.html?duel&'
const report={errors}
await page.goto(lab+'rabbit=shield&otter=axe&winner=otter&view=Contact&speed=0.25&at=contact');
await page.waitForFunction(()=>window.liveStudy?.duel.finish)
const inspect=()=>page.evaluate(()=>{
 const {duel:d,playing}=liveStudy,c=d.finish
 return {playing,frame:c.frame,hit:c.study.execution.impact,wins:d.wins,losses:d.losses}
})
report.hit=await inspect()
await page.click('#prev');report.before=await inspect()
await page.click('#next');report.again=await inspect()
await page.click('#land');report.landing=await inspect()
await page.click('#blend');report.entry=await inspect()
if(report.hit.playing||report.hit.frame!==report.hit.hit||report.before.frame!==report.hit.hit-1||report.before.losses||report.again.losses!==1||report.entry.frame||report.landing.frame<=report.hit.hit)throw Error(JSON.stringify(report))
await page.goto(lab+'rabbit=spear&otter=daggers&view=Side&inspect')
await page.waitForFunction(()=>window.liveStudy)
await page.click('#pause')
await page.keyboard.down('w')
await page.keyboard.down('j')
await page.waitForFunction(()=>liveStudy.duel.finish,null,{timeout:35000})
await page.keyboard.up('w')
await page.keyboard.up('j')
await page.selectOption('#rate','.25')
await page.waitForFunction(()=>liveStudy.duel.finish.frame>=liveStudy.duel.finish.study.execution.impact)
await page.keyboard.press('p')
report.fight=await inspect()
await page.locator('#arena').screenshot({path:dir+'interactive.jpg'})
console.log(report)
fs.writeFileSync(dir+'controls.json',JSON.stringify(report,null,2))
if(errors.length||report.fight.wins+report.fight.losses!==1)process.exitCode=1
}finally{await browser.close()}
