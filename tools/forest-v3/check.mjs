import {launch,root} from '../forest-v2/browser.mjs'
const b=await launch()
try{
 const page=await b.newPage({viewport:{width:1280,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(root+'tools/forest-v3/')
 await page.waitForSelector('#assets button')
 for(const btn of await page.locator('#prototypes button').all()){
  await btn.click()
  console.log(await page.locator('#title').innerText(),await page.locator('header a:last-child').getAttribute('href'))
  await page.locator('#views button').nth(7).click()
  await page.waitForFunction(()=>document.querySelector('#engine').naturalWidth>0)
  await page.locator('#views button').first().click()
 }
 for(const btn of await page.locator('#assets button').all()){
  await btn.click()
  console.log(await page.locator('#facts').innerText())
  for(const mode of await page.locator('#views button').all())await mode.click()
  await page.waitForFunction(()=>document.querySelector('#engine').naturalWidth>0)
 }
 for(const btn of await page.locator('#versions button').all()){
  await btn.click()
  await page.waitForFunction(()=>document.querySelector('#match').naturalWidth>0)
 }
 await page.locator('#assets button').first().click()
 await page.evaluate(()=>scrollTo(0,0))
 await page.screenshot({path:'tmp/v3-review.jpg',quality:90})
 await page.waitForFunction(()=>document.querySelector('video').duration>0)
 if(errors.length)throw Error(errors.join(' '))
}finally{await b.close()}
