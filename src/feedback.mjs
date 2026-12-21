import {uci} from './engine.mjs'

// All displayed scores use White's perspective, even with a flipped board.
export function evaluation(g,row){
 if(g.isCheckmate())return {win:g.turn()==='w'?'b':'w',white:g.turn()==='w'?-100000:100000}
 if(g.isDraw())return {draw:true,white:0}
 if(row?.value==null)return null
 const sign=g.turn()==='w'?1:-1
 return {white:sign*row.value,mate:row.mate?sign*row.mate:null,move:row.line[0],line:row.line.slice(0,7)}
}
export function meter(v){
 if(!v)return {name:'Đang đánh giá…',text:'',width:50}
 const white=v.white>0,leader=white?'Trắng':'Đen'
 if(v.draw)return {name:'Hòa',text:'0,0',width:50}
 if(v.win)return {name:leader+' thắng',text:'Chiếu hết',width:white?100:0}
 if(v.mate)return {name:leader+' có đòn chiếu hết',text:'M'+Math.abs(v.mate),width:white?97:3}
 const abs=Math.abs(v.white)
 const name=abs<40?'Cân bằng':leader+(abs<110?' nhỉnh hơn':abs<300?' có ưu thế':' chiếm ưu thế lớn')
 return {name,text:(v.white>0?'+':v.white<0?'−':'')+(abs/100).toFixed(2).replace('.',','),width:50+46*Math.tanh(v.white/350)}
}
export function lostValue(color,pre,post){
 const sign=color==='w'?1:-1
 return Math.max(0,500*sign*(Math.tanh(pre.white/500)-Math.tanh(post.white/500)))
}
export function grade(m,pre,post){
 if(post?.win)return ['★','Chiếu hết','best']
 if(!pre||!post)return null
 if(m.isCheckmate?.()||pre.move===uci(m))return ['★','Tốt nhất','best']
 const sign=m.color==='w'?1:-1
 const a=pre.white*sign,b=post.white*sign
 if(post.mate&&b<0&&!(pre.mate&&a<0))return ['??','Để lộ chiếu hết','blunder']
 if(pre.mate&&a>0&&!(post.mate&&b>0))return ['?','Lỡ đòn chiếu hết','mistake']
 if(post.draw&&a<60)return ['=','Hòa','fine']
 // Compress extreme evaluations so going from +12 to +9 is not a blunder.
 const delta=lostValue(m.color,pre,post)
 if(delta>=200)return ['??','Sai lầm lớn','blunder']
 if(delta>=90)return ['?','Sai lầm','mistake']
 if(delta>=45)return ['?!','Chưa tối ưu','slip']
 if(delta>=18)return ['✓','Tốt','fine']
 return ['✓','Rất tốt','great']
}
