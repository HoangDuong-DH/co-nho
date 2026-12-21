import {gameRecord,replayGame,progressFor} from './archive.mjs'
import {summarize} from './recap.mjs'
import {validSystem,studyMetrics,savedSystems} from './repertoire.mjs'

const code=x=>typeof x==='string'&&/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(x)
const time=x=>Number.isSafeInteger(x)&&x>0&&x<=8640000000000000
const valid=ok=>{if(!ok)throw Error('Tệp Cờ Nhỏ không hợp lệ.')}
function cleanReport(input,moves){
 valid(Array.isArray(input.values)&&input.values.length===moves.length+1)
 const values=input.values.map((v,i)=>{
  valid(Number.isFinite(v.white)&&Math.abs(v.white)<=100000)
  if(v.draw)return {white:0,draw:true}
  if(v.win==='w'||v.win==='b')return {white:v.white,win:v.win}
  valid((i===moves.length||code(v.move))&&Array.isArray(v.line)&&v.line.every(code))
  return {white:v.white,mate:Number.isInteger(v.mate)?v.mate:null,move:v.line[0],line:v.line.slice(0,7)}
 })
 const solved=[],streaks={},reviews={}
 for(let i=0;i<moves.length;i++){
  if(input.solved?.includes(i))solved.push(i)
  const n=input.streaks?.[i],r=input.reviews?.[i]
  if([0,1,2].includes(n))streaks[i]=n
  if([1,3,7].includes(r?.days)&&time(r.dueAt))reviews[i]={days:r.days,dueAt:r.dueAt}
 }
 return {values,solved,streaks,reviews,key:'start '+moves.join(' ')}
}
// Rebuild names, scores and outcomes from checked fields. Never import rendered HTML.
export function parseBackup(data,opening,lessonCount,systems){
 valid(data?.format==='co-nho-1'&&Array.isArray(data.games)&&Array.isArray(data.done))
 const done=data.done.filter(i=>Number.isInteger(i)&&i>=0&&i<lessonCount)
 const seen=new Set()
 const games=data.games.map(({record:r,report})=>{
  valid(typeof r.id==='string'&&/^[a-f0-9]{32}$/.test(r.id)&&!seen.has(r.id))
  seen.add(r.id)
  valid(Array.isArray(r.moves)&&r.moves.length<=2000&&r.moves.every(code))
  valid(time(r.endedAt)&&['w','b'].includes(r.player)&&Number.isInteger(r.level)&&r.level>=1&&r.level<=8)
  const g=replayGame(r),moves=g.history({verbose:true})
  const own=moves.map((m,i)=>typeof r.own?.[i]==='boolean'?r.own[i]:m.color===r.player)
  const op=opening(moves)
  const record=gameRecord(g,moves,{id:r.id,own,level:r.level,player:r.player,endedAt:r.endedAt,opening:op?op.code+' · '+op.name:''})
  record.updatedAt=time(r.updatedAt)?Math.min(Date.now(),r.updatedAt):r.endedAt
  const spec=validSystem(r.system)
  if(systems&&spec&&own.every((v,i)=>v===(moves[i].color===r.player)))record.system=systems.record(spec,moves)
  if(!report)return {record}
  const clean=cleanReport(report,record.moves)
  const scores=summarize(moves,clean.values)
  record.progress=progressFor(scores,new Set(clean.solved),record.player,own,clean.reviews)
  if(record.system)record.progress.study=studyMetrics(scores,record.player)
  return {record,report:clean}
 })
 return {games,done,systems:savedSystems(data.systems)}
}
