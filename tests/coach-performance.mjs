// CPU time of chess logic only. No DOM, Stockfish, GPU, network or timers.
import {Chess} from 'chess.js'
import {performance} from 'node:perf_hooks'
import {positionGuide,guideHTML} from '../src/strategy.mjs'
import {controlMap} from '../src/vision.mjs'
import {readLine} from '../src/repertoire.mjs'
import {layoutInk,renderStroke} from '../src/ink.mjs'
import {makeDiagram,diagramLine,diagramSVG} from '../src/coachDiagram.mjs'
const key='e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'
const moves=readLine(key).moves
const g=new Chess(moves.at(-1).after)
const options={last:moves.at(-1),line:['c1g5','e7e6','f2f4','f8e7']}
const build=()=>positionGuide(g,'w',moves.length,options)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function measure(task,work,n=180){
 const times=[]
 for(let i=0;i<n+20;i++){
  const t=performance.now()
  work(i)
  if(i>=20)times.push(performance.now()-t)
 }
 times.sort((a,b)=>a-b)
 console.log(task,JSON.stringify({n,median_ms:+times[Math.floor(n/2)].toFixed(3),p95_ms:+times[Math.ceil(n*.95)-1].toFixed(3)}))
}
measure('Recompute guide + HTML',()=>guideHTML(build(),esc))
measure('Legal targets of knight',()=>g.moves({square:'d4',verbose:true}))
const map=controlMap(g)
measure('Hover arrow geometry',i=>{
 const sq=['d4','e4','f6','c3','d5','b7'][i%6]
 const arrows=[...map.squares[sq].w,...map.squares[sq].b].map(from=>({from,to:sq,layer:'sightlines'}))
 return layoutInk(arrows,false).map(s=>renderStroke(s,'#126ada',sq=>g.get(sq)))
},1200)
const guide=build()
const open=()=>makeDiagram(g.fen(),'w',diagramLine(guide),guide)
measure('Prepare diagram + SVG on click',()=>diagramSVG(open().frame(0),false))
const diagram=open()
measure('Revisit cached step + SVG',i=>diagramSVG(diagram.frame(i%4),false),500)
