import {Chess} from 'chess.js'
import {levels} from './engine.mjs'

// This board owns its history. It can never play or undo on the source board.
export class Calculation{
 constructor(source,flipped=false){
  const history=source.history({verbose:true})
  this.g=new Chess(history[0]?.before||source.fen())
  // Keep repetition and draw rights from the real moves, behind an undo boundary.
  for(const m of history)this.g.move(m)
  this.flipped=flipped
  this.steps=[]
  this.index=0
  this.all=true
  this.replyPending=null
 }
 get last(){return this.steps[this.index-1]}
 get visible(){return this.steps.slice(this.all?0:Math.max(0,this.index-1),this.index)}
 undoTarget(us,autoReply){
  // Only pair a recorded engine response with our move inside the trial.
  const paired=autoReply&&this.last?.engineReply&&this.steps[this.index-2]?.color===us
  return Math.max(0,this.index-(paired?2:1))
 }
 canReply(us){
  return !this.review&&!this.replyPending&&this.g.turn()!==us&&!this.g.isGameOver()
 }
 cancelReply(){
  const job=this.replyPending
  this.replyPending=null
  job?.cancel()
 }
 async reply(us,engine,automatic=false){
  if(!this.canReply(us))return false
  const job=this.replyPending={automatic,cancel:()=>engine.cancel()}
  let result
  try{
   // Use the strongest skill and its full time budget, independent of the live game.
   result=await engine.search(this.g,levels.length)
   if(this.replyPending!==job)return false
  }catch(error){
   if(this.replyPending!==job||error.name==='AbortError')return false
   throw error
  }finally{
   if(this.replyPending===job)this.replyPending=null
  }
  const code=result.move
  if(!code||!this.play(code.slice(0,2),code.slice(2,4),code[4]))
   throw new Error('Stockfish chưa tìm được nước đáp hợp lệ.')
  // Keep the original analysis with the move across undo/redo and discard it on branching.
  this.last.engineReply=result
  return true
 }
 play(from,to,promotion){
  if(this.replyPending||this.g.isGameOver())return false
  const m=this.g.moves({square:from,verbose:true}).find(m=>m.to===to&&m.promotion===promotion)
  if(!m)return false
  const played=this.g.move(m)
  this.steps.length=this.index
  this.steps.push(played)
  this.index++
  return true
 }
 seek(n){
  if(!Number.isInteger(n))return
  this.cancelReply()
  const target=Math.max(0,Math.min(n,this.steps.length))
  while(this.index>target){this.g.undo();this.index--}
  while(this.index<target){this.g.move(this.steps[this.index]);this.index++}
 }
}
