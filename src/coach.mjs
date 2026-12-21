import {Chess} from 'chess.js'
import {play,uci} from './engine.mjs'
export const names={p:'tốt',n:'mã',b:'tượng',r:'xe',q:'hậu',k:'vua'}
export const side=c=>c==='w'?'Trắng':'Đen'
export const other=c=>c==='w'?'b':'w'
export const cost={p:1,n:3,b:3,r:5,q:9,k:100}
const cap=s=>s[0].toUpperCase()+s.slice(1)
const pieces=g=>g.board().flat().filter(Boolean)
const center=['e4','e5','d4','d5']
const loc=p=>names[p.type]+' '+p.square
// Null-turn scan only for concrete, immediate threats. A pass is never played.
const scans=new Map()
export function danger(fen){
 if(scans.has(fen))return scans.get(fen)
 const g=new Chess(fen), us=g.turn(), them=other(us)
 if(g.isGameOver())return null
 if(g.isCheck()){
  const king=pieces(g).find(p=>p.type==='k'&&p.color===us)
  const src=g.attackers(king.square,them).map(s=>names[g.get(s).type]+' '+s)
  return {check:true,text:cap(src.join(' và '))+' đang chiếu vua '+king.square+'. Bạn phải giải chiếu ở lượt này.'}
 }
 const fields=fen.split(' ')
 fields[1]=them;fields[3]='-';fields[4]='0'
 const board=new Chess(fields.join(' '))
 const moves=board.moves({verbose:true})
 const mate=moves.find(x=>x.san.includes('#'))
 let danger=null
 if(mate){
  danger={mate:true,m:mate,text:'Nếu không ngăn chặn, '+side(them)+' có thể chiếu hết bằng '+mate.san+' ('+label(mate).toLowerCase()+'). Hãy chặn đường, khống chế ô '+mate.to+' hoặc tạo ô thoát cho vua.'}
 }else{
  let max=0
  for(const m of moves.filter(x=>x.captured)){
   const recapture=new Chess(m.after).moves({verbose:true}).some(r=>r.to===m.to&&r.captured)
   const net=cost[m.captured]-(recapture?cost[m.piece]:0)
   if(net<=max)continue
   max=net
   danger={m,text:cap(names[m.piece])+' '+m.from+' nhắm vào '+names[m.captured]+' '+m.to+'. Nếu thế này giữ nguyên, '+side(them)+' có thể đi '+m.san+(recapture?' để đổi quân nhỏ lấy quân có giá trị cao hơn.':' và bạn không thể bắt lại ngay trên ô đó.')+' Hãy cân nhắc rút quân, bảo vệ hoặc phản công.'}
  }
 }
 if(scans.size>128)scans.clear()
 scans.set(fen,danger)
 return danger
}
export function prevention(m){
 const d=danger(m.before)
 if(!d?.m)return ''
 const b=new Chess(m.after)
 const same=b.moves({verbose:true}).find(x=>uci(x)===uci(d.m))
 if(d.mate&&!same?.san.includes('#'))return 'Nước này ngăn đòn chiếu hết '+d.m.san+' ở lượt kế tiếp.'
 if(!d.mate&&(!same?.captured||same.captured!==d.m.captured))return 'Đối thủ không còn đòn bắt '+names[d.m.captured]+' bằng '+d.m.san+' ngay ở lượt kế tiếp.'
 if(!d.mate&&same?.captured&&new Chess(same.after).moves({verbose:true}).some(x=>x.to===same.to&&x.captured)&&cost[same.piece]>=cost[same.captured])return 'Nếu đối thủ đi '+same.san+', '+side(m.color)+' đã có thể bắt lại trên '+same.to+'.'
 return ''
}
export function score(row,reverse=false){
 if(!row||row.value==null)return '—'
 const x=row.value*(reverse?-1:1)
 if(row.mate)return x>0?'Có đòn chiếu hết':'Bị chiếu hết'
 return (x>0?'+':'')+(x/100).toFixed(2).replace('.',',')
}
export function label(m){
 if(m.isKingsideCastle())return 'Nhập thành gần'
 if(m.isQueensideCastle())return 'Nhập thành xa'
 return cap(names[m.piece])+' '+m.from+' → '+m.to+(m.promotion?' = '+names[m.promotion]:'')
}
export function explain(m){
 const a=new Chess(m.before),b=new Chess(m.after),c=m.color,d=other(c)
 const ps=pieces(b),us=ps.filter(p=>p.color===c),them=ps.filter(p=>p.color===d)
 const lines=[]
 if(b.isCheckmate())return side(c)+' chiếu hết. Vua đối phương không còn cách chạy, chắn đường chiếu hay bắt quân đang chiếu.'
 if(b.isStalemate())return 'Hết nước đi. Vua đối phương không bị chiếu nhưng bên đó không còn nước hợp lệ, nên ván đấu hòa.'
 if(a.isCheck())lines.push(m.piece==='k'?'Vua thoát khỏi đường chiếu.':m.captured?'Nước bắt quân này giải được thế chiếu.':'Quân này chắn đường chiếu, giúp vua an toàn ở lượt này.')
 if(m.isKingsideCastle()||m.isQueensideCastle())return 'Vua rời trung tâm, xe chuyển tới '+(m.isKingsideCastle()?'f':'d')+m.to[1]+'. Hãy giữ hàng tốt trước mặt vua để hạn chế đường tấn công.'+(b.isCheck()?' Xe cũng đang chiếu.':'')
 if(m.captured)lines.push('Bắt '+names[m.captured]+(m.isEnPassant()?' qua đường':'')+' ('+cost[m.captured]+' điểm quân).'+(b.moves({verbose:true}).some(x=>x.to===m.to&&x.captured)?' Đối thủ có thể bắt lại ngay trên '+m.to+'.':''))
 if(m.promotion)lines.push('Tốt tới hàng cuối và phong thành '+names[m.promotion]+'.')
 const hits=them.filter(p=>b.attackers(p.square,c).includes(m.to)).sort((x,y)=>cost[y.type]-cost[x.type])
 const major=hits.filter(p=>p.type!=='p')
 if(major.length>=2)lines.push('Tấn công đôi vào '+major.slice(0,2).map(loc).join(' và ')+'. Đối thủ cần tìm cách cứu cả hai quân.')
 else if(b.isCheck())lines.push('Chiếu vua trên '+them.find(p=>p.type==='k').square+', buộc '+side(d)+' phải giải chiếu ngay.')
 else if(hits.length)lines.push('Gây áp lực lên '+hits.slice(0,2).map(loc).join(' và ')+'.')
 const guards=us.filter(p=>p.square!==m.to&&p.type!=='k'&&b.isAttacked(p.square,d)&&!a.isAttacked(p.square,c)&&b.isAttacked(p.square,c))
 if(guards.length)lines.push('Bảo vệ thêm cho '+loc(guards[0])+' đang bị tấn công.')
 if(a.isAttacked(m.from,d)&&!b.isAttacked(m.to,d)&&m.piece!=='k')lines.push('Rời ô '+m.from+' đang bị '+loc({...a.get(a.attackers(m.from,d)[0]),square:a.attackers(m.from,d)[0]})+' nhắm tới.')
 const control=center.filter(s=>b.attackers(s,c).includes(m.to)&&!a.attackers(s,c).includes(m.from))
 const home=c==='w'?'1':'8'
 if('nb'.includes(m.piece)&&m.from[1]===home&&m.to[1]!==home&&Number(m.before.split(' ')[5])<12)lines.push('Đưa '+names[m.piece]+' ra khỏi hàng cuối'+(control.length?', kiểm soát '+control.join(', '):', tạo khoảng trống để các quân khác phối hợp')+'.')
 else if(center.includes(m.to))lines.push('Chiếm ô trung tâm '+m.to+(control.length?' và kiểm soát '+control.join(', '):'')+', hạn chế không gian của đối thủ.')
 else if(control.length)lines.push('Từ '+m.to+', '+names[m.piece]+' kiểm soát thêm '+control.join(', ')+' ở trung tâm.')
 if(m.piece==='p'&&['d','e'].includes(m.from[0])&&m.from[1]===(c==='w'?'2':'7')){
  const bishop=(m.from[0]==='d'?'c':'f')+home
  if(b.get(bishop)?.type==='b'&&b.attackers(m.from,c).includes(bishop))lines.push('Mở đường chéo cho tượng '+bishop+' ra trận.')
 }
 if(!lines.length){
  const cover=us.filter(p=>p.square!==m.to&&b.attackers(p.square,c).includes(m.to)&&!a.attackers(p.square,c).includes(m.from))
  const scope=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(1+Math.floor(i/8))).filter(s=>b.attackers(s,c).includes(m.to)&&!a.attackers(s,c).includes(m.from))
  if(cover.length)lines.push('Từ '+m.to+', '+names[m.piece]+' hỗ trợ '+cover.slice(0,2).map(loc).join(' và ')+'.')
  else if(scope.length)lines.push('Từ '+m.to+', '+names[m.piece]+' khống chế thêm '+(scope.length>1?'các ô ':'ô ')+scope.slice(0,4).join(', ')+'.')
  else lines.push('Nước điều quân này thay đổi vị trí của '+names[m.piece]+'. Hãy kiểm tra phản ứng cụ thể của đối phương trong biến bên dưới.')
 }
 return lines.slice(0,3).join(' ')
}
export function sequence(fen,line=[]){
 const b=new Chess(fen),moves=[]
 for(const s of line.slice(0,8)){
  const m=play(b,s);if(!m)break
  moves.push(m);if(b.isGameOver())break
 }
 return moves
}
export function risks(m,reply,detailsOnly=false){
 const b=new Chess(m.after),c=m.color,d=other(c)
 if(b.isGameOver())return ''
 const pv=sequence(m.after,reply?.line)
 const captures=b.moves({verbose:true}).filter(x=>x.captured).sort((x,y)=>cost[y.captured]-cost[x.captured])
 const loose=captures.find(x=>!new Chess(x.after).moves({verbose:true}).some(y=>y.captured&&y.to===x.to))
 const r=pv[0],s=[]
 if(r&&reply.mate>0)s.push(side(d)+' có đường chiếu hết trong '+reply.mate+' nước, bắt đầu bằng '+r.san+'.')
 else if(r&&!detailsOnly){
  s.push(side(d)+' có thể đáp '+r.san+' ('+label(r).toLowerCase()+'). '+explain(r))
 }
 if(loose&&(!r||uci(loose)!==uci(r))&&!(reply?.mate>0)){
  const sq=loose.isEnPassant()?loose.to[0]+loose.from[1]:loose.to
  s.push('Coi chừng '+loose.san+' bắt '+names[loose.captured]+' ở '+sq+'. '+side(c)+' không thể bắt lại ngay trên '+loose.to+'.')
 }else if(!loose&&!b.isCheck()&&m.piece==='q'&&Number(m.before.split(' ')[5])<=6){
  s.push('Hậu ra sớm có thể bị đuổi. Nếu phải đi hậu nhiều lần, bạn sẽ chậm đưa mã và tượng vào cuộc.')
 }else if(!loose&&m.piece==='k'&&!m.isKingsideCastle()&&!m.isQueensideCastle()&&(c==='w'?/[KQ]/:/[kq]/).test(m.before.split(' ')[2])){
  s.push('Sau khi vua di chuyển, '+side(c)+' mất quyền nhập thành.')
 }
 if(pv[1]&& !pv[0].san.includes('#'))s.push(side(c)+' có thể đi '+label(pv[1]).toLowerCase()+'. '+explain(pv[1]).split('. ')[0].replace(/\.$/,'')+'.')
 if(pv.length>=3 && !reply?.mate){
  const gain=pv.reduce((n,x)=>n+(x.color===c?1:-1)*((cost[x.captured]||0)+(x.promotion?cost[x.promotion]-1:0)),(cost[m.captured]||0)+(m.promotion?cost[m.promotion]-1:0))
  if(gain<=-2)s.push('Cuối biến minh họa, '+side(c)+' giảm ròng '+(-gain)+' điểm vật chất so với trước nước này. Đây chỉ là kết quả của biến đang xem.')
 }
 return s.join(detailsOnly?'\n':' ')
}
export function verdict(m,best,reply,end){
 if(m.san.includes('#'))return ['Chiếu hết','good']
 if(end)return ['Kết thúc','']
 if(!best||!reply)return ['Đang phân tích','']
 if(best.line[0]===uci(m))return ['Lựa chọn số 1','good']
 if(best.value==null||reply.value==null)return ['Đã phân tích','']
 if(reply.mate>0&&!(best.mate<0))return ['Để lộ đòn chiếu hết','bad']
 if(best.mate>0&&!(reply.mate<0))return ['Bỏ lỡ chiếu hết','bad']
 const diff=best.value+reply.value
 return diff>=200?['Sai lầm lớn','bad']:diff>=90?['Có rủi ro','warn']:diff>=45?['Chưa tối ưu','warn']:['Nước tốt','good']
}
