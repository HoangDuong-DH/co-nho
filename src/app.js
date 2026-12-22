import {initWeb,offlineLabel,installation,install} from './web.mjs'
import {currentExample,positionGuide,guideHTML,legalExample} from './strategy.mjs'
import {createDiagramView} from './diagramView.mjs'
import {createSystem,validSystem,studyMetrics} from './repertoire.mjs'
import {systemCoach} from './systemCoach.mjs'
import {Calculation} from './calculation.mjs'
import {parseBackup} from './transfer.mjs'
import {mergeGames} from './archive.mjs'
import {createPlanCoach} from './planCoach.mjs'
import {createBoardTools} from './boardTools.mjs'
import {TARGET,REVIEW_GAP,MixedRound,uniqueProblems,reviewPool,scheduleReview,nextReview,analyzeRecord,collectProblems,usableReport} from './mixed.mjs'
import {newId,gameRecord,replayGame,progressFor,matchesGame,writeGame,listGames,getReport} from './archive.mjs'
import {summarize,moveNumber,matchReason,repairPosition,judgeRetry} from './recap.mjs'
import {grade,meter,evaluation} from './feedback.mjs'
import {Practice,comparePractice,illegalTip,whyMove} from './practice.mjs'
import {openingPlan,makeLesson,responseFor} from './openings.mjs'
import {Chess} from 'chess.js'
import {Engine,Stockfish,levels,play,uci} from './engine.mjs'
import {side,other,names,cost,explain,danger,prevention,score,label,risks,sequence,verdict} from './coach.mjs'
import {lessons,guide} from './lessons.mjs'
import {ChevronUp,ChevronDown,Smartphone,Pencil,Bot,User,Pin,PinOff,EyeOff,PictureInPicture2,Maximize2,X,Settings,Undo2,Lightbulb,RefreshCw,Plus,BookOpen,History,GraduationCap,ChevronRight,ChevronLeft,Check,RotateCcw,ArrowRight,ArrowLeft,ArrowRightLeft,Pause,Play,Focus,ScanEye,CircleHelp,Flag,Expand,Copy,Crosshair,TriangleAlert,BookMarked,ChartNoAxesColumn,Target,Menu,SquareArrowOutUpRight,Grip,ChessKnight,Shuffle,Eraser,Layers,Route} from 'lucide'
const $=s=>document.querySelector(s)
const host=window.chrome?.webview
let saving=WEB&&((navigator.maxTouchPoints||0)>0||!!window.matchMedia?.('(pointer: coarse)').matches)
try{
 const choice=localStorage.getItem('stockfishSaving')
 if(choice==='1'||choice==='0')saving=choice==='1'
}catch{}
const stockfish=new Stockfish({grades:GRADES,saving})
const engine=new Engine(stockfish)
const icon=(data,size=17)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${data.map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}</svg>`
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const letterKeys={vision:['T','Kiểm soát'],erase:['C','Xóa hết nét vẽ'],hint:['G','Gợi ý'],new:['N','Ván mới'],flip:['R','Xoay bàn'],mini:['M','Thu gọn / mở rộng']}
let letters=false
try{letters=localStorage.getItem('letterKeys')==='1'}catch{}
const btn=(act,title,pic,text='',cls='',disabled=false)=>{
 if(letters&&Object.hasOwn(letterKeys,act))title+=' ('+letterKeys[act][0]+')'
 return `<button data-a="${act}" title="${esc(title)}" aria-label="${esc(title)}" class="${cls}" ${disabled?'disabled':''}>${pic?icon(pic):''}${text}</button>`
}
const read=()=>{try{return JSON.parse(localStorage.getItem('desk3'))||{}}catch{return {}}}
const pref=read(), board=$('#board'), dlg=$('dialog')
let plan=null,planAutoReply=false
try{planAutoReply=localStorage.getItem('planAutoReply')==='1'}catch{}
const shownPlan=()=>plan?.review?.board||plan
const planCoach=createPlanCoach({engine,btn,icon,esc,render,getPlan:()=>plan,isMini:()=>mini,isHidden:()=>hidden})
const boardTools=createBoardTools(board,{btn,icon,onCalculatedMove:drawContinuation,notice:toast})
let game=new Chess(),player=pref.player||'w',level=pref.level||2,flip=player==='b',preview=!!pref.coachMode&&!!pref.preview,coords=pref.coords!==false,theme=pref.theme||0,done=pref.done||[],auto=pref.coachMode==='guided'
try{for(const x of pref.moves||[]){if(!play(game,x))break}}catch{game=new Chess()}
let tab='coach',mini=false,pin=true,hotkey='F8',hidden=!host&&!!document.hidden,paused=false,zoom=1,selected='',hint=null,report=null,trial=null,study=null,exercise=null,review=null,busy='',err='',token=0,toastTimer,settingsBack='',draft={},drag,ghost,challenge=''
let legal=[], history=game.history({verbose:true})
const systems=createSystem(BOOK,POSITIONS)
let system=validSystem(pref.system),pastSystemGames=[]
let own=history.map((m,i)=>pref.own?.[i]??(m.color===player))
function save(){
 if(archived)return
 history=game.history({verbose:true})
 own=history.map((m,i)=>own[i]??(m.color===player))
 if(game.isGameOver())archiveLive()
 try{localStorage.setItem('desk3',JSON.stringify({gameId,system,own,archivedAt:currentRecord?.endedAt,moves:history.map(uci),player,level,preview,coords,theme,grading,coachMode:auto?'guided':'solo',done}))}catch{toast('Không thể lưu ván trên máy này.')}
}
function toast(t){clearTimeout(toastTimer);$('#toast').textContent=t;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,2600)}
function abort(){plan?.cancelReply();boardTools.cancel();clearTimeout(practiceTimer);token++;engine.cancel();busy='';err=''}
function reset(){abort();selected='';hint=report=trial=study=review=exercise=null;challenge='';tab='coach'}
function result(g){
 if(g.isCheckmate())return side(other(g.turn()))+' thắng · Chiếu hết'
 if(g.isStalemate())return 'Hòa · Hết nước đi'
 if(g.isThreefoldRepetition())return 'Hòa · Lặp thế ba lần'
 if(g.isInsufficientMaterial())return 'Hòa · Thiếu quân'
 if(g.isDrawByFiftyMoves())return 'Hòa · Luật 50 nước'
 return g.isDraw()?'Hòa cờ':''
}
const current=()=>drill?.g||exercise?.g||trial?.g||game
const team=()=>drill?.color||study?.book?.color||exercise?.color||player
const flipped=()=>plan?plan.flipped:drill?drill.flipped:study?.book?study.flipped:flip
function viewed(){
 if(study)return new Chess(study.i<0?study.start:study.line[study.i].after)
 if(review!==null)return new Chess(review?history[review-1].after:history[0].before)
 return current()
}
function currentMove(){
 if(drill)return drill.last
 if(study)return study.line[study.i]
 if(exercise)return exercise.last
 if(trial)return trial.m
 return history[(review??history.length)-1]
}
function opening(source){
 const moves=source||(trial?[...history,trial.m]:history.slice(0,review??history.length))
 const notation=moves.map(m=>m.san)
 for(let i=Math.min(moves.length,48);i>0;i--){
  const played=notation.slice(0,i).join(' ')
  const key=Object.hasOwn(BOOK,played)?played:systems.at(moves[i-1].after)?.key
  if(!key||!Object.hasOwn(BOOK,key))continue
  const [code,name]=BOOK[key]
  const plan=openingPlan(name,key.split(' '))
  return {key,code,name,plan,last:moves[i-1],earlier:i<moves.length,transposed:played!==key}
 }
}
function opponent(){return !archived&&!drill&&!exercise&&!trial&&review===null&&!study&&game.turn()!==player&&!game.isGameOver()}
function prefix(n,source=history){
 const g=new Chess()
 for(let i=0;i<n;i++)play(g,uci(source[i]))
 return g
}
function failure(e,id){
 if(id!==token||e.name==='AbortError')return
 busy='';err=e.message;render()
 if(mini)toast('Lỗi engine · Mở rộng để thử lại')
}
async function respond(){
 if(plan||hidden||paused||!opponent()||busy)return
 abort()
 const id=token
 busy='Máy đang nghĩ';render()
 try{
  // Low skill sometimes deliberately plays a random legal move.
  const random=!system&&Math.random()<[0,.8,.46,.2,.06,0,0,0,0][level]&&!game.isCheck()
  const reply=system?systems.reply(system,history,pastSystemGames):null
  const pool=random?game.moves({verbose:true}):null
  const scripted=random?uci(pool[Math.floor(Math.random()*pool.length)]):reply
  const x=scripted?await new Promise(resolve=>setTimeout(()=>resolve(scripted),random?165:340)):(await engine.search(game,level)).move
  if(token!==id)return

  if(!play(game,x))throw Error('Không thể áp dụng nước đáp.')
  busy='';save();if(isOver())tab='coach';render()
  if(auto&&!mini&&!game.isGameOver())analyze(history.length)
 }catch(e){failure(e,id)}
}
// While following an explicitly chosen line, show what happens after its
// next move. Stockfish still grades the move against unrestricted play.
async function suggestedLine(g){
 const expected=system&&!archived?systems.inspect(system,history).expected:null
 if(!expected)return engine.search(g)
 const after=prefix(history.length)
 const m=play(after,uci(expected))
 if(!m)return engine.search(g)
 const reply=after.isGameOver()?null:(await engine.search(after)).top
 return {top:{fromSystem:true,line:[uci(m),...(reply?.line||[])],mate:reply?.mate?-reply.mate:null}}
}
async function analyze(n,isTrial=false){
 abort()
 const id=token
 const before=prefix(n-1),after=isTrial?trial.g:prefix(n),m=isTrial?trial.m:history[n-1]
 report={n,m,isTrial,end:result(after)}
 busy='Đang phân tích';render()
 try{
  const live=!isTrial&&review===null
  const best=live?null:await engine.search(before)
  if(id!==token)return
  report.best=best?.top;report.alt=best?.second
  const reply=after.isGameOver()?null:await (live?suggestedLine(after):engine.search(after))
  if(id!==token)return
  report.reply=reply?.top;busy=''
  const reopen=diagram.active&&boardIdea?.fen===after.fen()
  const step=diagram.index
  render()
  if(reopen&&boardIdea?.fen===viewed().fen()){
   illustrate(false)
   if(step)diagram.advance(step)
  }
 }catch(e){failure(e,id)}
}
async function suggest(){
 if(exercise?.last||paused)return
 if(exercise){exercise.show=true;selected='';render();return}
 if(isOver()||opponent()||paused||study||trial||review!==null)return
 if(!auto&&!hint){
  abort();selected='';tab='coach';report=null;hint={question:softHint()}
  render()
  if(mini)toast(hint.question+' · Bấm Gợi ý lần nữa để xem nước.')
  return
 }
 if(!auto&&hint?.m){hint=null;render();return}
 abort();selected='';tab='coach';report=null;hint=null
 const id=token
 busy='Đang tìm gợi ý';render()
 try{
  const r=await suggestedLine(game)
  if(id!==token)return
  const m=play(new Chess(game.fen()),r.top.line[0])
  hint={m,top:r.top,alt:r.second}
  busy='';render()
  if(mini)toast(label(m)+' · Mở rộng để xem lý do')
 }catch(e){failure(e,id)}
}
function resume(){
 if(plan){render();return}
 if(hidden||paused)return
 if(drill){practiceTurn();return}
 if(opponent())respond()
 else if(trial&&!report?.reply&&!report?.end)analyze(history.length+1,true)
 else if(report&&!report.reply&&!report.end)analyze(report.n)
 else if(auto&&!mini&&!report&&!hint&&!exercise&&!study&&review===null&&history.length&&!isOver())analyze(history.length)
 else render()
}
function commit(m){
 reset();play(game,uci(m));save();render();respond()
}
function move(m){
 if(drill){practiceMove(m);return}
 if(exercise){
  if(!exercise.answer.includes(uci(m))){
   const b=new Chess(m.after)
   const danger=b.moves({verbose:true}).find(x=>x.san.includes('#'))||b.moves({verbose:true}).find(x=>x.captured&&x.to===m.to)
   challenge=label(m)+' hợp lệ nhưng chưa đúng mục tiêu. '+(danger?side(b.turn())+' có thể đáp '+danger.san+'. ':'')+'Thử lại hoặc bấm Gợi ý.'
   render();return
  }
  exercise.last=play(exercise.g,uci(m));exercise.show=false;challenge=''
  if(!done.includes(exercise.id))done.push(exercise.id)
  save();render();return
 }
 if(preview){
  reset()
  const g=prefix(history.length)
  trial={g,m:play(g,uci(m))}
  if(mini)send('mini')
  analyze(history.length+1,true)
 }else commit(m)
}
function undo(){
 if(exercise){startExercise(exercise.id);return}
 if(study){study=null;render();return}
 if(trial||review!==null){reset();render();return}
 if(history.length<1+(player==='b'?1:0))return
 if(currentRecord){currentRecord=null;gameId=newId();clearRecap()}
 reset();game.undo();if(game.turn()!==player)game.undo()
 save();render()
}
function startExercise(id){
 reset();paused=false;tab='learn'
 const [title,start,answer,info,why]=lessons[id]
 const g=start.includes('/')?new Chess(start):new Chess()
 if(start&&!start.includes('/'))for(const x of start.split(' '))g.move(x)
 exercise={id,g,title,answer:answer.split(' '),info,why,color:g.turn(),show:false}
 flip=g.turn()==='b';render()
}
function selectSquare(sq){
 if(plan||penMode||boardTools.editing||boardTools.drawing)return
 if(boardTools.inspecting){boardTools.pick(sq);return}
 if((archived&&!drill)||(drill&&!drill.mine)||paused||hidden||trial||study||review!==null||exercise?.last||current().isGameOver()||opponent())return
 const g=current(),choices=legal.filter(x=>x.to===sq)
 if(choices.length){
  selected='';legal=[]
  if(choices.length>1){promotion(choices);return}
  move(choices[0]);return
 }
 if(drill&&selected&&g.get(sq)?.color!==g.turn()){toast(illegalTip(g,selected,sq));return}
 selected=sq!==selected&&g.get(sq)?.color===g.turn()?sq:''
 draw()
}
const pieceClass={p:'pawn',q:'queen',b:'bishop',r:'rook',k:'king',n:'knight'}
const piece=p=>`<piece class="${pieceClass[p.type]} ${p.color==='w'?'white':'black'}"></piece>`
function draw(){
 if(diagram.active&&!keepDiagram)dismissIdea()
 const view=shownPlan()
 const g=view?.g||viewed(),m=view?view.last:currentMove(),check=g.isCheck()
 legal=selected?g.moves({square:selected,verbose:true}):[]
 let out=''
 for(let i=0;i<64;i++){
  const j=flipped()?63-i:i,x=j%8,y=j>>3,sq='abcdefgh'[x]+(8-y),p=g.get(sq)
  const target=legal.find(z=>z.to===sq)
  const cls=[(x+y)%2?'dark':'light',m&&(sq===m.from||sq===m.to)?'last':'',sq===selected?'selected':'',p?.type==='k'&&check&&p.color===g.turn()?'check':'',target?target.captured?'take':'dot':''].join(' ')
  out+=`<button class="tile ${cls}" data-sq="${sq}" aria-label="${sq} ${p?names[p.type]+' '+side(p.color):''}">${coords&&i%8===0?'<i>'+sq[1]+'</i>':''}${coords&&i>=56?'<b>'+sq[0]+'</b>':''}${p?piece(p):''}</button>`
 }
 let arrow=drill?(drill.hint?drill.next:null):study?m:exercise?.show?{from:exercise.answer[0].slice(0,2),to:exercise.answer[0].slice(2,4)}:hint?.m
 const guide=!plan&&arrow&&!selected?{from:arrow.from,to:arrow.to,tone:study?'lesson':'hint'}:null
 if(paused)out+=`<div class="paused">${btn('pause','Tiếp tục',Play,'Tiếp tục','primary')}</div>`
 board.innerHTML=out;boardGrades();boardTools.sync(g,team(),flipped(),paused,guide,drill||study||trial||exercise||game,view)
}
function seat(c,g){
 const past=archived&&!drill&&!study&&review===null
 const you=c===team(),active=g.turn()===c&&!g.isGameOver()&&!paused
 const name=exercise?side(c):you?'Bạn':drill?'Máy':'Stockfish'
 const taken=exercise?[]:(drill?drill.path.slice(0,drill.index):study?study.line.slice(0,study.i+1):history.slice(0,review??history.length)).filter(m=>m.color===c&&m.captured).sort((a,b)=>cost[b.captured]-cost[a.captured])
 let status=paused?'Tạm dừng':drill?(drill.done?'Hoàn thành':drill.mine?'Lượt của bạn':drill.stage==='setup'?'Chuẩn bị':drill.repair?'Xem lại':'Máy đi theo bài'):study?'Xem biến':exercise?.last?'Đã giải':review!==null?'Xem lại':trial?'Đang thử':past?(result(g)||'Ván dở dang'):result(g)|| (g.isCheck()?'Đang bị chiếu':you?'Lượt của bạn':'Máy đang nghĩ')
 return `<div class="avatar ${you?'you':''}">${icon(you?User:Bot,20)}</div><strong>${name}</strong>${you&&!exercise?(drill||archived||study?.book?disc(c)+side(c):sidePicker()):''}${!you&&!exercise&&!study?.book&&!drill?(archived?'<small>Cấp '+level+'</small>':btn('level','Chỉnh độ khó',null,'Cấp '+level+' '+icon(ChevronRight,12),'pill')):''}<div class="taken">${taken.map(m=>piece({type:m.captured,color:other(c)})).join('')}</div>${(drill?.done||past?you:active||(!mini&&you&&(g.isGameOver()||paused)))?'<span class="turn">'+status+'</span>':''}`
}
function lineStatus(){
 const g=shownPlan().g
 return result(g)||(side(g.turn())+(g.isCheck()?' phải giải chiếu':' đi'))
}
function autoReplySwitch(){
 const title=plan.replyPending?.automatic?'Tắt Tự đáp để dừng máy':'Máy tự đi một nước sau mỗi nước bạn vẽ cho bên mình'
 return '<button class="planAuto" data-a="planauto" role="switch" aria-checked="'+planAutoReply+'" title="'+title+'">Tự đáp<span class="switch '+(planAutoReply?'on':'')+'"></span></button>'
}
function calculationHeader(){
 const toggler=btn('planarrows',plan.all?'Chỉ hiện mũi tên vừa đi':'Hiện cả chuỗi mũi tên',Layers,'',plan.all?'bare active':'bare')
 const control=btn('vision','Kiểm soát khi rê chuột',Crosshair,mini?'':'Kiểm soát','visionLink')
 const job=plan.review
 const status=!mini?'<div class="logo"><img src="brand.svg">Cờ Nhỏ</div>'+btn('plan','Thoát Tính trước (Esc)',Route,'Tính trước','planTag'):
  job?'<b class="planMini">'+icon(GraduationCap,15)+(job.board?' HLV · '+job.board.offset+'/'+job.board.limit+' '+(job.board.last?.san||''):' HLV phân tích')+'</b>':
  '<b class="planMini trialTag" title="Tính trước">'+icon(Route,15)+'<span>Thử</span></b>'+autoReplySwitch()
 $('#bar').innerHTML=`${status}<div class="space">${icon(Grip,15)}</div>${mini?(job?'':toggler):btn('flip','Xoay bàn thử',RefreshCw,'Xoay','visionLink')}${control}${windowButtons()}`
}
function windowButtons(){if(WEB)return '';return `${btn('pin',pin?'Bỏ ghim cửa sổ':'Luôn trên cùng',pin?Pin:PinOff,'',pin?'active bare':'bare')}${btn('mini',mini?'Mở rộng':'Cửa sổ nhỏ',mini?Maximize2:PictureInPicture2,'','bare')}${btn('hide','Ẩn nhanh · '+hotkey,EyeOff,!mini?'<kbd>'+hotkey+'</kbd>':'','hide')}${mini?'':btn('exit','Thoát và lưu ván',X,'','bare close')}`}
function renderCalculation(){
 const view=shownPlan(),g=view.g,count=plan.steps.length,i=plan.index
 const seatFor=c=>{
  const taken=view.steps.slice(0,view.index).filter(m=>m.captured&&m.color===c)
  return disc(c)+'<strong>'+side(c)+'</strong><small>'+(c===team()?'Bạn':'Đối thủ')+'</small>'+
    '<div class="taken">'+taken.map(m=>piece({type:m.captured,color:other(c)})).join('')+'</div>'+
    (plan.review&&c===g.turn()?'<span class="turn">'+lineStatus()+'</span>':'')
 }
 $('#top').innerHTML=seatFor(plan.flipped?'w':'b')
 $('#bottom').innerHTML=seatFor(plan.flipped?'b':'w')
 draw()
 if(plan.review){planCoach.show(plan);return}
 const waiting=!!plan.replyPending,canReply=plan.canReply(team())
 const analyzeButton=btn('plancheck','HLV phân tích '+i+' nước thử',GraduationCap,mini?'HLV':'HLV phân tích','planCheck',!i||waiting)
 const paired=i-plan.undoTarget(team(),planAutoReply)===2
 const undoTitle=paired?'Lùi cả nước của bạn và nước máy đáp':waiting?'Dừng máy và lùi nước vừa vẽ':'Lùi một nước thử'
 const navigation='<div class="planNav" role="group" aria-label="Xem lại chuỗi">'+
  btn('planstep-0','Về đầu chuỗi',RotateCcw,'','planStart',!i)+
  btn('planprev',undoTitle,ChevronLeft,mini?'':'Lùi','',!i)+
  btn('plannext','Tiến một nước',null,(mini?'':'Tiến')+icon(ChevronRight),'',i===count)+'</div>'
 const turn=g.turn(),over=g.isGameOver()
 const state=waiting?'Đang tính…':over?(g.isCheckmate()?'Chiếu hết':'Hòa'):g.isCheck()?'Bị chiếu':'Lượt bạn'
 const action=canReply?btn('planreply','Máy đáp một nước cho '+side(turn),null,disc(turn)+'Máy đáp','planReply'):
  '<span class="planState" role="status" title="'+lineStatus()+'">'+(over?'':disc(turn))+state+'</span>'
 const exitLabel=exercise||drill||study?'Về bài':'Về ván'
 $('#tools').innerHTML=navigation+'<div class="planTurn">'+action+'</div>'+(mini?analyzeButton:'')+
  btn('planexit',exitLabel+' (Esc)',mini?null:ArrowLeft,exitLabel,'planClose')
 $('#tabs').innerHTML='<div class="planTitle">'+icon(Route,18)+' Tính trước <small>'+i+' / '+count+'</small>'+(mini?'':autoReplySwitch())+'</div>'
 const gesture=WEB?'Kéo quân':'Kéo chuột phải'
 const msg=waiting?'Stockfish đang tìm nước đáp…':
  over?'Lùi lại để thử cách đi khác.':
  canReply?'Tự vẽ nước đối thủ hoặc bấm <b>Máy đáp</b> dưới bàn.'+(i<count?' Nước mới sẽ thay phần còn lại.':''):
  i<count?'Vẽ nước khác để thay phần tiếp theo của chuỗi.':
  plan.last?.engineReply?'Máy vừa đi <b>'+plan.last.san+'</b>. '+(paired?'Bấm <b>Lùi</b> để thử lại từ trước <b>'+plan.steps[i-2].san+'</b>.':'Bạn có thể vẽ tiếp.'):
  planAutoReply?gesture+' để thử nước đi. Máy sẽ tự đáp một nước.':
  gesture+' để thử nước đi. Bật <b>Tự đáp</b> nếu muốn máy đi ngay sau đó.'
 const row=(m,n)=>btn('planstep-'+n,'Xem sau '+m.san,null,
   '<b class="'+(m.color===team()?'ownStep':'otherStep')+'">'+n+'</b>'+disc(m.color)+
   '<strong>'+label(m)+'</strong>'+(m.engineReply?'<span class="replyMark">'+icon(Bot,14)+' Máy</span>':'')+'<small>'+m.san+'</small>','planRow'+(n===i?' picked':n>i?' future':''))
 const panel=$('#content')
 panel.innerHTML='<div class="planNote" role="status"><strong>'+lineStatus()+'</strong><p>'+msg+'</p></div>'+
   btn('planstep-0','Vị trí bắt đầu',RotateCcw,'Vị trí bắt đầu','planRow startRow'+(!i?' picked':''))+
   plan.steps.map((m,k)=>row(m,k+1)).join('')+
   (!count?'<p class="planHelp">Vẽ nước đầu tiên trên bàn cờ. Mỗi mũi tên sẽ được đánh số để bạn xem lại từng bước.</p>':'')
 $('#foot').innerHTML=btn('planarrows','Hiện cả chuỗi mũi tên',Layers,'Cả chuỗi<i class="switch '+(plan.all?'on':'')+'"></i>','toggle')+analyzeButton
 if(!mini&&(!WEB||innerWidth>=761))panel.querySelector('.picked')?.scrollIntoView({block:'nearest'})
}
function drawContinuation(m){
 if(!plan)return
 if(m.promotion){
  modal('Phong cấp trên bàn thử','<div class="promote">'+['q','r','b','n'].map(type=>
   btn('planpromote-'+m.from+m.to+type,names[type],null,piece({color:m.color,type}))).join('')+'</div>')
  return
 }
 playPlanMove(m.from,m.to)
}
// Only a new drawing can start an automatic search. Seeking and replaying never do.
function playPlanMove(from,to,promotion){
 if(!plan.play(from,to,promotion))return
 $('#toast').hidden=true
 if(planAutoReply&&plan.canReply(team()))requestPlanReply(plan,true)
 else render()
}
function startCalculation(){
 if(paused||hidden||boardTools.inspecting||drill?.stage||dlg.open)return
 const base=viewed()
 if(base.isGameOver())return toast('Chọn một thế trước khi ván kết thúc để tính thử.')
 const line=new Calculation(base,flipped())
 line.selection=selected
 abort();endDrag();selected='';$('#toast').hidden=true
 plan=line;render()
}
async function requestPlanReply(line,automatic=false){
 if(hidden||!line.canReply(team()))return
 boardTools.cancel();$('#toast').hidden=true
 const response=line.reply(team(),engine,automatic)
 render()
 try{
  if(await response&&plan===line&&!hidden)render()
 }catch(e){
  if(plan===line&&!hidden){render();toast(e.message||'Máy chưa đáp được. Hãy thử lại.')}
 }
}
function calculationAction(a){
 const [key,value]=a.split('-')
 if(['pin','drag','hide','exit','mini'].includes(a)){send(a);return}
 if(a==='vision'||a==='inkcancel'){boardTools.action(a);return}
 if(a==='planreply'){requestPlanReply(plan);return}
 if(a==='plancheck'&&plan.replyPending)return
 if(plan.review||a==='plancheck'){
  boardTools.cancel();$('#toast').hidden=true;planCoach.action(plan,a,team());return
 }
 if(a==='close'){dlg.close();draw();return}
 boardTools.cancel()
 $('#toast').hidden=true
 if(a==='planexit'||a==='plan'){
  plan.cancelReply();selected=plan.selection;plan=null
  render();resume();return
 }
 if(key==='planpromote'){
  dlg.close();playPlanMove(value.slice(0,2),value.slice(2,4),value[4]);return
 }else if(a==='planauto'){
  planAutoReply=!planAutoReply
  if(!planAutoReply&&plan.replyPending?.automatic)plan.cancelReply()
  try{localStorage.setItem('planAutoReply',planAutoReply?'1':'0')}catch{}
 }else if(a==='planprev')plan.seek(plan.undoTarget(team(),planAutoReply))
 else if(a==='plannext')plan.seek(plan.index+1)
 else if(key==='planstep')plan.seek(Number(value))
 else if(a==='planarrows')plan.all=!plan.all
 else if(a==='flip')plan.flipped=!plan.flipped
 else return
 render()
}
function toolMenu(analysis=false){
 const item=(a,name,pic,disabled=false)=>btn(a,name,pic,name,'toolItem',disabled)
 const analysisItems=item('plan','Tính trước',Route,paused)+item('inspect','Bản đồ kiểm soát',Layers,paused)+
  (WEB?item('pen','Vẽ trên bàn',Pencil,paused):'')+item('vision',boardTools.live?'Tắt đường kiểm soát':'Hiện đường kiểm soát',Crosshair,paused)
 const playItems=item('flip','Xoay bàn',RefreshCw)+item('pause',paused?'Tiếp tục':'Tạm dừng',paused?Play:Pause)+
  (!WEB?item('inspect','Bản đồ kiểm soát',Layers,paused)+item('archive','Lịch sử ván',History):'')+
  (!archived?item('settings','Tùy chỉnh',Settings):'')+
  (WEB?item('installHelp','Cài ứng dụng và chơi offline',Smartphone):'')
 modal(analysis?'Phân tích':'Tùy chọn','<div class="toolList">'+(analysis?analysisItems:playItems)+'</div>')
}
let penMode=false,collapsed=false
function webNavigation(){
 const el=$('#sections')
 const library=tab==='learn'&&!exercise&&!study&&!drill&&!plan&&!archived&&!penMode&&!boardTools.inspecting
 document.body.classList.toggle('libraryPage',library)
 const play=!plan&&!boardTools.inspecting&&!penMode&&!drill&&!study&&!trial&&!exercise&&!archived
 document.body.classList.toggle('mainPage',play)
 document.body.classList.toggle('folded',play&&collapsed&&!library&&tab==='coach'&&!isOver()&&review===null&&!hint&&!paused)
 el.innerHTML=play?btn('playtab','Chơi',ChessKnight,'Chơi',!library?'on':'')+
  btn('tab-learn','Luyện tập',GraduationCap,'Luyện tập',library?'on':'')+
  btn('analysis','Phân tích',ScanEye,'Phân tích','',paused)+btn('archive','Lịch sử',History,'Lịch sử'):''
}
function header(){
 if(WEB)webNavigation()
 if(plan){calculationHeader();return}
 const inspect=boardTools.inspecting
 const calculator=inspect||drill?.stage?'':btn('plan','Tính trước bằng cách vẽ nước đi cho hai bên',Route,mini?'':'<span>Tính trước</span>','calcButton',paused)
 const vision=inspect?btn('inspect','Trở về bàn cờ',ArrowLeft,mini?'':'Về bàn','visionLink active'):
  btn('vision','Kiểm soát khi rê chuột · Xanh dương là bạn, đỏ là đối thủ',Crosshair,mini?'':'Kiểm soát','visionLink',paused)
 const logo='<div class="logo"><img src="brand.svg" alt="">Cờ Nhỏ</div>'
 const compact=drill?.repair?'<small>Sửa lỗi</small>':drill?'<small>'+side(drill.color)+' · '+drill.passed+'/'+drill.count+'</small>':archived?'<small>Ván cũ</small>':
  btn('sides','Đổi màu quân',null,disc(player)+side(player),'miniSide')+'<small>'+(paused?'Tạm dừng':err?'Lỗi':result(game)||(opponent()?'Máy đi':'Lượt bạn'))+'</small>'
 const ink=btn('ink','Tẩy từng nét, hoàn tác hoặc xóa hết',Eraser,mini||WEB?'':'Tẩy nét','inkClear')
 const options=inspect?'':drill?btn('pause',paused?'Tiếp tục':'Tạm dừng',paused?Play:Pause,'','bare'):btn('more','Tùy chọn',Menu,'','bare more')
 if(WEB){
  $('#bar').innerHTML=logo+'<div class="space"></div>'+(document.body.classList.contains('libraryPage')?'':ink)+
   (penMode?btn('pen','Vẽ xong',Check,'Vẽ xong','primary'):inspect?vision:
    (drill||trial||study||exercise||archived?calculator:btn('installHelp','Cài ứng dụng và chơi offline',null,offlineLabel(),'offlineChip'))+options)
  return
 }
 $('#bar').innerHTML=(mini?compact:logo)+'<div class="space">'+icon(Grip,15)+'</div>'+ink+calculator+vision+
  (mini&&!drill?'':options)+windowButtons()
}
// A redraw at the same position should not recalculate the whole guide.
// Keep separate references because the book dialog can cover a live game.
const diagram=createDiagramView({board,btn,esc,piece})
const illustrationEngine=new Engine(stockfish)
let boardIdea=null,bookIdea=null,requestIdea=0,keepDiagram=false,awaitingGrade=null
function dismissIdea(){
 requestIdea++;awaitingGrade=null
 illustrationEngine.cancel()
 diagram.close()
}
function coachAt(g,color,ply,options){
 const {last,line,source,library=false,assisted=false}=options
 const fen=g.fen(),key=[fen,color,ply,last?.before,last?.san,source,assisted,
  line?.slice(0,4).map(m=>typeof m==='string'?m:uci(m)).join(' ')].join('|')
 const cached=library?bookIdea:boardIdea
 if(cached?.key===key)return cached.html
 const guide=positionGuide(g,color,ply,{systems,...options})
 if(!guide)return ''
 const view=btn('showidea',assisted?'Xem trên bàn và ghi nhận gợi ý':'Xem kế hoạch trên bàn cờ',Route,assisted?'Xem trên bàn · Gợi ý':'Xem trên bàn','showIdea')+
  (library?'':'<div id="ideaNotes"></div>')
 const branchView=btn('showbranch','Minh họa cách đáp khác',Route,'Xem nhánh này trên bàn','showIdea')
 const html=guideHTML(guide,esc,{view,branchView})
 const model={guide,key,fen,html,assisted}
 if(library)bookIdea=model
 else boardIdea=model
 return html
}
async function illustrate(branch){
 if((paused&&!dlg.open)||plan||penMode||boardTools.inspecting||boardTools.editing||hidden)return
 if(diagram.active&&!branch){dismissIdea();return}
 const library=dlg.open
 let model=library?bookIdea:boardIdea
 if(!model)return
 if(library){
  if(!activeBook||!dlg.querySelector('.positionIdea'))return
  bookReplay(true,true)
 }else if(model.assisted&&drill?.mine&&!drill.fault){
  drill.reveal();selected='';render()
  model=boardIdea
 }
 const g=viewed()
 if(!model||model.fen!==g.fen()||model.guide.color!==team())return
 dismissIdea()
 const id=requestIdea
 endDrag();boardTools.cancel()
 if(selected){selected='';draw()}
 const open=()=>{
  if(id!==requestIdea||hidden||paused||model.fen!==viewed().fen()||team()!==model.guide.color)return
  diagram.show(model,branch,flipped())
  const panel=$('#content .positionIdea')
  const section=panel?.closest('details')
  if(section)section.open=true
  if(WEB)$('main').scrollTop=0
 }
 if(!model.guide.example.length&&!g.isGameOver()){
  // This only occurs with grading disabled, between engine results, or
  // beyond a finite book line. Never start another worker on a hover.
  const value=keyHistory===history&&g===game&&readings.get(keys.at(-1))
  const sample=systems.at(model.fen)?.line
  const line=value?.line?.length?value.line:sample
  if(line?.length)model={...model,guide:{...model.guide,example:legalExample(g,line)}}
  else{
   open()
   try{
    // An existing judge or live analysis already owns this position.
    if(busy==='Đang phân tích')return
    if(g===game&&canGrade()&&run&&!broken){
     awaitingGrade=()=>{
      const reading=readings.get(keys[history.length])
      if(!reading&&!broken)return
      awaitingGrade=null
      if(reading?.line?.length&&id===requestIdea&&diagram.active){
       model={...model,guide:{...model.guide,example:legalExample(g,reading.line)}}
       open()
      }else if(broken)toast('Chưa có nước gợi ý. Bạn vẫn xem được ô yếu và quân bị nhắm.')
     }
     return
    }
    const result=await illustrationEngine.search(new Chess(model.fen),0,true)
    if(id!==requestIdea||!diagram.active)return
    model={...model,guide:{...model.guide,example:legalExample(g,result.top.line)}}
   }catch(e){
    if(id===requestIdea&&e.name!=='AbortError')toast('Chưa lấy được nước minh họa. Bạn vẫn xem được các ô và quân bị nhắm.')
    return
   }
  }
 }
 open()
}
function currentPlan(expected){
 const last=history.at(-1)
 const analysis=hint?.top||(report?.n===history.length&&!report.isTrial?report.reply:null)
 const reading=keyHistory===history?readings.get(keys[history.length]):null
 const context=currentExample(game,systems,{analysis,reading,expected})
 const canRefresh=!expected&&!analysis&&!reading&&history.length
 return '<div id="currentPlan"'+(canRefresh?' data-pending="true"':'')+'>'+
  coachAt(game,player,history.length,{last,...context})+'</div>'
}
function planFold(html,color=player){
 return html?'<details class="boardIdea"><summary>Kế hoạch của '+side(color)+'</summary>'+html+'</details>':''
}
function render(){
 if(!keepDiagram)dismissIdea()
 document.body.className='cg-wrap theme'+theme+(penMode?' penMode':'')+(mini?' mini':'')+(plan?' calculating':'')
 header()
 if(plan){syncGrades();renderCalculation();return}
 const g=viewed()
 $('#top').innerHTML=seat(flipped()?'w':'b',g)
 $('#bottom').innerHTML=seat(flipped()?'b':'w',g)
 draw()
 if(drill){syncGrades();renderPractice();return}
 let controls=btn('undo','Đi lại (Ctrl+Z)',Undo2,mini?'':'Đi lại','',!exercise&&!trial&&!study&&review===null&&history.length<1+(player==='b'?1:0))+
  btn('hint','Gợi ý',Lightbulb,'Gợi ý',hint?'active':'',paused||opponent()||!!study||!!trial||review!==null||g.isGameOver()||!!exercise?.last)
 const finished=isOver()&&!exercise&&!study&&!trial&&review===null
 if(finished)controls=mini?btn('summary','Mở tổng kết',ChartNoAxesColumn,'Tổng kết','primary'):
  btn('undo','Lùi nước trong ván thật (Ctrl+Z)',Undo2,'Lùi nước')+btn('flip','Xoay góc nhìn',RefreshCw,'Xoay')+btn('copy','Sao chép ván dạng PGN',Copy,'Chép PGN')
 if(mini)controls+=btn('more','Tùy chọn',Menu)
 if(study||trial||review!==null||exercise)controls+=btn('back','Trở về ván',ArrowLeft,mini?'':'Về ván','primary')
 else if(!finished||mini||tab!=='coach')controls+=btn('new','Ván mới',Plus,mini?'':'Ván mới','primary')
 $('#tools').innerHTML=archived?archiveTools():controls
 $('#tabs').innerHTML=[['coach',GraduationCap,isOver()&&review===null?'Tổng kết':'HLV'],['history',History,'Nước đi'],['learn',BookOpen,'Học cờ']].filter(([id])=>id!=='learn'||(!archived&&!WEB)).map(([id,p,t])=>btn('tab-'+id,t,p,t,id===tab?'on':'')).join('')+
  (WEB&&tab==='coach'&&!isOver()&&review===null&&!study&&!trial&&!exercise&&!hint&&!paused?btn('foldpanel',collapsed?'Mở HLV':'Thu gọn HLV',collapsed?ChevronUp:ChevronDown,'','foldPanel'):'')
 const el=$('#content')
 el.innerHTML=study?variation():exercise?lessonPanel():tab==='learn'?library():tab==='history'?timeline():coach()
 if(tab==='coach'&&!study&&!exercise&&review===null&&!trial&&!isOver()){
  if(system&&!archived&&!paused&&!hint?.m)el.insertAdjacentHTML('afterbegin',pathCoach.panel({game,history,system,player,auto,hint,past:pastSystemGames,showPlan:currentPlan}))
  el.insertAdjacentHTML('afterbegin','<div class="row modeBar">'+btn('solo','Tự đánh',User,'Tự đánh',auto?'':'picked')+btn('guided','Có HLV',GraduationCap,'Có HLV',auto?'picked':'')+'</div>')
 }
 el.scrollTop=0
 if(study?.book){const list=el.querySelector('.stepList'),pick=list.querySelector('.picked');if(pick)list.scrollTop=pick.offsetTop-38}
 if(tab==='history'&&!study&&(!WEB||innerWidth>=761))el.querySelector('.picked')?.scrollIntoView({block:'nearest'})
 $('#foot').innerHTML=footer();syncGrades()
}
function footer(){
 if(study?.book)return btn('bookinfo','Xem mục đích và đổi góc học',BookOpen,'Ý đồ & đối phó')+btn('study-close','Trở lại',ArrowLeft,'Trở lại')
 if(study)return btn('study-close','Trở lại',ArrowLeft,'Trở lại phân tích','wide')
 if(exercise)return btn('back','Trở về ván',ArrowLeft,'Trở về ván đang chơi','wide')
 if(trial)return btn('cancel','Bỏ nước thử',Undo2,'Thử lại')+btn('commit','Đi nước này',Check,'Đi nước này','primary')
 if(review!==null)return btn('prev','Trước',ChevronLeft,'','',!review)+btn('back',archived?'Về tổng kết':'Về ván',ArrowRight,archived?'Về tổng kết':'Về ván hiện tại','primary')+btn('next','Sau',ChevronRight,'','',review===history.length)
 if(tab==='history'&&!archived)return btn('copy','Sao chép ván dạng PGN',Copy,'Chép PGN','wide',!history.length)
 if(tab==='learn')return btn('guide','Xem luật và ký hiệu',CircleHelp,'Luật cờ & ký hiệu','wide')
 if(archived)return btn('actual-0','Xem lại toàn ván',History,'Xem từ đầu')+btn('archive','Chọn ván khác',History,'Ván khác')
 if(isOver())return btn('actual-0','Xem lại toàn ván',History,'Xem từ đầu')+btn('new','Ván mới',Plus,'Ván mới','primary')
 return `<button class="toggle" data-a="preview" role="switch" aria-checked="${preview}">${icon(ScanEye)} Xem trước khi đi<span class="switch ${preview?'on':''}"></span></button>`
}
const title=(i,t,c='')=>`<h4 class="${c}">${icon(i,16)}${t}</h4>`
function watch(){
 if(trial||review!==null||!history.length||game.turn()!==player||game.isGameOver())return ''
 const risk=danger(game.fen())
 if(!risk)return ''
 return '<section class="watch">'+title(TriangleAlert,risk.check?'Vua đang bị chiếu':risk.mate?'Cẩn thận chiếu hết':'Coi chừng mất quân','gold')+'<p>'+risk.text+'</p></section>'
}
const cleanSearch=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/đ/g,'d').replace(/\b\d+\.(?:\.\.)?/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const catalogue=Object.entries(BOOK).map(([key,[code,name]])=>({key,code,name,query:cleanSearch(code+' '+name+' '+key)}))
async function systemGames(){
 await writes
 return listGames()
}
const pathCoach=systemCoach({book:BOOK,systems,catalogue,cleanSearch,btn,icon,disc,esc,modal,toast,load:systemGames,
 mix:startMix,live:()=>({history,system,color:player,level,hasGame:!!history.length&&!isOver()}),
 start:(spec,color,difficulty,past)=>{
  dlg.close();stopView()
  archiveLive()
  if(currentRecord?.system&&!past.some(r=>r.id===currentRecord.id))past.unshift(...systems.previous(spec,color,[currentRecord]))
  startFresh()
  system=spec;pastSystemGames=past
  player=color;flip=color==='b';level=difficulty;paused=collapsed=false
  save();render();resume()
 }
})
let findText='',page=0,activeBook=null
let practicePicker=false
function catalog(training=false){
 practicePicker=training
 if(opponent())return toast('Chờ máy hoàn tất nước đi.')
 modal(training?'Chọn khai cuộc để luyện':'Thư viện khai cuộc',`<input type="search" id="bookFind" placeholder="Tên, mã ECO hoặc nước đi (e4 c5)" aria-label="Tìm khai cuộc" value="${esc(findText)}"><div id="bookResults"></div>`)
 const input=$('#bookFind')
 input.oninput=()=>{findText=input.value;page=0;showResults()}
 showResults();input.focus()
}
function showResults(){
 const term=cleanSearch(findText)
 const matches=catalogue.filter(x=>x.query.includes(term))
 if(term){
  const priority=x=>cleanSearch(x.key)===term?0:cleanSearch(x.name)===term?1:2
  matches.sort((a,b)=>priority(a)-priority(b))
 }
 const size=6,max=Math.max(1,Math.ceil(matches.length/size))
 page=Math.max(0,Math.min(page,max-1))
 const items=matches.slice(page*size,(page+1)*size)
 $('#bookResults').innerHTML=`<div class="pagebar"><small>${matches.length.toLocaleString('vi-VN')} biến</small>${btn('bookprev','Trang trước',ChevronLeft,'','bare',!page)}<span>${page+1} / ${max}</span>${btn('booknext','Trang sau',ChevronRight,'','bare',page===max-1)}</div>`+
  (items.map(x=>`<button data-a="entry-${catalogue.indexOf(x)}" class="bookHit"><span>${x.code}</span><div><b>${esc(x.name)}</b><small>${practicePicker?x.key.split(' ').length+' lượt trong biến · Luyện tập':esc(x.key)}</small></div>${icon(ChevronRight,14)}</button>`).join('')||'<p>Không tìm thấy. Thử nhập Nf3, B90 hoặc tên tiếng Anh.</p>')
}
function openingBox(){
 const op=opening()
 if(!op)return ''
 const {code,name,plan,earlier}=op
 return `<button class="bookCard" data-a="opening" aria-label="Xem mục đích khai cuộc ${esc(name)}">
  <span class="bookTitle">${icon(BookMarked,16)}<strong>${code} · ${esc(name)}</strong>${icon(ChevronRight,16)}</span>
  <span class="bookText"><b>${plan.scope}.</b> ${plan.goal}</span>
  <span class="bookMore">${earlier?'Khai cuộc đã qua · ':''}Xem ví dụ và cách đáp cho ${side(player)}</span></button>`
}
function describeOpening(op=opening(),color=player,fromCatalog=false){
 if(!op)return
 const lesson=makeLesson(op.key,BOOK[op.key])
 activeBook={lesson,color,fromCatalog,earlier:op.earlier,transposed:op.transposed}
 bookDialog()
}
function bookDialog(){
 const {lesson,color,fromCatalog,earlier,transposed}=activeBook
 const {key,code,name,plan,base,line,fork,detail}=lesson
 const {lead,mine,cause,next,again,warning}=responseFor(lesson,color)
 const replay=btn('bookdemo','Xem ví dụ từng nước',Play,'Ví dụ từng nước','primary')
 const counter=btn('bookreply','Xem cách đối phó trên bàn',Crosshair,'Cách đối phó')
 const enemy=other(color)
 const choices=['w','b'].map(c=>btn('perspective-'+c,'Xem cho '+side(c),null,disc(c)+side(c)+(c===player?' · Bạn':''),color===c?'picked':'')).join('')
 const turn=base?(Math.ceil(base/2)+'. '+line[base-1].san):'ban đầu'
 const notice=fork?'Chuỗi gốc kết thúc bằng chiếu hết. Xem cách tránh bẫy từ vị trí sau '+turn+'.':earlier?'Ván đã đi tiếp. Phần này xét vị trí khi khai cuộc được nhận diện.':''
 const advice=plan[color==='w'?'white':'black']
 const sample=coachAt(new Chess(lesson.reply[0].before),color,base,{line:lesson.reply,last:line[base-1],source:'Ví dụ Stockfish trong sách',library:true})
 modal('Học khai cuộc',`<div class="bookTitle">${icon(BookMarked)}<strong>${code} · ${esc(name)}</strong></div>
 <div class="bookSection"><h4>Mục đích</h4><p>${plan.goal}</p></div>
 ${line.length>1?'<p class="pivot"><b>Điểm nhấn · '+line.at(-1).san+'</b> '+detail+'</p>':''}
 ${notice?'<p class="gold">'+notice+'</p>':''}
 ${transposed?'<small>Thứ tự đi trong sách khác ván của bạn nhưng dẫn đến cùng thế khai cuộc.</small>':''}
 <div class="row perspective">${choices}</div>
 ${sample}
 ${btn('trainsetup','Luyện tập khai cuộc này',GraduationCap,'Luyện tập · '+side(color),'primary wide trainEntry')}
 <section class="counter"><small>${lead}</small><h4>${disc(color)}${side(color)} · ${label(mine)} <em>${mine.san}</em></h4><p>${cause}</p>
 ${next?'<p class="reaction"><b>'+warning+'</b> · '+side(enemy)+' đi '+label(next).toLowerCase()+'. '+(again?'Bạn có thể đáp bằng '+label(again).toLowerCase()+'.':'')+'</p>':''}</section>
 <div class="row bookActions">${replay}${counter}</div>
 ${advice?fold('Kế hoạch chung cho '+side(color),'<p>'+advice+'</p>'):''}
 ${fold('Chuỗi gốc · '+line.length+' lượt','<p>'+esc(key)+'</p>')}
 <small>Chuỗi gốc từ Lichess. Cách đáp là một ví dụ Stockfish tính tại thế này. Chọn màu ở đây chỉ đổi góc học.</small>
 ${fromCatalog?btn('catalog','Trở về thư viện',ArrowLeft,'Thư viện khai cuộc','quiet'):''}`)
 dlg.scrollTop=0
}
let drill=null,practiceTimer,previousView=null,practiceMode='full'
function practiceSetup(){
 const {lesson,color}=activeBook
 const opts=['w','b'].map(c=>btn('traincolor-'+c,'Tập quân '+side(c),null,disc(c)+side(c),color===c?'picked':'')).join('')
 const d=new Practice(lesson,color,practiceMode)
 const mode=(id,name,sub)=>`<button class="modeOption ${practiceMode===id?'chosen':''}" data-a="trainmode-${id}"><strong>${name}</strong>${practiceMode===id?icon(Check):''}<small>${sub}</small></button>`
 modal('Luyện khai cuộc',`<div class="bookTitle">${icon(BookMarked)}<strong>${lesson.code} · ${esc(lesson.name)}</strong></div>
 <h4>Bạn cầm quân</h4><div class="row">${opts}</div>
 <h4>Vị trí bắt đầu</h4>${mode('full','Từ đầu','Bạn tự đi từng nước của mình. Máy đi theo đúng biến đã chọn.')}
 ${mode('reply',lesson.fork?'Tập xử lý bẫy':'Tập đối phó',lesson.fork?(d.avoid?'Chọn cách phòng thủ trước khi bị chiếu hết.':'Tìm cách kết thúc ván bằng đòn chiếu hết.'):'Đặt sẵn thế khai cuộc và tập đáp lại theo ví dụ Stockfish.')}
 <p>${d.count} nước bạn cần đi · ${side(d.g.turn())} đi trước trong bài.</p>
 ${btn('trainstart','Bắt đầu luyện tập',Play,'Bắt đầu luyện tập','primary wide')}
 <small>Nước ngoài bài sẽ được hoàn lại để bạn thử lại. Ván thật được giữ nguyên.</small>`)
 dlg.scrollTop=0
}
function enterPractice(){
 if(dlg.open)dlg.close()
 if(!drill)previousView={tab,paused,flip,trial,review,report,hint,exercise,selected,challenge}
 stopView();paused=false
}
function startPractice(from=null){
 enterPractice()
 drill=new Practice(activeBook.lesson,activeBook.color,practiceMode,from)
 practiceTurn()
}
function leavePractice(){
 const old=previousView
 drill=null;previousView=null;reset()
 ;({tab,paused,flip,trial,review,report,hint,exercise,selected,challenge}=old)
 if(!paused)resume()
 render()
}
function practiceTurn(){
 if(drill?.stage){render();if(drill.stage==='setup')prepareMix();return}
 if(drill?.repair){if(drill.phase==='checking'&&!hidden&&!paused)return tryRepair(drill.attempted);render();return}
 const d=drill
 clearTimeout(practiceTimer)
 render()
 if(!d||hidden||paused)return
 if(d.done){if(mini)toast('Hoàn thành · '+d.score+'/'+d.count+' nước tự đi đúng');return}
 if(d.mine){
  if(d.fault?.status==='pending')assess(d,d.fault)
  return
 }
 practiceTimer=setTimeout(()=>{
  if(drill!==d||hidden||paused||d.mine||d.done)return
  d.advance();practiceTurn()
 },600)
}
function practiceMove(m){
 if(drill.repair)return tryRepair(m)
 const d=drill
 if(!d.mine)return
 abort();selected='';endDrag()
 const right=d.attempt(m)
 if(!right&&mini)toast('Khác biến · Thử '+label(d.next).toLowerCase())
 practiceTurn()
}
async function assess(d,f){
 const id=token
 try{
  const analyzeAfter=async m=>{
   const b=new Chess(m.after)
   return b.isGameOver()?null:(await engine.search(b)).top
  }
  const actual=await analyzeAfter(f.move)
  if(id!==token||drill!==d||d.fault!==f)return
  const target=await analyzeAfter(f.expected)
  if(id!==token||drill!==d||d.fault!==f)return
  f.review=comparePractice(f,actual,target)
  f.status='ready'
 }catch(e){
  if(id!==token||drill!==d||d.fault!==f)return
  f.status='unavailable'
 }
 if(!drag&&!selected)render()
 else if(!mini&&!paused)renderPractice()
}
function drillAction(a){
 if(drill.mix)return mixedAction(a)
 if(drill.repair)return repairAction(a)
 const d=drill
 if(a==='back'){leavePractice();return}
 if(a==='pause'){paused=!paused;abort();selected='';practiceTurn();return}
 if(a==='flip'){d.flipped=!d.flipped;selected='';render();return}
 if(paused)return
 if(a==='undo'){abort();d.undo();selected='';practiceTurn();return}
 if(a==='hint'&&d.mine){
  d.reveal();selected='';render()
  if(mini)toast(label(d.next));return
 }
 if(a==='trainretry'&&d.mine){
  abort();d.fault=null;d.reveal();selected='';render();return
 }
 if(a==='trainagain'){startPractice();return}
 if(a==='trainmiss'&&d.missed.size){startPractice(Math.min(...d.missed));return}
 if(a==='trainswitch'){activeBook.color=other(d.color);startPractice();return}
 if(a==='trainoptions'){
  if(mini)send('mini')
  modal('Đổi bên luyện tập?', '<p>Bạn sẽ bắt đầu lại bài với quân '+side(other(d.color))+'.</p>'+btn('trainswitch','Đổi bên và tập lại',ArrowRightLeft,'Đổi bên và tập lại','primary wide')+btn('close','Hủy',null,'Hủy','wide'));return
 }
 if(a==='trainlist'){
  if(mini)send('mini')
  leavePractice();catalog(true);return
 }
}
function renderPractice(){
 if(drill.stage)return renderMixStage()
 if(drill.repair)return renderRepair()
 const d=drill,f=d.fault
 const back=btn('back','Kết thúc bài và trở về ván',ArrowLeft,mini?'':'Về ván')
 const hintButton=btn('hint','Gợi ý',Lightbulb,'Gợi ý',d.hint?'active':'',!d.mine||paused)
 $('#tools').innerHTML=btn('undo','Lùi một nước luyện tập (Ctrl+Z)',Undo2,mini?'':'Đi lại','',paused||(!d.passed&&!f&&!d.hint))+
  btn('flip','Xoay bàn cờ',RefreshCw,mini?'':'Xoay')+(d.done?(mini?btn('trainagain','Tập lại',RotateCcw,'Tập lại','primary'):btn('trainlist','Chọn bài khác',BookOpen,'Đổi bài')):hintButton)+
  (mini?btn('pause',paused?'Tiếp tục':'Tạm dừng',paused?Play:Pause):'')+back
 $('#tabs').innerHTML=`<div class="trainHead">${icon(GraduationCap,19)} Luyện khai cuộc <span>${disc(d.color)}${side(d.color)}</span></div>`
 const el=$('#content')
 el.innerHTML=`<div class="bookTitle"><strong>${d.lesson.code} · ${esc(d.lesson.name)}</strong></div>
 <div class="trainMeta">${d.phase}<span>${d.passed} / ${d.count} nước</span></div>
 <progress value="${d.passed}" max="${d.count}"></progress>`+practiceText(d)
 el.scrollTop=0
 const change=btn('trainoptions','Chọn lại màu và điểm bắt đầu',ArrowRightLeft,'Đổi bên')
 $('#foot').innerHTML=paused?btn('pause','Tiếp tục',Play,'Tiếp tục','primary wide'):
  f?btn('trainretry','Chỉ nước đúng và đi lại',Undo2,'Chỉ cách đi lại','primary wide'):
  change+(d.done?btn('trainagain','Tập lại bài',RotateCcw,'Tập lại','primary'):btn('trainlist','Đổi khai cuộc',BookOpen,'Đổi bài'))
}
function drillPlan(d,reveal){
 return coachAt(d.g,d.color,d.index,{last:d.last,assisted:!reveal,line:reveal?d.path.slice(d.index,d.index+4):[],source:'Theo bài đang luyện'})
}
function practiceText(d){
 if(paused)return title(Pause,'Đã tạm dừng')+'<p>Tiếp tục khi bạn sẵn sàng.</p>'
 const f=d.fault
 if(d.done){
  return title(Check,'Hoàn thành bài tập','good')+`<div class="trainScore">${d.score} / ${d.count}<p>nước đúng ngay lần đầu, không cần gợi ý</p></div>
  <p>Bạn đã đi hết phần của ${side(d.color)}. Có ${d.missed.size} vị trí cần thử lại và ${d.guided.size} vị trí đã xem gợi ý.</p>`+
   (d.missed.size?btn('trainmiss','Ôn từ chỗ sai đầu tiên',Target,'Ôn từ chỗ sai đầu tiên','wide'):'')+

   fold('Xem lại mục tiêu','<p>'+d.lesson.plan.goal+'</p>')
 }
 if(f){
  const review=f.review
  return `<section class="moveCard forecast">
  <div class="cardCaption">${review?.tag||'Khác nước trong bài'} · ${f.move.san}</div>
  <p>${review?.reason||'Nước này hợp lệ nhưng không theo chuỗi đang luyện.'}</p>
  ${review?.response?'<p>'+review.response+'</p>':''}
  ${f.status==='pending'?'<small>Stockfish đang so sánh hai nước…</small>':f.status==='unavailable'?'<small>Hiện chưa so sánh được bằng Stockfish.</small>':''}
  ${fold('Nước vừa thử · '+label(f.move),'<p>'+f.why+'</p>')}</section>
  <section class="moveCard advice"><div class="cardCaption">Thử lại · ${d.next.san}</div><div class="cardMove"><strong>${label(d.next)}</strong></div>
  <p>${whyMove(d.next)}</p></section>
  ${planFold(drillPlan(d,true),d.color)}
  <small>Bàn cờ đã trở về trước nước vừa thử. Đi lại ngay hoặc bấm nút dưới để xem mũi tên.</small>`
 }
 if(!d.mine)return (d.last?moveBlock(d.last,'Đúng nước · '+d.last.san,'advice'):'')+title(Bot,'Máy đang đi theo bài…')
 const intro=d.last?moveBlock(d.last,'Máy vừa đi · '+side(d.last.color)):''
 const advice=d.hint?moveBlock(d.next,'Thử nước này','advice'):
  title(Crosshair,d.avoid&&d.index===d.split?'Tìm cách tránh chiếu hết':'Đến lượt bạn · '+side(d.color),'good')+
  '<p>'+(d.index>=d.split?'Tìm nước đáp trong ví dụ Stockfish.':'Đi theo trình tự của biến đã chọn.')+' Bấm Gợi ý nếu cần xem nước mẫu.</p>'
 const prev=d.path[d.index-2]
 return intro+advice+planFold(drillPlan(d,d.hint),d.color)+(prev?.color===d.color&&d.index-2>=d.start?fold('Đúng · '+label(prev),'<p>'+whyMove(prev)+'</p>'):'')+
  (d.index===0?'<p>'+d.lesson.plan.goal+'</p>':fold('Mục đích khai cuộc','<p>'+d.lesson.plan.goal+'</p>'))
}

function bookReplay(response,diagramStart=false){
 const {lesson,color}=activeBook
 const {line,base,reply,fork}=lesson
 const full=response?line.slice(0,base).concat(reply):fork?line:line.concat(reply)
 const focus=diagramStart?base-1:response?base+responseFor(lesson,color).i:0
 dlg.close()
 study={start:line[0].before,line:full,i:focus,book:activeBook,bookEnd:response?base:line.length,flipped:color==='b'}
 selected='';paused=false;render()
}
function returnToBook(){
 activeBook=study.book
 study=null;render();bookDialog()
}
function lineButton(action,fen,arr,text){
 const moves=sequence(fen,arr)
 if(!moves.length)return ''
 return btn('line-'+action,text,Play,text+' '+icon(ChevronRight,15),'replay')
}
function fold(name,body){
 return body?'<details class="fold"><summary>'+name+'</summary>'+body+'</details>':''
}
function moveBlock(m,heading,style='',tail=''){
 const info=[m.san.endsWith('#')?'':prevention(m),...explain(m).split(/(?<=\.)\s+/)].filter(Boolean)
 const lead=info.shift()
 return `<section class="moveCard ${style}">
 <div class="cardCaption">${heading}</div>
 <div class="cardMove"><div class="chessIcon">${piece({color:m.color,type:m.piece})}</div><strong>${label(m)}</strong><span>${m.san}</span></div>
 <p>${lead}</p>${info.length?fold('Giải thích thêm',info.map(s=>'<p>'+s+'</p>').join('')):''}${tail}</section>`
}
function softHint(){
 const risk=danger(game.fen())
 if(risk?.check)return 'Bạn có thể chạy vua, chắn đường chiếu hoặc bắt quân đang chiếu bằng cách nào?'
 if(risk?.mate)return 'Nếu bạn bỏ qua lượt này, đối thủ có thể chiếu hết ở đâu?'
 if(risk)return 'Có quân nào của bạn đang bị tấn công mà khó bắt lại không?'
 if(!history.length)return 'Bạn muốn kiểm soát trung tâm bằng tốt hay bằng quân nhẹ?'
 if(history.at(-1).captured)return 'Sau nước bắt quân vừa rồi, bạn có cần bắt lại ngay hay có đòn mạnh hơn?'
 if(history.length<14)return 'Bạn có thể đưa thêm quân nào ra mà vẫn giữ an toàn cho vua?'
 return 'Nước vừa rồi mở đường cho quân nào của đối thủ? Hãy kiểm tra các nước chiếu và bắt quân của cả hai bên.'
}
let archived=null,liveView=null,currentRecord=null,gameId=pref.gameId||newId()
let archiveRows=[],archiveFilter='all',archiveQuery='',archivePage=0
const outcomes={win:'Thắng',loss:'Thua',draw:'Hòa',unfinished:'Dở dang'}
const dateFormat=new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'})
const timeFormat=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const gameDate=g=>dateFormat.format(g.endedAt)+' · '+timeFormat.format(g.endedAt)
const shortDate=t=>dateFormat.format(t).split('/').slice(0,2).join('/')
const reviewDate=t=>timeFormat.format(t)+' ngày '+dateFormat.format(t)
const pendingKey='pendingGame:'
let writes=Promise.resolve()
function persistRecord(record,snapshot){
 // Keep a short recovery copy of new scoresheets until IndexedDB commits.
 const key=pendingKey+record.id
 if(!snapshot)try{localStorage.setItem(key,JSON.stringify(record))}catch{}
 writes=writes.then(()=>writeGame(record,snapshot)).then(()=>{
  try{localStorage.removeItem(key)}catch{}
 }).catch(()=>toast(snapshot?'Chưa lưu được phân tích. Hãy kiểm tra dung lượng ổ đĩa.':'Chưa lưu được lịch sử. Ứng dụng sẽ thử lại khi mở.'))
}
function restorePending(){
 try{
  for(const key of Object.keys(localStorage).filter(k=>k.startsWith(pendingKey))){
   const row=JSON.parse(localStorage.getItem(key))
   if(row?.id&&key===pendingKey+row.id)persistRecord(row)
  }
 }catch{toast('Không đọc được ván chờ lưu.')}
}
function archiveLive(endedAt){
 if(archived||currentRecord||!history.length)return
 const op=opening(history)
 currentRecord=gameRecord(game,history,{player,level,own,id:gameId,endedAt,opening:op?op.code+' · '+op.name:''})
 if(system)currentRecord.system=systems.record(system,history)
 if(!endedAt){
  persistRecord(currentRecord)
  // Save a completed set of live evaluations even if the learner is
  // switching branches before the game is over.
  if(system&&!game.isGameOver()&&own.some(Boolean)){
   updateKeys()
   const values=keys.map(k=>readings.get(k))
   if(values.every(Boolean))storeResults({record:currentRecord,values,scores:summarize(history,values),solved:new Set()})
  }
 }
}
function startFresh(){
 archiveLive()
 clearRecap();currentRecord=null;gameId=newId();game=new Chess();own=[];system=null;pastSystemGames=[]
}
async function showGames(){
 modal('Lịch sử ván',`<section id="archive">${mixButton()}
  <div class="archiveSearch"><input type="search" id="findGame" placeholder="Khai cuộc, màu quân, ngày…" aria-label="Tìm ván cờ" value="${esc(archiveQuery)}">
  <select id="filterGames" aria-label="Lọc ván cờ">${Object.entries({all:'Tất cả',pending:'Cần sửa',...outcomes}).map(([v,t])=>`<option value="${v}" ${v===archiveFilter?'selected':''}>${t}</option>`).join('')}</select></div>
  <div id="pastGames"><p>Đang đọc các ván đã lưu…</p></div></section>`)
 const container=$('#pastGames')
 archiveRows=[]
 $('#findGame').oninput=e=>{archiveQuery=e.target.value;archivePage=0;drawGames()}
 $('#filterGames').onchange=e=>{archiveFilter=e.target.value;archivePage=0;drawGames()}
 try{
  await writes
  const rows=await listGames()
  if(!dlg.open||container!==$('#pastGames'))return
  archiveRows=rows.sort((a,b)=>b.endedAt-a.endedAt)
  drawGames()
 }catch{container.innerHTML='<p>Chưa mở được lịch sử trên máy. Hãy thử lại.</p>'+btn('archive','Thử lại',RotateCcw,'Thử lại')}
}
function drawGames(){
 const matches=archiveRows.filter(g=>matchesGame(g,archiveFilter,archiveQuery,gameDate(g)))
 const size=5,pages=Math.max(1,Math.ceil(matches.length/size))
 archivePage=Math.min(Math.max(archivePage,0),pages-1)
 const items=matches.slice(archivePage*size,(archivePage+1)*size)
 const rows=items.map(g=>{
  const p=g.progress
  const label=p?.score!=null?p.score.toFixed(1).replace('.',',')+'%':''
  const due=p&&p.total>p.remaining&&(p.reviewAt??0)<=Date.now()
  const note=!p?'Xem phân tích':p.remaining?p.remaining+' lỗi cần sửa':due?'Đến hạn ôn':p.total?'Đã sửa hết':'Không có lỗi'
  return `<button class="pastGame" data-a="replay-${g.id}">
   <span class="gameInfo"><span class="pastTop"><b class="${g.outcome}">${outcomes[g.outcome]}</b><time>${gameDate(g)}</time></span>
   <strong>${esc(g.opening||'Ván cờ')}</strong>
   <small>${disc(g.player)} ${side(g.player)} · Cấp ${g.level} · ${g.moves.length} lượt</small></span>
   <span class="pastScore"><b>${label}</b><small class="${p?.remaining||due?'gold':''}">${note}</small></span>${icon(ChevronRight,15)}</button>`
 }).join('')
 $('#pastGames').innerHTML=`<div class="pagebar"><small>${matches.length} ván · Mới nhất trước</small>${pages>1?btn('pastprev','Trang trước',ChevronLeft,'','bare',!archivePage)+'<span>'+(archivePage+1)+' / '+pages+'</span>'+btn('pastnext','Trang sau',ChevronRight,'','bare',archivePage===pages-1):''}</div>`+
  (rows||(!archiveRows.length?'<p>Chưa có ván nào. Ván kết thúc và ván đang chơi khi bạn bắt đầu ván mới sẽ được lưu tự động trên máy.</p>':'<p>Không có ván phù hợp. Hãy thử từ khóa hoặc bộ lọc khác.</p>'))+
  (archived?btn('live','Về ván hiện tại',ArrowLeft,'Về ván hiện tại','wide'):'')
}
function stopView(){
 reset();endDrag()
 if(run){run=null;judge.cancel()}
}
async function viewGame(id){
 const record=archiveRows.find(g=>g.id===id),container=$('#pastGames')
 if(!record||!container)return
 let replay,snapshot
 try{
  replay=replayGame(record)
  await writes
  snapshot=await getReport(id)
 }catch{
  if(container===$('#pastGames'))container.innerHTML='<p>Không đọc được ván này. Các ván khác vẫn được giữ nguyên.</p>'+btn('archive','Trở lại',ArrowLeft,'Trở lại')
  return
 }
 if(!dlg.open||container!==$('#pastGames'))return
 dlg.close()
 if(!archived)liveView={game,history,player,level,flip,tab,paused,trial,review,study,exercise,report,hint,recap,selected,challenge,activeBook}
 stopView()
 archived={record,snapshot};recap=null
 game=replay;history=game.history({verbose:true})
 player=record.player;level=record.level;flip=player==='b';paused=false
 render()
}
function returnLive(){
 if(!liveView)return
 if(dlg.open)dlg.close()
 stopView()
 ;({game,history,player,level,flip,tab,paused,trial,review,study,exercise,report,hint,recap,selected,challenge,activeBook}=liveView)
 archived=liveView=null
 archiveFilter='all';archiveQuery='';archivePage=0
 render();resume()
}
function archiveTools(){
 const home=btn('live','Trở về ván hiện tại',ArrowLeft,mini?'Về ván':'Ván hiện tại','primary')
 if(mini)return home+btn('mini','Mở tổng kết',Maximize2,'Tổng kết')
 const more=btn('copy','Sao chép ván dạng PGN',Copy,'Chép PGN')
 return home+btn('flip','Xoay bàn',RefreshCw,'Xoay')+more
}

let recap=null
function clearRecap(){
 recap=null
 try{localStorage.removeItem('recap1')}catch{}
}
const isOver=()=>history.length>0&&(!!archived||game.isGameOver())
function loadRecap(){
 if(!isOver())return
 const key=keys.at(-1)
 if(recap?.key===key)return
 recap={key,focus:player,solved:new Set(),streaks:{},reviews:{},scores:null}
 try{
  const snapshot=archived?archived.snapshot:JSON.parse(localStorage.getItem('recap1'))
  if(snapshot?.key===key&&snapshot.values?.length===keys.length&&snapshot.values.every(v=>Number.isFinite(v?.white))){
   keys.forEach((k,i)=>readings.set(k,snapshot.values[i]))
   recap.solved=new Set(snapshot.solved||[])
   recap.streaks={...snapshot.streaks}
   recap.reviews={...snapshot.reviews}
  }
 }catch{}
}
function storeResults({record,values,solved,scores,streaks,reviews}){
 const snapshot={key:'start '+record.moves.join(' '),values,solved:[...solved],streaks:{...streaks},reviews:{...reviews}}
 if(archived?.record.id===record.id)archived.snapshot=snapshot
 if(record.id===gameId){
  if(liveView)liveView.recap=null
  try{localStorage.setItem('recap1',JSON.stringify(snapshot))}catch{}
 }
 if(drill?.mix&&record.id===(archived?.record||currentRecord)?.id)recap=null
 const progress=progressFor(scores,solved,record.player,record.own,snapshot.reviews)
 if(record.system)progress.study=studyMetrics(scores,record.player)
 record.progress=progress
 persistRecord({...record,progress},snapshot)
}
function saveRecap(){
 const record=archived?.record||currentRecord
 if(record)storeResults({...recap,record})
}
function recapGraph(values){
 const points=values.map((v,i)=>[i*320/(values.length-1),28-24*Math.tanh(v.white/340)])
 const path=points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ')
 return `<svg viewBox="0 0 320 56" class="trend" role="img" aria-label="Ưu thế theo diễn biến ván. Trắng ở trên, Đen ở dưới."><path d="M0 28 L${path} L320 28 Z" fill="#7ce4ba" opacity=".16"/><path d="M0 28H320" stroke="#71848e" stroke-dasharray="4 4"/><polyline points="${path}" stroke="#80e1bd" stroke-linejoin="round" stroke-width="2" fill="none"/></svg>`
}
function updateRecap(){
 if(!isOver())return
 loadRecap()
 const panel=$('#endSummary'),values=keys.map(k=>readings.get(k))
 const complete=values.filter(Boolean).length
 if(complete<values.length){
  if(panel)panel.innerHTML=broken?'<p>Chưa thể chấm đủ vị trí. Không tính điểm từ dữ liệu thiếu.</p>'+btn('rescan','Thử lại',RotateCcw,'Phân tích lại'):
   `<p>Stockfish đang phân tích · ${complete} / ${values.length} vị trí</p><progress max="${values.length}" value="${complete}"></progress>`
  return
 }
 if(!recap.scores){
  recap.values=values
  recap.scores=summarize(history,values)
  saveRecap()
 }
 if(!panel||panel.dataset.complete)return
 panel.dataset.complete='true'
 const c=recap.focus,data=recap.scores[c]
 const cards=[player,other(player)].map(k=>{
  const s=recap.scores[k]
  return `<button data-a="results-${k}" aria-pressed="${k===c}" class="scoreCard"><span>${disc(k)}${k===player?'Bạn':'Máy'} · ${side(k)}</span><strong>${s.score==null?'—':s.score.toFixed(1).replace('.',',')+'%'}</strong><small>${s.errors.length} / ${s.moves.length} nước cần xem</small></button>`
 }).join('')
 const stats=[['slip','Chưa tối ưu','?!'],['mistake','Sai lầm','?'],['blunder','Lỗi lớn','??']].map(([k,t,s])=>`<span>${badge([s,t,k])} ${t} <b>${data.counts[k]}</b></span>`).join('')
 const pending=data.errors.find(row=>!recap.solved.has(row.i))
 const errors=data.errors.map(row=>{
  const {m,rating,i}=row
  const review=recap.reviews[i]
  const status=recap.solved.has(i)?(review?.dueAt>Date.now()?' · Ôn '+shortDate(review.dueAt):' · Đến hạn ôn'):recap.streaks[i]!=null?' · '+recap.streaks[i]+'/'+TARGET:''
  return `<div class="problem">${btn('reason-'+i,'Giải thích '+m.san,null,badge(rating)+'<span><strong>'+moveNumber(i)+' '+m.san+'</strong><small>'+rating[1]+status+'</small></span>','problemName')}
   ${btn('explainmove-'+i,'Vì sao sai?',null,'Vì sao?','quiet')}
   ${btn('fix-'+i,'Thử lại '+m.san,recap.solved.has(i)?Check:RotateCcw,'Thử lại',recap.solved.has(i)?'active':'')}</div>`
 }).join('')
 panel.innerHTML=`<div class="eyebrow recapTitle">Độ chính xác ước tính <span>${history.length} lượt</span></div>
 <div class="scores">${cards}</div>
 <div class="stats">${stats}</div>
 ${pathCoach.summary(archived?.record||currentRecord,recap.scores,archived)}
 ${data.errors.length?btn('fix-'+(pending||data.errors[0]).i,'Luyện lại các lỗi',Target,pending?'Luyện lại bên '+side(c)+' · '+data.errors.filter(row=>!recap.solved.has(row.i)).length+' nước':'Ôn lại các nước đã sửa','primary wide'):'<p class="good">Không có nước nào bị chấm lỗi cho '+side(c)+'.</p>'}
 ${errors}
 ${fold('Diễn biến ưu thế',recapGraph(values)+'<small>Trên đường giữa là Trắng có lợi. Dưới đường giữa là Đen có lợi. Thời gian chạy từ trái sang phải.</small>')}
 ${fold('Cách tính độ chính xác','<p>Điểm trung bình các nước của mỗi bên. Mỗi nước được tối đa 100 điểm, giảm theo mức mất lợi thế do Stockfish ước tính. Nước tốt nhất vẫn được trọn điểm ngay cả khi đang thua. Cờ Nhỏ dùng thang điểm riêng.</p>')}
 ${openingBox()}`
}
function mixButton(){
 return btn('mix','Luyện lỗi ngẫu nhiên từ tất cả các ván',Shuffle,'Luyện lỗi ngẫu nhiên','mixLink wide')
}
function startMix(filter=null){
 enterPractice()
 const mix={filter,games:null,cursor:0,items:[],failed:0,scope:'today',scanText:'Đang đọc lịch sử…'}
 drill={repair:true,mix,stage:'setup',color:player,flipped:player==='b',g:new Chess(),path:[],index:0,mine:false}
 practiceTurn()
}
async function prepareMix(){
 const d=drill,m=d.mix,id=token
 if(m.complete||m.workToken===id||paused||hidden)return
 m.workToken=id
 const active=()=>id===token&&drill===d&&!hidden&&!paused
 const notify=text=>{
  m.scanText=text
  const line=$('#mixScan')
  if(line)line.textContent=text
 }
 if(!m.games){
  try{
   await writes
   if(!active())return
   const records=await listGames()
   if(!active())return
   m.games=records.filter(r=>!m.filter||m.filter.has(r.id)).sort((a,b)=>Number(!!b.progress)-Number(!!a.progress)||b.endedAt-a.endedAt)
  }catch{
   if(active()){m.readFailed=true;m.complete=true;render()}
   return
  }
 }
 while(active()&&m.cursor<m.games.length){
  const record=m.games[m.cursor]
  try{
   const snapshot=await getReport(record.id)
   if(!active())return
   const saved=usableReport(record,snapshot)
   const moves=replayGame(record).history({verbose:true})
   let data=snapshot
   if(!saved){
    const progress=(i,n)=>notify('Stockfish đang chấm ván '+(m.cursor+1)+' / '+m.games.length+' · '+i+' / '+n+' vị trí')
    progress(0,moves.length+1)
    data=await analyzeRecord(record,async(g,key)=>{
     if(!active())throw new Error('Dừng')
     const value=readings.get(key)||evaluation(g,(await engine.search(g,0,true,true)).top)
     if(!active())throw new Error('Dừng')
     return value
    },progress)
    if(!active())return
   }
   const {source,items}=collectProblems(record,moves,data)
   if(!saved)storeResults(source)
   m.items.push(...items)
  }catch{
   if(!active())return
   m.failed++
  }
  m.cursor++
  if(!active())return
  notify('Đã đọc '+m.cursor+' / '+m.games.length+' ván')
  if(m.cursor===m.games.length||m.cursor%10===0||!record.progress||m.cursor===1||!m.shown&&m.items.length){
   m.shown=m.items.length
   renderMixStage()
  }
 }
 if(active()){
  m.complete=true
  renderMixStage()
 }
}
function beginRound(mode){
 const m=drill.mix
 const input=mode==='mixmiss'?m.round.skipped:mode==='mixcontinue'?m.round.pending:m.items
 const round=new MixedRound(input,mode==='mixstart'?m.scope:'today')
 if(!round.total)return
 m.round=round
 openMixedProblem(m)
}
function openMixedProblem(m){
 const entry=m.round.current
 reset();endDrag()
 if(!entry){
  drill.stage='done';drill.mine=false;drill.hint=false;drill.done=true
 }else{
  drill=repairPosition(entry.row,entry.source.moves)
  drill.mix=m
 }
 render()
}
function mixedAction(a){
 const d=drill,m=d.mix
 if(a==='back'){leavePractice();return}
 if(a==='pause'){paused=!paused;abort();selected='';practiceTurn();return}
 if(paused)return
 if(a==='mixretry'){leavePractice();startMix(m.filter);return}
 if(a==='mixfilter'||a==='mixtoday'||a==='mixdue'){
  m.scope=a==='mixfilter'?'pending':a==='mixdue'?'due':'today'
  renderMixStage();return
 }
 if(['mixstart','mixmiss','mixcontinue'].includes(a)){beginRound(a);return}
 if(a==='mixoptions'){
  abort();d.stage='setup';d.done=false;d.g=new Chess();d.path=[];d.index=0;d.last=null
  practiceTurn();return
 }
 if(d.stage)return
 if(a==='nextproblem'){m.round.next();openMixedProblem(m);return}
 if(a==='undo'||a==='repairagain'){openMixedProblem(m);return}
 if(((a==='hint'&&d.mine)||a==='explain')&&m.round.miss())storeResults(m.round.current.source)
 repairAction(a)
}
function renderMixStage(){
 const d=drill,m=d.mix,r=m.round,now=Date.now(),next=nextReview(m.items,now)
 const back=btn('back','Thoát luyện tập',ArrowLeft,'Trở về')
 const heading=d.stage==='setup'?(m.filter?'Luyện lỗi của hệ':'Luyện lỗi ngẫu nhiên'):'Kết quả lượt tập'
 $('#tabs').innerHTML=`<div class="trainHead">${icon(Shuffle)} ${heading}</div>`
 const upcoming=next?'<p class="nextReview">Lần ôn kế tiếp · '+reviewDate(next)+'</p>':''
 let body='',foot=''
 if(paused){
  body=title(Pause,'Tạm dừng')
  foot=btn('pause','Tiếp tục',Play,'Tiếp tục','primary')
 }else if(d.stage==='done'){
  const pending=r.pending.length
  body=`<div class="mixTotal"><strong>${r.total-pending} / ${r.total}</strong><span>thế hoàn thành</span></div>
   ${r.remembered+r.forgotten?'<div class="mixStat">Đến hạn và vẫn nhớ <b>'+r.remembered+'</b></div><div class="mixStat">Đưa lại vào danh sách cần luyện <b>'+r.forgotten+'</b></div>':''}
   <div class="mixStat">Lần tự đi đúng <b>${r.direct}</b></div>
   <div class="mixStat">Lần đi đúng sau gợi ý hoặc thử lại <b>${r.assisted}</b></div>
   <div class="mixStat">Thế bỏ qua <b>${r.skipped.length}</b></div>
   <p>${pending?'Còn '+pending+' thế cần ôn. Tiến độ của từng thế đã được lưu.':'Bạn đã hoàn thành lượt tập này.'}</p>`+upcoming+
   (r.skipped.length&&pending!==r.skipped.length?btn('mixmiss','Ôn riêng thế đã bỏ qua',RotateCcw,'Ôn riêng '+r.skipped.length+' thế bỏ qua','wide'):'')
  foot=(pending?btn('mixcontinue','Tập tiếp các thế còn lại',RotateCcw,'Tập tiếp · '+pending+' thế','primary'):'')+
   btn('mixoptions','Xem lịch ôn',History,m.complete?'Lịch ôn':'Chấm tiếp',pending?'':'primary')
 }else if(m.readFailed||m.complete&&!m.games.length){
  body=title(History,m.readFailed?'Chưa đọc được lịch sử':'Chưa có ván đã lưu')+
   (m.readFailed?'<p>Hãy thử đọc lại lịch sử trên máy.</p>':'<p>Khi bạn kết thúc ván hoặc chuyển sang ván khác, các lỗi của bạn sẽ xuất hiện ở đây.</p>')
  foot=m.readFailed?btn('mixretry','Tải lại',RotateCcw,'Thử lại'):back
 }else{
  const counts={today:reviewPool(m.items,'today',now).length,pending:reviewPool(m.items,'pending',now).length,due:reviewPool(m.items,'due',now).length}
  const count=counts[m.scope],all=uniqueProblems(m.items)
  const sources=new Set(m.items.map(x=>x.source.record.id)).size
  const scopes=[['today','Hôm nay','mixtoday'],['pending','Chưa sửa','mixfilter'],['due','Đến hạn','mixdue']]
  const caption=m.scope==='due'?'Chỉ kiểm tra các thế đã đến hạn ôn.':m.scope==='pending'?'Chỉ luyện những lỗi chưa sửa.':'Trộn lỗi chưa sửa với các thế đã đến hạn ôn.'
  body=`<div class="mixTotal"><strong>${all.length} thế</strong><span>${sources} ván có lỗi</span></div>
   <div class="reviewScopes" role="group" aria-label="Chọn thế để luyện">
    ${scopes.map(([key,name,act])=>`<button data-a="${act}" aria-pressed="${m.scope===key}"><span>${name}</span><strong>${counts[key]}</strong></button>`).join('')}
   </div>
   <p class="scopeCaption">${caption}</p>
   ${upcoming}
   <div class="mixRule"><strong>Ôn sau 1 ngày, 3 ngày, rồi mỗi 7 ngày.</strong>
   <p>Mỗi lần tự giải đúng sẽ hẹn mốc kế tiếp. Đi sai hoặc xem trợ giúp sẽ đưa thế đó về 0/${TARGET} để luyện lại sau ${REVIEW_GAP} thế khác nếu đủ bài.</p></div>`
  if(!m.complete)body+=`<p id="mixScan">${esc(m.scanText)}</p><progress max="${m.games?.length||1}" value="${m.cursor}"></progress>`+
   (count?'<p>Đợi để lấy đủ các ván, hoặc tập ngay với những thế đã có.</p>':'')
  else{
   body+='<p class="good">Đã đọc '+(m.cursor-m.failed)+' / '+m.cursor+' ván trong lịch sử.</p>'
   if(m.failed)body+='<p>'+m.failed+' ván chưa chấm được.</p>'+btn('mixretry','Thử lại',RotateCcw,'Thử lại','wide')
   if(!count&&!m.failed)body+='<p>'+(!all.length?'Chưa tìm thấy nước nào của bạn bị chấm lỗi.':!counts.today?'Đã hoàn thành các thế cần tập hôm nay.':'Chọn Hôm nay để xem các thế còn cần tập.')+'</p>'
  }
  foot=btn('mixstart','Bắt đầu tập',Shuffle,count?(m.complete?'Bắt đầu':'Tập ngay')+' · '+count+' thế':m.complete?'Chưa có thế cần tập':'Đang tìm thế cờ…','primary',!count)
  if(m.complete&&next&&!hidden){
   clearTimeout(practiceTimer)
   practiceTimer=setTimeout(()=>{if(drill===d&&d.stage==='setup'&&!hidden&&!paused)renderMixStage()},Math.min(3600000,next-now+50))
  }
 }
 $('#tools').innerHTML=back+(mini?btn('mini','Mở rộng',Maximize2,'Mở rộng'):'')
 $('#content').innerHTML=body
 $('#foot').innerHTML=foot
}

function openRepair(index,explainNow=false){
 const row=recap.scores[recap.focus].errors.find(item=>item.i===index)
 if(!row)return
 reset();paused=false
 drill=repairPosition(row,history)
 if(explainNow){drill.phase='explain';drill.mine=false}
 render()
}
function repairExit(){
 abort();drill=null;paused=false;selected='';tab='coach';render()
}
function repairLine(kind){
 const d=drill,{row:r}=d
 const line=kind==='original'?[r.m,...sequence(r.m.after,r.post.line)]:
  kind==='better'?sequence(r.m.before,r.pre.line):[d.attempted,...sequence(d.attempted.after,d.after?.line)]
 d.demo={kind,line,i:0}
 d.mine=false;d.hint=false
 repairStep(0)
}
function repairStep(i){
 const d=drill,demo=d.demo
 demo.i=Math.max(-1,Math.min(demo.line.length-1,i))
 const steps=demo.line.slice(0,demo.i+1)
 d.path=d.original.slice(0,d.row.i).concat(steps);d.index=d.path.length
 d.last=steps.at(-1)
 d.g=new Chess(d.last?.after||d.row.m.before)
 render()
}
async function tryRepair(m){
 const d=drill,r=d.row
 abort();endDrag();selected=''
 const id=token
 d.mine=false;d.hint=false;d.attempted=m;d.phase='checking'
 d.g=prefix(r.i,d.original);play(d.g,uci(m));d.last=m;d.path=d.original.slice(0,r.i).concat(m);d.index=r.i+1
 render()
 try{
  const exact=uci(m)===r.pre.move
  const post=uci(m)===uci(r.m)?r.post:exact?null:d.g.isGameOver()?evaluation(d.g):evaluation(d.g,(await engine.search(d.g,0,true)).top)
  if(id!==token||d!==drill)return
  d.after=post
  d.accepted=judgeRetry(r,m,post)
  if(mini&&!d.mix)toast(d.accepted.ok?'Đã sửa đúng':'Vẫn cần cải thiện')
  d.phase='checked'
  if(d.mix){
   const round=d.mix.round
   if(d.accepted.ok?round.accept():round.miss())storeResults(round.current.source)
   if(mini)toast(round.streak===TARGET?(round.reviewDay!==null?'Vẫn nhớ':'Đã sửa'):(d.accepted.ok?'Đúng':'Ôn lại')+' · '+round.streak+'/'+TARGET)
  }else if(d.accepted.ok&&recap.streaks[r.i]==null&&!recap.solved.has(r.i)){
   recap.solved.add(r.i);scheduleReview(recap,r.i);saveRecap()
  }
 }catch(e){
  if(id!==token||d!==drill)return
  d.phase='failed'
 }
 render()
}
function repairAction(a){
 const d=drill
 if(a==='back'){repairExit();return}
 if(a==='flip'){d.flipped=!d.flipped;render();return}
 if(a==='pause'){paused=!paused;abort();selected='';render();if(!paused)resume();return}
 if(paused)return
 if(a==='hint'&&d.mine){selected='';d.hint=true;render();return}
 if(a==='undo'||a==='repairagain'){openRepair(d.row.i);return}
 if(a==='explain'){d.phase='explain';d.mine=false;d.hint=false;selected='';render();return}
 if(a==='original'||a==='better'||a==='attempted'){repairLine(a);return}
 if(a==='repairreturn'){
  d.demo=null;d.g=new Chess(d.attempted?.after||d.row.m.before)
  d.last=d.attempted||d.original[d.row.i-1]
  d.path=d.original.slice(0,d.row.i).concat(d.attempted?[d.attempted]:[]);d.index=d.path.length
  render();return
 }
 if(d.demo&&(a==='prev'||a==='next')){repairStep(d.demo.i+(a==='prev'?-1:1));return}
 if(a==='nextproblem'){
  const rows=recap.scores[d.color].errors
  const order=rows.slice(rows.indexOf(d.row)+1).concat(rows.slice(0,rows.indexOf(d.row)))
  const next=order.find(row=>!recap.solved.has(row.i))
  if(next)openRepair(next.i);else repairExit()
 }
}
function streakPanel(round){
 const n=round.streak,done=n===TARGET,review=round.reviewDay!==null
 const {source,row}=round.current
 if(review&&!round.correct&&!round.helped){
  return `<section class="streak recall"><div><strong>Ôn trí nhớ</strong><b>${round.reviewDay?'Mốc '+round.reviewDay+' ngày':'Lần đầu'}</b></div><p>Hãy tự tìm nước đi. Xem gợi ý hoặc lời giải sẽ đưa thế này về 0/${TARGET}.</p></section>`
 }
 let note=''
 if(round.needsReview){
  if(review)note='Đã đưa vào danh sách cần luyện. '
  if(!round.gap)note+='Chỉ còn thế này. Bạn có thể ôn tiếp ở lượt sau.'
  else if(round.helped)note+='Thế này sẽ trở lại sau '+round.gap+' thế khác.'
  else note+='Cần tự đi đúng thêm '+(TARGET-n)+' lần khi gặp lại thế này.'
 }else if(done&&source.reviews[row.i]){
  const {days,dueAt}=source.reviews[row.i]
  note='Ôn lại sau '+days+' ngày · '+reviewDate(dueAt)+'.'
 }
 return `<section class="streak"><div><strong>${done?(review?'Vẫn nhớ':'Đã sửa'):'Tự đi đúng liên tiếp'}</strong>
  <span class="streakSteps" aria-hidden="true">${Array.from({length:TARGET},(_,i)=>'<i class="'+(i<n?'filled':'')+'"></i>').join('')}</span>
  <b>${n} / ${TARGET}</b></div>${note?'<p>'+note+'</p>':''}</section>`
}
function renderRepair(){
 const d=drill,r=d.row,round=d.mix?.round
 const rows=round?round.queue:recap.scores[d.color].errors,pos=round?round.index+1:rows.indexOf(r)+1
 const back=round?btn('back','Thoát luyện tập',ArrowLeft,'Trở về'):btn('back','Về tổng kết',ArrowLeft,'Tổng kết')
 const retry=btn('repairagain','Đi lại từ vị trí gốc',RotateCcw,'Đi lại','primary')
 const skip=round&&!round.correct&&!round.helped
 const next=round?btn('nextproblem',skip?'Bỏ qua thế này':rows.length===1?'Xem kết quả':'Thế tiếp theo',ArrowRight,
  rows.length===1?(skip?'Bỏ qua & kết thúc':'Kết quả'):skip?'Bỏ qua':'Thế tiếp',round.correct?'primary':''):
  rows.some(x=>x!==r&&!recap.solved.has(x.i))?btn('nextproblem','Sang lỗi khác',ArrowRight,'Lỗi tiếp'):''
 $('#tools').innerHTML=mini&&!d.mine?back+retry+btn('mini','Mở rộng',Maximize2,'Xem'):
  back+btn('flip','Xoay bàn',RefreshCw,'Xoay')+(d.mine?btn('hint','Gợi ý',Lightbulb,'Gợi ý','',paused):'')
 $('#tabs').innerHTML=`<div class="trainHead">${round?icon(Shuffle)+' Luyện ngẫu nhiên':icon(Target)+' Sửa lỗi'} <span>${round?'Lượt '+pos:pos+' / '+rows.length} · ${side(d.color)}</span></div>`
 let body='',foot=''
 if(paused){
  body=title(Pause,'Tạm dừng')
  foot=btn('pause','Tiếp tục',Play,'Tiếp tục','primary')
 }else if(d.demo){
  const {kind,i,line}=d.demo,m=line[i]
  body=title(History,(kind==='original'?'Nước cũ và phản đòn':kind==='better'?'Phương án tốt hơn':'Nước vừa thử')+' · '+(i+1)+' / '+line.length)+
   '<div class="row steps">'+btn('prev','Lùi',ChevronLeft,'Trước','',i<0)+btn('next','Tiếp',ChevronRight,'Sau','',i>=line.length-1)+'</div>'+
   (m?moveBlock(m,side(m.color)+' · '+m.san,m.color===d.color?'advice':'forecast'):'<p>Vị trí trước khi đi.</p>')+
   '<small>Đây là diễn biến minh họa. Ván đã kết thúc được giữ nguyên.</small>'
  foot=btn('repairreturn','Trở về giải thích',ArrowLeft,'Trở lại')+retry
 }else if(d.mine){
  const previous=d.original[r.i-1]
  body=`<div class="eyebrow">Nước ${Math.floor(r.i/2)+1} · ${side(d.color)} đi ${badge(r.rating)}</div><h2>Tìm nước tốt hơn</h2>
  ${previous?'<p>'+side(previous.color)+' vừa đi '+label(previous).toLowerCase()+'.</p>':''}
  <p>Bàn cờ đang ở ngay trước lỗi. Hãy đi một nước khác để cải thiện thế cờ.</p>`+
  (d.hint?moveBlock(d.next,'Gợi ý của Stockfish','advice'):'<small>Máy cũng chấp nhận phương án khác nếu đánh giá đủ tốt.</small>')
  foot=btn('explain','Xem lời giải',GraduationCap,'Vì sao sai?')+next
 }else if(d.phase==='checking'){
  body='<p class="loading">Đang đánh giá nước vừa thử…</p>'
  foot=retry
 }else if(d.phase==='failed'){
  body='<p>Chưa thể chấm nước thử. Hãy thử lại.</p>';foot=retry
 }else{
  if(d.phase==='checked'){
   const m=d.attempted,ok=d.accepted.ok
   body=title(ok?Check:TriangleAlert,ok?(d.accepted.exact?'Đúng nước tốt nhất':'Phương án tốt'):'Vẫn cần cải thiện',ok?'good':'gold')+
    (d.accepted.exact?'':'<p><b>'+label(m)+'.</b> '+(ok?whyMove(m):uci(m)===uci(r.m)?'Bạn vừa lặp lại nước trong ván.':matchReason({...r,m,post:d.after}))+'</p>')
   if(ok&&d.after)body+='<p>'+meter(d.after).name+' · '+meter(d.after).text+'</p>'
   if(!ok&&uci(m)!==uci(r.m))body+=btn('attempted','Xem phản đòn',Play,'Xem phản đòn','quiet')
  }
  body+=`<section class="moveCard forecast"><div class="cardCaption">${badge(r.rating)} ${r.rating[1]} · ${moveNumber(r.i)} ${r.m.san}</div>
   <p><b>${label(r.m)}</b></p><p>${matchReason(r)}</p>
   <small class="scoreChange">${meter(r.pre).name} (${meter(r.pre).text}) → ${meter(r.post).name} (${meter(r.post).text})</small>
   ${btn('original','Xem nước cũ và phản đòn',Play,'Xem trên bàn','quiet')}</section>
   <section class="moveCard advice"><div class="cardCaption">${d.accepted?.exact?'Bạn vừa đi':'Đề xuất'} · ${d.next.san}</div><p><b>${label(d.next)}</b></p>
   <p>${whyMove(d.next)}</p>${btn('better','Xem cách cải thiện',Play,'Xem trên bàn','quiet')}</section>`
  foot=retry+next
 }
 if(round&&!paused&&!d.demo){
  const record=round.current.source.record
  const source='<div class="mixSource">'+icon(History,14)+gameDate(record)+' · Cấp '+record.level+'</div>'
  if(d.mine)body=source+body
  else if(d.phase==='explain'||d.phase==='checked')body+=source
  body=streakPanel(round)+body
 }else if(!round&&d.accepted?.ok&&recap.streaks[r.i]!=null&&!recap.solved.has(r.i)&&!d.demo&&!paused){
  body='<p>Chuỗi tự giải '+recap.streaks[r.i]+'/'+TARGET+' được giữ nguyên. Vào Luyện lỗi ngẫu nhiên để hoàn thành.</p>'+body
 }
 $('#content').innerHTML=body;$('#content').scrollTop=0;$('#foot').innerHTML=foot
}


const judge=new Engine(stockfish,true), readings=new Map()
let grading=pref.grading!==false,run=null,broken=false,keys=[],keyHistory
function canGrade(){
 return !plan&&(grading&&(!auto||system)||isOver())&&!hidden&&!paused&&!drill&&!exercise&&!trial&&!study&&review===null&&history.length>0
}
function updateKeys(){
 if(history===keyHistory)return
 keyHistory=history
 keys=['start']
 for(const m of history)keys.push(keys.at(-1)+' '+uci(m))
 broken=false
}
function gradeAt(i){return grade(history[i],readings.get(keys[i]),readings.get(keys[i+1]))}
function badge(g){
 return g?`<span class="moveMark ${g[2]}" title="${g[1]}" aria-label="${g[1]}">${g[0]}</span>`:''
}
function boardGrades(){
 for(const mark of board.querySelectorAll('.moveMark'))mark.remove()
 if(!canGrade())return
 updateKeys()
 const last=history.length-1
 for(let i=last;i>=Math.max(0,last-1);i--){
  const m=history[i],g=gradeAt(i)
  if(!g||i<last&&(history[last].to===m.to||m.color!==player))continue
  const tile=board.querySelector('[data-sq="'+m.to+'"]')
  if(tile?.querySelector('piece.'+(m.color==='w'?'white':'black')))tile.insertAdjacentHTML('beforeend',badge(g))
 }
}
function gauge(v){
 const {name,text,width}=meter(v)
 return `<section class="evaluation"><div class="evalTitle"><strong>${broken&&!v?'Chưa có đánh giá':name}</strong><b>${text}</b></div>
 <div class="evalBar" aria-label="${name}" title="Trắng bên trái, Đen bên phải"><div style="width:${width}%"></div></div>
 <div class="evalFoot"><span>${disc('w')} Trắng</span><span>Đen ${disc('b')}</span></div></section>`
}
function gradePanel(){
 const n=history.length
 let rows=''
 for(let i=Math.max(0,n-2);i<n;i++){
  const m=history[i],g=gradeAt(i),v=readings.get(keys[i+1])
  const who=m.color===player?'Bạn':'Máy'
  rows+=`<button class="graded" data-a="actual-${i+1}" title="Xem phân tích sau ${m.san}" ${opponent()?'disabled':''}>
  <div class="chessIcon">${piece({type:m.piece,color:m.color})}</div>
  <span class="gradedMove"><small>${who} · ${side(m.color)}</small><strong>${label(m)}</strong></span>
  <span class="gradeResult">${g?badge(g)+g[1]:broken?'—':'Đang chấm…'}<small>${v?meter(v).text:''}</small></span></button>`
 }
 return gauge(readings.get(keys[n]))+rows
}
function refreshGrades(){
 if(!canGrade())return
 boardGrades()
 if(isOver())updateRecap()
 const panel=$('#feedback')
 if(panel)panel.innerHTML=gradePanel()
 awaitingGrade?.()
 const planSlot=$('#currentPlan[data-pending]')
 const reading=planSlot&&!diagram.active&&!planSlot.querySelector('details[open]')&&readings.get(keys[history.length])
 if(reading?.line?.length)planSlot.outerHTML=currentPlan()
 if(system&&!archived)pathCoach.feedback(history,player,i=>readings.get(keys[i]))
 for(const slot of document.querySelectorAll('[data-mark]'))slot.innerHTML=badge(gradeAt(+slot.dataset.mark))
}
function syncGrades(){
 if(!canGrade()){
  if(run){run=null;judge.cancel()}
  return
 }
 updateKeys()
 refreshGrades()
 if(run&&!keys.includes(run.key)){run=null;judge.cancel()}
 if(run||broken||opponent())return
 const n=history.length
 for(let i=isOver()?0:Math.max(0,n-2);i<=n;i++){
  if(readings.has(keys[i]))continue
  const task=run={key:keys[i]}
  const g=prefix(i)
  // Let a just-requested computer move or full coach analysis go first.
  const work=Promise.resolve().then(()=>run!==task||g.isGameOver()?null:judge.search(g,0,true))
  work.then(result=>{
   if(run!==task)return
   run=null
   const value=evaluation(g,result?.top)
   if(!value)broken=true
   else readings.set(task.key,value)
   syncGrades()
  }).catch(e=>{
   if(run!==task)return
   run=null
   if(e.name!=='AbortError')broken=true
   refreshGrades()
  })
  return
 }
}
function soloPanel(){
 const last=history.at(-1)
 const block=!last?`<div class="soloIntro">${icon(ChessKnight,45)}<h2>Bạn cầm ${side(player)}</h2><p>${opponent()?'Máy đang đi…':'Chọn một quân để bắt đầu.'}</p></div>`:
 grading?'<div id="feedback" aria-live="polite"></div>':
 `<section class="moveCard lastOnly"><div class="cardCaption">${last.color===player?'Bạn':'Máy'} vừa đi · ${side(last.color)}</div>
 <div class="cardMove"><div class="chessIcon">${piece({color:last.color,type:last.piece})}</div><strong>${label(last)}</strong><span>${last.san}</span></div></section>`
 const prompt=hint?.question?`<section class="moveCard advice"><div class="context">Gợi ý nhẹ ${btn('clear','Đóng gợi ý',X,'','bare')}</div><p>${hint.question}</p>${btn('hint','Hiện nước gợi ý',Lightbulb,'Hiện nước gợi ý','wide')}</section>`:''
 const info=grading?fold('Cách đọc điểm','<p>Điểm dương nghiêng về Trắng, điểm âm nghiêng về Đen. Một điểm xấp xỉ một tốt. M là số nước tới chiếu hết. Nhãn dựa trên so sánh nhanh của Stockfish trước và sau nước đi. Bấm từng nước để xem phân tích.</p>'):''
 return block+prompt+(last&&!system&&!opponent()?planFold(currentPlan()):'')+(last&&!hint&&!opponent()?'<div class="soloLinks">'+(opening()?btn('opening','Xem khai cuộc',BookMarked,'Xem khai cuộc','quiet'):'')+info+'</div>':'')
}
function liveCoach(){
 const last=history.at(-1)
 if(!last||opponent())return loading()
 const row=report?.reply
 const m=sequence(last.after,row?.line)[0]
 const response=m?moveBlock(m,(row.fromSystem?'Theo hệ · ':'Bạn nên thử · ')+side(player),'advice',
 '<div class="cardActions">'+btn('hint','Chỉ nước trên bàn',Lightbulb,'Chỉ trên bàn')+lineButton('reply',last.before,[uci(last),...row.line],'Xem tiếp')+'</div>'):
 (busy?loading():btn('hint','Tìm nước gợi ý',Lightbulb,'Gợi ý cho tôi','primary wide'))
 return moveBlock(last,'Máy vừa đi · '+side(last.color))+
 watch()+response+(system?'':planFold(currentPlan()))+openingBox()+
 (history.length>1?btn('actual-'+(history.length-1),'Xem lại nước của bạn',History,'Xem lại nước của bạn · '+history.at(-2).san,'quiet'):'')+
 btn('actual-'+history.length,'Xem lại nước máy',ScanEye,'Phân tích nước máy · '+last.san,'quiet')
}
function branch(m,row,key){
 if(!row?.line.length)return ''
 const reply=sequence(m.after,row.line)[0]
 if(!reply)return ''
 const alert=row.mate>0?'Chiếu hết trong '+row.mate+' nước':reply.captured?'Có thể bắt '+names[reply.captured]:reply.san.includes('+')?'Có thể chiếu vua':'Có thể đáp'
 const risk=risks(m,row,true)
 const explanation=risk.split('\n').filter(Boolean).map(t=>'<p>'+t+'</p>').join('')
 return moveBlock(reply,side(reply.color)+' · '+alert,'forecast',explanation?fold('Rủi ro và cách xử lý',explanation):'')+
 lineButton(key,m.before,[uci(m),...row.line],'Xem từng nước trên bàn')
}
function coach(){
 if(err)return `<p>${esc(err)}</p>${btn('retry','Thử lại',RotateCcw,'Thử lại')}`
 if(paused)return title(Pause,'Đã tạm dừng')+'<p>Bàn cờ được giữ nguyên.</p>'+btn('pause','Tiếp tục',Play,'Tiếp tục','primary')
 if(!trial&&review===null&&isOver())return (archived?'<div class="pastHeading">Ván đã lưu · '+gameDate(archived.record)+'</div>':'')+title(Flag,result(game)||'Ván dở dang','good')+'<div id="endSummary" aria-live="polite"></div>'
 if(hint?.m){
  const {m,top,alt}=hint
  const reply={line:top.line.slice(1),mate:top.mate<0?-top.mate:null}
  const second=sequence(m.before,alt?.line)[0]
  return '<div class="context">Gợi ý cho '+side(player)+btn('clear','Đóng gợi ý',X,'Đóng','quiet')+'</div>'+
   (m.san.endsWith('#')?'':watch())+moveBlock(m,top.fromSystem?'Theo hệ đã chọn':'Bạn nên thử','advice')+planFold(currentPlan())+branch(m,reply,'hint')+
   (second?fold('Cách khác · '+label(second),'<p>'+explain(second)+'</p>'+lineButton('alt',m.before,alt.line,'Xem cách khác')):'')
 }
 if(!trial&&review===null&&busy==='Đang tìm gợi ý')return loading()
 if(!auto&&review===null&&!trial)return soloPanel()
 if(review===null&&!trial&&(history.length||busy))return liveCoach()
 if(report){
  const {m,best,reply,end,n,alt,isTrial}=report
  const [tag,tone]=verdict(m,best,reply,end)
  const same=best?.line[0]===uci(m)
  const better=best&&!same?best:alt
  const altMove=sequence(m.before,better?.line)[0]
  const actual=history[n]
  const heading=isTrial?'Đang thử · Chưa đi':'Xem lại · Nước '+Math.ceil(n/2)
  const next=actual?moveBlock(actual,side(actual.color)+' đã đáp','actual',btn('actual-'+(n+1),'Xem bước tiếp theo',ChevronRight,'Phân tích nước này','quiet')):''
  return `<div class="context">${heading}<span class="badge ${tone}">${tag}</span></div>`+
   moveBlock(m,(isTrial?'Bạn thử đi':side(m.color)+' đã đi'))+next+
   (busy?loading():'')+(end?title(Flag,end):'')+
   (!end?planFold(coachAt(new Chess(m.after),player,n,{last:m,line:reply?.line,source:'Stockfish tại thế này'})):'')+
   (actual?fold('Nếu đi theo gợi ý của máy',branch(m,reply,'reply')):branch(m,reply,'reply'))+
   (altMove?fold((same?'Cách khác':'Nước đề xuất')+' · '+label(altMove),'<p>'+prevention(altMove)+' '+explain(altMove)+'</p>'+lineButton('better',m.before,better.line,'Xem phương án này')):'')+
   (reply?fold('Điểm trước và sau nước đi','<div class="numbers">Góc nhìn của '+side(m.color)+' <b>'+score(best)+' → '+score(reply,true)+'</b></div><small>Điểm dương có lợi cho '+side(m.color)+'. Một điểm xấp xỉ giá trị một tốt. Điểm chỉ là ước tính.</small>'):'')+
   openingBox()
 }
 if(system&&!archived&&review===null&&!history.length)return '<p>Bạn cầm '+side(player)+'. Bấm Gợi ý để xem nước vào hệ.</p>'
 if(review===0)return title(History,'Vị trí ban đầu')+'<p>Nhấn mũi tên phải để xem nước đầu tiên.</p>'
 return `<section class="intro"><div class="motif"><span></span>${icon(ChessKnight,54)}</div><small>HUẤN LUYỆN VIÊN</small><h2>Tranh trung tâm</h2><p>Đưa tốt đến <b>e4</b> hoặc <b>d4</b> để giữ trung tâm và mở đường cho tượng.</p></section>
 ${title(Focus,'Cách đi quân')}<p>Chọn quân rồi bấm ô có dấu chấm, hoặc kéo quân đến ô bạn muốn.</p>
 ${title(ArrowRightLeft,'Muốn cầm quân Đen?')}<p>Bấm <b>Đen</b> cạnh tên <b>Bạn</b> dưới bàn cờ. Máy sẽ cầm Trắng và đi trước.</p>
 ${btn('guide','Luật cờ',BookOpen,'Luật cờ & ký hiệu','link')}`
}
function loading(){return `<p class="loading">${busy}…</p>`}
function timeline(){
 if(!history.length)return title(History,'Chưa có nước đi')+'<p>Đi một nước để bắt đầu ghi ván. Chọn lại bất kỳ nước nào để xem giải thích.</p>'
 let out=(auto||review!==null||isOver()?openingBox():'')+'<p>Chọn nước để xem phân tích.</p><div class="list"><b>#</b><b>Trắng</b><b>Đen</b>'
 history.forEach((m,i)=>{
  if(!(i%2))out+='<small>'+(i/2+1)+'</small>'
  out+=btn('actual-'+(i+1),label(m),null,m.san+(canGrade()?'<span data-mark="'+i+'"></span>':''),(review??history.length)===i+1?'picked':'')
 })
 return out+'</div>'
}
function inspect(i){
 if(opponent())return toast('Chờ máy đi xong hoặc bấm Đi lại.')
 reset();review=i;paused=false
 if(i)analyze(i);else render()
}
function showLine(which){
 const m=hint?.m||report.m
 const line=which==='hint'?hint.top.line:which==='alt'?hint.alt.line:which==='reply'?[uci(m),...report.reply.line]:report.best.line[0]===uci(m)?report.alt.line:report.best.line
 study={start:m.before,line:sequence(m.before,line),i:which==='reply'&&review===null&&!trial?1:0}
 selected='';render()
}
function variation(){
 const {i,line}=study,m=line[i]
 return `<div class="context">${study.book?(i<study.bookEnd?'Chuỗi gốc · ':'Stockfish · ')+study.book.lesson.code:'Diễn biến giả định'} <span>${i+1} / ${line.length}</span></div>
 ${study.book?'<div class="studyName">'+esc(study.book.lesson.name)+'</div>':''}<div class="row steps">${btn('prev','Nước trước',ChevronLeft,'Trước','',i<0)}${btn('next','Nước sau',ChevronRight,'Sau','',i===line.length-1)}</div>`+
 (m?moveBlock(m,(m.color===team()?'Bạn':'Máy')+' · '+side(m.color),m.color===team()?'advice':'forecast'):title(History,'Trước khi đi'))+
 (study.book?planFold(coachAt(viewed(),team(),i+1,{last:m,line:line.slice(i+1,i+5),source:'Theo biến đang xem'}),team()):'')+
 '<div class="stepList">'+line.map((x,j)=>(j===study.bookEnd?'<small class="divider">Stockfish · Cách đối phó</small>':'')+btn('step-'+j,label(x),null,'<small>'+(j+1)+'</small>'+disc(x.color)+side(x.color)+'<strong>'+label(x)+'</strong>',j===i?'picked':'')).join('')+'</div>'
}
function library(){
 return btn('pathopen','Luyện theo hệ',Route,'Luyện theo hệ · Cả ván','primary wide')+mixButton()+btn('trainpicker','Luyện khai cuộc',GraduationCap,'Luyện khai cuộc','wide')+btn('catalog','Thư viện khai cuộc',BookMarked,'Thư viện khai cuộc · '+catalogue.length.toLocaleString('vi-VN'),'wide')+`<div class="eyebrow">Bài thực hành <span>${done.length} / ${lessons.length}</span></div><progress max="${lessons.length}" value="${done.length}"></progress>`+
 lessons.map(([name],i)=>`<button data-a="lesson-${i}" class="lesson"><span class="${done.includes(i)?'good':''}">${done.includes(i)?icon(Check):String(i+1).padStart(2,'0')}</span>${name}${icon(ChevronRight,15)}</button>`).join('')
}
function lessonPanel(){
 const e=exercise
 return title(BookOpen,'Bài '+(e.id+1)+' · '+side(e.color)+' đi')+`<h2>${e.title}</h2><p>${e.info}</p>`+
 (e.last?title(Check,'Chính xác · '+e.last.san,'good')+'<p>'+e.why+'</p>'+(e.id<lessons.length-1?btn('lesson-'+(e.id+1),'Bài tiếp theo',ArrowRight,'Bài tiếp theo','primary wide'):''):challenge?'<p class="gold">'+challenge+'</p>':'')+
 (e.show?'<p class="good">'+label(sequence(e.g.fen(),e.answer)[0])+'</p>':'')+
 btn('library','Danh sách bài tập',BookOpen,'Danh sách bài tập','wide')
}
function modal(t,html){
 boardTools.cancel()
 dlg.innerHTML=`<div class="modalhead"><h2>${t}</h2>${btn('close','Đóng',X,'','bare')}</div>${html}`
 if(!dlg.open)dlg.showModal()
}
let choices=[]
function promotion(moves){
 choices=moves
 modal('Chọn quân phong cấp','<div class="promote">'+moves.map((m,i)=>btn('promote-'+i,names[m.promotion],null,piece({color:m.color,type:m.promotion}))).join('')+'</div>')
}
function disc(c){return '<i class="disk '+c+'"></i>'}
function sidePicker(){
 return '<div class="sides" role="group" aria-label="Bạn cầm quân">'+['w','b'].map(c=>'<button data-a="side-'+c+'" title="Cầm quân '+side(c)+'" aria-pressed="'+(c===player)+'">'+disc(c)+side(c)+'</button>').join('')+'</div>'
}
function changeSide(color){
 if(color===player){if(dlg.open)dlg.close();return}
 if(!history.length&&!trial){takeSide(color,true);return}
 const t=side(color)
 const yourTurn=game.turn()===color
 modal('Cầm quân '+t+'?',(game.isGameOver()?'':'<p>Giữ nguyên thế cờ và đổi bên. '+(system?'Đổi bên sẽ ngừng theo dõi hệ này. ':'')+(yourTurn?'Bạn sẽ đi ngay.':'Máy sẽ đi nước tiếp theo.')+'</p>'+btn('keep-'+color,'Đổi bên trong ván này',ArrowRightLeft,'Đổi bên trong ván này','primary wide'))+
 '<p>Ván hiện tại sẽ được lưu trong Lịch sử ván. '+(color==='b'?'Máy cầm Trắng và đi trước.':'Bạn đi trước.')+'</p>'+btn('fresh-'+color,'Bắt đầu ván mới',Plus,'Ván mới · Bạn cầm '+t,'wide')+btn('close','Hủy',null,'Hủy','wide'))
}
function takeSide(c,fresh){
 if(dlg.open)dlg.close()
 reset();if(fresh)startFresh();else{system=null;pastSystemGames=[]}
 player=c;flip=c==='b';paused=false;save();render();resume()
}
function newGame(fresh){
 const lv=draft.level
 modal(fresh?'Ván mới':'Độ khó của máy',
 (fresh?'<h4>Bạn cầm quân</h4><div class="row">'+[['w','Trắng'],['b','Đen'],['r','Ngẫu nhiên']].map(([v,t])=>btn('color-'+v,t,null,(v==='r'?'':disc(v))+t,v===draft.color?'picked':'')).join('')+'</div>':'')+
 '<h4>Chọn cấp độ</h4><div class="levels">'+levels.map((l,i)=>btn('lv-'+(i+1),l,null,'<b>'+(i+1)+'</b>'+l,lv===i+1?'picked':'')).join('')+'</div>'+
 '<p>'+(lv<=4?'Cấp 1–4 kết hợp Stockfish với một số nước ngẫu nhiên để dễ tập chơi.':'Cấp 5–8 tăng dần sức mạnh và thời gian suy nghĩ của Stockfish 19 Lite.')+'</p>'+
 (fresh&&history.length?'<p class="good">Ván hiện tại sẽ được lưu trong Lịch sử ván.</p>':'')+
 btn(fresh?'start':'apply','Xác nhận',Check,fresh?'Bắt đầu':'Áp dụng','primary wide'))
}
function transferDialog(){
 modal('Chuyển dữ liệu','<p>Chuyển lịch sử ván, kết quả phân tích, lịch ôn, hệ đã lưu và bài đã giải giữa hai thiết bị bằng tệp riêng.</p>'+
  btn('export','Xuất tệp',null,'Xuất tệp','primary wide')+btn('import','Nhập tệp',null,'Nhập tệp','wide')+
  '<input type="file" hidden id="backup" accept=".json,application/json"><p>Chỉ thêm ván mới hoặc cập nhật phân tích mới hơn. Ván đang chơi được giữ nguyên.</p><p class="good" role="status" id="transferInfo"></p>')
 const picker=$('#backup'),info=$('#transferInfo')
 picker.onchange=async()=>{
  const f=picker.files[0]
  if(!f)return
  try{
   if(f.size>40*1024*1024)throw Error('Tệp vượt quá 40 MB.')
   info.textContent='Đang kiểm tra…'
   const incoming=parseBackup(JSON.parse(await f.text()),opening,lessons.length,systems)
   await writes
   const n=await mergeGames(incoming.games,gameId)
   done=[...new Set([...done,...incoming.done])]
   pathCoach.merge(incoming.systems)
   save();render()
   info.textContent='Đã thêm hoặc cập nhật '+n+' ván. Đã giải '+done.length+' bài.'
  }catch{info.textContent='Không thể nhập. Hãy kiểm tra tệp Cờ Nhỏ và dung lượng lưu trữ.'}
  picker.value=''
 }
}
async function exportBackup(){
 const info=$('#transferInfo')
 try{
  await writes
  const games=await Promise.all((await listGames()).map(async record=>({record,report:await getReport(record.id)})))
  const file=new Blob([JSON.stringify({format:'co-nho-1',games,done,systems:pathCoach.list()})],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file);a.download='co-nho-'+new Date().toISOString().slice(0,10)+'.json'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  info.textContent='Đã tạo tệp gồm '+games.length+' ván và '+done.length+' bài đã giải.'
 }catch{info.textContent='Chưa thể tạo tệp. Hãy thử lại.'}
}
function settings(){
 const option=(a,t,v)=>btn(a,t,null,t+'<b>'+v+'</b>','option')
 const keyRow=(k,action)=>'<div><kbd>'+k+'</kbd>'+action+'</div>'
 const keys=keyRow(hotkey,'Ẩn / hiện')+keyRow('Esc','Đóng / bỏ chọn')+keyRow('Ctrl+Z','Đi lại')+keyRow('← →','Xem lại nước đi')+
  (letters?Object.values(letterKeys).map(([k,label])=>keyRow(k,label)).join(''):'')
 modal('Tùy chỉnh',(WEB?'':option('zoom','Kích thước',['Nhỏ','Vừa','Lớn'][zoom]))+option('theme','Bàn cờ',['Ngọc','Gỗ','Biển'][theme])+option('coords','Tọa độ',coords?'Bật':'Tắt')+option('auto','Hỗ trợ khi chơi',auto?'Có HLV':'Tự đánh')+
 option('grades','Chấm khi tự đánh',grading?'Bật':'Tắt')+option('preview','Xem trước khi đi',preview?'Bật':'Tắt')+
 option('power','Tiết kiệm pin',saving?'Bật':'Tắt')+
 '<small>'+(saving?'Stockfish nghỉ giữa các thế khi chấm liên tiếp. Độ sâu tìm kiếm không bị giới hạn thêm.':'Chấm liên tục, có thể tốn pin hơn khi phân tích cả ván.')+'</small>'+
 option('transfer','Chuyển dữ liệu',icon(ChevronRight,15))+(mini?option('level','Độ khó','Cấp '+level):'')+(WEB?'':option('letters','Phím tắt chữ cái',letters?'Bật':'Tắt')+
 '<div class="keyList">'+keys+'</div><small>Khi ẩn, bấm biểu tượng ở khay hệ thống hoặc mở lại Cờ Nhỏ để hiện ván.</small>'+btn('exit','Thoát',X,'Lưu và thoát','wide')))
}
function send(cmd){
 if(host){host.postMessage(cmd);return}
 if(cmd==='mini'){mini=!mini;render();if(!mini&&!busy)resume()}
 else if(cmd==='pin'){pin=!pin;render()}
 else if(cmd==='hide'){hidden=true;abort();syncGrades();document.body.classList.add('hidden')}
 else if(cmd==='exit')window.close()
}
function back(){
 const was=!!exercise
 reset();if(was)flip=player==='b';render();resume()
}
function nav(dir){
 if(study){study.i=Math.min(study.line.length-1,Math.max(-1,study.i+dir));render()}
 else if(review!==null)inspect(Math.min(history.length,Math.max(0,review+dir)))
}
function action(a){
 if(a==='showidea'||a==='showbranch'){illustrate(a==='showbranch');return}
 if(a==='hideidea'){dismissIdea();return}
 if(a==='ideaprev'||a==='ideanext'){diagram.advance(a==='ideaprev'?-1:1);return}
 if(diagram.active&&a==='flip'){
  keepDiagram=true
  try{
   if(study?.book)study.flipped=!study.flipped
   else if(drill)drill.flipped=!drill.flipped
   else flip=!flip
   render()
   diagram.redraw(flipped())
   const section=$('#content .positionIdea')?.closest('details')
   if(section)section.open=true
  }finally{keepDiagram=false}
  return
 }
 if(diagram.active)dismissIdea()
 if(dlg.open&&dlg.querySelector('.toolList'))dlg.close()
 if(a==='more')return toolMenu()
 if(a==='analysis')return toolMenu(true)
 if(a==='installHelp')return modal('Cờ Nhỏ trên điện thoại',installation(btn))
 if(a==='install'){dlg.close();install();return}
 if(a==='foldpanel'){collapsed=!collapsed;render();return}
 if(a==='playtab'){tab='coach';render();return}
 if(a==='pen'){
  boardTools.cancel();endDrag();selected=''
  penMode=!penMode;render()
  if(penMode)toast('Kéo từ một quân để vẽ. Chạm ô để khoanh.')
  return
 }
 if(penMode&&!['ink','erase','inkdone','inkundo','inkredo','inkcancel','close'].includes(a))return
 if(plan)return calculationAction(a)
 if(a==='plan')return startCalculation()
 if(boardTools.action(a)){
  if(a==='vision'||a==='inspect'||a==='ink')$('#toast').hidden=true
  if(a==='ink'&&boardTools.editing){endDrag();selected='';draw()}
  if(a==='inspect'&&!paused){endDrag();selected='';header();draw()}
  return
 }
 if(boardTools.inspecting&&!['flip','mini','pause','hide','pin','exit','drag','prev','next'].includes(a))return
 if(drill&&!['pin','exit','hide','mini','drag','close'].includes(a)&&!a.startsWith('promote-')){drillAction(a);return}
 const [key,val]=a.split('-')
 if(key==='mix')return startMix()
 if(key==='archive')return showGames()
 if(key==='replay')return viewGame(val)
 if(key==='pastprev'||key==='pastnext'){archivePage+=key==='pastprev'?-1:1;drawGames();return}
 if(key==='live')return returnLive()
 if(archived&&['new','start','level','apply','undo','side','keep','fresh','sides','settings','preview','commit'].includes(key))return toast('Đang xem ván đã lưu. Bấm Ván hiện tại để chơi tiếp.')
 if(key.startsWith('path')&&!archived)return pathCoach.action(key,val)
 if(key==='results'){recap.focus=val;render();return}
 if(key==='fix'||key==='reason'||key==='explainmove')return openRepair(Number(val),key!=='fix')
 if(key==='rescan'){broken=false;render();return}
 if(key==='summary'){paused=false;tab='coach';if(mini)send('mini');else render();return}
 if(key==='tab'){
  if(study||trial||exercise||review!==null){
   if(key==='tab'&&val==='history'&&review!==null&&!study){tab=val;render();return}
   if(val==='coach'&&review!==null&&!study){tab=val;render();return}
   if(trial||study)return toast('Trở lại phân tích hoặc hủy nước thử trước.')
   back()
  }
  tab=val;render();return
 }
 if(key==='traincolor'){activeBook.color=val;practiceSetup();return}
 if(key==='trainmode'){practiceMode=val;practiceSetup();return}
 if(key==='entry'){
  const entry=catalogue[Number(val)]
  if(!practicePicker)return describeOpening(entry,player,true)
  activeBook={lesson:makeLesson(entry.key,BOOK[entry.key]),color:player,fromCatalog:true}
  practiceMode='full';practiceSetup();return
 }
 if(key==='perspective'){activeBook.color=val;bookDialog();return}
 if(key==='line')return showLine(val)
 if(key==='actual')return inspect(Number(val))
 if(key==='step'){study.i=Number(val);render();return}
 if(key==='lesson'){if(opponent())return toast('Chờ máy hoàn tất nước đi.');startExercise(Number(val));return}
 if(key==='side')return changeSide(val)
 if(key==='keep'||key==='fresh')return takeSide(val,key==='fresh')
 if(key==='color'){draft.color=val;newGame(true);return}
 if(key==='lv'){draft.level=Number(val);newGame(draft.fresh);return}
 if(key==='promote'){dlg.close();move(choices[Number(val)]);return}
 switch(a){
  case 'mini':if(!mini&&(study||trial||review!==null||exercise))return toast('Bấm Về ván trước khi thu nhỏ.');send(a);return
  case 'pin':case 'exit':case 'hide':case 'drag':case 'zoom':send(a);return
  case 'opening':describeOpening();return
  case 'catalog':catalog();return
  case 'bookprev':page--;showResults();return
  case 'booknext':page++;showResults();return
  case 'trainpicker':catalog(true);return
  case 'trainsetup':practiceMode='full';practiceSetup();return
  case 'trainstart':startPractice();return
  case 'bookdemo':bookReplay(false);return
  case 'bookreply':bookReplay(true);return
  case 'bookinfo':returnToBook();return
  case 'sides':modal('Bạn cầm quân',sidePicker()+'<p>Trắng đi trước. Chọn Đen để máy mở ván.</p>');return
  case 'new':case 'level':draft={color:player,level,fresh:a==='new'};newGame(draft.fresh);return
  case 'start':reset();startFresh();player=draft.color==='r'?(Math.random()<.5?'w':'b'):draft.color;flip=player==='b';paused=false
  case 'apply':level=draft.level;dlg.close();save();render();resume();return
  case 'close':dlg.close();draw();return
  case 'guide':modal('Luật cờ & ký hiệu',guide.map(([t,s])=>'<details><summary>'+t+'</summary><p>'+s+'</p></details>').join(''));return
  case 'transfer':transferDialog();return
  case 'export':exportBackup();return
  case 'import':$('#backup').click();return
  case 'settings':settings();return
  case 'letters':
   letters=!letters
   try{localStorage.setItem('letterKeys',letters?'1':'0')}catch{}
   render();settings();return
  case 'theme':theme=(theme+1)%3;break
  case 'coords':coords=!coords;break
  case 'grades':grading=!grading;broken=false;break
  case 'power':
   saving=!saving
   stockfish.setSaving(saving)
   try{localStorage.setItem('stockfishSaving',saving?'1':'0')}catch{toast('Chỉ áp dụng cho lần mở này.')}
   settings();return
  case 'preview':preview=!preview;break
  case 'auto':case 'solo':case 'guided':{
   auto=a==='auto'?!auto:a==='guided'
   if(!auto)preview=false
   if(!trial&&!study&&!exercise&&review===null){
    if(!opponent())abort()
    report=hint=null;selected=''
   }
   save();render()
   if(dlg.open)settings()
   if(!busy&&!trial&&!study&&!exercise&&review===null)resume()
   return
  }
  case 'hint':suggest();return
  case 'undo':undo();return
  case 'flip':if(study?.book){study.flipped=!study.flipped;render();return}flip=!flip;selected='';render();if(!exercise)toast('Đã xoay góc nhìn · Bạn vẫn cầm '+side(player));return
  case 'pause':if(study)study=null;paused=!paused;abort();selected='';render();resume();return
  case 'back':case 'cancel':back();return
  case 'clear':hint=null;resume();return
  case 'commit':commit(trial.m);return
  case 'study-close':study=null;render();return
  case 'library':back();tab='learn';render();return
  case 'prev':case 'next':nav(a==='prev'?-1:1);return
  case 'retry':err='';if(report||opponent())resume();else suggest();return
  case 'copy':navigator.clipboard.writeText(game.pgn()).then(()=>toast('Đã chép PGN'),()=>modal('Sao chép PGN','<textarea readonly>'+esc(game.pgn())+'</textarea>'));return
 }
 save();render();if(dlg.open)settings()
}
// Return to the live board before selecting a real piece. A click on a
// hypothetical position only dismisses the preview, never plays a move.
board.addEventListener('pointerdown',e=>{
 if(!diagram.active)return
 if(diagram.index){
  e.stopImmediatePropagation()
  e.preventDefault()
  return
 }
 dismissIdea()
},true)
board.addEventListener('click',e=>{
 if(!diagram.active)return
 if(diagram.index)e.stopImmediatePropagation()
 dismissIdea()
},true)
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 if(b.dataset.a){
  const a=b.dataset.a
  action(a)
  if(WEB&&/^(tab-learn|lesson-|trainstart|pathstart|pathmix|plan$|planexit|back$|library|inspect|start$|replay-|live$|playtab)/.test(a))$('main').scrollTop=0
 }
 if(b.dataset.sq)selectSquare(b.dataset.sq)
})
$('#bar').onmousedown=e=>{if(e.button===0&&!e.target.closest('button'))send('drag')}
board.onpointerdown=e=>{
 const sq=e.target.closest('[data-sq]')?.dataset.sq
 if(e.button===0&&!plan&&!penMode&&!boardTools.inspecting&&!boardTools.editing&&!boardTools.drawing&&sq&&(!archived||drill)&&(!drill||drill.mine)&&!trial&&!study&&review===null&&!paused&&!opponent()&&!current().isGameOver()&&!exercise?.last&&current().get(sq)?.color===current().turn())drag={sq,x:e.clientX,y:e.clientY}
}
function endDrag(){
 drag=null;ghost?.remove();ghost=null
}
window.onpointermove=e=>{
 if(!drag)return
 if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){
  selected=drag.sq;draw()
  ghost=document.createElement('div');ghost.className='ghost'
  ghost.innerHTML=piece(current().get(selected))
  ghost.style.width=board.clientWidth/8+'px';document.body.append(ghost)
 }
 if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'}
}
window.onpointerup=e=>{
 if(ghost){
  const s=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sq]')?.dataset.sq
  endDrag()
  if(s&&s!==selected)selectSquare(s)
 }else endDrag()
}
window.onblur=window.onpointercancel=endDrag
window.onkeydown=e=>{
 if(e.repeat||e.isComposing||e.defaultPrevented)return
 if(!WEB&&!host&&e.key==='F8'){
  hidden=document.body.classList.toggle('hidden')
  if(hidden){dismissIdea();endDrag();abort();syncGrades()}else resume()
  return
 }
 if(hidden||e.altKey||e.metaKey||e.shiftKey)return
 if(e.key==='Escape'&&dlg.open){e.preventDefault();dlg.close();draw();return}
 if(dlg.open||e.target.isContentEditable||e.target.closest?.('input,textarea,select'))return
 const k=e.key.toLowerCase()
 if(diagram.active&&['escape','arrowleft','arrowright'].includes(k)){
  e.preventDefault()
  if(k==='escape')dismissIdea()
  else diagram.advance(k==='arrowleft'?-1:1)
  return
 }
 let cmd
 if(e.ctrlKey){
  if(k==='z'&&!paused){
   if(boardTools.drawing)cmd='inkcancel'
   else if(plan)cmd='planprev'
   else if(boardTools.editing)cmd='inkundo'
   else if(!boardTools.inspecting&&(!archived||drill))cmd='undo'
  }
 }else if(k==='escape'){
  if(boardTools.drawing)cmd='inkcancel'
  else if(plan)cmd='planexit'
  else if(penMode&&!boardTools.editing)cmd='pen'
  else if(boardTools.editing)cmd='inkdone'
  else if(boardTools.inspecting)cmd='inspect'
  else if(drag||selected){e.preventDefault();endDrag();selected='';draw();return}
  else if(drill?.demo)cmd='repairreturn'
  else if(study)cmd='study-close'
  else if(trial||review!==null||exercise)cmd='back'
  else if(hint)cmd='clear'
 }else if(k==='arrowleft'||k==='arrowright'){
  if(plan)cmd=k==='arrowleft'?'planprev':'plannext'
  else if(study||review!==null||drill?.demo)cmd=k==='arrowleft'?'prev':'next'
 }else if(letters){
  cmd=Object.keys(letterKeys).find(a=>letterKeys[a][0].toLowerCase()===k)
  if(cmd==='erase'&&boardTools.marked&&!paused){e.preventDefault();action(cmd);return}
  if(cmd&&!(cmd==='flip'&&!plan&&!drill&&!archived&&!boardTools.inspecting)&&![...document.querySelectorAll('button[data-a="'+cmd+'"]:enabled')].some(b=>b.getClientRects().length))return
 }
 if(cmd){e.preventDefault();action(cmd)}
}
if(host)host.addEventListener('message',({data})=>{
 const [cmd,m,p,k,v,z]=data.split('|')
 if(cmd!=='window')return
 const was=hidden
 mini=m==='1';pin=p==='1';hotkey=k;hidden=v==='0';zoom=Number(z)
 if(hidden){endDrag();abort()}
 render()
 if(dlg.open&&dlg.querySelector('[data-a=zoom]'))settings()
 if(was&&!hidden)resume()
 else if(!drill&&!hidden&&!mini&&!busy&&!hint&&!report&&!exercise&&!study&&review===null&&history.length&&auto)resume()
})
if(!host){
 const leave=()=>{
  hidden=true
  stockfish.suspend()
  dismissIdea();endDrag();abort();syncGrades()
 }
 const enter=()=>{
  if(document.hidden||!hidden)return
  hidden=false
  stockfish.resume()
  resume()
 }
 if(hidden)stockfish.suspend()
 document.addEventListener('visibilitychange',()=>document.hidden?leave():enter())
 window.addEventListener('pagehide',leave)
 window.addEventListener('pageshow',enter)
}
restorePending()
if(isOver()){archiveLive(pref.archivedAt);save()}
if(WEB)initWeb()
render();send('ready')
if(system){
 const active=system
 systemGames().then(rows=>{
  if(system===active)pastSystemGames=systems.previous(active,player,rows)
 }).catch(()=>toast('Chưa đọc được lịch sử luyện hệ.')).finally(()=>{if(system===active)resume()})
}else resume()
