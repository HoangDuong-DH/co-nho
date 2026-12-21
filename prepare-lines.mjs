// Generate short offline analysis examples from the exact Lichess SAN lines.
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {Chess} from 'chess.js'
import {parse,uci,play} from './src/engine.mjs'
const workerPath='node_modules/stockfish/bin/stockfish-19-lite-single.js'
function start(){
 const w=spawn(process.execPath,[workerPath],{stdio:['pipe','pipe','inherit']})
 let resolve,rows=[]
 const send=s=>w.stdin.write(s+'\n')
 const ready=new Promise(r=>resolve=r)
 createInterface({input:w.stdout}).on('line',s=>{
  if(s==='uciok')resolve()
  const row=parse(s)
  if(row)rows.push(row)
  if(s.startsWith('bestmove ')){
   const x=s.split(' ')[1]
   const row=rows.reverse().find(r=>r.line[0]===x)
   resolve(row?.line.slice(0,5)||[x])
  }
 })
 send('uci')
 return {ready,close:()=>w.kill(),pv:async g=>{
  rows=[]
  return new Promise(r=>{resolve=r;send('ucinewgame');send('position fen '+g.fen());send('go nodes 30000')})
 }}
}
const file='vendor/replies.json'
const data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{}
const pending=[]
for(const f of 'abcde'){
 for(const line of fs.readFileSync('vendor/'+f+'.tsv','utf8').trim().split(/\r?\n/).slice(1)){
  const key=line.split('\t')[2].replace(/\d+\. */g,'').trim()
  if(!data[key]||key.endsWith('#')||process.argv.includes('--all'))pending.push(key)
 }
}
let size=3865-pending.length
const save=()=>fs.writeFileSync(file,JSON.stringify(data))
function position(key){
 const g=new Chess()
 for(const s of key.split(' '))g.move(s,{strict:true})
 return g
}
async function run(){
 const engine=start()
 try{
  await engine.ready
  while(pending.length){
   const key=pending.shift(),g=position(key),n=key.split(' ').length
   let base=n,example=[]
   // On forced mates find an earlier decision where the losing side can deviate.
   while(base>=0){
    const b=new Chess(g.fen())
    example=[]
    while(example.length<4&&!b.isGameOver()){
     for(const u of await engine.pv(b)){
      if(!play(b,u))throw Error(key+' invalid '+u)
      example.push(u)
      if(b.isGameOver()||example.length===4)break
     }
    }
    const unchanged=base<n&&example.length&&uci(position(key).history({verbose:true})[base])===example[0]
    if(!b.isCheckmate()&&example.length>=4&&!unchanged)break
    const loser=unchanged?g.turn():b.turn()
    do{if(!g.undo())throw Error('No alternate '+key);base--}while(g.turn()!==loser)
   }
   data[key]=[base,example]
   if(++size%100===0){save();console.log(size,key)}
  }
 }finally{engine.close();save()}
}
await Promise.all([run(),run()])
console.log('Done',size)
