import {Chess,SQUARES} from 'chess.js'
import {other} from './coach.mjs'

// Attack geometry includes defended allies, pinned pieces and pawn diagonals.
// Legal moves are a separate calculation and never write into the live game.
export function controlMap(g){
 const squares={},threats=[]
 for(const sq of SQUARES){
  const p=g.get(sq)
  const cell=squares[sq]={w:g.attackers(sq,'w'),b:g.attackers(sq,'b'),piece:p}
  if(!p)continue
  const color=other(p.color)
  for(const from of cell[color])threats.push({from,to:sq,color})
 }
 return {squares,threats}
}
// Shared by drawing and analysis. Enumerate a landing square only once even
// for promotions. Drawing needs no engine or search for the opponent's reply.
export function legalTargets(g,sq){
 const targets=new Map()
 const piece=g.get(sq)
 if(!piece)return targets
 const fields=g.fen().split(' ')
 if(piece.color!==g.turn()){
  // No pass is played. An out-of-turn preview cannot use en passant, nor
  // can it legally start from a position where the other king is in check.
  if(g.isCheck())return targets
  fields[1]=piece.color
  fields[3]='-'
 }
 const copy=new Chess(fields.join(' '))
 for(const m of copy.moves({square:sq,verbose:true})){
  if(m.captured!=='k'&&!targets.has(m.to))targets.set(m.to,m)
 }
 return targets
}

export function routes(g,sq){
 const options=[]
 for(const m of legalTargets(g,sq).values()){
  const after=new Chess(m.after),attackers=after.attackers(m.to,other(m.color))
  // An attack need not be a legal reply (pin, defended king capture).
  // En passant is the converse: the capturing pawn lands on another square.
  const replies=attackers.length||m.isBigPawn()?after.moves({verbose:true}).filter(x=>
   x.captured&&(x.to===m.to||x.isEnPassant()&&x.to[0]+x.from[1]===m.to)
  ).map(x=>({from:x.from,to:x.to})).filter((x,i,arr)=>arr.findIndex(y=>y.from===x.from)===i):[]
  options.push({from:sq,to:m.to,color:m.color,capture:!!m.captured,attackers,replies,
   castle:m.isKingsideCastle()||m.isQueensideCastle(),enPassant:m.isEnPassant(),promotion:!!m.promotion})
 }
 return options
}

export function point(sq,flip){
 const x=sq.charCodeAt(0)-97,y=8-Number(sq[1])
 return flip?[7.5-x,7.5-y]:[x+.5,y+.5]
}

// A single shaft per sliding direction, with all landing squares still marked.
export function routeRays(options){
 const rays=new Map()
 for(const o of options){
  const [x,y]=point(o.from),[u,v]=point(o.to)
  const length=Math.hypot(u-x,v-y)
  const direction=Math.atan2(v-y,u-x)
  if(!rays.has(direction)||rays.get(direction).length<length)rays.set(direction,{length,o})
 }
 return [...rays.values()].map(r=>r.o)
}

export function toggleMark(marks,mark){
 const i=marks.findIndex(x=>x.from===mark.from&&x.to===mark.to)
 if(i<0)marks.push(mark)
 else if(marks[i].tone===mark.tone)marks.splice(i,1)
 else marks[i]=mark
}

// Only immutable marks are shared between snapshots. Starting a new edit
// discards the redo branch. A position change drops the whole stack.
export class InkHistory{
 constructor(){this.reset()}
 reset(){this.steps=[[]];this.index=0}
 get marks(){return this.steps[this.index]}
 get canUndo(){return this.index>0}
 get canRedo(){return this.index<this.steps.length-1}
 push(next){
  this.steps.length=this.index+1
  this.steps.push(next)
  if(this.steps.length>101)this.steps.shift()
  this.index=this.steps.length-1
 }
 toggle(mark){
  const next=this.marks.slice()
  toggleMark(next,mark)
  this.push(next)
 }
 remove(from,to){
  const next=this.marks.filter(m=>m.from!==from||m.to!==to)
  if(next.length!==this.marks.length)this.push(next)
 }
 clear(){if(this.marks.length)this.push([])}
 undo(){if(this.canUndo)this.index--}
 redo(){if(this.canRedo)this.index++}
}
