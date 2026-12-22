import {ChevronLeft,ChevronRight,X} from 'lucide'
import {names,side} from './coach.mjs'
import {diagramLine,makeDiagram,diagramSVG} from './coachDiagram.mjs'

const $=s=>document.querySelector(s)

// This view owns only its SVG, its optional preview and the navigation strip.
// The board, engine, undo history and the user's drawings stay in place.
export function createDiagramView({board,btn,esc,piece}){
 const legend=$('#ideaLegend'),bar=$('#ideaBar')
 let state=null
 function close(){
  if(!state)return
  state=null
  document.body.classList.remove('showingIdea','steppingIdea')
  board.querySelector('.coachInk')?.remove()
  board.querySelector('.ideaPreview')?.remove()
  legend.hidden=bar.hidden=true
  legend.innerHTML=bar.innerHTML=''
  const button=$('[data-a=showidea][aria-pressed=true]')
  if(button)button.setAttribute('aria-pressed','false')
  const details=$('#ideaNotes')
  if(details)details.innerHTML=''
 }
 function display(){
  const {diagram,index,flip}=state
  const f=diagram.frame(index)
  const {arrows,weak,targets,g}=f
  const line=diagram.line
  document.body.classList.add('showingIdea')
  document.body.classList.toggle('steppingIdea',index>0)
  board.querySelector('.coachInk')?.remove()
  board.querySelector('.ideaPreview')?.remove()
  if(index){
   const last=line[index-1]
   const coords=board.querySelector('.tile i')
   const tiles=Array.from({length:64},(_,i)=>{
    const n=flip?63-i:i,x=n%8,y=n>>3,sq='abcdefgh'[x]+(8-y)
    const p=g.get(sq)
    return '<span data-preview="'+sq+'" class="tile '+((x+y)%2?'dark':'light')+
     (sq===last.from||sq===last.to?' last':'')+'">'+
     (coords&&i%8===0?'<i>'+sq[1]+'</i>':'')+(coords&&i>=56?'<b>'+sq[0]+'</b>':'')+
     (p?piece(p):'')+'</span>'
   })
   board.insertAdjacentHTML('beforeend','<div class="ideaPreview" aria-hidden="true">'+tiles.join('')+'</div>')
  }
  board.insertAdjacentHTML('beforeend',diagramSVG(f,flip))
  const tip=arrows.map(m=>'<span class="ideaMove '+m.tone+'"><i>'+m.step+'</i>'+esc(m.san)+'</span>').join('')
  const text=index?'Sau '+line[index-1].san:'Thế gốc'
  legend.hidden=bar.hidden=false
  legend.innerHTML='<span class="ideaKey own">Bạn</span><span class="ideaKey rival">Đối thủ</span>'+
   '<span class="ideaKey gap">Ô yếu</span><span class="ideaKey aim">Bị nhắm</span>'
  bar.innerHTML=btn('ideaprev','Lùi một bước minh họa',ChevronLeft,'','',!index)+
   '<div class="ideaCaption" role="status"><small>'+esc(text)+(line.length?' · '+index+'/'+line.length:'')+'</small>'+
    '<div>'+(tip||(line.length?'Hết ví dụ':'Thế hiện tại'))+'</div></div>'+
   btn('ideanext','Đi tiếp một bước minh họa',ChevronRight,'','',index===line.length)+
   btn('hideidea','Tắt minh họa',X,'Tắt','active')
  const notes=$('#ideaNotes')
  if(!notes)return
  const who=c=>c===diagram.color?'Bạn':side(c)
  const squareRows=weak.map(w=>'<p><b>'+w.sq+'</b> · '+who(w.owner)+' chưa có tốt bảo vệ, chịu sức ép từ '+w.attackers.join(', ')+'.</p>')
  const pieceRows=targets.map(t=>'<p><b>'+names[t.type]+' '+t.sq+'</b> · '+(t.type==='k'?'Bị chiếu từ ':'Bị nhắm từ ')+t.attackers.join(', ')+
   (t.type!=='k'&&t.guards.length?'. Có quân che chở từ '+t.guards.join(', '):'')+'.</p>')
  const last=index?state.reasons[index-1]:''
  notes.innerHTML=(last?'<p class="ideaReason"><b>'+esc(line[index-1].san)+'</b> '+esc(last)+'</p>':'')+
    (squareRows.length||pieceRows.length?'<details><summary>Vì sao các ô này được đánh dấu?</summary>'+
    squareRows.join('')+pieceRows.join('')+'<small>Bị nhắm chưa chắc mất quân. Kiểm tra lượt đi, quân bị ghim và khả năng bắt lại.</small></details>':'')
 }
 function show(model,branch,flip){
  close()
  const {guide,fen}=model
  const moves=diagramLine(guide,branch)
  const alt=branch&&guide.alternative
  const reasons=alt?[...(alt.setup?[guide.example[0].reason]:[]),alt.why,alt.how]:guide.example.map(x=>x.reason)
  const diagram=makeDiagram(fen,guide.color,moves,guide)
  state={diagram,index:0,flip,reasons}
  $('[data-a=showidea]')?.setAttribute('aria-pressed','true')
  display()
 }
 function advance(delta){
  if(!state)return
  const old=state.index
  state.index=Math.min(state.diagram.line.length,Math.max(0,old+delta))
  if(state.index!==old)display()
 }
 return {show,advance,close,redraw(flip){if(state){state.flip=flip;display()}},
  get active(){return !!state},get index(){return state?.index||0}}
}
