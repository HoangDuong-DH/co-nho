import {Chess} from 'chess.js'
import {play,uci} from './engine.mjs'

export const newId=()=>crypto.randomUUID().replaceAll('-','')

export function gameRecord(g,moves,{id,player,level,opening,endedAt=Date.now(),own}){
 const outcome=g.isCheckmate()?(g.turn()===player?'loss':'win'):g.isDraw()?'draw':'unfinished'
 return {id,player,level,endedAt,opening,outcome,moves:moves.map(uci),own}
}
export function replayGame(record){
 const g=new Chess()
 if(!record?.moves?.length)throw Error('Ván trống')
 for(const x of record.moves){
  if(g.isGameOver()||typeof x!=='string'||!play(g,x))throw Error('Nước đi không hợp lệ')
 }
 return g
}
export function userErrors(scores,player,own){
 if(!own)return scores[player].errors
 return [...scores.w.errors,...scores.b.errors].filter(row=>own[row.i])
}
export function progressFor(scores,solved,player,own,reviews){
 const score=scores[player].score,errors=userErrors(scores,player,own)
 const remaining=errors.filter(row=>!solved.has(row.i)).length
 const progress={score,total:errors.length,remaining}
 if(reviews&&remaining<errors.length){
  progress.reviewAt=Math.min(...errors.filter(row=>solved.has(row.i)).map(row=>reviews[row.i]?.dueAt??0))
 }
 return progress
}
export function matchesGame(record,filter,query,day){
 if(filter==='pending'){
  if(!record.progress?.remaining)return false
 }else if(filter!=='all'&&filter!==record.outcome)return false
 const text=[record.opening,day,record.player==='w'?'Trắng':'Đen','Cấp '+record.level].join(' ')
 const normalize=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
 return normalize(text).includes(normalize(query.trim()))
}

// Keep large Stockfish lines out of the list query. Publish each score and its
// saved positions in the same transaction, so a retry never updates only one.
let dbTask
function database(){
 if(!dbTask)dbTask=new Promise((resolve,reject)=>{
  const req=indexedDB.open('CoNhoGames',1)
  req.onupgradeneeded=()=>{
   req.result.createObjectStore('games',{keyPath:'id'})
   req.result.createObjectStore('reports')
  }
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>resolve(req.result)
 }).catch(e=>{dbTask=null;throw e})
 return dbTask
}
async function transact(stores,mode,operation){
 const db=await database()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(stores,mode)
  tx.onabort=()=>reject(tx.error)
  const req=operation(tx)
  tx.oncomplete=()=>resolve(req.result)
 })
}
export function writeGame(record,report){
 return transact(report?['games','reports']:['games'],'readwrite',tx=>{
  if(report)tx.objectStore('reports').put(report,record.id)
  return tx.objectStore('games').put({...record,updatedAt:Date.now()})
 })
}
export function listGames(){
 return transact(['games'],'readonly',tx=>tx.objectStore('games').getAll())
}
export function getReport(id){
 return transact(['reports'],'readonly',tx=>tx.objectStore('reports').get(id))
}
export function mergeGames(games,currentId){
 return transact(['games','reports'],'readwrite',tx=>{
  const store=tx.objectStore('games'),out={result:0}
  for(const {record,report} of games){
   if(currentId===record.id)continue
   const req=store.get(record.id)
   req.onsuccess=()=>{
    const old=req.result
    if(old&&(!report||old.moves.join(' ')!==record.moves.join(' ')||
     old.progress&&(old.updatedAt||old.endedAt)>=record.updatedAt))return
    store.put(record)
    if(report)tx.objectStore('reports').put(report,record.id)
    out.result++
   }
  }
  return out
 })
}
