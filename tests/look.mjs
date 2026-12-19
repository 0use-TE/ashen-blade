import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
export async function open(width=1366,height=768){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling','--no-first-run']})
 const page=await browser.newPage({viewport:{width,height}})
 page.on('pageerror',e=>console.log('ERROR',e))
 page.on('console',msg=>console.log(msg.type(),msg.text().slice(0,2000)))
 await page.goto(pathToFileURL('烬刃.html').href+'#test')
 return {browser,page}
}
if(process.argv[1].endsWith('look.mjs')){
 const {browser,page}=await open(+(process.argv[2]||1366),+(process.argv[3]||768))
 try{
 await page.waitForTimeout(1600)
 console.log(await page.evaluate(()=>({ready:window.ready,gl:document.querySelector('canvas')?.getContext('webgl2')?.getParameter(7937)})))
 await page.screenshot({path:'tests/menu.jpg',quality:95})
 }finally{await browser.close()}
}
