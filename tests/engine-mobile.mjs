// Local assets only. No HTTP server or user profile is needed.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const origin='https://chess.test/'
 await context.route('**/*',route=>{
  const url=route.request().url()
  if(!url.startsWith(origin))return route.abort()
  const file=new URL(url).pathname.slice(1)||'index.html'
  if(!/^[\w.-]+$/.test(file)||!fs.existsSync('docs/'+file))return route.abort()
  const types={js:'text/javascript',html:'text/html; charset=utf-8',css:'text/css',wasm:'application/wasm',woff2:'font/woff2',svg:'image/svg+xml',webmanifest:'application/manifest+json'}
  return route.fulfill({path:path.resolve('docs',file),contentType:types[file.split('.').pop()]})
 })
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(15000)
 await page.addInitScript(()=>{
  window.sf={workers:0,stops:0,go:[]}
  window.Worker=class extends Worker{
   constructor(...args){super(...args);sf.workers++}
   postMessage(cmd,...rest){
    if(typeof cmd==='string'&&cmd.startsWith('go '))sf.go.push(cmd)
    super.postMessage(cmd,...rest)
   }
   terminate(){sf.stops++;super.terminate()}
  }
  // In level 1 select a specific legal random response, ...c6.
  Math.random=()=>0.41
  if(!localStorage.desk3)localStorage.desk3=JSON.stringify({level:1,player:'w',coachMode:'solo',moves:[]})
 })
 const tap=a=>page.locator('[data-a="'+a+'"]:visible').first().tap()
 const power=page.locator('[data-a=power] b')
 const complete=()=>page.waitForFunction(()=>document.querySelectorAll('.gradeResult .moveMark').length===2)
 await page.goto(origin)
 await tap('more');await tap('settings')
 assert.equal(await power.textContent(),'Bật')
 await tap('power')
 assert.equal(await power.textContent(),'Tắt')
 await page.reload()
 await tap('more');await tap('settings')
 assert.equal(await power.textContent(),'Tắt')
 await tap('power')
 await page.screenshot({path:'tests/mobile-power.png'})
 await tap('close')
 for(const sq of ['e2','e4'])await page.locator('[data-sq='+sq+']').tap()
 await complete()
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.desk3).moves),['e2e4','c7c6'])
 assert.deepEqual(await page.evaluate(()=>sf),{workers:0,stops:0,go:[]})
 console.log('Touch default, setting persistence and 1.e4 c6 graded without engine startup')
 await page.evaluate(()=>{
  localStorage.desk3=JSON.stringify({level:6,player:'w',coachMode:'solo',moves:[
   'e2e4','c7c6','d2d4','d7d5','e4e5','c8f5','g1f3','e7e6','f1e2','c6c5','e1g1','b8c6']})
 })
 await page.reload()
 await page.waitForFunction(()=>sf.go.length===1)
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')))
 assert.equal(await page.evaluate(()=>sf.stops),1)
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow')))
 await complete()
 const data=await page.evaluate(()=>sf)
 assert.equal(data.workers,2)
 assert.ok(data.go.length>=3&&data.go.length<=4)
 assert.ok(data.go.every(cmd=>cmd==='go nodes 40000'))
 console.log('Background cancellation and resume passed',data)
 await tap('hint');await tap('hint')
 await page.waitForFunction(()=>sf.go.includes('go movetime 510'))
 await page.waitForSelector('.moveCard.advice')
 assert.equal(await page.evaluate(()=>sf.workers),2)
 assert.deepEqual(errors,[])
 console.log('Full hint reused the active worker')
}finally{await browser.close()}
