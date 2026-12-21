import {chromium} from 'playwright-core'
import http from 'node:http'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const remote=process.argv.includes('--published')
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost/')
 const name=url.pathname.replace(/^\/co-nho\//,'')||'index.html'
 if(!/^(licenses\/)?[a-z0-9_.-]+$/i.test(name)||!fs.existsSync('docs/'+name)){res.writeHead(404);res.end();return}
 const types={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',png:'image/png',svg:'image/svg+xml',wasm:'application/wasm',woff2:'font/woff2'}
 res.setHeader('Content-Type',types[name.split('.').at(-1)]||'text/plain')
 res.end(fs.readFileSync('docs/'+name))
})
if(!remote)await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const origin=remote?'https://hoangduong-dh.github.io/co-nho/':'http://127.0.0.1:'+server.address().port+'/co-nho/'
let browser,page
try{
 browser=await chromium.launch({channel:'msedge',headless:true})
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 const errors=[]
 ctx.on('page',p=>p.on('pageerror',e=>{errors.push(e);console.log(e)}))
 const open=async()=>{
  page=await ctx.newPage()
  page.setDefaultTimeout(9000)
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:45000})
  await page.waitForSelector('#offline[data-state=ready]',{timeout:35000})
  await page.evaluate(()=>document.fonts.ready)
 }
 const snap=async n=>page.screenshot({path:'tests/'+(remote?'published-':'web-')+n+'.png'})
 const hit=a=>page.locator('[data-a="'+a+'"]:visible').first().tap()
 const sq=s=>page.locator('[data-sq='+s+']')
 const desk=()=>page.evaluate(()=>JSON.parse(localStorage.desk3||'{}'))
 const fits=async()=>{
  const overflow=await page.evaluate(()=>[...document.querySelectorAll('body,main,#bar,#tools,#sections,aside,#content,#tabs,#foot,dialog[open]')]
   .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.nodeName))
  assert.deepEqual(overflow,[])
 }
 await open()
 const manifest=await page.evaluate(async()=>await (await fetch('manifest.webmanifest')).json())
 assert.equal(manifest.display,'standalone')
 await fits()
 await snap('home')
 await hit('installHelp');await snap('install');await hit('close')
 for(const [width,height] of [[320,568],[360,760],[430,932],[844,390],[820,1180],[1280,800],[390,844]]){
  await page.setViewportSize({width,height})
  await fits();await snap('size-'+width)
  const board=await page.locator('#board').boundingBox()
  assert.ok(board.y+board.height<=height,'board clipped at '+width)
 }
 await page.close()
 await ctx.setOffline(true)
 await open()
 const client=await ctx.newCDPSession(page)
 const drag=async(a,b)=>{
  const center=async sqName=>{const r=await sq(sqName).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}}
  const start=await center(a),end=await center(b)
  for(const [type,points] of [['touchStart',[start]],['touchMove',[end]],['touchEnd',[]]]){
   await client.send('Input.dispatchTouchEvent',{type,touchPoints:points})
   await page.waitForTimeout(100)
  }
 }
 assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller))
 await hit('foldpanel');await hit('foldpanel')
 await hit('analysis');await snap('analysis');await hit('pen')
 await drag('g1','f3')
 await page.waitForSelector('.sketch path')
 await hit('pen')
 await hit('analysis');await hit('inspect');await sq('e4').tap()
 await snap('map');await fits();await hit('inspect')
 await hit('analysis');await hit('plan')
 await hit('planauto')
 await drag('e2','e4')
 await page.waitForSelector('.replyMark',{timeout:18000})
 assert.equal(await page.locator('.planRow:not(.startRow)').count(),2)
 assert.ok((await page.locator('[data-a=plancheck]:visible').boundingBox()).y<800)
 await snap('plan');await fits()
 await hit('planprev')
 assert.equal(await page.locator('.sequence [data-ply]').count(),0)
 await sq('e2').tap();await sq('e4').tap()
 await page.waitForFunction(()=>document.querySelector('.planRow.picked .replyMark')!==null,null,{timeout:16000})
 await hit('plancheck')
 await page.waitForSelector('.reviewSummary',{timeout:30000})
 await fits();await snap('coach')
 await hit('planback');await hit('planexit')
 assert.equal((await desk()).moves?.length||0,0)
 await hit('tab-learn');await snap('learn');await fits()
 await hit('trainpicker');await page.waitForSelector('#bookFind')
 await snap('openings');await fits()
 await page.locator('#bookFind').fill('B90')
 await page.locator('dialog [data-a^=entry-]').first().tap()
 await hit('trainstart')
 await page.waitForSelector('.trainHead')
 await fits();await snap('practice')
 await hit('back')
 if(!await page.locator('[data-a=lesson-5]:visible').count())await hit('tab-learn')
 await hit('lesson-5');await sq('e5').tap();await sq('f7').tap()
 await page.getByText(/Chính xác/).first().waitFor()
 await hit('back')
 await hit('playtab')
 await hit('more');await snap('options');await hit('settings');await fits();await hit('close')
 await hit('new');await snap('new');await hit('start')
 await sq('e2').tap();await sq('e4').tap()
 await page.waitForFunction(()=>JSON.parse(localStorage.desk3).moves.length===2,null,{timeout:16000})
 await snap('game');await fits()
 const before=await desk()
 await page.reload()
 await page.waitForSelector('[data-sq=e4] piece')
 assert.deepEqual((await desk()).moves,before.moves)
 await hit('new');await hit('start')
 await hit('archive')
 await page.waitForSelector('.pastGame')
 await fits();await snap('archive');await hit('close')
 // Seed a checkmate in this isolated browser only, and carry the graded game to a second device.
 await page.evaluate(()=>localStorage.setItem('desk3',JSON.stringify({player:'w',moves:['f2f3','e7e5','g2g4','d8h4']})))
 await page.reload()
 await page.waitForSelector('[data-a=fix-2]',{timeout:30000})
 await hit('new');await hit('start')
 await hit('more');await hit('settings');await hit('transfer')
 const download=page.waitForEvent('download')
 await hit('export')
 const file=await (await download).path()
 const bytes=fs.readFileSync(file)
 const saved=JSON.parse(bytes)
 assert.equal(saved.games.length,2)
 assert.ok(saved.games.some(g=>g.report?.values.length===5))
 const restore=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const other=await restore.newPage()
 await other.goto(origin,{waitUntil:'domcontentloaded'})
 for(const act of ['more','settings','transfer'])await other.locator('[data-a='+act+']:visible').tap()
 await other.locator('#backup').setInputFiles({name:'co-nho.json',mimeType:'application/json',buffer:bytes})
 await other.getByText(/cập nhật 2 ván/).waitFor({timeout:9000})
 await other.locator('[data-a=close]:visible').tap()
 await other.locator('[data-a=archive]:visible').tap()
 await other.waitForSelector('.pastGame')
 assert.equal(await other.locator('.pastGame').count(),2)
 await other.locator('[data-a=replay-'+saved.games.find(g=>g.report).record.id+']').tap()
 await other.waitForSelector('[data-a=fix-2]')
 await restore.close()
 await hit('close')
 await drag('d2','d4')
 await page.waitForFunction(()=>JSON.parse(localStorage.desk3).moves.length===2,null,{timeout:16000})
 assert.equal((await desk()).moves[0],'d2d4')
 assert.deepEqual(errors,[])
 console.log('Offline launch, touch, engine, coach, openings, practice and saved history OK',origin)
} catch(e){
 console.error(e)
 if(page&&!page.isClosed()){
  await page.screenshot({path:'tests/web-error.png'})
  console.log((await page.locator('body').innerText()).slice(-700))
 }
 process.exitCode=1
}finally{await browser?.close();if(server.listening)server.close()}
