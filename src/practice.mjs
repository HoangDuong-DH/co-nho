import {Chess} from 'chess.js'
import {uci,play} from './engine.mjs'
import {explain,prevention,side,label,names} from './coach.mjs'

// A drill owns its own position. Only the prescribed move may change it.
export class Practice {
 constructor(lesson,color,mode='full',from=null){
  const {line,base,fork,reply}=lesson
  this.lesson=lesson
  this.color=color
  this.mode=mode
  this.flipped=color==='b'
  this.avoid=fork&&line.at(-1).color!==color
  const trap=fork&&!this.avoid
  this.path=trap?line:line.slice(0,base).concat(reply)
  this.split=trap?line.length:base
  this.start=from??(mode==='reply'?(trap?Math.max(0,base):base):0)
  this.index=this.start
  this.g=new Chess(this.path[this.start].before)
  this.count=this.path.slice(this.start).filter(m=>m.color===color).length
  this.passed=0
  this.missed=new Set()
  this.guided=new Set()
  this.hint=false
  this.fault=null
 }
 get next(){return this.path[this.index]}
 get last(){return this.path[this.index-1]}
 get done(){return !this.next}
 get mine(){return this.next?.color===this.color}
 get score(){
  const excluded=new Set([...this.missed,...this.guided].filter(i=>i<this.index))
  return this.passed-excluded.size
 }
 get phase(){
  if(this.done)return 'Hoàn thành'
  if(this.avoid&&this.index===this.split)return 'Tránh bẫy'
  return this.index>=this.split?'Tập đối phó':'Khai cuộc'
 }
 reveal(){
  if(!this.mine)return
  this.guided.add(this.index)
  this.hint=true
 }
 attempt(m){
  if(!this.mine||m.before!==this.g.fen())return false
  if(uci(this.next)!==uci(m)){
   this.missed.add(this.index)
   this.hint=false
   this.fault={move:m,expected:this.next,why:explain(m),status:'pending'}
   return false
  }
  this.advance()
  return true
 }
 advance(){
  const m=this.next
  if(!m||this.g.fen()!==m.before)throw Error('Unexpected practice position')
  if(m.color===this.color)this.passed++
  play(this.g,uci(m))
  this.index++
  this.fault=null
  this.hint=false
 }
 undo(){
  if(this.fault||this.hint){this.fault=null;this.hint=false;return}
  if(!this.passed)return
  do{this.g.undo();this.index--}while(!this.mine)
  this.passed--
 }
}

export function whyMove(m){
 const preventionText=prevention(m)
 return (preventionText?preventionText+' ':'')+explain(m)
}

// Both scores are from the opponent's perspective, after each candidate move.
export function comparePractice(fault,actual,target){
 const {move:m,expected}=fault
 const b=new Chess(m.after)
 const result={tag:'Khác nước trong bài',tone:'gold',reason:'',response:''}
 if(b.isCheckmate())return {...result,tag:'Chiếu hết',tone:'good',reason:'Bạn đã chiếu hết bằng một cách khác.'}
 if(b.isDraw())return {...result,reason:'Nước bạn chọn dẫn đến hòa.'}
 const reply=actual?.line&&play(b,actual.line[0])
 if(reply){
  const consequence=explain(reply).split('. ')[0].replace(/\.$/,'')
  result.response=side(reply.color)+' có thể đi '+label(reply).toLowerCase()+'. '+consequence+'.'
  const preferred=new Chess(expected.after)
  const alternative=play(preferred,uci(reply))
  if(reply.san.endsWith('#')&&alternative&&!alternative.san.endsWith('#')){
   const defence=preferred.moves({verbose:true})[0]
   if(defence)result.response+=' Nếu chọn '+expected.san+' trước đó, bạn vẫn có thể đỡ bằng '+label(defence).toLowerCase()+'.'
  }else if(reply.san.endsWith('#')&&!alternative){
   result.response+=' Sau '+expected.san+', đối thủ không thể đi nước chiếu hết này.'
  }
  if(reply.captured&&reply.to===m.to&&!b.moves({verbose:true}).some(x=>x.captured&&x.to===reply.to)){
   result.response+=' Bạn không thể bắt lại ngay trên '+reply.to+'.'
  }
 }
 if(actual?.mate>0&&!(target?.mate>0)){
  result.tag='Để lộ đòn chiếu hết';result.tone='bad'
  result.reason='Đối thủ có đường chiếu hết trong '+actual.mate+' nước.'
 }else if(target?.mate<0&&!(actual?.mate<0)){
  result.tag='Bỏ lỡ chiếu hết';result.tone='bad'
  result.reason='Nước trong bài mở đường chiếu hết trong '+(-target.mate)+' nước nữa.'
 }else if(actual?.value!=null&&target?.value!=null&&!actual.mate&&!target.mate){
  const loss=actual.value-target.value
  if(loss>=90){
   result.tag='Nước đi bất lợi';result.tone='bad'
   result.reason='So với '+expected.san+', Stockfish ước tính bạn kém khoảng '+(loss/100).toFixed(1).replace('.',',')+' điểm.'
  }else if(loss<=35){
   result.tag='Hợp lệ, khác biến';result.tone='good'
   result.reason='Máy chưa thấy bất lợi rõ so với nước mẫu. Bài này cần đúng thứ tự để đi tiếp theo biến đã chọn.'
  }else result.reason='Máy hơi nghiêng về '+expected.san+'. Hãy thử nước mẫu để giữ đúng biến.'
 }else if(expected.san.includes('#')){
  result.tag='Bỏ lỡ chiếu hết';result.tone='bad';result.reason='Bạn có thể chiếu hết ngay lượt này.'
 }else result.reason='Bạn đã đi khỏi chuỗi mẫu. Thử lại để tập đúng biến đã chọn.'
 return result
}

export function illegalTip(g,square,to){
 const p=g.get(square)
 if(!p)return 'Hãy chọn quân của bạn trước.'
 if(g.isCheck())return 'Vua đang bị chiếu. Hãy chạy vua, chắn đường chiếu hoặc bắt quân đang chiếu.'
 if(p.type==='p'&&square[0]!==to[0]&&!g.get(to))return 'Tốt chỉ đi chéo khi bắt quân, kể cả bắt qua đường.'
 if(p.type==='p'&&square[0]===to[0]&&g.get(to))return 'Tốt không thể tiến vào ô đã có quân.'
 const rule={n:'Mã đi theo hình chữ L.',b:'Tượng đi chéo, không nhảy qua quân.',r:'Xe đi ngang hoặc dọc, không nhảy qua quân.',q:'Hậu đi ngang, dọc hoặc chéo theo đường trống.',k:'Vua không được tới ô đang bị tấn công.',p:'Tốt đi thẳng và bắt chéo về phía trước.'}
 return 'Không thể đi '+names[p.type]+' từ '+square+' đến '+to+'. '+rule[p.type]+' Hãy chọn ô được đánh dấu.'
}
