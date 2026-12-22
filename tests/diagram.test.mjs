import {Chess} from 'chess.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readLine} from '../src/repertoire.mjs'
import {controlMap} from '../src/vision.mjs'
import {makeDiagram,diagramLine,diagramSVG,targeted,weakPoints} from '../src/coachDiagram.mjs'
import {positionGuide} from '../src/strategy.mjs'
import {createDiagramView} from '../src/diagramView.mjs'

const at=s=>new Chess(readLine(s).moves.at(-1).after)
const guide=(g,color,line)=>positionGuide(g,color,10,{line})
const demo=(g,c,line)=>{
 const plan=guide(g,c,line)
 return makeDiagram(g.fen(),c,diagramLine(plan),plan)
}
const naj='e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'
const steps=['c1g5','e7e6','f2f4','f8e7']
test('actual moves are sequenced by side and reflected after flipping, without playing them',()=>{
 const g=at(naj),start=g.fen()
 for(const color of ['w','b']){
  const d=demo(g,color,steps)
  assert.equal(d.line.length,4)
  const f=d.frame(0)
  assert.deepEqual(f.arrows.map(m=>m.san),['Bg5','e6'])
  assert.equal(f.arrows[0].tone,color==='w'?'mine':'theirs')
  assert.equal(f.arrows[1].tone,color==='b'?'mine':'theirs')
  assert.equal(d.frame(1).g.get('g5').type,'b')
  assert.equal(d.frame(2).g.get('e6').color,'b')
  assert.equal(d.frame(3).arrows[0].step,4)
  assert.deepEqual(d.frame(4).arrows,[])
  assert.strictEqual(d.frame(0),f)
  const svg=diagramSVG(f,false)
  assert.match(svg,/data-from="c1" data-to="g5" transform="translate\(2.5 7.5\)/)
  assert.match(diagramSVG(f,true),/data-from="c1" data-to="g5" transform="translate\(5.5 0.5\)/)
  assert.throws(()=>d.frame(5))
 }
 assert.equal(g.fen(),start)
})
test('opposing recapture, castling, promotion and en passant have exact preview positions',()=>{
 const g=at('e4 d5'),d=demo(g,'w',['e4d5','d8d5','b1c3'])
 assert.deepEqual(d.frame(0).arrows.map(a=>a.san),['exd5','Qxd5'])
 assert.equal(d.frame(2).g.get('d5').type,'q')
 assert.match(diagramSVG(d.frame(2),false),/data-from="b1" data-to="c3"/)
 const castle=demo(at('e4 e5 Nf3 Nc6 Bc4 Nf6'),'w',['e1g1','f8c5'])
 assert.equal(castle.frame(1).g.get('f1').type,'r')
 const ep=demo(at('e4 a6 e5 d5'),'w',['e5d6'])
 assert.ok(ep.frame(0).targets.some(t=>t.sq==='d5'&&t.attackers.includes('e5')))
 assert.equal(ep.frame(1).g.get('d5'),undefined)
 const promotion=demo(new Chess('8/P6k/8/8/8/8/8/6K1 w - - 0 1'),'w',['a7a8r'])
 assert.equal(promotion.frame(1).g.get('a8').type,'r')
})
test('pawn support, pins, checks, guarded targets and actual weak squares',()=>{
 const pin=new Chess('4r1k1/8/8/8/8/5p2/4N3/4K3 w - - 0 1')
 const wrong=new Chess('4r1k1/8/8/8/5p2/8/4N3/4K3 w - - 0 1')
 assert.ok(controlMap(wrong).squares.f4.w.includes('e2'))
 assert.ok(!targeted(wrong,controlMap(wrong)).some(t=>t.sq==='f4'))
 assert.equal(pin.isCheck(),false)
 const check=at('e4 d5 Bb5+')
 const all=targeted(check,controlMap(check))
 assert.ok(all.find(t=>t.sq==='e8'&&t.type==='k'&&t.attackers.includes('b5')))
 const weak=new Chess('6k1/8/8/8/3n4/8/8/6K1 w - - 0 1')
 const focus=new Set(['f3'])
 const vulnerable=weakPoints(weak,controlMap(weak),focus)
 assert.ok(vulnerable.some(t=>t.sq==='f3'&&t.owner==='w'))
 weak.put({type:'p',color:'w'},'e2')
 assert.ok(!weakPoints(weak,controlMap(weak),focus).some(t=>t.sq==='f3'))
 const ex=at('e4 e5 Nf3 Nc6 Bc4 Bc5')
 const threat=targeted(ex,controlMap(ex)).find(t=>t.sq==='f7')
 assert.ok(threat.attackers.includes('c4')&&threat.guards.includes('e8'))
 assert.match(diagramSVG(demo(ex,'w',['d2d3','d7d6']).frame(0),false),/data-target="f7"/)
})
test('a branch begins with the same setup and cannot use a stale continuation',()=>{
 const g=at(naj)
 const main=guide(g,'w',steps)
 const fork=guide(g,'w',['c1g5','b7b5','e4e5'])
 main.alternative={setup:'Bg5',move:fork.example[1].move,answer:fork.example[2].move}
 const d=makeDiagram(g.fen(),'w',diagramLine(main,true),main)
 assert.deepEqual(d.line.map(m=>m.san),['Bg5','b5','e5'])
 assert.equal(makeDiagram(new Chess().fen(),'w',diagramLine(main),main).line.length,0)
 const mate=demo(at('f3 e5'),'w',['g2g4','d8h4','e2e4'])
 assert.equal(mate.line.length,2)
 assert.deepEqual(mate.frame(2).targets,[])
})
test('guide controls are isolated from board marks, switch steps and clean up on exit',()=>{
 const elements=new Map()
 const node=key=>{
  if(!elements.has(key))elements.set(key,{hidden:true,innerHTML:'',setAttribute(n,v){this[n]=v}})
  return elements.get(key)
 }
 const classes=new Set()
 const marks=new Map([['.boardInk','saved'],['.tile','original']])
 const board={
  querySelector(q){return marks.has(q)?{remove(){marks.delete(q)}}:null},
  insertAdjacentHTML(where,html){marks.set(html.startsWith('<svg')?'.coachInk':'.ideaPreview',html)}
 }
 globalThis.document={querySelector:node,body:{classList:{
  add:s=>classes.add(s),remove:(...items)=>items.forEach(s=>classes.delete(s)),toggle:(s,yes)=>yes?classes.add(s):classes.delete(s)
 }}}
 try{
  const g=at(naj),view=createDiagramView({board,btn:a=>a,esc:s=>s,piece:()=>'<piece></piece>'})
  view.show({guide:guide(g,'b',steps),fen:g.fen()},false,true)
  assert.equal(view.index,0)
  assert.ok(classes.has('showingIdea'))
  assert.match(node('#ideaBar').innerHTML,/Bg5/)
  view.advance(1)
  assert.equal(view.index,1)
  assert.match(marks.get('.ideaPreview'),/data-preview="g5"[^>]*><piece>/)
  assert.ok(classes.has('steppingIdea'))
  view.redraw(false)
  assert.match(marks.get('.ideaPreview'),/^<div[^>]+><span data-preview="a8"/)
  view.advance(-1)
  assert.equal(marks.has('.ideaPreview'),false)
  view.close()
  assert.deepEqual([...marks.values()],['saved','original'])
  assert.equal(classes.size,0)
  assert.equal(node('#ideaBar').hidden,true)
 }finally{delete globalThis.document}
})
