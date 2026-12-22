// Exercise the bundled event handlers without a web server or graphics device.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {webcrypto} from 'node:crypto'

const moves=['e2e4','c7c5','g1f3','d7d6','d2d4','c5d4','f3d4','g8f6','b1c3','a7a6']
const nodes=new Map()
class Surface{
 constructor(){this.listeners={};this.innerHTML='';this.open=false;this.attrs={};this.dataset={};this.style={};this.classList={
  set:new Set(),add(s){this.set.add(s)},remove(...all){for(const s of all)this.set.delete(s)},
  toggle(s,v){if(v)this.add(s);else this.remove(s)},contains(s){return this.set.has(s)}
 }}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn)}
 setAttribute(name,s){this.attrs[name]=s}
 insertAdjacentHTML(where,html){
  if(where==='afterbegin')this.innerHTML=html+this.innerHTML
  else this.innerHTML+=html
 }
 querySelector(s){
  if(s==='.positionIdea'&&this.innerHTML.includes('positionIdea'))return node(s)
  if(s==='.stepList'&&this.innerHTML.includes('stepList'))return node(s)
  if(s==='.picked'&&this===nodes.get('.stepList'))return node(s)
  if(s==='.coachInk'||s==='.ideaPreview'){
   const start=this.innerHTML.indexOf(s==='.coachInk'?'<svg viewBox="0 0 8 8" class="coachInk"':'<div class="ideaPreview"')
   const endTag=s==='.coachInk'?'</svg>':'</div>'
   if(start>=0)return {remove:()=>{this.innerHTML=this.innerHTML.slice(0,start)+this.innerHTML.slice(this.innerHTML.indexOf(endTag,start)+endTag.length)}}
  }
  return null
 }
 querySelectorAll(){return []}
 showModal(){this.open=true}
 close(){this.open=false}
 closest(){return null}
}
function node(key){
 if(!nodes.has(key))nodes.set(key,new Surface())
 return nodes.get(key)
}
const document=new Surface(),win=new Surface()
document.body=node('body')
document.getElementById=id=>node('#'+id)
document.querySelector=s=>s.startsWith('#currentPlan')?null:node(s)
const trigger=(act,tag={})=>document.listeners.click[0]({target:{closest:()=>({dataset:{a:act,...tag}})}})
const localStorage={desk3:JSON.stringify({moves,player:'w',level:2,grading:false,coachMode:'solo'}),getItem(k){return this[k]},setItem(k,s){this[k]=s},removeItem(k){delete this[k]}}
const start=localStorage.desk3
const context={document,window:win,navigator:{},crypto:webcrypto,localStorage,console,setTimeout,clearTimeout,innerWidth:390}
const board=node('#board'),content=node('#content'),bar=node('#ideaBar'),dlg=node('dialog')
try{
 vm.runInNewContext(fs.readFileSync(process.argv[2]==='--windows'?'dist/app/app.js':'docs/app.js','utf8'),context)
 assert.match(content.innerHTML,/data-a="showidea"/)
 trigger('showidea')
 assert.match(board.innerHTML,/class="coachInk"/)
 assert.match(board.innerHTML,/data-from="c1" data-to="g5"/)
 assert.match(bar.innerHTML,/Bg5/)
 trigger('ideanext')
 assert.match(board.innerHTML,/data-preview="g5"/)
 trigger('flip')
 assert.match(board.innerHTML,/data-preview="h1"/)
 trigger('ideaprev');trigger('hideidea')
 assert.doesNotMatch(board.innerHTML,/coachInk|ideaPreview/)
 trigger('opening')
 assert.ok(dlg.open)
 assert.match(dlg.innerHTML,/data-a="showbranch"/)
 trigger('perspective-b')
 trigger('showbranch')
 assert.ok(!dlg.open)
 assert.match(board.innerHTML,/class="coachInk"/)
 assert.match(board.innerHTML,/data-from="c1" data-to="e3"/)
 assert.match(bar.innerHTML,/Be3/)
 trigger('ideanext');trigger('hideidea')
 trigger('bookinfo');trigger('perspective-w');trigger('showidea')
 assert.match(bar.innerHTML,/Bg5/)
 trigger('hideidea')
 trigger('study-close')
 assert.ok(!dlg.open)
 assert.deepEqual(localStorage.desk3,start)
 assert.match(board.innerHTML,/data-sq="c1"/)
 assert.doesNotMatch(board.innerHTML,/coachInk|ideaPreview/)
 console.log('Bundle actions passed: live position, book, both colors, main and alternate lines, flip, step, no game changes')
}catch(e){console.error(e.message,e.stack?.split('\n').slice(-9).join('\n'));process.exitCode=1}
