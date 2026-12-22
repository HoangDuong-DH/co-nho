import {point} from './vision.mjs'

// Work in squares. Opposite directions on the same line share a normal, so
// they can be separated even when one arrow covers only part of another.
function segment(groups,[x,y],[u,v],turn){
 const dx=u-x,dy=v-y,length=Math.hypot(dx,dy)
 const sign=dx<0||(!dx&&dy<0)?-1:1
 const nx=-dy*sign/length,ny=dx*sign/length
 const key=[nx,ny,nx*x+ny*y].map(n=>Math.round(n*1e6)).join(',')
 const lo=Math.min(x*ny-y*nx,u*ny-v*nx)
 const part={dx:dx/length,dy:dy/length,nx,ny,length,lo,hi:lo+length,
  side:turn?nx*(turn[0]-x)+ny*(turn[1]-y):0,offset:0,count:1}
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(part)
 return part
}

function separate(parts){
 parts.sort((a,b)=>a.lo-b.lo)
 for(let i=0;i<parts.length;){
  let end=parts[i].hi,j=i+1
  while(j<parts.length&&parts[j].lo<end-1e-6)end=Math.max(end,parts[j++].hi)
  // A pair of knights' legs should turn away from each other at the bend.
  const run=parts.slice(i,j).sort((a,b)=>a.side-b.side)
  const pitch=Math.min(.24,.56/Math.max(1,run.length-1))
  run.forEach((p,k)=>{p.offset=(k-(run.length-1)/2)*pitch;p.count=run.length})
  i=j
 }
}

export function layoutInk(strokes,flip){
 // Later layers take priority. A preview replaces the matching saved mark.
 const unique=new Map(),groups=new Map(),arrivals=new Map()
 for(const m of strokes)unique.set(m.from+m.to,m)
 const lines=[]
 for(const m of unique.values()){
  const a=point(m.from,flip),b=point(m.to,flip)
  const [x,y]=a,[u,v]=b
  if(m.from===m.to){lines.push({...m,x,y});continue}
  // Hints and control lines are generated from chess moves. For freehand
  // marks the source must actually be a knight, even for a 2-by-1 drag.
  const jump=m.knight!==false&&Math.abs((u-x)*(v-y))===2
  const bend=jump?(Math.abs(u-x)===2?[u,y]:[x,v]):null
  const first=segment(groups,a,bend||b,bend&&b)
  const last=bend?segment(groups,bend,b,a):first
  arrivals.set(m.to,(arrivals.get(m.to)||0)+1)
  lines.push({...m,x,y,first,last,flip})
 }
 for(const parts of groups.values())separate(parts)
 for(const l of lines){
  if(!l.first)continue
  l.shared=arrivals.get(l.to)>1
  l.ring=unique.has(l.from+l.from)
  l.x+=l.first.nx*l.first.offset
  l.y+=l.first.ny*l.first.offset
 }
 return lines
}

// Fade the shaft only where this knight passes over an occupied square.
// The piece and arrows pointing *to* that piece stay visible.
function jumpMask({from,to,flip},occupied,prefix){
 const axis=Math.abs(Number(from[1])-Number(to[1]))===2?1:0
 const via=[...from]
 const step=Math.sign(to.charCodeAt(axis)-from.charCodeAt(axis))
 let holes=''
 for(let i=1;i<=2;i++){
  via[axis]=String.fromCharCode(from.charCodeAt(axis)+i*step)
  const square=via.join('')
  if(!occupied(square))continue
  const [x,y]=point(square,flip)
  holes+=`<circle cx="${x}" cy="${y}" r=".36" fill="#666"/>`
 }
 if(!holes)return ''
 return `<mask id="${prefix}hop-${from}${to}" maskUnits="userSpaceOnUse" x="0" y="0" width="8" height="8"><rect width="8" height="8" fill="white"/>${holes}</mask>`
}

// Draw along the local x axis. A knight has a second leg at right angles.
// Intersect the two shifted legs so their corner has no gap or double stroke.
export function renderStroke(line,color,occupied,prefix=''){
 const {from,to,x,y,first:a,last:b,layer,shared}=line
 const attr=`data-from="${from}" data-to="${to}"`
 if(!a)return `<circle ${attr} cx="${x}" cy="${y}" r=".42" stroke="${color}" stroke-width=".078" fill="none"/>`
 const small=layer==='sightlines'
 const w=Math.min(small ? .052 : .072,.25/Math.max(a.count,b.count))
 const tip=small ? .235 : .29,head=Math.min(tip*.63,.21/b.count)
 const gap=shared ? .24 : small ? .17 : .09
 const angle=Math.atan2(a.dy,a.dx)*180/Math.PI
 const turn=a.dx*b.dy-a.dy*b.dx
 const start=line.ring ? Math.min(.48,a.length-gap-tip-.05) : .17
 let d
 if(a===b){
  const end=a.length-gap
  d=`M${start} -${w} H${end-tip} V-${head} L${end} 0 L${end-tip} ${head} V${w} H${start}Z`
 }else{
  const elbow=a.length+(a.dx*b.nx+a.dy*b.ny)*b.offset
  const end=b.length-(b.dx*a.nx+b.dy*a.ny)*a.offset-gap
  d=`M${start} -${w} H${elbow+w} V${end-tip} H${elbow+head} L${elbow} ${end} L${elbow-head} ${end-tip} H${elbow-w} V${w} H${start}Z`
 }
 const path=`<path ${attr} transform="translate(${x} ${y}) rotate(${angle})${turn<0?' scale(1 -1)':''}" d="${d}" fill="${color}" stroke="#112331" stroke-width=".026" stroke-linejoin="round"/>`
 const mask=a!==b&&occupied&&jumpMask(line,occupied,prefix)
 return mask?mask+`<g mask="url(#${prefix}hop-${from}${to})">${path}</g>`:path
}
