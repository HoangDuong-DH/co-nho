import {Chess} from 'chess.js'
import {play,uci} from './engine.mjs'
import {explain,side,other,names,danger,cost} from './coach.mjs'
import {position,planFor,phase} from './repertoire.mjs'
import {readStructure} from './structures.mjs'

const sentence=s=>s.split(/(?<=\.)\s+/)[0]
const location=(g,s)=>names[g.get(s).type]+' '+s
const cap=s=>s[0].toUpperCase()+s.slice(1)
const central=['d4','d5','e4','e5']
const materialOrder=(a,b)=>cost[b.type]-cost[a.type]

// Explain the change on this move, including pieces not moved. Keep all
// inferences local to this board, rather than extrapolating a book sequence.
export function moveIdea(m,previous){
 const before=new Chess(m.before),after=new Chess(m.after),c=m.color,enemy=other(c)
 const pieces=after.board().flat().filter(Boolean),own=pieces.filter(p=>p.color===c)
 const target=pieces.filter(p=>p.color===enemy).sort(materialOrder)
 const castle=m.isKingsideCastle()||m.isQueensideCastle()
 if(after.isCheckmate()||m.promotion||castle||before.isCheck())return sentence(explain(m))
 const exposed=target.filter(p=>!before.attackers(p.square,c).includes(m.from)&&after.attackers(p.square,c).includes(m.to))
 const major=exposed.filter(p=>p.type!=='p')
 if(major.length>=2)return 'Cùng lúc nhắm '+major.slice(0,2).map(p=>location(after,p.square)).join(' và ')+'.'
 if(after.isCheck())return 'Chiếu vua '+target.find(p=>p.type==='k').square+', buộc '+side(enemy)+' phải xử lý ngay.'+(m.captured?' Đồng thời lấy '+names[m.captured]+' ở '+m.to+'.':'')
 const hit=major[0]||exposed.find(p=>central.includes(p.square))
 if(m.captured){
  const reclaim=previous?.to===m.to&&previous.captured&&previous.after===m.before
  let consequence=''
  if(hit)consequence=' Đồng thời nhắm '+location(after,hit.square)+'.'
  else if(m.piece==='p'&&m.from[0]!==m.to[0]){
   const file=m.from[0]
   if(!own.some(p=>p.type==='p'&&p.square[0]===file))consequence=' Cột '+file+' không còn tốt '+side(c)+' chắn đường xe.'
   else if(own.some(p=>p.type==='p'&&p.square[0]===m.to[0]&&p.square!==m.to))consequence=' Đổi lại, '+side(c)+' có tốt chồng trên cột '+m.to[0]+'.'
  }
  if(!consequence&&after.moves({verbose:true}).some(x=>x.captured&&x.to===m.to))consequence=' '+side(enemy)+' có thể bắt lại ở '+m.to+'.'
  return (reclaim?'Bắt lại ':'Lấy ')+names[m.captured]+(m.isEnPassant()?' qua đường':' ở '+m.to)+'.'+consequence
 }
 const development='nb'.includes(m.piece)&&m.from[1]===(c==='w'?'1':'8')&&m.from[1]!==m.to[1]
 if(hit)return (development?'Vừa phát triển '+names[m.piece]+', vừa gây':'Gây')+' sức ép lên '+location(after,hit.square)+'.'
 const saved=own.filter(p=>p.square!==m.to&&p.type!=='k'&&before.isAttacked(p.square,enemy)&&after.attackers(p.square,c).includes(m.to)&&!before.attackers(p.square,c).includes(m.from)).sort(materialOrder)[0]
 if(saved)return 'Thêm một quân bảo vệ '+location(after,saved.square)+' trước sức ép từ '+before.attackers(saved.square,enemy).join(', ')+'.'
 if(before.isAttacked(m.from,enemy)&&!after.isAttacked(m.to,enemy))return cap(names[m.piece])+' rời tầm tấn công của '+location(before,before.attackers(m.from,enemy)[0])+'.'
 const opened=own.filter(p=>p.square!==m.to&&'brq'.includes(p.type)).find(p=>after.attackers(m.from,c).includes(p.square)&&!after.attackers(m.to,c).includes(p.square))
 if(opened&&m.piece==='p'&&opened.type==='b')return 'Mở đường chéo cho tượng '+opened.square+' qua '+m.from+'.'
 const control=central.filter(s=>after.attackers(s,c).includes(m.to)&&!before.attackers(s,c).includes(m.from))
 if(control.length)return (development?'Đưa '+names[m.piece]+' ra trận và khống chế ':'Kiểm soát thêm ')+control.join(', ')+'.'
 return sentence(explain(m))
}

// Moves in the library and in a drill carry their original board. Require
// the same position, not merely a move that happens to be legal elsewhere.
export function legalExample(g,line=[],last){
 if(!line.length||g.isGameOver())return []
 const copy=new Chess(g.fen()),out=[]
 for(const step of line.slice(0,4)){
  if(copy.isGameOver())break
  if(step?.before&&position(step.before)!==position(copy.fen()))break
  const move=play(copy,typeof step==='string'?step:uci(step))
  if(!move)break
  out.push({move,reason:moveIdea(move,out.at(-1)?.move||last)})
 }
 return out
}

export function currentExample(g,systems,{expected,analysis,reading}={}){
 if(g.isGameOver())return {}
 // An unrestricted variation from the current game replaces the static
 // illustration. A chosen repertoire move stays the first move until played.
 if(analysis?.line?.length&&(!expected||analysis.line[0]===uci(expected)))
  return {line:analysis.line,source:analysis.fromSystem?'Theo hệ và phản ứng của Stockfish':'Stockfish tại thế này'}
 if(expected&&position(expected.before)===position(g.fen())){
  const next=systems.at(expected.after)
  return {line:[expected,...(next?.line||[])],source:next?.line?.length?'Theo hệ và ví dụ Stockfish':'Theo hệ đã chọn'}
 }
 if(reading?.line?.length)return {line:reading.line,source:'Stockfish tại thế này'}
 const entry=systems.at(g.fen())
 return entry?.line?.length?{line:entry.line,source:'Ví dụ Stockfish trong sách'}:{}
}

// Compare only replies from the very same node. The second branch is an
// illustration from the book, not a second-best claim about Stockfish.
export function otherReply(g,color,example,systems){
 const i=g.turn()===color?1:0
 const main=example[i]?.move
 if(!main||!systems)return null
 const start=new Chess(main.before)
 for(const code of systems.continuations(start.fen())){
  if(code===uci(main))continue
  const copy=new Chess(start.fen())
  const move=play(copy,code)
  if(!move||copy.isGameOver())continue
  const response=systems.at(copy.fen())?.line?.[0]||systems.continuations(copy.fen())[0]
  if(!response)continue
  const answer=play(copy,response)
  if(!answer||answer.color!==color)continue
  const setup=i?example[0].move.san:''
  return {setup,move,answer,main,why:moveIdea(move),how:moveIdea(answer,move)}
 }
 return null
}

export function positionGuide(g,color,ply,{line,source,last,systems}={}){
 if(g.isGameOver())return null
 const toMove=g.turn(),mine=toMove===color,opp=other(color),risk=danger(g.fen())
 const formation=phase(g.fen(),ply)===2?null:readStructure(g)
 const example=legalExample(g,line,last)
 let title=formation?.topic||'',plan=planFor(g,color,ply,formation,example),counter=planFor(g,opp,ply,formation,example)
 let warning=''
 if(risk?.check){
  const escape=g.moves({verbose:true}),choices=[]
  if(escape.some(m=>m.captured))choices.push('bắt quân')
  if(escape.some(m=>m.piece==='k'&&!m.captured))choices.push('chạy vua')
  if(escape.some(m=>m.piece!=='k'&&!m.captured))choices.push('chắn đường chiếu')
  const resolve='Có '+escape.length+' cách giải chiếu hợp lệ'+(choices.length?' bằng cách '+choices.join(' hoặc '):'')+'.'
  title=mine?'Vua của bạn đang bị chiếu':'Đối thủ đang bị chiếu'
  warning=mine?risk.text:'Vua '+side(toMove)+' phải thoát chiếu trước khi tiếp tục kế hoạch.'
  const attacker='Sau khi đối thủ đỡ chiếu, kiểm tra quân đang chiếu có bị bắt lại và quân nào vừa mất bảo vệ.'
  plan=mine?resolve:attacker
  counter=mine?attacker:resolve
 }else if(risk?.mate){
  title='Nguy cơ chiếu hết'
  warning=mine?risk.text:'Nếu đối thủ bỏ qua, bạn có thể chiếu hết bằng '+risk.m.san+'.'
  const defence='Ưu tiên ngăn '+risk.m.san+'. Kiểm tra cả nước bắt quân tấn công, che đường và tạo ô thoát cho vua.'
  const attack='Kiểm tra xem đối thủ có thể chặn '+risk.m.san+' bằng một nước kèm phản công hay không.'
  plan=mine?defence:attack
  counter=mine?attack:defence
 }else if(risk?.m){
  const m=risk.m,sq=m.isEnPassant()?m.to[0]+m.from[1]:m.to
  warning=(mine?'Đề phòng ':'Bạn đang đe dọa ')+m.san+' nhắm '+names[m.captured]+' '+sq+'. Hãy tính cả nước bắt lại.'
 }
 if(!title){
  const prev=last&&position(last.after)===position(g.fen())?last:null
  if(prev)title='Sau '+prev.san+' · '+side(toMove)+' đi'
  else title='Đến lượt '+side(toMove)
 }
 const alternative=otherReply(g,color,example,systems)
 return {title,color,opp,warning,plan,counter,example,source,alternative}
}

export function guideHTML(guide,esc,{showLine=true,view='',branchView=''}={}){
 if(!guide)return ''
 const {title,color,opp,warning,plan,counter,example,source,alternative}=guide
 const a=alternative
 const contrast=a?'<details class="ideaBranch"><summary>Nếu '+side(opp)+' chọn '+esc(a.move.san)+' thay cho '+esc(a.main.san)+'</summary>'+
   '<p>'+(a.setup?'Sau '+esc(a.setup)+', ':'')+side(opp)+' có thể đi <b>'+esc(a.move.san)+'</b>. '+esc(a.why)+'</p>'+
   '<p><b>Bạn có thể đáp '+esc(a.answer.san)+'</b> '+esc(a.how)+'</p>'+branchView+'</details>':''
 const preview=example.map(e=>e.move.san).join(' ')
 const rows=example.map(({move,reason},i)=>{
  const label=move.color===color?i===0?'Bạn':'Bạn đáp':i===0?side(opp)+' đi':'Nếu '+side(opp)
  return '<div class="ideaStep"><span class="'+(move.color===color?'good':'')+'">'+label+' <b>'+esc(move.san)+'</b></span><span>'+esc(reason)+'</span></div>'
 }).join('')
 return '<div class="positionIdea" data-color="'+color+'"><strong>'+esc(title)+'</strong>'+
  view+(warning?'<p class="gold">'+esc(warning)+'</p>':'')+
  '<p><b>Bạn · '+side(color)+'</b> '+esc(plan)+'</p>'+
  '<p><b>Góc nhìn '+side(opp)+'</b> '+esc(counter.replace(/\b[Bb]ạn\b/g,side(opp)))+'</p>'+
  (showLine&&example.length?'<details class="ideaLine"><summary>Ví dụ · '+esc(preview)+'</summary><small>'+esc(source||'Một cách triển khai')+'</small>'+rows+'</details>'+contrast:'')+'</div>'
}
