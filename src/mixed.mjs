import {Chess} from 'chess.js'
import {play} from './engine.mjs'
import {evaluation} from './feedback.mjs'
import {summarize} from './recap.mjs'
import {userErrors} from './archive.mjs'

export function usableReport(record,snapshot){
 return snapshot?.key==='start '+record.moves.join(' ')&&
  snapshot.values?.length===record.moves.length+1&&
  snapshot.values.every((v,i)=>Number.isFinite(v?.white)&&(i===record.moves.length||v.move))
}

// Use the original move history, including repetition rights. Only the real
// game endpoint may be terminal, even for an abandoned game.
export async function analyzeRecord(record,search,progress){
 const g=new Chess(),values=[]
 let key='start'
 for(let i=0;i<=record.moves.length;i++){
  const value=g.isGameOver()?evaluation(g):await search(g,key)
  if(!value)throw Error('Chưa có điểm cho vị trí này')
  values.push(value)
  progress(i+1,record.moves.length+1)
  if(i===record.moves.length)break
  const x=record.moves[i]
  if(g.isGameOver()||!play(g,x))throw Error('Biên bản không hợp lệ')
  key+=' '+x
 }
 return {values,key,solved:[]}
}

export function collectProblems(record,moves,snapshot){
 const scores=summarize(moves,snapshot.values)
 const source={record,moves,scores,values:snapshot.values,solved:new Set(snapshot.solved||[]),streaks:{...snapshot.streaks},reviews:{...snapshot.reviews}}
 const items=userErrors(scores,record.player,record.own).map(row=>({
  source,row,position:row.m.before.split(' ').slice(0,4).join(' ')
 }))
 return {source,items}
}

export function shuffled(items,random=Math.random){
 const list=items.slice()
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[list[i],list[j]]=[list[j],list[i]]
 }
 return list
}
export const solvedBefore=item=>item.source.solved.has(item.row.i)
export const TARGET=3
export const REVIEW_GAP=3
const DAY=86400000
export function scheduleReview(source,i,now=Date.now()){
 const reviews=source.reviews??={}
 const last=reviews[i]?.days
 const days=last===1?3:last===3||last===7?7:1
 reviews[i]={days,dueAt:now+days*DAY}
}
// Older reports have a solved flag but no time of mastery. Give those
// boards a first recall check without inventing a past completion date.
export function dueTime(item){
 return item.source.reviews?.[item.row.i]?.dueAt??0
}
export function reviewPool(items,scope='today',now=Date.now()){
 return uniqueProblems(items.filter(item=>solvedBefore(item)
  ?scope!=='pending'&&dueTime(item)<=now
  :scope!=='due'))
}
export function nextReview(items,now=Date.now()){
 let next=Infinity
 for(const item of items){
  if(!solvedBefore(item))continue
  const time=dueTime(item)
  if(time>now&&time<next)next=time
 }
 return Number.isFinite(next)?next:null
}
export function streak(item){
 if(solvedBefore(item))return TARGET
 const n=item.source.streaks?.[item.row.i]
 return Number.isInteger(n)&&n>0&&n<TARGET?n:0
}
function priority(item){
 if(solvedBefore(item))return 0
 return item.source.streaks?.[item.row.i]===undefined?1:2
}

// If several records have the same board, pick only one original occurrence
// this round. Prefer unsolved occurrences and keep the others independent.
export function uniqueProblems(items,onlyPending=false){
 const byPosition=new Map()
 for(const item of items){
  const previous=byPosition.get(item.position)
  if(onlyPending&&solvedBefore(item))continue
  if(!previous||priority(item)>priority(previous))byPosition.set(item.position,item)
 }
 return [...byPosition.values()]
}

export class MixedRound{
 constructor(items,scope='today',random=Math.random,now=Date.now()){
  const unique=reviewPool(shuffled(items,random),scope===true?'pending':scope,now)
  this.items=unique
  const due=unique.filter(solvedBefore).sort((a,b)=>dueTime(a)-dueTime(b))
  this.queue=[]
  let j=0
  for(const item of unique.filter(x=>!solvedBefore(x))){
   this.queue.push(item)
   if(j<due.length&&this.queue.length%3===1)this.queue.push(due[j++])
  }
  this.queue.push(...due.slice(j))
  this.completed=new Set()
  this.index=0
  this.direct=0
  this.assisted=0
  this.remembered=0
  this.forgotten=0
  this.skipped=[]
  this.startVisit()
 }
 startVisit(){
  this.helped=false
  this.correct=false
  const item=this.current
  this.reviewDay=item&&solvedBefore(item)?item.source.reviews?.[item.row.i]?.days??0:null
 }
 get current(){return this.queue[0]}
 get total(){return this.items.length}
 get pending(){return this.items.filter(x=>!this.completed.has(x))}
 get streak(){return streak(this.current)}
 get gap(){return Math.min(this.queue.length-1,this.helped?REVIEW_GAP:REVIEW_GAP+2)}
 get needsReview(){return (this.helped||this.correct)&&!solvedBefore(this.current)}
 // A visit is scored once. Neither a retry nor replaying the solution is
 // another independent attempt. Save a lapse before the user can leave.
 miss(){
  if(this.correct||this.helped||!this.current)return false
  this.helped=true
  const {source,row}=this.current
  if(this.reviewDay!==null)this.forgotten++
  source.solved.delete(row.i)
  if(source.reviews)delete source.reviews[row.i]
  ;(source.streaks??={})[row.i]=0
  return true
 }
 accept(now=Date.now()){
  if(this.correct||!this.current)return false
  this.correct=true
  if(this.helped){this.assisted++;return false}
  this.direct++
  const {source,row}=this.current
  const count=Math.min(TARGET,this.streak+1)
  ;(source.streaks??={})[row.i]=count
  if(count===TARGET){
   if(this.reviewDay!==null)this.remembered++
   source.solved.add(row.i)
   scheduleReview(source,row.i,now)
   this.completed.add(this.current)
  }
  return true
 }
 next(){
  if(!this.current)return
  const revisit=this.needsReview,gap=this.gap
  const item=this.queue.shift()
  // Never let pressing Next immediately re-award the same board. If it is
  // the only board left, carry its streak into the next round instead.
  if(revisit&&gap>0)this.queue.splice(gap,0,item)
  if(!this.correct&&!this.helped)this.skipped.push(item)
  this.index++
  this.startVisit()
 }
}
