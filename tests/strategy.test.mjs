import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Chess} from 'chess.js'
import {play,uci} from '../src/engine.mjs'
import {makeLesson} from '../src/openings.mjs'
import {createSystem,indexBook,readLine,position} from '../src/repertoire.mjs'
import {currentExample,positionGuide,guideHTML,legalExample} from '../src/strategy.mjs'

const book={},replies=JSON.parse(fs.readFileSync('vendor/replies.json','utf8'))
for(const f of 'abcde'){
 for(const row of fs.readFileSync('vendor/'+f+'.tsv','utf8').trim().split(/\r?\n/).slice(1)){
  const [code,name,pgn]=row.split('\t'),key=pgn.replace(/\d+\. */g,'').trim()
  book[key]=[code,name,...replies[key]]
 }
}
const systems=createSystem(book,indexBook(book))
function example(s,color){
 const {moves}=readLine(s),last=moves.at(-1),g=new Chess(last.after)
 const args=currentExample(g,systems)
 return positionGuide(g,color,moves.length,{last,...args})
}
test('every named position has an actionable guide for both colors, with an unmodified, playable example',()=>{
 const families=new Set(),samples=new Set(),plans=new Set()
 let sides=0
 for(const [key,entry] of Object.entries(book)){
  const {plan,reply,base,line,name}=makeLesson(key,entry)
  families.add(name.split(':')[0])
  assert.ok(plan.white&&plan.black&&plan.white!==plan.black,name)
  const g=new Chess(reply[0].before),fen=g.fen()
  for(const c of ['w','b']){
   const guide=positionGuide(g,c,base,{line:reply,last:line[base-1],systems})
   assert.equal(guide.color,c)
   assert.notEqual(guide.opp,c)
   assert.ok(guide.plan.length>20&&guide.counter.length>20,key)
   assert.notEqual(guide.plan,guide.counter,key)
   assert.equal(guide.example.length,4,key)
   const check=new Chess(fen)
   for(const {move,reason} of guide.example){
    assert.ok(reason.length>4,key)
    assert.equal(move.color,check.turn(),key)
    assert.equal(play(check,uci(move)).san,move.san,key)
   }
   assert.equal(fen,g.fen(),key)
   if(guide.alternative){
    const {main,move,answer}=guide.alternative
    const branch=new Chess(fen)
    if(branch.turn()===c)play(branch,uci(guide.example[0].move))
    assert.equal(position(branch.fen()),position(main.before),key)
    assert.notEqual(move.san,main.san,key)
    assert.notEqual(move.color,c,key)
    assert.equal(play(branch,uci(move)).san,move.san,key)
    assert.equal(answer.color,c,key)
    assert.equal(play(branch,uci(answer)).san,answer.san,key)
   }
   const html=guideHTML(guide,t=>t)
   assert.doesNotMatch(html,/undefined|null|NaN|\[object Object\]/,key)
   samples.add(html)
   plans.add(guide.plan)
   sides++
  }
 }
 console.log({families:families.size,sides,differentGuides:samples.size,differentPlans:plans.size})
 assert.equal(families.size,149)
 assert.equal(sides,7730)
})
test('similar names, different pawn structures and strategies',()=>{
 const naj='e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'
 const dragon='e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6'
 const black=example(naj,'b'),white=example(naj,'w')
 assert.match(black.plan,/e6.*e5/)
 assert.equal(black.plan,white.counter)
 assert.notEqual(black.plan,white.plan)
 assert.match(example(dragon,'b').plan,/g7/)
 assert.notEqual(black.plan,example(dragon,'b').plan)
 assert.match(example('e4 e6 d4 d5 Nc3 Bb4','w').plan,/c3/)
 assert.match(example('e4 e6 d4 d5 Nd2','w').plan,/d2/)
 assert.match(example('d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6','b').plan,/c6/)
 assert.match(example('e4 e5 Nf3 Nc6 Bc4 Bc5','b').plan,/f7/)
 assert.match(example('e4 e5 Nf3 Nc6 Bb5','w').plan,/e5/)
 assert.match(example('d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5','b').plan,/f6/)
 assert.match(example('d4 d5 Bf4 Nf6 e3 c5','w').plan,/b2/)
})
test('compare a different opponent reply from the correct side and position',()=>{
 const g=new Chess()
 g.move('e4')
 const other=positionGuide(g,'b',1,{line:['c7c6','d2d4','d7d5'],systems}).alternative
 assert.equal(other.setup,'c6')
 assert.notEqual(other.move.san,'d4')
 assert.equal(other.answer.color,'b')
 const white=positionGuide(g,'w',1,{line:['c7c6','d2d4'],systems}).alternative
 assert.equal(white.setup,'')
 assert.notEqual(white.move.san,'c6')
 assert.equal(white.answer.color,'w')
})
test('same position by transposition, then different after a piece is removed',()=>{
 const a=example('e4 e6 d4 d5 Nc3 Bb4','w'),b=example('d4 d5 e4 e6 Nc3 Bb4','w')
 assert.equal(a.plan,b.plan)
 assert.deepEqual(a.example.map(e=>e.move.san),b.example.map(e=>e.move.san))
 const changed=example('e4 e6 d4 d5 Nc3 Bb4 e5 Bxc3+ bxc3','w')
 assert.doesNotMatch(changed.title+' '+changed.plan+' '+changed.counter,/mã c3|tượng b4/i)
})
test('check, imminent mate and ended games supersede strategic themes',()=>{
 const guard=example('e4 e5 Bc4 Nc6 Qh5','b')
 assert.match(guard.title,/chiếu hết/)
 assert.match(guard.warning,/Qxf7#/)
 assert.match(example('e4 d5 Bb5+','b').plan,/giải chiếu/)
 assert.equal(example('f3 e5 g4 Qh4#','w'),null)
})
test('discard stale, illegal or terminal steps and retain the learner’s chosen move',()=>{
 const g=new Chess(),other=readLine('Nf3 d5 d4').moves
 const wrong=readLine('e4 d5').moves
 g.move('Nf3')
 assert.deepEqual(legalExample(g,[wrong[1]]),[])
 const proposed=currentExample(g,systems,{expected:other[1],analysis:{line:['c7c5']}})
 assert.equal(legalExample(g,proposed.line)[0].move.san,'d5')
 assert.equal(legalExample(g,['d7d5','d7d5']).length,1)
 assert.equal(legalExample(new Chess(),['f2f3','e7e5','g2g4','d8h4']).at(-1).move.san,'Qh4#')
 assert.equal(position(g.fen()),position(other[0].after))
})
