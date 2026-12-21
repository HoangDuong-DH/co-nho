import {analyzePlan,explainPlan,planScore,reviewPosition} from './planReview.mjs'
import {explain,label,side} from './coach.mjs'
import {ArrowLeft,Bot,ChevronLeft,ChevronRight,GraduationCap,RotateCcw,ScanEye,ShieldCheck,TriangleAlert,Undo2} from 'lucide'

const $=s=>document.querySelector(s)
const verdicts={
 match:'Trùng lựa chọn đầu',close:'Gần tương đương',unclear:'Chưa rõ chênh lệch',
 mate:'Bỏ sót chiếu hết',escape:'Có thể tránh chiếu hết',faster:'Có cách chiếu hết nhanh hơn',
 next:'Đáp trả tiếp theo',engine:'Máy đã đáp'
}
const verdict=r=>r.verdict==='mate'&&!r.usMove?'Có thể chiếu hết':r.verdict==='escape'&&r.usMove?'Để lộ chiếu hết':
 verdicts[r.verdict]||(r.usMove?'Có nước tốt hơn':'Phản đòn mạnh hơn')

export function createPlanCoach({engine,btn,icon,esc,render,getPlan,isMini,isHidden}){
 function select(plan,i,choice,offset=1){
  const job=plan.review,row=job.report.rows[i]
  job.i=i
  job.choice=choice||(!row.m||!row.usMove&&row.problem?'best':'drawn')
  job.board=reviewPosition(plan,row,job.choice,offset)
 }
 async function start(plan,us){
  if(!plan.index||plan.replyPending)return
  const job=plan.review={pending:true,done:0,total:plan.index+1,sheet:true}
  const current=()=>getPlan()===plan&&plan.review===job
  render()
  try{
   job.report=await analyzePlan(plan,us,engine,done=>{
    if(!current())return
    job.done=done
    const bar=$('#planProgress')
    if(bar){bar.value=done;$('#planCount').textContent=done+' / '+job.total}
   })
   if(!current())return
   select(plan,job.report.focus)
  }catch(e){
   if(!current())return
   job.error=e.name==='AbortError'?'Đã tạm dừng khi ẩn cửa sổ.':e.message||'Stockfish chưa phản hồi.'
  }
  job.pending=false
  if(!isHidden())render()
 }
 function close(plan){
  const busy=plan.review?.pending
  plan.review=null
  if(busy)engine.cancel()
  render()
 }
 function action(plan,a,us){
  const job=plan.review,[key,val]=a.split('-')
  if(a==='plancheck'&&!job?.pending){start(plan,us);return}
  if(!job)return
  if(a==='planback'||a==='planexit'||a==='plan'){close(plan);return}
  if(a==='flip'){plan.flipped=!plan.flipped;render();return}
  if(!job.board)return
  const row=job.report.rows[job.i]
  if(key==='reviewply'){
   select(plan,Number(val));job.sheet=true
  }else if(a==='reviewavoid'||a==='reviewreply'){
   select(plan,job.i+(a==='reviewavoid'?-1:1),'best');job.sheet=true
  }else if(a==='planretry'){
   plan.seek(row.i);close(plan);return
  }else if(a==='plansheet')job.sheet=!job.sheet
  else if(a==='reviewbest'||a==='reviewdrawn'||a==='reviewdefend'){
   select(plan,job.i,a==='reviewdrawn'?'drawn':'best',a==='reviewdefend'?2:1)
   if(isMini())job.sheet=false
  }else if(a==='planprev'||a==='plannext'||a==='reviewbase'){
   const offset=a==='reviewbase'?0:job.board.offset+(a==='planprev'?-1:1)
   select(plan,job.i,job.choice,offset)
  }else return
  render()
 }
 function reportHtml(job){
  const {report:r,i,choice}=job,row=r.rows[i],{m,usMove,best,line,score,problem}=row
  const detail=explainPlan(r,row)
  const summary=[r.missed?r.missed+' phản đòn bị bỏ sót':'',r.mistakes?r.mistakes+' nước của bạn cần xem lại':''].filter(Boolean).join(' · ')
  const headline=summary||(r.rows.some(x=>x.verdict==='unclear')?'Có nước cần kiểm tra thêm':'Chưa thấy sai sót đáng kể')
  const chips=r.rows.map(x=>{
   const title=x.m?'Bước '+(x.i+1)+' · '+x.m.san+' · '+verdict(x):'Nước đáp tiếp theo'
   return btn('reviewply-'+x.i,title,x.problem?TriangleAlert:x.m?.engineReply?Bot:null,x.m?(x.i+1)+' · '+x.m.san:'Đáp tiếp',
    'reviewChip'+(x.problem?' risk':'')+(x.i===i?' picked':''))
  }).join('')
  const single=row.verdict==='match'||row.verdict==='engine'
  const compare=(kind,heading,move,value)=>btn('review'+kind,heading+' · '+move.san,null,
   '<span><small>'+heading+'</small><strong>'+label(move)+'</strong></span><span><small>'+move.san+'</small><b>'+planScore(value,r.us)+'</b></span>',
   'reviewChoice'+(choice===kind||single?' picked':''))
  const first=line[0]
  const who=(usMove?'Bạn':'Đối thủ')+' · '+side(first.color)
  const expected=m?compare('drawn',usMove?'Bạn đi':m.engineReply?'Stockfish đã đi':'Bạn dự tính',m,score):''
  const alternative=single?'':compare('best',!m?'Stockfish dự kiến':problem?(usMove?'HLV đề xuất':'Phản đòn mạnh hơn'):'Stockfish ưu tiên',first,best)
  const defense=detail.defense
  return '<div class="reviewSummary '+(summary?'warn':'good')+'">'+headline+'</div>'+
   '<div class="reviewSteps">'+chips+'</div>'+
   '<div class="reviewHeading"><span>'+who+'</span><b class="'+(problem?'warn':'')+'">'+verdict(row)+'</b></div>'+
   expected+alternative+'<small class="scoreHelp">Điểm dương có lợi cho bạn · '+side(r.us)+'. Chọn nước để xem trên bàn.</small>'+
   '<section class="reviewReason"><h4>Vì sao?</h4>'+detail.text.map(s=>'<p>'+esc(s)+'</p>').join('')+'</section>'+
   (defense?'<div class="reviewDefense">'+btn('reviewdefend','Xem cách đáp · '+defense.san,ShieldCheck,
    'Cách đỡ · '+label(defense),'link')+'<p>'+explain(defense)+'</p></div>':'')+
   (usMove&&problem&&r.rows[i+1]?btn('reviewreply','Xem phản đòn sau nước bạn vẽ',ScanEye,'Xem phản đòn sau '+m.san,'wide'):'')+
   (detail.avoid?btn('reviewavoid','Xem nước trước của bạn',Undo2,
    'Xem cách tránh ở bước '+(detail.avoid.i+1),'wide'):'')+
   '<small>Stockfish ước tính trong thời gian ngắn. Các nước tiếp theo là một phương án minh họa.</small>'
 }
 function show(plan){
  const job=plan.review,mini=isMini(),b=job.board
  const panel=$('#content'),tools=$('#tools'),foot=$('#foot')
  document.body.classList.toggle('planSheet',mini&&job.sheet)
  const back=btn('planback','Trở lại chuỗi đã vẽ (Esc)',ArrowLeft,'Về chuỗi','primary')
  $('#tabs').innerHTML='<div class="planTitle">'+icon(GraduationCap,18)+' HLV phân tích <small>'+plan.index+' nước</small></div>'
  if(!b){
   panel.innerHTML=job.pending?
    '<div class="planNote" role="status"><strong>Đang kiểm tra từng thế cờ…</strong><progress id="planProgress" max="'+job.total+'" value="'+job.done+'"></progress><small>Stockfish · <span id="planCount">'+job.done+' / '+job.total+'</span> vị trí</small></div>':
    '<p>'+esc(job.error)+'</p>'+btn('plancheck','Thử phân tích lại',RotateCcw,'Thử lại','wide')
   foot.innerHTML=''
   tools.innerHTML=job.pending?btn('planback','Dừng phân tích',ArrowLeft,'Dừng và về chuỗi') : back
   return
  }
  const prev=btn('planprev','Xem nước trước',ChevronLeft,mini?'':'Trước','',!b.offset)
  const next=btn('plannext','Xem nước sau',ChevronRight,mini?'':'Sau','',b.offset===b.limit)
  const toggle=btn('plansheet','Chuyển giữa báo cáo và bàn thử',job.sheet?ScanEye:GraduationCap,job.sheet?'Xem bàn':'HLV')
  tools.innerHTML=mini?(job.sheet?toggle+back:prev+next+toggle+back):
   btn('reviewbase','Trở về trước nước đang phân tích',RotateCcw,'Đầu biến','',!b.offset)+prev+next+back
  const previous=panel.dataset.reviewKey
  const key=job.i+'-'+job.choice
  const scroll=previous===key?panel.scrollTop:0
  panel.innerHTML=reportHtml(job)
  panel.dataset.reviewKey=key
  panel.scrollTop=scroll
  const active=panel.querySelector('.reviewChip.picked')
  if(active)active.parentNode.scrollLeft=active.offsetLeft-active.parentNode.clientWidth/2+active.offsetWidth/2
  const lineName=job.choice==='drawn'?'Chuỗi thử':'Stockfish'
  foot.innerHTML='<div class="reviewCaption"><small>'+lineName+' · '+b.offset+'/'+b.limit+'</small><strong>'+
   (b.last?b.last.san:'Thế trước nước này')+'</strong></div>'+btn('planretry','Về ngay trước bước này để vẽ phương án khác',Undo2,'Thử từ đây')
 }
 return {action,show}
}
