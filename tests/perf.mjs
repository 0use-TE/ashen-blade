import {open} from './look.mjs'
const {browser,page}=await open(Number(process.argv[2]||1366),Number(process.argv[3]||768))
try {
 await page.waitForFunction(()=>window.ready)
 console.log(await page.evaluate(()=>{
   const r=testGame.view.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 }))
 await page.evaluate(()=>{
   const a=testGame.act;a('versus');a('start')
 })
 await page.waitForFunction(()=>testGame.game.phase==='play')
 const data=await page.evaluate(async()=>{
   const {view:v,game:g}=testGame
   let run=async(label,frames=115)=>{
     let prev=performance.now(),times=[]
     for(let j=0;j<frames;j++){
       await new Promise(res=>requestAnimationFrame(res))
       const now=performance.now()
       if(j>=6)times.push(now-prev)
       prev=now
       if(j%16===0)testGame.buttons[0].buttons.push(['skill','light','light','light','dash','heavy'][Math.floor(j/16)%6])
     }
     times.sort((a,b)=>a-b)
     return [label,v.scale, Math.round(1000*times.length/times.reduce((a,b)=>a+b)), ...[.5,.95,.99].map(q=>Math.round(times[Math.floor(times.length*q)]))]
   }
   let rows=[await run('auto',175)]
   v.qualityMode(2);rows.push(await run('full'))
   v.renderer.shadowMap.enabled=false;rows.push(await run('noShadows'))
   v.qualityMode(0);rows.push(await run('low'))
   return rows
 })
 console.log(data)
}finally{await browser.close()}
