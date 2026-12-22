import test from 'node:test'
import assert from 'node:assert/strict'
import {Chess} from 'chess.js'
import fs from 'node:fs'
import {Engine,Stockfish,play,gradeNodes} from '../src/engine.mjs'
const {table,nodes}=JSON.parse(fs.readFileSync('vendor/grades.json','utf8'))
const start=new Chess()
function after(...moves){
 const g=new Chess()
 for(const move of moves)g.move(move)
 return g
}
function fixture(t,options={}){
 const workers=[],sent=[]
 const pool=new Stockfish({...options,worker(){
  const w={
   postMessage(s){
    sent.push(s)
    if(s==='uci')w.onmessage({data:'uciok'})
    if(s==='isready')w.onmessage({data:'readyok'})
   },
   finish(move,value=30){
    w.onmessage({data:'info depth 13 multipv 1 score cp '+value+' nodes 40000 pv '+move})
    w.onmessage({data:'bestmove '+move})
   },
   terminate(){w.killed=true}
  }
  workers.push(w)
  return w
 }})
 t.after(()=>pool.suspend())
 return {pool,workers,sent,go:()=>sent.filter(s=>s.startsWith('go '))}
}
const abort=p=>assert.rejects(p,{name:'AbortError'})

test('offline results use the exact opening history only, never for hints, games or a bare FEN',async t=>{
 const {pool,workers,go}=fixture(t,{grades:table})
 const engine=new Engine(pool),g=after('e4','c6','d4','d5')
 const v=await engine.search(g,0,true)
 assert.equal(v.top.line[0],table['e2e4 c7c6 d2d4 d7d5'][4].split(' ')[0])
 assert.equal(workers.length,0)
 for(const [position,level,quick] of [[new Chess(g.fen()),0,true],[g,0,false],[g,8,false]]){
  const p=engine.search(position,level,quick)
  workers[0].finish('e4e5')
  await p
 }
 assert.deepEqual(go(),['go nodes 40000','go movetime 510','go movetime 1450'])
})
test('all offline grades and continuations are legal, including side and castling rights',()=>{
 assert.equal(nodes,gradeNodes)
 assert.ok(Object.keys(table).length>=1000)
 for(const [key,[best,value,mate,depth,pv]] of Object.entries(table)){
  const g=new Chess()
  if(key)for(const code of key.split(' '))assert.ok(play(g,code),key)
  assert.ok(play(new Chess(g.fen()),best),key)
  assert.ok(Number.isFinite(value)&&depth>0&&(mate===null||Number.isInteger(mate)))
  for(const code of pv.split(' '))assert.ok(play(g,code),key+' '+code)
 }
})
test('share simultaneous grades and isolate diagrams when one client cancels',async t=>{
 const {pool,workers,go}=fixture(t)
 const a=new Engine(pool,true),b=new Engine(pool)
 const first=a.search(start,0,true)
 const second=abort(b.search(start,0,true))
 b.cancel()
 await second
 assert.equal(workers[0].killed,undefined)
 workers[0].finish('e2e4')
 const result=await first
 assert.deepEqual(await b.search(start,0,true),result)
 assert.deepEqual(go(),['go nodes 40000'])
})
test('reuse one worker, reset strength and never trade a full analysis for a quick or low skill result',async t=>{
 const {pool,workers,sent,go}=fixture(t)
 const a=new Engine(pool),b=new Engine(pool),c=new Engine(pool)
 const ai=a.search(start,2),full=b.search(start),judge=c.search(start,0,true)
 assert.deepEqual(go(),['go movetime 135'])
 workers[0].finish('g1f3',8)
 workers[0].finish('d2d4',27)
 workers[0].finish('e2e4',42)
 assert.equal((await ai).move,'g1f3')
 assert.equal((await full).top.value,27)
 assert.equal((await judge).top.value,42)
 assert.equal((await a.search(start)).move,'d2d4')
 assert.equal((await a.search(start,0,true)).move,'e2e4')
 assert.equal(workers.length,1)
 assert.deepEqual(go(),['go movetime 135','go movetime 510','go nodes 40000'])
 assert.deepEqual(sent.filter(x=>x.includes('MultiPV')).map(x=>x.at(-1)),['1','2','1'])
 assert.deepEqual(sent.filter(x=>x.includes('Skill')).map(x=>x.split(' ').at(-1)),['0','20','20'])
 assert.equal(sent.filter(x=>x==='ucinewgame').length,3)
})
test('power saving spaces batch jobs, interactive work has priority, sleep cancels queued work',async t=>{
 t.mock.timers.enable({apis:['Date','setTimeout']})
 const {pool,workers,go}=fixture(t,{saving:true})
 const batch=new Engine(pool,true),urgent=new Engine(pool)
 const p=batch.search(start,0,true)
 t.mock.timers.tick(400)
 workers[0].finish('e2e4')
 await p
 const queued=abort(batch.search(after('e4'),0,true))
 t.mock.timers.tick(499)
 assert.equal(go().length,1)
 const hint=urgent.search(start)
 assert.equal(go()[1],'go movetime 510')
 workers[0].finish('e2e4')
 await hint
 pool.suspend()
 await queued
 assert.ok(workers[0].killed)
 t.mock.timers.tick(60000)
 await abort(urgent.search(start))
 assert.equal(go().length,2)
 pool.resume()
 const next=batch.search(after('e4'),0,true)
 workers[1].finish('e7e5')
 await next
 t.mock.timers.tick(30001)
 assert.ok(workers[1].killed)
})
test('rest happens between searches and disabling saver releases a waiting scan',async t=>{
 t.mock.timers.enable({apis:['Date','setTimeout']})
 const {pool,workers,go}=fixture(t,{saving:true})
 const grade=new Engine(pool,true)
 const first=grade.search(start,0,true)
 t.mock.timers.tick(200)
 workers[0].finish('e2e4')
 await first
 const second=grade.search(after('e4'),0,true)
 t.mock.timers.tick(249)
 assert.equal(go().length,1)
 t.mock.timers.tick(1)
 assert.equal(go().length,2)
 workers[0].finish('e7e5')
 await second
 const third=grade.search(after('d4'),0,true)
 assert.equal(go().length,2)
 pool.setSaving(false)
 assert.deepEqual(go(),Array(3).fill('go nodes 40000'))
 workers[0].finish('d7d5')
 await third
})
test('discard abandoned, invalid or timed out results and recover on next request',async t=>{
 t.mock.timers.enable({apis:['Date','setTimeout']})
 const {pool,workers}=fixture(t)
 const engine=new Engine(pool)
 const old=abort(engine.search(start))
 engine.cancel()
 await old
 assert.ok(workers[0].killed)
 const next=engine.search(start)
 workers[0].finish('g1f3')
 workers[1].finish('d2d4')
 assert.equal((await next).move,'d2d4')
 const invalid=assert.rejects(engine.search(start,0,true),/hợp lệ/)
 workers[1].finish('a1a8')
 await invalid
 const late=assert.rejects(engine.search(start,0,true),/thời gian/)
 t.mock.timers.tick(12001)
 await late
 assert.ok(workers[2].killed)
 const retry=engine.search(start,0,true)
 workers[3].finish('e2e4')
 assert.equal((await retry).top.value,30)
})
