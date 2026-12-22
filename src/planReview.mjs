import {Chess} from 'chess.js'
import {Calculation} from './calculation.mjs'
import {play,uci} from './engine.mjs'
import {evaluation} from './feedback.mjs'
import {explain,side,cost,names} from './coach.mjs'
import {matchReason} from './recap.mjs'

// Use one convention throughout the report. Engine scores are relative to
// the side to move, evaluation() normalizes them to White, then we orient once.
const relative=(v,c)=>v.white*(c==='w'?1:-1)
const forced=v=>!!(v.mate||v.win)
export function planScore(v,us){
 const value=relative(v,us)
 if(v.draw)return 'Hòa'
 if(v.win)return v.win===us?'Bạn thắng':'Bạn bị chiếu hết'
 if(v.mate)return (value>0?'Thắng':'Thua')+' sau '+Math.abs(v.mate)+' nước'
 return (value>0?'+':value<0?'−':'')+(Math.abs(value)/100).toFixed(2).replace('.',',')
}

// Do not treat a different but equally strong reply as a calculation error.
// In particular, never subtract Stockfish's internal mate values as pawns.
export function compareChoice(best,actual,color,same){
 if(same)return 'match'
 if(actual.win===color)return 'close'
 const a=relative(best,color),b=relative(actual,color)
 if(forced(best)&&a>0){
  if(!forced(actual)||b<=0)return 'mate'
  // The played move has already consumed one move of the mating side.
  return Math.abs(best.mate)<1+Math.abs(actual.mate)?'faster':'close'
 }
 if(forced(actual)&&b<0&&!forced(best))return 'escape'
 if(forced(best)||forced(actual))return 'close'
 if(b-a>=50)return 'unclear'
 return a-b>=50?'stronger':'close'
}

function copyAt(plan,index){
 const g=new Calculation(plan.g).g
 for(let i=plan.index;i>index;i--)g.undo()
 return g
}

// Stop at a real draw, including a repetition before the start of the sketch.
function continuation(g,line){
 const moves=[]
 for(const code of line.slice(0,7)){
  if(g.isGameOver())break
  const m=play(g,code)
  if(!m)break
  moves.push(m)
 }
 for(let n=moves.length;n>0;n--)g.undo()
 return moves
}

export async function analyzePlan(plan,us,engine,progress=()=>{}){
 const steps=plan.steps.slice(0,plan.index),g=copyAt(plan,0)
 const positions=[]
 for(let i=0;i<=steps.length;i++){
  // Reuse the deeper search made when the user requested this exact reply.
  const saved=steps[i]?.engineReply
  const reuse=saved?.top?.value!=null&&saved.top.line[0]===uci(steps[i])
  const search=g.isGameOver()?null:reuse?saved:await engine.search(g,0,false,true)
  const best=evaluation(g,search?.top)
  if(!best)throw new Error('Stockfish chưa đánh giá được vị trí này.')
  const line=continuation(g,best.line||[])
  if(search&&!line.length)throw new Error('Không đọc được biến của Stockfish.')
  const second=search?.second
  const alternative=second&&second.depth===search.top.depth?evaluation(g,second):null
  positions.push({best,line,alternative})
  progress(i+1,steps.length+1)
  if(i<steps.length)g.move(steps[i])
 }
 const rows=steps.map((m,i)=>{
  const {best,line,alternative}=positions[i],next=positions[i+1]
  const usMove=m.color===us
  const same=best.move===uci(m)
  // Prefer two candidates evaluated at the same root and depth. Otherwise
  // the next position gives the value against the best continuation.
  const paired=alternative?.move===uci(m)&&!forced(best)&&!forced(alternative)&&!forced(next.best)&&!next.best.draw
  const score=same&&!next.best.win&&!next.best.draw?best:paired?alternative:next.best
  const verdict=m.engineReply?'engine':compareChoice(best,score,m.color,same)
  // Show the defense calculated from the actual reply, even if a later search differs.
  const example=m.engineReply?[m,...next.line.slice(0,6)]:line
  return {i,m,usMove,verdict,best,score,after:next.best,line:example,
   drawn:steps.slice(i,i+7),problem:['stronger','mate','escape','faster'].includes(verdict)}
 })
 const end=positions.at(-1)
 if(g.turn()!==us&&end.line.length){
  rows.push({i:steps.length,usMove:false,verdict:'next',best:end.best,line:end.line,problem:false})
 }
 const missed=rows.filter(r=>r.problem&&!r.usMove)
 const mistakes=rows.filter(r=>r.problem&&r.usMove)
 const weight=r=>r.verdict==='mate'||r.verdict==='escape'?100000:r.verdict==='faster'?100:Math.abs(r.best.white-r.score.white)
 const worst=arr=>arr.slice().sort((a,b)=>weight(b)-weight(a))[0]
 const focus=worst(missed)||worst(mistakes)||rows.find(r=>r.verdict==='next')||rows.find(r=>!r.usMove)||rows[0]
 return {rows,us,missed:missed.length,mistakes:mistakes.length,focus:focus?.i??0}
}

// The replay is read-only. Navigating a counter-line never splices the sketch.
export function reviewPosition(plan,row,choice,offset){
 const line=choice==='drawn'?row.drawn:row.line
 const g=copyAt(plan,row.i)
 const n=Math.min(Math.max(offset,0),line.length)
 for(const m of line.slice(0,n))g.move(m)
 const last=line[n-1]
 return {g,index:row.i+n,steps:[...plan.steps.slice(0,row.i),...line.slice(0,n)],
  last,visible:last?[last]:[],reviewing:true,offset:n,limit:line.length}
}

function mateReason(m,prior){
 const g=new Chess(m.after),king=g.board().flat().find(p=>p?.type==='k'&&p.color===g.turn()).square
 const checkers=g.attackers(king,m.color)
 const from=checkers.includes(m.to)?m.to:checkers[0]
 const checker=g.get(from),ray=[from]
 if('rbq'.includes(checker.type)){
  const dx=Math.sign(king.charCodeAt(0)-from.charCodeAt(0)),dy=Math.sign(king[1]-from[1])
  for(let n=1;n<8&&ray.at(-1)!==king;n++)
   ray.push(String.fromCharCode(from.charCodeAt(0)+n*dx)+(Number(from[1])+n*dy))
 }
 const reason=[side(m.color)+' chiếu hết bằng '+m.san+'.']
 if(ray.length>2)reason.push('Đường chiếu '+ray.join(' → ')+' đã mở.')
 else if(m.captured)reason.push('Nước này bắt '+names[m.captured]+' ở '+m.to+' và chiếu vua '+king+'.')
 else reason.push('Vua '+king+' bị '+names[checker.type]+' ở '+from+' chiếu.')
 const guard=g.attackers(from,m.color)[0]
 if(guard&&g.attackers(from,g.turn()).includes(king))reason.push(names[g.get(guard).type]+' '+guard+' bảo vệ '+from+' nên vua không thể bắt lại.')
 else reason.push('Vua không có ô thoát và không quân nào giải được chiếu.')
 const better=prior?.problem&&prior.line[0]
 if(better){
  const alt=new Chess(better.after)
  const check=play(alt,uci(m))
  const prefix='Nếu đi '+better.san+' ở bước '+(prior.i+1)+', '
  if(!check)reason.push(prefix+'đối thủ không còn đi được '+m.san.replace('#','')+'.')
  else if(!alt.isCheck())reason.push(prefix+check.san+' không còn chiếu vua.')
  else if(!alt.isGameOver()){
   const moves=alt.moves({verbose:true})
   const stop=moves.find(x=>x.to===from)||moves.find(x=>x.piece!=='k')||moves[0]
   if(stop)reason.push(prefix+'bạn còn '+stop.san+' để '+(stop.to===from?'bắt quân chiếu':stop.piece==='k'?'thoát chiếu':'chắn đường chiếu')+' sau '+check.san+'.')
  }
 }
 return reason.map(s=>s[0].toUpperCase()+s.slice(1)).join(' ')
}

export function explainPlan(report,row){
 const {us,rows}=report,{m,line,usMove,verdict,best,after,problem}=row
 const first=line[0],next=line[1],previous=rows[row.i-1]
 const text=[]
 if(verdict==='next')text.push('Bạn chưa vẽ nước đáp. Đây là phương án Stockfish ưu tiên cho '+side(first.color)+'.')
 if(verdict==='match')text.push(usMove?'Nước của bạn trùng với lựa chọn đầu của Stockfish.':'Bạn đã dự đoán đúng lựa chọn đầu của Stockfish.')
 if(verdict==='close')text.push('Hai nước có đánh giá gần nhau. Chưa thấy chênh lệch đáng kể ở độ sâu này.')
 if(verdict==='unclear')text.push('Đánh giá thay đổi khi tính sâu hơn. Chưa đủ căn cứ để kết luận nước nào mạnh hơn.')
 if(verdict==='escape'&&!usMove)text.push('Nước bạn đoán cho phép bạn ép chiếu hết. Đối thủ có cách tránh đòn đó.')
 if(verdict==='faster')text.push('Cả hai cách đều có đòn chiếu hết, nhưng '+first.san+' kết thúc nhanh hơn.')
 if(verdict==='mate'&&(usMove||!first.san.includes('#')))text.push((usMove?'Bạn bỏ lỡ':'Đối thủ có')+' đòn chiếu hết trong '+Math.abs(best.mate)+' nước với '+first.san+'.')
 if(verdict==='stronger'){
  const gap=(Math.abs(best.white-row.score.white)/100).toFixed(2).replace('.',',')
  text.push(usMove?'Bạn có thể cải thiện khoảng '+gap+' điểm với '+first.san+'.':
   'Nếu '+side(first.color)+' đi '+first.san+' thay vì '+m.san+', đánh giá của bạn giảm khoảng '+gap+' điểm.')
 }
 if(usMove&&problem){
  const counter=rows[row.i+1]?.line[0]
  if(counter?.san.includes('#'))text.push(mateReason(counter,row))
  else{
   text.push(matchReason({m,pre:best,post:after}))
   text.push('Sau '+first.san+' · '+explain(first))
  }
 }else if(!usMove&&first.san.includes('#')){
  text.push(mateReason(first,previous))
 }else if(!usMove&&previous?.usMove&&first.captured&&best.move===uci(first)){
  text.push(matchReason({m:previous.m,pre:previous.best,post:best}))
 }else{
  if(best.move===uci(first)&&best.mate&&relative(best,first.color)>0&&!['mate','faster'].includes(verdict)&&!first.san.includes('#'))
   text.push(side(first.color)+' có đòn chiếu hết trong '+Math.abs(best.mate)+' nước.')
  text.push((m&&verdict!=='match'&&verdict!=='engine'?first.san+' · ':'')+explain(first))
 }
 // Highlight a concrete tactical consequence beyond the first move when
 // the line wins material. Count exchanges, not just the largest capture.
 if(!usMove&&line.length>=3&&!best.mate){
  const gain=line.reduce((sum,x)=>sum+(x.color===us?-1:1)*((cost[x.captured]||0)+(x.promotion?cost[x.promotion]-1:0)),0)
  const last=line.at(-1)
  if(gain>=2&&!first.captured&&!new Chess(last.after).moves({verbose:true}).some(x=>x.captured&&x.to===last.to))
   text.push('Trong chuỗi minh họa đến '+last.san+', bạn thiệt ròng '+gain+' điểm quân.')
 }
 if(!usMove&&problem&&next&&row.drawn?.[1]){
  const g=new Chess(first.after)
  const intended=row.drawn[1],piece=g.get(intended.from)
  if(piece?.type!==intended.piece||piece.color!==intended.color||!play(g,uci(intended)))
   text.push('Sau '+first.san+', bạn không còn đi được '+intended.san+' như đã vẽ.')
 }
 const defense=!usMove&&next?next:null
 return {text,defense,avoid:!usMove&&previous?.usMove&&previous.problem?previous:null}
}
