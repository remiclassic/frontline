import {launch,root} from './browser.mjs'
const b=await launch()
try{
 const page=await b.newPage({viewport:{width:1224,height:840}})
 page.on('pageerror',e=>console.error(e.message.slice(0,240)))
 await page.goto(root+'tools/forest-v2/')
 await page.waitForSelector('#assets button')
 const keys=['tor','ledge','scree','windfall','heartwood','bracken','honey','drift']
 await page.evaluate(keys=>{
  const pane=document.createElement('div')
  pane.style='position:fixed;inset:0;display:grid;grid-template-columns:repeat(3,1fr);z-index:10;background:black'
  document.body.append(pane)
  for(const k of keys){
   const img=new Image();img.src='/output/forest-v2/'+k+'.jpg';img.style.width='100%';pane.append(img)
  }
  window.pane=pane
 },keys)
 await page.waitForFunction(()=>Array.from(pane.children).every(img=>img.complete))
 await page.screenshot({path:'tmp/hero-check.jpg',quality:83})
 await page.evaluate(()=>pane.remove())
 for(let i=0;i<8;i++){
  await page.locator('#assets button').nth(i).click()
  for(let k=0;k<8;k++)await page.locator('#views button').nth(k).click()
  console.log(i,await page.locator('#facts').innerText())
 }
 await page.locator('#assets button').nth(3).click()
 await page.screenshot({path:'tmp/hero-gallery.jpg',quality:88})
}finally{await b.close()}
