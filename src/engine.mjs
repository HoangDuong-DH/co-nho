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
const startFen=new Chess().fen()
export const gradeNodes=40000
const thinkingTime=[510,100,135,170,220,330,500,760,1450]
const skills=[20,0,0,2,5,9,13,17,20]
const aborted=()=>new DOMException('Dừng','AbortError')

// All boards in one app share one single-threaded WASM instance. Never use
// a playing-strength result as a grade, or a quick grade as a full hint.
export class Stockfish {
 constructor({grades={},saving=false,worker=()=>new Worker('stockfish-19-lite-single.js'),idleMs=30000}={}){
  this.grades=grades
  this.saving=saving
  this.createWorker=worker
  this.idleMs=idleMs
  this.cache=new Map()
  this.queue=[]
  this.restUntil=0
 }
 setSaving(on){
  this.saving=on
  this.pump()
 }
 // Visibility, screen lock and bfcache must also discard queued requests.
 suspend(){
  this.sleeping=true
  clearTimeout(this.wake)
  this.release()
  for(const job of this.queue)for(const client of job.clients)client.reject(aborted())
  this.queue=[]
  this.active=null
  this.restUntil=0
 }
 resume(){this.sleeping=false}
 release(){
  clearTimeout(this.idle)
  clearTimeout(this.watchdog)
  const w=this.worker
  this.worker=null
  if(w)w.terminate()
 }
 request(g,level,quick,batch){
  if(this.sleeping)return {promise:Promise.reject(aborted())}
  const hist=g.history({verbose:true}),moves=hist.map(uci).join(' ')
  const fen=hist[0]?.before||g.fen()
  const position='position fen '+fen+(moves?' moves '+moves:'')
  const key=(quick?'quick ':'full ')+position
  if(!level){
   if(quick&&fen===startFen&&Object.hasOwn(this.grades,moves)){
    const [move,value,mate,depth,pv]=this.grades[moves]
    return {promise:Promise.resolve({move,top:{value,mate,depth,index:1,line:pv.split(' ')}})}
   }
   if(this.cache.has(key)){
    const hit=this.cache.get(key)
    this.cache.delete(key)
    this.cache.set(key,hit)
    return {promise:Promise.resolve(hit)}
   }
  }
  let job=!level&&this.queue.find(j=>!j.level&&j.key===key)
  if(!job){
   job={key,position,level,quick,fen:g.fen(),clients:new Set()}
   this.queue.push(job)
  }
  const client={batch}
  const promise=new Promise((resolve,reject)=>Object.assign(client,{resolve,reject}))
  job.clients.add(client)
  this.pump()
  return {promise,cancel:()=>{
   if(!job.clients.delete(client))return
   client.reject(aborted())
   if(!job.clients.size){
    this.queue=this.queue.filter(j=>j!==job)
    if(job===this.active){
     // WASM can be busy in a synchronous search and ignore "stop".
     this.release()
     this.active=null
    }
   }
   this.pump()
  }}
 }
 pump(){
  clearTimeout(this.wake)
  if(this.active||this.sleeping)return
  clearTimeout(this.idle)
  if(!this.queue.length){
   if(this.worker)this.idle=setTimeout(()=>this.release(),this.idleMs)
   return
  }
  // A direct request (computer move, hint or retry) can skip a cooling
  // interval. Long scans rest BETWEEN positions, never during a search.
  const immediate=this.queue.find(j=>[...j.clients].some(c=>!c.batch))
  const delay=this.restUntil-Date.now()
  if(!immediate&&this.saving&&delay>0){
   this.wake=setTimeout(()=>this.pump(),Math.min(delay,1800))
   return
  }
  const job=this.active=immediate||this.queue[0]
  job.start=Date.now()
  job.rows={}
  try{
   const cold=!this.worker
   const w=this.worker??=this.createWorker()
   const send=s=>w.postMessage(s)
   const setup=()=>{
    if(cold)send('setoption name Hash value 16')
    send('setoption name Skill Level value '+skills[job.level])
    send('setoption name MultiPV value '+(job.level||job.quick?1:2))
    // Reset remembered variations + search heuristics for reproducible grades.
    send('ucinewgame')
    send('isready')
   }
   const fail=s=>this.finish(job,null,new Error(s))
   this.watchdog=setTimeout(()=>fail('Quá thời gian chờ Stockfish'),12000)
   w.onerror=e=>fail(e.message||'Không thể nạp Stockfish')
   w.onmessage=({data:s})=>{
    if(this.active!==job||this.worker!==w)return
    try{
     if(s==='uciok')setup()
     else if(s==='readyok'){
      send(job.position)
      send(job.quick?'go nodes '+gradeNodes:'go movetime '+thinkingTime[job.level])
     }else if(s.startsWith('info ')){
      const row=parse(s)
      if(row)job.rows[row.index]=row
     }else if(s.startsWith('bestmove ')){
      const move=s.split(' ')[1]
      if(!play(new Chess(job.fen),move))return fail('Không tìm thấy nước hợp lệ')
      const result={move,top:job.rows[1]||{line:[move],value:null},second:job.rows[2]}
      this.finish(job,result)
     }
    }catch(error){this.finish(job,null,error)}
   }
   if(cold)send('uci')
   else setup()
  }catch(error){this.finish(job,null,error)}
 }
 finish(job,result,error){
  if(this.active!==job)return
  clearTimeout(this.watchdog)
  this.active=null
  this.queue=this.queue.filter(j=>j!==job)
  if(error)this.release()
  else{
   const now=Date.now()
   this.restUntil=now+Math.min(1800,Math.max(100,Math.round((now-job.start)*1.25)))
   if(!job.level&&result.top.value!=null){
    if(this.cache.size>=192)this.cache.delete(this.cache.keys().next().value)
    this.cache.set(job.key,result)
   }
  }
  for(const client of job.clients){
   if(error)client.reject(error)
   else client.resolve(result)
  }
  job.clients.clear()
  this.pump()
 }
}

// One cancel handle per consumer. Dismissing a diagram cannot stop a
// matching request still needed for the game's score.
export class Engine{
 constructor(pool=new Stockfish(),batch=false){this.pool=pool;this.batch=batch}
 cancel(){this.stop?.();this.stop=null}
 search(g,level=0,quick=false,batch=this.batch){
  this.cancel()
  const {promise,cancel}=this.pool.request(g,level,quick,batch)
  this.stop=cancel
  return promise.finally(()=>{if(this.stop===cancel)this.stop=null})
 }
}
