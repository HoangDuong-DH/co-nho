// Measure synchronous board input + layout in a disposable browser profile.
// This excludes rendering on the GPU, network and the worker's thinking time.
import {chromium} from 'playwright-core'
import http from 'node:http'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const server=http.createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^[\w.-]+$/.test(file)||!fs.existsSync('docs/'+file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({js:'text/javascript',wasm:'application/wasm',html:'text/html; charset=utf-8',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2',webmanifest:'application/manifest+json'})[file.split('.').at(-1)])
 res.end(fs.readFileSync('docs/'+file))
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
let browser
try{
 browser=await chromium.launch({channel:'msedge',headless:true})
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const page=await ctx.newPage()
 const errors=[],workers=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('worker',w=>workers.push(w.url()))
 const cdp=await ctx.newCDPSession(page)
 await page.addInitScript(()=>{
  localStorage.setItem('desk3',JSON.stringify({player:'w',level:2,grading:false,coachMode:'solo',
   moves:['e2e4','c7c5','g1f3','d7d6','d2d4','c5d4','f3d4','g8f6','b1c3','a7a6'],system:{root:'e4 c5',focus:''}}))
  localStorage.setItem('hoverControl','1')
 })
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.waitForSelector('.pathIdea')
 await page.evaluate(()=>document.fonts.ready)
 for(const rate of [1,4]){
  await cdp.send('Emulation.setCPUThrottlingRate',{rate})
  const data=await page.evaluate(()=>{
   const query=s=>document.querySelector(s)
   const times={}
   function measure(name,job,n=50){
    const list=[]
    for(let i=0;i<n+8;i++){
     const t=performance.now()
     job(i)
     void query('#board').offsetHeight
     if(i>=8)list.push(performance.now()-t)
    }
    list.sort((a,b)=>a-b)
    const round=n=>Math.round(n*100)/100
    times[name]={n,median:round(list[Math.floor(n/2)]),p95:round(list[Math.ceil(.95*n)-1])}
   }
   const hover=i=>query('[data-sq='+['d4','e4','f6','c3','d5','b7'][i%6]+']').dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse'}))
   measure('coach',()=>query('[data-a=tab-coach]').click(),24)
   measure('select',()=>query('[data-sq=d4]').click())
   measure('hover',hover,90)
   query('#board').dispatchEvent(new PointerEvent('pointerleave'))
   query('.pathIdea > summary').click()
   if(query('[data-a=showidea]')){
    measure('illustrate',()=>{query('[data-a=showidea]').click();void query('#board').offsetHeight;query('[data-a=hideidea]').click()},30)
    query('[data-a=showidea]').click()
    if(!query('#board .coachInk'))throw Error('Missing plan overlay')
    measure('hoverWithGuide',hover,90)
   }
   return times
  })
  console.log(JSON.stringify({cpuSlowdown:rate,ms:data}))
  await page.reload()
  await page.waitForSelector('.pathIdea')
  await page.evaluate(()=>document.fonts.ready)
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(workers,[])
}finally{
 await browser?.close()
 server.close()
}
