import assert from 'node:assert/strict'
import {Practice,comparePractice} from '../src/practice.mjs'
import {makeLesson} from '../src/openings.mjs'
import fs from 'node:fs'
import {Chess} from 'chess.js'
const db=JSON.parse(fs.readFileSync('vendor/replies.json'))
let drills=0,positions=0
for(const f of 'abcde'){
 for(const row of fs.readFileSync('vendor/'+f+'.tsv','utf8').trim().split(/\r?\n/).slice(1)){
  const [eco,name,pgn]=row.split('\t'),key=pgn.replace(/\d+\. */g,'').trim()
  const lesson=makeLesson(key,[eco,name,...db[key]])
  for(const color of ['w','b'])for(const mode of ['full','reply']){
   const d=new Practice(lesson,color,mode)
   assert.ok(d.count>0)
   while(!d.done){
    const m=d.next
    if(d.mine)assert.ok(d.attempt(m))
    else d.advance()
    assert.equal(d.g.fen(),m.after)
    positions++
   }
   assert.equal(d.score,d.count)
   d.undo()
   assert.ok(d.mine)
   assert.equal(d.g.fen(),d.next.before)
   assert.ok(d.attempt(d.next))
   drills++
  }
 }
}
const key='f3 e5 g4 Qh4#',lesson=makeLesson(key,['A00','Mate',...db[key]])
const d=new Practice(lesson,'w','reply')
assert.ok(d.avoid&&d.mine)
assert.notEqual(d.next.san,'g4')
const wrong=new Chess(d.g.fen()).move('g4')
const fen=d.g.fen()
assert.equal(d.attempt(wrong),false)
assert.equal(d.g.fen(),fen)
const result=comparePractice(d.fault,{line:['d8h4'],mate:1,value:99999},{mate:null,value:10})
assert.equal(result.tone,'bad')
assert.match(result.response,/chiếu hết/)
d.reveal()
assert.ok(d.attempt(d.next))
assert.equal(d.score,0)
assert.equal(d.missed.size,1)
assert.equal(drills,3865*4)
console.log({drills,positions})
