import {controlMap,point,routes,routeRays,legalTargets,InkHistory} from './vision.mjs'
import {layoutInk,renderStroke} from './ink.mjs'
import {other,side,names} from './coach.mjs'
import {Crosshair,ArrowUpRight,RefreshCw,Eraser,Check,MousePointer2,Target,Undo2,Redo2,Trash2} from 'lucide'

const modes=[['map','Bản đồ',Crosshair],['routes','Đường đi',ArrowUpRight],['threats','Đe dọa',Target]]
const palette={mine:'#126ada',theirs:'#dc313e',note:'#fadb42',risk:'#f79b18',hint:'#ffb22e',lesson:'#23dcb4'}
const sqAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('#board [data-sq]')?.dataset.sq||''

// Hit-test the rendered strokes, including lane shifts, elbows and flips.
// Prefer a direct hit on the topmost mark before allowing a small margin.
function strokeAt(board,e){
 const pos=new DOMPoint(e.clientX,e.clientY)
 const items=[...board.querySelectorAll('.sketch [data-from]')].reverse()
 const candidates=items.map(el=>{
  const pt=pos.matrixTransform(el.getScreenCTM().inverse())
  const ring=el.tagName==='circle'
  const hits=p=>el.isPointInStroke(p)||(!ring&&el.isPointInFill(p))
  return {el,pt,ring,hits}
 })
 for(const c of candidates)if(c.hits(c.pt))return c.el
 for(const r of [.055,.11]){
  for(const {el,pt,hits} of candidates)
   if(hits(new DOMPoint(pt.x+r,pt.y))||hits(new DOMPoint(pt.x-r,pt.y))||
      hits(new DOMPoint(pt.x,pt.y+r))||hits(new DOMPoint(pt.x,pt.y-r)))return el
 }
 return candidates.find(c=>c.ring&&c.el.isPointInFill(c.pt))?.el
}

export function createBoardTools(board,{btn,icon,onCalculatedMove,notice}){
 const panel=document.querySelector('#visionPanel'),tools=document.querySelector('#visionTools')
 let g,fen,scope,us,flip,paused,map,coach=null,cache=new Map(),plan=null
 // The hover layer never owns clicks. Only the separate analysis panel pins squares.
 let inspecting=false,live=false,mode='map',filter='',lock='',hover='',dest='',pen=null
 try{live=localStorage.getItem('hoverControl')==='1'}catch{}
 const ink=new InkHistory(),inkTools=document.querySelector('#inkTools')
 let editing=false,highlight=null
 function highlightMark(el){
  if(el&&el===highlight)return
  highlight?.classList.remove('inkPicked')
  highlight=el
  highlight?.classList.add('inkPicked')
  const info=inkTools.querySelector('span')
  if(!info)return
  const {from,to}=el?.dataset||{}
  info.textContent=el?'Tẩy '+from+(from===to?'':' → '+to):ink.marks.length?'Bấm nét để tẩy':'Chưa có nét'
 }
 function paintTools(){
  const available=!plan&&(ink.canRedo||ink.canUndo||ink.marks.length>0)
  document.body.classList.toggle('annotated',available&&!paused)
  document.body.classList.toggle('editingInk',editing)
  document.body.classList.toggle('drawingInk',!!pen)
  const button=document.querySelector('#bar [data-a=ink]')
  button?.setAttribute('aria-pressed',String(editing))
  const inspector=tools.querySelector('[data-a=ink]')
  if(inspector)inspector.disabled=!available
  if(!editing)return
  inkTools.querySelector('[data-a=inkundo]').disabled=!ink.canUndo
  inkTools.querySelector('[data-a=inkredo]').disabled=!ink.canRedo
  inkTools.querySelector('[data-a=erase]').disabled=!ink.marks.length
  highlightMark(null)
 }
 function editInk(open){
  editing=open
  pen=null;hover=''
  highlight=null
  inkTools.innerHTML=open?'<span></span>'+btn('inkundo','Hoàn tác nét vẽ (Ctrl+Z)',Undo2)+
   btn('inkredo','Làm lại nét vẽ',Redo2)+btn('erase','Xóa hết nét vẽ',Trash2,'Xóa hết')+
   btn('inkdone','Xong (Esc)',Check,'Xong','primary'):''
 }
 const tone=c=>c===us?'mine':'theirs'
 const shown=c=>!filter||c===filter
 const who=c=>(c===us?'Bạn':'Đối thủ')+' · '+side(c)
 const name=s=>{const p=g.get(s);return (p?names[p.type]+' ':'')+s}
 const chip=(s,action='vpin',label=name(s))=>btn(action+'-'+s,'Xem '+label,null,label,'squareChip')
 const list=squares=>squares.map(s=>chip(s,'vpin',s)).join('')
 const optionList=s=>{
  if(!cache.has(s))cache.set(s,routes(g,s))
  return cache.get(s)
 }
 const controls=()=>modes.map(([key,text,pic])=>btn('vmode-'+key,text,pic,text,key===mode?'picked':'')).join('')
 function sync(game,team,reverse,halt,guide=coach,context=scope,simulation=plan){
  const id=game.fen()
  if(fen!==id||us!==team||scope!==context||plan!==simulation){
   // All simulated moves use a separate layer, leaving real annotations intact.
   if(!plan&&!simulation)ink.reset()
   if(plan!==simulation)hover=''
   plan=simulation
   fen=id;us=team;scope=context;map=null;cache.clear()
   if(editing)editInk(false)
   lock=dest=filter='';pen=null
   if(inspecting||!live)hover=''
  }
  if(reverse!==flip||halt){hover='';pen=null}
  if(halt){inspecting=false;if(editing)editInk(false)}
  g=game;flip=reverse;paused=halt;coach=guide
  const active=inspecting&&!paused
  document.body.classList.toggle('inspecting',active)
  document.querySelector('#bar [data-a=vision]')?.setAttribute('aria-pressed',String(live))
  if(!paused&&(live||active)&&!map)map=controlMap(g)
  if(active){
   panel.innerHTML=`<div class="visionTabs">${controls()}</div>
    <div class="visionBody">
     <div class="visionSides">${[us,other(us)].map(c=>`<button data-a="vside-${c}" class="${tone(c)}" aria-pressed="${shown(c)}" ${mode==='routes'?'disabled':''}><i></i>${who(c)}</button>`).join('')}</div>
     <div id="visionInfo"></div>
    </div>
    <div class="visionGuide">${icon(MousePointer2,16)}<span>${WEB?'Chạm một ô để xem đường tấn công và bảo vệ. Chạm lại để bỏ chọn.':'<b>Kéo chuột phải</b> từ một quân đến ô có dấu tròn. Bấm phải để khoanh ô. Vẽ lại hoặc dùng tẩy để xóa từng nét.'}</span></div>`
   tools.innerHTML=document.body.classList.contains('mini')?controls():
    btn('flip','Xoay bàn',RefreshCw,'Xoay')+btn('ink','Tẩy từng nét hoặc xóa hết',Eraser,'Tẩy nét')+btn('inspect','Trở về bàn cờ',Check,'Trở về','primary')
  }
  paint()
 }
 function paint(){
  const active=inspecting&&!paused
  const preview=live&&!active&&hover&&!pen&&!editing
  const layer=board.querySelector('.boardInk')
  const marks=plan?[]:ink.marks
  paintTools()
  const automatic=!editing&&(active||preview||coach||plan?.index)
  if(paused||(!marks.length&&!pen&&!automatic)){layer?.remove();return}
  let shape='',info=''
  const arrows=[]
  const sq=lock||hover
  const focus=(s,c='#feda65')=>{
   const [x,y]=point(s,flip)
   shape+=`<rect x="${x-.46}" y="${y-.46}" width=".92" height=".92" rx=".07" stroke="${c}" stroke-width=".075" fill="none"/>`
  }
  const line=(from,to,c)=>arrows.push({from,to,tone:tone(c),layer:'sightlines'})
  const title=(pic,text)=>`<h4>${icon(pic,16)}${text}</h4>`
  const group=(c,text,body)=>`<div class="visionGroup ${tone(c)}"><strong>${text}</strong><div class="zoneList">${body}</div></div>`
  if(preview){
   for(const c of [us,other(us)])for(const from of map.squares[hover][c])line(from,hover,c)
   if(arrows.length)focus(hover)
  }else if(active&&mode==='map'){
   const both=[]
   for(const [s,cell] of Object.entries(map.squares)){
    const a=shown(us)&&cell[us].length,b=shown(other(us))&&cell[other(us)].length
    if(!a&&!b)continue
    if(a&&b)both.push(s)
    const [x,y]=point(s,flip)
    const bar=(offset,width,color)=>`<rect x="${x+offset}" y="${y+.36}" width="${width}" height=".095" rx=".044" fill="${color}" stroke="#f6ffff" stroke-width=".016"/>`
    if(a)shape+=bar(-.33,b ? .31 : .66,palette.mine)
    if(b)shape+=bar(a ? .02 : -.33,a ? .31 : .66,palette.theirs)
   }
   if(sq){
    const cell=map.squares[sq]
    focus(sq)
    info+=title(Crosshair,(cell.piece?side(cell.piece.color)+' · '+name(sq):'Ô '+sq)+(lock?' · Đã chọn':''))
    for(const c of [us,other(us)].filter(shown)){
     const from=cell[c]
     for(const a of from)line(a,sq,c)
     const role=!cell.piece?'kiểm soát':cell.piece.color===c?'bảo vệ':'tấn công'
     info+=group(c,side(c)+' '+role+' · '+from.length,from.map(a=>chip(a,'vpiece')).join('')||'<small>Không có quân nào</small>')
    }
   }else{
    info=title(Crosshair,'Ô nào đang bị nhắm?')+'<p>Rê chuột lên một ô để xem các đường tấn công và bảo vệ. Bấm để giữ, bấm lại để bỏ chọn.</p>'
    if(!filter)info+=title(Target,'Hai bên cùng kiểm soát · '+both.length)+'<div class="zoneList">'+(list(both)||'<small>Chưa có ô chung.</small>')+'</div>'
   }
   info+='<p class="visionTip">Bấm tên một bên để lọc vạch màu và mũi tên. Quân bị ghim vẫn kiểm soát ô. Chọn Đường đi để xem nước hợp lệ.</p>'
  }else if(active&&mode==='routes'){
   const p=sq&&g.get(sq)
   if(!p){
    info=title(ArrowUpRight,'Chọn quân của một trong hai bên')+'<p>Rê chuột để xem nhanh, bấm để giữ các đường đi. Viền cam đánh dấu ô mà quân vừa đi có thể bị bắt ngay.</p>'
   }else{
    const opts=optionList(sq),targets=opts.filter(o=>o.replies.length)
    const pick=opts.find(o=>o.to===(hover!==sq&&hover||dest))
    focus(sq,palette[tone(p.color)])
    for(const o of opts){
     const [x,y]=point(o.to,flip)
     const risk=o.replies.length>0
     const r=o.capture ? .42 : .23
     shape+=`<circle data-route="${o.to}" data-risk="${risk}" cx="${x}" cy="${y}" r="${r}" stroke="${risk?palette.risk:palette[tone(p.color)]}" stroke-width=".066" fill="none"/>`
    }
    for(const o of pick?[pick]:routeRays(opts))line(sq,o.to,p.color)
    if(pick){
     focus(pick.to)
     for(const reply of pick.replies)line(reply.from,reply.to,other(p.color))
    }
    info=title(ArrowUpRight,side(p.color)+' · '+name(sq)+' · '+opts.length+' ô')
    if(g.turn()!==p.color)info+='<p>'+(g.isCheck()?'Đang có chiếu. Cần giải chiếu trước khi xem lượt của bên này.':'Giả sử '+side(p.color)+' được đi ngay từ thế hiện tại.')+'</p>'
    else if(!opts.length)info+='<p>Quân này không có nước đi hợp lệ.</p>'
    if(opts.length){
     if(pick){
      const replies=pick.replies.map(r=>name(r.from)+(r.to!==pick.to?' bắt qua đường ở '+r.to:''))
      const detail=replies.length?'Có thể bị bắt ngay bởi '+replies.join(', ')+'.':
       pick.attackers.length?'Ô này bị '+pick.attackers.map(name).join(', ')+' nhắm tới. Đối phương không thể bắt ngay.':'Đối phương không thể bắt ngay.'
      info+='<p class="routeInfo"><b>'+sq+' → '+pick.to+'</b> · '+detail+'</p>'
     }
     const chips=arr=>arr.map(o=>chip(o.to,'vdest',o.to+(o.capture?' ×':''))).join('')
     if(targets.length)info+=group(p.color,'Có thể bị bắt ngay · '+targets.length,chips(targets))
     if(opts.length>targets.length)info+=group(p.color,'Không thể bị bắt ngay · '+(opts.length-targets.length),chips(opts.filter(o=>!o.replies.length)))
     info+='<p class="visionTip">Chọn quân rồi rê qua ô đích để xem ai có thể bắt. Viền cam báo nguy cơ, dấu × là nước bắt quân.</p>'
    }
   }
  }else if(active){
   const all=map.threats.filter(t=>shown(t.color))
   const matches=sq?all.filter(t=>t.from===sq||t.to===sq):all
   for(const t of matches)line(t.from,t.to,t.color)
   if(sq)focus(sq)
   info=title(Target,(sq?'Liên quan đến '+sq:'Đường tấn công')+' · '+matches.length)
   for(const c of [us,other(us)].filter(shown)){
    const attacks=matches.filter(t=>t.color===c)
    if(!attacks.length)continue
    const pieces=[...new Set(attacks.map(t=>t.to))]
    info+=group(c,side(c)+' nhắm vào '+pieces.length+' quân',pieces.map(s=>chip(s,'vpin')).join(''))
   }
   if(!matches.length)info+='<p>Không có quân nào bị nhắm trực tiếp ở đây.</p>'
   info+='<p class="visionTip">Chọn một quân để xem nó tấn công ai và ai đang nhắm vào nó. Mũi tên tính cả quân bị ghim. Dùng Đường đi để kiểm tra nước bắt hợp lệ.</p>'
  }
  if(active){
   const details=document.querySelector('#visionInfo')
   if(details)details.innerHTML=info
  }
  if(pen||editing){
   shape=''
   arrows.length=0
   if(pen)for(const [to,m] of pen.targets){
    if(to===pen.to||marks.some(m=>m.from===pen.from&&m.to===to))continue
    const [x,y]=point(to,flip)
    shape+=`<circle data-landing="${to}" cx="${x}" cy="${y}" r="${m.captured ? .42 : .15}" stroke="${palette[pen.tone]}" stroke-width=".067" fill="none"/>`
   }
  }else if(!active&&coach)arrows.push({...coach,layer:'arrow'})
  const sketch=m=>arrows.push({from:m.from,to:m.to,tone:m.tone,knight:g.get(m.from)?.type==='n',layer:'sketch'})
  marks.forEach(sketch)
  const moves=plan?.visible||[]
  const steps=moves.map((m,i)=>({from:m.from,to:m.to,knight:m.piece==='n',tone:tone(m.color),
   layer:'sequence',step:plan.index-moves.length+i+1}))
  arrows.push(...steps)
  if(pen?.to)sketch(pen)
  const layers={sightlines:'',arrow:'',sketch:'',sequence:''}
  const occupied=s=>g.get(s)
  for(const stroke of layoutInk(arrows,flip)){
   const path=renderStroke(stroke,palette[stroke.tone],occupied)
   if(!stroke.step){layers[stroke.layer]+=path;continue}
   const {step}=stroke
   const opacity=pen ? .25 : step===plan.index ? .96 : .63
   layers.sequence+=`<g data-ply="${step}" opacity="${opacity}">${path}</g>`
  }
  // A repeated move has a single shaft, but each visit gets its own number.
  let numbers=''
  const corners=new Map()
  for(const {from,to,step,tone:color} of steps.reverse()){
   const [x,y]=point(from,flip)
   const [u,v]=point(to,flip)
   const used=corners.get(from)||new Set()
   const best=(u<x?1:0)+(v<y?2:0)
   const slot=[best,best^1,best^2,best^3].find(n=>!used.has(n))
   if(slot===undefined)continue
   used.add(slot);corners.set(from,used)
   const cx=x+(slot&1 ? .29 : -.29),cy=y+(slot&2 ? .29 : -.29)
   numbers+=`<g data-step="${step}" transform="translate(${cx} ${cy})" opacity="${pen?.to ? .35 : 1}"><circle r=".18" fill="${palette[color]}" stroke="white" stroke-width=".021"/><text text-anchor="middle" y=".077" fill="white" font-size="${step>9 ? .18 : .218}" font-weight="700">${step}</text></g>`
  }
  const content=`<g class="coverage">${shape}</g><g class="sightlines" opacity=".88">${layers.sightlines}</g>`+
   (plan?`<g class="sequence">${layers.sequence}${numbers}</g>`:'')+
   (layers.arrow?`<g class="arrow" opacity=".9">${layers.arrow}</g>`:'')+`<g class="sketch" opacity=".9">${layers.sketch}</g>`
  if(layer)layer.innerHTML=content
  else board.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 8 8" class="boardInk" aria-hidden="true">${content}</svg>`)
 }
 function action(a){
  const [key,value]=a.split('-')
  if(key==='ink'||key==='inkdone'){
   if(!paused)editInk(key==='ink'&&!editing)
   paint();return true
  }
  if(key==='erase'||key==='inkundo'||key==='inkredo'||key==='inkcancel'){
   pen=null
   if(key==='erase')ink.clear()
   if(key==='inkundo')ink.undo()
   if(key==='inkredo')ink.redo()
   paint();return true
  }
  if(editing&&!['pin','drag','mini','flip'].includes(key)){editInk(false);paint()}
  if(key==='vision'||key==='inspect'){
   if(paused)return true
   if(key==='vision'){
    if(inspecting)return true
    live=!live
    try{localStorage.setItem('hoverControl',live?'1':'0')}catch{}
   }else inspecting=!inspecting
   lock=dest=filter=''
   hover=live&&!inspecting?board.querySelector('.tile:hover')?.dataset.sq||'':''
  }else if(!inspecting||paused)return false
  else if(key==='vmode'){
   mode=value
   lock=hover=dest=filter=''
  }else if(key==='vside')filter=filter===value?'':value
  else if(key==='vpin'){lock=lock===value?'':value;hover=dest=''}
  else if(key==='vpiece'){lock=value;mode='routes';hover=dest=filter=''}
  else if(key==='vdest'){dest=dest===value?'':value;hover=''}
  else return false
  sync(g,us,flip,paused)
  return true
 }
 function pick(sq){
  if(mode==='routes'&&lock&&optionList(lock).some(o=>o.to===sq)){
   dest=dest===sq?'':sq
  }else{
   lock=lock===sq?'':sq;dest=''
  }
  hover=''
  paint()
 }
 function moveOver(sq){
  if((!inspecting&&!live)||paused||pen||hover===sq||lock&&mode!=='routes')return
  hover=sq;paint()
 }
 function track(e){
  if(e.pointerType==='touch'||pen||document.body.classList.contains('showingIdea'))return
  if(editing){highlightMark(strokeAt(board,e));return}
  if(!inspecting&&!live)return
  if(!e.buttons||(!inspecting&&e.buttons===1))moveOver(e.target.closest('[data-sq]')?.dataset.sq||'')
 }
 board.addEventListener('pointerover',track)
 board.addEventListener('pointermove',track)
 board.addEventListener('pointerleave',()=>editing?highlightMark(null):moveOver(''))
 board.addEventListener('click',e=>{
  if(!editing)return
  e.stopPropagation()
  const el=strokeAt(board,e)
  if(!el)return
  ink.remove(el.dataset.from,el.dataset.to)
  paint()
 })
 board.addEventListener('contextmenu',e=>e.preventDefault())
 // Use the same legal targets for the drag preview and the final annotation.
 const penTarget=e=>{
  const sq=sqAt(e)
  // A click toggles a ring. Returning a drag to its origin cancels it.
  if(sq===pen.from)return pen.moved?'':sq
  pen.moved=true
  return pen.targets.has(sq)?sq:''
 }
 board.addEventListener('pointerdown',e=>{
  if(paused||!g||editing)return
  const primary=WEB&&e.button===0&&(plan||document.body.classList.contains('penMode'))
  if(!primary&&e.button!==2){
   if(WEB&&e.pointerType==='touch'&&live&&!inspecting)moveOver(sqAt(e))
   return
  }
  const from=sqAt(e)
  if(!from)return
  e.preventDefault()
  if(pen?.id===null){
   if(primary&&pen.targets.has(from)){
    pen.id=e.pointerId;pen.to=from;pen.moved=true
    board.setPointerCapture(e.pointerId);paint();return
   }
   const same=pen.from===from
   pen=null;paint()
   if(same)return
  }
  if(pen)return
  const p=g.get(from)
  if(plan){
   if(plan.replyPending)return
   if(plan.reviewing||plan.review){notice('Bấm Về chuỗi để tiếp tục vẽ.');return}
   if(g.isGameOver()){notice('Biến đã kết thúc. Bấm Lùi để thử nước khác.');return}
   if(p?.color!==g.turn()){notice('Đến lượt '+side(g.turn())+'. Kéo từ một quân '+side(g.turn())+'.');return}
  }
  const color=plan?tone(p.color):e.shiftKey?'theirs':e.ctrlKey?'mine':p?tone(p.color):'note'
  hover=''
  const targets=legalTargets(g,from)
  if(plan&&!targets.size){notice('Quân này không có nước đi hợp lệ.');return}
  pen={from,to:from,tone:color,id:e.pointerId,targets,moved:false,tap:!!primary&&!!plan}
  board.setPointerCapture(e.pointerId)
  paint()
 })
 board.addEventListener('pointermove',e=>{
  if(!pen||pen.id!==e.pointerId)return
  const to=penTarget(e)
  if(to!==pen.to){pen.to=to;paint()}
 })
 board.addEventListener('pointerup',e=>{
  if(WEB&&e.pointerType==='touch'&&live&&!inspecting)moveOver('')
  if(!pen||e.pointerId!==pen.id)return
  const to=penTarget(e)
  if(plan){
   if(pen.tap&&!pen.moved&&to===pen.from){pen.id=null;pen.to='';paint();return}
   const move=pen.targets.get(to)
   pen=null;paint()
   if(move)onCalculatedMove(move)
   return
  }
  if(to)ink.toggle({from:pen.from,to,tone:pen.tone})
  pen=null;paint()
 })
 function cancel(){
  if(!pen&&!hover)return
  pen=null;hover='';paint()
 }
 window.addEventListener('blur',cancel)
 board.addEventListener('pointercancel',cancel)
 board.addEventListener('lostpointercapture',e=>{if(pen?.id===e.pointerId)cancel()})
 return {action,sync,pick,cancel,get inspecting(){return inspecting&&!paused},
  get live(){return live},get editing(){return editing},get drawing(){return !!pen},get marked(){return ink.marks.length>0}}
}
