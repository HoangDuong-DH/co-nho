import {Chess} from 'chess.js'
export const levels=['Làm quen','Nhập môn','Cơ bản','Trung bình','Khá','Nâng cao','Chuyên gia','Tối đa']
export const uci=m=>m.from+m.to+(m.promotion||'')
export function play(g,x){
 if(!x)return null
 try{return g.move({from:x.slice(0,2),to:x.slice(2,4),promotion:x[4]||'q'})}catch{return null}
}
export function parse(s){
 const score=s.match(/score (cp|mate) (-?\d+) /),pv=s.match(/ pv ((?:[a-h][1-8][a-h][1-8][qrbn]? ?)+)/)
 if(!score||!pv||s.includes('bound'))return
 const mate=score[1]==='mate'?Number(score[2]):null
 return {value:mate===null?Number(score[2]):Math.sign(mate)*(100000-Math.abs(mate)),mate,line:pv[1].trim().split(' '),depth:Number(s.match(/depth (\d+)/)?.[1]),index:Number(s.match(/multipv (\d+)/)?.[1]||1)}
}
export class Engine{
 cache=new Map()
 cancel(){ this.stop?.() }
 search(g,level=0,quick=false){
  this.cancel()
  const hist=g.history({verbose:true}),moves=hist.map(uci).join(' ')
  const fen=hist[0]?.before||g.fen()
  const position='position fen '+fen+(moves?' moves '+moves:'')
  const cacheKey=(quick?'quick ':'full ')+position
  if(!level && this.cache.has(cacheKey))return Promise.resolve(this.cache.get(cacheKey))
  return new Promise((resolve,reject)=>{
   const worker=new Worker('stockfish-19-lite-single.js'), send=x=>worker.postMessage(x)
   const timeout=setTimeout(()=>fail('Quá thời gian chờ Stockfish'),12000)
   const end=()=>{worker.terminate();clearTimeout(timeout);this.stop=null}
   const fail=s=>{end();reject(new Error(s))}
   this.stop=()=>{end();reject(new DOMException('Dừng','AbortError'))}
   worker.onerror=e=>fail(e.message||'Không thể nạp Stockfish')
   const rows={}
   worker.onmessage=({data:s})=>{
    if(s==='uciok'){
     send('setoption name Hash value 16')
     send('setoption name Skill Level value '+[20,0,0,2,5,9,13,17,20][level])
     send('setoption name MultiPV value '+(level||quick?1:2))
     send('isready')
    }else if(s==='readyok'){
     send(position)
     send(quick?'go nodes 40000':'go movetime '+[510,100,135,170,220,330,500,760,1450][level])
    }else if(s.startsWith('info ')){
     const row=parse(s);if(row)rows[row.index]=row
    }else if(s.startsWith('bestmove ')){
     const move=s.split(' ')[1]
     if(!play(new Chess(g.fen()),move))return fail('Không tìm thấy nước hợp lệ')
     const result={move,top:rows[1]||{line:[move],value:null},second:rows[2]}
     if(!level){
      if(this.cache.size>=90)this.cache.delete(this.cache.keys().next().value)
      this.cache.set(cacheKey,result)
     }
     end();resolve(result)
    }
   }
   send('uci')
  })
 }
}
