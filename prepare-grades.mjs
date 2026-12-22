// Generate offline grades using the live judge's exact UCI settings and history.
// Run only at build time, with the same single-threaded engine distributed to phones.
import {Chess} from 'chess.js'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {createInterface} from 'node:readline'
import {parse,uci,play,gradeNodes} from './src/engine.mjs'

const base='node_modules/stockfish/bin/stockfish-19-lite-single'
const hash=createHash('sha256').update(fs.readFileSync(base+'.js')).update(fs.readFileSync(base+'.wasm')).digest('hex')
const lines=Object.keys(JSON.parse(fs.readFileSync('vendor/replies.json','utf8')))
const counts=new Map()
for(const line of lines){
 const moves=line.split(' ')
 for(let n=0;n<=Math.min(14,moves.length);n++){
  const path=moves.slice(0,n).join(' ')
  counts.set(path,(counts.get(path)||0)+1)
 }
}
const paths=[...counts].filter(([path,count])=>count>=5||path.split(' ').length<=2).map(([path])=>path)
const fen=new Chess().fen(),table={}
const proc=spawn(process.execPath,[base+'.js'],{stdio:['pipe','pipe','inherit']})
const output=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
const send=cmd=>proc.stdin.write(cmd+'\n')
async function until(marker){
 let top
 for(;;){
  const {value,done}=await output.next()
  if(done)throw Error('Stockfish exited')
  if(value.startsWith(marker))return [top,value]
  const row=parse(value)
  if(row?.index===1)top=row
 }
}
try{
 send('uci')
 await until('uciok')
 send('setoption name Hash value 16')
 send('setoption name Skill Level value 20')
 send('setoption name MultiPV value 1')
 for(const [index,path] of paths.entries()){
  if(index%200===0)console.log(index,'/',paths.length)
  const g=new Chess()
  const moves=path?path.split(' ').map(san=>uci(g.move(san,{strict:true}))).join(' '):''
  if(g.isGameOver())continue
  send('ucinewgame')
  send('isready')
  await until('readyok')
  send('position fen '+fen+(moves?' moves '+moves:''))
  send('go nodes '+gradeNodes)
  const [row,best]=await until('bestmove ')
  const move=best.split(' ')[1]
  if(!row||!play(new Chess(g.fen()),move))throw Error('Missing evaluation for '+path)
  for(const code of row.line)if(!play(g,code))throw Error('Invalid variation for '+path)
  table[moves]=[move,row.value,row.mate,row.depth,row.line.join(' ')]
 }
 fs.writeFileSync('vendor/grades.json',JSON.stringify({hash,nodes:gradeNodes,table})+'\n')
 console.log(Object.keys(table).length,'verified positions')
}finally{proc.kill()}
