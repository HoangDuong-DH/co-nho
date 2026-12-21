import {Route,ChevronRight,Shuffle,BookMarked,Play,Check,ArrowLeft,RotateCcw} from 'lucide'
import {BASE,branches,branchName,readLine,notation,savedSystems,phase,phases,planFor,studyMetrics,lessonsByTopic} from './repertoire.mjs'
import {side,danger,explain} from './coach.mjs'
import {levels} from './engine.mjs'
import {moveNumber,matchReason,isProblem} from './recap.mjs'
import {grade} from './feedback.mjs'

const $=s=>document.querySelector(s)
const percent=n=>n.toFixed(1).replace('.',',')+'%'
const prettyStages=stages=>stages.map(([e,n],i)=>n?phases[i]+' '+e+'/'+n:'').filter(Boolean).join(' · ')
const same=(a,b)=>a.root===b.root&&a.focus===b.focus&&a.color===b.color

export function systemCoach({book,systems,catalogue,cleanSearch,btn,icon,disc,esc,modal,toast,load,live,start,mix}){
 let draft,records=[],options=[],choices=[],stored=[],matches=[],failed=false
 try{stored=savedSystems(JSON.parse(localStorage.getItem('systems')))}catch{}
 function remember(items){
  stored=savedSystems(items)
  try{localStorage.setItem('systems',JSON.stringify(stored))}catch{toast('Không lưu được danh sách hệ trên thiết bị này.')}
 }
 const active=()=>stored.some(s=>same(s,draft))
 const recent=()=>systems.previous(draft,draft.color,records)
 const field=(id,label,html)=>'<label class="pathField"><span>'+label+'</span><select id="'+id+'">'+html+'</select></label>'
 const option=(text,i,current)=>'<option value="'+i+'" '+(current?'selected':'')+'>'+esc(text)+'</option>'
 const shorten=(t,n=48)=>t.length<=n?t:t.slice(0,n-1)+'…'
 async function open(spec){
  const {system,color,level}=live()
  const base=spec||(system?{...system,color}:stored[0])||{root:BASE,focus:'',color:'b'}
  draft={...base,level}
  modal('Luyện theo hệ','<small id="pathWait">Đang đọc lịch sử trên máy…</small>')
  const wait=$('#pathWait')
  failed=false
  try{records=await load()}catch{records=[];failed=true}
  if(wait===$('#pathWait')&&$('dialog').open)setup()
 }
 function stats(){
  if(failed)return '<p>Chưa đọc được lịch sử. Bạn vẫn có thể chơi.</p>'
  const s=systems.trends(draft,recent())
  if(!s.actual.length)return '<small>Chưa có ván vào '+(draft.focus?'nhánh':'hệ')+' này khi bạn cầm '+side(draft.color)+'.</small>'
  const n=s.complete.length,f=s.repeated
  const topic=s.pattern&&lessonsByTopic[s.pattern[0]]
  const reminder=topic?'<p><b>HLV · '+s.pattern[1]+' ván '+topic[0]+'.</b> '+topic[1]+'</p>':''
  const results=['win','draw','loss'].map((k,i)=>s.complete.filter(r=>r.outcome===k).length+[' thắng',' hòa',' thua'][i]).join(' · ')
  const rows=s.groups.sort((a,b)=>b.mistakes-a.mistakes||b.played-a.played)
  const trend=s.recent!=null?'Độ chính xác trung bình '+Math.min(5,s.analyzed.length)+' ván đã chấm gần nhất là '+percent(s.recent)+(s.prior!=null?', nhóm trước đó là '+percent(s.prior):'')+'.':'Chờ HLV chấm xong một ván để xem các lỗi.'
  return '<details class="pathStats"><summary>'+n+' ván trọn vẹn · '+(s.actual.length-n)+' ván dở · Xem tiến bộ</summary>'+
   (n?'<b>'+results+'</b>':'')+'<p>'+trend+'</p>'+reminder+
   (s.analyzed.length?'<p>Nước cần xem / đã đi<br>'+prettyStages(s.byStage)+'</p>':'')+
   (f?'<p class="gold">Bạn đã đi '+moveNumber(f.i)+' '+esc(f.san)+' trong cùng một thế và bị chấm lỗi ở '+f.count+' ván. Hãy kiểm tra nước đáp trước khi lặp lại.</p>':'')+
   '<small>Số ván gặp từng nhánh và số ván có lỗi trong 10 nước đầu</small>'+
   rows.map(row=>'<div class="pathGroup"><span>'+esc(row.name)+'</span><b>'+row.played+' ván</b><small>'+(row.games?row.mistakes+'/'+row.games+' có lỗi':'Chưa chấm')+'</small></div>').join('')+
   btn('pathmix','Luyện lỗi trong các ván này',RotateCcw,'Luyện lỗi trong '+s.actual.length+' ván này','wide')+'</details>'
 }
 function setup(){
  const {root,color,focus,level}=draft
  options=['',...branches(root,book)]
  if(!options.includes(focus))options.push(focus)
  const lines=options.map((key,i)=>{
   if(!key)return option('Linh hoạt theo lịch sử',0,!focus)
   const suffix=key.slice(root.length).trim()
   const name=root===BASE&&i<=10?branchName(key,book):systems.name(key).split(': ').pop()
   return option(name+'  ·  '+suffix,i,key===focus)
  }).join('')
  const save=active()
  const colors=['w','b'].map(c=>btn('pathside-'+c,'Luyện bên '+side(c),null,disc(c)+side(c),color===c?'picked':'')).join('')
  const levelOptions=levels.map((n,i)=>option((i+1)+' · '+n,i+1,i+1===level)).join('')
  modal('Luyện theo hệ','<div class="pathSetup">'+
   '<button data-a="pathfind" class="pathSelect"><span><small>Đổi hệ hoặc ghi nước riêng</small><strong>'+esc(book[root]?shorten(systems.name(root),70):'Chuỗi nước của tôi')+'</strong></span>'+icon(ChevronRight)+'</button>'+
   '<div class="pathGrid"><div><small>Bạn cầm</small><div class="row">'+colors+'</div></div>'+field('pathLevel','Cấp máy',levelOptions)+'</div>'+
   (options.length>1?field('pathBranch','Biến thể',lines):'')+
   '<div class="pathMoves">'+esc(notation(focus||root))+'</div>'+
   '<p>Bạn tự đi từ đầu ván. '+(focus||!book[root]?'Máy theo chuỗi đã chọn khi có thể.':'Máy ưu tiên cách đáp ít gặp hoặc từng khiến bạn mắc lỗi.')+' Ra ngoài sách, Stockfish đánh tiếp đến hết ván.</p>'+
   stats()+(live().hasGame?'<small>Ván đang chơi sẽ được lưu vào Lịch sử.</small>':'')+
   '<div class="row pathActions">'+btn('pathsave',save?'Bỏ lưu hệ':'Lưu hệ',save?Check:BookMarked,save?'Đã lưu':'Lưu hệ',save?'active':'')+
   btn('pathstart','Bắt đầu luyện theo hệ',Play,'Bắt đầu','primary')+'</div></div>')
  $('#pathLevel').onchange=e=>draft.level=Number(e.target.value)
  if($('#pathBranch'))$('#pathBranch').onchange=e=>{draft.focus=options[Number(e.target.value)];setup()}
  $('dialog').scrollTop=0
 }
 function find(){
  const history=live().history
  modal('Chọn hệ khai cuộc','<div class="pathSetup"><input type="search" id="pathQuery" aria-label="Tìm hệ" placeholder="Tên, mã ECO hoặc nước đi">'+
   '<details class="pathEdit"><summary>Ghi chuỗi nước riêng</summary><input type="text" id="pathInput" placeholder="1. e4 c6 2. d4 d5" aria-label="Nước đi từ đầu ván" autocapitalize="off" spellcheck="false">'+
   '<small>Ghi cả hai bên từ đầu ván, tối đa 40 lượt. Dùng N, B, R, Q, K cho mã, tượng, xe, hậu, vua.</small><div id="pathError" role="alert" class="gold"></div><div class="row">'+
   (history.length?btn('pathcopy','Lấy từ ván đang chơi',null,'Lấy từ ván này'):'')+btn('pathuse','Dùng chuỗi này',Check,'Dùng chuỗi','primary')+'</div></details>'+
   '<div id="pathMatches"></div>'+btn('pathback','Quay lại',ArrowLeft,'Quay lại','wide')+'</div>')
  $('#pathQuery').oninput=()=>search(0)
  search(0)
  $('dialog').scrollTop=0
 }
 function search(page){
  const q=cleanSearch($('#pathQuery').value)
  const cards=q?catalogue.filter(t=>t.query.includes(q)||t.query.replaceAll(' ','').includes(q.replaceAll(' ','')))
   .sort((a,b)=>a.key.length-b.key.length):
   [BASE,'e4 c5','e4 e6','e4 e5 Nf3 Nc6 Bc4','d4 d5 c4','d4 Nf6 Nf3 e6 Bf4','e4 e5 Nf3 Nc6 Bb5'].filter(k=>book[k]).map(k=>({key:k,code:book[k][0]}))
  choices=q?[]:stored
  matches=cards.slice(page*6,page*6+6)
  const hit=(id,tag,key,desc)=>'<button data-a="'+id+'" class="bookHit"><span>'+esc(tag)+'</span><div><b>'+esc(shorten(systems.name(key),74))+'</b><small>'+esc(shorten(desc,64))+'</small></div>'+icon(ChevronRight,15)+'</button>'
  $('#pathMatches').innerHTML=(choices.length?'<small>Đã lưu</small>':'')+
   choices.map((s,i)=>hit('pathpick-'+i,side(s.color),s.root,notation(s.focus||s.root))).join('')+
   '<small>'+(q?cards.length.toLocaleString('vi-VN')+' kết quả':'Gợi ý')+'</small>'+
   matches.map(({key,code},i)=>hit('pathhit-'+i,code,key,notation(key))).join('')+
   (cards.length>6?'<div class="row">'+btn('pathpage-'+(page-1),'Trang trước',null,'Trước','',!page)+btn('pathpage-'+(page+1),'Trang tiếp',null,'Tiếp','',(page+1)*6>=cards.length)+'</div>':'')
 }
 function action(key,val){
  if(key==='pathopen')return open()
  if(key==='pathfind')return find()
  if(key==='pathpage')return search(Number(val))
  if(key==='pathback')return setup()
  if(key==='pathside'){draft.color=val;return setup()}
  if(key==='pathpick'){Object.assign(draft,choices[Number(val)]);return setup()}
  if(key==='pathhit'){draft.root=matches[Number(val)].key;draft.focus='';return setup()}
  if(key==='pathcopy'){
   $('#pathInput').value=live().history.slice(0,40).map(m=>m.san).join(' ')
   $('#pathError').textContent=live().history.length>40?'Đã lấy 40 lượt đầu.':''
   return
  }
  if(key==='pathuse'){
   try{draft.root=readLine($('#pathInput').value).key}
   catch(e){$('#pathError').textContent=e.message;return}
   draft.focus='';return setup()
  }
  if(key==='pathsave'){
   if(!active()&&stored.length>=24)return toast('Đã lưu 24 hệ. Bỏ lưu một hệ để thêm hệ mới.')
   remember(active()?stored.filter(s=>!same(s,draft)):[draft,...stored])
   return setup()
  }
  if(key==='pathmix')return mix(new Set(systems.trends(draft,recent()).actual.map(r=>r.id)))
  if(key==='pathstart'){
   const {root,focus,color,level}=draft
   if(active())remember([draft,...stored])
   start({root,focus},color,level,recent())
  }
 }
 function panel({game,history,system,player,auto,hint,past}){
  const state=systems.inspect(system,history),i=history.length
  const label=branchName(state.branch||system.root,book)
  const move=state.expected
  const off=!state.met&&!move
  const status=off?'Đã rẽ nhánh':!state.met?'Đang vào hệ':!state.onBook||!Object.keys(state.node?.next||{}).length?'Tự do':state.transposed?'Chuyển vị':'Trong sách'
  const stage=phase(game.fen(),i)
  const mine=game.turn()===player
  const tip=mine?danger(game.fen())?.text:''
  const goal=tip||planFor(game,player,i,state.onBook?state.entry:null)
  const prior=mine?past.map(r=>r.progress?.study?.faults.find(f=>f.id.startsWith(state.now+' '))).filter(Boolean):[]
  const memory=prior.length?'<p class="gold">Bạn từng vấp ở thế này trong '+prior.length+' ván. '+(lessonsByTopic[prior[0].theme]?.[1]||'Hãy thử tính thêm một nước đáp trước khi quyết định.')+'</p>':''
  const target=system.focus||system.root
  const lead=move&&mine&&(!auto||!i)?'<p><b>Để vào thế đã chọn</b> · '+esc(move.san)+'<br>'+esc(explain(move))+'</p>':''
  const deviation=off?'<p>Thế hiện tại khác lộ trình. Bạn có thể đánh tiếp hoặc bấm Đi lại. HLV chấm theo chất lượng nước đi.</p>':''
  const name=book[system.root]?shorten(systems.name(system.root).split(': ')[0],30):'Chuỗi riêng'
  const heading=label===name||!book[system.root]&&!state.branch?name:name+' · '+shorten(label,34)
  return '<section class="pathLive"><div class="pathTitle">'+icon(Route,16)+'<b>'+esc(heading)+'</b></div>'+
   '<div class="pathLine"><small>'+phases[stage]+' · '+status+'</small>'+btn('pathopen','Xem hệ và tiến độ',null,'Hệ & tiến độ','quiet')+'</div>'+
   '<div id="pathVerdict"></div>'+
   '<details class="pathIdea" '+(auto||hint?'open':'')+'><summary>Kế hoạch của '+side(player)+'</summary>'+
   memory+(mine&&goal?'<p>'+esc(goal)+'</p>':'')+deviation+lead+
   (state.transposed&&state.entry?'<small>Cùng thế với '+esc(state.entry.name)+' dù thứ tự đi khác.</small>':'')+
   '<small>Lộ trình · '+esc(notation(target))+'</small></details></section>'
 }
 function feedback(history,player,values){
  const box=$('#pathVerdict')
  if(!box)return
  const i=history.length-(history.at(-1)?.color===player?1:2)
  if(i<0||box.dataset.done)return
  const m=history[i],pre=values(i),post=values(i+1),rating=grade(m,pre,post)
  if(!rating)return
  box.dataset.done='1'
  if(!isProblem(rating))return
  const why=matchReason({i,m,pre,post})
  box.innerHTML='<details><summary class="gold">'+esc(m.san)+' · '+rating[1]+' · Vì sao?</summary><p>'+esc(why)+'</p>'+
   btn('undo','Thử lại nước vừa đi',RotateCcw,'Thử lại','wide')+'</details>'
 }
 function summary(record,scores,archived){
  if(!record?.system)return ''
  const {system,player}=record
  const metrics=studyMetrics(scores,player)
  const mistakes=scores[player].errors
  const worst=mistakes.slice().sort((a,b)=>a.points-b.points)[0]
  const at=worst?phase(worst.m.before,worst.i):null
  const verdict=worst?'Xem lại '+moveNumber(worst.i)+' '+worst.m.san+' ở '+phases[at].toLowerCase()+'. '+matchReason(worst):'HLV chưa thấy nước nào cần sửa bên '+side(player)+'.'
  const label=!system.reached?'Chưa vào thế đã chọn':!system.branch&&!book[system.root]?'Chuỗi riêng':branchName(system.branch||system.root,book)
  return '<section class="pathLive pathEnd"><div class="pathTitle">'+icon(Route,16)+'<b>'+esc(shorten(label))+' · '+side(player)+'</b></div>'+
   '<small>'+(!system.met&&system.reached?'Đã đổi nhánh · ':'')+'Nước cần xem / đã đi</small><p>'+prettyStages(metrics.stages)+'</p>'+
   '<details><summary>Điểm cần nhớ</summary><p>'+esc(verdict)+'</p>'+
   (worst?btn('fix-'+worst.i,'Tập lại điểm ngoặt',RotateCcw,'Tập lại thế này','wide'):'')+'</details>'+
   (archived?'':btn('pathopen','Tiến độ và ván tiếp theo',Shuffle,'Tiến độ & ván tiếp theo','wide'))+'</section>'
 }
 return {open,action,panel,feedback,summary,list:()=>stored,merge:items=>remember([...stored,...items])}
}
