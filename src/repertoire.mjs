import {Chess} from 'chess.js'
import {uci,play} from './engine.mjs'
import {openingPlan} from './openings.mjs'
import {isProblem} from './recap.mjs'

// A transposition is only identical if the side to move, castling rights
// and legal en passant target are identical as well.
export const position=fen=>fen.split(' ',4).join(' ')
const initial=position(new Chess().fen())
export const BASE='e4 c6'
export const phases=['Khai cuộc','Trung cuộc','Tàn cuộc']
const within=(key,root)=>key===root||key.startsWith(root+' ')

// Run once at build time. Keep the opening graph out of the phone's game loop.
export function indexBook(book){
 const nodes={},seen=new Map([['',initial]])
 for(const line of Object.keys(book)){
  let key='',pos=initial
  for(const san of line.split(' ')){
   const next=key?key+' '+san:san
   const node=nodes[pos]??={key,next:{}}
   if(!seen.has(next)){
    const move=new Chess(pos+' 0 1').move(san,{strict:true})
    seen.set(next,position(move.after))
    node.next[san]??=[uci(move),0]
   }
   node.next[san][1]++
   key=next
   pos=seen.get(key)
  }
  const node=nodes[pos]??={key,next:{}}
  node.name??=key
 }
 return nodes
}

export function readLine(text){
 if(typeof text!=='string'||text.length>520)throw Error('Nhập tối đa 40 lượt đi.')
 const words=text.replace(/\d+\.(?:\.\.)?/g,' ').trim().split(/\s+/).filter(Boolean)
 if(!words.length||words.length>40)throw Error('Nhập từ 1 đến 40 lượt đi bằng ký hiệu cờ vua.')
 const g=new Chess(),moves=[]
 for(const s of words){
  try{
   if(g.isGameOver()||!/^[a-hKQRBNO0][a-h1-8KQRBNO0x=+#-]*$/.test(s))throw Error()
   moves.push(g.move(s.replaceAll('0','O')))
  }catch{throw Error('Lượt '+(moves.length+1)+' không hợp lệ. Kiểm tra lại “'+s+'”.')}
 }
 return {key:moves.map(m=>m.san).join(' '),moves}
}
export function validSystem(input){
 if(!input)return null
 try{
  const root=readLine(input.root).key,focus=input.focus?readLine(input.focus).key:''
  if(focus&&!within(focus,root))return null
  return {root,focus}
 }catch{return null}
}
export function savedSystems(input){
 if(!Array.isArray(input))return []
 const seen=new Set(),out=[]
 for(const item of input.slice(0,64)){
  const spec=validSystem(item),color=item?.color
  if(!spec||!['w','b'].includes(color))continue
  const id=[color,spec.root,spec.focus].join('|')
  if(!seen.has(id)){out.push({...spec,color});seen.add(id)}
 }
 return out.slice(0,24)
}
export const notation=key=>key.split(' ').map((m,i)=>i%2?m:((i/2+1)+'. '+m)).join(' ')
const caro=[
 ['d4 d5 e5','Tiến tốt · Advance'],
 ['d4 d5 exd5 cxd5 c4','Tấn công Panov'],
 ['d4 d5 exd5','Đổi tốt · Exchange'],
 ['d4 d5 Nc3','Mã lên c3'],
 ['d4 d5 Nd2 dxe4 Nxe4 Bf5','Cổ điển · Classical'],
 ['d4 d5 Nd2','Mã lên d2'],
 ['d4 d5 f3','Fantasy · f3'],
 ['Nc3 d5 Nf3','Hai mã'],
 ['c4','Panov sớm'],
 ['d3','Breyer']
].map(([s,name])=>[BASE+' '+s,name])
export function branchName(key,book){
 if(!key)return ''
 const match=caro.find(([k])=>within(key,k))
 if(match)return match[1]
 const name=book[key]?.[1]
 return name?.split(': ').pop().split(',')[0]||notation(key)
}
export function branches(root,book){
 const choices=Object.keys(book).filter(k=>k!==root&&within(k,root))
 if(root!==BASE)return choices
 const preferred=caro.map(([k])=>k)
 return [...preferred,...choices.filter(k=>!preferred.includes(k))]
}

export function phase(fen,ply){
 const pieces=fen.split(' ')[0].toLowerCase().replace(/[^qrbn]/g,'')
 const material=[...pieces].reduce((sum,p)=>sum+({q:9,r:5,b:3,n:3})[p],0)
 if(material<=20||material<=26&&!pieces.includes('q'))return 2
 return ply<20&&material>=42?0:1
}

// Use actual structures, not the name of a variation that may be long gone.
export function planFor(g,color,ply,entry){
 const stage=phase(g.fen(),ply),black=color==='b',board=g.board().flat().filter(Boolean)
 const has=(sq,c,type='p')=>g.get(sq)?.type===type&&g.get(sq).color===c
 const mine=board.filter(p=>p.color===color)
 if(g.isGameOver())return ''
 if(g.turn()===color&&g.isCheck())return 'Vua đang bị chiếu. So sánh bắt quân chiếu, che đường chiếu và chạy vua trước khi tính kế hoạch dài hạn.'
 if(stage===2){
  const passed=board.filter(p=>p.type==='p'&&!board.some(q=>q.type==='p'&&q.color!==p.color&&Math.abs(q.square.charCodeAt(0)-p.square.charCodeAt(0))<=1&&(q.square[1]-p.square[1])*(p.color==='w'?1:-1)>0))
  const urgent=passed.sort((a,b)=>(a.color==='w'?8-a.square[1]:a.square[1]-1)-(b.color==='w'?8-b.square[1]:b.square[1]-1)).find(p=>p.color!==color)
  if(urgent)return 'Tốt '+urgent.square+' của đối thủ đã thông. Đếm số nhịp đến ô phong cấp và xem vua hoặc xe có chặn kịp không.'
  if(passed.length)return 'Tốt '+passed[0].square+' của bạn đã thông. Xem vua có thể hộ tống nó trước khi đẩy không.'
  if(!mine.some(p=>p.type==='p'))return 'Xem vua đối thủ còn những ô thoát nào. Nếu đang hơn quân, thu hẹp vùng di chuyển của vua và tránh hòa do hết nước.'
  return 'Tìm cánh có thể tạo tốt thông. Tính đường vua tới điểm tranh chấp trước khi đổi tốt.'
 }
 const pawn=(sq,c)=>has(sq,c)
 const isolated=board.find(p=>p.type==='p'&&'de'.includes(p.square[0])&&!board.some(q=>q.type==='p'&&q.color===p.color&&Math.abs(q.square.charCodeAt(0)-p.square.charCodeAt(0))===1))
 if(isolated){
  const sq=isolated.square
  return isolated.color===color?'Tốt '+sq+' của bạn bị cô lập. Hãy tận dụng các cột mở và cân nhắc đẩy tốt khi có quân hỗ trợ, trước khi đổi nhiều quân.':'Tốt '+sq+' của đối thủ thiếu tốt cột bên bảo vệ. Kiểm soát ô ngay trước nó rồi mới tăng áp lực lên tốt.'
 }
 if(pawn('e5','w')&&pawn('d4','w')&&pawn('d5','b')){
  if(!black)return 'Tốt e5 cho bạn không gian nhưng dựa vào d4. Kiểm tra sức ép lên d4 trước khi đưa thêm quân sang cánh vua.'
  if(pawn('c5','b'))return 'Tốt c5 đang công kích chân chuỗi d4. Đếm quân bảo vệ d4 và xem đổi tốt có giúp Trắng mở đường cho quân không.'
  if(has('c8','b','b')&&pawn('e7','b')&&!g.get('d7'))return 'Tốt d4 đỡ e5. Cân nhắc gây sức ép lên d4 và tìm đường cho tượng c8 trước khi khép đường chéo bằng tốt e.'
  return 'Chuỗi d4–e5 hạn chế không gian của bạn. Tìm cách gây áp lực lên chân chuỗi d4, đồng thời giữ an toàn cho vua.'
 }
 if(pawn('c6','b')&&pawn('e4','w')&&pawn('d5','b')){
  if(has('c3','w','n')&&has('f3','w','n')&&pawn('d2','w'))return black?'Trắng phát triển cả hai mã trước khi đẩy tốt d. Xem đổi tốt e4 có giúp mã Trắng vào trung tâm với nhịp hay không.':'Hai mã đã ra trận nhưng tốt d vẫn ở nhà. So sánh giữ e4 với việc mở đường cho tượng c1 và lấy thêm không gian.'
  if(pawn('f3','w'))return black?'Trắng dùng f3 giữ e4 nhưng để hở đường chéo tới vua. Tính xem mở trung tâm có lợi cho bên phát triển nhanh hơn không.':'Tốt f3 giữ e4 nhưng chiếm ô phát triển mã và làm yếu đường chéo tới vua. Chuẩn bị nơi an toàn cho vua.'
  return black?'Tốt d5 đang hỏi ý định tốt e4. So sánh giữ sức ép với đổi tốt, nhất là quân nào sẽ tái chiếm e4.':'Tốt e4 đang chịu sức ép từ d5. So sánh đẩy, đổi hoặc bảo vệ bằng quân nhẹ. Mỗi cách tạo một cấu trúc khác.'
 }
 if(pawn('c6','b')&&pawn('d7','b')&&pawn('e4','w')&&stage===0)return black?'Tốt c6 hỗ trợ bước tiến của tốt d. Hãy xem Trắng sẽ giữ, đẩy hay đổi tốt e4 khi trung tâm bị thách thức.':'Đen chuẩn bị tranh trung tâm bằng tốt d. Hãy xác định cách giữ e4 và chừa đường phát triển cho hai mã.'
 if(pawn('d4','w')&&pawn('d5','b')&&!board.some(p=>p.type==='p'&&(p.color==='b'?p.square[0]==='c':p.square[0]==='e'))){
  if(pawn('c4','w'))return black?'Tốt c4 gây sức ép lên d5. Nếu đổi tốt, xem d4 có trở thành tốt cô lập và bạn có thể chặn nó ở d5 không.':'Tốt c4 thách thức d5. Trước khi đổi, tính xem hoạt động của quân nhẹ có bù được nguy cơ tốt d4 bị cô lập không.'
  return black?'Cột c không còn tốt Đen. Xem xe có đường gây sức ép lên cột này không, đồng thời để ý khả năng Trắng dùng cột e.':'Cột e không còn tốt Trắng. Tìm cách dùng xe gây sức ép trên cột e và xem Đen có thể phản công trên cột c không.'
 }
 if(pawn('c6','b')&&has('e4','w','n')&&pawn('d4','w')&&stage===0)return black?'Mã Trắng ở e4 chiếm trung tâm. So sánh đuổi mã bằng một nước phát triển với củng cố vị trí và chuẩn bị nhập thành.':'Mã e4 có thể bị đuổi bằng một nước phát triển. Tìm ô rút vừa an toàn vừa giữ sức ép lên cánh vua.'
 if(stage===0&&entry){
  const guide=openingPlan(entry.name,entry.key.split(' '))
  const idea=guide[black?'black':'white']||guide.goal
  if(idea)return 'Ý đồ ban đầu · '+idea
 }
 const rank=black?'8':'1'
 const waiting=mine.filter(p=>p.square[1]===rank&&'nb'.includes(p.type))
 if(waiting.length&&stage===0)return 'Xem lại quân nhẹ ở '+waiting.map(p=>p.square).join(', ')+'. Quân nào có thể vừa ra trận vừa tác động vào trung tâm?'
 if(has('e'+rank,color,'k')&&Object.values(g.getCastlingRights(color)).some(Boolean))return 'Vua còn ở giữa. Trước khi mở cột, kiểm tra đường nhập thành và các nước chiếu của đối thủ.'
 const open='abcdefgh'.split('').filter(file=>!board.some(p=>p.type==='p'&&p.square[0]===file))
 if(mine.some(p=>p.type==='r')&&open.length)return 'Cột '+open.join(', ')+' không còn tốt. Xem xe của bạn có thể chiếm cột và đi vào hàng ngang nào mà không bị đuổi.'
 return 'Tìm quân kém hoạt động nhất. Trước khi đổi quân hoặc đẩy tốt, tính nước chiếu, bắt quân và đe dọa mạnh nhất của đối thủ.'
}

// Rebuild named positions and replies from the played moves. Never trust
// branch labels, move quality or precomputed plans in imported games.
export function createSystem(book,index){
 const cache=new Map()
 function route(key){
  if(!cache.has(key)){
   const {moves}=readLine(key)
   if(cache.size>80)cache.clear()
   cache.set(key,{positions:[initial,...moves.map(m=>position(m.after))],moves})
  }
  return cache.get(key)
 }
 const name=key=>book[key]?.[1]||caro.find(([k])=>k===key)?.[1]||notation(key)
 const id=pos=>index[pos]?.key??pos
 function inspect(spec,history){
  const line=route(spec.focus||spec.root),root=route(spec.root)
  const positions=[initial,...history.map(m=>position(m.after))]
  const now=positions.at(-1),node=index[now],at=line.positions.lastIndexOf(now)
  const reached=positions.includes(root.positions.at(-1))
  const met=positions.includes(line.positions.at(-1))
  const expected=met?null:line.moves[at]
  const onBook=!!node&&(met||reached||!!expected)
  let key='',branch='',transposed=false
  for(let i=1;i<positions.length;i++){
   const match=index[positions[i]]?.name
   if(!match)continue
   const played=history.slice(0,i).map(m=>m.san).join(' ')
   key=book[played]?played:match
   transposed=key!==played
   if(within(key,spec.root)&&key!==spec.root)branch=key
  }
  const entry=key?{name:name(key),key}:null
  return {node,at,now,expected,reached,met,onBook,transposed,entry,branch,
   trace:positions.slice(0,41).map(id)}
 }
 function record(spec,history){
  const {reached,met,branch,trace}=inspect(spec,history)
  return {...spec,reached,met,branch,trace}
 }
 function previous(spec,color,records){
  const rootId=id(route(spec.root).positions.at(-1))
  return records.filter(r=>r.player===color&&r.system&&(r.system.root===spec.root||r.system.trace.includes(rootId)))
   .sort((a,b)=>b.endedAt-a.endedAt)
 }
 function reply(spec,history,past,rand=Math.random){
  const {expected,node,onBook,now}=inspect(spec,history)
  if(expected)return uci(expected)
  if(!onBook||!node)return null
  const options=Object.values(node.next)
  if(!options.length)return null
  // Practice the opponent's replies that led to errors or have seldom
  // been faced. Count only decisions the student has actually played.
  const played=[]
  for(const row of past){
   const i=row.system.trace.indexOf(id(now))
   if(i<0||!row.own[i+1])continue
   const problems=row.progress?.study?.errors||[]
   played.push({move:row.moves[i],weak:problems.some(n=>n>i&&n<=i+6)})
   if(played.length>=24)break
  }
  const weights=options.map(([move,count])=>{
   const seen=played.filter(p=>p.move===move)
   const weak=seen.slice(0,3).filter(p=>p.weak).length
   const variation=played[0]?.move===move&&options.length>1?0:1
   return variation*Math.sqrt(count)*(1+weak*2)/(1+seen.length)
  })
  let n=rand()*weights.reduce((a,b)=>a+b,0)
  for(let i=0;i<weights.length;i++)if((n-=weights[i])<0)return options[i][0]
  return options.at(-1)[0]
 }
 function trends(spec,past){
  const target=id(route(spec.focus||spec.root).positions.at(-1))
  const actual=past.filter(r=>r.system.trace.includes(target))
  const complete=actual.filter(r=>r.outcome!=='unfinished')
  const analyzed=actual.filter(r=>r.progress?.study&&Number.isFinite(r.progress.score))
  const groups=new Map(),repeat=new Map(),patterns=new Map()
  const byStage=phases.map(()=>[0,0])
  for(const r of actual){
   const label=branchName(r.system.branch,book)||'Chưa tách nhánh'
   if(!groups.has(label))groups.set(label,{name:label,played:0,games:0,mistakes:0})
   const row=groups.get(label)
   row.played++
   const study=r.progress?.study
   if(!study)continue
   row.games++
   if(study.errors.some(i=>i<20))row.mistakes++
   study.stages.forEach(([e,n],i)=>{byStage[i][0]+=e;byStage[i][1]+=n})
   for(const topic of new Set(study.topics||[]))patterns.set(topic,(patterns.get(topic)||0)+1)
   const seen=new Set()
   for(const fault of study.faults){
    if(seen.has(fault.id))continue
    seen.add(fault.id)
    const hit=repeat.get(fault.id)||{...fault,count:0}
    hit.count++;repeat.set(fault.id,hit)
   }
  }
  const repeated=[...repeat.values()].sort((a,b)=>b.count-a.count).find(x=>x.count>1)
  const mean=arr=>arr.length?arr.reduce((sum,r)=>sum+r.progress.score,0)/arr.length:null
  const recent=analyzed.slice(0,5),prior=analyzed.slice(5,10)
  const pattern=[...patterns.entries()].sort((a,b)=>b[1]-a[1]).find(([,n])=>n>=2)
  return {actual,complete,analyzed,byStage,repeated,pattern,groups:[...groups.values()],recent:mean(recent),prior:mean(prior)}
 }
 return {inspect,name,record,previous,reply,trends}
}

export const lessonsByTopic={
 mate:['bỏ lọt đòn chiếu hết','Soát mọi nước chiếu của đối thủ và đếm ô thoát của vua trước khi tấn công.'],
 missed:['bỏ lỡ đường chiếu hết','Trước khi đổi quân, thử tính liên tiếp các nước chiếu ép vua đối thủ.'],
 exposed:['đối thủ có thể bắt quân vừa đi','Trước khi thả quân vào ô đích, kiểm tra bên nào bắt lại sau cùng.'],
 check:['đối thủ có nước chiếu mạnh','Tính nước chiếu buộc bạn phải đáp trước khi theo đuổi kế hoạch riêng.'],
 capture:['đối thủ có nước bắt quân mạnh','Sau khi nhấc một quân, xem ô nào vừa mất bảo vệ. Tính cả nước bắt quân trung gian.']
}
function topicOf({m,pre,post}){
 if(post.mate&&(post.mate>0)!==(m.color==='w'))return 'mate'
 if(pre.mate&&(pre.mate>0)===(m.color==='w')&&!post.mate)return 'missed'
 const reply=play(new Chess(m.after),post.line?.[0])
 if(reply?.san.endsWith('#'))return 'mate'
 if(reply?.captured&&reply.to===m.to)return 'exposed'
 if(reply?.san.endsWith('+'))return 'check'
 if(reply?.captured)return 'capture'
}
export function studyMetrics(scores,color){
 const stages=phases.map(()=>[0,0]),errors=[],faults=[],topics=[]
 for(const row of scores[color].moves){
  const {i,m,rating}=row,stage=phase(m.before,i)
  stages[stage][1]++
  if(!isProblem(rating))continue
  stages[stage][0]++;errors.push(i)
  const theme=topicOf(row)
  if(theme)topics.push(theme)
  faults.push({id:position(m.before)+' '+uci(m),san:m.san,i,theme})
 }
 return {stages,errors,faults,topics}
}
