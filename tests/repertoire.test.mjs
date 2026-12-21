import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Chess} from 'chess.js'
import {uci,play} from '../src/engine.mjs'
import {indexBook,createSystem,branches,BASE,readLine,validSystem,savedSystems,position,phase,planFor,studyMetrics} from '../src/repertoire.mjs'
import {gameRecord} from '../src/archive.mjs'
import {parseBackup} from '../src/transfer.mjs'
import {summarize} from '../src/recap.mjs'

const book={}
for(const f of 'abcde'){
 for(const row of fs.readFileSync('vendor/'+f+'.tsv','utf8').trim().split(/\r?\n/).slice(1)){
  const [eco,name,pgn]=row.split('\t')
  book[pgn.replace(/\d+\. */g,'').trim()]=[eco,name]
 }
}
const index=indexBook(book),systems=createSystem(book,index)
const auto={root:BASE,focus:''},advance={root:BASE,focus:'e4 c6 d4 d5 e5'}
const moves=s=>readLine(s).moves
const reply=(spec,line,records=[],rand=0)=>systems.reply(spec,line?moves(line):[],records,()=>rand)
const game=line=>new Chess(moves(line).at(-1).after)

test('all catalogue paths and positions are legal with correct turn, castling and en passant',()=>{
 assert.equal(Object.keys(book).length,3865)
 for(const key of Object.keys(book)){
  assert.equal(readLine(key).key,key)
 }
 for(const [fen,node] of Object.entries(index)){
  for(const [san,[code,n]] of Object.entries(node.next)){
   const move=play(new Chess(fen+' 0 1'),code)
   assert.equal(move.san,san)
   assert.ok(index[position(move.after)])
   assert.ok(n>0)
  }
 }
 assert.equal(position('board w - - 10 3'),position('board w - - 0 1'))
 assert.notEqual(position('board b - e3 1 2'),position('board b - - 0 3'))
 assert.notEqual(position('board w KQ - 1 2'),position('board w Q - 0 3'))
 assert.ok(branches(BASE,book).length>80)
})
test('Caro–Kann as either side, other families and detours never prescribe an illegal response',()=>{
 assert.equal(reply(advance,''),'e2e4')
 assert.equal(reply(advance,'e4'),'c7c6')
 assert.equal(reply(advance,'e4 c6'),'d2d4')
 assert.equal(reply(advance,'e4 c6 d4'),'d7d5')
 assert.equal(reply(advance,'e4 c6 d4 d5'),'e4e5')
 assert.equal(reply(advance,'e4 c6 d4 d5 e5 h6'),null)
 assert.equal(reply(auto,'d4'),null)
 assert.equal(reply({root:'e4 c5',focus:''},'e4'),'c7c5')
 assert.equal(reply({root:'d4 d5 c4',focus:''},'d4 d5'),'c2c4')
 const wrong=systems.inspect(advance,moves('e4 c6 d4 d5 exd5 cxd5 c4'))
 assert.equal(wrong.reached,true)
 assert.equal(wrong.met,false)
 assert.equal(wrong.branch,'e4 c6 d4 d5 exd5 cxd5 c4')
 assert.equal(wrong.expected,undefined)
})
test('recognition resumes from a transposed position and keeps the actual branch',()=>{
 const spec={root:BASE,focus:'e4 c6 d4 d5 Nd2 dxe4 Nxe4 Bf5'}
 const alt='e4 c6 d4 d5 Nc3 dxe4 Nxe4'
 assert.equal(reply(spec,alt),'c8f5')
 assert.equal(systems.inspect(spec,moves(alt+' Bf5')).met,true)
 assert.equal(systems.inspect(advance,moves('d4 d5 e4 c6 e5')).met,true)
 assert.equal(systems.inspect(advance,moves('d4 d5 e4 c6 e5')).transposed,true)
})
test('user lines validate notation and may lead through to a real checkmate',()=>{
 const text='1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nd7 5.Qe2 Ngf6 6.Nd6#'
 assert.ok(game(text).isCheckmate())
 assert.throws(()=>readLine(text+' a6'))
 assert.throws(()=>readLine('1.e4 <img>'))
 assert.throws(()=>readLine('e4 e3'),/Lượt 2/)
 assert.equal(validSystem({root:BASE,focus:'e4 e5'}),null)
 assert.equal(readLine('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. 0-0').key,'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O')
 assert.deepEqual(savedSystems([{...auto,color:'b'},{...auto,color:'b'},{root:'bad'}]),[{...auto,color:'b'}])
})
test('a prior game changes the opponent reply and weak branches return with higher weight',()=>{
 const example=(san,errors)=>({moves:moves(san).map(uci),own:[false,true,false,true],system:systems.record(auto,moves(san)),progress:{study:{errors}}})
 const last=example('e4 c6 d4 d5',[])
 const counter=example('e4 c6 Nc3 d5',[])
 const bad=example('e4 c6 Nc3 d5',[3])
 const sample=record=>Array.from({length:120},(_,i)=>reply(auto,'e4 c6',[last,record],i/120))
 const fair=sample(counter),weighted=sample(bad)
 assert.ok(!fair.includes('d2d4'))
 assert.ok(new Set(fair).size>2)
 assert.ok(weighted.filter(c=>c==='b1c3').length>fair.filter(c=>c==='b1c3').length)
 assert.equal(reply(advance,'e4 c6',[last,counter]),'d2d4')
})
test('plans depend on the live position, side and phase',()=>{
 const chain=game(advance.focus)
 assert.match(planFor(chain,'w',5),/không gian/)
 assert.match(planFor(chain,'b',5),/tượng c8/)
 assert.match(planFor(game('e4 c6 d4 d5 f3'),'b',5),/f3/)
 assert.match(planFor(game('e4 c6 d4 d5 exd5 cxd5 c4'),'b',7),/cô lập/)
 assert.match(planFor(game('e4 c6 d4 d5 exd5 cxd5'),'w',6),/Cột e/)
 assert.match(planFor(game('e4 c6 Nc3 d5 Nf3'),'b',5),/hai mã/)
 assert.equal(phase(chain.fen(),33),1)
 const end=new Chess('8/7k/8/8/4P3/8/7K/8 b - - 0 51')
 assert.equal(phase(end.fen(),100),2)
 assert.match(planFor(end,'b',100),/e4.*chặn/)
 assert.match(planFor(end,'w',100),/e4.*hộ tống/)
})
test('trends use played positions, finished outcomes, repeated mistakes, correct side and clean backup data',()=>{
 const line=moves('e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6 Nd6#'),g=new Chess()
 line.forEach(m=>play(g,uci(m)))
 const own=line.map(m=>m.color==='b')
 const record=gameRecord(g,line,{player:'b',own,level:3,id:'a'.repeat(32)})
 record.system=systems.record(auto,line)
 const values=line.map((m,i)=>({white:i===10?99999:0,mate:i===10?1:null,move:i===9?'e7e6':uci(m),line:[i===9?'e7e6':uci(m)]}))
 values.push({white:100000,win:'w'})
 const study=studyMetrics(summarize(line,values),'b')
 assert.deepEqual(study.stages,[[1,5],[0,0],[0,0]])
 assert.deepEqual(study.topics,['mate'])
 const data={format:'co-nho-1',games:[{record:{...record,system:{...record.system,branch:'<fake>'}},report:{values}}],done:[],systems:[{...advance,color:'b'}]}
 const parsed=parseBackup(data,()=>null,1,systems)
 assert.equal(parsed.systems.length,1)
 const clean=parsed.games[0].record
 assert.deepEqual(clean.system,record.system)
 assert.deepEqual(clean.progress.study,study)
 const past=systems.previous(auto,'b',[clean,{...clean,id:'b'.repeat(32)},{...clean,player:'w'},{...clean,outcome:'unfinished',progress:null}])
 assert.equal(past.length,3)
 const s=systems.trends(auto,past)
 assert.equal(s.actual.length,3)
 assert.equal(s.complete.length,2)
 assert.equal(s.repeated.count,2)
 assert.deepEqual(s.pattern,['mate',2])
 assert.equal(systems.trends(advance,past).actual.length,0)
})
