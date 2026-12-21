import fs from 'node:fs'
import assert from 'node:assert/strict'
import {makeLesson,responseFor} from '../src/openings.mjs'
import {uci} from '../src/engine.mjs'
const db=JSON.parse(fs.readFileSync('vendor/replies.json'))
let count=0,branches=0,max=0,checks=0
const roots=new Set()
for(const f of 'abcde'){
 for(const row of fs.readFileSync('vendor/'+f+'.tsv','utf8').trim().split(/\r?\n/).slice(1)){
  const [eco,name,pgn]=row.split('\t'),key=pgn.replace(/\d+\. */g,'').trim()
  if(!db[key]&&process.argv.includes('--partial'))continue
  assert.ok(db[key],key)
  const lesson=makeLesson(key,[eco,name,...db[key]])
  const {line,reply,plan,fork,base}=lesson
  assert.ok(plan.goal&&lesson.detail.length>15&&!lesson.detail.includes('undefined'),key)
  assert.equal(line.map(m=>m.san).join(' '),key)
  assert.equal(reply[0].before,line[base-1]?.after||line[0].before)
  if(fork)assert.notEqual(uci(line[base]),uci(reply[0]))
  for(const c of ['w','b']){
   const response=responseFor(lesson,c)
   assert.equal(response.mine.color,c)
   assert.ok(response.cause&&!response.cause.includes('undefined'))
   assert.ok(response.next&&response.next.color!==c)
   if(response.prior)assert.equal(response.mine.before,response.prior.after)
   checks++
  }
  roots.add(name.split(':')[0])
  max=Math.max(max,line.length)
  if(fork)branches++
  if(++count%500===0)console.log('checked',count)
 }
}
console.log({count,checks,branches,max,families:roots.size})
if(!process.argv.includes('--partial')){
 assert.equal(count,3865)
 assert.equal(max,36)
 assert.equal(checks,count*2)
}
