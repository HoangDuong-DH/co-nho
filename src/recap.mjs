import {Chess} from 'chess.js'
import {grade,lostValue,meter} from './feedback.mjs'
import {uci,play} from './engine.mjs'
import {side,other,label,explain,names,sequence,cost,danger} from './coach.mjs'

export const isProblem=g=>['slip','mistake','blunder'].includes(g[2])
export const moveNumber=i=>Math.floor(i/2)+1+(i%2?'…':'.')
export function accuracy(m,before,after){
 const rating=grade(m,before,after)
 if(rating[2]==='best')return 100
 const minimum=rating[2]==='blunder'?200:rating[2]==='mistake'?90:0
 return 100*Math.exp(-Math.max(minimum,lostValue(m.color,before,after))/160)
}
export function summarize(history,values){
 const sides={}
 for(const c of ['w','b'])sides[c]={moves:[],errors:[],score:0,counts:{best:0,great:0,fine:0,slip:0,mistake:0,blunder:0}}
 history.forEach((m,i)=>{
  const pre=values[i],post=values[i+1],rating=grade(m,pre,post)
  const data=sides[m.color]
  const row={i,m,pre,post,rating,points:accuracy(m,pre,post)}
  data.moves.push(row)
  data.counts[rating[2]]++
  data.score+=row.points
  if(isProblem(rating))data.errors.push(row)
 })
 for(const d of Object.values(sides))d.score=d.moves.length?d.score/d.moves.length:null
 return sides
}
export function matchReason(row){
 const {m,pre,post}=row,c=m.color,opp=other(c)
 const pv=sequence(m.after,post.line)
 const reply=pv[0],text=[]
 if(post.draw)text.push('Nước này khép lại ván đấu với kết quả hòa dù '+side(c)+' đang có lợi thế.')
 else if(post.mate&&(post.mate>0)===(opp==='w')&&!reply?.san.includes('#'))text.push(side(opp)+' có đường chiếu hết trong '+Math.abs(post.mate)+' nước.')
 else if(pre.mate&&(pre.mate>0)===(c==='w')&&!post.mate)text.push('Trước nước này, '+side(c)+' có thể ép chiếu hết trong '+Math.abs(pre.mate)+' nước. Sau đó máy không còn thấy đường chiếu hết ấy.')
 if(reply){
  const b=new Chess(m.after)
  const loc=reply.isEnPassant()?reply.to[0]+reply.from[1]:reply.to
  const old=new Chess(m.before)
  const response=side(opp)+' có thể đi '+label(reply).toLowerCase()
  if(reply.san.includes('#')){
   const after=new Chess(reply.after)
   const king=after.board().flat().find(p=>p?.color===c&&p.type==='k').square
   const threat=danger(m.before)
   if(threat?.mate&&uci(threat.m)===uci(reply))text.push(m.san+' không chặn được đòn '+reply.san+' đã có từ lượt trước.')
   else if(['q','r','b'].includes(reply.piece)&&after.attackers(king,opp).includes(reply.to)&&!after.get(m.from)){
    // Restore the vacated blocker to see whether it was shielding the king.
    after.put({type:'n',color:c},m.from)
    if(!after.attackers(king,opp).includes(reply.to))text.push('Rời '+m.from+' làm trống đường chiếu tới vua '+king+'.')
    after.remove(m.from)
   }
   text.push(response+' để chiếu hết trong 1 nước.')
   const guard=after.attackers(reply.to,opp)[0]
   if(guard&&after.attackers(reply.to,c).includes(king)){
    const piece=names[after.get(guard).type]
    text.push(piece[0].toUpperCase()+piece.slice(1)+' '+guard+' bảo vệ '+reply.to+' nên vua không thể bắt '+names[reply.piece]+'.')
   }else text.push('Vua không thể chạy, chắn đường hay bắt quân chiếu.')
  }else if(reply.captured){
   const sq=names[reply.captured]+' '+loc
   const wasDefended=old.attackers(loc,c).includes(m.from)
   const canRetake=new Chess(reply.after).moves({verbose:true}).some(x=>x.captured&&x.to===reply.to)
   if(wasDefended&&!b.attackers(loc,c).includes(m.to)&&!canRetake)text.push('Rời '+m.from+' khiến '+sq+' mất một quân bảo vệ.')
   text.push(response+' để bắt '+sq+'.'+(!canRetake?' '+side(c)+' không thể bắt lại ngay trên '+reply.to+'.':cost[reply.captured]>cost[reply.piece]?' Kể cả khi bắt lại, '+side(c)+' vẫn đổi quân giá trị cao lấy quân giá trị thấp hơn.':''))
  }else{
   text.push(response+'. '+explain(reply))
   const line=[m,...pv]
   const loss=line.reduce((total,x)=>total+(x.color===c?-1:1)*((cost[x.captured]||0)+(x.promotion?cost[x.promotion]-1:0)),0)
   const last=pv.at(-1)
   if(loss>=2&&!new Chess(last.after).moves({verbose:true}).some(x=>x.captured&&x.to===last.to)){
    text.push('Trong biến minh họa, sau '+last.san+', '+side(c)+' thiệt khoảng '+loss+' điểm quân so với trước khi đi '+m.san+'.')
   }
  }
 }
 if(!text.length)text.push('Sau nước này, đánh giá chuyển từ '+meter(pre).text+' sang '+meter(post).text+' theo góc nhìn Trắng.')
 return text.join(' ')
}
export function repairPosition(row,history){
 const expected=play(new Chess(row.m.before),row.pre.move)
 if(!expected||uci(expected)===uci(row.m))throw Error('Không có phương án thay thế hợp lệ')
 return {repair:true,row,color:row.m.color,flipped:row.m.color==='b',g:new Chess(row.m.before),
  last:history[row.i-1],original:history,path:history,index:row.i,next:expected,mine:true,hint:false,phase:'solve'}
}
export function judgeRetry(row,candidate,post){
 if(uci(candidate)===row.pre.move||post?.win)return {ok:true,exact:uci(candidate)===row.pre.move}
 if(!post)throw Error('Thiếu điểm sau nước thử')
 const rating=grade(candidate,row.pre,post)
 return {ok:!isProblem(rating),exact:false,rating}
}
