// Same Stockfish Lite JS/WASM as the PWA, with UCI over stdio instead of Web Worker.
// Compare cold searches with a warm worker + book. Not a battery or GPU measurement.
import assert from 'node:assert/strict'
import {Chess} from 'chess.js'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {readFileSync} from 'node:fs'
import {Engine,Stockfish,gradeNodes} from '../src/engine.mjs'
const {table}=JSON.parse(readFileSync('vendor/grades.json','utf8'))
const bin='node_modules/stockfish/bin/stockfish-19-lite-single.js'
function processWorker(stats,cold){
 stats.workers++
 const proc=spawn(process.execPath,[bin],{stdio:['pipe','pipe','inherit']})
 let closed=false
 const worker={
  postMessage(cmd){
   if(cmd.startsWith('go '))stats.searches++
   // Previous app started a new process for each grade.
   if(cold&&cmd==='ucinewgame')return
   proc.stdin.write(cmd+'\n')
  },
  terminate(){closed=true;proc.kill()}
 }
 proc.stdin.on('error',err=>{if(!closed)worker.onerror(err)})
 proc.on('error',err=>{if(!closed)worker.onerror(err)})
 createInterface({input:proc.stdout}).on('line',data=>{if(!closed)worker.onmessage({data})})
 return worker
}
const line='e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6'.split(' ')
const positions=[new Chess()]
for(const [i,san] of line.entries()){
 const g=new Chess()
 for(const step of line.slice(0,i+1))g.move(step)
 positions.push(g)
}
async function run(label,grades,cold=false){
 const stats={searches:0,workers:0}
 const pool=new Stockfish({grades,worker:()=>processWorker(stats,cold)})
 const engine=new Engine(pool,true)
 const t=performance.now(),results=[]
 try{
  for(const g of positions){
   const result=await engine.search(g,0,true)
   results.push([result.move,result.top])
   if(cold)pool.release()
  }
  console.log(label,{positions:positions.length,...stats,nodeBudget:gradeNodes*stats.searches,wall_ms:Math.round(performance.now()-t)})
  if(!cold)assert.equal(stats.workers,1)
  if(grades===table)assert.ok(stats.searches<positions.length&&stats.searches>0)
  return results
 }finally{pool.suspend()}
}
const baseline=await run('Cold, no book',{},true)
assert.deepEqual(await run('Warm, no book',{}),baseline)
assert.deepEqual(await run('Warm + precomputed',table),baseline)
console.log('Matching moves, scores, depth and principal variations for every position.')
// Switch stockfish strength, then request full MultiPV and another exact grade.
const stats={workers:0,searches:0}
const pool=new Stockfish({worker:()=>processWorker(stats,false)})
try{
 const engine=new Engine(pool)
 const ai=await engine.search(positions[1],2)
 assert.ok(new Chess(positions[1].fen()).move(ai.move))
 const coach=await engine.search(positions[0])
 assert.ok(coach.top.value!=null&&coach.second?.value!=null)
 const grade=await engine.search(positions[0],0,true)
 assert.deepEqual([grade.move,grade.top],baseline[0])
 assert.equal(stats.workers,1)
 console.log('Playing level, full coaching and grading passed on the same worker.')
}finally{pool.suspend()}
