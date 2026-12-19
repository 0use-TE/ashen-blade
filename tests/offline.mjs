import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 const page=await browser.newPage({viewport:{width:1536,height:864},offline:true})
 const issues=[]
 page.on('pageerror',e=>issues.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())})
 page.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
 await page.goto(pathToFileURL('烬刃.html').href)
 await page.waitForFunction(()=>window.ready)
 await page.waitForTimeout(800)
 await page.click('[data-do=solo]',{timeout:4500})
 await page.click('[data-do=level][data-i="0"]')
 await page.click('[data-do=start]')
 await page.waitForTimeout(2600)
 await page.keyboard.press('u')
 await page.waitForTimeout(151)
 assert.equal(await page.locator('body').getAttribute('data-state'),'battle')
 await page.waitForFunction(()=>document.querySelector('.skillrow').textContent.includes('s'),{},{timeout:5000})
 await page.waitForTimeout(234)
 await page.screenshot({path:'tests/offline.jpg',quality:94})
 assert.deepEqual(issues,[])
 console.log('MS Edge offline - OK',browser.version(),await page.locator('.skillrow').first().innerText())
}finally{await browser.close()}
