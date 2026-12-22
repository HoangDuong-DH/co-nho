import {Chess} from 'chess.js'
import {other,cost} from './coach.mjs'
import {uci,play} from './engine.mjs'
import {controlMap,point} from './vision.mjs'
import {layoutInk,renderStroke} from './ink.mjs'

// Keep only data for the current board and the open library dialog.
// Captions and the actual strokes always use the same verified variation.
export function diagramLine(guide,branch=false){
 const main=guide.example.map(e=>e.move)
 const alt=guide.alternative
 if(!branch||!alt)return main
 return [...(alt.setup?main.slice(0,1):[]),alt.move,alt.answer]
}

const dist=(a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(a[1]-b[1]))
const center=new Set(['e4','e5','d4','d5'])
const squareOfCapture=m=>m.isEnPassant()?m.to[0]+m.from[1]:m.to
const squaresIn=t=>new Set(t.match(/\b[a-h][1-8]\b/g)||[])

// A weak square is an empty foothold in a side's territory, under pressure
// and without pawn protection. Do not mark every empty attacked square.
export function weakPoints(g,map,focus=new Set()){
 const board=g.board().flat().filter(Boolean),pawns=board.filter(p=>p.type==='p')
 const out=[]
 for(const owner of ['w','b']){
  const king=board.find(p=>p.type==='k'&&p.color===owner).square
  const ourPawns=pawns.filter(p=>p.color===owner)
  const options=[]
  for(const [sq,cell] of Object.entries(map.squares)){
   if(cell.piece)continue
   const rank=owner==='w'?Number(sq[1]):9-Number(sq[1])
   const attackers=cell[other(owner)],guards=cell[owner]
   if(rank>4||rank<2||!attackers.length||guards.some(s=>g.get(s).type==='p'))continue
   const nearKing=dist(sq,king)===1,mentioned=focus.has(sq)
   if(!nearKing&&!mentioned&&!'cdef'.includes(sq[0]))continue
   const canCover=ourPawns.some(p=>Math.abs(sq.charCodeAt(0)-p.square.charCodeAt(0))===1&&
    (owner==='w'?Number(p.square[1]):9-Number(p.square[1]))<rank)
   if(canCover&&(!mentioned&&!nearKing||attackers.length<=guards.length))continue
   if(!canCover&&guards.length>attackers.length&&!mentioned)continue
   const score=Number(mentioned)*8+Number(nearKing)*4+Number(!canCover)*3+Number(center.has(sq))*2+attackers.length-guards.length
   options.push({sq,owner,attackers,guards,canCover,score})
  }
  out.push(...options.sort((a,b)=>b.score-a.score).slice(0,2))
 }
 return out
}

// Show direct legal captures, including en passant on the captured pawn.
// Opposite-turn checks and pinned attackers must not invent a capture.
export function targeted(g,map,focus=new Set()){
 if(g.isGameOver())return []
 const targets=new Map()
 for(const color of ['w','b']){
  const turn=color===g.turn()
  if(!turn&&g.isCheck())continue
  const fields=g.fen().split(' ')
  if(!turn){fields[1]=color;fields[3]='-'}
  const copy=new Chess(fields.join(' '))
  const candidates=new Set(map.threats.filter(t=>t.color===color).map(t=>t.from))
  if(fields[3]!=='-')for(const from of map.squares[fields[3]][color])if(copy.get(from)?.type==='p')candidates.add(from)
  for(const from of candidates){
   for(const m of copy.moves({square:from,verbose:true})){
    if(!m.captured||m.captured==='k')continue
    const sq=squareOfCapture(m),cell=map.squares[sq]
    if(!cell?.piece||cell.piece.color===color)continue
    const owner=cell.piece.color
    const item=targets.get(sq)||{sq,owner,type:cell.piece.type,attackers:[],guards:cell[owner],score:0}
    if(!item.attackers.includes(from))item.attackers.push(from)
    const value=cost[m.captured]
    item.score=Math.max(item.score,value+(item.guards.length?Math.max(0,value-cost[m.piece]):6)+(focus.has(sq)?12:0))
    targets.set(sq,item)
   }
  }
 }
 if(g.isCheck()){
  const owner=g.turn(),sq=g.board().flat().find(p=>p?.type==='k'&&p.color===owner).square
  targets.set(sq,{sq,owner,type:'k',attackers:map.squares[sq][other(owner)],guards:[],score:100})
 }
 return [...targets.values()].sort((a,b)=>b.score-a.score)
}

// Never advance the user's game. Require the same position before each
// move, not just a legal origin and destination from another line.
const pos=fen=>fen.split(' ',4).join(' ')
export function makeDiagram(fen,color,moves,guide){
 const copy=new Chess(fen),line=[]
 for(const m of moves.slice(0,4)){
  if(copy.isGameOver()||pos(m.before)!==pos(copy.fen()))break
  const legal=play(copy,uci(m))
  if(!legal)break
  line.push(legal)
 }
 const focus=squaresIn([guide.title,guide.warning,guide.plan,guide.counter].join(' '))
 const cache=new Map()
 function frame(i){
  if(!Number.isInteger(i)||i<0||i>line.length)throw RangeError('Invalid diagram step')
  if(cache.has(i))return cache.get(i)
  const g=new Chess(i?line[i-1].after:fen)
  const shown=line.slice(i,i+2)
  const key=new Set(i?[]:focus)
  for(const m of shown){key.add(m.from);key.add(m.to)}
  const map=controlMap(g)
  const targets=targeted(g,map,key)
  const weak=g.isGameOver()?[]:weakPoints(g,map,key)
  const arrows=shown.map((m,j)=>({from:m.from,to:m.to,knight:m.piece==='n',san:m.san,
   step:i+j+1,tone:m.color===color?'mine':'theirs',layer:'example'}))
  const result={g,i,arrows,targets,weak,color}
  cache.set(i,result)
  return result
 }
 return {fen,color,line,frame}
}

const palette={mine:'#1270e0',theirs:'#db3746'}
function badge(m,flip){
 const [x,y]=point(m.from,flip),[u,v]=point(m.to,flip)
 const cx=x+(u<x ? .295 : -.295),cy=y+(v<y ? .295 : -.295)
 return '<g transform="translate('+cx+' '+cy+')" data-example-step="'+m.step+'">'+
  '<circle r=".17" fill="'+palette[m.tone]+'" stroke="white" stroke-width=".025"/>'+
  '<text text-anchor="middle" y=".078" font-size=".22" font-weight="700" fill="white">'+m.step+'</text></g>'
}

export function diagramSVG(frame,flip){
 const {weak,targets,arrows,g}=frame
 let shapes=''
 for(const w of weak){
  const [x,y]=point(w.sq,flip)
  shapes+='<rect data-weak="'+w.sq+'" x="'+(x-.445)+'" y="'+(y-.445)+'" width=".89" height=".89" rx=".085" fill="#ffd331" fill-opacity=".52" stroke="#ad6900" stroke-dasharray=".12 .059" stroke-width=".046"/>'
 }
 for(const item of targets){
  const [x,y]=point(item.sq,flip)
  shapes+='<circle data-target="'+item.sq+'" cx="'+x+'" cy="'+y+'" r=".442" fill="#ff5722" fill-opacity=".08" stroke="#8b3012" stroke-width=".084"/>'+
   '<circle cx="'+x+'" cy="'+y+'" r=".442" fill="none" stroke="#ff9554" stroke-width=".052"/>'
 }
 for(const s of layoutInk(arrows,flip)){
  shapes+='<g class="'+s.tone+'" data-number="'+s.step+'">'+renderStroke(s,palette[s.tone],sq=>g.get(sq),'idea-')+'</g>'
 }
 return '<svg viewBox="0 0 8 8" class="coachInk" aria-hidden="true">'+shapes+arrows.map(m=>badge(m,flip)).join('')+'</svg>'
}
